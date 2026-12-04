// The discovery log and the scan: approaching a world and holding the
// scan key reveals what it hides, and every finding is written down with
// its mission time so the survey reads like a captain's journal.
import { SHIP, LIGHTHOUSE } from './config.js';
import { planetPositionAt, miningNodePositionAt } from './world.js';

export function createDiscoveryLog() {
  return [];
}

export function formatMissionTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `T+${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function addDiscovery(log, missionTime, text) {
  log.push({ time: missionTime, text });
  if (log.length > 40) log.shift();
  return log[log.length - 1];
}

// Find the nearest scannable thing: an unmapped world, the lighthouse
// once it is revealed, or a live mining node.
export function nearestScannable(ship, world, missionTime) {
  let best = null;
  let bestDist = Infinity;
  const consider = (kind, target, x, y, range) => {
    const dist = Math.hypot(ship.x - x, ship.y - y) - target.radius;
    if (dist < range && dist < bestDist) {
      bestDist = dist;
      best = { kind, target, x, y, dist };
    }
  };
  for (const planet of world.planets) {
    if (planet.mapped) continue;
    const pos = planetPositionAt(planet, missionTime);
    consider('planet', planet, pos.x, pos.y, SHIP.scanRange);
  }
  if (world.lighthouse.revealed && !world.lighthouse.scanned) {
    consider('lighthouse', world.lighthouse, LIGHTHOUSE.x, LIGHTHOUSE.y, SHIP.scanRange);
  }
  for (const node of world.miningNodes) {
    if (node.depleted) continue;
    const pos = miningNodePositionAt(node, world, missionTime);
    consider('mine', node, pos.x, pos.y, SHIP.harvestRange);
  }
  return best;
}

// Advance the scan while the key is held. Returns an event string when
// something completes, or null while the scan is still running.
export function updateScan(state, dt, onComplete) {
  const { ship, world } = state;
  const target = nearestScannable(ship, world, state.time);
  state.scanTarget = target;
  if (!target) {
    state.scanProgress = 0;
    return null;
  }
  const duration = target.kind === 'mine' ? SHIP.harvestSeconds : SHIP.scanSeconds;
  state.scanProgress += dt / duration;
  ship.fuel = Math.max(0, ship.fuel - SHIP.scanFuelPerSecond * dt);
  if (state.scanProgress < 1) return null;
  state.scanProgress = 0;
  if (target.kind === 'planet') {
    const planet = target.target;
    planet.mapped = true;
    ship.data += planet.dataReward;
    ship.credits += planet.creditReward;
    const entry = addDiscovery(
      state.log,
      state.time,
      `Memetakan ${planet.name} — ${planet.blurb} (+${planet.dataReward} Data, +${planet.creditReward} Kr)`,
    );
    onComplete('discovery');
    return entry.text;
  }
  if (target.kind === 'lighthouse') {
    world.lighthouse.scanned = true;
    ship.data += LIGHTHOUSE.dataReward;
    ship.credits += LIGHTHOUSE.creditReward;
    const entry = addDiscovery(
      state.log,
      state.time,
      `Mercusuar Purba ditemukan! Cahayanya menandai ujung peta Sabuk Pelangi. (+${LIGHTHOUSE.dataReward} Data, +${LIGHTHOUSE.creditReward} Kr)`,
    );
    onComplete('discovery');
    return entry.text;
  }
  const node = target.target;
  node.depleted = true;
  ship.credits += 40;
  ship.data += 10;
  const entry = addDiscovery(
    state.log,
    state.time,
    `Menambang bijih di dekat ${world.planets.find((p) => p.id === node.hostId).name} (+40 Kr, +10 Data)`,
  );
  onComplete('harvest');
  return entry.text;
}

export function mappedCount(world) {
  return world.planets.filter((p) => p.mapped).length;
}

export function allWorldsMapped(world) {
  return world.planets.every((p) => p.mapped);
}
