// Deterministic screenshot mode for Nusantara Drift. A `shot` query
// parameter freezes the game at a fixed seed and a fixed mission moment,
// so the same URL renders the same pixels every time it is captured.
//   ?shot=title      the title screen
//   ?shot=play       mid-survey: ship, worlds, resources and the log
//   ?shot=discovery  a scan landing on the Anomali Puspa
//   ?shot=win        the completed survey
import { LIGHTHOUSE } from './config.js';
import { planetPositionAt } from './world.js';

export const SHOT_SEED = 20261204;
export const SHOT_NAMES = ['title', 'play', 'discovery', 'win'];

export function shotFromUrl(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  return SHOT_NAMES.includes(shot) ? shot : null;
}

function placeShipNear(state, planetId, offsetX, offsetY) {
  const planet = state.world.planets.find((p) => p.id === planetId);
  const pos = planetPositionAt(planet, state.time);
  state.ship.x = pos.x + offsetX;
  state.ship.y = pos.y + offsetY;
  state.ship.vx = 42;
  state.ship.vy = -18;
  state.ship.angle = Math.atan2(-18, 42);
}

function seedLogEntry(state, seconds, text) {
  state.log.push({ time: seconds, text });
}

function seedTrail(state) {
  const { ship } = state;
  const speed = Math.hypot(ship.vx, ship.vy) || 1;
  const dx = ship.vx / speed;
  const dy = ship.vy / speed;
  // Oldest first (farthest behind), so the wake brightens toward the ship.
  ship.trail = [];
  for (let k = 16; k >= 1; k--) {
    ship.trail.push({ x: ship.x - dx * k * 14, y: ship.y - dy * k * 14 });
  }
}

export function applyShotMode(state, shot) {
  state.frozen = true;
  state.shot = shot;
  const { ship, world } = state;

  if (shot === 'title') {
    state.screen = 'title';
    state.time = 0;
    // Parked where the frame holds the star, Nusa Beku and the nebulae:
    // the title reads as the game world, not a black wall.
    ship.x = 3350;
    ship.y = 2980;
    ship.angle = Math.atan2(20, -350);
    return;
  }

  if (shot === 'play') {
    state.screen = 'play';
    state.time = 754; // T+12:34
    ship.fuel = 62;
    ship.hull = 88;
    ship.data = 140;
    ship.credits = 320;
    // Map three worlds so the log and the map read as a survey in progress.
    for (const id of ['nusa-beku', 'gurun-kala', 'bulan-mega']) {
      world.planets.find((p) => p.id === id).mapped = true;
    }
    seedLogEntry(state, 96, 'Memetakan Nusa Beku — Dunia es yang memantulkan cahaya bintang seperti cermin retak. (+30 Data, +20 Kr)');
    seedLogEntry(state, 312, 'Memetakan Gurun Kala — Bukit pasir merah membentang tanpa ujung di bawah dua matahari kecil. (+35 Data, +25 Kr)');
    seedLogEntry(state, 540, 'Menambang bijih di dekat Bulan Mega (+40 Kr, +10 Data)');
    seedLogEntry(state, 701, 'Memetakan Bulan Mega — Bulan berawan yang hujannya turun ke atas, bukan ke bawah. (+25 Data, +30 Kr)');
    // Park the ship between Gurun Kala and Bulan Mega so several worlds
    // share the frame with the ship.
    const gurun = planetPositionAt(world.planets.find((p) => p.id === 'gurun-kala'), state.time);
    const bulan = planetPositionAt(world.planets.find((p) => p.id === 'bulan-mega'), state.time);
    ship.x = (gurun.x + bulan.x) / 2 + 120;
    ship.y = (gurun.y + bulan.y) / 2 - 60;
    ship.vx = 96;
    ship.vy = 54;
    ship.angle = Math.atan2(54, 96);
    ship.thrusting = true;
    seedTrail(state);
    return;
  }

  if (shot === 'discovery') {
    state.screen = 'play';
    state.time = 1180; // T+19:40
    ship.fuel = 48;
    ship.hull = 79;
    ship.data = 235;
    ship.credits = 410;
    for (const id of ['nusa-beku', 'gurun-kala', 'bulan-mega', 'stasiun-karam', 'rimba-biru']) {
      world.planets.find((p) => p.id === id).mapped = true;
    }
    seedLogEntry(state, 240, 'Memetakan Nusa Beku — Dunia es yang memantulkan cahaya bintang seperti cermin retak. (+30 Data, +20 Kr)');
    seedLogEntry(state, 655, 'Memetakan Stasiun Karam — Stasiun tua yang lampunya masih berkedip, menanti kru yang tak kembali. (+45 Data, +35 Kr)');
    seedLogEntry(state, 940, 'Badai radiasi terdeteksi di sektor luar — menghindar ke balik Rimba Biru.');
    seedLogEntry(state, 1105, 'Memetakan Rimba Biru — Hutan raksasa menutupi seluruh permukaan; kanopinya terlihat dari orbit. (+40 Data, +30 Kr)');
    // The ship is mid-scan on the anomaly, ring three-quarters full.
    placeShipNear(state, 'anomali-puspa', 96, 40);
    seedTrail(state);
    const anomaly = world.planets.find((p) => p.id === 'anomali-puspa');
    const pos = planetPositionAt(anomaly, state.time);
    state.scanTarget = { kind: 'planet', target: anomaly, x: pos.x, y: pos.y, dist: 96 };
    state.scanProgress = 0.72;
    state.storm = {
      x: ship.x + 300,
      y: ship.y + 280,
      r: 300,
      ttl: 18,
      warned: true,
    };
    return;
  }

  // win
  state.screen = 'win';
  state.time = 2340; // T+39:00
  ship.fuel = 34;
  ship.hull = 71;
  ship.data = 410;
  ship.credits = 980;
  for (const planet of world.planets) planet.mapped = true;
  world.lighthouse.revealed = true;
  world.lighthouse.scanned = true;
  seedLogEntry(state, 1800, 'Memetakan Kawah Rindu — Sungai lava mengalir pelan seperti ingatan yang belum padam. (+50 Data, +45 Kr)');
  seedLogEntry(state, 2050, 'Ketujuh dunia suar terpetakan! Sinyal Mercusuar Purba terdeteksi di ujung peta.');
  seedLogEntry(state, 2340, `Mercusuar Purba ditemukan! Cahayanya menandai ujung peta Sabuk Pelangi. (+${LIGHTHOUSE.dataReward} Data, +${LIGHTHOUSE.creditReward} Kr)`);
  ship.x = LIGHTHOUSE.x - 260;
  ship.y = LIGHTHOUSE.y + 140;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = Math.atan2(LIGHTHOUSE.y - ship.y, LIGHTHOUSE.x - ship.x);
  state.winStats = { time: state.time };
}
