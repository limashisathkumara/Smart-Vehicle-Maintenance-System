// src/utils/auditLogger.js
// Call logAudit() inside any controller to record an audit trail.

const db = require('../config/db');

/**
 * @param {object} opts
 * @param {number}  opts.userId    - Who performed the action (null for system)
 * @param {string}  opts.action    - e.g. 'APPROVE_VEHICLE', 'REJECT_GARAGE'
 * @param {string}  opts.entity    - e.g. 'vehicle', 'garage', 'user'
 * @param {number}  opts.entityId  - ID of the affected record
 * @param {object}  opts.details   - Any extra info (stored as JSON)
 * @param {string}  opts.ipAddress - req.ip
 */
const logAudit = async ({ userId, action, entity, entityId, details, ipAddress }) => {
  try {
    await db.execute(
      `INSERT INTO audit_logs (user_id, action, entity, entity_id, details, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId    || null,
        action,
        entity    || null,
        entityId  || null,
        details ? JSON.stringify(details) : null,
        ipAddress || null,
      ]
    );
  } catch (err) {
    // Audit log failure must NOT crash the main request
    console.error('[AuditLog Error]', err.message);
  }
};

module.exports = { logAudit };
