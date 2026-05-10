// src/middleware/roleMiddleware.js
// Usage:  router.get('/route', auth, requireRole('system_admin'), handler)
//         router.get('/route', auth, requireRole('owner','system_admin'), handler)

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }

    // Block blocked users from everything
    if (req.user.status === 'blocked') {
      return res.status(403).json({ error: 'Your account has been blocked.' });
    }

    next();
  };
};

// Convenience shortcuts
const isOwner      = requireRole('owner');
const isGarageAdmin = requireRole('garage_admin');
const isSystemAdmin = requireRole('system_admin');
const isAdminOrGarage = requireRole('system_admin', 'garage_admin');

module.exports = { requireRole, isOwner, isGarageAdmin, isSystemAdmin, isAdminOrGarage };
