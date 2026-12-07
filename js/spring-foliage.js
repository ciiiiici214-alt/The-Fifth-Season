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
    spring6: [[.04,.06,.14,.23,1], [.81,.07,.15,.30,1], [.00,.20,.18,.45], [.42,.31,.13,.33]]
  };
  const overlap = 112;
  const landscapes = new WeakMap();
  const overlay = document.createElement('canvas');
  const overlayContext = overlay.getContext('2d');

  function drawPlants(ctx, image, name, width, height, time, graded = false) {
    for (const [index, [x, y, w, h, hanging]] of (patches[name] || []).entries()) {
      const pw = Math.round(w * width);
      const ph = Math.round(h * height);
      overlay.width = pw;
      overlay.height = ph;
      if (graded) overlayContext.filter = 'saturate(.81) contrast(.93)';
      const gust = Math.sin(time * 1.25 + index * 2.1) * 10 + Math.sin(time * 2.3 + index) * 3;
      for (let row = 0; row < ph; row += 4) {
        const ratio = row / ph;
        const offset = gust * Math.pow(hanging ? ratio : 1 - ratio, 1.3);
        const band = Math.min(4, ph - row);
        overlayContext.drawImage(image, x * image.width, y * image.height + row / height * image.height,
          w * image.width, band / height * image.height, offset, row, pw, band);
      }
      overlayContext.filter = 'none';
      if (graded) {
        overlayContext.globalCompositeOperation = 'source-atop';
        overlayContext.fillStyle = '#b2bb7824';
        overlayContext.fillRect(0, 0, pw, ph);
      }
      overlayContext.globalCompositeOperation = 'destination-in';
      for (const [endX, endY] of [[pw, 0], [0, ph]]) {
        const mask = overlayContext.createLinearGradient(0, 0, endX, endY);
        mask.addColorStop(0, '#0000');
        mask.addColorStop(.15, '#000');
        mask.addColorStop(.85, '#000');
        mask.addColorStop(1, '#0000');
        overlayContext.fillStyle = mask;
        overlayContext.fillRect(0, 0, pw, ph);
      }
      ctx.drawImage(overlay, x * width, y * height, pw, ph);
    }
  }

  function prepareLandscape(image, width, height, seam) {
    const plate = document.createElement('canvas');
    plate.width = width + seam;
    plate.height = height + 2 * 440;
    const paint = plate.getContext('2d');
    const sky = paint.createLinearGradient(0, 0, 0, plate.height);
    sky.addColorStop(0, '#b7bd78');
    sky.addColorStop(.55, '#a0ab63');
    sky.addColorStop(1, '#535936');
    paint.fillStyle = sky;
    paint.fillRect(0, 0, plate.width, plate.height);
    // Blend generous strips of real artwork into the atmospheric fill. No row is stretched.
    paint.save();
    paint.translate(0, 440);
    paint.scale(1, -1);
    paint.drawImage(image, 0, 0, image.width, image.height / 3, seam, 0, width, height / 3);
    paint.restore();
    paint.save();
    paint.translate(0, 440 + height);
    paint.scale(1, -1);
    paint.drawImage(image, 0, image.height * 2 / 3, image.width, image.height / 3, seam, -height / 3, width, height / 3);
    paint.restore();
    for (const [start, end, color] of [[440, 440 - height / 3, '#b7bd78'], [440 + height, 440 + height / 3, '#535936']]) {
      const fade = paint.createLinearGradient(0, start, 0, end);
      fade.addColorStop(0, color + '00');
      fade.addColorStop(1, color);
      paint.fillStyle = fade;
      paint.fillRect(seam, Math.min(start, end), width, Math.abs(end - start));
    }
    paint.filter = 'saturate(.81) contrast(.93)';
    paint.drawImage(image, seam, 440, width, height);
    paint.filter = 'none';
    paint.fillStyle = '#b2bb7824';
    paint.fillRect(seam, 440, width, height);
    if (seam) {
      paint.save();
      paint.translate(seam * 2, 0);
      paint.scale(-1, 1);
      paint.drawImage(plate, seam, 0, seam, plate.height, seam, 0, seam, plate.height);
      paint.restore();
      paint.globalCompositeOperation = 'destination-in';
      const edge = paint.createLinearGradient(0, 0, seam, 0);
      edge.addColorStop(0, '#0000');
      edge.addColorStop(1, '#000');
      paint.fillStyle = edge;
      paint.fillRect(0, 0, plate.width, plate.height);
    }
    return plate;
  }

  function drawLandscape(ctx, image, name, x, y, width, height, time, reducedMotion) {
    const seam = x ? overlap : 0;
    if (!landscapes.has(image)) landscapes.set(image, prepareLandscape(image, width, height, seam));
    const plate = landscapes.get(image);
    ctx.drawImage(plate, x - seam, y - 440);
    if (!reducedMotion) {
      ctx.save();
      ctx.translate(x, y);
      drawPlants(ctx, image, name, width, height, time, true);
      ctx.restore();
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

  root.FifthSeasonSpringFoliage = { drawPlants, drawLandscape, drawLight, overlap };
})(globalThis);
