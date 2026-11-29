const express = require('express');
const router = express.Router();
const {
  createOrGetConversation,
  getConversations,
  getConversationById,
} = require('../controllers/conversationController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/', createOrGetConversation);
router.get('/', getConversations);
router.get('/:id', getConversationById);

module.exports = router;

