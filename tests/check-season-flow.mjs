import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const saveKey = 'the-fifth-season-save-v1';
const elements = new Map();
const listeners = new Map();
const frames = [];
const saved = new Map([[saveKey, JSON.stringify({
  scene: 'playing', x: 4840, collected: Array.from({ length: 10 }, (_, index) => index)
})]]);
const brush = new Proxy({}, {
  get: (_, key) => key === 'createRadialGradient' || key === 'createLinearGradient'
    ? () => ({ addColorStop() {} }) : () => {}
});
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    dataset: {}, classList: new Set(), hidden: false, style: {},
    getContext: () => brush, addEventListener() {}, setAttribute() {}
  });
  const result = elements.get(id);
  result.classList.contains = result.classList.has;
  result.classList.remove = result.classList.delete;
  result.classList.toggle = (name, on) => on ? result.classList.add(name) : result.classList.delete(name);
  return result;
}
const buttons = ['new','continue','exit'].map(action => {
  const button = element(`[data-action="${action}"]`);
  button.dataset.action = action;
  return button;
});
const runtime = vm.createContext({
  document: { querySelector: element, querySelectorAll: selector => selector === '[data-action]' ? buttons : [],
    fonts: { load: async () => [{}] }, addEventListener() {}, createElement: () => ({ getContext: () => brush }) },
  location: { search: '' }, URLSearchParams, matchMedia: () => ({ matches: false }),
  HTMLButtonElement: class {}, performance, setTimeout() {}, innerWidth: 1280, innerHeight: 832, devicePixelRatio: 1,
  Image: class { width = 1280; height = 832; set src(_) { this.onload(); } },
  localStorage: { getItem: key => saved.get(key), setItem: (key,value) => saved.set(key,value) },
  addEventListener: (type, callback) => listeners.set(type, callback),
  requestAnimationFrame: callback => frames.push(callback)
});
for (const file of ['level', 'spring', 'spring-foliage', 'summer', 'interaction', 'game']) {
  vm.runInContext(readFileSync(new URL(`../js/${file}.js`, import.meta.url), 'utf8'), runtime);
}
let time = 0;
function tick(seconds) {
  for (let frame = 0; frame < seconds * 60; frame++) frames.shift()(time += 1000 / 60);
}
function key(code, type = 'keydown') { listeners.get(type)({ code, preventDefault() {} }); }
const game = element('#game');
key('Enter');
buttons[1].onclick();
assert.equal(game.dataset.scene, 'playing');
assert.match(element('#count').innerHTML, /10 \/ 10/);
key('ArrowRight');
tick(.7);
assert.equal(game.dataset.scene, 'spring-intro', 'Winter exit starts the spring chapter through normal Continue');
assert.equal(element('#spring-intro').classList.has('text-visible'), false);
tick(5);
assert.equal(element('#spring-intro').classList.has('text-visible'), true);
tick(5);
assert.equal(game.dataset.scene, 'spring-playing');
assert.match(element('#count').innerHTML, /0 \/ 8/);
key('ArrowRight');
tick(5.3);
assert.equal(game.dataset.springStage, '2');
assert.match(element('#count').innerHTML, /1 \/ 8/);
const seamX = Number(game.dataset.playerX);
assert.ok(seamX > 1280 && seamX < 1400, 'Walking crosses the seam in world coordinates');
tick(.2);
assert.ok(Number(game.dataset.playerX) > seamX, 'Held direction carries through the seam');
key('ArrowRight', 'keyup');
key('ArrowLeft');
tick(.9);
assert.equal(game.dataset.springStage, '1', 'Walking back across the seam is supported');
key('ArrowLeft', 'keyup');
key('ArrowRight');
tick(.8);
assert.equal(game.dataset.springStage, '2');
key('Escape');
buttons[1].onclick();
assert.equal(game.dataset.springStage, '2');
assert.match(element('#count').innerHTML, /1 \/ 8/, 'Spring pickup persists across scenes and Continue');
console.log('PASS: normal winter Continue → winter exit → timed spring intro → spring pickup and save');

const summer = runtime.FifthSeasonSummer;
for (const [index, jumpAt] of [[140, 391, 674, 923, 1152], [145, 447, 695, 926, 1179], []].entries()) {
  const stage = summer.stages[index];
  const player = {};
  summer.place(player, stage);
  let jumpIndex = 0;
  for (let frame = 0; frame < 1300 && player.x < stage.exit; frame++) {
    if (player.grounded && player.x >= jumpAt[jumpIndex] - 1) {
      player.vy = summer.jumpVelocity;
      player.grounded = false;
      jumpIndex++;
    }
    runtime.FifthSeasonSpring.step(player, 1, 1 / 120, stage);
    assert.ok(player.y < summer.height - 20, `Summer scene ${index + 2} has a traversable route`);
  }
  assert.ok(player.x >= stage.exit, `Summer scene ${index + 2} exit is reachable`);
}

key('Escape');
const spring = runtime.FifthSeasonSpring;
saved.set(saveKey, JSON.stringify({ scene: 'spring-playing', springIndex: spring.tiles.length - 1,
  x: spring.world.width - 52, springCollected: [] }));
buttons[1].onclick();
key('ArrowRight');
tick(.25);
assert.equal(game.dataset.scene, 'summer-intro');
assert.equal(element('#summer-phone').hidden, false);
element('#summer-phone').onclick();
assert.equal(element('#summer-phone-help').hidden, false);
tick(9.1);
assert.equal(game.dataset.scene, 'summer-playing');
assert.equal(game.dataset.summerStage, '2');

key('Escape');
saved.set(saveKey, JSON.stringify({ scene: 'summer-playing', summerIndex: 0, x: 1214 }));
buttons[1].onclick();
key('ArrowRight');
tick(.3);
assert.equal(game.dataset.summerStage, '3');
key('Escape');
saved.set(saveKey, JSON.stringify({ scene: 'summer-playing', summerIndex: 1, x: 1214 }));
buttons[1].onclick();
key('ArrowRight');
tick(.3);
assert.equal(game.dataset.summerStage, '4');
tick(2);
assert.equal(game.dataset.scene, 'summer-board');
tick(1.2);
assert.equal(game.dataset.scene, 'summer-boat');
tick(4.7);
assert.equal(game.dataset.scene, 'summer-boat');
tick(6);
assert.equal(game.dataset.scene, 'ending');
console.log('PASS: full summer routes, chapter reveal, phone hint, walking scenes, blackout, and boat ending');
