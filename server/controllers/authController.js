const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// Default avatar generator based on gender & name
const getDefaultAvatar = (name, gender) => {
  const seed = encodeURIComponent(name.trim());
  if (gender === 'female') {
    return `https://avatar.iran.liara.run/public/girl?username=${seed}`;
  }
  return `https://avatar.iran.liara.run/public/boy?username=${seed}`;
};

// @desc    Register a new user (with Email or Phone Number + Gender)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, phoneNumber, password, gender, profilePicture, status } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your full name.',
      });
    }

    if (!email && !phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'Please provide either an email address or a phone number.',
      });
    }

    if (password && password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const cleanEmail = email ? email.toLowerCase().trim() : undefined;
    const cleanPhone = phoneNumber ? phoneNumber.trim() : undefined;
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

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      phoneNumber: cleanPhone,
      gender: cleanGender,
      password: password || 'ChatIO123!',
      profilePicture: avatar,
      status: status || 'Hey there! I am using ChatIO.',
      isOnline: true,
      lastSeen: new Date(),
    });

    res.status(201).json({
      success: true,
      user: {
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
      },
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
    const loginId = (identifier || email || phoneNumber || '').trim();

    if (!loginId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your email/phone number and password.',
      });
    }

    // Find user by email OR phone number
    const user = await User.findOne({
      $or: [
        { email: loginId.toLowerCase() },
        { phoneNumber: loginId },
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
      user: {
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
      },
      token: generateToken(user._id),
      message: 'Logged in successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send OTP to phone number or email (WhatsApp-style real-time verification)
// @route   POST /api/auth/send-otp
// @access  Public
const sendOtp = async (req, res, next) => {
  try {
    const { identifier, name, gender } = req.body;
    const cleanId = (identifier || '').trim();

    if (!cleanId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a phone number or email address.',
      });
    }

    // Generate secure 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const isEmail = cleanId.includes('@');
    const query = isEmail ? { email: cleanId.toLowerCase() } : { phoneNumber: cleanId };

    let user = await User.findOne(query);

    if (user) {
      user.otpCode = otp;
      user.otpExpires = otpExpires;
      await user.save();
    } else {
      // Auto-create prospective user for WhatsApp-style onboarding
      const userGender = gender === 'female' ? 'female' : 'male';
      const userName = (name && name.trim()) || (isEmail ? cleanId.split('@')[0] : `User ${cleanId.slice(-4)}`);

      user = await User.create({
        name: userName,
        email: isEmail ? cleanId.toLowerCase() : undefined,
        phoneNumber: !isEmail ? cleanId : undefined,
        gender: userGender,
        profilePicture: getDefaultAvatar(userName, userGender),
        otpCode: otp,
        otpExpires: otpExpires,
        isOnline: false,
      });
    }

    console.log(`\n======================================================`);
    console.log(` 💬 [WhatsApp-Style OTP] Code for ${cleanId}: ${otp}`);
    console.log(`======================================================\n`);

    res.json({
      success: true,
      message: `OTP sent successfully to ${cleanId}`,
      // Return OTP in response for instant developer & tester convenience
      demoOtp: otp,
      isNewUser: !user.createdAt || (new Date() - new Date(user.createdAt)) < 5000,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify OTP and log in (WhatsApp-style instant JWT issue)
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res, next) => {
  try {
    const { identifier, otp } = req.body;
    const cleanId = (identifier || '').trim();
    const cleanOtp = (otp || '').trim();

    if (!cleanId || !cleanOtp) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both the phone/email and the 6-digit verification code.',
      });
    }

    const isEmail = cleanId.includes('@');
    const query = isEmail ? { email: cleanId.toLowerCase() } : { phoneNumber: cleanId };

    const user = await User.findOne(query).select('+otpCode +otpExpires');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found. Please request a new OTP.',
      });
    }

    if (!user.otpCode || user.otpCode !== cleanOtp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code. Please check and try again.',
      });
    }

    if (user.otpExpires && new Date() > user.otpExpires) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    // Clear OTP after successful verification
    user.otpCode = undefined;
    user.otpExpires = undefined;
    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save();

    res.json({
      success: true,
      user: {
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
      },
      token: generateToken(user._id),
      message: 'Verified successfully! Welcome to ChatIO.',
    });
  } catch (error) {
    next(error);
  }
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
  logoutUser,
  getMe,
  getDefaultAvatar,
};
