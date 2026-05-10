const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { isOwner } = require('../middleware/roleMiddleware');

const { getOwnerDashboard, getOwnerServiceRecords, getOwnerNotifications,
        markNotificationRead, markAllNotificationsRead,
        getOwnerAnalytics, createManualServiceRecord, deleteServiceRecord,
        getOwnerReminders } = require('../controllers/ownerController');

const { getOwnerVehicles, registerVehicle } = require('../controllers/vehicleController');

const { createServiceRequest, getOwnerServiceRequests, cancelServiceRequest } = require('../controllers/serviceRequestController');

const { getApprovedGarages } = require('../controllers/garageController');
const { ownerServiceHistoryPDF, ownerMaintenancePDF } = require('../controllers/reportController');

const {
  sendTransferOTP, verifyTransferOTP, getTransferHistory,
  checkOwner, getTransferStatus,
} = require('../controllers/transferController');

// All owner routes require auth + owner role
router.use(auth, isOwner);

router.get('/dashboard',                              getOwnerDashboard);
router.get('/vehicles',                               getOwnerVehicles);
router.post('/vehicles/register',                     registerVehicle);

// Ownership Transfer
router.post('/vehicles/:vehicleId/transfer/send-otp', sendTransferOTP);
router.post('/vehicles/:vehicleId/transfer/verify-otp', verifyTransferOTP);
router.get('/transfers/history',                      getTransferHistory);
router.get('/transfers/status/:transferId',           getTransferStatus);
router.post('/transfer/check-owner',                  checkOwner);

router.get('/garages',                                getApprovedGarages);
router.get('/service-requests',                       getOwnerServiceRequests);
router.post('/service-requests',                      createServiceRequest);
router.patch('/service-requests/:id/cancel',          cancelServiceRequest);
router.get('/service-records',                        getOwnerServiceRecords);
router.get('/reminders',                              getOwnerReminders);
router.post('/service-records',                       createManualServiceRecord);
router.delete('/service-records/:id',                 deleteServiceRecord);
router.get('/analytics',                              getOwnerAnalytics);
router.get('/notifications',                          getOwnerNotifications);
router.patch('/notifications/:id/read',               markNotificationRead);
router.patch('/notifications/read-all',               markAllNotificationsRead);

// ── Reports / PDF ──────────────────────────────────────────────────
router.get('/reports/service-history',   ownerServiceHistoryPDF);
router.get('/reports/maintenance',       ownerMaintenancePDF);

module.exports = router;
