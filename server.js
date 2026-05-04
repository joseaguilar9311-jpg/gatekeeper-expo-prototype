import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

import GameServer from './src/gameServer.js';
import authRoutes from './src/routes/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Gatekeeper FPS Backend',
    version: '1.0.0',
    status: 'running'
  });
});

// Initialize Game Server
const gameServer = new GameServer(io);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`[Connection] Client connected: ${socket.id}`);

  gameServer.handlePlayerJoin(socket);

  socket.on('player:move', (data) => gameServer.handlePlayerMove(socket, data));
  socket.on('player:shoot', (data) => gameServer.handlePlayerShoot(socket, data));
  socket.on('player:reload', (data) => gameServer.handlePlayerReload(socket, data));
  socket.on('player:switch-weapon', (data) => gameServer.handleSwitchWeapon(socket, data));
  socket.on('room:list', (callback) => gameServer.handleRoomList(socket, callback));
  socket.on('room:create', (data, callback) => gameServer.handleCreateRoom(socket, data, callback));
  socket.on('room:join', (data, callback) => gameServer.handleJoinRoom(socket, data, callback));
  socket.on('room:leave', () => gameServer.handleLeaveRoom(socket));
  socket.on('leaderboard:get', (callback) => gameServer.handleGetLeaderboard(socket, callback));

  socket.on('disconnect', () => {
    console.log(`[Disconnect] Client disconnected: ${socket.id}`);
    gameServer.handlePlayerDisconnect(socket);
  });
});

// Start server
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`\n🎮 Gatekeeper FPS Backend Server`);
  console.log(`📡 Server running on http://localhost:${PORT}`);
  console.log(`🔌 WebSocket ready for connections`);
  console.log(`Environment: ${process.env.NODE_ENV}\n`);
});

export default app;
