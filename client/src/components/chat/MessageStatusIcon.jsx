import React from 'react';
import { Check, CheckCheck } from 'lucide-react';

export const MessageStatusIcon = ({ status, className = '' }) => {
  if (status === 'read') {
    return (
      <span title="Read" className="inline-flex items-center text-sky-400">
        <CheckCheck className={`w-3.5 h-3.5 stroke-[2.5] ${className}`} />
      </span>
    );
  }

  if (status === 'delivered') {
    return (
      <span title="Delivered" className="inline-flex items-center text-slate-400 dark:text-slate-400">
        <CheckCheck className={`w-3.5 h-3.5 stroke-[2] ${className}`} />
      </span>
    );
  }

  // default 'sent'
  return (
    <span title="Sent" className="inline-flex items-center text-slate-400 dark:text-slate-400">
      <Check className={`w-3.5 h-3.5 stroke-[2] ${className}`} />
    </span>
  );
};

export default MessageStatusIcon;

