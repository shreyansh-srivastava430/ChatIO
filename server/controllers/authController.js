const crypto = require('crypto');
const User = require('../models/User');
const Otp = require('../models/Otp');
const generateToken = require('../utils/generateToken');
const {
  normalizeIdentifier,
  dispatchOtp,
  verifyViaTwilioVerify,
  isSmsConfigured,
  isEmailConfigured,
} = require('../utils/otpSender');

const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');

// Default avatar generator based on gender & name
const getDefaultAvatar = (name, gender) => {
  const seed = encodeURIComponent(name.trim());
  if (gender === 'female') {
    return `https://avatar.iran.liara.run/public/girl?username=${seed}`;
  }
  return `https://avatar.iran.liara.run/public/boy?username=${seed}`;
};

const formatUserPayload = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phoneNumber: user.phoneNumber,
  gender: user.gender,
  profilePicture: user.profilePicture,
  status: user.status,
  isOnline: user.isOnline,
  lastSeen: user.lastSeen,
  createdAt: user.createdAt,
});

// @desc    Register a new user (with Email or Phone Number + Gender)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, phoneNumber, password, gender, profilePicture, status } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your full name.',
      });
    }

    const cleanEmail = email && email.trim() ? email.toLowerCase().trim() : undefined;
    const cleanPhone = phoneNumber && phoneNumber.trim() ? normalizeIdentifier(phoneNumber) : undefined;

    if (!cleanEmail && !cleanPhone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide either an email address or a phone number.',
      });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const cleanGender = gender === 'female' ? 'female' : 'male';

    // Duplicate check for email
    if (cleanEmail) {
      const emailExists = await User.findOne({ email: cleanEmail });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'A user with this email address already exists.',
        });
      }
    }

    // Duplicate check for phone number
    if (cleanPhone) {
      const phoneExists = await User.findOne({ phoneNumber: cleanPhone });
      if (phoneExists) {
        return res.status(400).json({
          success: false,
          message: 'A user with this phone number already exists.',
        });
      }
    }

    // Assign gender-accurate profile picture
    const avatar = profilePicture || getDefaultAvatar(name, cleanGender);

    const userPayload = {
      name: name.trim(),
      gender: cleanGender,
      password,
      profilePicture: avatar,
      status: status || 'Hey there! I am using ChatIO.',
      isOnline: true,
      lastSeen: new Date(),
    };
    if (cleanEmail) userPayload.email = cleanEmail;
    if (cleanPhone) userPayload.phoneNumber = cleanPhone;

    const user = await User.create(userPayload);

    res.status(201).json({
      success: true,
      user: formatUserPayload(user),
      token: generateToken(user._id),
      message: 'Account registered successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token (Login with Email OR Phone Number)
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { identifier, email, phoneNumber, password } = req.body;
    const rawId = (identifier || email || phoneNumber || '').trim();

    if (!rawId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your email/phone number and password.',
      });
    }

    const normalized = normalizeIdentifier(rawId);

    // Find user by email OR normalized/raw phone number
    const user = await User.findOne({
      $or: [
        { email: rawId.toLowerCase() },
        { phoneNumber: normalized },
        { phoneNumber: rawId },
      ],
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User with this email or phone was not found.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Incorrect password.',
      });
    }

    // Update status to online and lastSeen
    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save();

    res.json({
      success: true,
      user: formatUserPayload(user),
      token: generateToken(user._id),
      message: 'Logged in successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send real OTP to phone number (SMS) or email
// @route   POST /api/auth/send-otp
// @access  Public
const sendOtp = async (req, res, next) => {
  try {
    const { identifier } = req.body;
    const cleanId = normalizeIdentifier(identifier);

    if (!cleanId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid phone number or email address.',
      });
    }

    const isEmail = cleanId.includes('@');
    const channel = isEmail ? 'email' : 'sms';

    if (!isEmail && cleanId.replace(/\D/g, '').length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid phone number (at least 10 digits).',
      });
    }

    // Generate cryptographically random 6-digit OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store hashed OTP separately (never creates a stub User before verification)
    await Otp.deleteMany({ identifier: cleanId });
    const otpRecord = await Otp.create({
      identifier: cleanId,
      channel,
      otpHash: hashOtp(otp),
      expiresAt,
    });

    // If real SMS/Email provider is configured in .env, dispatch via it;
    // otherwise fall back to automatic 6-digit demo OTP for instant testing.
    const providerConfigured = isEmail ? isEmailConfigured() : isSmsConfigured();
    let demoOtp;

    if (providerConfigured) {
      try {
        await dispatchOtp(cleanId, otp);
      } catch (dispatchErr) {
        await Otp.deleteOne({ _id: otpRecord._id });
        return res.status(dispatchErr.statusCode || 500).json({
          success: false,
          message: dispatchErr.message,
        });
      }
    } else {
      demoOtp = otp;
      console.log(`\n======================================================`);
      console.log(` 💬 [WhatsApp-Style Demo OTP] Code for ${cleanId}: ${otp}`);
      console.log(`======================================================\n`);
    }

    res.json({
      success: true,
      channel,
      ...(demoOtp ? { demoOtp } : {}),
      message: `OTP sent successfully to ${identifier.trim()}`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify OTP and log in (creates user only after verified ownership)
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res, next) => {
  try {
    const { identifier, otp, name, gender } = req.body;
    const cleanId = normalizeIdentifier(identifier);
    const cleanOtp = (otp || '').trim();

    if (!cleanId || !cleanOtp) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both the phone/email and the 6-digit verification code.',
      });
    }

    const isEmail = cleanId.includes('@');
    const usingTwilioVerify =
      !isEmail &&
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_VERIFY_SERVICE_SID;

    if (usingTwilioVerify) {
      const approved = await verifyViaTwilioVerify(cleanId, cleanOtp);
      if (!approved) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired verification code.',
        });
      }
      await Otp.deleteMany({ identifier: cleanId });
    } else {
      const otpRecord = await Otp.findOne({ identifier: cleanId }).sort({ createdAt: -1 });

      if (!otpRecord) {
        return res.status(400).json({
          success: false,
          message: 'No active verification code found. Please request a new OTP.',
        });
      }

      if (new Date() > otpRecord.expiresAt) {
        await Otp.deleteOne({ _id: otpRecord._id });
        return res.status(400).json({
          success: false,
          message: 'Verification code has expired. Please request a new code.',
        });
      }

      if (otpRecord.attempts >= 5) {
        await Otp.deleteOne({ _id: otpRecord._id });
        return res.status(429).json({
          success: false,
          message: 'Too many invalid attempts. Please request a new verification code.',
        });
      }

      if (otpRecord.otpHash !== hashOtp(cleanOtp)) {
        otpRecord.attempts += 1;
        await otpRecord.save();
        return res.status(400).json({
          success: false,
          message: 'Invalid verification code. Please check the code sent to your device.',
        });
      }

      // Validated! Clean up OTP record
      await Otp.deleteMany({ identifier: cleanId });
    }

    // Find existing user or create verified user now
    const query = isEmail ? { email: cleanId } : { phoneNumber: cleanId };
    let user = await User.findOne(query);

    if (!user) {
      const userGender = gender === 'female' ? 'female' : 'male';
      const userName =
        (name && name.trim()) ||
        (isEmail ? cleanId.split('@')[0] : `User ${cleanId.slice(-4)}`);

      const newUserPayload = {
        name: userName,
        gender: userGender,
        profilePicture: getDefaultAvatar(userName, userGender),
        isOnline: true,
        lastSeen: new Date(),
      };
      if (isEmail) newUserPayload.email = cleanId;
      else newUserPayload.phoneNumber = cleanId;

      user = await User.create(newUserPayload);
    } else {
      user.isOnline = true;
      user.lastSeen = new Date();
      await user.save();
    }

    res.json({
      success: true,
      user: formatUserPayload(user),
      token: generateToken(user._id),
      message: 'Verified successfully! Welcome to ChatIO.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Check if SMS / Email OTP providers are configured
// @route   GET /api/auth/otp-status
// @access  Public
const getOtpStatus = (req, res) => {
  res.json({
    success: true,
    smsConfigured: isSmsConfigured(),
    emailConfigured: isEmailConfigured(),
  });
};

// @desc    Logout user & update presence
// @route   POST /api/auth/logout
// @access  Private
const logoutUser = async (req, res, next) => {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, {
        isOnline: false,
        lastSeen: new Date(),
      });
    }

    res.json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current authenticated user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  sendOtp,
  verifyOtp,
  getOtpStatus,
  logoutUser,
  getMe,
  getDefaultAvatar,
};
