import GameRoom from './models/GameRoom.js';
import Player from './models/Player.js';
import { v4 as uuidv4 } from 'uuid';

class GameServer {
  constructor(io) {
    this.io = io;
    this.rooms = new Map();
    this.players = new Map();
    this.tickRate = process.env.GAME_TICK_RATE || 60;
    this.tickInterval = 1000 / this.tickRate;
    this.lastTickTime = Date.now();

    this.startGameLoop();
  }

  startGameLoop() {
    setInterval(() => {
      const now = Date.now();
      const deltaTime = (now - this.lastTickTime) / 1000;
      this.lastTickTime = now;

      // Update all rooms
      this.rooms.forEach((room) => {
        room.update(deltaTime);
        this.broadcastRoomState(room);
      });
    }, this.tickInterval);
  }

  handlePlayerJoin(socket) {
    socket.on('player:join', ({ username, token }) => {
      const player = new Player(socket.id, username, token);
      this.players.set(socket.id, player);
      console.log(`[Player Join] ${username} (${socket.id})`);

      socket.emit('player:joined', {
        playerId: socket.id,
        username: username
      });
    });
  }

  handlePlayerMove(socket, data) {
    const player = this.players.get(socket.id);
    if (!player) return;

    const room = this.rooms.get(player.roomId);
    if (!room) return;

    player.position = data.position;
    player.rotation = data.rotation;
    player.velocity = data.velocity || player.velocity;
  }

  handlePlayerShoot(socket, data) {
    const player = this.players.get(socket.id);
    if (!player || !player.canShoot()) return;

    const room = this.rooms.get(player.roomId);
    if (!room) return;

    player.shoot();

    // Broadcast shot to all players in room
    const roomSocket = this.io.to(player.roomId);
    roomSocket.emit('player:shot', {
      shooterId: socket.id,
      position: player.position,
      direction: data.direction,
      weaponType: player.currentWeapon
    });

    // Handle hit detection
    if (data.targetId) {
      const targetPlayer = this.players.get(data.targetId);
      if (targetPlayer && targetPlayer.roomId === player.roomId) {
        const damage = player.getWeaponDamage();
        targetPlayer.takeDamage(damage);

        if (targetPlayer.health <= 0) {
          player.addKill();
          targetPlayer.addDeath();
          roomSocket.emit('player:killed', {
            killed: data.targetId,
            killer: socket.id,
            weapon: player.currentWeapon
          });
          this.respawnPlayer(targetPlayer);
        } else {
          roomSocket.emit('player:hit', {
            playerId: data.targetId,
            health: targetPlayer.health
          });
        }
      }
    }
  }

  handlePlayerReload(socket, data) {
    const player = this.players.get(socket.id);
    if (!player) return;

    player.reload();

    const room = this.rooms.get(player.roomId);
    if (room) {
      this.io.to(player.roomId).emit('player:reloading', {
        playerId: socket.id,
        weapon: player.currentWeapon
      });
    }
  }

  handleSwitchWeapon(socket, data) {
    const player = this.players.get(socket.id);
    if (!player) return;

    player.switchWeapon(data.weaponType);

    const room = this.rooms.get(player.roomId);
    if (room) {
      this.io.to(player.roomId).emit('player:weapon-switched', {
        playerId: socket.id,
        weapon: player.currentWeapon
      });
    }
  }

  handleRoomList(socket, callback) {
    const roomList = Array.from(this.rooms.values()).map((room) => ({
      id: room.id,
      name: room.name,
      playersCount: room.players.size,
      maxPlayers: room.maxPlayers,
      status: room.status
    }));

    if (callback) callback(roomList);
  }

  handleCreateRoom(socket, data, callback) {
    const roomId = uuidv4();
    const room = new GameRoom(roomId, data.roomName || `Room ${roomId.slice(0, 8)}`);
    this.rooms.set(roomId, room);

    console.log(`[Room Created] ${room.name} (${roomId})`);

    if (callback) callback({ roomId, success: true });
  }

  handleJoinRoom(socket, data, callback) {
    const player = this.players.get(socket.id);
    if (!player) return;

    const room = this.rooms.get(data.roomId);
    if (!room || room.players.size >= room.maxPlayers) {
      if (callback) callback({ success: false, error: 'Room full or not found' });
      return;
    }

    player.roomId = data.roomId;
    room.addPlayer(player);
    socket.join(data.roomId);

    console.log(`[Room Join] ${player.username} joined ${room.name}`);

    // Notify all players in room
    this.io.to(data.roomId).emit('player:joined-room', {
      playerId: socket.id,
      username: player.username,
      playersCount: room.players.size
    });

    // Send current room state to new player
    socket.emit('room:state', {
      roomId: data.roomId,
      players: Array.from(room.players.values()).map((p) => ({
        id: p.id,
        username: p.username,
        position: p.position,
        health: p.health,
        kills: p.kills,
        deaths: p.deaths
      }))
    });

    if (callback) callback({ success: true, roomId: data.roomId });
  }

  handleLeaveRoom(socket) {
    const player = this.players.get(socket.id);
    if (!player) return;

    const room = this.rooms.get(player.roomId);
    if (room) {
      room.removePlayer(player.id);
      socket.leave(player.roomId);

      this.io.to(player.roomId).emit('player:left-room', {
        playerId: socket.id,
        playersCount: room.players.size
      });

      if (room.players.size === 0) {
        this.rooms.delete(player.roomId);
        console.log(`[Room Deleted] ${room.name} (empty)`);
      }
    }
  }

  handleGetLeaderboard(socket, callback) {
    const player = this.players.get(socket.id);
    if (!player) return;

    const room = this.rooms.get(player.roomId);
    if (!room) return;

    const leaderboard = Array.from(room.players.values())
      .sort((a, b) => b.kills - a.kills)
      .map((p) => ({
        id: p.id,
        username: p.username,
        kills: p.kills,
        deaths: p.deaths,
        kd: p.deaths > 0 ? (p.kills / p.deaths).toFixed(2) : p.kills
      }));

    if (callback) callback(leaderboard);
  }

  handlePlayerDisconnect(socket) {
    const player = this.players.get(socket.id);
    if (!player) return;

    const room = this.rooms.get(player.roomId);
    if (room) {
      room.removePlayer(player.id);
      this.io.to(player.roomId).emit('player:left-room', {
        playerId: socket.id,
        playersCount: room.players.size
      });

      if (room.players.size === 0) {
        this.rooms.delete(player.roomId);
      }
    }

    this.players.delete(socket.id);
    console.log(`[Player Disconnect] ${player.username} (${socket.id})`);
  }

  respawnPlayer(player) {
    player.health = 100;
    player.position = this.getRandomSpawnPoint();
    player.ammunition = { rifle: 120, pistol: 60, shotgun: 30 };
  }

  broadcastRoomState(room) {
    const state = {
      players: Array.from(room.players.values()).map((p) => ({
        id: p.id,
        username: p.username,
        position: p.position,
        rotation: p.rotation,
        health: p.health,
        currentWeapon: p.currentWeapon,
        ammunition: p.ammunition,
        isReloading: p.isReloading
      }))
    };

    this.io.to(room.id).emit('game:state-update', state);
  }

  getRandomSpawnPoint() {
    return {
      x: Math.random() * 100 - 50,
      y: 0,
      z: Math.random() * 100 - 50
    };
  }
}

export default GameServer;
