(function (root) {
  'use strict';

  const width = 1280;
  const height = 832;
  // Collision surfaces follow the painted ledges in each 1280 × 832 image.
  const stages = [
    {
      start: [120, 618], exit: 1215,
      surfaces: [
        [20, 228, 623, 618], [228, 444, 618, 612], [478, 635, 648, 648],
        [648, 774, 723, 723], [779, 849, 726, 726], [826, 902, 710, 710],
        [918, 951, 705, 705], [951, 1009, 723, 723], [1090, 1260, 634, 628],
        [669, 770, 506, 506], [478, 606, 400, 400], [660, 721, 364, 364],
        [768, 884, 240, 243], [852, 1016, 356, 363], [952, 1048, 508, 513],
        [1025, 1144, 547, 550]
      ],
      leaves: [[340, 590], [742, 482], [827, 211], [1120, 521]],
      patches: [[265, 557, 66, 55], [811, 183, 40, 42]],
      stars: [[541, 25], [578, 54], [178, 211], [294, 243], [678, 121]]
    },
    {
      start: [44, 439], exit: 1215,
      surfaces: [
        [20, 353, 439, 445], [285, 463, 641, 645], [508, 611, 584, 584],
        [573, 751, 564, 566], [898, 1260, 496, 495],
        [272, 523, 336, 336], [505, 627, 494, 494], [591, 708, 472, 474],
        [668, 798, 705, 695], [804, 1020, 707, 703]
      ],
      leaves: [[194, 412], [405, 309], [662, 446], [1010, 467]],
      gravity: 870,
      patches: [[972, 432, 84, 59], [322, 603, 37, 36], [600, 528, 42, 36]],
      stars: [[248, 53], [351, 27], [780, 137], [1078, 54]]
    },
    {
      start: [165, 552], exit: 406,
      surfaces: [[76, 421, 552, 552]],
      leaves: [[232, 526], [382, 526]],
      patches: [[290, 477, 101, 73]],
      stars: [[755, 23], [867, 47], [489, 31], [215, 157]]
    }
  ].map(stage => ({ speed: 142, gravity: 970, ...stage }));
  const leafIds = stages.flatMap((stage, index) => stage.leaves.map((_, leaf) => leafId(index, leaf)));
  const files = ['summer1.png', 'summer2.png', 'summer3.png', 'summer 4.png', 'summer 5.png', 'summer6.png'];
  const introStars = [[49, 51], [90, 157], [244, 94], [321, 241], [451, 52], [536, 164],
    [695, 90], [758, 226], [858, 113], [975, 69], [1065, 197], [1151, 45], [1212, 134],
    [159, 325], [382, 361], [592, 279], [774, 378], [1064, 326], [1196, 281]];
  const boatStars = [[232, 37], [312, 19], [374, 181], [1060, 33], [1118, 37], [1159, 111], [1250, 21]];
  const plates = new WeakMap();
  const jumpVelocity = -700;

  function leafId(stage, leaf) { return `${stage}:${leaf}`; }

  function place(player, stage, x = stage.start[0], y = stage.start[1]) {
    const ground = groundAt(stage, x, y);
    player.x = ground === undefined ? stage.start[0] : x;
    player.y = ground ?? stage.start[1];
    player.vy = 0;
    player.grounded = true;
  }

  function groundAt(stage, x, nearY) {
    let nearest;
    for (const [left, right, from, to] of stage.surfaces) {
      if (x < left || x > right) continue;
      const y = from + (to - from) * (x - left) / (right - left);
      if (nearest === undefined || Math.abs(y - nearY) < Math.abs(nearest - nearY)) nearest = y;
    }
    return nearest;
  }

  function walkingPlate(image, index) {
    if (plates.has(image)) return plates.get(image);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    for (const region of stages[index].patches) featherPatch(ctx, image, region);
    plates.set(image, canvas);
    return canvas;
  }

  function featherPatch(ctx, image, [x, y, w, h]) {
    const patch = document.createElement('canvas');
    patch.width = w;
    patch.height = h;
    const paint = patch.getContext('2d');
    paint.drawImage(image, x + w, y, w, h, 0, 0, w, h);
    paint.globalCompositeOperation = 'destination-in';
    for (const [dx, dy, edge] of [[w, 0, 6 / w], [0, h, 5 / h]]) {
      const mask = paint.createLinearGradient(0, 0, dx, dy);
      mask.addColorStop(0, '#0000');
      mask.addColorStop(edge, '#000');
      mask.addColorStop(1 - edge, '#000');
      mask.addColorStop(1, '#0000');
      paint.fillStyle = mask;
      paint.fillRect(0, 0, w, h);
    }
    ctx.drawImage(patch, x, y);
  }

  function drawStars(ctx, points, time, reducedMotion) {
    ctx.save();
    const opacity = ctx.globalAlpha;
    ctx.fillStyle = '#d7f4ff';
    for (const [index, [x, y]] of points.entries()) {
      const twinkle = reducedMotion ? .22 : (.5 + .5 * Math.sin(time * (1.17 + index % 5 * .31) + index * 2.37)) ** 3;
      ctx.globalAlpha = opacity * (.14 + twinkle * .55);
      ctx.beginPath();
      ctx.arc(x, y, .7 + twinkle * 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  root.FifthSeasonSummer = { width, height, stages, files, introStars, boatStars, jumpVelocity, leafIds, leafId, place, groundAt, walkingPlate, drawStars };
})(globalThis);
