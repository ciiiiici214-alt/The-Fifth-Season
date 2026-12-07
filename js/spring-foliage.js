(function (root) {
  'use strict';

  const colors = ['#93ad52', '#bac66c', '#789849', '#d1d980'];
  const leaves = Array.from({ length: 46 }, (_, i) => ({
    x: (i * .61803398875) % 1,
    y: (i * .41421356237) % 1,
    phase: i * 2.39996,
    size: 2.5 + (i % 7) * .52,
    color: colors[i % colors.length]
  }));

  function drawFoliage(ctx, intro, width, height, time) {
    const upper = intro ? .62 : .12;
    const depth = intro ? .38 : .69;
    const scale = Math.max(.6, Math.min(width / 1000, height / 650));
    ctx.save();
    for (const leaf of leaves) {
      const gust = Math.sin(time * 1.3 + leaf.phase);
      const travel = (leaf.x + time * (.023 + leaf.size * .003)) % 1;
      const x = travel * (width + 70) - 35 + gust * 12 * scale;
      const y = (upper + leaf.y * depth) * height + Math.sin(time * 1.7 + leaf.phase) * 17 * scale;
      const size = leaf.size * scale;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(leaf.phase + time * .8 + gust * .6);
      ctx.scale(.55 + .45 * Math.abs(Math.cos(time * 2.2 + leaf.phase)), 1);
      ctx.globalAlpha = .4 + leaf.y * .47;
      ctx.fillStyle = leaf.color;
      ctx.beginPath();
      ctx.moveTo(0, -size * 1.55);
      ctx.quadraticCurveTo(size * 1.65, -.2 * size, 0, size * 1.55);
      ctx.quadraticCurveTo(-size * 1.35, size * .4, 0, -size * 1.55);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawLandscape(ctx, image, x, y, width, height) {
    // Extend the sky and foreground where adjacent paintings have different elevations.
    ctx.drawImage(image, 0, 0, image.width, 1, x, y - 832, width, 832);
    ctx.drawImage(image, 0, image.height - 1, image.width, 1, x, y + height, width, 832);
    ctx.drawImage(image, x, y, width, height);
  }

  const lilyBeds = [
    [[90, 712, 190], [966, 711, 190]],
    [[48, 602, 132], [1190, 486, 125]],
    [[91, 722, 155], [500, 638, 180]],
    [[260, 670, 142], [960, 645, 157]],
    [[30, 548, 170], [1245, 554, 152]]
  ];

  function drawLilies(ctx, index, offsetX, offsetY, time, reducedMotion) {
    for (const [n, [x, y, height]] of lilyBeds[index].entries()) {
      const phase = index * 1.7 + n * 2.1;
      const wind = reducedMotion ? 0 : Math.sin(time * 1.35 + phase) * 16 + Math.sin(time * 2.2 + phase) * 4;
      const bend = n ? -38 : 38;
      ctx.save();
      ctx.translate(offsetX + x, offsetY + y);
      ctx.globalAlpha = .68;
      ctx.strokeStyle = '#d0dc8c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(0, -height * .58, wind, -height * 1.16, bend + wind, -height * .72);
      ctx.stroke();
      ctx.fillStyle = '#f8f4ce';
      for (let i = 0; i < 4; i++) {
        const ratio = (i + 1) / 4;
        const bx = (bend + wind) * ratio;
        const by = -height * (.96 - .24 * ratio * ratio);
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(wind * .017 * ratio);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-5, 0, -3, 6, -6, 8);
        ctx.quadraticCurveTo(0, 12, 6, 8);
        ctx.bezierCurveTo(3, 6, 5, 0, 0, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  function drawLight(ctx, width, height, time, winter = false) {
    ctx.save();
    const glow = ctx.createRadialGradient(width * .73, height * .13, 0, width * .73, height * .13, height * .84);
    glow.addColorStop(0, winter ? '#f4f7ff25' : '#fff4bd45');
    glow.addColorStop(1, '#ffffff00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    const rays = ctx.createLinearGradient(0, 0, 0, height * .85);
    rays.addColorStop(0, winter ? '#ebeff90e' : '#fff5ca1a');
    rays.addColorStop(1, '#ffffff00');
    ctx.fillStyle = rays;
    for (let i = 0; i < 3; i++) {
      const start = width * (.68 + i * .13 + Math.sin(time * .25 + i) * .012);
      ctx.beginPath();
      ctx.moveTo(start, 0);
      ctx.lineTo(start + width * .034, 0);
      ctx.lineTo(start - width * .23, height * .85);
      ctx.lineTo(start - width * .32, height * .85);
      ctx.fill();
    }
    ctx.restore();
  }

  root.FifthSeasonSpringFoliage = { drawFoliage, drawLandscape, drawLilies, drawLight };
})(globalThis);
