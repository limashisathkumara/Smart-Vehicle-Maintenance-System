const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { isGarageAdmin } = require('../middleware/roleMiddleware');

const {
  getGarageProfile, updateGarageProfile, getGarageDashboard,
  getGarageServiceRequests, updateServiceRequest, getEarnings,
  getGarageCustomers,
} = require('../controllers/garageController');

const db = require('../config/db');

// Middleware: require auth + garage_admin role + approved status
// Does a fresh DB lookup so stale JWTs don't cause false 403s
const requireApprovedGarage = async (req, res, next) => {
  try {
    const [[user]] = await db.execute(
      'SELECT status FROM users WHERE id = ? LIMIT 1', [req.user.id]
    );
    const status = user?.status || req.user.status;
    if (status !== 'approved') {
      if (status === 'pending') {
        return res.status(403).json({
          error: 'Your garage registration is pending System Admin approval.',
          pendingApproval: true,
        });
      }
      if (status === 'rejected') {
        return res.status(403).json({
          error: 'Your garage registration was rejected. Contact support.',
          rejected: true,
        });
      }
      return res.status(403).json({ error: 'Access denied.' });
    }
    req.user.status = status; // keep fresh
    next();
  } catch (err) {
    console.error('[requireApprovedGarage]', err);
    // Fall back to JWT status if DB check fails
    if (req.user.status !== 'approved') {
      return res.status(403).json({ error: 'Access denied.' });
    }
    next();
  }
};

router.use(auth, isGarageAdmin, requireApprovedGarage);

router.get('/dashboard',                    getGarageDashboard);
router.get('/profile',                      getGarageProfile);
router.put('/profile',                      updateGarageProfile);
router.get('/earnings',                     getEarnings);
router.get('/customers',                    getGarageCustomers);

// ── Service Requests ──────────────────────────────────────────────
router.get('/service-requests',             getGarageServiceRequests);
router.patch('/service-requests/:id',       updateServiceRequest);  // generic update (backward compat)

// Specific action routes expected by the garage frontend
router.patch('/service-requests/:id/accept', async (req, res) => {
  try {
    const [garageRows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    const [srRows] = await db.execute(
      'SELECT * FROM service_requests WHERE id=? AND garage_id=?',
      [req.params.id, garageId]
    );
    if (!srRows.length) return res.status(404).json({ error: 'Service request not found.' });

    const { estimatedCost } = req.body;
    const updates = ['status=?'];
    const params  = ['accepted'];
    if (estimatedCost != null) { updates.push('estimated_cost=?'); params.push(estimatedCost); }
    params.push(req.params.id);

    await db.execute(`UPDATE service_requests SET ${updates.join(',')} WHERE id=?`, params);

    const sr = srRows[0];
    await db.execute(
      `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'request','Service Request Accepted',?,?)`,
      [sr.owner_id,
       `Your ${sr.service_type} request has been accepted.${estimatedCost ? ` Estimated cost: LKR ${estimatedCost}.` : ''}`,
       JSON.stringify({ requestId: sr.id })]
    ).catch(() => {});

    res.json({ message: 'Service request accepted.' });
  } catch (err) {
    console.error('[acceptServiceRequest]', err);
    res.status(500).json({ error: 'Failed to accept service request.' });
  }
});

router.patch('/service-requests/:id/reject', async (req, res) => {
  try {
    const [garageRows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    const [srRows] = await db.execute(
      'SELECT * FROM service_requests WHERE id=? AND garage_id=?',
      [req.params.id, garageId]
    );
    if (!srRows.length) return res.status(404).json({ error: 'Service request not found.' });

    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: 'Rejection reason is required.' });

    await db.execute(
      `UPDATE service_requests SET status='rejected', rejection_reason=? WHERE id=?`,
      [reason, req.params.id]
    );

    const sr = srRows[0];
    await db.execute(
      `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'request','Service Request Rejected',?,?)`,
      [sr.owner_id,
       `Your ${sr.service_type} request was rejected. Reason: ${reason}`,
       JSON.stringify({ requestId: sr.id })]
    ).catch(() => {});

    res.json({ message: 'Service request rejected.' });
  } catch (err) {
    console.error('[rejectServiceRequest]', err);
    res.status(500).json({ error: 'Failed to reject service request.' });
  }
});

router.patch('/service-requests/:id/complete', async (req, res) => {
  try {
    const [garageRows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    const [srRows] = await db.execute(
      'SELECT * FROM service_requests WHERE id=? AND garage_id=?',
      [req.params.id, garageId]
    );
    if (!srRows.length) return res.status(404).json({ error: 'Service request not found.' });

    const { finalCost, garageNotes, partsUsed, mileageAtService, nextServiceDate, paymentStatus } = req.body;
    const sr = srRows[0];

    await db.execute(
      `UPDATE service_requests SET status='completed', final_cost=?, garage_notes=?, completed_at=NOW() WHERE id=?`,
      [finalCost || 0, garageNotes || null, req.params.id]
    );

    await db.execute(
      `INSERT INTO service_records
         (service_request_id, vehicle_id, owner_id, garage_id, service_type,
          service_date, mileage_at_service, cost, parts_used, notes, next_service_date, payment_status)
       VALUES (?,?,?,?,?,CURDATE(),?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE
         cost=VALUES(cost), parts_used=VALUES(parts_used), notes=VALUES(notes),
         mileage_at_service=VALUES(mileage_at_service), next_service_date=VALUES(next_service_date),
         payment_status=VALUES(payment_status), updated_at=NOW()`,
      [req.params.id, sr.vehicle_id, sr.owner_id, garageId, sr.service_type,
       mileageAtService || null, finalCost || 0, partsUsed || null, garageNotes || null,
       nextServiceDate || null, paymentStatus || 'unpaid']
    ).catch(() => {});

    if (mileageAtService) {
      await db.execute(
        'UPDATE vehicles SET mileage=? WHERE id=? AND mileage < ?',
        [mileageAtService, sr.vehicle_id, mileageAtService]
      ).catch(() => {});
    }

    await db.execute(
      `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'service','Service Completed',?,?)`,
      [sr.owner_id,
       `Your ${sr.service_type} has been completed. Final cost: LKR ${finalCost || 0}.`,
       JSON.stringify({ requestId: sr.id })]
    ).catch(() => {});

    res.json({ message: 'Service marked as complete.' });
  } catch (err) {
    console.error('[completeServiceRequest]', err);
    res.status(500).json({ error: 'Failed to complete service request.' });
  }
});

// ── Appointments ──────────────────────────────────────────────────
router.get('/appointments', async (req, res) => {
  try {
    const [garageRows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    const [rows] = await db.execute(
      `SELECT a.*, sr.service_type, v.make, v.model, v.license_plate, u.name AS owner_name
       FROM appointments a
       JOIN service_requests sr ON a.service_request_id=sr.id
       JOIN vehicles v ON a.vehicle_id=v.id
       JOIN users u ON a.owner_id=u.id
       WHERE a.garage_id=?
       ORDER BY a.scheduled_date, a.scheduled_time`,
      [garageId]
    );
    res.json({ appointments: rows });
  } catch (err) {
    console.error('[getAppointments]', err);
    res.status(500).json({ error: 'Failed to fetch appointments.' });
  }
});

router.post('/appointments', async (req, res) => {
  try {
    const [garageRows] = await db.execute('SELECT id FROM garages WHERE user_id=?', [req.user.id]);
    if (!garageRows.length) return res.status(404).json({ error: 'Garage not found.' });
    const garageId = garageRows[0].id;

    const { serviceRequestId, scheduledDate, scheduledTime, bayNumber, notes } = req.body;
    if (!serviceRequestId || !scheduledDate || !scheduledTime) {
      return res.status(400).json({ error: 'serviceRequestId, scheduledDate and scheduledTime are required.' });
    }

    const [srRows] = await db.execute(
      'SELECT * FROM service_requests WHERE id=? AND garage_id=?',
      [serviceRequestId, garageId]
    );
    if (!srRows.length) return res.status(404).json({ error: 'Service request not found.' });
    const sr = srRows[0];

    const [result] = await db.execute(
      `INSERT INTO appointments
         (service_request_id, garage_id, vehicle_id, owner_id, scheduled_date, scheduled_time, bay_number, notes)
       VALUES (?,?,?,?,?,?,?,?)`,
      [serviceRequestId, garageId, sr.vehicle_id, sr.owner_id,
       scheduledDate, scheduledTime, bayNumber || 1, notes || null]
    );

    await db.execute(
      `UPDATE service_requests SET status='scheduled', scheduled_at=? WHERE id=?`,
      [`${scheduledDate} ${scheduledTime}`, serviceRequestId]
    );

    await db.execute(
      `INSERT INTO notifications (user_id,type,title,message,meta) VALUES (?,'service','Appointment Scheduled',?,?)`,
      [sr.owner_id,
       `Your ${sr.service_type} appointment is scheduled for ${scheduledDate} at ${scheduledTime}.`,
       JSON.stringify({ requestId: serviceRequestId, appointmentId: result.insertId })]
    ).catch(() => {});

    res.status(201).json({ message: 'Appointment created.', appointmentId: result.insertId });
  } catch (err) {
    console.error('[createAppointment]', err);
    res.status(500).json({ error: 'Failed to create appointment.' });
  }
});

module.exports = router;
