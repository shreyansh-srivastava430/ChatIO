import React from 'react';

export const TypingIndicator = ({ typingUserNames = [] }) => {
  if (!typingUserNames || typingUserNames.length === 0) return null;

  const namesString =
    typingUserNames.length === 1
      ? `${typingUserNames[0]} is typing`
      : `${typingUserNames.join(', ')} are typing`;

  return (
    <div className="flex items-center gap-2 px-4 py-2 text-xs text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-full w-fit mb-2 shadow-sm border border-indigo-100 dark:border-indigo-900/40 animate-fade-in">
      <span className="flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-typing-1" />
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-typing-2" />
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-typing-3" />
      </span>
      <span className="font-medium italic">{namesString}</span>
    </div>
  );
};

export default TypingIndicator;

