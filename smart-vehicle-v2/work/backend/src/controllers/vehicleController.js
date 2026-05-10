// src/controllers/vehicleController.js

const db = require('../config/db');
const { logAudit } = require('../utils/auditLogger');

// ── GET /api/owner/vehicles ───────────────────────────────────────
// Returns only approved vehicles belonging to the logged-in owner.
const getOwnerVehicles = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT v.*, 
              u.name AS owner_name,
              u.email AS owner_email
       FROM vehicles v
       JOIN users u ON v.owner_id = u.id
       WHERE v.owner_id = ? AND v.registration_status = 'approved'
       ORDER BY v.created_at DESC`,
      [req.user.id]
    );
    res.json({ vehicles: rows });
  } catch (err) {
    console.error('[getOwnerVehicles]', err);
    res.status(500).json({ error: 'Failed to fetch vehicles.' });
  }
};

// ── POST /api/owner/vehicles/register ────────────────────────────
// Owner submits new vehicle. Status = 'pending' until admin approves.
const registerVehicle = async (req, res) => {
  try {
    const { make, model, year, licensePlate, vin, color, fuelType, engineType, transmission, mileage } = req.body;

    if (!make || !model || !year || !licensePlate) {
      return res.status(400).json({ error: 'make, model, year and licensePlate are required.' });
    }

    // Check duplicate plate
    const [dup] = await db.execute('SELECT id FROM vehicles WHERE license_plate = ?', [licensePlate]);
    if (dup.length) {
      return res.status(409).json({ error: 'A vehicle with that license plate already exists.' });
    }

    const [result] = await db.execute(
      `INSERT INTO vehicles
        (owner_id, make, model, year, license_plate, vin, color, fuel_type, engine_type, transmission, mileage, registration_status, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'inactive')`,
      [req.user.id, make, model, year, licensePlate, vin || null, color || null,
       fuelType || 'petrol', engineType || null, transmission || 'Automatic', mileage || 0]
    );

    await logAudit({
      userId: req.user.id, action: 'REGISTER_VEHICLE',
      entity: 'vehicle', entityId: result.insertId,
      details: { make, model, licensePlate },
      ipAddress: req.ip,
    });

    res.status(201).json({
      message: 'Vehicle registration submitted. Awaiting admin approval.',
      vehicleId: result.insertId,
    });
  } catch (err) {
    console.error('[registerVehicle]', err);
    res.status(500).json({ error: 'Vehicle registration failed.' });
  }
};

// ── GET /api/admin/vehicles/pending ──────────────────────────────
const getPendingVehicles = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT v.*, u.name AS owner_name, u.email AS owner_email, u.phone AS owner_phone
       FROM vehicles v
       JOIN users u ON v.owner_id = u.id
       WHERE v.registration_status = 'pending'
       ORDER BY v.created_at DESC`
    );
    res.json({ vehicles: rows });
  } catch (err) {
    console.error('[getPendingVehicles]', err);
    res.status(500).json({ error: 'Failed to fetch pending vehicles.' });
  }
};

// ── PATCH /api/admin/vehicles/:id/approve ────────────────────────
const approveVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.execute('SELECT * FROM vehicles WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Vehicle not found.' });

    await db.execute(
      `UPDATE vehicles 
       SET registration_status = 'approved', status = 'active', approved_by = ?, approved_at = NOW()
       WHERE id = ?`,
      [req.user.id, id]
    );

    // Notify the owner
    await db.execute(
      `INSERT INTO notifications (user_id, type, title, message, meta)
       VALUES (?, 'approval', ?, ?, ?)`,
      [
        rows[0].owner_id,
        'Vehicle Registration Approved',
        `Your vehicle ${rows[0].make} ${rows[0].model} (${rows[0].license_plate}) has been approved!`,
        JSON.stringify({ vehicleId: id }),
      ]
    );

    await logAudit({
      userId: req.user.id, action: 'APPROVE_VEHICLE',
      entity: 'vehicle', entityId: parseInt(id),
      details: { plate: rows[0].license_plate },
      ipAddress: req.ip,
    });

    res.json({ message: 'Vehicle approved successfully.' });
  } catch (err) {
    console.error('[approveVehicle]', err);
    res.status(500).json({ error: 'Failed to approve vehicle.' });
  }
};

// ── PATCH /api/admin/vehicles/:id/reject ─────────────────────────
const rejectVehicle = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const [rows] = await db.execute('SELECT * FROM vehicles WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Vehicle not found.' });

    await db.execute(
      `UPDATE vehicles
       SET registration_status = 'rejected', rejection_reason = ?, approved_by = ?, approved_at = NOW()
       WHERE id = ?`,
      [reason || 'No reason provided.', req.user.id, id]
    );

    await db.execute(
      `INSERT INTO notifications (user_id, type, title, message, meta)
       VALUES (?, 'approval', ?, ?, ?)`,
      [
        rows[0].owner_id,
        'Vehicle Registration Rejected',
        `Your vehicle ${rows[0].make} ${rows[0].model} (${rows[0].license_plate}) was rejected. Reason: ${reason || 'Not specified.'}`,
        JSON.stringify({ vehicleId: id, reason }),
      ]
    );

    await logAudit({
      userId: req.user.id, action: 'REJECT_VEHICLE',
      entity: 'vehicle', entityId: parseInt(id),
      details: { plate: rows[0].license_plate, reason },
      ipAddress: req.ip,
    });

    res.json({ message: 'Vehicle rejected.' });
  } catch (err) {
    console.error('[rejectVehicle]', err);
    res.status(500).json({ error: 'Failed to reject vehicle.' });
  }
};

// ── GET /api/admin/vehicles (all vehicles for admin) ─────────────
const getAllVehiclesAdmin = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = `
      SELECT v.*, u.name AS owner_name, u.email AS owner_email
      FROM vehicles v JOIN users u ON v.owner_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (status) { query += ' AND v.registration_status = ?'; params.push(status); }
    if (search) {
      query += ' AND (v.license_plate LIKE ? OR v.make LIKE ? OR v.model LIKE ? OR u.name LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    query += ' ORDER BY v.created_at DESC';
    const [rows] = await db.execute(query, params);
    res.json({ vehicles: rows });
  } catch (err) {
    console.error('[getAllVehiclesAdmin]', err);
    res.status(500).json({ error: 'Failed to fetch vehicles.' });
  }
};

module.exports = {
  getOwnerVehicles,
  registerVehicle,
  getPendingVehicles,
  approveVehicle,
  rejectVehicle,
  getAllVehiclesAdmin,
};
