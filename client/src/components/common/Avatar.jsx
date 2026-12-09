import React from 'react';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const sizeClasses = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-xl',
  '2xl': 'w-20 h-20 text-2xl',
};

const badgeSizes = {
  xs: 'w-2 h-2',
  sm: 'w-2.5 h-2.5',
  md: 'w-3 h-3',
  lg: 'w-3.5 h-3.5',
  xl: 'w-4 h-4',
  '2xl': 'w-5 h-5',
};

export const Avatar = ({
  src,
  name = 'User',
  size = 'md',
  isOnline = false,
  showStatus = false,
  className = '',
}) => {
  const getInitials = (n) => {
    if (!n) return 'U';
    const parts = n.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  };

  const resolvedSrc = resolveMediaUrl(src);

  return (
    <div className={`relative inline-block flex-shrink-0 ${className}`}>
      {resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={name}
          className={`${sizeClasses[size] || sizeClasses.md} rounded-full object-cover ring-2 ring-white dark:ring-slate-800 shadow-sm`}
          onError={(e) => {
            // Fallback to dicebear or initials if image fails
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'flex';
          }}
        />
      ) : null}

      <div
        style={{ display: resolvedSrc ? 'none' : 'flex' }}
        className={`${
          sizeClasses[size] || sizeClasses.md
        } rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-semibold items-center justify-center ring-2 ring-white dark:ring-slate-800 shadow-sm`}
      >
        {getInitials(name)}
      </div>

      {showStatus && (
        <span
          className={`absolute bottom-0 right-0 ${
            badgeSizes[size] || badgeSizes.md
          } rounded-full ring-2 ring-white dark:ring-slate-900 ${
            isOnline ? 'bg-emerald-500' : 'bg-slate-400'
          }`}
          title={isOnline ? 'Online' : 'Offline'}
        />
      )}
    </div>
  );
};

export default Avatar;

