import React, { useState } from 'react';
import UserProfileHeader from './UserProfileHeader';
import ConversationList from './ConversationList';
import SearchUsersModal from './SearchUsersModal';
import { MessageSquarePlus } from 'lucide-react';
import { useChat } from '../../context/ChatContext';

export const Sidebar = ({ onOpenSettings, className = '' }) => {
  const { startConversationWithUser } = useChat();
  const [showSearchModal, setShowSearchModal] = useState(false);

  const handleSelectUser = async (targetUserId) => {
    setShowSearchModal(false);
    try {
      await startConversationWithUser(targetUserId);
    } catch (err) {
      console.error('Failed to open chat:', err);
    }
  };

  return (
    <aside
      className={`flex flex-col h-full w-full md:w-80 lg:w-96 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex-shrink-0 ${className}`}
    >
      {/* User Header Profile */}
      <UserProfileHeader onOpenSettings={onOpenSettings} />

      {/* Action Banner / Start New Chat */}
      <div className="px-4 py-2.5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Messages
        </span>
        <button
          onClick={() => setShowSearchModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg shadow-xs transition"
          title="Start new conversation"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          <span>New</span>
        </button>
      </div>

      {/* Conversations Stream */}
      <ConversationList onOpenNewChat={() => setShowSearchModal(true)} />

      {/* Search Modal */}
      <SearchUsersModal
        isOpen={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        onSelectUser={handleSelectUser}
      />
    </aside>
  );
};

export default Sidebar;

