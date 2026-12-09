import React, { useState } from 'react';
import { formatMessageTime } from '../../utils/dateUtils';
import MessageStatusIcon from './MessageStatusIcon';
import { Smile, Trash2, FileText, Download } from 'lucide-react';
import { messageService } from '../../services/messageService';
import { useSocket } from '../../context/SocketContext';
import { resolveMediaUrl } from '../../utils/mediaUrl';

const QUICK_EMOJIS = ['❤️', '👍', '😂', '🔥', '🎉', '👏'];

export const MessageBubble = ({
  message,
  isOwn,
  showAvatar,
  onImageClick,
  onDeleteSuccess,
}) => {
  const { socket } = useSocket();
  const [showReactions, setShowReactions] = useState(false);
  const [showDeleteMenu, setShowDeleteMenu] = useState(false);

  const handleToggleReaction = async (emoji) => {
    setShowReactions(false);
    try {
      const res = await messageService.toggleReaction(message._id, emoji);
      if (res.success && socket) {
        socket.emit('message_reaction', {
          messageId: message._id,
          conversationId: message.conversationId,
          reactions: res.message.reactions,
        });
      }
    } catch (err) {
      console.error('Reaction error:', err);
    }
  };

  const handleDelete = async (forEveryone) => {
    setShowDeleteMenu(false);
    try {
      const res = await messageService.deleteMessage(message._id, forEveryone);
      if (res.success) {
        if (forEveryone && socket) {
          socket.emit('message_deleted', {
            messageId: message._id,
            conversationId: message.conversationId,
          });
        }
        if (onDeleteSuccess) {
          onDeleteSuccess(message._id, forEveryone);
        }
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  if (message.isDeleted) {
    return (
      <div className={`flex w-full mb-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
        <div
          className={`px-4 py-2 rounded-2xl text-xs italic border ${
            isOwn
              ? 'bg-indigo-50/50 dark:bg-slate-900/40 text-slate-400 border-indigo-100/50 dark:border-slate-800'
              : 'bg-slate-100 dark:bg-slate-900/60 text-slate-400 border-slate-200 dark:border-slate-800'
          }`}
        >
          🚫 This message was deleted
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group relative flex w-full mb-3 ${
        isOwn ? 'justify-end' : 'justify-start'
      }`}
      onMouseLeave={() => {
        setShowReactions(false);
        setShowDeleteMenu(false);
      }}
    >
      <div
        className={`relative flex flex-col max-w-[82%] sm:max-w-[70%] md:max-w-[60%] ${
          isOwn ? 'items-end' : 'items-start'
        }`}
      >
        {/* Quick actions bar (hover) */}
        <div
          className={`absolute top-0 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-2 py-0.5 shadow-md z-10 ${
            isOwn ? 'right-0' : 'left-0'
          }`}
        >
          <div className="relative">
            <button
              onClick={() => setShowReactions(!showReactions)}
              className="p-1 hover:text-indigo-600 dark:hover:text-indigo-400 text-slate-500 rounded-full transition"
              title="Add reaction"
            >
              <Smile className="w-3.5 h-3.5" />
            </button>

            {showReactions && (
              <div
                className={`absolute top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full shadow-lg p-1.5 flex items-center gap-1 z-20 ${
                  isOwn ? 'right-0' : 'left-0'
                }`}
              >
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleToggleReaction(emoji)}
                    className="hover:scale-125 transition-transform px-1 py-0.5 text-base"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setShowDeleteMenu(!showDeleteMenu)}
              className="p-1 hover:text-rose-600 dark:hover:text-rose-400 text-slate-500 rounded-full transition"
              title="Delete message"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>

            {showDeleteMenu && (
              <div
                className={`absolute top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl py-1 text-xs min-w-[130px] z-20 ${
                  isOwn ? 'right-0' : 'left-0'
                }`}
              >
                {isOwn && (
                  <button
                    onClick={() => handleDelete(true)}
                    className="w-full text-left px-3 py-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 font-medium transition"
                  >
                    Delete for everyone
                  </button>
                )}
                <button
                  onClick={() => handleDelete(false)}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
                >
                  Delete for me
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bubble container */}
        <div
          className={`rounded-2xl px-4 py-2.5 shadow-sm transition-all break-words ${
            isOwn
              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-br-xs'
              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/60 dark:border-slate-700/60 rounded-bl-xs'
          }`}
        >
          {/* Media preview */}
          {message.mediaUrl && message.messageType === 'image' && (
            <div className="mb-2 overflow-hidden rounded-xl cursor-pointer">
              <img
                src={resolveMediaUrl(message.mediaUrl)}
                alt={message.mediaName || 'Attachment'}
                className="max-h-64 max-w-full rounded-xl object-cover hover:opacity-95 transition"
                onClick={() =>
                  onImageClick &&
                  onImageClick(resolveMediaUrl(message.mediaUrl), message.mediaName)
                }
              />
            </div>
          )}

          {message.mediaUrl && message.messageType === 'file' && (
            <div
              className={`flex items-center gap-3 p-2.5 rounded-xl mb-2 ${
                isOwn ? 'bg-indigo-800/60' : 'bg-slate-100 dark:bg-slate-700'
              }`}
            >
              <FileText className="w-6 h-6 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate">{message.mediaName || 'Document'}</p>
                {message.mediaSize ? (
                  <p className="text-[10px] opacity-75">
                    {(message.mediaSize / (1024 * 1024)).toFixed(2)} MB
                  </p>
                ) : null}
              </div>
              <a
                href={resolveMediaUrl(message.mediaUrl)}
                download={message.mediaName}
                target="_blank"
                rel="noreferrer"
                className={`p-1.5 rounded-full ${
                  isOwn ? 'bg-indigo-700 hover:bg-indigo-600' : 'bg-white dark:bg-slate-600 hover:opacity-90'
                }`}
              >
                <Download className="w-4 h-4" />
              </a>
            </div>
          )}

          {/* Text content */}
          {message.content && (
            <p className="text-sm leading-relaxed whitespace-pre-wrap select-text">
              {message.content}
            </p>
          )}

          {/* Metadata: time + status tick */}
          <div
            className={`flex items-center gap-1.5 mt-1 select-none text-[10px] ${
              isOwn ? 'justify-end text-indigo-200' : 'justify-end text-slate-400 dark:text-slate-400'
            }`}
          >
            <span>{formatMessageTime(message.createdAt)}</span>
            {isOwn && <MessageStatusIcon status={message.status} />}
          </div>
        </div>

        {/* Reaction badges */}
        {message.reactions && message.reactions.length > 0 && (
          <div
            className={`flex flex-wrap gap-1 mt-1 ${
              isOwn ? 'justify-end' : 'justify-start'
            }`}
          >
            {Object.entries(
              message.reactions.reduce((acc, r) => {
                acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                return acc;
              }, {})
            ).map(([emoji, count]) => (
              <span
                key={emoji}
                onClick={() => handleToggleReaction(emoji)}
                className="cursor-pointer inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm hover:scale-105 transition-transform"
              >
                <span>{emoji}</span>
                {count > 1 && <span className="text-[10px] text-slate-500 font-medium">{count}</span>}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;

