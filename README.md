# ChatIO — Real-Time Chat Application (MERN Stack + Socket.IO)

![ChatIO Banner](https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80)

> A modern, full-stack real-time messaging platform built strictly according to the **Software Requirements Specification (SRS v1.0)** using **MongoDB, Express.js, React.js, Node.js, and Socket.IO**.

---

## 🚀 Key Features

### 🔐 1. Authentication & Security (FR-01 to FR-03, NFR-02)
- **WhatsApp-Style Authentication**: Real-time login with **Email OR Phone Number** via 6-digit OTP code verification or password.
- **Gender-Accurate Avatars**: Interactive Male / Female profile selector with gender-specific curated presets and camera upload, ensuring male accounts always receive male portraits and female accounts receive female portraits.
- **JWT Authorization**: Token-based protected routes for REST endpoints and handshake authentication for Socket.IO.
- **Session Termination**: Secure logout with server-side presence updates and token invalidation.
- **Quick Demo Fill Buttons**: 1-click credentials autofill on the login screen for instant paired testing (Alice, Bob, and WhatsApp Phone Demo).

### 💬 2. One-to-One Real-Time Messaging (FR-05, FR-06, FR-10)
- **Instant Message Delivery**: Sub-10ms delivery via bidirectional Socket.IO rooms.
- **Message Persistence**: Messages and conversation metadata are validated and persisted to MongoDB before delivery acknowledgement.
- **Chat History**: Chronologically sorted conversation messages with intelligent day dividers (`Today`, `Yesterday`, formatted dates).
- **Unread Message Counters**: Live badges showing unread messages per conversation, updated instantaneously upon arrival and cleared when viewed.

### 🟢 3. Live Presence & Typing Indicators (FR-07, FR-08)
- **Online / Offline Status**: Multi-device and multi-tab connection tracking. When users connect or disconnect, `user_online` and `user_offline` events update all client interfaces with animated presence badges and last-seen timestamps.
- **Typing Indicator**: Real-time 3-dot animated bouncing indicator notifying the other participant when someone is actively typing, with a 2-second debounce timer.

### ✉️ 4. Delivery & Read Receipts (FR-09)
- **Sent (`✓`)**: Single checkmark when the message is accepted and persisted by the server.
- **Delivered (`✓✓`)**: Double gray checkmarks when the recipient's client receives the socket event.
- **Read (`✓✓` Cyan/Blue)**: Double bright blue checkmarks when the recipient views the conversation.

### 🎨 5. Bonus Enhanced Features (Section 14 & Extensions)
- **Emoji Picker & Fast Palette**: Integrated emoji drawer for expressive messages.
- **Emoji Reactions**: Hover over any message to react with ❤️, 👍, 😂, 🔥, 🎉, 👏 with live synchronized reaction counters.
- **Image & File Attachments**: Upload photos or documents up to 10MB with thumbnail previews and full-screen lightbox preview modal (`MediaPreviewModal`).
- **Message Deletion**: Support for "Delete for everyone" and "Delete for me".
- **Dark / Light Theme Toggle**: Persistent theme state with sleek Tailwind dark mode styling.
- **Sound Notifications**: Web Audio API synthesized harmonic chime on incoming messages with a 1-click mute toggle.
- **User Search & Discovery (FR-04)**: Real-time search by name or email with instant 1-click conversation creation.
- **Profile Management (FR-11)**: Update display name, custom avatar (presets or image upload), and bio status.
- **Responsive Layout (FR-12)**: Adapts smoothly between desktop two-pane layout and mobile single-pane view with back navigation.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React, Axios, Socket.IO Client, React Router v6 |
| **Backend** | Node.js, Express.js, Socket.IO, JWT, bcryptjs, Multer |
| **Database** | MongoDB, Mongoose ODM *(with zero-config in-memory fallback)* |
| **Real-Time** | WebSocket / Socket.IO bidirectional event transport |

---

## 📂 Project Structure

```
chatio/
├── package.json               # Root scripts (concurrent dev, test, seed, build)
├── README.md                  # Project documentation
├── client/                    # React frontend application
│   ├── index.html             # Entry HTML
│   ├── package.json           # Client dependencies
│   ├── vite.config.js         # Vite configuration with API proxying
│   ├── tailwind.config.js     # Tailwind CSS theme configuration
│   └── src/
│       ├── main.jsx           # React DOM root
│       ├── App.jsx            # Route declarations & theme initializers
│       ├── index.css          # Tailwind base & custom animations
│       ├── context/
│       │   ├── AuthContext.jsx       # User state, JWT storage & auth APIs
│       │   ├── SocketContext.jsx     # Socket lifecycle & presence tracking
│       │   └── ChatContext.jsx       # Messages, conversations & typing sync
│       ├── services/
│       │   ├── api.js                # Axios instance with auth interceptor
│       │   ├── authService.js        # Auth REST requests
│       │   ├── userService.js        # User search & profile requests
│       │   ├── conversationService.js# Conversations REST requests
│       │   └── messageService.js     # Messages, reactions & uploads
│       ├── components/
│       │   ├── auth/
│       │   │   ├── Login.jsx         # Login screen + 1-click demo accounts
│       │   │   └── Register.jsx      # Registration + avatar picker
│       │   ├── sidebar/
│       │   │   ├── Sidebar.jsx       # Sidebar master container
│       │   │   ├── UserProfileHeader.jsx # Current user bar, theme & mute
│       │   │   ├── ConversationList.jsx  # Chat list with filter
│       │   │   ├── ConversationItem.jsx  # Chat item with unread badge
│       │   │   └── SearchUsersModal.jsx  # FR-04 User discovery modal
│       │   ├── chat/
│       │   │   ├── ChatArea.jsx          # Chat layout & empty state
│       │   │   ├── ChatHeader.jsx        # Active participant info & status
│       │   │   ├── MessageList.jsx       # Scrollable stream & day dividers
│       │   │   ├── MessageBubble.jsx     # Bubble, ticks, reactions, delete
│       │   │   ├── MessageInput.jsx      # Composer, attachments, emoji
│       │   │   ├── MessageStatusIcon.jsx # Sent/Delivered/Read ticks
│       │   │   ├── TypingIndicator.jsx   # 3-dot animated bouncing indicator
│       │   │   └── MediaPreviewModal.jsx # Image lightbox modal
│       │   ├── profile/
│       │   │   └── ProfileModal.jsx      # FR-11 Profile & bio editor
│       │   └── common/
│       │       ├── Avatar.jsx            # Reusable avatar with online ring
│       │       └── StatusBadge.jsx       # Online / Last seen indicator
│       └── utils/
│           ├── dateUtils.js              # Time formatting & day dividers
│           └── sound.js                  # Web Audio synthesized chimes
└── server/                    # Node.js + Express backend
    ├── server.js              # Express app & HTTP/Socket server init
    ├── package.json           # Server dependencies & scripts
    ├── testRunner.js          # Automated SRS test suite (13 test cases)
    ├── .env                   # Environment variables
    ├── config/
    │   └── db.js              # Smart MongoDB connect with auto-memory fallback
    ├── models/
    │   ├── User.js            # User schema, bcrypt pre-save, methods
    │   ├── Conversation.js    # Conversation schema & unread counts
    │   └── Message.js         # Message schema, status, reactions, indexes
    ├── middleware/
    │   ├── auth.js            # JWT protection middleware
    │   ├── error.js           # Central error & 404 handler
    │   └── upload.js          # Multer storage for media & avatars
    ├── routes/
    │   ├── auth.js            # /api/auth routes
    │   ├── users.js           # /api/users routes
    │   ├── conversations.js   # /api/conversations routes
    │   └── messages.js        # /api/messages routes
    ├── controllers/
    │   ├── authController.js
    │   ├── userController.js
    │   ├── conversationController.js
    │   └── messageController.js
    ├── socket/
    │   └── socketManager.js   # Socket.IO authenticated event orchestrator
    └── utils/
        ├── generateToken.js   # JWT signing utility
        └── seedData.js        # Demo accounts and sample conversations
```

---

## ⚡ Quick Start Guide

### 1. Requirements
- **Node.js** v18+ (tested on Node v20)
- **npm** v9+
- *(Optional)* Local MongoDB or MongoDB Atlas URI (If MongoDB is not running locally, ChatIO automatically spins up an in-memory MongoDB database so you can start developing immediately without manual setup!).

### 2. Installation
From the root directory:
```bash
# Install root dependencies
npm install

# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install

# Return to root
cd ..
```

### 3. Running the Application
From the root directory, simply run:
```bash
npm run dev
```
This runs both the backend server and frontend client concurrently:
- **Frontend App**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:5000](http://localhost:5000)
- **Socket.IO Endpoint**: `ws://localhost:5000`

---

## 👥 Pre-Seeded Demo Accounts

The application automatically seeds the following demo accounts on first start:

| Name | Email | Password | Role / Status |
| :--- | :--- | :--- | :--- |
| **Alice Johnson** | `alice@chatio.com` | `password123` | ✨ Designing delightful experiences |
| **Bob Smith** | `bob@chatio.com` | `password123` | 🚀 Full-stack dev building the future |
| **Charlie Davis** | `charlie@chatio.com` | `password123` | ☕ Powered by coffee and real-time sockets |
| **Diana Prince** | `diana@chatio.com` | `password123` | 📚 Reading documentation |

> **Pro Tip**: Open two browser windows (or an Incognito window), click the "Alice" pill in one and "Bob" in the other to see live bidirectional chat, typing indicators, read receipts, and presence updates side-by-side in real time!

---

## 🧪 Testing Requirements (SRS Section 13)

ChatIO includes an automated test runner that verifies all SRS functional and non-functional scenarios:

```bash
npm test
```

### Test Case Verification Matrix:
- **TC-01**: User registration with valid credentials (`201 Created`).
- **TC-02**: Duplicate email prevention (`400 Bad Request`).
- **TC-03**: User login with valid credentials (JWT token issuance).
- **TC-04**: User login with invalid password (`401 Unauthorized`).
- **TC-05**: Message sending & persistence in MongoDB.
- **TC-06**: User disconnection and presence status update to offline.
- **TC-07**: Typing indicator event broadcasting between participants.
- **TC-08**: Chronological chat history retrieval.
- **TC-09**: Access control: unauthorized user blocked from conversation (`403 Forbidden`).
- **TC-10**: Read receipts: status transitions from `sent` / `delivered` to `read`.
- **FR-04**: User search by name or email.
- **FR-11**: Profile update (name, avatar, bio).
- **Socket.IO**: Real-time multi-client communication verification.

---

## 📡 REST API Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new account (`{ name, email, password, profilePicture, status }`).
- `POST /api/auth/login` — Authenticate and receive JWT token (`{ email, password }`).
- `POST /api/auth/logout` — Invalidate session and update presence to offline.
- `GET /api/auth/me` — Retrieve the currently authenticated user.

### Users (`/api/users`)
- `GET /api/users` — List all registered users (excluding current user).
- `GET /api/users/search?q=:query` — Search users by name or email.
- `GET /api/users/:id` — Retrieve specific user details.
- `PUT /api/users/profile` — Update display name, status bio, or profile picture.
- `POST /api/users/avatar` — Upload custom avatar image (multipart form).

### Conversations (`/api/conversations`)
- `POST /api/conversations` — Create or retrieve existing 1-on-1 conversation (`{ recipientId }`).
- `GET /api/conversations` — Retrieve all conversations for the authenticated user, sorted by recency.
- `GET /api/conversations/:id` — Retrieve specific conversation details with participation check.

### Messages (`/api/messages`)
- `POST /api/messages` — Send and persist a message.
- `GET /api/messages/:conversationId?page=1&limit=50` — Retrieve paginated conversation history.
- `PUT /api/messages/:id/read` — Acknowledge specific message as read.
- `PUT /api/messages/conversation/:conversationId/read-all` — Mark all unread messages in conversation as read.
- `PUT /api/messages/:id/reaction` — Add or toggle emoji reaction.
- `DELETE /api/messages/:id?forEveryone=true` — Delete message for everyone or for self.
- `POST /api/messages/upload` — Upload media/image attachment for messages.

---

## ⚡ Socket.IO Event Reference

| Event Name | Direction | Payload | Description |
| :--- | :--- | :--- | :--- |
| `connection` | Client -> Server | `{ token }` | Authenticated handshake connection. |
| `initial_online_users` | Server -> Client | `[userId1, userId2]` | List of currently active user IDs upon connect. |
| `user_online` | Server -> Broadcast | `{ userId, name }` | Emitted when a user comes online. |
| `user_offline` | Server -> Broadcast | `{ userId, lastSeen }` | Emitted when all user connections close. |
| `join_conversation` | Client -> Server | `conversationId` | Validates membership and joins socket room. |
| `leave_conversation` | Client -> Server | `conversationId` | Leaves conversation socket room. |
| `send_message` | Client -> Server | `{ conversationId, receiverId, content, mediaUrl }` | Submits, validates, persists, and delivers message. |
| `receive_message` | Server -> Client | `MessageObject` | Delivers real-time message to receiver. |
| `message_delivered` | Server <-> Client | `{ messageId, conversationId }` | Confirms delivery to recipient device. |
| `message_read` | Client -> Server | `{ conversationId, senderId }` | Acknowledges that messages have been viewed. |
| `messages_read_receipt` | Server -> Client | `{ conversationId, readerId }` | Notifies sender that messages are now read. |
| `typing` | Client -> Server | `{ conversationId, receiverId }` | Notifies receiver of typing activity. |
| `stop_typing` | Client -> Server | `{ conversationId, receiverId }` | Clears active typing indicator. |
| `message_reaction` | Client -> Server | `{ messageId, conversationId, reactions }` | Broadcasts real-time emoji reactions. |
| `message_deleted` | Client -> Server | `{ messageId, conversationId }` | Broadcasts real-time message deletion. |

---

## 🌐 Vercel Deployment Guide

### 1. Security & Hidden API Keys (.gitignore)
All environment files (`.env`, `.env.*`, `server/.env`, `client/.env`) and credentials are automatically excluded by `.gitignore`. No private keys or MongoDB credentials will be exposed when pushing to GitHub.

### 2. Deploy Frontend to Vercel
1. Push your repository to GitHub.
2. In [Vercel Dashboard](https://vercel.com/new), import your GitHub repository.
3. Configure settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `./` (or `client`)
   - **Build Command**: `cd client && npm install && npm run build`
   - **Output Directory**: `client/dist`
4. In **Environment Variables**, add:
   - `VITE_API_URL`: Your deployed backend API URL (e.g., `https://your-backend.onrender.com/api`)
   - `VITE_SOCKET_URL`: Your deployed backend WebSocket URL (e.g., `https://your-backend.onrender.com`)
5. Click **Deploy**! SPA routing and redirects are automatically handled via `vercel.json`.

---

## 📄 License
MIT License. Built for full compliance with the Real-Time Chat Application Software Requirements Specification (SRS v1.0).

