import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../common/Avatar';
import { Settings, LogOut, Sun, Moon, Volume2, VolumeX } from 'lucide-react';
import { soundManager } from '../../utils/sound';

export const UserProfileHeader = ({ onOpenSettings }) => {
  const { user, logout } = useAuth();
  const [isDark, setIsDark] = useState(() => {
    return document.documentElement.classList.contains('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [soundEnabled, setSoundEnabled] = useState(soundManager.enabled);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      setIsDark(false);
      localStorage.setItem('chatio_theme', 'light');
    } else {
      document.documentElement.classList.add('dark');
      setIsDark(true);
      localStorage.setItem('chatio_theme', 'dark');
    }
  };

  const toggleSound = () => {
    const newState = soundManager.toggleSound();
    setSoundEnabled(newState);
  };

  return (
    <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
      {/* Current User Info */}
      <div
        onClick={onOpenSettings}
        className="flex items-center gap-3 cursor-pointer group min-w-0"
        title="Click to edit profile"
      >
        <Avatar
          src={user?.profilePicture}
          name={user?.name || 'Me'}
          size="md"
          isOnline={true}
          showStatus={true}
        />
        <div className="min-w-0">
          <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
            {user?.name}
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
            {user?.status || 'Online'}
          </p>
        </div>
      </div>

      {/* Action shortcuts */}
      <div className="flex items-center gap-0.5 text-slate-500 dark:text-slate-400">
        {/* Sound toggle */}
        <button
          onClick={toggleSound}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition"
          title={soundEnabled ? 'Mute notification sound' : 'Enable notification sound'}
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-indigo-500" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
        </button>

        {/* Settings modal */}
        <button
          onClick={onOpenSettings}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition"
          title="Profile settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Logout */}
        <button
          onClick={() => {
            if (window.confirm('Are you sure you want to log out?')) {
              logout();
            }
          }}
          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default UserProfileHeader;

