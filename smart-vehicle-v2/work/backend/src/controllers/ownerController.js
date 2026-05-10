// src/controllers/ownerController.js

const db = require('../config/db');

// ── GET /api/owner/dashboard ──────────────────────────────────────
const getOwnerDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const [[vehicleStats]] = await db.execute(
      `SELECT 
        COUNT(*) AS total,
        SUM(registration_status = 'approved') AS approved,
        SUM(registration_status = 'pending') AS pending
       FROM vehicles WHERE owner_id = ?`,
      [userId]
    );

    const [[requestStats]] = await db.execute(
      `SELECT
        COUNT(*) AS total,
        SUM(status = 'pending') AS pending,
        SUM(status = 'completed') AS completed,
        SUM(status = 'in_progress') AS in_progress
       FROM service_requests WHERE owner_id = ?`,
      [userId]
    );

    const [recentServices] = await db.execute(
      `SELECT sr.service_type, sr.service_date, sr.cost,
              v.make, v.model, v.license_plate,
              g.garage_name
       FROM service_records sr
       JOIN vehicles v ON sr.vehicle_id = v.id
       LEFT JOIN garages g ON sr.garage_id = g.id
       WHERE sr.owner_id = ?
       ORDER BY sr.service_date DESC LIMIT 3`,
      [userId]
    );

    const [notifications] = await db.execute(
      `SELECT id, type, title, message, is_read, created_at
       FROM notifications WHERE user_id = ? AND is_read = FALSE
       ORDER BY created_at DESC LIMIT 5`,
      [userId]
    );

    res.json({ vehicleStats, requestStats, recentServices, notifications });
  } catch (err) {
    console.error('[getOwnerDashboard]', err);
    res.status(500).json({ error: 'Failed to fetch dashboard.' });
  }
};

// ── GET /api/owner/service-records ───────────────────────────────
const getOwnerServiceRecords = async (req, res) => {
  try {
    const userId    = req.user.id;
    const { vehicleId, status, search } = req.query;

    // ── Service records ──────────────────────────────────────────
    let query = `
      SELECT sr.*,
             v.make, v.model, v.license_plate, v.year,
             g.garage_name, g.address AS garage_address, g.phone AS garage_phone
      FROM service_records sr
      JOIN vehicles v ON sr.vehicle_id = v.id
      LEFT JOIN garages g ON sr.garage_id = g.id
      WHERE sr.owner_id = ?
    `;
    const params = [userId];
    if (vehicleId) { query += ' AND sr.vehicle_id = ?'; params.push(vehicleId); }
    if (status)    { query += ' AND sr.payment_status = ?'; params.push(status); }
    if (search)    { query += ' AND (sr.service_type LIKE ? OR v.make LIKE ? OR v.model LIKE ?)';
                     const s = `%${search}%`; params.push(s, s, s); }
    query += ' ORDER BY sr.service_date DESC';

    const [services] = await db.execute(query, params);

    // ── Smart Reminders ──────────────────────────────────────────
    const reminders = await computeReminders(userId);

    res.json({ services, records: services, reminders });
  } catch (err) {
    console.error('[getOwnerServiceRecords]', err);
    res.status(500).json({ error: 'Failed to fetch service records.' });
  }
};

// ── Shared reminder computation ───────────────────────────────────
async function computeReminders(userId) {
  const [vehicleList] = await db.execute(
    `SELECT id, make, model, license_plate, mileage FROM vehicles
     WHERE owner_id = ? AND status = 'active' AND registration_status = 'approved'`,
    [userId]
  );

  let intervals = [];
  try { [intervals] = await db.execute('SELECT * FROM service_intervals'); } catch (e) {}

  // Last service per vehicle+type
  const [lastServices] = await db.execute(
    `SELECT vehicle_id, service_type,
            MAX(service_date) AS last_date,
            MAX(next_service_date) AS next_date,
            MAX(next_service_mileage) AS next_mileage,
            MAX(cost) AS last_cost
     FROM service_records
     WHERE owner_id = ?
     GROUP BY vehicle_id, service_type`,
    [userId]
  );

  const today     = new Date();
  today.setHours(0, 0, 0, 0);
  const reminders = [];

  for (const veh of vehicleList) {
    for (const interval of intervals) {
      const last = lastServices.find(
        l => l.vehicle_id === veh.id && l.service_type === interval.service_type
      );

      let daysLeft = null, status = 'good', nextDate = null, lastDate = null;

      if (last) {
        lastDate = last.last_date;
        if (last.next_date) {
          nextDate = last.next_date;
          daysLeft = Math.floor((new Date(last.next_date) - today) / 86400000);
        } else if (interval.interval_days) {
          const due = new Date(new Date(last.last_date).getTime() + interval.interval_days * 86400000);
          nextDate  = due.toISOString().split('T')[0];
          daysLeft  = Math.floor((due - today) / 86400000);
        }
        if (daysLeft !== null) {
          status = daysLeft < 0 ? 'overdue' : daysLeft <= 30 ? 'upcoming' : 'good';
        }
      } else {
        // Never done — show as overdue
        status   = 'overdue';
        daysLeft = -999;
      }

      reminders.push({
        vehicleId:    veh.id,
        vehicleName:  `${veh.make} ${veh.model}`,
        licensePlate: veh.license_plate,
        serviceType:  interval.service_type,
        intervalDays: interval.interval_days,
        intervalKm:   interval.interval_km,
        status,
        daysLeft,
        nextDate,
        lastDate,
        nextMileage: last?.next_mileage || null,
      });
    }
  }

  // Sort: overdue (never done first, then by days), then upcoming, then good
  reminders.sort((a, b) => {
    const order = { overdue: 0, upcoming: 1, good: 2 };
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
    return (a.daysLeft ?? 999) - (b.daysLeft ?? 999);
  });

  return reminders;
}

// ── GET /api/owner/notifications ─────────────────────────────────
const getOwnerNotifications = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, type, title, message, is_read, meta, created_at
       FROM notifications WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 30`,
      [req.user.id]
    );
    res.json({ notifications: rows });
  } catch (err) {
    console.error('[getOwnerNotifications]', err);
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
};

// ── PATCH /api/owner/notifications/:id/read ──────────────────────
const markNotificationRead = async (req, res) => {
  try {
    await db.execute(
      'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Notification marked as read.' });
  } catch (err) {
    console.error('[markNotificationRead]', err);
    res.status(500).json({ error: 'Failed to update notification.' });
  }
};

// ── PATCH /api/owner/notifications/read-all ──────────────────────
const markAllNotificationsRead = async (req, res) => {
  try {
    await db.execute(
      'UPDATE notifications SET is_read = TRUE WHERE user_id = ?',
      [req.user.id]
    );
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    console.error('[markAllNotificationsRead]', err);
    res.status(500).json({ error: 'Failed to update notifications.' });
  }
};

// ── GET /api/owner/analytics ──────────────────────────────────────
const getOwnerAnalytics = async (req, res) => {
  try {
    const userId    = req.user.id;
    const vehicleId = req.query.vehicleId ? parseInt(req.query.vehicleId) : null;

    // ── 1. Summary ────────────────────────────────────────────────
    let summaryRows;
    if (vehicleId) {
      [summaryRows] = await db.execute(
        `SELECT COUNT(*) AS total_services,
                COALESCE(SUM(cost),0) AS total_spent,
                COALESCE(AVG(NULLIF(cost,0)),0) AS avg_cost,
                MAX(service_date) AS last_service_date,
                MIN(service_date) AS first_service_date
         FROM service_records
         WHERE owner_id = ? AND vehicle_id = ?`,
        [userId, vehicleId]
      );
    } else {
      [summaryRows] = await db.execute(
        `SELECT COUNT(*) AS total_services,
                COALESCE(SUM(cost),0) AS total_spent,
                COALESCE(AVG(NULLIF(cost,0)),0) AS avg_cost,
                MAX(service_date) AS last_service_date,
                MIN(service_date) AS first_service_date
         FROM service_records
         WHERE owner_id = ?`,
        [userId]
      );
    }
    const summary = summaryRows[0] || {};

    // ── 2. Cost by month (last 12 months) ─────────────────────────
    let costByMonth;
    if (vehicleId) {
      [costByMonth] = await db.execute(
        `SELECT DATE_FORMAT(service_date,'%Y-%m') AS month,
                COALESCE(SUM(cost),0) AS total_cost,
                COUNT(*) AS service_count
         FROM service_records
         WHERE owner_id = ? AND vehicle_id = ?
           AND service_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
         GROUP BY month ORDER BY month ASC`,
        [userId, vehicleId]
      );
    } else {
      [costByMonth] = await db.execute(
        `SELECT DATE_FORMAT(service_date,'%Y-%m') AS month,
                COALESCE(SUM(cost),0) AS total_cost,
                COUNT(*) AS service_count
         FROM service_records
         WHERE owner_id = ?
           AND service_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
         GROUP BY month ORDER BY month ASC`,
        [userId]
      );
    }

    // ── 3. Cost by service type ────────────────────────────────────
    let costByType;
    if (vehicleId) {
      [costByType] = await db.execute(
        `SELECT service_type,
                COALESCE(SUM(cost),0) AS total_cost,
                COUNT(*) AS count
         FROM service_records
         WHERE owner_id = ? AND vehicle_id = ?
         GROUP BY service_type ORDER BY total_cost DESC`,
        [userId, vehicleId]
      );
    } else {
      [costByType] = await db.execute(
        `SELECT service_type,
                COALESCE(SUM(cost),0) AS total_cost,
                COUNT(*) AS count
         FROM service_records
         WHERE owner_id = ?
         GROUP BY service_type ORDER BY total_cost DESC`,
        [userId]
      );
    }

    // ── 4. Cost by vehicle (only when no filter) ──────────────────
    let costByVehicle = [];
    if (!vehicleId) {
      [costByVehicle] = await db.execute(
        `SELECT CONCAT(v.make,' ',v.model) AS vehicle_name,
                v.license_plate,
                COALESCE(SUM(sr.cost),0) AS total_cost,
                COUNT(*) AS service_count
         FROM service_records sr
         JOIN vehicles v ON sr.vehicle_id = v.id
         WHERE sr.owner_id = ?
         GROUP BY sr.vehicle_id ORDER BY total_cost DESC`,
        [userId]
      );
    }

    // ── 5. Recent service records ─────────────────────────────────
    let recentServices;
    if (vehicleId) {
      [recentServices] = await db.execute(
        `SELECT sr.id, sr.service_type, sr.service_date, sr.cost,
                sr.next_service_date, sr.next_service_mileage, sr.payment_status,
                v.make, v.model, v.license_plate,
                g.garage_name
         FROM service_records sr
         JOIN vehicles v ON sr.vehicle_id = v.id
         LEFT JOIN garages g ON sr.garage_id = g.id
         WHERE sr.owner_id = ? AND sr.vehicle_id = ?
         ORDER BY sr.service_date DESC LIMIT 10`,
        [userId, vehicleId]
      );
    } else {
      [recentServices] = await db.execute(
        `SELECT sr.id, sr.service_type, sr.service_date, sr.cost,
                sr.next_service_date, sr.next_service_mileage, sr.payment_status,
                v.make, v.model, v.license_plate,
                g.garage_name
         FROM service_records sr
         JOIN vehicles v ON sr.vehicle_id = v.id
         LEFT JOIN garages g ON sr.garage_id = g.id
         WHERE sr.owner_id = ?
         ORDER BY sr.service_date DESC LIMIT 10`,
        [userId]
      );
    }

    // ── 6. Reminders ─────────────────────────────────────────────
    const [vehicleList] = await db.execute(
      `SELECT id, make, model, license_plate, mileage
       FROM vehicles WHERE owner_id = ? AND status = 'active'`,
      [userId]
    );

    // Gracefully handle missing service_intervals table
    let intervals = [];
    try {
      [intervals] = await db.execute('SELECT * FROM service_intervals');
    } catch (e) {
      console.warn('[analytics] service_intervals table missing, skipping reminders');
    }

    const [lastServices] = await db.execute(
      `SELECT vehicle_id, service_type,
              MAX(service_date) AS last_date,
              MAX(next_service_date) AS next_date,
              MAX(next_service_mileage) AS next_mileage
       FROM service_records
       WHERE owner_id = ?
       GROUP BY vehicle_id, service_type`,
      [userId]
    );

    const today     = new Date();
    const reminders = [];

    for (const veh of vehicleList) {
      for (const interval of intervals) {
        const last = lastServices.find(
          l => l.vehicle_id === veh.id && l.service_type === interval.service_type
        );

        let daysLeft = null, status = 'good', nextDate = null;

        if (last) {
          if (last.next_date) {
            nextDate = last.next_date;
            daysLeft = Math.floor((new Date(last.next_date) - today) / 86400000);
            status   = daysLeft < 0 ? 'overdue' : daysLeft <= 30 ? 'upcoming' : 'good';
          } else if (interval.interval_days) {
            const due = new Date(new Date(last.last_date).getTime() + interval.interval_days * 86400000);
            nextDate  = due.toISOString().split('T')[0];
            daysLeft  = Math.floor((due - today) / 86400000);
            status    = daysLeft < 0 ? 'overdue' : daysLeft <= 30 ? 'upcoming' : 'good';
          }
        } else if (interval.interval_days) {
          daysLeft = -999;
          status   = 'overdue';
        }

        if (status === 'overdue' || status === 'upcoming') {
          reminders.push({
            vehicleId:    veh.id,
            vehicleName:  `${veh.make} ${veh.model}`,
            licensePlate: veh.license_plate,
            serviceType:  interval.service_type,
            status,
            daysLeft,
            nextDate,
            nextMileage: last?.next_mileage || null,
          });
        }
      }
    }

    reminders.sort((a, b) => {
      if (a.status === 'overdue' && b.status !== 'overdue') return -1;
      if (b.status === 'overdue' && a.status !== 'overdue') return  1;
      return (a.daysLeft || 0) - (b.daysLeft || 0);
    });

    res.json({
      summary: {
        total_services:     parseInt(summary.total_services   || 0),
        total_spent:        parseFloat(summary.total_spent    || 0),
        avg_cost:           parseFloat(summary.avg_cost       || 0),
        last_service_date:  summary.last_service_date  || null,
        first_service_date: summary.first_service_date || null,
      },
      costByMonth,
      costByType,
      costByVehicle,
      recentServices,
      reminders: {
        overdue:  reminders.filter(r => r.status === 'overdue').length,
        upcoming: reminders.filter(r => r.status === 'upcoming').length,
        items:    reminders.slice(0, 20),
      },
    });

  } catch (err) {
    console.error('[getOwnerAnalytics]', err);
    res.status(500).json({ error: 'Failed to fetch analytics.', detail: err.message });
  }
};

// ── POST /api/owner/service-records (manual add from Services page) ──
const createManualServiceRecord = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      vehicle_id, service_type, date, status,
      mileage_at_service, cost, garage, notes,
    } = req.body;

    if (!vehicle_id || !service_type || !date) {
      return res.status(400).json({ error: 'vehicle_id, service_type and date are required.' });
    }

    // Verify vehicle belongs to this owner
    const [vRows] = await db.execute(
      'SELECT id, make, model FROM vehicles WHERE id = ? AND owner_id = ?',
      [vehicle_id, userId]
    );
    if (!vRows.length) return res.status(404).json({ error: 'Vehicle not found.' });

    // Predict next service date using service_intervals
    let prediction = null;
    try {
      const [intervals] = await db.execute(
        'SELECT * FROM service_intervals WHERE service_type = ? LIMIT 1',
        [service_type]
      );
      if (intervals.length) {
        const interval = intervals[0];
        const serviceDate = new Date(date);
        if (interval.interval_days) {
          const nextDate = new Date(serviceDate.getTime() + interval.interval_days * 86400000);
          const [prevRecords] = await db.execute(
            `SELECT service_date FROM service_records
             WHERE owner_id = ? AND service_type = ?
             ORDER BY service_date DESC LIMIT 5`,
            [userId, service_type]
          );
          let avgInterval = interval.interval_days;
          if (prevRecords.length >= 2) {
            const diffs = [];
            for (let i = 0; i < prevRecords.length - 1; i++) {
              diffs.push(Math.abs(
                (new Date(prevRecords[i].service_date) - new Date(prevRecords[i+1].service_date)) / 86400000
              ));
            }
            avgInterval = Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length);
          }
          prediction = {
            next_service_date:    nextDate.toISOString().split('T')[0],
            next_service_mileage: mileage_at_service ? parseInt(mileage_at_service) + (interval.interval_km || 0) : null,
            avg_interval_days:    avgInterval,
          };
        }
      }
    } catch (e) { /* prediction is optional */ }

    const [result] = await db.execute(
      `INSERT INTO service_records
         (service_request_id, vehicle_id, owner_id, service_type, service_date,
          mileage_at_service, cost, notes, next_service_date, next_service_mileage, payment_status)
       VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid')`,
      [
        vehicle_id, userId, service_type, date,
        mileage_at_service || null,
        cost ? parseFloat(cost) : 0,
        notes ? `${garage ? garage + ': ' : ''}${notes}` : (garage || null),
        prediction?.next_service_date    || null,
        prediction?.next_service_mileage || null,
      ]
    );

    // Update vehicle mileage if higher
    if (mileage_at_service) {
      await db.execute(
        'UPDATE vehicles SET mileage = ? WHERE id = ? AND mileage < ?',
        [mileage_at_service, vehicle_id, mileage_at_service]
      );
    }

    const [newRecord] = await db.execute(
      `SELECT sr.*, v.make, v.model, v.license_plate
       FROM service_records sr
       JOIN vehicles v ON sr.vehicle_id = v.id
       WHERE sr.id = ?`,
      [result.insertId]
    );

    res.status(201).json({ service: newRecord[0], prediction });
  } catch (err) {
    console.error('[createManualServiceRecord]', err);
    res.status(500).json({ error: 'Failed to save service record.', detail: err.message });
  }
};

// ── DELETE /api/owner/service-records/:id ─────────────────────────
const deleteServiceRecord = async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id FROM service_records WHERE id = ? AND owner_id = ?',
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Record not found.' });

    await db.execute('DELETE FROM service_records WHERE id = ?', [req.params.id]);
    res.json({ message: 'Service record deleted.' });
  } catch (err) {
    console.error('[deleteServiceRecord]', err);
    res.status(500).json({ error: 'Failed to delete service record.' });
  }
};

// ── GET /api/owner/reminders ─────────────────────────────────────
const getOwnerReminders = async (req, res) => {
  try {
    const reminders = await computeReminders(req.user.id);
    res.json({ reminders });
  } catch (err) {
    console.error('[getOwnerReminders]', err);
    res.status(500).json({ error: 'Failed to fetch reminders.' });
  }
};

// ── Notification sender for due/overdue services ──────────────────
async function sendReminderNotifications(userId) {
  try {
    const reminders = await computeReminders(userId);
    const due = reminders.filter(r => r.status === 'overdue' || r.status === 'upcoming');

    for (const r of due) {
      // Avoid duplicate notifications (check last 24h)
      const [existing] = await db.execute(
        `SELECT id FROM notifications
         WHERE user_id=? AND type='reminder'
           AND message LIKE ?
           AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
         LIMIT 1`,
        [userId, `%${r.serviceType}%${r.vehicleName}%`]
      );
      if (existing.length) continue;

      let title, message;
      if (r.status === 'overdue' && r.daysLeft === -999) {
        title   = `⚠️ ${r.serviceType} Never Done`;
        message = `${r.vehicleName} (${r.licensePlate}) has never had a ${r.serviceType}. Recommended every ${r.intervalDays} days.`;
      } else if (r.status === 'overdue') {
        title   = `🔴 Overdue: ${r.serviceType}`;
        message = `${r.vehicleName} (${r.licensePlate}) is ${Math.abs(r.daysLeft)} days overdue for ${r.serviceType}.`;
      } else {
        title   = `🔔 Due Soon: ${r.serviceType}`;
        message = `${r.vehicleName} (${r.licensePlate}) needs ${r.serviceType} in ${r.daysLeft} days (${r.nextDate}).`;
      }

      await db.execute(
        `INSERT INTO notifications (user_id, type, title, message, meta)
         VALUES (?, 'reminder', ?, ?, ?)`,
        [userId, title, message, JSON.stringify({
          vehicleId:   r.vehicleId,
          serviceType: r.serviceType,
          daysLeft:    r.daysLeft,
          nextDate:    r.nextDate,
        })]
      );
    }
  } catch (err) {
    console.error('[sendReminderNotifications]', err);
  }
}

// Export so server.js can call it for scheduled jobs
module.exports.sendReminderNotifications = sendReminderNotifications;
module.exports.computeReminders          = computeReminders;

module.exports = {
  getOwnerDashboard,
  getOwnerServiceRecords,
  getOwnerNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getOwnerAnalytics,
  createManualServiceRecord,
  deleteServiceRecord,
  getOwnerReminders,
  computeReminders,
  sendReminderNotifications,
};
