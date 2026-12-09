const nodemailer = require('nodemailer');

/**
 * Normalize a phone number or email identifier for consistent DB lookups.
 */
const normalizeIdentifier = (raw) => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  // Keep leading '+' if present and strip spaces, dashes, parentheses
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  return hasPlus ? `+${digits}` : digits;
};

/**
 * Convert a raw/normalized phone number to E.164 format (e.g. +918639873595)
 */
const toE164Phone = (phone) => {
  const cleaned = normalizeIdentifier(phone);
  if (cleaned.startsWith('+')) return cleaned;
  const defaultCode = process.env.DEFAULT_COUNTRY_CODE || '+91';
  const codeDigits = defaultCode.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `+${codeDigits}${cleaned}`;
  }
  return `+${cleaned}`;
};

/**
 * Send OTP via Twilio Programmable SMS REST API
 */
const sendViaTwilioSms = async (toPhone, otp) => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;

  const url = `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`;
  const body = new URLSearchParams({
    To: toE164Phone(toPhone),
    From: from,
    Body: `Your ChatIO verification code is: ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
  });

  const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Twilio SMS delivery failed.');
  }
  return { provider: 'twilio-sms', sid: data.sid };
};

/**
 * Send OTP via Twilio Verify Service
 */
const sendViaTwilioVerify = async (toPhone) => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

  const url = `https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`;
  const body = new URLSearchParams({
    To: toE164Phone(toPhone),
    Channel: 'sms',
  });

  const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Twilio Verify failed to send OTP.');
  }
  return { provider: 'twilio-verify', status: data.status };
};

/**
 * Verify OTP via Twilio Verify Service
 */
const verifyViaTwilioVerify = async (toPhone, code) => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;

  const url = `https://verify.twilio.com/v2/Services/${serviceSid}/VerificationCheck`;
  const body = new URLSearchParams({
    To: toE164Phone(toPhone),
    Code: code,
  });

  const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = await response.json();
  if (!response.ok) {
    return false;
  }
  return data.status === 'approved';
};

/**
 * Send OTP via Fast2SMS (Indian 10-digit mobile numbers)
 */
const sendViaFast2SMS = async (toPhone, otp) => {
  const apiKey = process.env.FAST2SMS_API_KEY;
  const digits = normalizeIdentifier(toPhone).replace(/\D/g, '');
  const tenDigit = digits.length > 10 ? digits.slice(-10) : digits;

  const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
    method: 'POST',
    headers: {
      authorization: apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      route: 'otp',
      variables_values: otp,
      numbers: tenDigit,
    }),
  });

  const data = await response.json();
  if (!response.ok || data.return === false) {
    throw new Error(data.message?.[0] || data.message || 'Fast2SMS delivery failed.');
  }
  return { provider: 'fast2sms' };
};

/**
 * Send OTP via Email using Nodemailer SMTP
 */
const sendViaEmail = async (toEmail, otp) => {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || `"ChatIO" <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to: toEmail,
    subject: 'Your ChatIO Verification Code',
    text: `Your ChatIO verification code is ${otp}. This code expires in 10 minutes.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f8fafc; border-radius: 16px;">
        <h2 style="color: #4f46e5; margin-top: 0;">ChatIO Verification</h2>
        <p style="color: #334155; font-size: 15px;">Enter the following 6-digit code to verify your account:</p>
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; text-align: center; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #0f172a;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 13px; margin-bottom: 0;">This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { provider: 'smtp-email' };
};

const isSmsConfigured = () => {
  const hasTwilioSms =
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_PHONE_NUMBER;
  const hasTwilioVerify =
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_VERIFY_SERVICE_SID;
  const hasFast2Sms = Boolean(process.env.FAST2SMS_API_KEY);
  return Boolean(hasTwilioSms || hasTwilioVerify || hasFast2Sms);
};

const isEmailConfigured = () => {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
};

/**
 * Dispatch OTP to real SMS or Email recipient.
 * Never returns the OTP to the client.
 */
const dispatchOtp = async (identifier, otp) => {
  const isEmail = identifier.includes('@');

  if (isEmail) {
    if (!isEmailConfigured()) {
      const err = new Error(
        'Email OTP delivery is not configured yet. Please add SMTP_USER and SMTP_PASS in server/.env so verification codes are sent to the entered email.'
      );
      err.statusCode = 503;
      throw err;
    }
    return await sendViaEmail(identifier, otp);
  }

  // Phone number SMS dispatch
  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_VERIFY_SERVICE_SID
  ) {
    return await sendViaTwilioVerify(identifier);
  }

  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_PHONE_NUMBER
  ) {
    return await sendViaTwilioSms(identifier, otp);
  }

  if (process.env.FAST2SMS_API_KEY) {
    return await sendViaFast2SMS(identifier, otp);
  }

  const err = new Error(
    'Real SMS OTP delivery is not configured yet. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER (or FAST2SMS_API_KEY) in server/.env to receive OTPs on the entered phone number.'
  );
  err.statusCode = 503;
  throw err;
};

module.exports = {
  normalizeIdentifier,
  toE164Phone,
  dispatchOtp,
  verifyViaTwilioVerify,
  isSmsConfigured,
  isEmailConfigured,
};
