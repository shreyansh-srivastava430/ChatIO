const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  sendOtp,
  verifyOtp,
  getOtpStatus,
  logoutUser,
  getMe,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.get('/otp-status', getOtpStatus);
router.post('/logout', protect, logoutUser);
router.get('/me', protect, getMe);

module.exports = router;

