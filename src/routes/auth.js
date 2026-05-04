import express from 'express';
import jwt from 'jwt-simple';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Mock user database (replace with real database)
const users = new Map();
const playerStats = new Map();

// Middleware to verify JWT
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.decode(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Register a new user
router.post('/register', (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password || !email) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (users.has(username)) {
    return res.status(400).json({ error: 'Username already exists' });
  }

  // Store user (in production, hash the password!)
  users.set(username, {
    username,
    password, // NEVER do this in production
    email,
    createdAt: new Date()
  });

  // Initialize stats
  playerStats.set(username, {
    kills: 0,
    deaths: 0,
    score: 0,
    gamesPlayed: 0,
    level: 1
  });

  res.status(201).json({
    message: 'User registered successfully',
    username
  });
});

// Login
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Missing username or password' });
  }

  const user = users.get(username);
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.encode(
    {
      username,
      email: user.email,
      createdAt: Date.now()
    },
    JWT_SECRET
  );

  res.json({
    message: 'Login successful',
    token,
    username
  });
});

// Get user profile
router.get('/profile', verifyToken, (req, res) => {
  const user = users.get(req.user.username);
  const stats = playerStats.get(req.user.username);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({
    user: {
      username: user.username,
      email: user.email,
      createdAt: user.createdAt
    },
    stats
  });
});

// Get player statistics
router.get('/stats/:username', (req, res) => {
  const stats = playerStats.get(req.params.username);

  if (!stats) {
    return res.status(404).json({ error: 'Player not found' });
  }

  res.json({
    username: req.params.username,
    stats
  });
});

// Update player statistics
router.post('/stats/update', verifyToken, (req, res) => {
  const { kills, deaths, score, gamesPlayed } = req.body;
  const username = req.user.username;

  const stats = playerStats.get(username) || {
    kills: 0,
    deaths: 0,
    score: 0,
    gamesPlayed: 0,
    level: 1
  };

  if (kills !== undefined) stats.kills += kills;
  if (deaths !== undefined) stats.deaths += deaths;
  if (score !== undefined) stats.score += score;
  if (gamesPlayed !== undefined) stats.gamesPlayed += gamesPlayed;

  // Simple level calculation
  stats.level = Math.floor(stats.score / 1000) + 1;

  playerStats.set(username, stats);

  res.json({
    message: 'Stats updated',
    stats
  });
});

// Get global leaderboard
router.get('/leaderboard', (req, res) => {
  const leaderboard = Array.from(playerStats.entries())
    .map(([username, stats]) => ({
      username,
      ...stats,
      kd: stats.deaths > 0 ? (stats.kills / stats.deaths).toFixed(2) : stats.kills
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 100);

  res.json({ leaderboard });
});

export default router;
