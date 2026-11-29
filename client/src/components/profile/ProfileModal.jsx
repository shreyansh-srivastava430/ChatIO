import React, { useState } from 'react';
import { X, Camera, Check, Loader2, Mail, User as UserIcon, Info } from 'lucide-react';
import Avatar from '../common/Avatar';
import { userService } from '../../services/userService';
import { useAuth } from '../../context/AuthContext';
import { formatLastSeen } from '../../utils/dateUtils';
import { useSocket } from '../../context/SocketContext';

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

export const ProfileModal = ({ isOpen, onClose, viewUser = null }) => {
  const { user: currentUser, updateUser } = useAuth();
  const { isUserOnline } = useSocket();

  const isReadOnly = !!viewUser && viewUser._id !== currentUser?._id;
  const targetUser = viewUser || currentUser;

  const [name, setName] = useState(currentUser?.name || '');
  const [gender, setGender] = useState(currentUser?.gender || 'male');
  const [status, setStatus] = useState(currentUser?.status || '');
  const [profilePicture, setProfilePicture] = useState(currentUser?.profilePicture || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState(null);

  if (!isOpen || !targetUser) return null;

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await userService.uploadAvatar(formData);
      if (res.success) {
        setProfilePicture(res.avatarUrl);
      }
    } catch (err) {
      console.error('Avatar upload failed:', err);
      alert('Failed to upload image avatar.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSaving(true);
    setMessage(null);
    try {
      const res = await userService.updateProfile({
        name: name.trim(),
        status: status.trim(),
        profilePicture,
      });

      if (res.success) {
        updateUser(res.user);
        setMessage({ type: 'success', text: 'Profile updated successfully!' });
        setTimeout(() => {
          onClose();
        }, 1200);
      }
    } catch (err) {
      console.error('Failed to update profile:', err);
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update profile' });
    } finally {
      setIsSaving(false);
    }
  };

  const online = isUserOnline(targetUser._id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isReadOnly ? 'User Profile' : 'Profile Settings'}
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[75vh]">
          {/* Avatar Section */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative group">
              <Avatar
                src={isReadOnly ? targetUser.profilePicture : profilePicture}
                name={isReadOnly ? targetUser.name : name}
                size="2xl"
                isOnline={online}
                showStatus={true}
              />
              {!isReadOnly && (
                <label className="absolute bottom-0 right-0 p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg cursor-pointer transition transform hover:scale-110">
                  <Camera className="w-4 h-4" />
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileUpload}
                  />
                </label>
              )}
            </div>

            {isUploading && (
              <p className="text-xs text-indigo-500 mt-2 flex items-center gap-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading avatar...
              </p>
            )}

            {/* Avatar presets for editing */}
            {!isReadOnly && (
              <div className="mt-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGender('male');
                      setProfilePicture(MALE_AVATARS[0]);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                      gender === 'male'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    👨 Male Avatars
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGender('female');
                      setProfilePicture(FEMALE_AVATARS[0]);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                      gender === 'female'
                        ? 'bg-pink-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    👩 Female Avatars
                  </button>
                </div>
                <div className="flex items-center justify-center gap-2">
                  {(gender === 'female' ? FEMALE_AVATARS : MALE_AVATARS).map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt={`Preset ${i}`}
                      onClick={() => setProfilePicture(url)}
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
            )}
          </div>

          {message && (
            <div
              className={`p-3 rounded-xl mb-4 text-xs font-medium flex items-center gap-2 ${
                message.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
              }`}
            >
              {message.type === 'success' && <Check className="w-4 h-4" />}
              {message.text}
            </div>
          )}

          {/* Form fields */}
          {isReadOnly ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-500 flex items-center gap-1.5 mb-1">
                  <UserIcon className="w-3.5 h-3.5" /> Full Name
                </label>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl">
                  {targetUser.name}
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 flex items-center gap-1.5 mb-1">
                  <Mail className="w-3.5 h-3.5" /> Email
                </label>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl">
                  {targetUser.email}
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 flex items-center gap-1.5 mb-1">
                  <Info className="w-3.5 h-3.5" /> About / Bio
                </label>
                <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl">
                  {targetUser.status || 'No status bio provided'}
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Presence</label>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {online ? (
                    <span className="text-emerald-500 font-medium">Currently Online</span>
                  ) : (
                    formatLastSeen(targetUser.lastSeen, false)
                  )}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled
                  value={currentUser.email}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-slate-500 cursor-not-allowed"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Email cannot be changed</span>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block mb-1">
                  About / Bio
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  placeholder="Hey there! I am using ChatIO."
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;

