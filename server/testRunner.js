const http = require('http');
const { io: Client } = require('socket.io-client');
const { app, server, startServer, PORT } = require('./server');

let TEST_PORT = PORT || 5000;
let clientSocket1 = null;
let clientSocket2 = null;

const runTests = async () => {
  console.log('====================================================');
  console.log(' CHATIO TEST SUITE: SRS REQUIREMENTS VERIFICATION');
  console.log('====================================================\n');

  // Start server and wait for DB (or attach if already running)
  try {
    const started = await startServer();
    TEST_PORT = started.port;
  } catch (err) {
    if (err.code === 'EADDRINUSE') {
      console.log(`[Test] Server is already running on port ${TEST_PORT}. Executing test suite against live instance...`);
    } else {
      throw err;
    }
  }

  let passed = 0;
  let failed = 0;

  const test = async (name, fn) => {
    try {
      await fn();
      console.log(` ✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(` ❌ FAIL: ${name} -> ${err.message}`);
      failed++;
    }
  };

  // Helper HTTP request
  const request = (path, method = 'GET', body = null, token = null) => {
    return new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : null;
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (payload) headers['Content-Length'] = Buffer.byteLength(payload);

      const req = http.request(
        {
          hostname: '127.0.0.1',
          port: TEST_PORT,
          path,
          method,
          headers,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            try {
              const parsed = JSON.parse(data);
              resolve({ status: res.statusCode, data: parsed });
            } catch {
              resolve({ status: res.statusCode, data });
            }
          });
        }
      );

      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
  };


  const testUser1 = {
    name: 'Test Testerson',
    email: `test_${Date.now()}@chatio.com`,
    password: 'password123',
  };

  let token1 = null;
  let user1Id = null;
  let token2 = null;
  let user2Id = null;
  let conversationId = null;
  let messageId = null;

  // TC-01: Register with valid details
  await test('TC-01: Register user with valid details', async () => {
    const res = await request('/api/auth/register', 'POST', testUser1);
    if (res.status !== 201 || !res.data.token) {
      throw new Error(`Expected 201 with token, got ${res.status}: ${JSON.stringify(res.data)}`);
    }
    token1 = res.data.token;
    user1Id = res.data.user._id;
  });

  // TC-02: Register with duplicate email
  await test('TC-02: Register with an existing email returns 400 validation error', async () => {
    const res = await request('/api/auth/register', 'POST', testUser1);
    if (res.status !== 400 || res.data.success !== false) {
      throw new Error(`Expected 400 error, got ${res.status}`);
    }
  });

  // TC-03: Log in with valid credentials
  await test('TC-03: Log in with valid credentials returns user & JWT token', async () => {
    const res = await request('/api/auth/login', 'POST', {
      email: testUser1.email,
      password: testUser1.password,
    });
    if (res.status !== 200 || !res.data.token) {
      throw new Error(`Expected 200 with token, got ${res.status}`);
    }
  });

  // TC-04: Log in with invalid password
  await test('TC-04: Log in with invalid password fails with 401', async () => {
    const res = await request('/api/auth/login', 'POST', {
      email: testUser1.email,
      password: 'wrong_password',
    });
    if (res.status !== 401 || res.data.success !== false) {
      throw new Error(`Expected 401 Unauthorized, got ${res.status}`);
    }
  });

  // Log in as pre-seeded demo user Alice
  await test('Auth: Log in as demo user Alice', async () => {
    const res = await request('/api/auth/login', 'POST', {
      email: 'alice@chatio.com',
      password: 'password123',
    });
    if (res.status !== 200) throw new Error('Could not log in as Alice');
    token2 = res.data.token;
    user2Id = res.data.user._id;
  });

  // User search
  await test('FR-04: Search users by name or email', async () => {
    const res = await request('/api/users/search?q=Alice', 'GET', null, token1);
    if (res.status !== 200 || !Array.isArray(res.data.users) || res.data.users.length === 0) {
      throw new Error(`Failed to find Alice in search: ${JSON.stringify(res.data)}`);
    }
  });

  // FR-11: Update profile
  await test('FR-11: Profile management - update name and status', async () => {
    const res = await request(
      '/api/users/profile',
      'PUT',
      { name: 'Test Testerson Updated', status: 'Working on real-time chat!' },
      token1
    );
    if (res.status !== 200 || res.data.user.name !== 'Test Testerson Updated') {
      throw new Error(`Profile update failed: ${JSON.stringify(res.data)}`);
    }
  });

  // FR-05: Create conversation
  await test('FR-05: Create or retrieve conversation between 2 users', async () => {
    const res = await request(
      '/api/conversations',
      'POST',
      { recipientId: user2Id },
      token1
    );
    if (res.status !== 200 || !res.data.conversation?._id) {
      throw new Error(`Failed to create conversation: ${JSON.stringify(res.data)}`);
    }
    conversationId = res.data.conversation._id;
  });

  // TC-09: Unauthorized user accesses conversation
  await test('TC-09: Unauthorized user accessing conversation is denied (403)', async () => {
    // Register third unrelated user
    const resThird = await request('/api/auth/register', 'POST', {
      name: 'Intruder',
      email: `intruder_${Date.now()}@chatio.com`,
      password: 'password123',
    });
    const intruderToken = resThird.data.token;

    const res = await request(`/api/conversations/${conversationId}`, 'GET', null, intruderToken);
    if (res.status !== 403) {
      throw new Error(`Expected 403 Forbidden, got ${res.status}`);
    }
  });

  // TC-05: Send chat message via REST API
  await test('TC-05: Send a chat message and persist in MongoDB', async () => {
    const res = await request(
      '/api/messages',
      'POST',
      {
        conversationId,
        receiverId: user2Id,
        content: 'Hello Alice, testing TC-05 real-time persistence!',
      },
      token1
    );
    if (res.status !== 201 || !res.data.message?._id) {
      throw new Error(`Failed to send message: ${JSON.stringify(res.data)}`);
    }
    messageId = res.data.message._id;
  });

  // TC-08: Open previous conversation & history
  await test('TC-08: Open conversation and retrieve chronological message history', async () => {
    const res = await request(`/api/messages/${conversationId}`, 'GET', null, token1);
    if (res.status !== 200 || res.data.messages.length === 0) {
      throw new Error(`Failed to retrieve message history: ${JSON.stringify(res.data)}`);
    }
  });

  // TC-10: Recipient reads message
  await test('TC-10: Recipient reads message and status updates to read', async () => {
    const res = await request(`/api/messages/${messageId}/read`, 'PUT', null, token2);
    if (res.status !== 200 || res.data.message.status !== 'read') {
      throw new Error(`Failed to update read status: ${JSON.stringify(res.data)}`);
    }
  });

  // Real-Time Socket Tests (FR-06, FR-07, FR-08)
  await test('Socket.IO: Connect 2 authenticated clients and test real-time events', async () => {
    const socketUrl = `http://127.0.0.1:${TEST_PORT}`;

    // Connect Client 1 (Testerson)
    clientSocket1 = Client(socketUrl, { auth: { token: token1 } });
    // Connect Client 2 (Alice)
    clientSocket2 = Client(socketUrl, { auth: { token: token2 } });

    await Promise.all([
      new Promise((res) => clientSocket1.on('connect', res)),
      new Promise((res) => clientSocket2.on('connect', res)),
    ]);

    // Join conversation room
    clientSocket1.emit('join_conversation', conversationId);
    clientSocket2.emit('join_conversation', conversationId);

    // Test Typing Indicator (TC-07)
    const typingPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Typing timeout')), 3000);
      clientSocket2.on('typing', (data) => {
        if (data.conversationId === conversationId) {
          clearTimeout(timeout);
          resolve();
        }
      });
    });

    clientSocket1.emit('typing', { conversationId, receiverId: user2Id });
    await typingPromise;

    // Test Real-Time Message Delivery (TC-05 / FR-06)
    const messageReceivePromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Message receive timeout')), 3000);
      clientSocket2.on('receive_message', (msg) => {
        if (msg.content === 'Real-time Socket.IO test payload!') {
          clearTimeout(timeout);
          resolve();
        }
      });
    });

    clientSocket1.emit('send_message', {
      conversationId,
      receiverId: user2Id,
      content: 'Real-time Socket.IO test payload!',
    });

    await messageReceivePromise;

    // Disconnect clients
    clientSocket1.disconnect();
    clientSocket2.disconnect();
  });

  // TC-14: Automatic 6-digit demo OTP flow + non-blocking signup
  await test('TC-14: Demo 6-digit OTP works and unverified OTP does not block signup', async () => {
    const phone = `9876${Math.floor(100000 + Math.random() * 900000)}`;

    // 1. Send OTP -> returns automatic 6-digit demoOtp
    const sendRes = await request('/api/auth/send-otp', 'POST', {
      identifier: phone,
    });
    if (sendRes.status !== 200 || !/^\d{6}$/.test(sendRes.data.demoOtp || '')) {
      throw new Error(`Expected 200 with 6-digit demoOtp, got: ${JSON.stringify(sendRes.data)}`);
    }

    // 2. Verify that requesting OTP alone did NOT create a stub user blocking signup
    const regRes = await request('/api/auth/register', 'POST', {
      name: 'ManiTeja',
      email: `maniteja_${Date.now()}@123gmail.com`,
      phoneNumber: phone,
      password: 'password123',
      gender: 'male',
    });
    if (regRes.status !== 201 || !regRes.data.token || regRes.data.user.phoneNumber !== phone) {
      throw new Error(`Signup after OTP request failed: ${JSON.stringify(regRes.data)}`);
    }

    // 3. Verify OTP on a fresh phone number logs user in with JWT
    const phone2 = `8347${Math.floor(100000 + Math.random() * 900000)}`;
    const sendRes2 = await request('/api/auth/send-otp', 'POST', { identifier: phone2 });
    const verifyRes = await request('/api/auth/verify-otp', 'POST', {
      identifier: phone2,
      otp: sendRes2.data.demoOtp,
    });
    if (verifyRes.status !== 200 || !verifyRes.data.token || verifyRes.data.user.phoneNumber !== phone2) {
      throw new Error(`OTP verification login failed: ${JSON.stringify(verifyRes.data)}`);
    }
  });

  // TC-15: Gender-accurate profile picture assignment
  await test('TC-15: Gender-accurate avatar assignment for female user', async () => {
    const res = await request('/api/auth/register', 'POST', {
      name: 'Emma Watson',
      email: `emma_${Date.now()}@chatio.com`,
      password: 'password123',
      gender: 'female',
    });
    if (res.status !== 201 || res.data.user.gender !== 'female' || !res.data.user.profilePicture.includes('girl')) {
      throw new Error(`Gender avatar verification failed: ${JSON.stringify(res.data)}`);
    }
  });

  console.log('\n====================================================');
  console.log(` SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  process.exit(failed > 0 ? 1 : 0);
};

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
