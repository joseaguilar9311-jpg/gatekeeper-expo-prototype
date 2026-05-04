class Player {
  constructor(id, username, token) {
    this.id = id;
    this.username = username;
    this.token = token;
    this.roomId = null;

    // Position and rotation
    this.position = { x: 0, y: 0, z: 0 };
    this.rotation = { x: 0, y: 0, z: 0 };
    this.velocity = { x: 0, y: 0, z: 0 };

    // Health and stats
    this.health = 100;
    this.maxHealth = 100;
    this.kills = 0;
    this.deaths = 0;
    this.score = 0;

    // Weapons
    this.currentWeapon = 'rifle';
    this.weapons = {
      rifle: {
        name: 'Rifle',
        damage: 25,
        fireRate: 0.1,
        ammoPerShot: 1,
        maxAmmo: 120,
        reloadTime: 2
      },
      pistol: {
        name: 'Pistol',
        damage: 15,
        fireRate: 0.15,
        ammoPerShot: 1,
        maxAmmo: 60,
        reloadTime: 1.5
      },
      shotgun: {
        name: 'Shotgun',
        damage: 60,
        fireRate: 0.8,
        ammoPerShot: 2,
        maxAmmo: 30,
        reloadTime: 3
      }
    };
    this.ammunition = {
      rifle: 120,
      pistol: 60,
      shotgun: 30
    };

    // Weapon state
    this.lastShotTime = 0;
    this.isReloading = false;
    this.reloadStartTime = 0;
  }

  canShoot() {
    const weapon = this.weapons[this.currentWeapon];
    const timeSinceLastShot = Date.now() - this.lastShotTime;
    const hasAmmo = this.ammunition[this.currentWeapon] >= weapon.ammoPerShot;
    return timeSinceLastShot >= weapon.fireRate * 1000 && hasAmmo && !this.isReloading;
  }

  shoot() {
    if (!this.canShoot()) return false;

    const weapon = this.weapons[this.currentWeapon];
    this.ammunition[this.currentWeapon] -= weapon.ammoPerShot;
    this.lastShotTime = Date.now();
    this.score += 1;

    return true;
  }

  reload() {
    if (this.isReloading) return false;

    const weapon = this.weapons[this.currentWeapon];
    this.isReloading = true;
    this.reloadStartTime = Date.now();

    setTimeout(() => {
      this.ammunition[this.currentWeapon] = weapon.maxAmmo;
      this.isReloading = false;
    }, weapon.reloadTime * 1000);

    return true;
  }

  switchWeapon(weaponType) {
    if (!this.weapons[weaponType]) return false;
    if (this.isReloading) return false;

    this.currentWeapon = weaponType;
    this.lastShotTime = 0;
    return true;
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  addKill() {
    this.kills += 1;
    this.score += 100;
  }

  addDeath() {
    this.deaths += 1;
  }

  getWeaponDamage() {
    return this.weapons[this.currentWeapon].damage;
  }

  getStats() {
    return {
      id: this.id,
      username: this.username,
      kills: this.kills,
      deaths: this.deaths,
      score: this.score,
      kd: this.deaths > 0 ? (this.kills / this.deaths).toFixed(2) : this.kills,
      health: this.health
    };
  }
}

export default Player;
