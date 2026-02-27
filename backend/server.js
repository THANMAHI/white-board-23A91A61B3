const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const session = require('express-session');
const cors = require('cors');
const { Pool } = require('pg');
const passport = require('passport');
const GitHubStrategy = require('passport-github2').Strategy;
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// 1. Passport Setup
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

passport.use(new GitHubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID || process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "http://localhost:3001/api/auth/github/callback"
  },
  async (accessToken, refreshToken, profile, done) => {
    const user = {
      id: profile.id,
      name: profile.displayName || profile.username,
      email: profile.emails?.[0]?.value || 'testuser@example.com',
      image: profile.photos?.[0]?.value || ''
    };
    return done(null, user);
  }
));

// 2. Middleware
app.use(express.json());
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(session({
  secret: process.env.JWT_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // Must be false for localhost (HTTP)
    httpOnly: true, 
    sameSite: 'lax' 
  }
}));
app.use(passport.initialize());
app.use(passport.session());

// 3. Auth Endpoints
app.get('/api/auth/github', passport.authenticate('github', { scope: ['user:email'] }));

app.get('/api/auth/github/callback', 
  passport.authenticate('github', { failureRedirect: 'http://localhost:3000' }),
  (req, res) => res.redirect('http://localhost:3000')
);

app.get('/api/auth/session', (req, res) => {
  if (req.isAuthenticated()) {
    res.status(200).json({ user: req.user });
  } else {
    res.status(401).json({ message: "Unauthorized" });
  }
});

app.get('/api/auth/logout', (req, res) => {
  req.logout(() => res.redirect('http://localhost:3000'));
});

// 4. Board Endpoints
app.get('/health', (req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

app.post('/api/boards', async (req, res) => {
  const boardId = Math.random().toString(36).substring(7);
  try {
    await pool.query('INSERT INTO boards (id, objects) VALUES ($1, $2)', [boardId, '[]']);
    res.status(201).json({ boardId });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/boards/:boardId', async (req, res) => {
  const { boardId } = req.params;
  const { objects } = req.body;
  try {
    await pool.query(
      `INSERT INTO boards (id, objects, updated_at) VALUES ($1, $2, NOW()) 
       ON CONFLICT (id) DO UPDATE SET objects = $2, updated_at = NOW()`,
      [boardId, JSON.stringify(objects)]
    );
    res.status(200).json({ success: true, boardId });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/boards/:boardId', async (req, res) => {
  const { boardId } = req.params;
  try {
    const result = await pool.query('SELECT * FROM boards WHERE id = $1', [boardId]);
    if (result.rows.length > 0) {
      res.status(200).json({ boardId: result.rows[0].id, objects: result.rows[0].objects });
    } else { res.status(404).json({ message: "Not found" }); }
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 5. Socket.io
const io = new Server(server, { cors: { origin: "http://localhost:3000" } });
const rooms = {};

io.on('connection', (socket) => {
  socket.on('joinRoom', ({ boardId, user }) => {
    socket.join(boardId);
    if (!rooms[boardId]) rooms[boardId] = [];
    rooms[boardId].push({ id: socket.id, name: user?.name || 'Anonymous' });
    io.to(boardId).emit('roomUsers', { users: rooms[boardId] });
  });

  socket.on('cursorMove', ({ boardId, x, y }) => {
    socket.to(boardId).emit('cursorUpdate', { userId: socket.id, x, y });
  });

  socket.on('draw', ({ boardId, data }) => socket.to(boardId).emit('drawUpdate', data));
  socket.on('addObject', ({ boardId, data }) => socket.to(boardId).emit('objectAdded', data));
  socket.on('syncState', ({ boardId, objects }) => socket.to(boardId).emit('updateAllObjects', objects));

  socket.on('disconnecting', () => {
    socket.rooms.forEach(id => {
      if (rooms[id]) {
        rooms[id] = rooms[id].filter(u => u.id !== socket.id);
        io.to(id).emit('roomUsers', { users: rooms[id] });
      }
    });
  });
});

server.listen(3001, () => console.log(`Server running on port 3001`));