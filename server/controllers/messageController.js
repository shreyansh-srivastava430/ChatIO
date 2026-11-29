const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res, next) => {
  try {
    const { conversationId, receiverId, content, messageType, mediaUrl, mediaName, mediaSize } = req.body;

    if (!conversationId || !receiverId) {
      return res.status(400).json({
        success: false,
        message: 'conversationId and receiverId are required.',
      });
    }

    if (!content && !mediaUrl) {
      return res.status(400).json({
        success: false,
        message: 'Message content or media attachment is required.',
      });
    }

    // Verify conversation exists and user is participant
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const isParticipant = conversation.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to send messages to this conversation.',
      });
    }

    // Create message with initial status 'sent'
    const message = await Message.create({
      conversationId,
      sender: req.user._id,
      receiver: receiverId,
      content: content || '',
      messageType: messageType || (mediaUrl ? 'image' : 'text'),
      mediaUrl: mediaUrl || '',
      mediaName: mediaName || '',
      mediaSize: mediaSize || 0,
      status: 'sent',
    });

    // Update conversation lastMessage & increment unread counter for receiver
    const currentUnread = conversation.unreadCounts.get(receiverId.toString()) || 0;
    conversation.unreadCounts.set(receiverId.toString(), currentUnread + 1);
    conversation.lastMessage = message._id;
    await conversation.save();

    // Populate sender and receiver for response
    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name email profilePicture')
      .populate('receiver', 'name email profilePicture');

    res.status(201).json({
      success: true,
      message: populatedMessage,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get paginated messages for a conversation
// @route   GET /api/messages/:conversationId
// @access  Private
const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50;
    const skip = (page - 1) * limit;

    // Verify user is participant in conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    const isParticipant = conversation.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view messages in this conversation.',
      });
    }

    // Query messages excluding deleted ones for current user
    const totalMessages = await Message.countDocuments({
      conversationId,
      deletedFor: { $ne: req.user._id },
    });

    // Retrieve messages in chronological order (oldest first)
    const messages = await Message.find({
      conversationId,
      deletedFor: { $ne: req.user._id },
    })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .populate('sender', 'name email profilePicture')
      .populate('receiver', 'name email profilePicture')
      .populate('reactions.user', 'name profilePicture');

    res.json({
      success: true,
      count: messages.length,
      total: totalMessages,
      page,
      pages: Math.ceil(totalMessages / limit),
      messages,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark specific message as read
// @route   PUT /api/messages/:id/read
// @access  Private
const markAsRead = async (req, res, next) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found.',
      });
    }

    // Only receiver can mark as read
    if (message.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only recipient can mark this message as read.',
      });
    }

    message.status = 'read';
    await message.save();

    res.json({
      success: true,
      message,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all messages in a conversation as read for recipient
// @route   PUT /api/messages/conversation/:conversationId/read-all
// @access  Private
const markConversationAsRead = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    // Update all unread messages received by current user
    const updateResult = await Message.updateMany(
      {
        conversationId,
        receiver: req.user._id,
        status: { $ne: 'read' },
      },
      {
        $set: { status: 'read' },
      }
    );

    // Reset unread count for current user in conversation
    const conversation = await Conversation.findById(conversationId);
    if (conversation) {
      conversation.unreadCounts.set(req.user._id.toString(), 0);
      await conversation.save();
    }

    res.json({
      success: true,
      modifiedCount: updateResult.modifiedCount,
      message: 'All messages marked as read.',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add / toggle emoji reaction
// @route   PUT /api/messages/:id/reaction
// @access  Private
const toggleReaction = async (req, res, next) => {
  try {
    const { emoji } = req.body;
    if (!emoji) {
      return res.status(400).json({ success: false, message: 'Emoji is required.' });
    }

    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const existingReactionIndex = message.reactions.findIndex(
      (r) => r.user.toString() === req.user._id.toString() && r.emoji === emoji
    );

    if (existingReactionIndex > -1) {
      // Remove reaction if clicked again
      message.reactions.splice(existingReactionIndex, 1);
    } else {
      // Add reaction
      message.reactions.push({ user: req.user._id, emoji });
    }

    await message.save();

    const populated = await Message.findById(message._id)
      .populate('sender', 'name email profilePicture')
      .populate('receiver', 'name email profilePicture')
      .populate('reactions.user', 'name profilePicture');

    res.json({
      success: true,
      message: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete message (for everyone if sender, or delete for me)
// @route   DELETE /api/messages/:id
// @access  Private
const deleteMessage = async (req, res, next) => {
  try {
    const { forEveryone } = req.query;
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const isSender = message.sender.toString() === req.user._id.toString();

    if (forEveryone === 'true' && isSender) {
      message.isDeleted = true;
      message.content = 'This message was deleted';
      message.mediaUrl = '';
      await message.save();

      return res.json({
        success: true,
        message,
        type: 'deleted_for_everyone',
      });
    }

    // Otherwise delete for me only
    if (!message.deletedFor.includes(req.user._id)) {
      message.deletedFor.push(req.user._id);
      await message.save();
    }

    res.json({
      success: true,
      messageId: message._id,
      type: 'deleted_for_me',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendMessage,
  getMessages,
  markAsRead,
  markConversationAsRead,
  toggleReaction,
  deleteMessage,
};

