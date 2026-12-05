// The survey compass of Nusantara Drift: it always points at the next
// thing worth reaching, so every discovery changes the next move. One
// job only: pick the target and measure the way there. Nothing here
// draws; render.js turns the answer into the HUD's compass needle.
import { LIGHTHOUSE } from './config.js';
import { planetPositionAt } from './world.js';
import { mappedCount } from './discovery.js';

// The nearest beacon world not yet mapped; once all seven are mapped,
// the Ancient Lighthouse itself; null when there is nothing left to find.
export function nextSurveyTarget(ship, world, missionTime) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    if (planet.mapped) continue;
    const pos = planetPositionAt(planet, missionTime);
    const dist = Math.hypot(ship.x - pos.x, ship.y - pos.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = { kind: 'planet', name: planet.name, x: pos.x, y: pos.y, dist };
    }
  }
  if (best) return best;
  if (world.lighthouse.revealed && !world.lighthouse.scanned) {
    return {
      kind: 'lighthouse',
      name: 'Mercusuar Purba',
      x: LIGHTHOUSE.x,
      y: LIGHTHOUSE.y,
      dist: Math.hypot(ship.x - LIGHTHOUSE.x, ship.y - LIGHTHOUSE.y),
    };
  }
  return null;
}

// The bearing from the ship to the next target, in radians, for the
// compass needle. Null when there is no target left.
export function compassBearing(ship, world, missionTime) {
  const target = nextSurveyTarget(ship, world, missionTime);
  if (!target) return null;
  return { bearing: Math.atan2(target.y - ship.y, target.x - ship.x), target };
}

// How far the lighthouse lies, once the survey is far enough along that
// its signal can be heard: four worlds mapped. Null before that.
export function lighthouseDistance(ship, world) {
  if (mappedCount(world) < 4) return null;
  if (world.lighthouse.scanned) return null;
  return Math.round(Math.hypot(ship.x - LIGHTHOUSE.x, ship.y - LIGHTHOUSE.y));
}
