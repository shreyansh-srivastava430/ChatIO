const express = require('express');
const router = express.Router();
const {
  getUsers,
  searchUsers,
  getUserById,
  updateProfile,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.get('/', getUsers);
router.get('/search', searchUsers);
router.get('/:id', getUserById);
router.put('/profile', updateProfile);

// Avatar upload route
router.post('/avatar', upload.single('avatar'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded.' });
  }

  const avatarUrl = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    avatarUrl,
    message: 'Avatar uploaded successfully.',
  });
});

module.exports = router;

