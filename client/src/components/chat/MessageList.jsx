import React, { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import { getDayDivider } from '../../utils/dateUtils';
import { useAuth } from '../../context/AuthContext';
import { Loader2 } from 'lucide-react';

export const MessageList = ({
  messages = [],
  loading = false,
  onImageClick,
  onDeleteMessage,
}) => {
  const { user } = useAuth();
  const bottomRef = useRef(null);

  // Auto-scroll to bottom on messages update
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (loading && messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
          <span className="text-xs">Loading conversation history...</span>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 text-center">
        <div className="max-w-xs flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
            💬
          </div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No messages here yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Say hello to start the real-time conversation!
          </p>
        </div>
      </div>
    );
  }

  let lastDateDivider = null;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
      {messages.map((message, index) => {
        const isOwn = message.sender?._id === user?._id || message.sender === user?._id;
        const dateDivider = getDayDivider(message.createdAt);
        const showDivider = dateDivider !== lastDateDivider;
        lastDateDivider = dateDivider;

        return (
          <React.Fragment key={message._id || index}>
            {showDivider && (
              <div className="flex items-center justify-center my-4">
                <span className="px-3 py-1 text-[11px] font-medium bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-full shadow-2xs">
                  {dateDivider}
                </span>
              </div>
            )}
            <MessageBubble
              message={message}
              isOwn={isOwn}
              onImageClick={onImageClick}
              onDeleteSuccess={onDeleteMessage}
            />
          </React.Fragment>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
};

export default MessageList;

