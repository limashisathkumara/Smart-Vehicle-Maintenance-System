// src/controllers/serviceRequestController.js

const db = require('../config/db');
const { logAudit } = require('../utils/auditLogger');

// ── POST /api/owner/service-requests ─────────────────────────────
// Owner submits a service request to a specific garage.
const createServiceRequest = async (req, res) => {
  try {
    const { vehicleId, garageId, serviceType, preferredDate, description } = req.body;

    if (!vehicleId || !garageId || !serviceType) {
      return res.status(400).json({ error: 'vehicleId, garageId and serviceType are required.' });
    }

    // Verify owner owns this vehicle
    const [vehicleRows] = await db.execute(
      `SELECT id FROM vehicles WHERE id = ? AND owner_id = ? AND registration_status = 'approved'`,
      [vehicleId, req.user.id]
    );
    if (!vehicleRows.length) {
      return res.status(403).json({ error: 'Vehicle not found or not approved.' });
    }

    // Verify garage is approved
    const [garageRows] = await db.execute(
      `SELECT id FROM garages WHERE id = ? AND approval_status = 'approved'`,
      [garageId]
    );
    if (!garageRows.length) {
      return res.status(404).json({ error: 'Garage not found or not approved.' });
    }

    const [result] = await db.execute(
      `INSERT INTO service_requests (owner_id, vehicle_id, garage_id, service_type, preferred_date, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, vehicleId, garageId, serviceType, preferredDate || null, description || null]
    );

    // Notify garage admin
    const [garageAdminRows] = await db.execute(
      'SELECT user_id FROM garages WHERE id = ?',
      [garageId]
    );
    if (garageAdminRows.length) {
      const [vehicleInfo] = await db.execute('SELECT make, model, license_plate FROM vehicles WHERE id = ?', [vehicleId]);
      await db.execute(
        `INSERT INTO notifications (user_id, type, title, message, meta)
         VALUES (?, 'request', 'New Service Request', ?, ?)`,
        [
          garageAdminRows[0].user_id,
          `New ${serviceType} request for ${vehicleInfo[0].make} ${vehicleInfo[0].model} (${vehicleInfo[0].license_plate}).`,
          JSON.stringify({ requestId: result.insertId, vehicleId }),
        ]
      );
    }

    await logAudit({
      userId: req.user.id, action: 'CREATE_SERVICE_REQUEST',
      entity: 'service_request', entityId: result.insertId,
      details: { serviceType, garageId, vehicleId },
      ipAddress: req.ip,
    });

    res.status(201).json({ message: 'Service request submitted.', requestId: result.insertId });
  } catch (err) {
    console.error('[createServiceRequest]', err);
    res.status(500).json({ error: 'Failed to create service request.' });
  }
};

// ── GET /api/owner/service-requests ──────────────────────────────
const getOwnerServiceRequests = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT sr.*,
              v.make, v.model, v.license_plate,
              g.garage_name, g.address AS garage_address, g.phone AS garage_phone
       FROM service_requests sr
       JOIN vehicles v ON sr.vehicle_id = v.id
       JOIN garages g ON sr.garage_id = g.id
       WHERE sr.owner_id = ?
       ORDER BY sr.created_at DESC`,
      [req.user.id]
    );
    res.json({ requests: rows });
  } catch (err) {
    console.error('[getOwnerServiceRequests]', err);
    res.status(500).json({ error: 'Failed to fetch service requests.' });
  }
};

// ── PATCH /api/owner/service-requests/:id/cancel ─────────────────
const cancelServiceRequest = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.execute(
      'SELECT * FROM service_requests WHERE id = ? AND owner_id = ?',
      [id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Service request not found.' });

    const sr = rows[0];
    if (!['pending', 'accepted'].includes(sr.status)) {
      return res.status(400).json({ error: `Cannot cancel a request with status: ${sr.status}` });
    }

    await db.execute(`UPDATE service_requests SET status = 'cancelled' WHERE id = ?`, [id]);

    res.json({ message: 'Service request cancelled.' });
  } catch (err) {
    console.error('[cancelServiceRequest]', err);
    res.status(500).json({ error: 'Failed to cancel request.' });
  }
};

// ── GET /api/admin/service-requests ──────────────────────────────
const getAllServiceRequestsAdmin = async (req, res) => {
  try {
    const { status, garageId } = req.query;
    let query = `
      SELECT sr.*,
             v.make, v.model, v.license_plate,
             u.name AS owner_name,
             g.garage_name
      FROM service_requests sr
      JOIN vehicles v ON sr.vehicle_id = v.id
      JOIN users u ON sr.owner_id = u.id
      LEFT JOIN garages g ON sr.garage_id = g.id
      WHERE 1=1
    `;
    const params = [];

    if (status) { query += ' AND sr.status = ?'; params.push(status); }
    if (garageId) { query += ' AND sr.garage_id = ?'; params.push(garageId); }
    query += ' ORDER BY sr.created_at DESC';

    const [rows] = await db.execute(query, params);
    res.json({ requests: rows });
  } catch (err) {
    console.error('[getAllServiceRequestsAdmin]', err);
    res.status(500).json({ error: 'Failed to fetch service requests.' });
  }
};

module.exports = {
  createServiceRequest,
  getOwnerServiceRequests,
  cancelServiceRequest,
  getAllServiceRequestsAdmin,
};
