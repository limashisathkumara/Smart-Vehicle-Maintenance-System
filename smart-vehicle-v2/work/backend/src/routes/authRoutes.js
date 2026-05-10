// src/routes/authRoutes.js
const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const {
  registerOwner,
  registerGarage,
  verifyOTP,
  resendOTP,
  login,
  googleAuth,
  getMe,
} = require('../controllers/authController');

// Public routes
router.post('/register-owner',  registerOwner);
router.post('/register-garage', registerGarage);
router.post('/verify-otp',      verifyOTP);
router.post('/resend-otp',      resendOTP);
router.post('/login',           login);
router.post('/google',          googleAuth);

// Protected
router.get('/me', auth, getMe);

module.exports = router;
