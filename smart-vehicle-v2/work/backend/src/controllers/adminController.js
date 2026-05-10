const db = require('../config/db');
const { logAudit } = require('../utils/auditLogger');

// ── GET /api/admin/dashboard ──────────────────────────────────────
const getDashboard = async (req, res) => {
  try {
    const [[userStats]] = await db.execute(
      `SELECT
        COUNT(*) AS total_users,
        SUM(role = 'owner') AS owners,
        SUM(role = 'garage_admin') AS garage_admins,
        SUM(status = 'pending') AS pending_approvals
       FROM users WHERE role != 'system_admin'`
    );

    const [[vehicleStats]] = await db.execute(
      `SELECT
        COUNT(*) AS total,
        SUM(registration_status = 'pending') AS pending,
        SUM(registration_status = 'approved') AS approved
       FROM vehicles`
    );

    const [[garageStats]] = await db.execute(
      `SELECT
        COUNT(*) AS total,
        SUM(approval_status = 'pending') AS pending,
        SUM(approval_status = 'approved') AS approved
       FROM garages`
    );

    const [[transferStats]] = await db.execute(
      `SELECT
        COUNT(*) AS total,
        SUM(status = 'pending_otp') AS pending_otp,
        SUM(status = 'pending_admin') AS pending_admin,
        SUM(status = 'approved') AS approved,
        SUM(status = 'rejected') AS rejected
       FROM ownership_transfer_requests`
    ).catch(() => [[{ total: 0, pending_otp: 0, pending_admin: 0, approved: 0, rejected: 0 }]]);

    const [[serviceStats]] = await db.execute(
      `SELECT
        COUNT(*) AS total,
        SUM(status = 'pending') AS pending,
        SUM(status = 'completed') AS completed,
        SUM(CASE WHEN status = 'completed' THEN final_cost ELSE 0 END) AS total_revenue
       FROM service_requests`
    );

    const [recentActivity] = await db.execute(
      `SELECT al.*, u.name AS user_name
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC LIMIT 10`
    );

    res.json({
      users:     userStats,
      vehicles:  vehicleStats,
      garages:   garageStats,
      services:  serviceStats,
      transfers: transferStats,
      recentActivity,
    });
  } catch (err) {
    console.error('[adminDashboard]', err);
    res.status(500).json({ error: 'Failed to fetch dashboard.' });
  }
};

// ── GET /api/admin/users ──────────────────────────────────────────
const getAllUsers = async (req, res) => {
  try {
    const { role, status, search } = req.query;

    let query = `
      SELECT u.id, u.name, u.email, u.phone, u.role, u.status,
             u.is_verified, u.auth_provider, u.created_at, u.approved_at,
             COUNT(v.id) AS vehicles
      FROM users u
      LEFT JOIN vehicles v ON v.owner_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (role)   { query += ' AND u.role = ?';   params.push(role); }
    if (status) { query += ' AND u.status = ?'; params.push(status); }
    if (search) {
      query += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    query += ' GROUP BY u.id ORDER BY u.created_at DESC';

    const [rows] = await db.execute(query, params);
    res.json({ users: rows });
  } catch (err) {
    console.error('[getAllUsers]', err);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
};

// ── PATCH /api/admin/users/:id/status ────────────────────────────
const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['approved', 'blocked', 'rejected', 'pending'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const [rows] = await db.execute('SELECT id, name, role FROM users WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'User not found.' });

    await db.execute('UPDATE users SET status = ? WHERE id = ?', [status, id]);

    await logAudit({
      userId: req.user.id, action: `UPDATE_USER_STATUS_${status.toUpperCase()}`,
      entity: 'user', entityId: parseInt(id),
      details: { name: rows[0].name, newStatus: status },
      ipAddress: req.ip,
    });

    res.json({ message: `User status updated to ${status}.` });
  } catch (err) {
    console.error('[updateUserStatus]', err);
    res.status(500).json({ error: 'Failed to update user status.' });
  }
};

// ── DELETE /api/admin/users/:id ───────────────────────────────────
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Prevent deleting system admins
    const [rows] = await db.execute('SELECT role FROM users WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'User not found.' });
    if (rows[0].role === 'system_admin') {
      return res.status(403).json({ error: 'Cannot delete system admin accounts.' });
    }

    await db.execute('DELETE FROM users WHERE id = ?', [id]);

    await logAudit({
      userId: req.user.id, action: 'DELETE_USER',
      entity: 'user', entityId: parseInt(id),
      ipAddress: req.ip,
    });

    res.json({ message: 'User deleted.' });
  } catch (err) {
    console.error('[deleteUser]', err);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
};

// ── GET /api/admin/analytics ──────────────────────────────────────
const getAnalytics = async (req, res) => {
  try {
    // Monthly registrations
    const [monthlyUsers] = await db.execute(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
       FROM users WHERE role = 'owner'
       GROUP BY month ORDER BY month DESC LIMIT 12`
    );

    const [monthlyRevenue] = await db.execute(
      `SELECT DATE_FORMAT(service_date, '%Y-%m') AS month, SUM(cost) AS revenue
       FROM service_records
       GROUP BY month ORDER BY month DESC LIMIT 12`
    );

    const [serviceBreakdown] = await db.execute(
      `SELECT service_type, COUNT(*) AS count, SUM(cost) AS revenue
       FROM service_records GROUP BY service_type ORDER BY count DESC`
    );

    const [topGarages] = await db.execute(
      `SELECT g.garage_name, COUNT(sr.id) AS jobs, SUM(sr.cost) AS revenue
       FROM service_records sr JOIN garages g ON sr.garage_id = g.id
       GROUP BY sr.garage_id ORDER BY revenue DESC LIMIT 5`
    );

    res.json({ monthlyUsers, monthlyRevenue, serviceBreakdown, topGarages });
  } catch (err) {
    console.error('[getAnalytics]', err);
    res.status(500).json({ error: 'Failed to fetch analytics.' });
  }
};

// ── GET /api/admin/audit-logs ─────────────────────────────────────
const getAuditLogs = async (req, res) => {
  try {
    const { action, userId, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT al.*, u.name AS user_name, u.email AS user_email, u.role AS user_role
      FROM audit_logs al LEFT JOIN users u ON al.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (action) { query += ' AND al.action LIKE ?'; params.push(`%${action}%`); }
    if (userId) { query += ' AND al.user_id = ?';   params.push(userId); }

    query += ` ORDER BY al.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await db.execute(query, params);
    const [[{ total }]] = await db.execute('SELECT COUNT(*) AS total FROM audit_logs');

    res.json({ logs: rows, total });
  } catch (err) {
    console.error('[getAuditLogs]', err);
    res.status(500).json({ error: 'Failed to fetch audit logs.' });
  }
};

// ── GET /api/admin/reports ────────────────────────────────────────
const getReports = async (req, res) => {
  try {
    const [serviceReport] = await db.execute(
      `SELECT sr.id, sr.service_type, sr.service_date, sr.cost,
              v.make, v.model, v.license_plate,
              u.name AS owner_name,
              g.garage_name
       FROM service_records sr
       JOIN vehicles v ON sr.vehicle_id = v.id
       JOIN users u ON sr.owner_id = u.id
       LEFT JOIN garages g ON sr.garage_id = g.id
       ORDER BY sr.service_date DESC LIMIT 100`
    );

    res.json({ serviceReport });
  } catch (err) {
    console.error('[getReports]', err);
    res.status(500).json({ error: 'Failed to generate reports.' });
  }
};

module.exports = {
  getDashboard,
  getAllUsers,
  updateUserStatus,
  deleteUser,
  getAnalytics,
  getAuditLogs,
  getReports,
};
