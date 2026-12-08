(function (root) {
  'use strict';

  const pivot = { x: 551, y: 563 };
  const beam = { left: 360, right: 756, slope: -.155 };
  const lift = { left: 840, right: 946, y: 501 };

  function create() { return { angle: 0, drop: 0 }; }

  function surface(kind, state) {
    if (kind === 'seesaw') {
      const slope = Math.tan(beam.slope + state.angle);
      return [beam.left, beam.right, pivot.y + (beam.left - pivot.x) * slope, pivot.y + (beam.right - pivot.x) * slope];
    }
    if (kind === 'lift') return [lift.left, lift.right, lift.y + state.drop + 4, lift.y + state.drop - 4];
    return null;
  }

  function heightAt([left, right, from, to], x) {
    return from + (to - from) * (x - left) / (right - left);
  }

  function onPlatform(actor, deck) {
    return actor.x >= deck[0] && actor.x <= deck[1] && Math.abs(actor.y - heightAt(deck, actor.x)) < 4;
  }

  function advance(kind, state, hero, cat, dt) {
    const deck = surface(kind, state);
    const ease = 1 - Math.exp(-dt * 4);
    if (!deck) return null;
    const heroOn = hero.grounded && onPlatform(hero, deck);
    const catOn = heroOn && onPlatform(cat, deck);
    if (kind === 'seesaw') {
      const torque = (heroOn ? hero.x - pivot.x : 0) + (catOn ? (cat.x - pivot.x) * .26 : 0);
      const target = Math.max(-.18, Math.min(.31, torque * .0023));
      state.angle += (target - state.angle) * ease;
    } else {
      state.drop += ((heroOn ? 74 : 0) + (catOn ? 16 : 0) - state.drop) * ease;
    }
    const moved = surface(kind, state);
    if (heroOn) hero.y = heightAt(moved, hero.x);
    if (catOn) cat.y = heightAt(moved, cat.x);
    return moved;
  }

  function trace(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
  }

  function copyShape(ctx, image, outline, dx = 0, dy = 0) {
    ctx.save();
    ctx.translate(dx, dy);
    trace(ctx, outline);
    ctx.clip();
    ctx.drawImage(image, 0, 0);
    ctx.restore();
  }

  const beamOutline = [[355, 581], [413, 576], [688, 533], [685, 531], [761, 525], [757, 538],
    [746, 546], [705, 551], [397, 601], [375, 601], [361, 595]];
  const weightOutline = [[364, 583], [366, 566], [377, 557], [374, 550], [385, 551],
    [388, 558], [401, 559], [408, 568], [411, 582]];
  const liftOutline = [[840, 501], [858, 496], [943, 490], [946, 510], [865, 530], [848, 526]];

  function clearActors(ctx, image, kind) {
    if (kind === 'seesaw') {
      ctx.save();
      trace(ctx, [[263, 615], [265, 576], [316, 580], [326, 552], [359, 544],
        [374, 565], [410, 545], [427, 561], [425, 579], [682, 523], [687, 499],
        [769, 498], [766, 550], [706, 557], [582, 576], [566, 561], [548, 557],
        [532, 576], [405, 603], [375, 606], [367, 616]]);
      ctx.clip();
      ctx.drawImage(image, 258, 400, 516, 119, 258, 500, 516, 119);
      ctx.restore();
    } else if (kind === 'lift') {
      ctx.save();
      trace(ctx, [[834, 497], [946, 486], [951, 514], [863, 535], [837, 531], [831, 539], [825, 532]]);
      ctx.clip();
      const fill = ctx.createLinearGradient(824, 486, 951, 535);
      fill.addColorStop(0, '#cd777b');
      fill.addColorStop(.76, '#d17b7d');
      fill.addColorStop(1, '#9f5451');
      ctx.fillStyle = fill;
      ctx.fillRect(823, 485, 130, 57);
      ctx.restore();
    }
  }

  function draw(ctx, image, kind, state) {
    if (kind === 'seesaw') {
      ctx.save();
      ctx.translate(pivot.x, pivot.y);
      ctx.rotate(state.angle);
      ctx.translate(-pivot.x, -pivot.y);
      copyShape(ctx, image, beamOutline);
      copyShape(ctx, image, weightOutline);
      ctx.restore();
    } else if (kind === 'lift') {
      ctx.strokeStyle = '#76483d';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(816, 549);
      ctx.lineTo(851, 514 + state.drop);
      ctx.stroke();
      copyShape(ctx, image, liftOutline, 0, state.drop);
    }
  }

  const leafColors = ['#ae293e', '#e34b38', '#f39049', '#ffc064'];
  function drawFallingLeaves(ctx, time) {
    for (let i = 0; i < 15; i++) {
      const duration = 4.6 + (i % 5) * .55;
      const t = (time / duration + i / 15) % 1;
      const x = 527 + (i * 73 % 345) + t * 34 + Math.sin(t * 9 + i) * 13;
      const y = 366 + (i * 37 % 155) + t * (318 - i * 37 % 155);
      ctx.save();
      ctx.globalAlpha *= Math.min(1, t * 12, (1 - t) * 9) * .85;
      ctx.translate(x, y);
      ctx.rotate(i + t * (4 + i % 3));
      ctx.scale(.48 + .52 * Math.abs(Math.cos(t * 12 + i)), 1);
      ctx.fillStyle = leafColors[i % leafColors.length];
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.quadraticCurveTo(-1, -4, 5, -1);
      ctx.quadraticCurveTo(1, 4, -5, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  root.FifthSeasonAutumn = { create, advance, surface, clearActors, draw, drawFallingLeaves };
})(globalThis);
