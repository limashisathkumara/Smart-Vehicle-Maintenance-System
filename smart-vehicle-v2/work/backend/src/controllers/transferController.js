// src/controllers/transferController.js
// Ownership Transfer — requires OTP + System Admin approval

const bcrypt = require('bcrypt');
const db     = require('../config/db');
const { logAudit }     = require('../utils/auditLogger');
const { sendOTPEmail } = require('../utils/emailService');

const maskEmail = (email) => email.replace(/(.{2})(.*)(@.*)/, '$1***$3');

// ── POST /api/owner/vehicles/:vehicleId/transfer/send-otp ─────────
const sendTransferOTP = async (req, res) => {
  try {
    const ownerId   = req.user.id;
    const vehicleId = parseInt(req.params.vehicleId);
    const { newOwnerEmail } = req.body;

    if (!newOwnerEmail) return res.status(400).json({ error: 'newOwnerEmail is required.' });

    const [vehicles] = await db.execute(
      `SELECT v.*, u.email AS owner_email, u.name AS owner_name
       FROM vehicles v JOIN users u ON v.owner_id = u.id
       WHERE v.id = ? AND v.owner_id = ? AND v.registration_status = 'approved'`,
      [vehicleId, ownerId]
    );
    if (!vehicles.length)
      return res.status(404).json({ error: 'Vehicle not found or not owned by you.' });

    const vehicle = vehicles[0];

    const [newOwnerRows] = await db.execute(
      `SELECT id, name, email FROM users WHERE email = ? AND role = 'owner' AND status = 'approved'`,
      [newOwnerEmail]
    );
    if (!newOwnerRows.length)
      return res.status(404).json({ error: 'New owner not found. They must be a registered and approved vehicle owner.' });

    const newOwner = newOwnerRows[0];
    if (newOwner.id === ownerId)
      return res.status(400).json({ error: 'You cannot transfer a vehicle to yourself.' });

    // Check for existing pending admin approval
    const [existingPending] = await db.execute(
      `SELECT id, status FROM ownership_transfer_requests
       WHERE vehicle_id = ? AND current_owner_id = ? AND status IN ('pending_otp','pending_admin')
       ORDER BY requested_at DESC LIMIT 1`,
      [vehicleId, ownerId]
    );
    if (existingPending.length && existingPending[0].status === 'pending_admin') {
      return res.status(400).json({
        error: 'A transfer request for this vehicle is already pending admin approval.',
        transferId: existingPending[0].id,
        status: 'pending_admin',
      });
    }

    const otp       = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash   = await bcrypt.hash(otp, 10);
    const expiresAt = Date.now() + 5 * 60 * 1000;
    const txnRef    = `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    try {
      await sendOTPEmail({ email: vehicle.owner_email, name: vehicle.owner_name, otp, purpose: 'transfer' });
    } catch (emailErr) {
      console.error('[sendTransferOTP] Email error:', emailErr.message);
      return res.status(500).json({ error: 'Failed to send OTP email. Please try again.' });
    }

    let transferId;
    if (existingPending.length) {
      transferId = existingPending[0].id;
      await db.execute(
        `UPDATE ownership_transfer_requests
         SET new_owner_id=?, new_owner_email=?, otp_hash=?, otp_expires_at=?,
             otp_verified=0, status='pending_otp', transaction_ref=?, requested_at=NOW()
         WHERE id=?`,
        [newOwner.id, newOwnerEmail, otpHash, expiresAt, txnRef, transferId]
      );
    } else {
      const [ins] = await db.execute(
        `INSERT INTO ownership_transfer_requests
           (vehicle_id,current_owner_id,new_owner_id,new_owner_email,otp_hash,otp_expires_at,otp_verified,status,transaction_ref)
         VALUES (?,?,?,?,?,?,0,'pending_otp',?)`,
        [vehicleId, ownerId, newOwner.id, newOwnerEmail, otpHash, expiresAt, txnRef]
      );
      transferId = ins.insertId;
    }

    res.json({ message: 'OTP sent to your registered email address.', transferId, maskedEmail: maskEmail(vehicle.owner_email) });
  } catch (err) {
    console.error('[sendTransferOTP]', err);
    res.status(500).json({ error: 'Failed to initiate transfer.' });
  }
};

// ── POST /api/owner/vehicles/:vehicleId/transfer/verify-otp ──────
// OTP verified → status = pending_admin (NOT transferred yet)
const verifyTransferOTP = async (req, res) => {
  try {
    const ownerId   = req.user.id;
    const vehicleId = parseInt(req.params.vehicleId);
    const { otp, transferId } = req.body;

    if (!otp) return res.status(400).json({ error: 'otp is required.' });

    const queryParts = transferId
      ? { where: 'id=? AND vehicle_id=? AND current_owner_id=?', params: [transferId, vehicleId, ownerId] }
      : { where: 'vehicle_id=? AND current_owner_id=?', params: [vehicleId, ownerId] };

    const [transfers] = await db.execute(
      `SELECT * FROM ownership_transfer_requests WHERE ${queryParts.where} AND status='pending_otp' ORDER BY requested_at DESC LIMIT 1`,
      queryParts.params
    );
    if (!transfers.length)
      return res.status(400).json({ error: 'No pending transfer found. Please restart the process.' });

    const transfer = transfers[0];

    if (Date.now() > Number(transfer.otp_expires_at))
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });

    const valid = await bcrypt.compare(String(otp), transfer.otp_hash);
    if (!valid)
      return res.status(400).json({ error: 'Invalid OTP. Please try again.' });

    // Mark OTP verified — status becomes pending_admin
    await db.execute(
      `UPDATE ownership_transfer_requests SET otp_verified=1, status='pending_admin' WHERE id=?`,
      [transfer.id]
    );

    // Notify admins
    const [admins] = await db.execute(`SELECT id FROM users WHERE role='system_admin' AND status='approved'`);
    for (const admin of admins) {
      await db.execute(
        `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'transfer','New Ownership Transfer Request',?,?)`,
        [admin.id, 'A new vehicle ownership transfer request is pending your approval.',
         JSON.stringify({ transferId: transfer.id, vehicleId })]
      ).catch(() => {});
    }

    await logAudit({ userId: ownerId, action: 'TRANSFER_OTP_VERIFIED', entity: 'vehicle', entityId: vehicleId,
      details: { transferId: transfer.id, newOwnerEmail: transfer.new_owner_email }, ipAddress: req.ip });

    res.json({
      message: 'OTP verified successfully. Your ownership transfer request is now pending System Admin approval.',
      transferId: transfer.id,
      status: 'pending_admin',
    });
  } catch (err) {
    console.error('[verifyTransferOTP]', err);
    res.status(500).json({ error: 'OTP verification failed.' });
  }
};

// ── GET /api/owner/transfers/history ─────────────────────────────
const getTransferHistory = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT otr.*, v.make, v.model, v.license_plate, v.year,
              cu.name AS current_owner_name,
              nu.name AS new_owner_name,
              adm.name AS admin_name
       FROM ownership_transfer_requests otr
       JOIN vehicles v ON otr.vehicle_id=v.id
       JOIN users cu ON otr.current_owner_id=cu.id
       LEFT JOIN users nu ON otr.new_owner_id=nu.id
       LEFT JOIN users adm ON otr.admin_id=adm.id
       WHERE otr.current_owner_id=? OR otr.new_owner_id=?
       ORDER BY otr.requested_at DESC`,
      [req.user.id, req.user.id]
    );
    res.json({ history: rows });
  } catch (err) {
    console.error('[getTransferHistory]', err);
    res.status(500).json({ error: 'Failed to fetch transfer history.' });
  }
};

// ── POST /api/owner/transfer/check-owner ─────────────────────────
const checkOwner = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'email is required.' });
    if (email === req.user.email) return res.json({ exists: false, self: true });
    const [rows] = await db.execute(
      `SELECT id, name, email FROM users WHERE email=? AND role='owner' AND status='approved'`, [email]
    );
    if (rows.length) return res.json({ exists: true, user: rows[0] });
    return res.json({ exists: false });
  } catch (err) {
    console.error('[checkOwner]', err);
    res.status(500).json({ error: 'Owner check failed.' });
  }
};

// ── GET /api/owner/transfers/status/:transferId ───────────────────
const getTransferStatus = async (req, res) => {
  try {
    const { transferId } = req.params;
    const [rows] = await db.execute(
      `SELECT otr.*, v.make, v.model, v.license_plate,
              nu.name AS new_owner_name
       FROM ownership_transfer_requests otr
       JOIN vehicles v ON otr.vehicle_id=v.id
       LEFT JOIN users nu ON otr.new_owner_id=nu.id
       WHERE otr.id=? AND (otr.current_owner_id=? OR otr.new_owner_id=?)`,
      [transferId, req.user.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Transfer request not found.' });
    res.json({ transfer: rows[0] });
  } catch (err) {
    console.error('[getTransferStatus]', err);
    res.status(500).json({ error: 'Failed to fetch transfer status.' });
  }
};

// ══════════════════════════════════════════════════════════════
//  ADMIN ENDPOINTS
// ══════════════════════════════════════════════════════════════

const adminGetAllTransfers = async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT otr.*, v.make, v.model, v.license_plate, v.year, v.color,
             cu.name AS current_owner_name, cu.email AS current_owner_email, cu.phone AS current_owner_phone,
             nu.name AS new_owner_name,
             adm.name AS admin_name
      FROM ownership_transfer_requests otr
      JOIN vehicles v ON otr.vehicle_id=v.id
      JOIN users cu ON otr.current_owner_id=cu.id
      LEFT JOIN users nu ON otr.new_owner_id=nu.id
      LEFT JOIN users adm ON otr.admin_id=adm.id
      WHERE 1=1
    `;
    const params = [];
    if (status) { query += ' AND otr.status=?'; params.push(status); }
    query += ' ORDER BY otr.requested_at DESC';
    const [rows] = await db.execute(query, params);
    res.json({ transfers: rows });
  } catch (err) {
    console.error('[adminGetAllTransfers]', err);
    res.status(500).json({ error: 'Failed to fetch transfers.' });
  }
};

const adminApproveTransfer = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const adminId    = req.user.id;
    const transferId = parseInt(req.params.id);
    const { note }   = req.body;

    const [transfers] = await conn.execute(
      `SELECT * FROM ownership_transfer_requests WHERE id=? AND status='pending_admin'`, [transferId]
    );
    if (!transfers.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'Transfer request not found or not pending admin approval.' });
    }
    const t = transfers[0];

    // 1. Update transfer status
    await conn.execute(
      `UPDATE ownership_transfer_requests SET status='approved',admin_id=?,admin_note=?,approved_at=NOW() WHERE id=?`,
      [adminId, note || null, transferId]
    );

    // 2. Update vehicle owner
    await conn.execute('UPDATE vehicles SET owner_id=? WHERE id=?', [t.new_owner_id, t.vehicle_id]);

    // 3. Insert ownership history
    await conn.execute(
      `INSERT INTO vehicle_ownership_history (vehicle_id,previous_owner_id,new_owner_id,transfer_request_id,transferred_at,approved_by)
       VALUES (?,?,?,?,NOW(),?)`,
      [t.vehicle_id, t.current_owner_id, t.new_owner_id, transferId, adminId]
    );

    // 4. Notify both parties
    await conn.execute(
      `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'transfer','Ownership Transfer Approved',?,?)`,
      [t.new_owner_id, 'Your vehicle ownership transfer has been approved. The vehicle is now registered under your name.',
       JSON.stringify({ transferId, vehicleId: t.vehicle_id })]
    ).catch(() => {});

    await conn.execute(
      `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'transfer','Ownership Transfer Completed',?,?)`,
      [t.current_owner_id, `The vehicle ownership transfer to ${t.new_owner_email} has been approved by admin.`,
       JSON.stringify({ transferId, vehicleId: t.vehicle_id })]
    ).catch(() => {});

    await conn.commit();

    await logAudit({ userId: adminId, action: 'APPROVE_TRANSFER', entity: 'vehicle', entityId: t.vehicle_id,
      details: { transferId, newOwnerId: t.new_owner_id, previousOwnerId: t.current_owner_id }, ipAddress: req.ip });

    res.json({ message: 'Ownership transfer approved successfully.' });
  } catch (err) {
    await conn.rollback();
    console.error('[adminApproveTransfer]', err);
    res.status(500).json({ error: 'Failed to approve transfer.' });
  } finally {
    conn.release();
  }
};

const adminRejectTransfer = async (req, res) => {
  try {
    const adminId    = req.user.id;
    const transferId = parseInt(req.params.id);
    const { reason } = req.body;

    if (!reason) return res.status(400).json({ error: 'Rejection reason is required.' });

    const [transfers] = await db.execute(
      `SELECT * FROM ownership_transfer_requests WHERE id=? AND status='pending_admin'`, [transferId]
    );
    if (!transfers.length)
      return res.status(404).json({ error: 'Transfer request not found or already processed.' });

    const t = transfers[0];

    await db.execute(
      `UPDATE ownership_transfer_requests SET status='rejected',admin_id=?,admin_note=?,rejected_at=NOW() WHERE id=?`,
      [adminId, reason, transferId]
    );

    await db.execute(
      `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'transfer','Ownership Transfer Rejected',?,?)`,
      [t.current_owner_id, `Your ownership transfer request was rejected. Reason: ${reason}`,
       JSON.stringify({ transferId, vehicleId: t.vehicle_id })]
    ).catch(() => {});

    if (t.new_owner_id) {
      await db.execute(
        `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'transfer','Ownership Transfer Rejected',?,?)`,
        [t.new_owner_id, `A vehicle transfer to your account was rejected by admin. Reason: ${reason}`,
         JSON.stringify({ transferId })]
      ).catch(() => {});
    }

    await logAudit({ userId: adminId, action: 'REJECT_TRANSFER', entity: 'ownership_transfer', entityId: transferId,
      details: { reason, currentOwnerId: t.current_owner_id }, ipAddress: req.ip });

    res.json({ message: 'Transfer request rejected.' });
  } catch (err) {
    console.error('[adminRejectTransfer]', err);
    res.status(500).json({ error: 'Failed to reject transfer.' });
  }
};

module.exports = {
  sendTransferOTP, verifyTransferOTP, getTransferHistory, checkOwner,
  getTransferStatus, adminGetAllTransfers, adminApproveTransfer, adminRejectTransfer,
};
