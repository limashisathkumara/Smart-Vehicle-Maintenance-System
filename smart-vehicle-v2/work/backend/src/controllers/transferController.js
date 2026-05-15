const bcrypt = require('bcrypt');
const db     = require('../config/db');
const { sendOTPEmail } = require('../utils/emailService');

const maskEmail = e => e.replace(/(.{2})(.*)(@.*)/, '$1***$3');
const genOTP    = () => String(Math.floor(100000 + Math.random() * 900000));
const genRef    = () => `TXN-${Date.now()}-${Math.random().toString(36).slice(2,7).toUpperCase()}`;

// ── Risk Scoring ──────────────────────────────────────────────────
async function computeRisk(ownerId, ip, userAgent) {
  const flags = []; let score = 0;
  try {
    const [logs] = await db.execute(
      `SELECT ip_address FROM audit_logs WHERE user_id=? AND action='LOGIN'
       ORDER BY created_at DESC LIMIT 10`, [ownerId]
    );
    const knownIPs = new Set(logs.map(l => l.ip_address).filter(Boolean));
    if (ip && knownIPs.size > 0 && !knownIPs.has(ip)) {
      flags.push('New IP address detected'); score += 30;
    }
  } catch (e) {}

  const [recent] = await db.execute(
    `SELECT COUNT(*) AS cnt FROM ownership_transfer_requests
     WHERE current_owner_id=? AND requested_at > DATE_SUB(NOW(), INTERVAL 7 DAY)`,
    [ownerId]
  ).catch(() => [[{ cnt: 0 }]]);
  if (parseInt(recent[0].cnt) > 2) { flags.push('Multiple transfer attempts this week'); score += 25; }
  if (userAgent && userAgent.includes('HeadlessChrome')) { flags.push('Automated browser detected'); score += 50; }

  return { level: score >= 50 ? 'high' : score >= 25 ? 'medium' : 'low', flags, score };
}

// ── Check if table exists ─────────────────────────────────────────
async function tableExists() {
  const [rows] = await db.execute(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='ownership_transfer_requests' LIMIT 1`
  );
  return rows.length > 0;
}

// ── POST /api/owner/vehicles/:vehicleId/transfer/send-otp ─────────
const sendTransferOTP = async (req, res) => {
  try {
    if (!await tableExists()) {
      return res.status(503).json({ error: 'Transfer system not ready. Run create_transfer_table.sql in phpMyAdmin.' });
    }
    const ownerId   = req.user.id;
    const vehicleId = parseInt(req.params.vehicleId);
    const { newOwnerEmail } = req.body;

    if (!newOwnerEmail) return res.status(400).json({ error: 'New owner email is required.' });

    const [vRows] = await db.execute(
      `SELECT v.*, u.email AS owner_email, u.name AS owner_name
       FROM vehicles v JOIN users u ON v.owner_id=u.id
       WHERE v.id=? AND v.owner_id=? AND v.registration_status='approved'`,
      [vehicleId, ownerId]
    );
    if (!vRows.length) return res.status(404).json({ error: 'Vehicle not found or not yours.' });
    const vehicle = vRows[0];

    const [nRows] = await db.execute(
      `SELECT id, name, email FROM users WHERE email=? AND role='owner' AND status='approved'`,
      [newOwnerEmail]
    );
    if (!nRows.length) return res.status(404).json({ error: 'New owner not found. They must register first.' });
    const newOwner = nRows[0];
    if (newOwner.id === ownerId) return res.status(400).json({ error: 'Cannot transfer to yourself.' });

    const ip        = req.ip || req.headers['x-forwarded-for'] || '';
    const userAgent = req.headers['user-agent'] || '';
    const risk      = await computeRisk(ownerId, ip, userAgent);

    const currentOtp = genOTP(), newOwnerOtp = genOTP();
    const expires    = Date.now() + 10 * 60 * 1000;
    const txnRef     = genRef();
    const [curHash, newHash] = await Promise.all([
      bcrypt.hash(currentOtp, 10), bcrypt.hash(newOwnerOtp, 10)
    ]);

    await Promise.allSettled([
      sendOTPEmail({ email: vehicle.owner_email, name: vehicle.owner_name, otp: currentOtp, purpose: 'transfer',
        subject: 'Vehicle Transfer OTP — Verify Your Identity',
        extra: `You are transferring ${vehicle.make} ${vehicle.model} (${vehicle.license_plate}) to ${newOwner.name}.` }),
      sendOTPEmail({ email: newOwner.email, name: newOwner.name, otp: newOwnerOtp, purpose: 'transfer',
        subject: 'Vehicle Transfer OTP — Confirm Acceptance',
        extra: `${vehicle.owner_name} wants to transfer ${vehicle.make} ${vehicle.model} (${vehicle.license_plate}) to you.` }),
    ]);

    await db.execute(
      `UPDATE ownership_transfer_requests SET status='cancelled'
       WHERE vehicle_id=? AND current_owner_id=? AND status IN ('pending_otp')`,
      [vehicleId, ownerId]
    );

    const [ins] = await db.execute(
      `INSERT INTO ownership_transfer_requests
         (vehicle_id, current_owner_id, new_owner_id, new_owner_name, new_owner_email,
          current_owner_otp_hash, current_owner_otp_expires, current_owner_otp_verified, current_owner_otp_attempts,
          new_owner_otp_hash,     new_owner_otp_expires,     new_owner_otp_verified,     new_owner_otp_attempts,
          ip_address, user_agent, risk_level, risk_flags, status, otp_verified, transaction_ref)
       VALUES (?,?,?,?,?,  ?,?,?,?,  ?,?,?,?,  ?,?,?,?,'pending_otp',0,?)`,
      [
        vehicleId, ownerId, newOwner.id, newOwner.name, newOwner.email,
        curHash, expires, 0, 0,
        newHash, expires, 0, 0,
        ip, userAgent.slice(0,500), risk.level, JSON.stringify(risk.flags), txnRef
      ]
    );

    res.json({
      transferId:    ins.insertId,
      maskedEmail:   maskEmail(vehicle.owner_email),
      maskedNewEmail: maskEmail(newOwner.email),
      txnRef,
      risk:          risk.level,
      riskFlags:     risk.flags,
      newOwnerFound: true,
      newOwnerName:  newOwner.name,
      message: 'OTPs sent to both parties. Both must verify to proceed.',
    });
  } catch (err) {
    console.error('[sendTransferOTP]', err);
    res.status(500).json({ error: 'Failed to send OTP.', detail: err.message });
  }
};

const initiateTransfer = sendTransferOTP;

// ── POST /api/owner/vehicles/:vehicleId/transfer/verify-otp ──────
const verifyTransferOTP = async (req, res) => {
  try {
    const ownerId   = req.user.id;
    const vehicleId = parseInt(req.params.vehicleId);
    const { transfer_id, otp } = req.body;

    if (!transfer_id || !otp) return res.status(400).json({ error: 'transfer_id and otp are required.' });

    const [tRows] = await db.execute(
      `SELECT * FROM ownership_transfer_requests WHERE id=? AND vehicle_id=?`,
      [transfer_id, vehicleId]
    );
    if (!tRows.length) return res.status(404).json({ error: 'Transfer not found.' });
    const t = tRows[0];

    if (t.status === 'pending_admin')
      return res.json({ status: 'pending_admin', message: 'Already verified. Pending admin approval.' });
    if (t.status === 'cancelled')
      return res.status(400).json({ error: 'This transfer has been cancelled.' });

    const isCurrentOwner = t.current_owner_id === ownerId;
    const isNewOwner     = t.new_owner_id === ownerId;
    if (!isCurrentOwner && !isNewOwner)
      return res.status(403).json({ error: 'Not authorized for this transfer.' });

    const field    = isCurrentOwner ? 'current_owner' : 'new_owner';
    const otpHash  = t[`${field}_otp_hash`];
    const expires  = t[`${field}_otp_expires`];
    const attempts = t[`${field}_otp_attempts`];
    const verified = t[`${field}_otp_verified`];

    if (verified) return res.json({ message: 'Already verified.', alreadyVerified: true });
    if (attempts >= 5) {
      await db.execute(`UPDATE ownership_transfer_requests SET status='cancelled' WHERE id=?`, [transfer_id]);
      return res.status(400).json({ error: 'Too many failed attempts. Transfer cancelled.' });
    }
    if (Date.now() > expires)
      return res.status(400).json({ error: 'OTP expired. Please restart the transfer.' });

    const valid = await bcrypt.compare(String(otp), otpHash || '');
    if (!valid) {
      await db.execute(
        `UPDATE ownership_transfer_requests SET ${field}_otp_attempts=? WHERE id=?`,
        [attempts + 1, transfer_id]
      );
      return res.status(400).json({ error: `Invalid OTP. ${4 - attempts} attempts remaining.` });
    }

    await db.execute(
      `UPDATE ownership_transfer_requests SET ${field}_otp_verified=1 WHERE id=?`, [transfer_id]
    );

    const curVerified  = isCurrentOwner ? true : !!t.current_owner_otp_verified;
    const newVerified  = isNewOwner     ? true : !!t.new_owner_otp_verified;
    const bothVerified = curVerified && newVerified;

    if (bothVerified) {
      await db.execute(
        `UPDATE ownership_transfer_requests SET status='pending_admin', otp_verified=1 WHERE id=?`,
        [transfer_id]
      );
      const [admins] = await db.execute(
        `SELECT id FROM users WHERE role='system_admin' AND status='approved'`
      );
      for (const admin of admins) {
        await db.execute(
          `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'transfer','New Transfer Pending Review',?,?)`,
          [admin.id, `A vehicle transfer is pending your review. Ref: ${t.transaction_ref}`,
           JSON.stringify({ transferId: transfer_id, riskLevel: t.risk_level })]
        ).catch(() => {});
      }
      return res.json({
        status: 'pending_admin', transferId: transfer_id,
        message: 'Both parties verified! Transfer sent to admin for approval.',
      });
    }

    res.json({
      status: 'partial_verified',
      message: `Your OTP verified. Waiting for ${isCurrentOwner ? 'new owner' : 'current owner'} to verify.`,
      currentOwnerVerified: curVerified,
      newOwnerVerified:     newVerified,
    });
  } catch (err) {
    console.error('[verifyTransferOTP]', err);
    res.status(500).json({ error: 'Failed to verify OTP.' });
  }
};

// ── GET /api/owner/transfers/history ─────────────────────────────
const getTransferHistory = async (req, res) => {
  try {
    if (!await tableExists()) return res.json({ history: [], transfers: [] });
    const userId = req.user.id;
    const [rows] = await db.execute(
      `SELECT t.id, t.vehicle_id, t.status, t.transaction_ref, t.requested_at, t.admin_note,
              t.new_owner_id, t.new_owner_name, t.new_owner_email, t.risk_level,
              t.current_owner_otp_verified, t.new_owner_otp_verified,
              v.make, v.model, v.license_plate, v.year
       FROM ownership_transfer_requests t
       JOIN vehicles v ON t.vehicle_id=v.id
       WHERE t.current_owner_id=? OR t.new_owner_id=?
       ORDER BY t.requested_at DESC LIMIT 20`,
      [userId, userId]
    );
    res.json({ history: rows, transfers: rows });
  } catch (err) {
    console.error('[getTransferHistory]', err);
    res.status(500).json({ error: 'Failed to fetch history.' });
  }
};

// ── GET /api/owner/transfers/status/:transferId ──────────────────
const getTransferStatus = async (req, res) => {
  try {
    if (!await tableExists()) return res.status(404).json({ error: 'Transfer not found.' });
    const [rows] = await db.execute(
      `SELECT t.*, v.make, v.model, v.license_plate
       FROM ownership_transfer_requests t JOIN vehicles v ON t.vehicle_id=v.id
       WHERE t.id=? AND (t.current_owner_id=? OR t.new_owner_id=?)`,
      [req.params.transferId, req.user.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Transfer not found.' });
    res.json({ transfer: rows[0] });
  } catch (err) { res.status(500).json({ error: 'Failed to fetch status.' }); }
};

// ── POST /api/owner/transfer/check-owner ─────────────────────────
const checkOwner = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required.' });
    if (email === req.user.email) return res.json({ exists: false, self: true });
    const [rows] = await db.execute(
      `SELECT id, name, email, phone FROM users WHERE email=? AND role='owner' AND status='approved'`,
      [email]
    );
    if (!rows.length) return res.json({ exists: false });
    const u = rows[0];
    res.json({ exists: true, user: { name: u.name, email: maskEmail(u.email) } });
  } catch (err) { res.status(500).json({ error: 'Failed to check owner.' }); }
};

// ── ADMIN: GET /api/admin/transfers ──────────────────────────────
const adminGetAllTransfers = async (req, res) => {
  try {
    if (!await tableExists()) return res.json({ transfers: [] });
    const { status, risk } = req.query;
    let query = `
      SELECT t.*,
             v.make, v.model, v.license_plate, v.year, v.vin AS chassis_number,
             u1.name  AS current_owner_name, u1.email AS current_owner_email, u1.phone AS current_owner_phone,
             u2.name  AS new_owner_name_db,  u2.email AS new_owner_email_db
      FROM ownership_transfer_requests t
      JOIN  vehicles v  ON t.vehicle_id      = v.id
      JOIN  users    u1 ON t.current_owner_id = u1.id
      LEFT JOIN users u2 ON t.new_owner_id   = u2.id
      WHERE 1=1
    `;
    const params = [];
    if (status) { query += ' AND t.status=?';     params.push(status); }
    if (risk)   { query += ' AND t.risk_level=?'; params.push(risk); }
    query += ' ORDER BY t.requested_at DESC';
    const [rows] = await db.execute(query, params);
    res.json({ transfers: rows });
  } catch (err) {
    console.error('[adminGetAllTransfers]', err);
    res.status(500).json({ error: 'Failed to load transfers.', detail: err.message });
  }
};

// ── ADMIN: PATCH /api/admin/transfers/:id/approve ────────────────
//
// What happens on approval (all inside one transaction):
//   1. vehicles.owner_id         = new_owner_id   → vehicle leaves old owner's account
//   2. service_records.owner_id  = new_owner_id   → all service history moves to new owner
//   3. service_requests.owner_id = new_owner_id   → all service requests move to new owner
//   4. appointments.owner_id     = new_owner_id   → appointments move too (if column exists)
//   5. Transfer request marked approved
//   6. History log written to ownership_transfers
//   7. Both parties notified with record count
//
const adminApproveTransfer = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const { note } = req.body;
    const [[t]] = await conn.execute(
      `SELECT * FROM ownership_transfer_requests WHERE id=?`, [req.params.id]
    );
    if (!t) {
      await conn.rollback();
      return res.status(404).json({ error: 'Transfer not found.' });
    }
    if (t.status !== 'pending_admin') {
      await conn.rollback();
      return res.status(400).json({ error: `Cannot approve: status is ${t.status}` });
    }

    // 1. Transfer vehicle to new owner
    await conn.execute(
      `UPDATE vehicles SET owner_id = ? WHERE id = ?`,
      [t.new_owner_id, t.vehicle_id]
    );
    await conn.execute(
      `UPDATE vehicles
       SET previous_owner_id = ?, transfer_count = COALESCE(transfer_count, 0) + 1
       WHERE id = ?`,
      [t.current_owner_id, t.vehicle_id]
    ).catch(() => {});

    // 2. Move service records — old owner loses them, new owner gains them
    const [srResult] = await conn.execute(
      `UPDATE service_records
       SET owner_id = ?
       WHERE vehicle_id = ? AND owner_id = ?`,
      [t.new_owner_id, t.vehicle_id, t.current_owner_id]
    );
    const recordsMoved = srResult.affectedRows || 0;

    // 3. Move service requests
    await conn.execute(
      `UPDATE service_requests
       SET owner_id = ?
       WHERE vehicle_id = ? AND owner_id = ?`,
      [t.new_owner_id, t.vehicle_id, t.current_owner_id]
    );

    // 4. Move appointments (ignore error if owner_id column missing)
    await conn.execute(
      `UPDATE appointments
       SET owner_id = ?
       WHERE vehicle_id = ? AND owner_id = ?`,
      [t.new_owner_id, t.vehicle_id, t.current_owner_id]
    ).catch(() => {});

    // 5. Mark approved
    await conn.execute(
      `UPDATE ownership_transfer_requests
       SET status = 'approved', admin_note = ?, approved_at = NOW()
       WHERE id = ?`,
      [note || null, t.id]
    );

    // 6. History log
    await conn.execute(
      `INSERT INTO ownership_transfers
         (vehicle_id, old_owner_id, new_owner_id, new_owner_name, new_owner_email,
          new_owner_phone, reason, status, transaction_ref, completed_at)
       VALUES (?,?,?,?,?,?,?,'completed',?,NOW())`,
      [
        t.vehicle_id, t.current_owner_id, t.new_owner_id,
        t.new_owner_name, t.new_owner_email,
        t.new_owner_phone || null,
        t.transfer_reason || null,
        t.transaction_ref,
      ]
    ).catch(() => {});

    // 7. Notify both parties
    const oldOwnerMsg = recordsMoved > 0
      ? `Your vehicle ownership transfer has been approved. The vehicle and its ${recordsMoved} service record(s) have been moved to the new owner.`
      : `Your vehicle ownership transfer has been approved. The vehicle has been successfully transferred.`;

    const newOwnerMsg = recordsMoved > 0
      ? `You are now the registered owner of the vehicle. ${recordsMoved} service record(s) have been automatically added to your account — check your Services page.`
      : `You are now the registered owner of the vehicle. The vehicle is now visible in your account.`;

    for (const [uid, msg] of [
      [t.current_owner_id, oldOwnerMsg],
      [t.new_owner_id,     newOwnerMsg],
    ]) {
      if (uid) await conn.execute(
        `INSERT INTO notifications (user_id, type, title, message)
         VALUES (?, 'transfer', 'Transfer Approved', ?)`,
        [uid, msg]
      ).catch(() => {});
    }

    await conn.commit();
    res.json({
      message: 'Transfer approved. Vehicle and service history transferred to new owner.',
      serviceRecordsMoved: recordsMoved,
    });

  } catch (err) {
    await conn.rollback();
    console.error('[adminApproveTransfer]', err);
    res.status(500).json({ error: 'Failed to approve transfer.', detail: err.message });
  } finally {
    conn.release();
  }
};

// ── ADMIN: PATCH /api/admin/transfers/:id/reject ─────────────────
const adminRejectTransfer = async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: 'Rejection reason required.' });
    const [[t]] = await db.execute(
      `SELECT * FROM ownership_transfer_requests WHERE id=?`, [req.params.id]
    );
    if (!t) return res.status(404).json({ error: 'Transfer not found.' });

    await db.execute(
      `UPDATE ownership_transfer_requests
       SET status = 'rejected', admin_note = ?, rejected_at = NOW()
       WHERE id = ?`,
      [reason, t.id]
    );
    for (const [uid, msg] of [
      [t.current_owner_id, `Your transfer request was rejected. Reason: ${reason}`],
      [t.new_owner_id,     `The transfer to you was rejected. Reason: ${reason}`],
    ]) {
      if (uid) await db.execute(
        `INSERT INTO notifications (user_id, type, title, message)
         VALUES (?, 'transfer', 'Transfer Rejected', ?)`,
        [uid, msg]
      ).catch(() => {});
    }
    res.json({ message: 'Transfer rejected. Both parties notified.' });
  } catch (err) {
    console.error('[adminRejectTransfer]', err);
    res.status(500).json({ error: 'Failed to reject transfer.' });
  }
};

module.exports = {
  initiateTransfer, sendTransferOTP, verifyTransferOTP,
  getTransferHistory, getTransferStatus, checkOwner,
  adminGetAllTransfers, adminApproveTransfer, adminRejectTransfer,
};
