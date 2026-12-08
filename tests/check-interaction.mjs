import assert from 'node:assert/strict';
import '../js/interaction.js';
const { ClockwiseRing, PinchConfirm } = globalThis.FifthSeasonInput;
const { palmDirection } = globalThis.FifthSeasonInput;
for (const x of [.2, .5, .8]) {
  const hand = [];
  hand[0] = { x, y: .6 };
  hand[9] = { x, y: .4 };
  assert.equal(palmDirection(hand), 0);
  hand[9].x = x + .1;
  assert.equal(palmDirection(hand), -1);
  hand[9].x = x - .1;
  assert.equal(palmDirection(hand), 1);
}
const ring = new ClockwiseRing();
let completed = false;
for (let i = 0; i <= 80; i++) {
  const a = i / 80 * Math.PI * 2;
  completed = ring.move(Math.cos(a) * 100, Math.sin(a) * 100, 0, 0, 100, i * 30) || completed;
}
assert.ok(completed);
let display = ring.smooth(1 / 60);
assert.ok(display > 0 && display < ring.rotation, 'Ring interpolates instead of snapping');
for (let i = 0; i < 60; i++) display = ring.smooth(1 / 60);
assert.ok(Math.abs(display - ring.rotation) < .001);
ring.reset();
for (let i = 0; i <= 80; i++) {
  const a = -i / 80 * Math.PI * 2;
  assert.equal(ring.move(Math.cos(a) * 100, Math.sin(a) * 100, 0, 0, 100, i * 30), false);
}
assert.equal(ring.rotation, 0);
ring.reset(); ring.move(100, 0, 0, 0, 100, 0); ring.move(-100, 0, 0, 0, 100, 30);
assert.equal(ring.rotation, 0, 'Tracking jumps do not count');
ring.release(); ring.move(0, 100, 0, 0, 100, 60);
assert.equal(ring.rotation, 0, 'Reacquiring does not add progress');
function hand(closed) {
  const p = Array.from({ length: 21 }, () => ({ x: .5, y: .5 }));
  p[0] = { x: .5, y: .8 }; p[9] = { x: .5, y: .6 };
  p[8] = { x: .5, y: .3 }; p[4] = { x: closed ? .55 : .7, y: .3 };
  return p;
}
const pinch = new PinchConfirm();
assert.equal(pinch.update([hand(false)], 0), false);
assert.equal(pinch.update([hand(true)], 100), false);
assert.equal(pinch.update([hand(true)], 270), true, 'One thumb/index pinch confirms');
assert.equal(pinch.update([hand(true)], 600), false, 'Holding cannot confirm twice');
pinch.update([hand(false)], 700);
pinch.update([hand(false), hand(true)], 800);
assert.equal(pinch.update([hand(false), hand(true)], 1000), true, 'Either hand can confirm');
pinch.update([], 1100);
assert.equal(pinch.update([hand(true)], 1200), false, 'Tracking loss cancels the hold');
console.log('PASS: smooth clockwise ring, rejection of jumps, single-hand pinch and release/rearm.');

const gestures = new globalThis.FifthSeasonInput.LevelGestures();
function palm(x, fingers = 4) {
  const points = Array.from({ length: 21 }, () => ({ x, y: .6 }));
  points[0].y = .72;
  for (let i = 0; i < fingers; i++) points[8 + i * 4] = { x: x + (i - 1) * .06, y: .42 };
  return points;
}
const apart = [palm(.27), palm(.73)];
const together = [palm(.46), palm(.54)];
assert.equal(gestures.update(together, 0, true), null, 'Simply holding two hands together cannot exit');
gestures.update(apart, 100, true);
assert.equal(gestures.update(together, 220, true), null);
assert.equal(gestures.update(together, 400, true), null, 'One held clap counts once');
gestures.update(apart, 500, true);
assert.equal(gestures.update(together, 630, true), 'exit');
const peace = [palm(.5, 2)];
assert.equal(gestures.update(peace, 700, true), null);
assert.equal(gestures.update(peace, 1000, true), 'skip');
assert.equal(gestures.update(peace, 1600, true), null, 'A held peace sign cannot skip multiple stages');
gestures.update([], 1650, true);
gestures.update([], 1870, true);
gestures.update(peace, 1900, false);
assert.equal(gestures.update(peace, 2260, false), null);
gestures.update(peace, 2300, true);
assert.equal(gestures.update(peace, 2650, true), 'skip');
console.log('PASS: two separated claps exit and a held peace sign skips once.');
gestures.reset();
const near = [palm(.35), palm(.65)];
for (const at of [0, 500]) {
  assert.equal(gestures.update(apart, at, true), null);
  assert.equal(gestures.update(near, at + 90, true), null);
  assert.equal(gestures.update([palm(.51)], at + 180, true), at ? 'exit' : null);
}
gestures.reset();
for (const at of [0, 500]) {
  gestures.update(apart, at, true);
  gestures.update(near, at + 90, true);
  assert.equal(gestures.update([palm(.8)], at + 180, true), null, 'An unrelated hand loss cannot count as a clap');
}
