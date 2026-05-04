class GameRoom {
  constructor(id, name, maxPlayers = 16) {
    this.id = id;
    this.name = name;
    this.maxPlayers = maxPlayers;
    this.players = new Map();
    this.status = 'waiting'; // waiting, in-progress, finished
    this.createdAt = Date.now();
    this.gameStartTime = null;
  }

  addPlayer(player) {
    if (this.players.size >= this.maxPlayers) return false;
    this.players.set(player.id, player);
    return true;
  }

  removePlayer(playerId) {
    return this.players.delete(playerId);
  }

  getPlayer(playerId) {
    return this.players.get(playerId);
  }

  startGame() {
    if (this.players.size < 2) return false;
    this.status = 'in-progress';
    this.gameStartTime = Date.now();
    return true;
  }

  endGame() {
    this.status = 'finished';
    return true;
  }

  update(deltaTime) {
    // Update game logic for the room
    // This is called at each tick
  }

  getLeaderboard() {
    return Array.from(this.players.values())
      .sort((a, b) => b.kills - a.kills)
      .map((player) => ({
        id: player.id,
        username: player.username,
        kills: player.kills,
        deaths: player.deaths,
        score: player.score,
        kd: player.deaths > 0 ? (player.kills / player.deaths).toFixed(2) : player.kills
      }));
  }

  getState() {
    return {
      id: this.id,
      name: this.name,
      playersCount: this.players.size,
      maxPlayers: this.maxPlayers,
      status: this.status,
      createdAt: this.createdAt,
      gameStartTime: this.gameStartTime,
      players: Array.from(this.players.values()).map((p) => ({
        id: p.id,
        username: p.username,
        health: p.health,
        kills: p.kills,
        deaths: p.deaths,
        position: p.position
      }))
    };
  }
}

export default GameRoom;
