import React from 'react';
import Avatar from '../common/Avatar';
import { formatConversationTime } from '../../utils/dateUtils';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ImageIcon } from 'lucide-react';

export const ConversationItem = ({ conversation, isActive, onClick }) => {
  const { user } = useAuth();
  const { isUserOnline } = useSocket();

  // Find other participant
  const participant = conversation.participants.find((p) => p._id !== user?._id);

  if (!participant) return null;

  const online = isUserOnline(participant._id);

  // Handle both Mongoose Map serialized as object and plain object
  const getUnreadCount = () => {
    if (!conversation.unreadCounts || !user?._id) return 0;
    const counts = conversation.unreadCounts;
    // Mongoose Map serialized to plain obj keyed by userId
    return counts[user._id] || 0;
  };
  const unreadCount = getUnreadCount();

  const lastMsg = conversation.lastMessage;
  const isLastMsgOwn = lastMsg?.sender?._id === user?._id || lastMsg?.sender === user?._id;

  const formatSnippet = () => {
    if (!lastMsg) return 'No messages yet';
    if (lastMsg.isDeleted) return 'This message was deleted';
    if (lastMsg.mediaUrl) {
      return (
        <span className="flex items-center gap-1">
          <ImageIcon className="w-3 h-3 flex-shrink-0" />
          <span>{lastMsg.mediaType === 'image' ? 'Photo' : 'Document'}</span>
        </span>
      );
    }
    return lastMsg.content;
  };

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors border-b border-slate-100 dark:border-slate-800/40 select-none ${
        isActive
          ? 'bg-indigo-50/80 dark:bg-slate-800/80 border-l-4 border-l-indigo-600'
          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
      }`}
    >
      {/* Avatar with online dot */}
      <Avatar
        src={participant.profilePicture}
        name={participant.name}
        size="md"
        isOnline={online}
        showStatus={true}
      />

      {/* Middle info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <h3
            className={`text-sm font-semibold truncate ${
              isActive
                ? 'text-indigo-900 dark:text-indigo-200'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {participant.name}
          </h3>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap ml-2">
            {formatConversationTime(lastMsg?.createdAt || conversation.updatedAt)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p
            className={`text-xs truncate ${
              unreadCount > 0
                ? 'font-semibold text-slate-900 dark:text-slate-100'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {isLastMsgOwn && <span className="font-normal text-slate-400">You: </span>}
            {formatSnippet()}
          </p>

          {unreadCount > 0 && (
            <span className="flex-shrink-0 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-indigo-600 rounded-full shadow-xs">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConversationItem;

