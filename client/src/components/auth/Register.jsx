import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { MessageSquare, Lock, Mail, Phone, User, Loader2, ArrowRight, Camera, Check } from 'lucide-react';
import { userService } from '../../services/userService';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const MALE_AVATARS = [
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
];

const FEMALE_AVATARS = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
];

export const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState('male'); // 'male' | 'female'
  const [profilePicture, setProfilePicture] = useState(MALE_AVATARS[0]);
  const [status, setStatus] = useState('Hey there! I am using ChatIO.');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [customAvatarUploaded, setCustomAvatarUploaded] = useState(false);

  // Switch gender and automatically update default profile photo to match
  const handleGenderChange = (selectedGender) => {
    setGender(selectedGender);
    if (!customAvatarUploaded) {
      if (selectedGender === 'female') {
        setProfilePicture(FEMALE_AVATARS[0]);
      } else {
        setProfilePicture(MALE_AVATARS[0]);
      }
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await userService.uploadAvatar(formData);
      if (res.success) {
        setProfilePicture(res.avatarUrl);
        setCustomAvatarUploaded(true);
      }
    } catch (err) {
      console.error('Avatar upload failed:', err);
      alert('Avatar upload failed. Please try a smaller image.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please provide your name.');
      return;
    }

    if (!email.trim() && !phoneNumber.trim()) {
      setError('Please provide at least an email address or a phone number.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    try {
      const res = await register({
        name: name.trim(),
        email: email.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        gender,
        password,
        status,
        profilePicture,
      });

      if (res.success) {
        navigate('/');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Registration failed. Please check your details.'
      );
    } finally {
      setLoading(false);
    }
  };

  const currentAvatars = gender === 'female' ? FEMALE_AVATARS : MALE_AVATARS;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50/50 via-slate-50 to-purple-50/30 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/20 py-8">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-slate-200/80 dark:border-slate-800 p-8">
        {/* Brand header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25 mb-3">
            <MessageSquare className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Create an Account
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Sign up with Email or Phone Number (WhatsApp Style)
          </p>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl text-xs font-medium bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Gender Selection & Profile Photo */}
          <div className="flex flex-col items-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Select Gender & Profile Photo
            </label>

            {/* Gender Toggle Pills */}
            <div className="grid grid-cols-2 gap-2 w-full max-w-xs mb-3">
              <button
                type="button"
                onClick={() => handleGenderChange('male')}
                className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  gender === 'male'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <span>👨 Male</span>
                {gender === 'male' && <Check className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => handleGenderChange('female')}
                className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  gender === 'female'
                    ? 'bg-pink-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <span>👩 Female</span>
                {gender === 'female' && <Check className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Main Avatar Preview with Camera Upload */}
            <div className="relative mb-2">
              <img
                src={resolveMediaUrl(profilePicture)}
                alt="Selected Profile"
                className={`w-20 h-20 rounded-full object-cover ring-4 shadow-md ${
                  gender === 'female' ? 'ring-pink-500' : 'ring-indigo-500'
                }`}
              />
              <label
                className={`absolute bottom-0 right-0 p-1.5 rounded-full shadow cursor-pointer transition text-white ${
                  gender === 'female'
                    ? 'bg-pink-600 hover:bg-pink-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
                title="Upload custom image"
              >
                <Camera className="w-3.5 h-3.5" />
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileUpload}
                />
              </label>
            </div>

            {uploadingAvatar && (
              <span className="text-[10px] text-indigo-500 flex items-center gap-1 mb-1">
                <Loader2 className="w-3 h-3 animate-spin" /> Uploading custom photo...
              </span>
            )}

            {/* Curated Gender-Accurate Avatars Tray */}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] text-slate-400 mr-1">Presets:</span>
              {currentAvatars.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt={`${gender} option ${i}`}
                  onClick={() => {
                    setProfilePicture(url);
                    setCustomAvatarUploaded(false);
                  }}
                  className={`w-8 h-8 rounded-full object-cover cursor-pointer hover:scale-110 transition ring-2 ${
                    profilePicture === url
                      ? gender === 'female'
                        ? 'ring-pink-500 scale-105'
                        : 'ring-indigo-600 scale-105'
                      : 'ring-transparent hover:ring-slate-300'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Full Name */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Phone Number (WhatsApp-style) */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Phone Number <span className="text-[10px] text-indigo-500 font-semibold">(WhatsApp Login Support)</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 555-0199 or +91 9876543210"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Provide Email, Phone Number, or both for flexible login.
            </span>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Password (min. 6 characters) *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl text-xs font-medium bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-xl shadow-md shadow-indigo-500/20 transition flex items-center justify-center gap-2 active:scale-98"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Create Account</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          Already registered?{' '}
          <Link
            to="/login"
            className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
