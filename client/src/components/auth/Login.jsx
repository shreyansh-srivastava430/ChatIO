import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  MessageSquare,
  Lock,
  Mail,
  Phone,
  Loader2,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Send,
  AlertCircle,
} from 'lucide-react';

export const Login = () => {
  const navigate = useNavigate();
  const { login, sendOtp, verifyOtp } = useAuth();

  // Mode: 'password' or 'otp' (WhatsApp style)
  const [authMode, setAuthMode] = useState('otp');

  // Password mode state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // OTP mode state (WhatsApp style - real SMS/Email delivery, NO auto-fill)
  const [otpTarget, setOtpTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpChannel, setOtpChannel] = useState('sms');
  const [otpStatus, setOtpStatus] = useState({ smsConfigured: true, emailConfigured: true });

  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get('/auth/otp-status')
      .then((res) => {
        if (res.data?.success) {
          setOtpStatus({
            smsConfigured: res.data.smsConfigured,
            emailConfigured: res.data.emailConfigured,
          });
        }
      })
      .catch(() => {});
  }, []);

  // 1. Password submit (handles email OR phone number)
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      const res = await login(identifier, password);
      if (res.success) {
        navigate('/');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Invalid email/phone or password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // 2. WhatsApp-style: Send real OTP to the entered phone number or email
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!otpTarget.trim()) {
      setError('Please enter a phone number or email address.');
      return;
    }

    setError('');
    setInfoMessage('');
    setOtpCode('');
    setLoading(true);

    try {
      const res = await sendOtp({ identifier: otpTarget.trim() });
      if (res.success) {
        setOtpSent(true);
        setOtpChannel(res.channel || (otpTarget.includes('@') ? 'email' : 'sms'));
        setInfoMessage(
          res.message ||
            `Verification code sent to ${otpTarget.trim()}. Please check that ${
              otpTarget.includes('@') ? 'email inbox' : 'phone SMS'
            } and enter the code below.`
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send verification code.');
    } finally {
      setLoading(false);
    }
  };

  // 3. WhatsApp-style: Verify OTP entered by user & Login
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setError('Please enter the 6-digit verification code sent to your device.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await verifyOtp(otpTarget.trim(), otpCode.trim());
      if (res.success) {
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  // Quick 1-click test fill helper
  const handleDemoFill = (loginId, pass) => {
    setAuthMode('password');
    setIdentifier(loginId);
    setPassword(pass || 'password123');
    setError('');
    setInfoMessage('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50/50 via-slate-50 to-purple-50/30 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/20 py-8">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-8">
        {/* Brand header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25 mb-3">
            <MessageSquare className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome to <span className="text-indigo-600 dark:text-indigo-400">ChatIO</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-Time Chat with WhatsApp-Style Auth & JWT
          </p>
        </div>

        {/* Auth Mode Tabs */}
        <div className="grid grid-cols-2 p-1 mb-6 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setAuthMode('otp');
              setError('');
              setInfoMessage('');
            }}
            className={`py-2 px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition ${
              authMode === 'otp'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>WhatsApp OTP</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthMode('password');
              setError('');
              setInfoMessage('');
            }}
            className={`py-2 px-3 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition ${
              authMode === 'password'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Password Login</span>
          </button>
        </div>

        {/* Quick Demo Fill Pills */}
        <div className="mb-5 p-3 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900/40">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Instant Demo Accounts (Click to Fill):</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => handleDemoFill('alice@chatio.com', 'password123')}
              className="py-1 px-2 text-left bg-white dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition truncate"
            >
              👩 Alice
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('bob@chatio.com', 'password123')}
              className="py-1 px-2 text-left bg-white dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition truncate"
            >
              👨 Bob
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('charlie@chatio.com', 'password123')}
              className="py-1 px-2 text-left bg-white dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition truncate"
            >
              🧑 Charlie
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl text-xs font-medium bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {infoMessage && (
          <div className="p-3 mb-4 rounded-xl text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            {infoMessage}
          </div>
        )}

        {/* ─── OPTION A: WhatsApp-Style OTP Login ─── */}
        {authMode === 'otp' ? (
          <div className="space-y-4">
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number or Email (WhatsApp Verification)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={otpTarget}
                      onChange={(e) => setOtpTarget(e.target.value)}
                      placeholder="+91 9876543210 or name@example.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    The 6-digit OTP will be sent directly to the phone number or email you enter.
                  </span>
                </div>

                {(!otpStatus.smsConfigured || !otpStatus.emailConfigured) && (
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-700 dark:text-amber-300">
                    <strong>Provider setup required for live OTPs:</strong>{' '}
                    {!otpStatus.smsConfigured &&
                      'Add Twilio or Fast2SMS keys in server/.env for SMS. '}
                    {!otpStatus.emailConfigured &&
                      'Add SMTP_USER & SMTP_PASS in server/.env for Email OTP.'}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !otpTarget.trim()}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-medium text-sm rounded-xl shadow-md shadow-emerald-500/20 transition flex items-center justify-center gap-2 active:scale-98"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Send 6-Digit OTP</span>
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Enter 6-Digit Code sent via {otpChannel === 'email' ? 'Email' : 'SMS'} to:
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode('');
                        setInfoMessage('');
                        setError('');
                      }}
                      className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Change
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    {otpTarget}
                  </div>

                  <div className="relative">
                    <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code"
                      className="w-full pl-9 pr-3 py-2.5 text-base tracking-widest font-mono font-bold rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || otpCode.length < 6}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-medium text-sm rounded-xl shadow-md shadow-emerald-500/20 transition flex items-center justify-center gap-2 active:scale-98"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Verify & Continue</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="text-xs text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 underline"
                  >
                    Resend Code
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          /* ─── OPTION B: Password Login (Email or Phone) ─── */
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address or Phone Number
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com or 8639873595"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-xl shadow-md shadow-indigo-500/20 transition flex items-center justify-center gap-2 active:scale-98"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
          >
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
