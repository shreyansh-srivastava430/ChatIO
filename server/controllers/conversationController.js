const Conversation = require('../models/Conversation');
const User = require('../models/User');

// @desc    Create or get existing 1-on-1 conversation
// @route   POST /api/conversations
// @access  Private
const createOrGetConversation = async (req, res, next) => {
  try {
    const { recipientId } = req.body;

    if (!recipientId) {
      return res.status(400).json({
        success: false,
        message: 'Recipient ID is required.',
      });
    }

    if (recipientId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create a conversation with yourself.',
      });
    }

    // Verify recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: 'Recipient user does not exist.',
      });
    }

    // Check if conversation already exists between these 2 users
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, recipientId], $size: 2 },
    })
      .populate('participants', 'name email profilePicture isOnline lastSeen status')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender receiver', select: 'name email profilePicture' },
      });

    if (!conversation) {
      // Create new conversation
      conversation = await Conversation.create({
        participants: [req.user._id, recipientId],
        unreadCounts: new Map([
          [req.user._id.toString(), 0],
          [recipientId.toString(), 0],
        ]),
      });

      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'name email profilePicture isOnline lastSeen status')
        .populate({
          path: 'lastMessage',
          populate: { path: 'sender receiver', select: 'name email profilePicture' },
        });
    }

    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all conversations for authenticated user
// @route   GET /api/conversations
// @access  Private
const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate('participants', 'name email profilePicture isOnline lastSeen status')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender receiver', select: 'name email profilePicture' },
      })
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get conversation by ID
// @route   GET /api/conversations/:id
// @access  Private
const getConversationById = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate('participants', 'name email profilePicture isOnline lastSeen status')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender receiver', select: 'name email profilePicture' },
      });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    // Check membership authorization
    const isParticipant = conversation.participants.some(
      (p) => p._id.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You are not a participant in this conversation.',
      });
    }

    res.json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrGetConversation,
  getConversations,
  getConversationById,
};

