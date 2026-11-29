import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { conversationService } from '../services/conversationService';
import { messageService } from '../services/messageService';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import { soundManager } from '../utils/sound';

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [typingMap, setTypingMap] = useState({}); // { [conversationId]: { [userId]: userName } }

  const activeConvRef = useRef(activeConversation);
  activeConvRef.current = activeConversation;

  // 1. Fetch conversations on mount / login
  const loadConversations = useCallback(async () => {
    if (!user) return;
    setLoadingConversations(true);
    try {
      const res = await conversationService.getConversations();
      if (res.success) {
        setConversations(res.conversations);
      }
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setLoadingConversations(false);
    }
  }, [user]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // 2. Fetch messages when active conversation changes
  const loadMessages = useCallback(async (conversationId) => {
    if (!conversationId) return;
    setLoadingMessages(true);
    try {
      const res = await messageService.getMessages(conversationId);
      if (res.success) {
        setMessages(res.messages);
      }

      // Mark conversation as read via API and socket
      await messageService.markConversationAsRead(conversationId);
      if (socket && isConnected) {
        socket.emit('message_read', { conversationId });
      }

      // Clear local unread badge for this conversation
      setConversations((prev) =>
        prev.map((c) => {
          if (c._id === conversationId) {
            const updatedUnread = { ...c.unreadCounts, [user._id]: 0 };
            return { ...c, unreadCounts: updatedUnread };
          }
          return c;
        })
      );
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, [socket, isConnected, user?._id]);

  useEffect(() => {
    if (activeConversation?._id) {
      loadMessages(activeConversation._id);

      // Join socket room for this conversation
      if (socket && isConnected) {
        socket.emit('join_conversation', activeConversation._id);
      }
    } else {
      setMessages([]);
    }

    return () => {
      if (activeConversation?._id && socket && isConnected) {
        socket.emit('leave_conversation', activeConversation._id);
      }
    };
  }, [activeConversation?._id, socket, isConnected, loadMessages]);

  // 3. Socket event listeners for real-time messaging
  useEffect(() => {
    if (!socket || !isConnected) return;

    // A. Receive Message
    const handleReceiveMessage = (newMessage) => {
      const currentActive = activeConvRef.current;
      const isFromMe = newMessage.sender._id === user._id;

      // If active conversation matches, add message to stream
      if (currentActive && newMessage.conversationId === currentActive._id) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === newMessage._id)) return prev;
          return [...prev, newMessage];
        });

        // If I am looking at this conversation and I'm the receiver, mark as read immediately!
        if (!isFromMe) {
          socket.emit('message_read', {
            conversationId: currentActive._id,
            senderId: newMessage.sender._id,
          });
          messageService.markAsRead(newMessage._id).catch(() => {});
        }
      }

      // Play subtle chime if message is from someone else
      if (!isFromMe) {
        soundManager.playMessageChime();
      }

      // Update conversations list (lastMessage and unread count)
      setConversations((prev) => {
        let found = false;
        const updated = prev.map((c) => {
          if (c._id === newMessage.conversationId) {
            found = true;
            const currentCount =
              (c.unreadCounts && c.unreadCounts[user._id]) || 0;
            const newCount =
              currentActive && currentActive._id === c._id
                ? 0
                : isFromMe
                ? currentCount
                : currentCount + 1;

            return {
              ...c,
              lastMessage: newMessage,
              updatedAt: newMessage.createdAt,
              unreadCounts: {
                ...c.unreadCounts,
                [user._id]: newCount,
              },
            };
          }
          return c;
        });

        // Re-sort conversations by updatedAt desc
        return updated.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      });
    };

    // B. Message Delivered Acknowledgment
    const handleMessageDelivered = ({ messageId, conversationId }) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m._id === messageId && m.status === 'sent') {
            return { ...m, status: 'delivered' };
          }
          return m;
        })
      );
    };

    // C. Messages Read Receipt Acknowledgment
    const handleMessagesReadReceipt = ({ conversationId, readerId }) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.conversationId === conversationId && m.receiver._id === readerId) {
            return { ...m, status: 'read' };
          }
          return m;
        })
      );
    };

    // D. Typing event
    const handleTyping = ({ conversationId, userId, userName }) => {
      if (userId === user._id) return;
      setTypingMap((prev) => {
        const convUsers = { ...(prev[conversationId] || {}) };
        convUsers[userId] = userName;
        return { ...prev, [conversationId]: convUsers };
      });
    };

    // E. Stop Typing event
    const handleStopTyping = ({ conversationId, userId }) => {
      setTypingMap((prev) => {
        const convUsers = { ...(prev[conversationId] || {}) };
        delete convUsers[userId];
        return { ...prev, [conversationId]: convUsers };
      });
    };

    // F. Reaction updated
    const handleReactionUpdated = ({ messageId, reactions }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, reactions } : m))
      );
    };

    // G. Message deleted
    const handleMessageDeleted = ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m._id === messageId) {
            return {
              ...m,
              isDeleted: true,
              content: 'This message was deleted',
              mediaUrl: '',
            };
          }
          return m;
        })
      );
    };

    // H. Conversation update event from server
    const handleConversationUpdated = ({ conversationId, lastMessage, unreadCount }) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c._id === conversationId) {
            return {
              ...c,
              lastMessage,
              unreadCounts: {
                ...c.unreadCounts,
                [user._id]: unreadCount,
              },
            };
          }
          return c;
        })
      );
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('message_delivered', handleMessageDelivered);
    socket.on('messages_read_receipt', handleMessagesReadReceipt);
    socket.on('typing', handleTyping);
    socket.on('stop_typing', handleStopTyping);
    socket.on('message_reaction_updated', handleReactionUpdated);
    socket.on('message_deleted', handleMessageDeleted);
    socket.on('conversation_updated', handleConversationUpdated);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('message_delivered', handleMessageDelivered);
      socket.off('messages_read_receipt', handleMessagesReadReceipt);
      socket.off('typing', handleTyping);
      socket.off('stop_typing', handleStopTyping);
      socket.off('message_reaction_updated', handleReactionUpdated);
      socket.off('message_deleted', handleMessageDeleted);
      socket.off('conversation_updated', handleConversationUpdated);
    };
  }, [socket, isConnected, user?._id]);

  // Send message helper
  const sendMessage = async ({ content, mediaUrl, mediaName, mediaSize, messageType }) => {
    if (!activeConversation) return;

    const recipient = activeConversation.participants.find(
      (p) => p._id !== user._id
    );

    if (!recipient) return;

    const messageData = {
      conversationId: activeConversation._id,
      receiverId: recipient._id,
      content,
      mediaUrl,
      mediaName,
      mediaSize,
      messageType,
    };

    // 1. Try sending via Socket.IO for lowest latency
    if (socket && isConnected) {
      socket.emit('send_message', messageData, (ack) => {
        if (ack && ack.success) {
          // Handled via socket receive_message or acknowledgement
        } else {
          // Fallback to HTTP REST API if socket send failed
          messageService.sendMessage(messageData).catch(console.error);
        }
      });
    } else {
      // 2. Fallback to REST API
      const res = await messageService.sendMessage(messageData);
      if (res.success) {
        setMessages((prev) => [...prev, res.message]);
      }
    }
  };

  // Helper to start or open a chat with a specific user
  const startConversationWithUser = async (targetUserId) => {
    try {
      const res = await conversationService.createOrGetConversation(targetUserId);
      if (res.success && res.conversation) {
        // Add to conversations list if not present
        setConversations((prev) => {
          const exists = prev.some((c) => c._id === res.conversation._id);
          if (!exists) {
            return [res.conversation, ...prev];
          }
          return prev;
        });
        setActiveConversation(res.conversation);
        return res.conversation;
      }
    } catch (err) {
      console.error('Failed to start conversation:', err);
      throw err;
    }
  };

  // Emit typing indicator
  const emitTyping = (isTyping) => {
    if (!socket || !isConnected || !activeConversation) return;
    const recipient = activeConversation.participants.find(
      (p) => p._id !== user._id
    );
    if (!recipient) return;

    if (isTyping) {
      socket.emit('typing', {
        conversationId: activeConversation._id,
        receiverId: recipient._id,
      });
    } else {
      socket.emit('stop_typing', {
        conversationId: activeConversation._id,
        receiverId: recipient._id,
      });
    }
  };

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeConversation,
        setActiveConversation,
        messages,
        setMessages,
        loadingConversations,
        loadingMessages,
        loadConversations,
        sendMessage,
        startConversationWithUser,
        emitTyping,
        typingMap,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

