// The backdrop of Nusantara Drift: the deep-space fill, the coloured
// nebulae and the three parallax star layers. One job only: paint the
// sky behind everything else. Nothing here loads an image or a font;
// every pixel is drawn from the seeded world.
import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';

export function drawBackdrop(ctx, world, camera, time) {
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
