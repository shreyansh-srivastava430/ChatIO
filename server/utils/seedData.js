const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { connectDB } = require('../config/db');

dotenv.config({ path: path.join(__dirname, '../.env') });

const seedUsers = [
  {
    name: 'Alice Johnson',
    email: 'alice@chatio.com',
    password: 'password123',
    profilePicture: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    status: '✨ Designing delightful experiences | Available',
    isOnline: true,
  },
  {
    name: 'Bob Smith',
    email: 'bob@chatio.com',
    password: 'password123',
    profilePicture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    status: '🚀 Full-stack dev building the future',
    isOnline: false,
  },
  {
    name: 'Charlie Davis',
    email: 'charlie@chatio.com',
    password: 'password123',
    profilePicture: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
    status: '☕ Powered by coffee and real-time sockets',
    isOnline: true,
  },
  {
    name: 'Diana Prince',
    email: 'diana@chatio.com',
    password: 'password123',
    profilePicture: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    status: '📚 Reading documentation so you don\'t have to',
    isOnline: false,
  },
];

const seed = async () => {
  try {
    await connectDB();
    console.log('[Seed] Connected to database. Clearing existing data...');

    await User.deleteMany({});
    await Conversation.deleteMany({});
    await Message.deleteMany({});

    console.log('[Seed] Seeding sample users...');
    const createdUsers = [];
    for (const u of seedUsers) {
      const user = await User.create(u);
      createdUsers.push(user);
    }
    console.log(`[Seed] Created ${createdUsers.length} demo users:`);
    createdUsers.forEach((u) => console.log(`   - ${u.name} (${u.email}) / password123`));

    // Create a starter conversation between Alice and Bob
    const conversation = await Conversation.create({
      participants: [createdUsers[0]._id, createdUsers[1]._id],
      unreadCounts: new Map([
        [createdUsers[0]._id.toString(), 0],
        [createdUsers[1]._id.toString(), 0],
      ]),
    });

    const msg1 = await Message.create({
      conversationId: conversation._id,
      sender: createdUsers[0]._id,
      receiver: createdUsers[1]._id,
      content: 'Hey Bob! Welcome to ChatIO! 🚀',
      status: 'read',
    });

    const msg2 = await Message.create({
      conversationId: conversation._id,
      sender: createdUsers[1]._id,
      receiver: createdUsers[0]._id,
      content: 'Hi Alice! Real-time messaging with Socket.IO is so smooth! 🎉',
      status: 'read',
    });

    conversation.lastMessage = msg2._id;
    await conversation.save();

    console.log('[Seed] Initial conversation & messages seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Seeding error:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  seed();
}

module.exports = { seedUsers };

