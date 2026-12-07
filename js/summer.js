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
        [648, 770, 723, 723], [782, 848, 726, 726], [826, 895, 710, 710],
        [922, 948, 705, 705], [954, 1004, 723, 723], [1100, 1260, 634, 628]
      ],
      figures: [265, 557, 66, 55],
      stars: [[541, 25], [578, 54], [178, 211], [294, 243], [678, 121]]
    },
    {
      start: [44, 439], exit: 1215,
      surfaces: [
        [20, 350, 439, 445], [292, 453, 641, 645], [520, 592, 584, 584],
        [580, 731, 564, 566], [909, 1260, 496, 495]
      ],
      figures: [972, 432, 84, 59],
      stars: [[248, 53], [351, 27], [780, 137], [1078, 54]]
    },
    {
      start: [165, 552], exit: 406,
      surfaces: [[76, 421, 552, 552]],
      figures: [290, 477, 101, 73],
      stars: [[755, 23], [867, 47], [489, 31], [215, 157]]
    }
  ];
  const files = ['summer1.png', 'summer2.png', 'summer3.png', 'summer 4.png', 'summer 5.png', 'summer6.png'];
  const introStars = [[49, 51], [90, 157], [244, 94], [321, 241], [451, 52], [536, 164],
    [695, 90], [758, 226], [858, 113], [975, 69], [1065, 197], [1151, 45], [1212, 134],
    [159, 325], [382, 361], [592, 279], [774, 378], [1064, 326], [1196, 281]];
  const boatStars = [[232, 37], [312, 19], [374, 181], [1060, 33], [1118, 37], [1159, 111], [1250, 21]];
  const plates = new WeakMap();
  const jumpVelocity = -750;

  function place(player, stage, x = stage.start[0]) {
    const surface = stage.surfaces.find(([left, right]) => x >= left && x <= right);
    const [left, right, from, to] = surface || stage.surfaces[0];
    player.x = surface ? x : stage.start[0];
    player.y = from + (to - from) * (player.x - left) / (right - left);
    player.vy = 0;
    player.grounded = true;
  }

  function walkingPlate(image, index) {
    if (plates.has(image)) return plates.get(image);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    // Patch the painted figures once, feathering into the original artwork.
    const [x, y, w, h] = stages[index].figures;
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
    plates.set(image, canvas);
    return canvas;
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

  root.FifthSeasonSummer = { width, height, stages, files, introStars, boatStars, jumpVelocity, place, walkingPlate, drawStars };
})(globalThis);
