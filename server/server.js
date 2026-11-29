const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');

// Load environment variables
dotenv.config();

const { connectDB } = require('./config/db');
const { setupSocket } = require('./socket/socketManager');
const { notFound, errorHandler } = require('./middleware/error');
const User = require('./models/User');
const { seedUsers } = require('./utils/seedData');

// Route imports
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const conversationRoutes = require('./routes/conversations');
const messageRoutes = require('./routes/messages');

const app = express();
const server = http.createServer(app);

// Setup Socket.IO with CORS
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
  pingTimeout: 60000,
});

// Pass io to request object if routes need it
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Middleware
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);

// Root landing page
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>ChatIO API Server</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
        .card { background: #1e293b; padding: 2.5rem; border-radius: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); text-align: center; max-width: 480px; border: 1px solid #334155; }
        .badge { display: inline-flex; align-items: center; gap: 0.5rem; background: #064e3b; color: #34d399; padding: 0.35rem 0.85rem; border-radius: 9999px; font-size: 0.85rem; font-weight: 600; margin-bottom: 1rem; }
        .dot { width: 8px; height: 8px; background: #34d399; border-radius: 50%; }
        h1 { margin: 0 0 0.5rem; font-size: 1.75rem; color: #fff; }
        p { color: #94a3b8; font-size: 0.95rem; line-height: 1.5; margin-bottom: 1.5rem; }
        .btn { display: inline-block; background: #6366f1; color: #fff; padding: 0.75rem 1.5rem; border-radius: 0.75rem; text-decoration: none; font-weight: 600; font-size: 0.95rem; transition: background 0.2s; }
        .btn:hover { background: #4f46e5; }
        .routes { text-align: left; background: #0f172a; padding: 1rem; border-radius: 0.75rem; margin-top: 1.5rem; font-family: monospace; font-size: 0.8rem; color: #cbd5e1; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="badge"><span class="dot"></span> Backend API & Socket Server Active</div>
        <h1>ChatIO Backend is Running</h1>
        <p>This is the REST API & Socket.IO server. To use the chat application, open the frontend client:</p>
        <a class="btn" href="http://localhost:5173" target="_blank">Open Chat Application (Port 5173) &rarr;</a>
        <div class="routes">
          <strong>API Endpoints:</strong><br>
          • GET /api/health<br>
          • POST /api/auth/login<br>
          • POST /api/auth/register<br>
          • WebSocket: ws://localhost:5000
        </div>
      </div>
    </body>
    </html>
  `);
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date(),
    service: 'ChatIO Real-Time Backend',
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Setup Socket.IO Event Handlers
setupSocket(io);

const PORT = process.env.PORT || 5000;

// Connect to Database & start server
const startServer = () => {
  return new Promise(async (resolve, reject) => {
    try {
      await connectDB();

      // Auto-seed demo users if database is empty
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        console.log('[Init] No users found. Auto-seeding initial demo accounts...');
        for (const u of seedUsers) {
          await User.create(u);
        }
        console.log('[Init] Demo accounts ready! You can log in with:');
        console.log('       alice@chatio.com / password123');
        console.log('       bob@chatio.com / password123');
      }

      server.once('error', (err) => {
        reject(err);
      });

      server.listen(PORT, () => {
        console.log(`\n======================================================`);
        console.log(` ChatIO Server running in ${process.env.NODE_ENV || 'development'} mode`);
        console.log(` HTTP API listening at: http://localhost:${PORT}`);
        console.log(` Socket.IO endpoint active at: ws://localhost:${PORT}`);
        console.log(`======================================================\n`);
        resolve({ server, port: PORT });
      });
    } catch (error) {
      console.error('Failed to start server:', error);
      reject(error);
    }
  });
};

if (require.main === module) {
  startServer();
}

module.exports = { app, server, startServer, PORT };
