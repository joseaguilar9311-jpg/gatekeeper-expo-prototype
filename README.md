# Gatekeeper FPS Backend

🎮 A real-time multiplayer FPS game server built with **Node.js**, **Express**, and **Socket.IO**.

## Features

✅ **Real-time Multiplayer** - WebSocket-based player synchronization  
✅ **Game Rooms** - Create, join, and manage game sessions  
✅ **Player Movement** - Real-time position and rotation sync  
✅ **Combat System** - Shooting, damage, and kill tracking  
✅ **Weapon System** - Multiple weapons (Rifle, Pistol, Shotgun)  
✅ **Authentication** - JWT-based user registration and login  
✅ **Statistics** - Track kills, deaths, scores, and leaderboards  
✅ **Game Loop** - 60 Hz tick rate for smooth gameplay  

## Quick Start

### Prerequisites

- Node.js 16+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/joseaguilar9311-jpg/gatekeeper-expo-prototype.git
cd gatekeeper-expo-prototype

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Start development server
npm run dev
```

Server runs on `http://localhost:5000`

## API Endpoints

### Authentication

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "player1",
  "password": "password123",
  "email": "player1@example.com"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "player1",
  "password": "password123"
}
```

#### Get Profile
```http
GET /api/auth/profile
Authorization: Bearer <token>
```

#### Get Stats
```http
GET /api/auth/stats/:username
```

#### Global Leaderboard
```http
GET /api/auth/leaderboard
```

## WebSocket Events

### Client → Server

#### Join Game
```javascript
socket.emit('player:join', {
  username: 'Player1',
  token: 'jwt_token_here'
});
```

#### Send Movement
```javascript
socket.emit('player:move', {
  position: { x: 0, y: 1, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  velocity: { x: 1, y: 0, z: 0 }
});
```

#### Shoot
```javascript
socket.emit('player:shoot', {
  direction: { x: 0, y: 0, z: 1 },
  targetId: 'target_socket_id'
});
```

#### Reload
```javascript
socket.emit('player:reload', {});
```

#### Switch Weapon
```javascript
socket.emit('player:switch-weapon', {
  weaponType: 'shotgun' // rifle, pistol, shotgun
});
```

#### List Rooms
```javascript
socket.emit('room:list', (rooms) => {
  console.log(rooms);
});
```

#### Create Room
```javascript
socket.emit('room:create', {
  roomName: 'Epic Battle'
}, (response) => {
  console.log(response);
});
```

#### Join Room
```javascript
socket.emit('room:join', {
  roomId: 'room_id_here'
}, (response) => {
  console.log(response);
});
```

#### Leave Room
```javascript
socket.emit('room:leave', {});
```

#### Get Leaderboard
```javascript
socket.emit('leaderboard:get', (leaderboard) => {
  console.log(leaderboard);
});
```

### Server → Client

#### Game State Update (60Hz)
```javascript
socket.on('game:state-update', (state) => {
  // state contains all players' positions, rotations, health, etc.
  console.log(state.players);
});
```

#### Player Joined
```javascript
socket.on('player:joined-room', (data) => {
  console.log(`${data.username} joined the room`);
});
```

#### Player Shot
```javascript
socket.on('player:shot', (data) => {
  console.log(`${data.shooterId} fired ${data.weaponType}`);
});
```

#### Player Hit
```javascript
socket.on('player:hit', (data) => {
  console.log(`Player ${data.playerId} health: ${data.health}`);
});
```

#### Player Killed
```javascript
socket.on('player:killed', (data) => {
  console.log(`${data.killer} killed ${data.killed} with ${data.weapon}`);
});
```

#### Room State
```javascript
socket.on('room:state', (state) => {
  console.log('Current players in room:', state.players);
});
```

## Weapons

| Weapon | Damage | Fire Rate | Ammo | Reload Time |
|--------|--------|-----------|------|-------------|
| Rifle  | 25     | 0.1s      | 120  | 2s          |
| Pistol | 15     | 0.15s     | 60   | 1.5s        |
| Shotgun| 60     | 0.8s      | 30   | 3s          |

## Project Structure

```
.
├── server.js                 # Main server entry point
├── package.json             # Dependencies
├── .env.example             # Environment variables template
├── .gitignore              # Git ignore rules
├── README.md               # This file
└── src/
    ├── gameServer.js       # Game logic and room management
    ├── models/
    │   ├── Player.js       # Player class with weapons and stats
    │   └── GameRoom.js     # Game room class
    └── routes/
        └── auth.js         # Authentication and stats endpoints
```

## Environment Variables

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your_super_secret_jwt_key
CORS_ORIGIN=*
GAME_TICK_RATE=60
MAX_PLAYERS_PER_ROOM=16
ROOM_INACTIVITY_TIMEOUT=300000
```

## Development

### Start Dev Server
```bash
npm run dev
```

The server will auto-reload on file changes (using nodemon).

## Scripts

```bash
npm start          # Start production server
npm run dev        # Start development server with nodemon
npm test           # Run tests (not yet implemented)
```

## Architecture

### Game Loop
- **60 Hz tick rate** - Server updates at 60 frames per second
- **Delta time** - Smooth physics and animation calculations
- **Broadcast** - State updates sent to all players in room each tick

### Player System
- **Health tracking** - 100 HP with damage calculation
- **Weapons** - Switchable weapons with ammo management
- **Statistics** - Kills, deaths, scores tracked in real-time
- **Respawning** - Full health reset on random spawn points

### Room System
- **Max 16 players** per room (configurable)
- **Room states** - waiting, in-progress, finished
- **Auto cleanup** - Empty rooms deleted automatically

## Performance Considerations

- **60 Hz broadcast** ensures smooth real-time gameplay
- **Efficient update system** only sends changed data
- **Scalable room architecture** for multiple concurrent games
- **JWT tokens** for secure authentication

## Future Enhancements

- [ ] Database integration (MongoDB/PostgreSQL)
- [ ] Advanced matchmaking
- [ ] Map rotation system
- [ ] Power-ups and health packs
- [ ] Player abilities/perks
- [ ] Team-based gameplay
- [ ] Voice chat integration
- [ ] Anti-cheat system
- [ ] Replay system

## Contributing

Feel free to submit issues and enhancement requests!

## License

MIT

## Support

For issues and questions, please open a GitHub issue.
