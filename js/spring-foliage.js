(function (root) {
  'use strict';

  // Boxes in the original artwork, normalized to the painting's dimensions.
  // Each box encloses a hanging vine, a canopy edge, or a group of lilies.
  const patches = {
    spring1: [[.06,.57,.19,.42], [.26,.60,.21,.39], [.75,.57,.24,.42]],
    spring2: [[.66,.05,.12,.27,1], [.78,.22,.21,.33,1], [.01,.12,.35,.68], [.65,.41,.24,.43]],
    spring3: [[.06,.16,.10,.16,1], [.20,.11,.16,.21,1], [.34,.04,.17,.17,1], [.00,.34,.27,.38], [.84,.31,.16,.25]],
    spring4: [[.00,.07,.15,.26,1], [.46,.07,.31,.29,1], [.00,.34,.12,.42], [.34,.28,.17,.46]],
    spring5: [[.38,.30,.42,.32,1], [.17,.30,.13,.39], [.95,.43,.05,.33]],
    spring6: [[.04,.06,.14,.23,1], [.81,.07,.15,.30,1], [.00,.20,.18,.45], [.42,.31,.13,.33]],
    summer2: [[.31,.05,.28,.31,1], [.83,.14,.17,.33,1]],
    summer3: [[.25,.07,.19,.25,1], [.79,.00,.21,.22,1]],
    summer4: [[.00,.00,.38,.24,1], [.83,.23,.17,.21,1]]
  };
  // Cover the largest plate offset (240px) plus the camera's 140px upward limit.
  const padding = 420;
  const landscapes = new WeakMap();

  function prepareLandscape(image, tile, width, height, overlap) {
    if (landscapes.has(image)) return landscapes.get(image);
    const plate = document.createElement('canvas');
    plate.width = width;
    plate.height = height + 2 * padding;
    const paint = plate.getContext('2d');
    paint.filter = 'saturate(.81) contrast(.93)';
    paint.drawImage(image, 0, padding, width, height);
    paint.filter = 'none';
    paint.fillStyle = '#b2bb7824';
    paint.fillRect(0, padding, width, height);

    // Fade the reflected top edge into diffuse canopy light so branches do not repeat.
    const bottom = padding + height;
    paint.save();
    paint.translate(0, 2 * padding);
    paint.scale(1, -1);
    paint.drawImage(plate, 0, padding, width, padding, 0, padding, width, padding);
    paint.restore();
    const canopy = paint.createLinearGradient(0, 0, 0, padding);
    canopy.addColorStop(0, '#9da461');
    canopy.addColorStop(.52, '#a5ae6be8');
    canopy.addColorStop(.88, '#a9b07155');
    canopy.addColorStop(1, '#a9b07100');
    paint.fillStyle = canopy;
    paint.fillRect(0, 0, width, padding);
    paint.save();
    paint.translate(0, 2 * bottom);
    paint.scale(1, -1);
    paint.drawImage(plate, 0, bottom - padding, width, padding, 0, bottom - padding, width, padding);
    paint.restore();

    if (tile.x) {
      paint.globalCompositeOperation = 'destination-in';
      const blend = paint.createLinearGradient(0, 0, width, 0);
      blend.addColorStop(0, '#0000');
      blend.addColorStop(overlap / width, '#000');
      blend.addColorStop(1, '#000');
      paint.fillStyle = blend;
      paint.fillRect(0, 0, width, plate.height);
    }
    landscapes.set(image, plate);
    return plate;
  }

  function drawPlants(ctx, image, name, x, y, width, height, time,
    insetLeft = 0, insetRight = 0, viewLeft = -Infinity, viewRight = Infinity) {
    const graded = landscapes.get(image);
    const source = graded || image;
    const sx = graded ? 1 : image.width / width;
    const sy = graded ? 1 : image.height / height;
    for (const [index, [rx, ry, rw, rh, hanging]] of (patches[name] || []).entries()) {
      const left = Math.max(insetLeft, Math.round(rx * width));
      const right = Math.min(width - insetRight, Math.round((rx + rw) * width));
      const w = right - left;
      if (w < 20 || x + right < viewLeft || x + left > viewRight) continue;
      const top = Math.round(ry * height);
      const h = Math.round(rh * height);
      const half = w / 2;
      const gust = Math.sin(time * 1.25 + index * 2.1) * 10 + Math.sin(time * 2.3 + index) * 3;
      const bands = 10;
      for (let band = 0; band < bands; band++) {
        const ratio = band / (bands - 1);
        // Keep all patch edges pinned, with the strongest movement near the free end.
        const envelope = Math.sin(Math.PI * ratio) * (hanging ? ratio : 1 - ratio);
        const offset = gust * envelope;
        const row = top + h * band / bands;
        const bandHeight = h / bands;
        const sourceY = row * sy + (graded ? padding : 0);
        const sh = bandHeight * sy;
        ctx.drawImage(source, left * sx, sourceY, half * sx, sh, x + left, y + row, half + offset, bandHeight);
        ctx.drawImage(source, (left + half) * sx, sourceY, half * sx, sh,
          x + left + half + offset, y + row, half - offset, bandHeight);
      }
    }
  }

  function drawLandscape(ctx, image, tile, width, height, time, reducedMotion, overlap, viewLeft, viewRight) {
    const plate = landscapes.get(image) || prepareLandscape(image, tile, width, height, overlap);
    ctx.drawImage(plate, tile.x, tile.y - padding);
    if (!reducedMotion) {
      drawPlants(ctx, image, tile.stage.image, tile.x, tile.y, width, height, time,
        tile.x ? overlap : 0, overlap, viewLeft, viewRight);
    }
  }
  function drawLight(ctx, width, height, time, winter = false) {
    ctx.save();
    const lightX = width * (.73 + Math.sin(time * .22) * .025);
    const glow = ctx.createRadialGradient(lightX, height * .13, 0, lightX, height * .13, height * .84);
    glow.addColorStop(0, winter ? '#f4f7ff25' : '#fff4bd34');
    glow.addColorStop(1, '#ffffff00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  root.FifthSeasonSpringFoliage = { drawPlants, drawLandscape, drawLight, prepareLandscape };
})(globalThis);
