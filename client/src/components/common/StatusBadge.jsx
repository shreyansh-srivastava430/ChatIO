import React from 'react';

export const StatusBadge = ({ isOnline, lastSeenText, className = '' }) => {
  return (
    <div className={`flex items-center gap-1.5 text-xs ${className}`}>
      <span
        className={`w-2 h-2 rounded-full ${
          isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
        }`}
      />
      <span className={isOnline ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-500 dark:text-slate-400'}>
        {isOnline ? 'Online' : lastSeenText || 'Offline'}
      </span>
    </div>
  );
};

export default StatusBadge;

