const mongoose = require('mongoose');

let mongod = null;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chatio';

  try {
    // Set a short timeout for initial connection attempt so it fails fast if no local server
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.warn(`[Database] Could not connect to MongoDB at ${uri} (${err.message}).`);
    console.log('[Database] Attempting to initialize in-memory MongoDB fallback...');

    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      const memoryUri = mongod.getUri();
      const conn = await mongoose.connect(memoryUri);
      console.log(`[Database] In-memory MongoDB Connected successfully at ${memoryUri}`);
      console.log('[Database] Note: Data will be kept in memory for this session. Set MONGODB_URI in server/.env to persist to MongoDB Atlas or local MongoDB.');
      return conn;
    } catch (memErr) {
      console.error('[Database] In-memory MongoDB could not be started:', memErr.message);
      console.error('\n======================================================');
      console.error(' MongoDB Connection Error:');
      console.error(' Please ensure MongoDB is running or configure MONGODB_URI in server/.env');
      console.error(' Example: MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/chatio');
      console.error('======================================================\n');
      process.exit(1);
    }
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  } catch (error) {
    console.error('[Database] Disconnect error:', error);
  }
};

module.exports = { connectDB, disconnectDB };

