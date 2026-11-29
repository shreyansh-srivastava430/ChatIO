import React, { useState } from 'react';
import Sidebar from '../components/sidebar/Sidebar';
import ChatArea from '../components/chat/ChatArea';
import ProfileModal from '../components/profile/ProfileModal';
import ConnectionStatusToast from '../components/common/ConnectionStatusToast';
import { useChat } from '../context/ChatContext';

export const ChatDashboard = () => {
  const { activeConversation, setActiveConversation } = useChat();
  const [profileModalConfig, setProfileModalConfig] = useState({
    isOpen: false,
    viewUser: null,
  });

  const handleOpenMySettings = () => {
    setProfileModalConfig({ isOpen: true, viewUser: null });
  };

  const handleOpenParticipantProfile = (participant) => {
    setProfileModalConfig({ isOpen: true, viewUser: participant });
  };

  const handleCloseProfileModal = () => {
    setProfileModalConfig({ isOpen: false, viewUser: null });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Sidebar: hidden on mobile when a chat is open */}
      <Sidebar
        onOpenSettings={handleOpenMySettings}
        className={`${activeConversation ? 'hidden md:flex' : 'flex'}`}
      />

      {/* Main Chat Area: hidden on mobile when no chat is open */}
      <main
        className={`flex-1 h-full overflow-hidden ${
          !activeConversation ? 'hidden md:flex' : 'flex'
        }`}
      >
        <ChatArea
          onBack={() => setActiveConversation(null)}
          onOpenProfile={handleOpenParticipantProfile}
        />
      </main>

      {/* Profile / Settings Modal */}
      <ProfileModal
        isOpen={profileModalConfig.isOpen}
        viewUser={profileModalConfig.viewUser}
        onClose={handleCloseProfileModal}
      />

      {/* Real-time connection status toast */}
      <ConnectionStatusToast />
    </div>
  );
};

export default ChatDashboard;

