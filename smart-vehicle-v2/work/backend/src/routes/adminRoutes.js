// src/routes/adminRoutes.js
const express = require('express');
const { adminUserActivityReport, adminServiceUsageReport, adminRevenueReport, adminVehicleHealthReport } = require('../controllers/reportController');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { isSystemAdmin } = require('../middleware/roleMiddleware');

const {
  getDashboard, getAllUsers, updateUserStatus, deleteUser,
  getAnalytics, getAuditLogs, getReports,
} = require('../controllers/adminController');

const {
  getPendingVehicles, approveVehicle, rejectVehicle, getAllVehiclesAdmin,
} = require('../controllers/vehicleController');

const {
  getPendingGarages, approveGarage, rejectGarage, getAllGaragesAdmin,
} = require('../controllers/garageController');

const { getAllServiceRequestsAdmin } = require('../controllers/serviceRequestController');

const {
  adminGetAllTransfers, adminApproveTransfer, adminRejectTransfer,
} = require('../controllers/transferController');

// All admin routes require auth + system_admin role
router.use(auth, isSystemAdmin);

router.get('/dashboard',                    getDashboard);

router.get('/users',                        getAllUsers);
router.patch('/users/:id/status',           updateUserStatus);
router.delete('/users/:id',                 deleteUser);

router.get('/vehicles',                     getAllVehiclesAdmin);
router.get('/vehicles/pending',             getPendingVehicles);
router.patch('/vehicles/:id/approve',       approveVehicle);
router.patch('/vehicles/:id/reject',        rejectVehicle);

router.get('/garages',                      getAllGaragesAdmin);
router.get('/garages/pending',              getPendingGarages);
router.patch('/garages/:id/approve',        approveGarage);
router.patch('/garages/:id/reject',         rejectGarage);

// Ownership Transfer Admin Routes
router.get('/transfers',                    adminGetAllTransfers);
router.patch('/transfers/:id/approve',      adminApproveTransfer);
router.patch('/transfers/:id/reject',       adminRejectTransfer);

router.get('/service-requests',             getAllServiceRequestsAdmin);
router.get('/analytics',                    getAnalytics);
router.get('/audit-logs',                   getAuditLogs);
router.get('/reports',                      getReports);

// ── Reports ────────────────────────────────────────────────────────
router.get('/reports/user-activity',    adminUserActivityReport);
router.get('/reports/service-usage',    adminServiceUsageReport);
router.get('/reports/revenue',          adminRevenueReport);
router.get('/reports/vehicle-health',   adminVehicleHealthReport);

module.exports = router;
