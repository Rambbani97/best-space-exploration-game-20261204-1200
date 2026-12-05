// Nusantara Drift — configuration: every tunable number and the map of
// the Sabuk Pelangi lives here, so balancing never touches game logic.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const WORLD_WIDTH = 6000;
export const WORLD_HEIGHT = 6000;
export const STAR = { x: 3000, y: 3000, radius: 230, gravity: 52000 };

export const SHIP = {
  radius: 14,
  drawScale: 1.5, // the hull is drawn bigger than its collision circle so
  // the ship reads as a silhouette at a glance; physics unchanged
  trailMax: 16, // fading wake points kept behind the ship
  thrustAccel: 170,
  turnSpeed: 3.4,
  brakeDamping: 1.6,
  maxSpeed: 420,
  fuelStart: 100,
  hullStart: 100,
  thrustFuelPerSecond: 1.7,
  scanFuelPerSecond: 2.2,
  scanRange: 150,
  scanSeconds: 3.0,
  harvestSeconds: 2.0,
  harvestRange: 110,
};

export const REFUEL = {
  range: 190,
  dataCost: 25,
  fuelGain: 40,
};

export const STORM = {
  firstAfterSeconds: 42,
  everySeconds: 55,
  radius: 300,
  hullDamagePerSecond: 2.6,
  warnSeconds: 6,
};

export const ASTEROID = {
  beltInner: 1450,
  beltOuter: 1850,
  count: 90,
  minRadius: 9,
  maxRadius: 30,
  hitHullDamage: 9,
};

// The seven beacon worlds of the Sabuk Pelangi. orbitRadius and orbitAngle
// place each world on its ring around the star; orbitSpeed is radians/sec.
export const BEACON_WORLDS = [
  {
    id: 'nusa-beku', name: 'Nusa Beku', kind: 'ice',
    orbitRadius: 560, orbitAngle: 0.6, orbitSpeed: 0.011, radius: 58,
    color: '#bfe8ff', dark: '#5d94b8',
    blurb: 'Dunia es yang memantulkan cahaya bintang seperti cermin retak.',
    dataReward: 30, creditReward: 20,
  },
  {
    id: 'gurun-kala', name: 'Gurun Kala', kind: 'desert',
    orbitRadius: 860, orbitAngle: 2.4, orbitSpeed: 0.008, radius: 72,
    color: '#f2c879', dark: '#a67c3a',
    blurb: 'Bukit pasir merah membentang tanpa ujung di bawah dua matahari kecil.',
    dataReward: 35, creditReward: 25,
  },
  {
    id: 'bulan-mega', name: 'Bulan Mega', kind: 'cloud',
    orbitRadius: 1120, orbitAngle: 4.4, orbitSpeed: 0.006, radius: 42,
    color: '#e8e4f2', dark: '#8d86a8',
    blurb: 'Bulan berawan yang hujannya turun ke atas, bukan ke bawah.',
    dataReward: 25, creditReward: 30,
  },
  {
    id: 'stasiun-karam', name: 'Stasiun Karam', kind: 'derelict',
    orbitRadius: 1560, orbitAngle: 1.3, orbitSpeed: 0.0045, radius: 50,
    color: '#9fb4c0', dark: '#4c5e68',
    blurb: 'Stasiun tua yang lampunya masih berkedip, menanti kru yang tak kembali.',
    dataReward: 45, creditReward: 35,
  },
  {
    id: 'anomali-puspa', name: 'Anomali Puspa', kind: 'anomaly',
    orbitRadius: 1980, orbitAngle: 5.5, orbitSpeed: 0.0038, radius: 38,
    color: '#e08cff', dark: '#7a3fa0',
    blurb: 'Bunga cahaya yang mekar di ruang hampa dan berdenyut seperti jantung.',
    dataReward: 60, creditReward: 40,
  },
  {
    id: 'rimba-biru', name: 'Rimba Biru', kind: 'jungle',
    orbitRadius: 2350, orbitAngle: 3.1, orbitSpeed: 0.003, radius: 78,
    color: '#7fd08a', dark: '#2e6b3e',
    blurb: 'Hutan raksasa menutupi seluruh permukaan; kanopinya terlihat dari orbit.',
    dataReward: 40, creditReward: 30,
  },
  {
    id: 'kawah-rindu', name: 'Kawah Rindu', kind: 'volcanic',
    orbitRadius: 2680, orbitAngle: 0.15, orbitSpeed: 0.0024, radius: 62,
    color: '#ff9a5c', dark: '#8a3a1a',
    blurb: 'Sungai lava mengalir pelan seperti ingatan yang belum padam.',
    dataReward: 50, creditReward: 45,
  },
];

// The Ancient Lighthouse only answers once every beacon world is mapped.
export const LIGHTHOUSE = {
  name: 'Mercusuar Purba', x: 5450, y: 620, radius: 26,
  dataReward: 80, creditReward: 120,
};

export const MINING_NODE_COUNT = 5;

export const WIN_FUEL_BONUS_PER_DATA = 0;
