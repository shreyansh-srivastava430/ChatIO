import React from 'react';
import { ArrowLeft, MoreVertical, Phone, Video } from 'lucide-react';
import Avatar from '../common/Avatar';
import StatusBadge from '../common/StatusBadge';
import { formatLastSeen } from '../../utils/dateUtils';
import { useSocket } from '../../context/SocketContext';

export const ChatHeader = ({
  participant,
  onBack,
  onOpenProfile,
}) => {
  const { isUserOnline } = useSocket();

  if (!participant) return null;

  const online = isUserOnline(participant._id);

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs z-10">
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile Back Button */}
        <button
          onClick={onBack}
          className="md:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Back to conversations"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* User Avatar */}
        <div
          onClick={onOpenProfile}
          className="cursor-pointer hover:opacity-90 transition"
        >
          <Avatar
            src={participant.profilePicture}
            name={participant.name}
            size="md"
            isOnline={online}
            showStatus={true}
          />
        </div>

        {/* Name and Status */}
        <div className="min-w-0">
          <h2
            onClick={onOpenProfile}
            className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate cursor-pointer hover:underline"
          >
            {participant.name}
          </h2>
          <StatusBadge
            isOnline={online}
            lastSeenText={formatLastSeen(participant.lastSeen, online)}
          />
        </div>
      </div>

      {/* Action icons */}
      <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
        <button
          onClick={() => alert('Audio call feature is coming soon!')}
          className="p-2 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Start voice call (Demo preview)"
        >
          <Phone className="w-4 h-4" />
        </button>
        <button
          onClick={() => alert('Video call feature is coming soon!')}
          className="p-2 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Start video call (Demo preview)"
        >
          <Video className="w-4 h-4" />
        </button>
        <button
          onClick={onOpenProfile}
          className="p-2 hover:text-slate-800 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="User info"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default ChatHeader;

