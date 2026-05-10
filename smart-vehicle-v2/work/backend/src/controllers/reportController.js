const PDFDocument = require('pdfkit');
const db          = require('../config/db');

// ── Helpers ───────────────────────────────────────────────────────
const BRAND = '#0284c7';

function buildPDF(title, subtitle, callback) {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });

  // Header bar
  doc.rect(0, 0, doc.page.width, 80).fill(BRAND);
  doc.fillColor('white').fontSize(20).font('Helvetica-Bold')
     .text(title, 50, 22);
  doc.fillColor('rgba(255,255,255,0.8)').fontSize(10).font('Helvetica')
     .text(subtitle, 50, 50);

  // Generated timestamp
  doc.fillColor('#64748b').fontSize(9)
     .text(`Generated: ${new Date().toLocaleString('en-GB')}`, 50, 90);

  doc.moveDown(2);

  callback(doc);

  doc.end();
  return doc;
}

function drawTable(doc, headers, rows, startY) {
  const colWidth  = (doc.page.width - 100) / headers.length;
  let   y         = startY || doc.y;
  const rowHeight = 22;

  // Header row
  doc.rect(50, y, doc.page.width - 100, rowHeight).fill('#f1f5f9');
  headers.forEach((h, i) => {
    doc.fillColor('#334155').fontSize(8).font('Helvetica-Bold')
       .text(h, 55 + i * colWidth, y + 7, { width: colWidth - 8 });
  });
  y += rowHeight;

  // Data rows
  rows.forEach((row, ri) => {
    if (y > doc.page.height - 80) {
      doc.addPage();
      y = 50;
    }
    if (ri % 2 === 0) {
      doc.rect(50, y, doc.page.width - 100, rowHeight).fill('#f8fafc');
    }
    row.forEach((cell, i) => {
      doc.fillColor('#475569').fontSize(8).font('Helvetica')
         .text(String(cell ?? '—'), 55 + i * colWidth, y + 7, { width: colWidth - 8 });
    });
    y += rowHeight;
  });

  // Bottom border
  doc.moveTo(50, y).lineTo(doc.page.width - 50, y).strokeColor('#e2e8f0').stroke();
  return y + 10;
}

function toCSV(headers, rows) {
  const escape = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [
    headers.map(escape).join(','),
    ...rows.map(row => row.map(escape).join(',')),
  ].join('\n');
}

// ── Owner: Service History PDF ────────────────────────────────────
const ownerServiceHistoryPDF = async (req, res) => {
  try {
    const userId    = req.user.id;
    const vehicleId = req.query.vehicleId ? parseInt(req.query.vehicleId) : null;

    // Get owner info
    const [[owner]] = await db.execute('SELECT name, email FROM users WHERE id=?', [userId]);

    // Get records
    let records;
    if (vehicleId) {
      [records] = await db.execute(
        `SELECT sr.service_type, sr.service_date, sr.cost, sr.mileage_at_service,
                sr.notes, sr.payment_status, sr.next_service_date,
                v.make, v.model, v.license_plate, g.garage_name
         FROM service_records sr
         JOIN vehicles v ON sr.vehicle_id = v.id
         LEFT JOIN garages g ON sr.garage_id = g.id
         WHERE sr.owner_id = ? AND sr.vehicle_id = ?
         ORDER BY sr.service_date DESC`,
        [userId, vehicleId]
      );
    } else {
      [records] = await db.execute(
        `SELECT sr.service_type, sr.service_date, sr.cost, sr.mileage_at_service,
                sr.notes, sr.payment_status, sr.next_service_date,
                v.make, v.model, v.license_plate, g.garage_name
         FROM service_records sr
         JOIN vehicles v ON sr.vehicle_id = v.id
         LEFT JOIN garages g ON sr.garage_id = g.id
         WHERE sr.owner_id = ?
         ORDER BY sr.service_date DESC`,
        [userId]
      );
    }

    const totalCost = records.reduce((s, r) => s + parseFloat(r.cost || 0), 0);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="service-history.pdf"');

    const doc = buildPDF(
      'Service History Report',
      `Owner: ${owner.name} | ${owner.email}`,
      (doc) => {
        // Summary box
        doc.rect(50, doc.y, doc.page.width - 100, 50).fill('#eff6ff');
        const sy = doc.y + 10;
        doc.fillColor(BRAND).fontSize(11).font('Helvetica-Bold')
           .text(`Total Records: ${records.length}`, 60, sy);
        doc.fillColor('#475569').fontSize(10).font('Helvetica')
           .text(`Total Spent: LKR ${totalCost.toLocaleString()}`, 60, sy + 18);
        doc.moveDown(4);

        if (records.length === 0) {
          doc.fillColor('#94a3b8').fontSize(12).text('No service records found.', { align: 'center' });
          return;
        }

        // Section title
        doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold')
           .text('Service Records', 50, doc.y + 10);
        doc.moveDown(0.5);

        drawTable(doc,
          ['Date', 'Vehicle', 'Service Type', 'Mileage (km)', 'Cost (LKR)', 'Garage', 'Status'],
          records.map(r => [
            new Date(r.service_date).toLocaleDateString('en-GB'),
            `${r.make} ${r.model}\n${r.license_plate}`,
            r.service_type,
            r.mileage_at_service?.toLocaleString() || '—',
            parseFloat(r.cost || 0).toLocaleString(),
            r.garage_name || '—',
            r.payment_status,
          ])
        );
      }
    );

    doc.pipe(res);
  } catch (err) {
    console.error('[ownerServiceHistoryPDF]', err);
    res.status(500).json({ error: 'Failed to generate PDF.' });
  }
};

// ── Owner: Maintenance Analysis PDF ──────────────────────────────
const ownerMaintenancePDF = async (req, res) => {
  try {
    const userId = req.user.id;
    const [[owner]] = await db.execute('SELECT name, email FROM users WHERE id=?', [userId]);

    // Cost by type
    const [byType] = await db.execute(
      `SELECT service_type, COUNT(*) AS cnt, SUM(cost) AS total
       FROM service_records WHERE owner_id=?
       GROUP BY service_type ORDER BY total DESC`,
      [userId]
    );

    // Cost by month last 12
    const [byMonth] = await db.execute(
      `SELECT DATE_FORMAT(service_date,'%Y-%m') AS month,
              COUNT(*) AS cnt, SUM(cost) AS total
       FROM service_records WHERE owner_id=?
         AND service_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
       GROUP BY month ORDER BY month`,
      [userId]
    );

    // Per vehicle
    const [byVehicle] = await db.execute(
      `SELECT CONCAT(v.make,' ',v.model) AS vehicle, v.license_plate,
              COUNT(*) AS cnt, SUM(sr.cost) AS total
       FROM service_records sr JOIN vehicles v ON sr.vehicle_id=v.id
       WHERE sr.owner_id=?
       GROUP BY sr.vehicle_id ORDER BY total DESC`,
      [userId]
    );

    // Reminders
    const [overdue] = await db.execute(
      `SELECT si.service_type, CONCAT(v.make,' ',v.model) AS vehicle, v.license_plate,
              MAX(sr.next_service_date) AS due_date
       FROM service_records sr
       JOIN vehicles v ON sr.vehicle_id=v.id
       JOIN service_intervals si ON sr.service_type=si.service_type
       WHERE sr.owner_id=? AND sr.next_service_date < CURDATE()
       GROUP BY sr.vehicle_id, sr.service_type`,
      [userId]
    );

    const grandTotal = byType.reduce((s, r) => s + parseFloat(r.total || 0), 0);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="maintenance-analysis.pdf"');

    const doc = buildPDF(
      'Maintenance Analysis Report',
      `Owner: ${owner.name} | Generated ${new Date().toLocaleDateString('en-GB')}`,
      (doc) => {
        // KPI summary
        doc.rect(50, doc.y, doc.page.width - 100, 55).fill('#eff6ff');
        const ky = doc.y + 10;
        const kw = (doc.page.width - 100) / 3;
        [
          ['Total Services', byType.reduce((s,r)=>s+parseInt(r.cnt),0)],
          ['Total Spent', `LKR ${grandTotal.toLocaleString()}`],
          ['Overdue Items', overdue.length],
        ].forEach(([label, val], i) => {
          doc.fillColor('#64748b').fontSize(8).font('Helvetica').text(label, 60 + i*kw, ky);
          doc.fillColor(BRAND).fontSize(13).font('Helvetica-Bold').text(String(val), 60 + i*kw, ky+14);
        });
        doc.moveDown(4.5);

        // By service type
        doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold').text('Cost by Service Type');
        doc.moveDown(0.4);
        drawTable(doc, ['Service Type', 'Count', 'Total Cost (LKR)', '% of Total'],
          byType.map(r => {
            const pct = grandTotal ? (parseFloat(r.total)/grandTotal*100).toFixed(1) : 0;
            return [r.service_type, r.cnt, parseFloat(r.total||0).toLocaleString(), `${pct}%`];
          })
        );
        doc.moveDown(1);

        // By month
        doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold').text('Monthly Spending (Last 12 Months)');
        doc.moveDown(0.4);
        drawTable(doc, ['Month', 'Services', 'Total Cost (LKR)'],
          byMonth.map(r => [r.month, r.cnt, parseFloat(r.total||0).toLocaleString()])
        );
        doc.moveDown(1);

        // By vehicle
        if (byVehicle.length > 0) {
          doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold').text('Cost by Vehicle');
          doc.moveDown(0.4);
          drawTable(doc, ['Vehicle', 'Plate', 'Services', 'Total Cost (LKR)'],
            byVehicle.map(r => [r.vehicle, r.license_plate, r.cnt, parseFloat(r.total||0).toLocaleString()])
          );
          doc.moveDown(1);
        }

        // Overdue reminders
        if (overdue.length > 0) {
          doc.fillColor('#dc2626').fontSize(12).font('Helvetica-Bold').text(`⚠ Overdue Services (${overdue.length})`);
          doc.moveDown(0.4);
          drawTable(doc, ['Service Type', 'Vehicle', 'Plate', 'Due Date'],
            overdue.map(r => [
              r.service_type, r.vehicle, r.license_plate,
              r.due_date ? new Date(r.due_date).toLocaleDateString('en-GB') : '—',
            ])
          );
        }
      }
    );

    doc.pipe(res);
  } catch (err) {
    console.error('[ownerMaintenancePDF]', err);
    res.status(500).json({ error: 'Failed to generate PDF.' });
  }
};

// ── Admin: User Activity Report ───────────────────────────────────
const adminUserActivityReport = async (req, res) => {
  const { format = 'pdf', dateFrom, dateTo } = req.query;

  try {
    const from = dateFrom || '2020-01-01';
    const to   = dateTo   || new Date().toISOString().split('T')[0];

    const [users] = await db.execute(
      `SELECT u.id, u.name, u.email, u.role, u.status, u.is_verified,
              u.created_at, u.approved_at,
              COUNT(al.id) AS login_count
       FROM users u
       LEFT JOIN audit_logs al ON al.user_id=u.id AND al.action='LOGIN'
         AND al.created_at BETWEEN ? AND ?
       WHERE u.created_at BETWEEN ? AND ?
       GROUP BY u.id ORDER BY u.created_at DESC`,
      [from, to + ' 23:59:59', from, to + ' 23:59:59']
    );

    const headers = ['ID', 'Name', 'Email', 'Role', 'Status', 'Verified', 'Logins', 'Registered'];
    const rows    = users.map(u => [
      u.id, u.name, u.email, u.role, u.status,
      u.is_verified ? 'Yes' : 'No', u.login_count,
      new Date(u.created_at).toLocaleDateString('en-GB'),
    ]);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="user-activity.csv"');
      return res.send(toCSV(headers, rows));
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="user-activity.pdf"');
    const doc = buildPDF('User Activity Report', `Period: ${from} → ${to}`, (doc) => {
      // Summary
      const roles = {};
      users.forEach(u => { roles[u.role] = (roles[u.role]||0) + 1; });
      doc.fillColor('#475569').fontSize(10).font('Helvetica')
         .text(`Total Users: ${users.length}  |  Owners: ${roles.owner||0}  |  Garages: ${roles.garage_admin||0}  |  Admins: ${roles.system_admin||0}`);
      doc.moveDown(1);
      drawTable(doc, headers, rows);
    });
    doc.pipe(res);
  } catch (err) {
    console.error('[adminUserActivityReport]', err);
    res.status(500).json({ error: 'Failed to generate report.' });
  }
};

// ── Admin: Service Usage Report ───────────────────────────────────
const adminServiceUsageReport = async (req, res) => {
  const { format = 'pdf', dateFrom, dateTo } = req.query;

  try {
    const from = dateFrom || '2020-01-01';
    const to   = dateTo   || new Date().toISOString().split('T')[0];

    const [byType] = await db.execute(
      `SELECT sr.service_type, COUNT(*) AS total,
              SUM(sr.cost) AS revenue,
              AVG(sr.cost) AS avg_cost,
              COUNT(DISTINCT sr.vehicle_id) AS unique_vehicles
       FROM service_records sr
       WHERE sr.service_date BETWEEN ? AND ?
       GROUP BY sr.service_type ORDER BY total DESC`,
      [from, to]
    );

    const [monthly] = await db.execute(
      `SELECT DATE_FORMAT(service_date,'%Y-%m') AS month,
              COUNT(*) AS services, SUM(cost) AS revenue
       FROM service_records
       WHERE service_date BETWEEN ? AND ?
       GROUP BY month ORDER BY month`,
      [from, to]
    );

    const headers = ['Service Type', 'Total Count', 'Unique Vehicles', 'Avg Cost (LKR)', 'Total Revenue (LKR)'];
    const rows    = byType.map(r => [
      r.service_type, r.total, r.unique_vehicles,
      parseFloat(r.avg_cost||0).toFixed(0),
      parseFloat(r.revenue||0).toLocaleString(),
    ]);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="service-usage.csv"');
      return res.send(toCSV(headers, rows));
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="service-usage.pdf"');
    const doc = buildPDF('Service Usage Report', `Period: ${from} → ${to}`, (doc) => {
      const total    = byType.reduce((s,r)=>s+parseInt(r.total),0);
      const revenue  = byType.reduce((s,r)=>s+parseFloat(r.revenue||0),0);
      doc.fillColor('#475569').fontSize(10).font('Helvetica')
         .text(`Total Services: ${total}  |  Total Revenue: LKR ${revenue.toLocaleString()}`);
      doc.moveDown(1);
      doc.fillColor('#1e293b').fontSize(11).font('Helvetica-Bold').text('By Service Type');
      doc.moveDown(0.4);
      drawTable(doc, headers, rows);
      doc.moveDown(1);
      doc.fillColor('#1e293b').fontSize(11).font('Helvetica-Bold').text('Monthly Breakdown');
      doc.moveDown(0.4);
      drawTable(doc, ['Month', 'Services', 'Revenue (LKR)'],
        monthly.map(r => [r.month, r.services, parseFloat(r.revenue||0).toLocaleString()])
      );
    });
    doc.pipe(res);
  } catch (err) {
    console.error('[adminServiceUsageReport]', err);
    res.status(500).json({ error: 'Failed to generate report.' });
  }
};

// ── Admin: Revenue Report ─────────────────────────────────────────
const adminRevenueReport = async (req, res) => {
  const { format = 'pdf', dateFrom, dateTo } = req.query;

  try {
    const from = dateFrom || '2020-01-01';
    const to   = dateTo   || new Date().toISOString().split('T')[0];

    const [byGarage] = await db.execute(
      `SELECT g.garage_name, g.city,
              COUNT(sr.id) AS services,
              SUM(sr.cost) AS revenue,
              AVG(sr.cost) AS avg_cost
       FROM service_records sr
       JOIN garages g ON sr.garage_id=g.id
       WHERE sr.service_date BETWEEN ? AND ?
       GROUP BY sr.garage_id ORDER BY revenue DESC`,
      [from, to]
    );

    const [monthly] = await db.execute(
      `SELECT DATE_FORMAT(service_date,'%Y-%m') AS month, SUM(cost) AS revenue
       FROM service_records WHERE service_date BETWEEN ? AND ?
       GROUP BY month ORDER BY month`,
      [from, to]
    );

    const headers = ['Garage', 'City', 'Services', 'Avg Cost (LKR)', 'Total Revenue (LKR)'];
    const rows    = byGarage.map(r => [
      r.garage_name, r.city||'—', r.services,
      parseFloat(r.avg_cost||0).toFixed(0),
      parseFloat(r.revenue||0).toLocaleString(),
    ]);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="revenue.csv"');
      return res.send(toCSV(headers, rows));
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="revenue.pdf"');
    const doc = buildPDF('Revenue Report', `Period: ${from} → ${to}`, (doc) => {
      const total = byGarage.reduce((s,r)=>s+parseFloat(r.revenue||0),0);
      doc.fillColor('#475569').fontSize(10).font('Helvetica')
         .text(`Grand Total Revenue: LKR ${total.toLocaleString()}`);
      doc.moveDown(1);
      doc.fillColor('#1e293b').fontSize(11).font('Helvetica-Bold').text('Revenue by Service Center');
      doc.moveDown(0.4);
      drawTable(doc, headers, rows);
      doc.moveDown(1);
      doc.fillColor('#1e293b').fontSize(11).font('Helvetica-Bold').text('Monthly Revenue Trend');
      doc.moveDown(0.4);
      drawTable(doc, ['Month', 'Revenue (LKR)'],
        monthly.map(r => [r.month, parseFloat(r.revenue||0).toLocaleString()])
      );
    });
    doc.pipe(res);
  } catch (err) {
    console.error('[adminRevenueReport]', err);
    res.status(500).json({ error: 'Failed to generate report.' });
  }
};

// ── Admin: Vehicle Health Report ──────────────────────────────────
const adminVehicleHealthReport = async (req, res) => {
  const { format = 'pdf', dateFrom, dateTo } = req.query;

  try {
    const from = dateFrom || '2020-01-01';
    const to   = dateTo   || new Date().toISOString().split('T')[0];

    const [vehicles] = await db.execute(
      `SELECT v.make, v.model, v.license_plate, v.mileage, v.status,
              u.name AS owner_name,
              COUNT(sr.id) AS service_count,
              MAX(sr.service_date) AS last_service,
              SUM(sr.cost) AS total_cost
       FROM vehicles v
       JOIN users u ON v.owner_id=u.id
       LEFT JOIN service_records sr ON sr.vehicle_id=v.id
         AND sr.service_date BETWEEN ? AND ?
       WHERE v.registration_status='approved'
       GROUP BY v.id ORDER BY last_service DESC`,
      [from, to]
    );

    const [overdueList] = await db.execute(
      `SELECT v.make, v.model, v.license_plate,
              sr.service_type, sr.next_service_date,
              u.name AS owner_name, u.email AS owner_email
       FROM service_records sr
       JOIN vehicles v ON sr.vehicle_id=v.id
       JOIN users u ON v.owner_id=u.id
       WHERE sr.next_service_date < CURDATE()
         AND sr.next_service_date IS NOT NULL
       ORDER BY sr.next_service_date ASC`,
      []
    );

    const headers = ['Vehicle', 'Plate', 'Owner', 'Mileage (km)', 'Services', 'Last Service', 'Total Spent (LKR)'];
    const rows    = vehicles.map(v => [
      `${v.make} ${v.model}`, v.license_plate, v.owner_name,
      (v.mileage||0).toLocaleString(), v.service_count||0,
      v.last_service ? new Date(v.last_service).toLocaleDateString('en-GB') : 'Never',
      parseFloat(v.total_cost||0).toLocaleString(),
    ]);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="vehicle-health.csv"');
      return res.send(toCSV(headers, rows));
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="vehicle-health.pdf"');
    const doc = buildPDF('Vehicle Health Report', `Period: ${from} → ${to}`, (doc) => {
      doc.fillColor('#475569').fontSize(10).font('Helvetica')
         .text(`Total Vehicles: ${vehicles.length}  |  Overdue Services: ${overdueList.length}`);
      doc.moveDown(1);
      doc.fillColor('#1e293b').fontSize(11).font('Helvetica-Bold').text('Vehicle Service Summary');
      doc.moveDown(0.4);
      drawTable(doc, headers, rows);

      if (overdueList.length > 0) {
        doc.moveDown(1);
        doc.fillColor('#dc2626').fontSize(11).font('Helvetica-Bold')
           .text(`⚠ Overdue Services (${overdueList.length})`);
        doc.moveDown(0.4);
        drawTable(doc,
          ['Vehicle', 'Plate', 'Owner', 'Service Type', 'Due Date'],
          overdueList.map(r => [
            `${r.make} ${r.model}`, r.license_plate, r.owner_name,
            r.service_type,
            new Date(r.next_service_date).toLocaleDateString('en-GB'),
          ])
        );
      }
    });
    doc.pipe(res);
  } catch (err) {
    console.error('[adminVehicleHealthReport]', err);
    res.status(500).json({ error: 'Failed to generate report.' });
  }
};

module.exports = {
  ownerServiceHistoryPDF,
  ownerMaintenancePDF,
  adminUserActivityReport,
  adminServiceUsageReport,
  adminRevenueReport,
  adminVehicleHealthReport,
};
