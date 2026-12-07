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

  root.FifthSeasonSpringFoliage = { drawFoliage };
})(globalThis);
