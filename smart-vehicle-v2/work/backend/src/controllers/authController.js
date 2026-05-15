const bcrypt  = require('bcrypt');
const jwt     = require('jsonwebtoken');
const db      = require('../config/db');
const { logAudit }      = require('../utils/auditLogger');
const { sendOTPEmail }  = require('../utils/emailService');

const signToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role, status: user.status },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

async function generateAndSendOTP({ email, name, purpose, conn }) {
  const otp       = String(Math.floor(100000 + Math.random() * 900000));
  const otpHash   = await bcrypt.hash(otp, 10);
  const expiresAt = Date.now() + 5 * 60 * 1000;

  await sendOTPEmail({ email, name, otp, purpose });

  const executor = conn || db;
  await executor.execute(
    `INSERT INTO email_otp (email, otp_hash, purpose, expires_at, attempts, used)
     VALUES (?, ?, ?, ?, 0, 0)
     ON DUPLICATE KEY UPDATE otp_hash=VALUES(otp_hash), expires_at=VALUES(expires_at),
       attempts=0, used=0, created_at=NOW()`,
    [email, otpHash, purpose, expiresAt]
  );
}

// ── POST /api/auth/register-owner ────────────────────────────────
const registerOwner = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'name, email and password are required.' });

    const [existing] = await db.execute('SELECT id, is_verified FROM users WHERE email=?', [email]);
    if (existing.length) {
      const u = existing[0];
      if (!u.is_verified) {
        try {
          await generateAndSendOTP({ email, name, purpose: 'signup' });
          return res.status(200).json({ message: 'OTP resent to your email. Please verify to activate your account.', needsVerification: true });
        } catch (emailErr) {
          return res.status(500).json({ error: 'Failed to send OTP email. Please try again later.' });
        }
      }
      return res.status(409).json({ error: 'This email is already registered.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.execute(
      `INSERT INTO users (name,email,password,phone,role,is_verified,status) VALUES (?,?,?,?,'owner',FALSE,'pending')`,
      [name, email, hash, phone || null]
    );
    const userId = result.insertId;

    try {
      await generateAndSendOTP({ email, name, purpose: 'signup' });
    } catch (emailErr) {
      await db.execute('DELETE FROM users WHERE id=?', [userId]);
      return res.status(500).json({ error: 'Registration failed: could not send OTP email. Please try again.' });
    }

    await logAudit({ userId, action: 'REGISTER_OWNER', entity: 'user', entityId: userId, ipAddress: req.ip });

    res.status(201).json({ message: 'Registration successful! A 6-digit OTP has been sent to your email.', needsVerification: true });
  } catch (err) {
    console.error('[registerOwner]', err);
    res.status(500).json({ error: 'Registration failed.' });
  }
};

// ── POST /api/auth/register-garage ───────────────────────────────
// Extended registration with full garage details
const registerGarage = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const {
      name, email, password, phone,
      // Garage details
      garageName, businessRegistrationNo, serviceType,
      ownerName, address, city, district, contactNumber,
      openingHours, servicesOffered, description,
    } = req.body;

    if (!name || !email || !password || !garageName)
      return res.status(400).json({ error: 'name, email, password and garageName are required.' });

    const [existing] = await conn.execute('SELECT id FROM users WHERE email=?', [email]);
    if (existing.length) {
      await conn.rollback();
      return res.status(409).json({ error: 'This email is already registered.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [userResult] = await conn.execute(
      `INSERT INTO users (name,email,password,phone,role,is_verified,status) VALUES (?,?,?,?,'garage_admin',FALSE,'pending')`,
      [name, email, hash, phone || null]
    );
    const userId = userResult.insertId;

    // Detect which optional columns exist (safe on old schema before migration)
    const [garageCols] = await conn.execute(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'garages'
       AND COLUMN_NAME IN ('business_registration_no','service_type','district','contact_number','opening_hours','status')`
    );
    const hasCol = new Set(garageCols.map(c => c.COLUMN_NAME));

    const garageFields = ['user_id','garage_name','owner_name','email','phone',
      'address','city','services_offered','description','approval_status'];
    const garageValues = [userId, garageName, ownerName || name, email, phone || null,
      address || null, city || null, servicesOffered || null, description || null, 'pending'];

    if (hasCol.has('business_registration_no')) { garageFields.push('business_registration_no'); garageValues.push(businessRegistrationNo || null); }
    if (hasCol.has('service_type'))             { garageFields.push('service_type');             garageValues.push(serviceType || 'garage'); }
    if (hasCol.has('district'))                 { garageFields.push('district');                 garageValues.push(district || null); }
    if (hasCol.has('contact_number'))           { garageFields.push('contact_number');           garageValues.push(contactNumber || null); }
    if (hasCol.has('opening_hours'))            { garageFields.push('opening_hours');            garageValues.push(openingHours || null); }
    if (hasCol.has('status'))                   { garageFields.push('status');                   garageValues.push('pending'); }

    await conn.execute(
      `INSERT INTO garages (${garageFields.join(',')}) VALUES (${garageFields.map(() => '?').join(',')})`,
      garageValues
    );

    try {
      await generateAndSendOTP({ email, name, purpose: 'signup', conn });
    } catch (emailErr) {
      await conn.rollback();
      return res.status(500).json({ error: 'Registration failed: could not send OTP email. Please try again.' });
    }

    await conn.commit();
    await logAudit({ userId, action: 'REGISTER_GARAGE', entity: 'user', entityId: userId, ipAddress: req.ip });

    res.status(201).json({
      message: 'Garage registration submitted! A 6-digit OTP has been sent to your email. After verification, your garage will await System Admin approval.',
      needsVerification: true,
    });
  } catch (err) {
    await conn.rollback();
    console.error('[registerGarage]', err);
    res.status(500).json({ error: 'Garage registration failed.' });
  } finally {
    conn.release();
  }
};

// ── POST /api/auth/verify-otp ────────────────────────────────────
const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ error: 'email and otp are required.' });

    const [rows] = await db.execute(
      `SELECT * FROM email_otp WHERE email=? AND purpose='signup' AND used=0 ORDER BY created_at DESC LIMIT 1`, [email]
    );
    if (!rows.length)
      return res.status(400).json({ error: 'No active OTP found. Please request a new one.' });

    const record = rows[0];

    if (Date.now() > Number(record.expires_at))
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });

    if (record.attempts >= 5)
      return res.status(400).json({ error: 'Too many failed attempts. Please request a new OTP.' });

    const valid = await bcrypt.compare(String(otp), record.otp_hash);
    if (!valid) {
      await db.execute('UPDATE email_otp SET attempts=attempts+1 WHERE id=?', [record.id]);
      const remaining = 4 - record.attempts;
      return res.status(400).json({
        error: `Invalid OTP. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : 'Please request a new OTP.'}`,
      });
    }

    await db.execute('UPDATE email_otp SET used=1 WHERE id=?', [record.id]);

    const [userRows] = await db.execute('SELECT * FROM users WHERE email=?', [email]);
    if (!userRows.length) return res.status(404).json({ error: 'User account not found.' });

    const user = userRows[0];
    // Owner gets approved immediately; garage_admin stays pending until admin approval
    const newStatus = user.role === 'owner' ? 'approved' : 'pending';
    await db.execute('UPDATE users SET is_verified=TRUE, status=? WHERE email=?', [newStatus, email]);

    await logAudit({ userId: user.id, action: 'VERIFY_OTP', entity: 'user', entityId: user.id, ipAddress: req.ip });

    if (user.role === 'owner') {
      const [updated] = await db.execute(
        'SELECT id, name, email, role, status, phone, avatar_url FROM users WHERE id=?', [user.id]
      );
      const token = signToken(updated[0]);
      return res.json({ message: 'Email verified! Welcome aboard.', token, user: updated[0] });
    }

    return res.json({
      message: 'Email verified! Your garage registration is now awaiting System Admin approval. You will be notified once reviewed.',
      pendingApproval: true,
      role: 'garage_admin',
    });
  } catch (err) {
    console.error('[verifyOTP]', err);
    res.status(500).json({ error: 'OTP verification failed.' });
  }
};

// ── POST /api/auth/resend-otp ─────────────────────────────────────
const resendOTP = async (req, res) => {
  try {
    const { email, purpose = 'signup' } = req.body;
    if (!email) return res.status(400).json({ error: 'email is required.' });

    const [users] = await db.execute('SELECT id, name, is_verified FROM users WHERE email=?', [email]);
    if (!users.length) return res.status(404).json({ error: 'No account found with this email.' });

    const user = users[0];
    if (user.is_verified && purpose === 'signup')
      return res.status(400).json({ error: 'This email is already verified.' });

    const [recent] = await db.execute(
      `SELECT created_at FROM email_otp WHERE email=? AND purpose=? AND used=0 ORDER BY created_at DESC LIMIT 1`,
      [email, purpose]
    );
    if (recent.length) {
      const elapsed = Date.now() - new Date(recent[0].created_at).getTime();
      if (elapsed < 30_000) {
        const wait = Math.ceil((30_000 - elapsed) / 1000);
        return res.status(429).json({ error: `Please wait ${wait} seconds before requesting another OTP.` });
      }
    }

    try {
      await generateAndSendOTP({ email, name: user.name, purpose });
    } catch (emailErr) {
      return res.status(500).json({ error: 'Failed to send OTP email. Please try again later.' });
    }

    res.json({ message: `New OTP sent to ${email}.` });
  } catch (err) {
    console.error('[resendOTP]', err);
    res.status(500).json({ error: 'Failed to resend OTP.' });
  }
};

// ── POST /api/auth/login ──────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required.' });

    const [rows] = await db.execute(
      'SELECT id, name, email, password, role, status, phone, avatar_url, is_verified FROM users WHERE email=?', [email]
    );
    if (!rows.length) return res.status(401).json({ error: 'Invalid email or password.' });

    const user = rows[0];

    if (!user.password)
      return res.status(401).json({ error: 'This account uses Google login. Please sign in with Google.' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });

    if (!user.is_verified)
      return res.status(403).json({ error: 'Your email is not verified. Please check your inbox for the OTP.', needsVerification: true });

    if (user.status === 'blocked')
      return res.status(403).json({ error: 'Your account has been blocked. Contact support.' });

    if (user.status === 'rejected') {
      // Fetch rejection reason from users table or garage
      const [rejRows] = await db.execute('SELECT rejection_reason FROM users WHERE id=?', [user.id]);
      const reason = rejRows[0]?.rejection_reason;
      return res.status(403).json({
        error: `Your registration was rejected.${reason ? ` Reason: ${reason}` : ' Contact support.'}`,
        rejected: true,
        reason,
      });
    }

    if (user.status === 'pending') {
      // Check if garage_admin
      if (user.role === 'garage_admin') {
        return res.status(403).json({
          error: 'Your garage registration is pending System Admin approval. Please wait for review.',
          pendingApproval: true,
          role: 'garage_admin',
        });
      }
      return res.status(403).json({ error: 'Your account is pending admin approval. Please wait.' });
    }

    await logAudit({ userId: user.id, action: 'LOGIN', entity: 'user', entityId: user.id, ipAddress: req.ip });

    const { password: _, ...safeUser } = user;
    res.json({ token: signToken(user), user: safeUser });
  } catch (err) {
    console.error('[login]', err);
    res.status(500).json({ error: 'Login failed.' });
  }
};

// ── POST /api/auth/google ─────────────────────────────────────────
const googleAuth = async (req, res) => {
  try {
    const { OAuth2Client } = require('google-auth-library');
    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

    const { credential } = req.body;
    if (!credential) return res.status(400).json({ error: 'Google credential required.' });

    const ticket  = await client.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    let [rows] = await db.execute(
      'SELECT id, name, email, role, status, avatar_url FROM users WHERE google_id=? OR email=?',
      [googleId, email]
    );

    let user;
    if (rows.length) {
      user = rows[0];
      await db.execute(
        'UPDATE users SET google_id=?, auth_provider=?, avatar_url=?, is_verified=TRUE WHERE id=?',
        [googleId, 'google', picture, user.id]
      );
    } else {
      const [result] = await db.execute(
        `INSERT INTO users (name,email,google_id,avatar_url,role,auth_provider,is_verified,status)
         VALUES (?,?,?,?,'owner','google',TRUE,'approved')`,
        [name, email, googleId, picture]
      );
      const [newRows] = await db.execute('SELECT id, name, email, role, status, avatar_url FROM users WHERE id=?', [result.insertId]);
      user = newRows[0];
    }

    if (user.status === 'blocked') return res.status(403).json({ error: 'Account blocked.' });
    if (user.status === 'pending') return res.status(403).json({ error: 'Account pending approval.' });

    res.json({ token: signToken(user), user });
  } catch (err) {
    console.error('[googleAuth]', err);
    res.status(500).json({ error: 'Google authentication failed.' });
  }
};

// ── GET /api/auth/me ──────────────────────────────────────────────
const getMe = async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, email, phone, role, status, avatar_url, language, created_at FROM users WHERE id=?', [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: rows[0] });
  } catch (err) {
    console.error('[getMe]', err);
    res.status(500).json({ error: 'Failed to fetch user.' });
  }
};

// ── PUT /api/auth/profile ─────────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, phone } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Full name is required.' });
    }

    await db.execute(
      `UPDATE users SET name = ?, phone = ? WHERE id = ?`,
      [name.trim(), phone?.trim() || null, userId]
    );

    const [rows] = await db.execute(
      `SELECT id, name, email, phone, role, status, avatar_url, google_id,
              auth_provider, is_verified, language, created_at
       FROM users WHERE id = ?`,
      [userId]
    );

    res.json({ message: 'Profile updated successfully.', user: rows[0] });
  } catch (err) {
    console.error('[updateProfile]', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
};

module.exports = { registerOwner, registerGarage, verifyOTP, resendOTP, login, googleAuth, getMe, updateProfile };
