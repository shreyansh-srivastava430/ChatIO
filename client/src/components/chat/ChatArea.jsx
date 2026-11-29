import React, { useState } from 'react';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';
import MediaPreviewModal from './MediaPreviewModal';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { MessageSquareDashed } from 'lucide-react';

export const ChatArea = ({ onBack, onOpenProfile }) => {
  const { user } = useAuth();
  const {
    activeConversation,
    messages,
    loadingMessages,
    sendMessage,
    emitTyping,
    typingMap,
    setMessages,
  } = useChat();

  const [previewMedia, setPreviewMedia] = useState(null);

  if (!activeConversation) {
    return (
      <div className="flex-1 hidden md:flex flex-col items-center justify-center p-8 bg-slate-50 dark:bg-slate-950 text-center select-none">
        <div className="w-20 h-20 rounded-3xl bg-indigo-50 dark:bg-slate-900 border border-indigo-100 dark:border-slate-800 text-indigo-500 flex items-center justify-center mb-4 shadow-sm">
          <MessageSquareDashed className="w-10 h-10" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-1">
          Welcome to ChatIO
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          Select an existing conversation from the sidebar or search for users to start instant real-time messaging.
        </p>
      </div>
    );
  }

  // Get other participant in conversation
  const participant = activeConversation.participants.find(
    (p) => p._id !== user?._id
  );

  // Get active typers for this conversation
  const typers = typingMap[activeConversation._id]
    ? Object.values(typingMap[activeConversation._id])
    : [];

  const handleImageClick = (src, title) => {
    setPreviewMedia({ src, title });
  };

  const handleDeleteMessage = (messageId, forEveryone) => {
    if (forEveryone) {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId
            ? { ...m, isDeleted: true, content: 'This message was deleted', mediaUrl: '' }
            : m
        )
      );
    } else {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50/50 dark:bg-slate-950 overflow-hidden relative">
      {/* Top Header */}
      <ChatHeader
        participant={participant}
        onBack={onBack}
        onOpenProfile={() => onOpenProfile && onOpenProfile(participant)}
      />

      {/* Messages Stream */}
      <MessageList
        messages={messages}
        loading={loadingMessages}
        onImageClick={handleImageClick}
        onDeleteMessage={handleDeleteMessage}
      />

      {/* Real-Time Typing Indicator Floating Bar */}
      <div className="px-4">
        <TypingIndicator typingUserNames={typers} />
      </div>

      {/* Message Composer */}
      <MessageInput
        onSendMessage={sendMessage}
        onTypingChange={emitTyping}
      />

      {/* Media Fullscreen Preview */}
      <MediaPreviewModal
        isOpen={!!previewMedia}
        src={previewMedia?.src}
        title={previewMedia?.title}
        onClose={() => setPreviewMedia(null)}
      />
    </div>
  );
};

export default ChatArea;

