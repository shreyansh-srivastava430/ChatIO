const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

// Map of userId -> Set of socketIds (to support multiple tabs/devices per user)
const userSocketsMap = new Map();

// Helper to check if a user is online
const isUserOnline = (userId) => {
  const sockets = userSocketsMap.get(userId.toString());
  return sockets && sockets.size > 0;
};

// Helper to get all currently online user IDs
const getOnlineUserIds = () => {
  const onlineIds = [];
  for (const [userId, sockets] of userSocketsMap.entries()) {
    if (sockets && sockets.size > 0) {
      onlineIds.push(userId);
    }
  }
  return onlineIds;
};

const setupSocket = (io) => {
  // Socket authentication middleware
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.split(' ')[1] ||
        socket.handshake.query?.token;

      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'chatio_super_secret_jwt_key_2026'
      );

      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      return next(new Error(`Authentication error: ${err.message}`));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();
    console.log(`[Socket] User connected: ${socket.user.name} (${userId}) - Socket ID: ${socket.id}`);

    // Join personal room for direct user notifications
    socket.join(`user_${userId}`);

    // Track active socket connection for this user
    if (!userSocketsMap.has(userId)) {
      userSocketsMap.set(userId, new Set());
    }
    userSocketsMap.get(userId).add(socket.id);

    // If this is the user's first active connection, mark online in DB and broadcast
    if (userSocketsMap.get(userId).size === 1) {
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
        lastSeen: new Date(),
      });

      // Broadcast user_online to all other connected clients
      socket.broadcast.emit('user_online', {
        userId,
        name: socket.user.name,
        profilePicture: socket.user.profilePicture,
      });
    }

    // Send current list of online users to the newly connected socket
    socket.emit('initial_online_users', getOnlineUserIds());

    // 1. JOIN CONVERSATION
    socket.on('join_conversation', async (conversationId) => {
      try {
        if (!conversationId) return;

        // Verify membership before allowing socket to join room
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
          return socket.emit('error', { message: 'Conversation not found' });
        }

        const isMember = conversation.participants.some(
          (p) => p.toString() === userId
        );

        if (!isMember) {
          return socket.emit('error', {
            message: 'Unauthorized: You are not a member of this conversation',
          });
        }

        socket.join(`conversation_${conversationId}`);
        console.log(`[Socket] User ${socket.user.name} joined conversation room: ${conversationId}`);
      } catch (err) {
        console.error('[Socket] join_conversation error:', err);
      }
    });

    // LEAVE CONVERSATION
    socket.on('leave_conversation', (conversationId) => {
      if (conversationId) {
        socket.leave(`conversation_${conversationId}`);
      }
    });

    // 2. SEND MESSAGE (Real-time message submission)
    socket.on('send_message', async (data, ack) => {
      try {
        const { conversationId, receiverId, content, messageType, mediaUrl, mediaName, mediaSize } = data;

        if (!conversationId || !receiverId) {
          if (ack) ack({ success: false, error: 'Invalid parameters' });
          return;
        }

        // Validate conversation membership
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
          if (ack) ack({ success: false, error: 'Conversation not found' });
          return;
        }

        const isMember = conversation.participants.some((p) => p.toString() === userId);
        if (!isMember) {
          if (ack) ack({ success: false, error: 'Unauthorized to post to this conversation' });
          return;
        }

        // Determine if receiver is currently online
        const receiverOnline = isUserOnline(receiverId);
        const initialStatus = receiverOnline ? 'delivered' : 'sent';

        // Persist message
        const message = await Message.create({
          conversationId,
          sender: userId,
          receiver: receiverId,
          content: content || '',
          messageType: messageType || (mediaUrl ? 'image' : 'text'),
          mediaUrl: mediaUrl || '',
          mediaName: mediaName || '',
          mediaSize: mediaSize || 0,
          status: initialStatus,
        });

        // Update conversation lastMessage & unread count
        const currentUnread = conversation.unreadCounts.get(receiverId.toString()) || 0;
        conversation.unreadCounts.set(receiverId.toString(), currentUnread + 1);
        conversation.lastMessage = message._id;
        await conversation.save();

        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'name email profilePicture')
          .populate('receiver', 'name email profilePicture');

        // Deliver message to conversation room and recipient personal room
        io.to(`conversation_${conversationId}`).emit('receive_message', populatedMessage);
        io.to(`user_${receiverId}`).emit('receive_message', populatedMessage);

        // Notify recipient about conversation list update (lastMessage & unread)
        io.to(`user_${receiverId}`).emit('conversation_updated', {
          conversationId,
          lastMessage: populatedMessage,
          unreadCount: currentUnread + 1,
        });

        // If delivered, notify sender
        if (initialStatus === 'delivered') {
          socket.emit('message_delivered', {
            messageId: populatedMessage._id,
            conversationId,
            status: 'delivered',
          });
        }

        // Acknowledge back to sender
        if (ack) {
          ack({ success: true, message: populatedMessage });
        }
      } catch (err) {
        console.error('[Socket] send_message error:', err);
        if (ack) ack({ success: false, error: err.message });
      }
    });

    // 3. TYPING INDICATOR
    socket.on('typing', ({ conversationId, receiverId }) => {
      if (!conversationId) return;
      socket.to(`conversation_${conversationId}`).emit('typing', {
        conversationId,
        userId,
        userName: socket.user.name,
      });
      if (receiverId) {
        socket.to(`user_${receiverId}`).emit('typing', {
          conversationId,
          userId,
          userName: socket.user.name,
        });
      }
    });

    // 4. STOP TYPING
    socket.on('stop_typing', ({ conversationId, receiverId }) => {
      if (!conversationId) return;
      socket.to(`conversation_${conversationId}`).emit('stop_typing', {
        conversationId,
        userId,
      });
      if (receiverId) {
        socket.to(`user_${receiverId}`).emit('stop_typing', {
          conversationId,
          userId,
        });
      }
    });

    // 5. MESSAGE DELIVERED ACKNOWLEDGEMENT
    socket.on('message_delivered', async ({ messageId, conversationId, senderId }) => {
      try {
        if (!messageId) return;
        const msg = await Message.findById(messageId);
        if (msg && msg.status === 'sent') {
          msg.status = 'delivered';
          await msg.save();

          // Inform sender that their message was delivered
          io.to(`user_${msg.sender}`).emit('message_delivered', {
            messageId: msg._id,
            conversationId: msg.conversationId,
            status: 'delivered',
          });
        }
      } catch (err) {
        console.error('[Socket] message_delivered error:', err);
      }
    });

    // 6. MESSAGE READ ACKNOWLEDGEMENT
    socket.on('message_read', async ({ conversationId, senderId }) => {
      try {
        if (!conversationId) return;

        // Mark all unread messages from this sender to current user as read
        await Message.updateMany(
          {
            conversationId,
            receiver: userId,
            status: { $ne: 'read' },
          },
          {
            $set: { status: 'read' },
          }
        );

        // Reset unread counts in conversation
        const conversation = await Conversation.findById(conversationId);
        if (conversation) {
          conversation.unreadCounts.set(userId, 0);
          await conversation.save();
        }

        // Notify the conversation and the sender that messages were read
        io.to(`conversation_${conversationId}`).emit('messages_read_receipt', {
          conversationId,
          readerId: userId,
        });

        if (senderId) {
          io.to(`user_${senderId}`).emit('messages_read_receipt', {
            conversationId,
            readerId: userId,
          });
        }
      } catch (err) {
        console.error('[Socket] message_read error:', err);
      }
    });

    // 7. EMOJI REACTION (Real-time sync)
    socket.on('message_reaction', ({ messageId, conversationId, reactions }) => {
      io.to(`conversation_${conversationId}`).emit('message_reaction_updated', {
        messageId,
        reactions,
      });
    });

    // 8. MESSAGE DELETED (Real-time sync)
    socket.on('message_deleted', ({ messageId, conversationId }) => {
      io.to(`conversation_${conversationId}`).emit('message_deleted', {
        messageId,
        conversationId,
      });
    });

    // 9. DISCONNECT PRESENCE HANDLING
    socket.on('disconnect', async () => {
      console.log(`[Socket] User disconnected: ${socket.user.name} (${userId}) - Socket ID: ${socket.id}`);

      const userSockets = userSocketsMap.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);

        // If no more active sockets for this user, mark as offline
        if (userSockets.size === 0) {
          userSocketsMap.delete(userId);
          const lastSeen = new Date();

          await User.findByIdAndUpdate(userId, {
            isOnline: false,
            lastSeen,
          });

          // Broadcast user_offline to all other clients
          socket.broadcast.emit('user_offline', {
            userId,
            lastSeen,
          });
          console.log(`[Socket] User ${socket.user.name} is now completely OFFLINE.`);
        }
      }
    });
  });
};

module.exports = { setupSocket };

