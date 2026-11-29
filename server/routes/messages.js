const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getMessages,
  markAsRead,
  markConversationAsRead,
  toggleReaction,
  deleteMessage,
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.post('/', sendMessage);
router.get('/:conversationId', getMessages);
router.put('/:id/read', markAsRead);
router.put('/conversation/:conversationId/read-all', markConversationAsRead);
router.put('/:id/reaction', toggleReaction);
router.delete('/:id', deleteMessage);

// Media attachment upload endpoint
router.post('/upload', upload.single('media'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded.' });
  }

  const mediaUrl = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    mediaUrl,
    mediaName: req.file.originalname,
    mediaSize: req.file.size,
    mediaType: req.file.mimetype.startsWith('image/') ? 'image' : 'file',
  });
});

module.exports = router;

