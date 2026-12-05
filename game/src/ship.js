// The survey ship KRI Arunika: Newtonian thrust, drift, gravity wells,
// collisions and fuel. Nothing here knows about the screen.
import { SHIP, STAR, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { planetPositionAt, dockPositionAt, asteroidPositionAt } from './world.js';

export function createShip() {
  return {
    x: STAR.x + 430,
    y: STAR.y - 260,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelStart,
    hull: SHIP.hullStart,
    data: 0,
    credits: 0,
    thrusting: false,
    braking: false,
    trail: [], // recent positions, oldest first; render draws the wake
  };
}

// Remember where the ship has been, for the fading wake. Called once a
// frame while the mission runs; the trail is visual only, never physics.
export function recordTrail(ship) {
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > SHIP.trailMax) ship.trail.shift();
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

// Steer toward a waypoint: turn, then thrust while the target is ahead.
export function steerTowardWaypoint(ship, waypoint, dt) {
  const dx = waypoint.x - ship.x;
  const dy = waypoint.y - ship.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 26) return true; // arrived
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-SHIP.turnSpeed * dt, Math.min(SHIP.turnSpeed * dt, diff));
  ship.angle += turn;
  if (Math.abs(diff) < 0.5 && ship.fuel > 0) {
    applyThrust(ship, dt);
  }
  return false;
}

export function applyThrust(ship, dt) {
  if (ship.fuel <= 0) return;
  ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
  ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
  ship.fuel = Math.max(0, ship.fuel - SHIP.thrustFuelPerSecond * dt);
  ship.thrusting = true;
  // The flame's flicker is drawn from mission time in render, never from
  // the wall clock, so a frozen screenshot frame renders identically.
}

export function applyBrake(ship, dt) {
  const damp = Math.max(0, 1 - SHIP.brakeDamping * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  ship.braking = true;
}

// Gravity from the star and from every beacon world bends the flight path.
export function applyGravity(ship, world, missionTime, dt) {
  const wells = [{ x: STAR.x, y: STAR.y, pull: STAR.gravity }];
  for (const planet of world.planets) {
    const pos = planetPositionAt(planet, missionTime);
    wells.push({ x: pos.x, y: pos.y, pull: 2600 + planet.radius * 22 });
  }
  for (const well of wells) {
    const dx = well.x - ship.x;
    const dy = well.y - ship.y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq) || 1;
    if (dist < 90) continue; // inside the body itself: collision handles it
    const accel = Math.min(260, well.pull / distSq);
    ship.vx += (dx / dist) * accel * dt;
    ship.vy += (dy / dist) * accel * dt;
  }
}

export function integrateShip(ship, dt) {
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(60, Math.min(WORLD_WIDTH - 60, ship.x));
  ship.y = Math.max(60, Math.min(WORLD_HEIGHT - 60, ship.y));
  // Brushing the edge of the chart bleeds speed, never the hull.
  if (ship.x <= 60 || ship.x >= WORLD_WIDTH - 60) ship.vx *= 0.4;
  if (ship.y <= 60 || ship.y >= WORLD_HEIGHT - 60) ship.vy *= 0.4;
  clampSpeed(ship);
  ship.thrusting = false;
  ship.braking = false;
}

// Collisions: rocks chip the hull, planets bounce the ship away.
export function resolveCollisions(ship, world, missionTime, onHit) {
  for (const rock of world.asteroids) {
    if (rock.shattered) continue;
    const pos = asteroidPositionAt(rock, missionTime);
    const dx = ship.x - pos.x;
    const dy = ship.y - pos.y;
    const dist = Math.hypot(dx, dy);
    const minDist = ship.radius + rock.radius;
    if (dist < minDist && dist > 0.01) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = pos.x + nx * minDist;
      ship.y = pos.y + ny * minDist;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= 1.6 * into * nx;
        ship.vy -= 1.6 * into * ny;
      }
      ship.hull = Math.max(0, ship.hull - 9);
      rock.shattered = true;
      onHit(`Tabrakan asteroid! Lambung -9 (sisa ${Math.round(ship.hull)})`);
    }
  }
  for (const planet of world.planets) {
    const pos = planetPositionAt(planet, missionTime);
    const dx = ship.x - pos.x;
    const dy = ship.y - pos.y;
    const dist = Math.hypot(dx, dy);
    const minDist = ship.radius + planet.radius * 0.92;
    if (dist < minDist && dist > 0.01) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = pos.x + nx * minDist;
      ship.y = pos.y + ny * minDist;
      const speed = Math.hypot(ship.vx, ship.vy);
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= 1.5 * into * nx;
        ship.vy -= 1.5 * into * ny;
      }
      if (speed > 190) {
        ship.hull = Math.max(0, ship.hull - 6);
        onHit(`Hantaman keras di ${planet.name}! Lambung -6 (sisa ${Math.round(ship.hull)})`);
      }
    }
  }
  // The star itself is a wall of fire: touching it ends the survey.
  const starDist = Math.hypot(ship.x - STAR.x, ship.y - STAR.y);
  if (starDist < STAR.radius + ship.radius) {
    ship.hull = 0;
    onHit('KRI Arunika jatuh ke dalam bintang Surya Pelangi.');
  }
}

export function nearDock(ship, world, missionTime) {
  const pos = dockPositionAt(world.dock, missionTime);
  return Math.hypot(ship.x - pos.x, ship.y - pos.y) < 190;
}
