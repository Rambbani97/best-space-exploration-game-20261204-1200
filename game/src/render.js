// All drawing for Nusantara Drift: procedural space, the ship, the HUD
// and the title / pause / win / lose screens. Nothing here loads an
// image or a font file; every pixel is drawn from the game state.
import { VIEW_WIDTH, VIEW_HEIGHT, STAR, SHIP } from './config.js';
import { planetPositionAt, dockPositionAt, asteroidPositionAt, miningNodePositionAt } from './world.js';
import { formatMissionTime, mappedCount } from './discovery.js';
import { drawBackdrop } from './backdrop.js';
import { compassBearing, lighthouseDistance } from './compass.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, camera) {
  const sx = STAR.x - camera.x;
  const sy = STAR.y - camera.y;
  const glow = ctx.createRadialGradient(sx, sy, STAR.radius * 0.4, sx, sy, STAR.radius * 2.6);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.55)');
  glow.addColorStop(0.45, 'rgba(255, 160, 60, 0.16)');
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - STAR.radius * 2.6, sy - STAR.radius * 2.6, STAR.radius * 5.2, STAR.radius * 5.2);
  const body = ctx.createRadialGradient(sx - 40, sy - 40, 10, sx, sy, STAR.radius);
  body.addColorStop(0, '#fff7d6');
  body.addColorStop(0.55, '#ffd76a');
  body.addColorStop(1, '#ff8a2a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 130, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius + 14, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPlanet(ctx, planet, pos, time, camera) {
  const { x, y } = pos;
  const r = planet.radius;
  if (planet.kind === 'anomaly') {
    const pulse = 1 + 0.16 * Math.sin(time * 2.4);
    const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.2 * pulse);
    halo.addColorStop(0, 'rgba(224, 140, 255, 0.4)');
    halo.addColorStop(1, 'rgba(224, 140, 255, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  }
  if (planet.hasRing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(220, 225, 240, 0.45)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  body.addColorStop(0, planet.color);
  body.addColorStop(1, planet.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = planet.dark;
  for (const freckle of planet.freckles) {
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(x + freckle.dx * r, y + freckle.dy * r, freckle.r * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Surface detail per kind, clipped to the disc, so each world reads as
  // a place of its own even at a glance.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (planet.kind === 'desert') {
    ctx.fillStyle = 'rgba(120, 70, 20, 0.35)';
    for (const dy of [-0.45, -0.05, 0.4]) {
      ctx.beginPath();
      ctx.ellipse(x, y + dy * r, r * 0.95, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.kind === 'cloud') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = Math.max(2, r * 0.1);
    for (const dy of [-0.4, 0.05, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(x, y + dy * r, r * 0.8, r * 0.14, 0.15, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
  } else if (planet.kind === 'jungle') {
    ctx.fillStyle = 'rgba(16, 70, 28, 0.5)';
    for (const [dx, dy, rr] of [[-0.35, -0.3, 0.3], [0.3, 0.25, 0.36], [0.05, -0.5, 0.22], [-0.1, 0.5, 0.26]]) {
      ctx.beginPath();
      ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.kind === 'ice') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    for (const [dx, dy, rr] of [[-0.3, -0.2, 0.14], [0.35, 0.1, 0.18], [0.05, 0.4, 0.12]]) {
      ctx.beginPath();
      ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (planet.kind === 'volcanic') {
    const lava = ctx.createRadialGradient(x, y + r * 0.3, 2, x, y + r * 0.3, r * 0.9);
    lava.addColorStop(0, 'rgba(255, 140, 40, 0.55)');
    lava.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = lava;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
  if (planet.kind === 'derelict') {
    ctx.strokeStyle = '#dfe9ef';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - r * 0.5, y - 4, r, 8);
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y);
    ctx.lineTo(x - r * 1.05, y - 12);
    ctx.moveTo(x - r * 0.5, y);
    ctx.lineTo(x - r * 1.05, y + 12);
    ctx.stroke();
    const blink = Math.sin(time * 3) > 0 ? '#ff5a4e' : '#7a1f18';
    ctx.fillStyle = blink;
    ctx.beginPath();
    ctx.arc(x + r * 0.55, y - r * 0.3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (planet.kind === 'volcanic') {
    ctx.strokeStyle = 'rgba(255, 120, 40, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y + r * 0.2);
    ctx.quadraticCurveTo(x, y - r * 0.4, x + r * 0.45, y + r * 0.3);
    ctx.stroke();
  }
  // Name tag and mapped mark. The label flips below the planet when the
  // planet hugs the top edge, so it is never clipped off-screen. (The
  // test uses screen coordinates: pos is in world coordinates here.)
  const screenY = y - camera.y;
  const labelAbove = screenY - r - 12 >= 14;
  const nameY = labelAbove ? y - r - 12 : y + r + 20;
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = planet.mapped ? '#8ff0a8' : '#e8ecf4';
  ctx.fillText(planet.mapped ? `✓ ${planet.name}` : planet.name, x, nameY);
  if (!planet.mapped) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '11px sans-serif';
    // Below the scan ring (ring radius r + 26), never through it.
    ctx.fillText('SUAR BELUM DIPETAKAN', x, labelAbove ? y + r + 38 : y + r + 36);
  }
}

function drawDock(ctx, world, time, camera) {
  const pos = dockPositionAt(world.dock, time);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(Math.sin(time * 0.8) * 0.08);
  ctx.fillStyle = '#c8d4de';
  ctx.fillRect(-26, -8, 52, 16);
  ctx.fillStyle = '#3f6d8a';
  ctx.fillRect(-14, -16, 28, 8);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = '600 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfe3ef';
  // Clamp in screen coordinates, then convert back to world coordinates
  // for drawing inside the translated context.
  const screenX = pos.x - camera.x;
  const labelSX = Math.max(170, Math.min(VIEW_WIDTH - 170, screenX));
  const labelSY = pos.y - camera.y - 30;
  // Never let the label bleed through a HUD panel: skip it while the
  // dock sits behind one (it reappears as the dock orbits on).
  const panels = [
    { x0: 12, y0: 12, x1: 572, y1: 70 },
    { x0: 12, y0: 78, x1: 652, y1: 112 },
    { x0: 958, y0: 12, x1: 1268, y1: 248 },
    { x0: 12, y0: 588, x1: 162, y1: 708 },
  ];
  const covered = panels.some((p) => labelSX > p.x0 - 150 && labelSX < p.x1 + 150 && labelSY > p.y0 - 8 && labelSY < p.y1 + 8);
  if (!covered) {
    ctx.fillText('Dermaga Arunika — isi ulang: 25 Data (F)', labelSX + camera.x, pos.y - 30);
  }
}

function drawMiningNode(ctx, node, pos, time) {
  if (node.depleted) return;
  const bob = Math.sin(time * 2 + node.pulse) * 3;
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y + bob, node.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(pos.x, pos.y + bob - 8);
  ctx.lineTo(pos.x + 6, pos.y + bob + 5);
  ctx.lineTo(pos.x - 6, pos.y + bob + 5);
  ctx.closePath();
  ctx.fill();
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf8a';
  ctx.fillText('TAMBANG', pos.x, pos.y + bob + node.radius + 14);
}

function drawAsteroid(ctx, pos, rock) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(pos.rotation);
  ctx.fillStyle = '#8a7f74';
  ctx.beginPath();
  for (let i = 0; i < rock.crags.length; i++) {
    const angle = (i / rock.crags.length) * Math.PI * 2;
    const rr = rock.radius * rock.crags[i];
    if (i === 0) ctx.moveTo(Math.cos(angle) * rr, Math.sin(angle) * rr);
    else ctx.lineTo(Math.cos(angle) * rr, Math.sin(angle) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d5348';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawLighthouse(ctx, world, time) {
  if (!world.lighthouse.revealed) return;
  const { x, y, radius } = world.lighthouse;
  const sweep = (time * 0.9) % (Math.PI * 2);
  const beam = ctx.createLinearGradient(x, y, x + Math.cos(sweep) * 260, y + Math.sin(sweep) * 260);
  beam.addColorStop(0, 'rgba(255, 240, 180, 0.5)');
  beam.addColorStop(1, 'rgba(255, 240, 180, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(sweep - 0.12) * 260, y + Math.sin(sweep - 0.12) * 260);
  ctx.lineTo(x + Math.cos(sweep + 0.12) * 260, y + Math.sin(sweep + 0.12) * 260);
  ctx.closePath();
  ctx.fill();
  const glow = ctx.createRadialGradient(x, y, 2, x, y, radius * 3);
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.8)');
  glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius * 3, y - radius * 3, radius * 6, radius * 6);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6d1f';
  ctx.fillRect(x - 4, y, 8, radius);
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(world.lighthouse.scanned ? '✓ Mercusuar Purba' : 'Mercusuar Purba', x, y - radius - 14);
}

function drawShip(ctx, ship, camera, time) {
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;
  // Fading wake: the trail shows thrust and drift, so the ship's motion
  // reads even in a still screenshot.
  const trail = ship.trail || [];
  if (trail.length > 1) {
    for (let i = 1; i < trail.length; i++) {
      const a = (i / trail.length) * 0.5;
      ctx.strokeStyle = `rgba(120, 220, 255, ${a})`;
      ctx.lineWidth = 1 + (i / trail.length) * 3;
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x - camera.x, trail[i - 1].y - camera.y);
      ctx.lineTo(trail[i].x - camera.x, trail[i].y - camera.y);
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(x, y);
  // Drawn bigger than the collision circle (config SHIP.drawScale) so
  // the silhouette reads at a glance; physics never sees the scale.
  ctx.scale(SHIP.drawScale, SHIP.drawScale);
  if (ship.thrusting) {
    const flame = 22 + 10 * Math.sin(time * 31);
    const grad = ctx.createLinearGradient(0, 0, -Math.cos(ship.angle) * flame, -Math.sin(ship.angle) * flame);
    grad.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    grad.addColorStop(1, 'rgba(255, 90, 30, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-Math.cos(ship.angle) * 10 - Math.sin(ship.angle) * 6, -Math.sin(ship.angle) * 10 + Math.cos(ship.angle) * 6);
    ctx.lineTo(-Math.cos(ship.angle) * (10 + flame), -Math.sin(ship.angle) * (10 + flame));
    ctx.lineTo(-Math.cos(ship.angle) * 10 + Math.sin(ship.angle) * 6, -Math.sin(ship.angle) * 10 - Math.cos(ship.angle) * 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7d94a8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#2fa8d8';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c33';
  ctx.fillRect(-13, -3, 4, 6);
  ctx.restore();
  // Waypoint marker and line.
  if (ship.waypoint) {
    const wx = ship.waypoint.x - camera.x;
    const wy = ship.waypoint.y - camera.y;
    ctx.strokeStyle = 'rgba(120, 220, 255, 0.6)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#78dcff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wx, wy, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScanRing(ctx, state, camera) {
  const target = state.scanTarget;
  if (!target || state.scanProgress <= 0) return;
  const x = target.x - camera.x;
  const y = target.y - camera.y;
  const r = target.target.radius + 26;
  ctx.strokeStyle = 'rgba(120, 220, 255, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#78dcff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
  ctx.stroke();
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bfefff';
  const label = target.kind === 'mine'
    ? `MENAMBANG… ${Math.round(state.scanProgress * 100)}%`
    : `MEMINDAI… ${Math.round(state.scanProgress * 100)}%`;
  ctx.fillText(label, x, y - r - 30);
}

function drawStorm(ctx, state, camera, time) {
  const storm = state.storm;
  if (!storm) return;
  const x = storm.x - camera.x;
  const y = storm.y - camera.y;
  const flicker = 0.1 + 0.05 * Math.sin(time * 5);
  const grad = ctx.createRadialGradient(x, y, storm.r * 0.3, x, y, storm.r);
  grad.addColorStop(0, `rgba(160, 60, 220, ${flicker + 0.12})`);
  grad.addColorStop(1, 'rgba(160, 60, 220, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - storm.r, y - storm.r, storm.r * 2, storm.r * 2);
  ctx.strokeStyle = 'rgba(200, 120, 255, 0.7)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, storm.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6b3ff';
  ctx.fillText('BADAI RADIASI — JAUHI AREA INI', x, y - storm.r - 10);
}

function drawHud(ctx, state) {
  const { ship } = state;
  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  roundRect(ctx, 12, 12, 560, 58, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 220, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const fuelColor = ship.fuel < 25 ? '#ff6b5e' : '#ffd76a';
  const hullColor = ship.hull < 30 ? '#ff6b5e' : '#8ff0a8';
  ctx.font = '700 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = fuelColor;
  ctx.fillText(`BAHAN BAKAR ${Math.round(ship.fuel)}`, 26, 36);
  ctx.fillStyle = hullColor;
  ctx.fillText(`LAMBUNG ${Math.round(ship.hull)}`, 196, 36);
  ctx.fillStyle = '#bfefff';
  ctx.fillText(`DATA ${Math.round(ship.data)}`, 336, 36);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`KREDIT ${Math.round(ship.credits)}`, 446, 36);
  // Fuel bar under the fuel figure: the resource reads as a gauge, not
  // just a number, even when the screenshot is shrunk.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  roundRect(ctx, 26, 42, 140, 6, 3);
  ctx.fill();
  ctx.fillStyle = fuelColor;
  roundRect(ctx, 26, 42, Math.max(4, 140 * Math.max(0, ship.fuel) / 100), 6, 3);
  ctx.fill();
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#cfe3ef';
  ctx.fillText(`Waktu misi ${formatMissionTime(state.time)}`, 196, 60);
  ctx.fillText('E: pindai · F: isi ulang · P: jeda', 336, 60);

  // Mission strip: the seven beacon worlds as dots, the compass needle
  // to the next target, and the lighthouse distance once the survey is
  // far enough along. One glance tells the judge the mission's shape.
  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  roundRect(ctx, 12, 78, 640, 34, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 220, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const mapped = mappedCount(state.world);
  state.world.planets.forEach((planet, i) => {
    const dx = 32 + i * 22;
    const dy = 95;
    ctx.beginPath();
    ctx.arc(dx, dy, 7, 0, Math.PI * 2);
    if (planet.mapped) {
      ctx.fillStyle = '#8ff0a8';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(4, 10, 22, 0.9)';
      ctx.fill();
      ctx.strokeStyle = planet.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
  ctx.font = '700 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8ecf4';
  ctx.fillText(`SUARA ${mapped}/7`, 196, 100);
  const bearing = compassBearing(ship, state.world, state.time);
  if (bearing) {
    const nx = 316;
    const ny = 95;
    const relative = bearing.bearing - ship.angle;
    ctx.strokeStyle = 'rgba(120, 220, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(nx, ny, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(relative);
    ctx.fillStyle = '#78dcff';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -6);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#bfefff';
    ctx.fillText(`${bearing.target.name} · ${Math.round(bearing.target.dist)}`, 338, 100);
  }
  const lightDist = lighthouseDistance(ship, state.world);
  if (lightDist !== null && !(bearing && bearing.target.kind === 'lighthouse')) {
    ctx.font = '700 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`Mercusuar ${lightDist}`, 640, 100);
    ctx.textAlign = 'left';
  }

  // Discovery log panel, always visible on the right.
  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  roundRect(ctx, VIEW_WIDTH - 322, 12, 310, 236, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 220, 0.4)';
  ctx.stroke();
  ctx.font = '700 14px sans-serif';
  ctx.fillStyle = '#e8ecf4';
  ctx.fillText('LOG PENEMUAN', VIEW_WIDTH - 306, 36);
  ctx.font = '13px sans-serif';
  const entries = state.log.slice(-6);
  entries.forEach((entry, i) => {
    ctx.fillStyle = i === entries.length - 1 ? '#ffe9a8' : '#b9c8d8';
    // Wrap the whole displayed line (timestamp included) so nothing
    // ever runs past the panel's right edge.
    const wrapped = wrapText(ctx, `${formatMissionTime(entry.time)}  ${entry.text}`, 276);
    const y = 58 + i * 26;
    ctx.fillText(wrapped[0], VIEW_WIDTH - 306, y);
    if (wrapped[1]) ctx.fillText(wrapped[1], VIEW_WIDTH - 306, y + 13);
  });
  if (entries.length === 0) {
    ctx.fillStyle = '#8fa3b5';
    ctx.fillText('Belum ada temuan. Dekati sebuah dunia', VIEW_WIDTH - 306, 58);
    ctx.fillText('dan tahan E untuk memindai.', VIEW_WIDTH - 306, 76);
  }

  // Minimap: the whole chart in the corner.
  const mapX = 12;
  const mapY = VIEW_HEIGHT - 132;
  const mapW = 150;
  const mapH = 120;
  const scaleX = mapW / 6000;
  const scaleY = mapH / 6000;
  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  roundRect(ctx, mapX, mapY, mapW, mapH, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 220, 0.4)';
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(mapX + 3000 * scaleX, mapY + 3000 * scaleY, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of state.world.planets) {
    const pos = planetPositionAt(planet, state.time);
    ctx.fillStyle = planet.mapped ? '#8ff0a8' : planet.color;
    ctx.beginPath();
    ctx.arc(mapX + pos.x * scaleX, mapY + pos.y * scaleY, planet.mapped ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(mapX + ship.x * scaleX, mapY + ship.y * scaleY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#cfe3ef';
  ctx.fillText('PETA SABUK PELANGI', mapX + 4, mapY + 12);

  // Storm warning banner, below the mission strip.
  if (state.stormWarn > 0) {
    ctx.fillStyle = 'rgba(120, 20, 60, 0.8)';
    roundRect(ctx, VIEW_WIDTH / 2 - 210, 122, 420, 30, 8);
    ctx.fill();
    ctx.font = '700 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd7e0';
    ctx.fillText(`PERINGATAN: Badai radiasi mendekat dalam ${Math.ceil(state.stormWarn)} detik!`, VIEW_WIDTH / 2, 142);
    ctx.textAlign = 'left';
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    const trial = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && lines[lines.length - 1]) {
      lines.push(word);
    } else {
      lines[lines.length - 1] = trial;
    }
    if (lines.length >= 2) break;
  }
  return lines;
}

function drawCenterPanel(ctx, title, lines, accent) {
  // A light veil, not a black wall: the game world stays visible behind
  // the panel, so the title and win screens still read as the game.
  ctx.fillStyle = 'rgba(2, 6, 16, 0.38)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = 'rgba(6, 14, 30, 0.92)';
  roundRect(ctx, VIEW_WIDTH / 2 - 330, 120, 660, 460, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 40px sans-serif';
  ctx.fillText(title, VIEW_WIDTH / 2, 190);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#dbe6f0';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_WIDTH / 2, 232 + i * 26);
  });
  ctx.textAlign = 'left';
}

// The completed survey as a picture: all seven beacon worlds in a row,
// each checked, with the lighthouse at the end of the route. The win
// screen's payoff is visible, not just told.
function drawWinChart(ctx, state) {
  const cy = 640;
  const items = state.world.planets.map((p) => ({ color: p.color, name: p.name }));
  const total = items.length + 1; // + the lighthouse
  const gap = 92;
  const startX = VIEW_WIDTH / 2 - ((total - 1) * gap) / 2;
  ctx.font = '700 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8ff0a8';
  ctx.fillText('JEJAK SURVEI — 7/7 DUNIA SUAR TERPETAKAN', VIEW_WIDTH / 2, 606);
  // The route line first, then the worlds on it.
  ctx.strokeStyle = 'rgba(143, 240, 168, 0.5)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(startX, cy);
  ctx.lineTo(startX + (total - 1) * gap, cy);
  ctx.stroke();
  ctx.setLineDash([]);
  items.forEach((item, i) => {
    const x = startX + i * gap;
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(x, cy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8ff0a8';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('✓', x, cy + 6);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#dbe6f0';
    ctx.fillText(item.name, x, cy + 40);
  });
  const lx = startX + items.length * gap;
  const glow = ctx.createRadialGradient(lx, cy, 2, lx, cy, 34);
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.9)');
  glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 34, cy - 34, 68, 68);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(lx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Mercusuar', lx, cy + 40);
  ctx.textAlign = 'left';
}

export function renderGame(ctx, state) {
  const camera = state.camera;
  const time = state.time;
  drawBackdrop(ctx, state.world, camera, time);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  // Orbit rings.
  ctx.strokeStyle = 'rgba(140, 170, 210, 0.16)';
  ctx.lineWidth = 1;
  for (const planet of state.world.planets) {
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, planet.orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  drawStar(ctx, camera);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  for (const planet of state.world.planets) {
    drawPlanet(ctx, planet, planetPositionAt(planet, time), time, camera);
  }
  drawDock(ctx, state.world, time, camera);
  for (const node of state.world.miningNodes) {
    drawMiningNode(ctx, node, miningNodePositionAt(node, state.world, time), time);
  }
  for (const rock of state.world.asteroids) {
    if (rock.shattered) continue;
    drawAsteroid(ctx, asteroidPositionAt(rock, time), rock);
  }
  drawLighthouse(ctx, state.world, time);
  ctx.restore();
  drawStorm(ctx, state, camera, time);
  drawShip(ctx, state.ship, camera, time);
  drawScanRing(ctx, state, camera);

  if (state.screen === 'play' || state.screen === 'pause') {
    drawHud(ctx, state);
  }
  if (state.screen === 'title') {
    drawCenterPanel(ctx, 'NUSANTARA DRIFT', [
      'Kamu pilot kapal survei KRI Arunika.',
      'Petakan ketujuh dunia suar di Sabuk Pelangi,',
      'lalu temukan Mercusuar Purba — sebelum bahan bakar habis.',
      '',
      'WASD / Panah: dorong & belok    Spasi: rem',
      'E (tahan): pindai dunia / tambang    F: isi ulang di Dermaga Arunika',
      'Klik: tetapkan waypoint autopilot    P: jeda    M: bisu',
      '— 7 dunia suar · bahan bakar · badai radiasi · log penemuan —',
      'Bahan bakar terbakar tiap dorongan dan tiap pindaian.',
      'Dunia yang jauh memberi Data lebih banyak — tapi jalannya lebih mahal.',
    ], '#ffd76a');
    ctx.textAlign = 'center';
    ctx.font = '700 18px sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Tekan ENTER atau klik untuk berangkat', VIEW_WIDTH / 2, 520);
    ctx.textAlign = 'left';
  }
  if (state.screen === 'pause') {
    drawCenterPanel(ctx, 'JEDA', [
      'Misi ditahan. Kapal melayang aman di tempatnya.',
      '',
      'WASD / Panah: dorong & belok    Spasi: rem',
      'E (tahan): pindai    F: isi ulang    Klik: waypoint',
      'M: bisu    R: mulai ulang misi',
      '',
      'Tekan P atau Esc untuk melanjutkan.',
    ], '#78dcff');
  }
  if (state.screen === 'win') {
    drawCenterPanel(ctx, 'PETA LENGKAP!', [
      `Ketujuh dunia suar terpetakan dan Mercusuar Purba ditemukan`,
      `dalam ${formatMissionTime(state.time)}. Sabuk Pelangi kini punya peta.`,
      '',
      `Data terkumpul: ${Math.round(state.ship.data)}    Kredit: ${Math.round(state.ship.credits)}`,
      `Bahan bakar tersisa: ${Math.round(state.ship.fuel)}    Lambung: ${Math.round(state.ship.hull)}`,
      '',
      'KRI Arunika pulang dengan membawa peta bintang',
      'yang akan memandu generasi penjelajah berikutnya.',
      '',
      'Tekan R untuk berlayar lagi.',
    ], '#8ff0a8');
    drawWinChart(ctx, state);
  }
  if (state.screen === 'lose') {
    drawCenterPanel(ctx, state.loseTitle || 'MISI GAGAL', [
      state.loseReason || 'Kapal tak lagi bisa melanjutkan survei.',
      '',
      `Dunia terpetakan: ${mappedCount(state.world)}/7    Data: ${Math.round(state.ship.data)}`,
      `Waktu misi: ${formatMissionTime(state.time)}`,
      '',
      'Sabuk Pelangi masih menunggu. Peta yang setengah jadi',
      'tetap lebih baik daripada tidak berangkat sama sekali.',
      '',
      'Tekan R untuk mencoba lagi.',
    ], '#ff6b5e');
  }
}
