require('dotenv').config();

const express   = require('express');
const cors      = require('cors');
const rateLimit = require('express-rate-limit');

const authRoutes   = require('./routes/authRoutes');
const ownerRoutes  = require('./routes/ownerRoutes');
const garageRoutes = require('./routes/garageRoutes');
const adminRoutes  = require('./routes/adminRoutes');

require('./config/db');

const app  = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  process.env.FRONTEND_OWNER_URL  || 'http://localhost:5173',
  process.env.FRONTEND_GARAGE_URL || 'http://localhost:5174',
  process.env.FRONTEND_ADMIN_URL  || 'http://localhost:5175',
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) callback(null, true);
    else callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
}));

app.use('/api/auth',   authRoutes);
app.use('/api/owner',  ownerRoutes);
app.use('/api/garage', garageRoutes);
app.use('/api/admin',  adminRoutes);

app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', time: new Date().toISOString() })
);

app.use((req, res) =>
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found.` })
);

app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err.message);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, async () => {
  console.log('\n🚀  Smart Vehicle API started');
  console.log(`    URL          : http://localhost:${PORT}/api`);
  console.log(`    Environment  : ${process.env.NODE_ENV || 'development'}`);
  console.log(`    Allowed CORS : ${allowedOrigins.join(', ')}\n`);

  // Test SMTP on startup
  const { testEmailConnection } = require('./utils/emailService');
  const smtpOk = await testEmailConnection();
  if (!smtpOk) {
    console.warn('⚠️   SMTP is not configured. OTP emails will NOT be sent.');
    console.warn('    Set SMTP_USER and SMTP_PASS (Gmail App Password) in your .env file.');
    console.warn('    See backend/.env.example for instructions.\n');
  }

  // ── Daily reminder notifications ─────────────────────────────
  const { sendReminderNotifications } = require('./controllers/ownerController');
  const db = require('./config/db');

  const runDailyReminders = async () => {
    try {
      const [owners] = await db.execute(
        `SELECT DISTINCT id FROM users WHERE role='owner' AND status='approved' AND is_verified=1`
      );
      for (const owner of owners) {
        await sendReminderNotifications(owner.id);
      }
      console.log(`[Reminders] Sent notifications to ${owners.length} owners`);
    } catch (err) {
      console.error('[Reminders] Daily job error:', err.message);
    }
  };

  // Run once on startup (after 5s), then every 24h
  setTimeout(runDailyReminders, 5000);
  setInterval(runDailyReminders, 24 * 60 * 60 * 1000);
});

