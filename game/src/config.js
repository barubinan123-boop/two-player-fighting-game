// EMBERFIST — config: fighters, moves, arenas, tuning.
// Every number here is a design choice, not a copy of any other game.

const GAME_W = 1280;
const GAME_H = 720;
const GROUND_Y = 612;
const ROUND_TIME = 60;
const ROUNDS_TO_WIN = 2;

const ARENAS = [
  {
    id: 'lantern-market',
    name: 'Lantern Market',
    sub: 'Old Town Square · dusk',
    sky: ['#2b1a4d', '#7a2e4d', '#e07b39'],
    ground: '#3a2a1e',
    groundTop: '#6b4a2f',
    accent: '#ffb347',
    lantern: '#ff9d2e',
  },
  {
    id: 'rooftop-rain',
    name: 'Rooftop Rain',
    sub: 'Harbour District · midnight storm',
    sky: ['#0d1b2e', '#1d3a5f', '#3d6b8e'],
    ground: '#232a33',
    groundTop: '#4a5a68',
    accent: '#7fd4ff',
    lantern: '#9fe8ff',
  },
  {
    id: 'old-forge',
    name: 'The Old Forge',
    sub: 'Ironworks Row · furnace glow',
    sky: ['#1c0f0a', '#4d1f0d', '#b34a12'],
    ground: '#2e1a12',
    groundTop: '#5a3220',
    accent: '#ff7a2e',
    lantern: '#ffc46b',
  },
];

// Move table. Each move: damage, range (px from fighter centre), startup,
// active and recovery frames (at 60 fps), meter gained, knockback.
const MOVE_DEFS = {
  jab:       { name: 'Jab',        dmg: 5,  range: 78,  startup: 4,  active: 3,  recover: 8,  meter: 6,  kb: 3 },
  kick:      { name: 'Round Kick', dmg: 9,  range: 108, startup: 8,  active: 4,  recover: 14, meter: 9,  kb: 7 },
  sweep:     { name: 'Low Sweep',  dmg: 7,  range: 96,  startup: 10, active: 4,  recover: 18, meter: 8,  kb: 5 },
  fireball:  { name: 'Fireball',   dmg: 8,  range: 999, startup: 14, active: 2,  recover: 22, meter: 4,  kb: 6, projectile: true },
  special:   { name: 'Super',      dmg: 22, range: 150, startup: 16, active: 6,  recover: 26, meter: 0, kb: 16, costsMeter: 100 },
};

const FIGHTERS = [
  {
    id: 'sari',
    name: 'Sari',
    title: 'the Lantern Dancer',
    color: '#ff5a3c',
    dark: '#c22e18',
    light: '#ffb347',
    speed: 4.6,
    jump: -15.5,
    hp: 100,
    desc: 'A fire-dancer from the night market. Fast feet, faster fans, and a temper like a struck match.',
    moves: ['jab', 'kick', 'sweep', 'fireball', 'special'],
    specialName: 'Lantern Storm',
    specialDesc: 'A spinning fan of 9 lantern flames that carries Sari 150 px forward.',
    projectileName: 'Ember Fan',
    projectileColor: '#ff8c2e',
  },
  {
    id: 'bram',
    name: 'Bram',
    title: 'the Iron Cleaver',
    color: '#3fa7ff',
    dark: '#1d5fa8',
    light: '#9fe8ff',
    speed: 3.4,
    jump: -13.5,
    hp: 115,
    desc: 'A retired butcher from Ironworks Row. Slow, heavy, and his cleaver has ended 47 arguments.',
    moves: ['jab', 'kick', 'sweep', 'fireball', 'special'],
    specialName: 'Cleaver Quake',
    specialDesc: 'A ground-slam that shakes the whole market and hits 150 px out.',
    projectileName: 'Cleaver Toss',
    projectileColor: '#cfe8ff',
  },
];

const LADDER = [
  { name: 'Rookie Bracket', fights: 3 },
  { name: 'Market Circuit', fights: 3 },
  { name: 'Grand Lantern Final', fights: 3 },
];
