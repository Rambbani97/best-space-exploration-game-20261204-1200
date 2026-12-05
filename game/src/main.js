// Nusantara Drift — entry point. Builds the world, runs the loop and
// owns the screen state machine (title / play / pause / win / lose).
import { VIEW_WIDTH, VIEW_HEIGHT, SHIP, REFUEL, STORM } from './config.js';
import { makeSeededRandom, seedFromText } from './random.js';
import { buildWorld } from './world.js';
import {
  createShip, applyThrust, applyBrake, applyGravity, integrateShip,
  resolveCollisions, steerTowardWaypoint, nearDock, recordTrail,
} from './ship.js';
import {
  createInput, wasPressed, endFrameInput,
  thrustHeld, turnHeld, brakeHeld, scanHeld,
} from './input.js';
import {
  createAudio, unlockAudio, setThrustSound, setMuted,
  playScanTick, playDiscovery, playHarvest, playAlarm, playWin, playLose,
} from './audio.js';
import {
  createDiscoveryLog, addDiscovery, updateScan, allWorldsMapped, mappedCount,
} from './discovery.js';
import { renderGame } from './render.js';
import { shotFromUrl, applyShotMode, SHOT_SEED } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const shot = shotFromUrl(window.location.search);
const seed = shot ? SHOT_SEED : (Date.now() % 2147483647);
const world = buildWorld(seed);

const state = {
  screen: 'title',
  time: 0,
  ship: createShip(),
  world,
  log: createDiscoveryLog(),
  storm: null,
  stormTimer: STORM.firstAfterSeconds,
  stormWarn: 0,
  stormWarned: false,
  scanTarget: null,
  scanProgress: 0,
  camera: { x: 0, y: 0 },
  frozen: false,
  shot: null,
  loseTitle: '',
  loseReason: '',
  winStats: null,
  rng: makeSeededRandom(seedFromText(`storm-${seed}`)),
};

const input = createInput(canvas);
const audio = createAudio();

if (shot) {
  applyShotMode(state, shot);
  updateCamera(state);
  renderGame(ctx, state);
} else {
  addDiscovery(state.log, 0, 'KRI Arunika berangkat dari Dermaga Arunika. Sabuk Pelangi menanti.');
  requestAnimationFrame(frame);
}

function updateCamera(state) {
  state.camera.x = Math.max(
    0,
    Math.min(6000 - VIEW_WIDTH, state.ship.x - VIEW_WIDTH / 2),
  );
  state.camera.y = Math.max(
    0,
    Math.min(6000 - VIEW_HEIGHT, state.ship.y - VIEW_HEIGHT / 2),
  );
}

function startGame() {
  state.screen = 'play';
  unlockAudio(audio);
}

function restartGame() {
  const fresh = buildWorld(seed);
  state.world = fresh;
  state.ship = createShip();
  state.log = createDiscoveryLog();
  state.time = 0;
  state.storm = null;
  state.stormTimer = STORM.firstAfterSeconds;
  state.stormWarn = 0;
  state.stormWarned = false;
  state.scanTarget = null;
  state.scanProgress = 0;
  state.screen = 'play';
  state.loseTitle = '';
  state.loseReason = '';
  state.winStats = null;
  state.rng = makeSeededRandom(seedFromText(`storm-${seed}`));
  addDiscovery(state.log, 0, 'KRI Arunika berangkat dari Dermaga Arunika. Sabuk Pelangi menanti.');
  unlockAudio(audio);
}

function spawnStorm(state) {
  const rng = state.rng;
  const angle = rng() * Math.PI * 2;
  const dist = 700 + rng() * 500;
  state.storm = {
    x: state.ship.x + Math.cos(angle) * dist,
    y: state.ship.y + Math.sin(angle) * dist,
    r: STORM.radius,
    ttl: 16 + rng() * 8,
    warned: false,
  };
  state.stormWarn = STORM.warnSeconds;
  state.stormWarned = true;
  playAlarm(audio);
  addDiscovery(state.log, state.time, 'PERINGATAN: badai radiasi terdeteksi — menjauhlah dari pusatnya!');
}

function updateStorm(state, dt) {
  state.stormTimer -= dt;
  if (state.stormWarn > 0) {
    state.stormWarn -= dt;
    if (state.stormWarn <= 0 && !state.storm) spawnStorm(state);
  } else if (!state.storm && state.stormTimer <= 0) {
    state.stormWarn = STORM.warnSeconds;
    state.stormTimer = STORM.everySeconds;
  }
  const storm = state.storm;
  if (!storm) return;
  storm.ttl -= dt;
  if (storm.ttl <= 0) {
    state.storm = null;
    return;
  }
  const dist = Math.hypot(state.ship.x - storm.x, state.ship.y - storm.y);
  if (dist < storm.r) {
    state.ship.hull = Math.max(0, state.ship.hull - STORM.hullDamagePerSecond * dt);
    if (!storm.warned) {
      storm.warned = true;
      playAlarm(audio);
      addDiscovery(state.log, state.time, 'KRI Arunika di dalam badai radiasi! Lambung terkikis — keluar sekarang!');
    }
  }
}

function checkEndings(state) {
  const { ship, world } = state;
  if (ship.hull <= 0) {
    state.screen = 'lose';
    state.loseTitle = 'LAMBUNG HANCUR';
    state.loseReason = 'KRI Arunika tak lagi utuh. Sisa-sisa kapal melayang di antara bintang.';
    playLose(audio);
    return;
  }
  if (ship.fuel <= 0) {
    state.screen = 'lose';
    state.loseTitle = 'TERDAMPAR';
    state.loseReason = 'Bahan bakar habis di ruang hampa. KRI Arunika melayang tanpa daya, menunggu penyelamat.';
    playLose(audio);
    return;
  }
  if (allWorldsMapped(world) && !world.lighthouse.revealed) {
    world.lighthouse.revealed = true;
    addDiscovery(state.log, state.time, 'Ketujuh dunia suar terpetakan! Sinyal Mercusuar Purba terdeteksi di ujung peta.');
    playDiscovery(audio);
  }
  if (world.lighthouse.scanned) {
    state.screen = 'win';
    state.winStats = { time: state.time };
    playWin(audio);
  }
}

function updatePlay(state, dt) {
  const { ship } = state;
  state.time += dt;

  // Mouse waypoint autopilot; any manual key cancels it.
  if (input.mouse.clicked) {
    state.ship.waypoint = {
      x: input.mouse.clickX + state.camera.x,
      y: input.mouse.clickY + state.camera.y,
    };
  }
  const manual = thrustHeld(input) || turnHeld(input) !== 0 || brakeHeld(input);
  if (manual) state.ship.waypoint = null;

  const turn = turnHeld(input);
  if (turn !== 0) ship.angle += turn * SHIP.turnSpeed * dt;
  if (thrustHeld(input)) applyThrust(ship, dt);
  if (state.ship.waypoint) {
    const arrived = steerTowardWaypoint(ship, state.ship.waypoint, dt);
    if (arrived) state.ship.waypoint = null;
  }
  if (brakeHeld(input)) applyBrake(ship, dt);

  applyGravity(ship, state.world, state.time, dt);
  integrateShip(ship, dt);
  recordTrail(ship);
  resolveCollisions(ship, state.world, state.time, (message) => {
    addDiscovery(state.log, state.time, message);
    playAlarm(audio);
  });

  if (scanHeld(input)) {
    updateScan(state, dt, (kind) => {
      if (kind === 'discovery') playDiscovery(audio);
      else playHarvest(audio);
    });
    if (state.scanTarget) playScanTick(audio, state.time);
  } else {
    state.scanProgress = 0;
    state.scanTarget = null;
  }

  // Refuel at the dock: trade Data for fuel.
  if (wasPressed(input, 'KeyF') && nearDock(ship, state.world, state.time)) {
    if (ship.data >= REFUEL.dataCost) {
      ship.data -= REFUEL.dataCost;
      ship.fuel = Math.min(100, ship.fuel + REFUEL.fuelGain);
      addDiscovery(state.log, state.time, `Isi ulang di Dermaga Arunika: -${REFUEL.dataCost} Data, +${REFUEL.fuelGain} Bahan Bakar.`);
      playHarvest(audio);
    } else {
      addDiscovery(state.log, state.time, `Dermaga menolak: butuh ${REFUEL.dataCost} Data untuk isi ulang (punya ${Math.round(ship.data)}).`);
      playAlarm(audio);
    }
  }

  updateStorm(state, dt);
  setThrustSound(audio, ship.thrusting);
  updateCamera(state);
  checkEndings(state);
}

let lastNow = 0;
function frame(now) {
  if (state.frozen) return;
  const dt = Math.min(0.05, lastNow ? (now - lastNow) / 1000 : 0.016);
  lastNow = now;

  if (input.firstGesture) unlockAudio(audio);

  if (wasPressed(input, 'KeyM')) {
    setMuted(audio, !audio.muted);
  }

  if (state.screen === 'title') {
    state.time += dt * 0.2; // the chart drifts gently behind the title
    updateCamera(state);
    if (wasPressed(input, 'Enter', 'Space') || input.mouse.clicked) startGame();
  } else if (state.screen === 'play') {
    if (wasPressed(input, 'KeyP', 'Escape')) {
      state.screen = 'pause';
      setThrustSound(audio, false);
    } else {
      updatePlay(state, dt);
    }
  } else if (state.screen === 'pause') {
    if (wasPressed(input, 'KeyP', 'Escape', 'Enter')) {
      state.screen = 'play';
    }
    if (wasPressed(input, 'KeyR')) restartGame();
  } else if (state.screen === 'win' || state.screen === 'lose') {
    if (wasPressed(input, 'KeyR', 'Enter')) restartGame();
  }

  renderGame(ctx, state);
  endFrameInput(input);
  requestAnimationFrame(frame);
}

// Headless playtest hook: the harness reads HUD numbers and the log
// through this, never by scraping pixels.
window.__nusantara = {
  state,
  hud() {
    const s = state.ship;
    return {
      screen: state.screen,
      fuel: Math.round(s.fuel * 10) / 10,
      hull: Math.round(s.hull * 10) / 10,
      data: Math.round(s.data),
      credits: Math.round(s.credits),
      time: Math.round(state.time),
      mapped: mappedCount(state.world),
      logLength: state.log.length,
      shipX: Math.round(s.x),
      shipY: Math.round(s.y),
      speed: Math.round(Math.hypot(s.vx, s.vy)),
    };
  },
  log() {
    return state.log.map((e) => `${e.time.toFixed(0)}s ${e.text}`);
  },
  press(code) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  },
  release(code) {
    window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  },
  clickAt(x, y) {
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent('click', {
      bubbles: true,
      clientX: rect.left + x,
      clientY: rect.top + y,
    }));
  },
};
