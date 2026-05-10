// src/controllers/garageController.js

const bcrypt = require('bcrypt');
const db = require('../config/db');
const { logAudit } = require('../utils/auditLogger');

// ── POST /api/auth/register-garage (extended registration) ────────
// This is called from authController but garage-specific logic is here
// The actual route registration stays in authController for backward compat

// ── GET /api/garage/profile ───────────────────────────────────────
const getGarageProfile = async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM garages WHERE user_id=?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ error: 'Garage profile not found.' });
    res.json({ garage: rows[0] });
  } catch (err) {
    console.error('[getGarageProfile]', err);
    res.status(500).json({ error: 'Failed to fetch garage profile.' });
  }
};

// ── PUT /api/garage/profile ───────────────────────────────────────
const updateGarageProfile = async (req, res) => {
  try {
    const { garageName, ownerName, phone, address, city, district, contactNumber, openingHours, servicesOffered, description } = req.body;
    const [rows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ error: 'Garage not found.' });

    await db.execute(
      `UPDATE garages
       SET garage_name=COALESCE(?,garage_name), owner_name=COALESCE(?,owner_name),
           phone=COALESCE(?,phone), address=COALESCE(?,address), city=COALESCE(?,city),
           district=COALESCE(?,district), contact_number=COALESCE(?,contact_number),
           opening_hours=COALESCE(?,opening_hours), services_offered=COALESCE(?,services_offered),
           description=COALESCE(?,description)
       WHERE user_id=?`,
      [garageName, ownerName, phone, address, city, district, contactNumber, openingHours, servicesOffered, description, req.user.id]
    );
    res.json({ message: 'Garage profile updated.' });
  } catch (err) {
    console.error('[updateGarageProfile]', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
};

// ── GET /api/garage/dashboard ─────────────────────────────────────
const getGarageDashboard = async (req, res) => {
  try {
    const [garageRows] = await db.execute('SELECT id, garage_name FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    // ── Core stats ────────────────────────────────────────────────
    const [[stats]] = await db.execute(
      `SELECT
         COUNT(*) AS total_requests,
         SUM(status='pending')    AS pending,
         SUM(status='accepted')   AS accepted,
         SUM(status='in_progress') AS in_progress,
         SUM(status='completed')  AS completed,
         SUM(status='rejected')   AS rejected,
         SUM(status='scheduled')  AS scheduled,
         SUM(CASE WHEN status='completed' THEN COALESCE(final_cost,0) ELSE 0 END) AS total_earnings
       FROM service_requests WHERE garage_id=?`, [garageId]
    );

    // ── Today's appointments ──────────────────────────────────────
    const [todayAppointments] = await db.execute(
      `SELECT sr.id, sr.service_type, sr.scheduled_at, sr.status,
              v.make, v.model, v.license_plate,
              u.name AS owner_name, u.phone AS owner_phone,
              a.scheduled_time, a.bay_number, a.scheduled_date
       FROM service_requests sr
       JOIN vehicles v ON sr.vehicle_id=v.id
       JOIN users u ON sr.owner_id=u.id
       LEFT JOIN appointments a ON a.service_request_id=sr.id
       WHERE sr.garage_id=?
         AND (DATE(sr.scheduled_at)=CURDATE() OR DATE(a.scheduled_date)=CURDATE())
       ORDER BY COALESCE(a.scheduled_time, TIME(sr.scheduled_at))`, [garageId]
    );

    // ── Recent service requests (last 5) ──────────────────────────
    const [recentRequests] = await db.execute(
      `SELECT sr.*, v.make, v.model, v.license_plate, u.name AS owner_name, u.phone AS owner_phone
       FROM service_requests sr
       JOIN vehicles v ON sr.vehicle_id=v.id
       JOIN users u ON sr.owner_id=u.id
       WHERE sr.garage_id=? ORDER BY sr.created_at DESC LIMIT 5`, [garageId]
    );

    // ── Weekly services + revenue (last 7 days) ───────────────────
    const [weekly] = await db.execute(
      `SELECT DATE(created_at) AS day_date,
              DAYNAME(created_at) AS day_name,
              COUNT(*) AS services,
              SUM(CASE WHEN status='completed' THEN COALESCE(final_cost,0) ELSE 0 END) AS revenue
       FROM service_requests
       WHERE garage_id=? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
       GROUP BY DATE(created_at) ORDER BY day_date ASC`, [garageId]
    );

    // ── Monthly revenue (last 6 months) ───────────────────────────
    const [monthly] = await db.execute(
      `SELECT DATE_FORMAT(created_at,'%b') AS month,
              DATE_FORMAT(created_at,'%Y-%m') AS month_key,
              SUM(CASE WHEN status='completed' THEN COALESCE(final_cost,0) ELSE 0 END) AS revenue
       FROM service_requests
       WHERE garage_id=? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY month_key ORDER BY month_key ASC`, [garageId]
    );

    // ── Service type breakdown ────────────────────────────────────
    const [serviceTypes] = await db.execute(
      `SELECT service_type, COUNT(*) AS count
       FROM service_requests WHERE garage_id=?
       GROUP BY service_type ORDER BY count DESC LIMIT 6`, [garageId]
    );
    const typeTotal = serviceTypes.reduce((s,r)=>s+parseInt(r.count),0);
    const typeColors = ['#00c2ff','#00e5a0','#ff6b35','#a78bfa','#ffb700','#8fa3c0'];
    const serviceTypeData = serviceTypes.map((r,i) => ({
      name:  r.service_type,
      value: typeTotal ? Math.round(parseInt(r.count)/typeTotal*100) : 0,
      count: parseInt(r.count),
      color: typeColors[i] || '#8fa3c0',
    }));

    // ── Customers (unique owners who sent requests to this garage) ─
    const [customers] = await db.execute(
      `SELECT u.id, u.name, u.email, u.phone,
              COUNT(sr.id) AS total_services,
              MAX(sr.created_at) AS last_service,
              GROUP_CONCAT(DISTINCT CONCAT(v.make,' ',v.model) SEPARATOR ', ') AS vehicles
       FROM service_requests sr
       JOIN users u ON sr.owner_id=u.id
       JOIN vehicles v ON sr.vehicle_id=v.id
       WHERE sr.garage_id=?
       GROUP BY u.id ORDER BY last_service DESC LIMIT 20`, [garageId]
    );

    res.json({
      stats: {
        total_requests: parseInt(stats.total_requests || 0),
        pending:        parseInt(stats.pending   || 0),
        accepted:       parseInt(stats.accepted  || 0),
        in_progress:    parseInt(stats.in_progress || 0),
        completed:      parseInt(stats.completed  || 0),
        rejected:       parseInt(stats.rejected   || 0),
        scheduled:      parseInt(stats.scheduled  || 0),
        total_earnings: parseFloat(stats.total_earnings || 0),
        today_appointments: todayAppointments.length,
      },
      todayAppointments,
      recentRequests,
      weekly,
      monthly,
      serviceTypeData,
      customers,
    });
  } catch (err) {
    console.error('[getGarageDashboard]', err);
    res.status(500).json({ error: 'Failed to fetch dashboard.', detail: err.message });
  }
};

// ── GET /api/garage/service-requests ─────────────────────────────
const getGarageServiceRequests = async (req, res) => {
  try {
    const [garageRows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    const { status } = req.query;
    let query = `
      SELECT sr.*, v.make, v.model, v.license_plate, v.color, v.mileage,
             u.name AS owner_name, u.email AS owner_email, u.phone AS owner_phone
      FROM service_requests sr
      JOIN vehicles v ON sr.vehicle_id=v.id
      JOIN users u ON sr.owner_id=u.id
      WHERE sr.garage_id=?
    `;
    const params = [garageId];
    if (status) { query += ' AND sr.status=?'; params.push(status); }
    query += ' ORDER BY sr.created_at DESC';

    const [rows] = await db.execute(query, params);
    res.json({ serviceRequests: rows });
  } catch (err) {
    console.error('[getGarageServiceRequests]', err);
    res.status(500).json({ error: 'Failed to fetch service requests.' });
  }
};

// ── PATCH /api/garage/service-requests/:id ────────────────────────
const updateServiceRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, estimatedCost, finalCost, rejectionReason, garageNotes } = req.body;

    const [garageRows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    const [srRows] = await db.execute('SELECT * FROM service_requests WHERE id=? AND garage_id=?', [id, garageId]);
    if (!srRows.length) return res.status(404).json({ error: 'Service request not found.' });

    const updates = [];
    const params  = [];
    if (status)          { updates.push('status=?');           params.push(status); }
    if (estimatedCost)   { updates.push('estimated_cost=?');   params.push(estimatedCost); }
    if (finalCost)       { updates.push('final_cost=?');       params.push(finalCost); }
    if (rejectionReason) { updates.push('rejection_reason=?'); params.push(rejectionReason); }
    if (garageNotes)     { updates.push('garage_notes=?');     params.push(garageNotes); }
    if (status === 'completed') { updates.push('completed_at=NOW()'); }

    if (!updates.length) return res.status(400).json({ error: 'Nothing to update.' });

    params.push(id);
    await db.execute(`UPDATE service_requests SET ${updates.join(',')} WHERE id=?`, params);

    if (status === 'completed') {
      const sr = srRows[0];
      await db.execute(
        `INSERT INTO service_records (service_request_id,vehicle_id,owner_id,garage_id,service_type,service_date,cost,payment_status)
         VALUES (?,?,?,?,?,CURDATE(),?,'unpaid')
         ON DUPLICATE KEY UPDATE cost=VALUES(cost), updated_at=NOW()`,
        [id, sr.vehicle_id, sr.owner_id, garageId, sr.service_type, finalCost || 0]
      ).catch(() => {});
    }

    res.json({ message: 'Service request updated.' });
  } catch (err) {
    console.error('[updateServiceRequest]', err);
    res.status(500).json({ error: 'Failed to update service request.' });
  }
};

// ── GET /api/garage/earnings ──────────────────────────────────────
const getEarnings = async (req, res) => {
  try {
    const [garageRows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    const [monthly] = await db.execute(
      `SELECT DATE_FORMAT(service_date,'%Y-%m') AS month, SUM(cost) AS revenue, COUNT(*) AS jobs
       FROM service_records WHERE garage_id=?
       GROUP BY month ORDER BY month DESC LIMIT 12`, [garageId]
    );

    const [[totals]] = await db.execute(
      `SELECT SUM(final_cost) AS total_revenue, COUNT(*) AS total_jobs
       FROM service_requests WHERE garage_id=? AND status='completed'`, [garageId]
    );

    res.json({ monthly, totals });
  } catch (err) {
    console.error('[getEarnings]', err);
    res.status(500).json({ error: 'Failed to fetch earnings.' });
  }
};

// ── GET /api/owner/garages ────────────────────────────────────────
const getApprovedGarages = async (req, res) => {
  try {
    // Detect which optional columns exist (safe on old schema before migration)
    const [cols] = await db.execute(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'garages'
       AND COLUMN_NAME IN ('service_type','opening_hours','district','contact_number')`
    );
    const existing = new Set(cols.map(c => c.COLUMN_NAME));

    const optionals = [
      existing.has('service_type')   ? 'g.service_type'   : "'garage' AS service_type",
      existing.has('opening_hours')  ? 'g.opening_hours'  : 'NULL AS opening_hours',
      existing.has('district')       ? 'g.district'       : 'NULL AS district',
      existing.has('contact_number') ? 'g.contact_number' : 'g.phone AS contact_number',
    ].join(', ');

    const [rows] = await db.execute(
      `SELECT g.id, g.garage_name, g.owner_name, g.email, g.phone,
              g.address, g.city, g.services_offered, g.description, g.rating,
              ${optionals}
       FROM garages g
       WHERE g.approval_status = 'approved'
       ORDER BY g.garage_name`
    );
    res.json({ garages: rows });
  } catch (err) {
    console.error('[getApprovedGarages]', err);
    res.status(500).json({ error: 'Failed to fetch garages.' });
  }
};

// ═══════════════════════ ADMIN GARAGE ENDPOINTS ═══════════════════════

// ── GET /api/admin/garages/pending ────────────────────────────────
const getPendingGarages = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT g.*, u.name AS user_name, u.email AS user_email, u.phone AS user_phone, u.created_at AS user_created_at
       FROM garages g JOIN users u ON g.user_id=u.id
       WHERE g.approval_status='pending'
       ORDER BY g.created_at DESC`
    );
    res.json({ garages: rows });
  } catch (err) {
    console.error('[getPendingGarages]', err);
    res.status(500).json({ error: 'Failed to fetch pending garages.' });
  }
};

// ── GET /api/admin/garages ────────────────────────────────────────
const getAllGaragesAdmin = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = `
      SELECT g.*, u.name AS user_name, u.email AS user_email, u.phone AS user_phone
      FROM garages g JOIN users u ON g.user_id=u.id WHERE 1=1
    `;
    const params = [];
    if (status) { query += ' AND g.approval_status=?'; params.push(status); }
    if (search) {
      query += ' AND (g.garage_name LIKE ? OR g.city LIKE ? OR u.email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    query += ' ORDER BY g.created_at DESC';
    const [rows] = await db.execute(query, params);
    res.json({ garages: rows });
  } catch (err) {
    console.error('[getAllGaragesAdmin]', err);
    res.status(500).json({ error: 'Failed to fetch garages.' });
  }
};

// ── PATCH /api/admin/garages/:id/approve ─────────────────────────
const approveGarage = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const adminId  = req.user.id;
    const garageId = parseInt(req.params.id);

    const [garages] = await conn.execute(
      `SELECT g.*, u.id AS uid FROM garages g JOIN users u ON g.user_id=u.id WHERE g.id=? AND g.approval_status='pending'`,
      [garageId]
    );
    if (!garages.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'Garage not found or already processed.' });
    }
    const g = garages[0];

    await conn.execute(
      `UPDATE garages SET approval_status='approved', status='approved', approved_by=?, approved_at=NOW() WHERE id=?`,
      [adminId, garageId]
    );
    await conn.execute(
      `UPDATE users SET status='approved', approved_by=?, approved_at=NOW() WHERE id=?`,
      [adminId, g.user_id]
    );

    await conn.execute(
      `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'approval','Garage Registration Approved',?,?)`,
      [g.user_id, 'Congratulations! Your garage registration has been approved. You can now log in and access your dashboard.',
       JSON.stringify({ garageId })]
    ).catch(() => {});

    await conn.commit();

    await logAudit({ userId: adminId, action: 'APPROVE_GARAGE', entity: 'garage', entityId: garageId,
      details: { garageName: g.garage_name, userId: g.user_id }, ipAddress: req.ip });

    res.json({ message: 'Garage approved successfully.' });
  } catch (err) {
    await conn.rollback();
    console.error('[approveGarage]', err);
    res.status(500).json({ error: 'Failed to approve garage.' });
  } finally {
    conn.release();
  }
};

// ── PATCH /api/admin/garages/:id/reject ──────────────────────────
const rejectGarage = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const adminId  = req.user.id;
    const garageId = parseInt(req.params.id);
    const { reason } = req.body;

    if (!reason) return res.status(400).json({ error: 'Rejection reason is required.' });

    const [garages] = await conn.execute(
      `SELECT g.*, u.id AS uid FROM garages g JOIN users u ON g.user_id=u.id WHERE g.id=? AND g.approval_status='pending'`,
      [garageId]
    );
    if (!garages.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'Garage not found or already processed.' });
    }
    const g = garages[0];

    await conn.execute(
      `UPDATE garages SET approval_status='rejected', status='rejected', rejection_reason=?, rejected_at=NOW(), approved_by=? WHERE id=?`,
      [reason, adminId, garageId]
    );
    await conn.execute(
      `UPDATE users SET status='rejected', rejection_reason=? WHERE id=?`,
      [reason, g.user_id]
    );

    await conn.execute(
      `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'approval','Garage Registration Rejected',?,?)`,
      [g.user_id, `Your garage registration was rejected. Reason: ${reason}`,
       JSON.stringify({ garageId, reason })]
    ).catch(() => {});

    await conn.commit();

    await logAudit({ userId: adminId, action: 'REJECT_GARAGE', entity: 'garage', entityId: garageId,
      details: { reason, garageName: g.garage_name }, ipAddress: req.ip });

    res.json({ message: 'Garage rejected.' });
  } catch (err) {
    await conn.rollback();
    console.error('[rejectGarage]', err);
    res.status(500).json({ error: 'Failed to reject garage.' });
  } finally {
    conn.release();
  }
};

// ── GET /api/garage/customers ────────────────────────────────────
const getGarageCustomers = async (req, res) => {
  try {
    const [garageRows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    const { search } = req.query;
    let query = `
      SELECT u.id, u.name, u.email, u.phone,
             COUNT(sr.id)         AS total_services,
             MAX(sr.created_at)   AS last_service,
             SUM(CASE WHEN sr.status='completed' THEN COALESCE(sr.final_cost,0) ELSE 0 END) AS total_spent,
             GROUP_CONCAT(DISTINCT CONCAT(v.make,' ',v.model,' (',v.license_plate,')') SEPARATOR ' | ') AS vehicles
      FROM service_requests sr
      JOIN users u ON sr.owner_id=u.id
      JOIN vehicles v ON sr.vehicle_id=v.id
      WHERE sr.garage_id=?
    `;
    const params = [garageId];
    if (search) {
      query += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    query += ' GROUP BY u.id ORDER BY last_service DESC';

    const [customers] = await db.execute(query, params);
    res.json({ customers });
  } catch (err) {
    console.error('[getGarageCustomers]', err);
    res.status(500).json({ error: 'Failed to fetch customers.' });
  }
};

module.exports = {
  getGarageProfile, updateGarageProfile, getGarageDashboard,
  getGarageServiceRequests, updateServiceRequest, getEarnings,
  getApprovedGarages, getPendingGarages, getAllGaragesAdmin,
  approveGarage, rejectGarage,
  getGarageCustomers,
};
