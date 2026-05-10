// src/utils/emailService.js
// Robust Gmail SMTP email sender using Nodemailer + App Password

const nodemailer = require('nodemailer');

// ── Build transporter from env ──────────────────────────────────────────────
function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;

  if (!SMTP_USER || !SMTP_PASS) {
    throw new Error(
      'Email not configured. Set SMTP_USER and SMTP_PASS (Gmail App Password) in your .env file.\n' +
      'Generate an App Password at: https://myaccount.google.com/apppasswords'
    );
  }

  return nodemailer.createTransport({
    host:   SMTP_HOST || 'smtp.gmail.com',
    port:   parseInt(SMTP_PORT || '465'),
    secure: parseInt(SMTP_PORT || '465') === 465,  // true for 465, false for 587
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,  // Must be a Gmail App Password, NOT your normal Gmail password
    },
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production',
    },
  });
}

// ── Test SMTP connection ────────────────────────────────────────────────────
async function testEmailConnection() {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('[Email] ✅  SMTP connection verified successfully');
    return true;
  } catch (err) {
    console.error('[Email] ❌  SMTP connection failed:', err.message);
    if (err.message.includes('Invalid login') || err.message.includes('Username and Password')) {
      console.error('[Email] 💡  Hint: Make sure you use a Gmail APP PASSWORD, not your normal Gmail password.');
      console.error('[Email] 💡  Generate one at: https://myaccount.google.com/apppasswords');
    }
    return false;
  }
}

// ── Core send function ──────────────────────────────────────────────────────
async function sendEmail({ to, subject, html, text }) {
  const transporter = createTransporter();
  const from = process.env.SMTP_FROM || `Smart Vehicle System <${process.env.SMTP_USER}>`;

  try {
    const info = await transporter.sendMail({ from, to, subject, html, text });
    console.log(`[Email] ✅  Sent to ${to} — messageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[Email] ❌  Failed to send to ${to}:`, err.message);

    if (err.message.includes('Invalid login') || err.code === 'EAUTH') {
      throw new Error(
        'Email authentication failed. Please check your SMTP_USER and SMTP_PASS in .env. ' +
        'Use a Gmail App Password, not your regular Gmail password.'
      );
    }
    if (err.code === 'ECONNECTION' || err.code === 'ETIMEDOUT') {
      throw new Error('Cannot connect to email server. Check your internet connection and SMTP settings.');
    }

    throw new Error(`Email sending failed: ${err.message}`);
  }
}

// ── OTP Email Template ──────────────────────────────────────────────────────
function buildOTPEmail({ name, otp, purpose, appName = 'Smart Vehicle System' }) {
  const purposeLabels = {
    signup:     'Account Verification',
    login_2fa:  'Login Verification',
    transfer:   'Vehicle Ownership Transfer',
    service:    'Service Request',
  };

  const purposeLabel = purposeLabels[purpose] || 'Verification';

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Your OTP Code</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f0f4f8; margin: 0; padding: 0; }
    .wrapper { max-width: 520px; margin: 40px auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #1e40af, #2563eb); padding: 36px 32px; text-align: center; }
    .header h1 { color: #fff; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px; }
    .header p  { color: rgba(255,255,255,0.8); margin: 6px 0 0; font-size: 13px; }
    .body { padding: 32px; }
    .greeting { font-size: 16px; color: #1e293b; margin-bottom: 16px; }
    .info-text { font-size: 14px; color: #475569; margin-bottom: 24px; line-height: 1.6; }
    .otp-box { background: #f1f5f9; border: 2px dashed #2563eb; border-radius: 12px; text-align: center; padding: 20px; margin: 24px 0; }
    .otp-label { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #64748b; margin-bottom: 8px; }
    .otp-code { font-size: 42px; font-weight: 800; letter-spacing: 12px; color: #1e40af; font-family: 'Courier New', monospace; }
    .expiry { font-size: 13px; color: #64748b; margin-top: 8px; }
    .warning { background: #fff7ed; border-left: 4px solid #f97316; border-radius: 0 8px 8px 0; padding: 12px 16px; margin: 20px 0; font-size: 13px; color: #9a3412; }
    .footer { background: #f8fafc; padding: 20px 32px; text-align: center; border-top: 1px solid #e2e8f0; }
    .footer p { font-size: 12px; color: #94a3b8; margin: 4px 0; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>🚗 ${appName}</h1>
      <p>${purposeLabel}</p>
    </div>
    <div class="body">
      <p class="greeting">Hello${name ? `, <strong>${name}</strong>` : ''}!</p>
      <p class="info-text">
        We received a request for <strong>${purposeLabel}</strong>.<br/>
        Use the one-time password (OTP) below to continue. This code is valid for <strong>5 minutes</strong>.
      </p>
      <div class="otp-box">
        <p class="otp-label">Your OTP Code</p>
        <p class="otp-code">${otp}</p>
        <p class="expiry">⏱ Expires in 5 minutes</p>
      </div>
      <div class="warning">
        <strong>⚠️ Security Notice:</strong> Never share this code with anyone. 
        Our team will never ask for your OTP. If you didn't request this, please ignore this email.
      </div>
    </div>
    <div class="footer">
      <p>${appName} — Smart Vehicle Management System</p>
      <p>This is an automated message. Please do not reply.</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  const text = [
    `${appName} — ${purposeLabel}`,
    '',
    `Hello${name ? ` ${name}` : ''},`,
    '',
    `Your OTP code is: ${otp}`,
    '',
    'This code expires in 5 minutes.',
    'Never share this code with anyone.',
    '',
    'If you did not request this, please ignore this email.',
  ].join('\n');

  return { html, text };
}

// ── Send OTP Email — main exported function ────────────────────────────────
async function sendOTPEmail({ email, name, otp, purpose = 'signup' }) {
  const purposeSubjects = {
    signup:    'Verify your email — OTP Code',
    login_2fa: 'Your login OTP Code',
    transfer:  'Vehicle Transfer OTP Code',
    service:   'Service Request OTP Code',
  };

  const subject = purposeSubjects[purpose] || 'Your OTP Code';
  const { html, text } = buildOTPEmail({ name, otp, purpose });

  return sendEmail({ to: email, subject, html, text });
}

module.exports = { sendOTPEmail, sendEmail, testEmailConnection };
