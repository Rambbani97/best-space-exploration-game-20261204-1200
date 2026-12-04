// All drawing for Nusantara Drift: procedural space, the ship, the HUD
// and the title / pause / win / lose screens. Nothing here loads an
// image or a font file; every pixel is drawn from the game state.
import { VIEW_WIDTH, VIEW_HEIGHT, STAR, SHIP } from './config.js';
import { planetPositionAt, dockPositionAt, asteroidPositionAt, miningNodePositionAt } from './world.js';
import { formatMissionTime, mappedCount } from './discovery.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarfield(ctx, world, camera, time) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const nebula of world.nebulae) {
    const nx = nebula.x - camera.x * 0.12;
    const ny = nebula.y - camera.y * 0.12;
    const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, nebula.r);
    grad.addColorStop(0, `hsla(${nebula.hue}, 70%, 55%, ${nebula.alpha})`);
    grad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(nx - nebula.r, ny - nebula.r, nebula.r * 2, nebula.r * 2);
  }
  for (const layer of world.starLayers) {
    for (const star of layer.stars) {
      const sx = star.x - camera.x * layer.parallax;
      const sy = star.y - camera.y * layer.parallax;
      const wrappedX = ((sx % 2600) + 2600) % 2600 - 660;
      const wrappedY = ((sy % 2000) + 2000) % 2000 - 640;
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + star.twinkle);
      ctx.fillStyle = star.warm
        ? `rgba(255, 226, 170, ${0.75 * twinkle})`
        : `rgba(214, 230, 255, ${0.75 * twinkle})`;
      ctx.beginPath();
      ctx.arc(wrappedX, wrappedY, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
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

function drawPlanet(ctx, planet, pos, time) {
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
  // Name tag and mapped mark.
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = planet.mapped ? '#8ff0a8' : '#e8ecf4';
  ctx.fillText(planet.mapped ? `✓ ${planet.name}` : planet.name, x, y - r - 12);
  if (!planet.mapped) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '11px sans-serif';
    ctx.fillText('SUAR BELUM DIPETAKAN', x, y + r + 18);
  }
}

function drawDock(ctx, world, time) {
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
  const labelX = Math.max(170, Math.min(VIEW_WIDTH - 170, pos.x));
  ctx.fillText('Dermaga Arunika — isi ulang: 25 Data (F)', labelX, pos.y - 30);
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
  ctx.save();
  ctx.translate(x, y);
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
  roundRect(ctx, 12, 12, 560, 54, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 220, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const fuelColor = ship.fuel < 25 ? '#ff6b5e' : '#ffd76a';
  const hullColor = ship.hull < 30 ? '#ff6b5e' : '#8ff0a8';
  ctx.font = '700 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = fuelColor;
  ctx.fillText(`BAHAN BAKAR ${Math.round(ship.fuel)}`, 26, 34);
  ctx.fillStyle = hullColor;
  ctx.fillText(`LAMBUNG ${Math.round(ship.hull)}`, 196, 34);
  ctx.fillStyle = '#bfefff';
  ctx.fillText(`DATA ${Math.round(ship.data)}`, 336, 34);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`KREDIT ${Math.round(ship.credits)}`, 446, 34);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#cfe3ef';
  ctx.fillText(`Waktu misi ${formatMissionTime(state.time)}`, 26, 56);
  ctx.fillText(`Suara dipetakan ${mappedCount(state.world)}/7`, 196, 56);
  ctx.fillText('E: pindai · F: isi ulang · P: jeda', 336, 56);

  // Discovery log panel, always visible on the right.
  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  roundRect(ctx, VIEW_WIDTH - 322, 12, 310, 236, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 220, 0.4)';
  ctx.stroke();
  ctx.font = '700 14px sans-serif';
  ctx.fillStyle = '#e8ecf4';
  ctx.fillText('LOG PENEMUAN', VIEW_WIDTH - 306, 36);
  ctx.font = '12px sans-serif';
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

  // Storm warning banner.
  if (state.stormWarn > 0) {
    ctx.fillStyle = 'rgba(120, 20, 60, 0.8)';
    roundRect(ctx, VIEW_WIDTH / 2 - 210, 84, 420, 30, 8);
    ctx.fill();
    ctx.font = '700 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd7e0';
    ctx.fillText(`PERINGATAN: Badai radiasi mendekat dalam ${Math.ceil(state.stormWarn)} detik!`, VIEW_WIDTH / 2, 104);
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
  ctx.fillStyle = 'rgba(2, 6, 16, 0.78)';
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

export function renderGame(ctx, state) {
  const camera = state.camera;
  const time = state.time;
  drawStarfield(ctx, state.world, camera, time);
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
    drawPlanet(ctx, planet, planetPositionAt(planet, time), time);
  }
  drawDock(ctx, state.world, time);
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
      '',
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
