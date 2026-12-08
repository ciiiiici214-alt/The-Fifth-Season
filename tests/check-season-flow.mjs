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
let onClaps;
let microphoneStopped = 0;
runtime.FifthSeasonClap = {
  async listen(callback) {
    onClaps = callback;
    return () => { microphoneStopped++; };
  }
};
for (const file of ['level', 'spring', 'spring-foliage', 'summer', 'final-chapters', 'autumn-mechanisms', 'interaction', 'audio', 'game']) {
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
assert.equal(element('#clap-control').hidden, false);
await element('#clap-control').onclick();
onClaps();
assert.equal(game.dataset.scene, 'menu', 'Two microphone claps return to the menu');
assert.equal(microphoneStopped, 1, 'The microphone closes when leaving the game');
buttons[1].onclick();
assert.equal(game.dataset.scene, 'spring-intro', 'Continue resumes after a clap exit');
assert.equal(element('#spring-intro').classList.has('text-visible'), false);
tick(5);
assert.equal(element('#spring-intro').classList.has('text-visible'), true);
tick(5.1);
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
const catCliffs = summer.stages[1];
for (const [fromX, toMin, toMax, landingY] of [
  [200, 380, 430, 336],
  [410, 645, 705, 474],
  [690, 898, 970, 496]
]) {
  const traveler = {};
  summer.place(traveler, catCliffs, fromX);
  traveler.vy = summer.jumpVelocity;
  for (let frame = 0; frame < 240; frame++) {
    runtime.FifthSeasonSpring.step(traveler, 1, 1 / 120, catCliffs);
    if (traveler.grounded) break;
  }
  assert.ok(traveler.grounded && traveler.x >= toMin && traveler.x <= toMax &&
    Math.abs(traveler.y - landingY) <= 2, `The cat-cliff route lands safely from x=${fromX}`);
}
const later = runtime.FifthSeasonFinalChapters;
const routes = [
  ...summer.stages.map((stage, index) => ({ stage, name: `Summer scene ${index + 2}`, jump: summer.jumpVelocity, fall: 812, pickup: 37 })),
  ...later.chapters.flatMap(chapter => chapter.stages.map(stage => ({
    stage, name: stage.image, jump: later.jumpVelocity, fall: 856, pickup: 38
  })))
];
for (const { stage, name, jump: velocity, fall, pickup } of routes) {
  const player = {};
  summer.place(player, stage);
  const queue = [{ player, leaves: 0 }];
  const seen = new Set();
  const full = (1 << stage.leaves.length) - 1;
  let reached = false;
  for (const state of queue) {
    if (state.player.x >= stage.exit && state.leaves === full) { reached = true; break; }
    for (const direction of [1, -1, 0]) {
      for (const jump of [false, true]) {
        if (!direction && !jump) continue;
        const next = { ...state.player };
        let leaves = state.leaves;
        if (jump) { next.vy = velocity; next.grounded = false; }
        const deck = runtime.FifthSeasonAutumn.surface(stage.mechanism, runtime.FifthSeasonAutumn.create());
        const collision = deck ? { ...stage, surfaces: [...stage.surfaces, deck] } : stage;
        for (let frame = 0; frame < 240; frame++) {
          runtime.FifthSeasonSpring.step(next, direction, 1 / 120, collision);
          stage.leaves.forEach(([x, y], leaf) => {
            if (Math.hypot(next.x - x, next.y - 24 - y) <= pickup) leaves |= 1 << leaf;
          });
          if (next.y > fall || (next.grounded && (jump || frame >= 12))) break;
        }
        if (!next.grounded || next.y > fall) continue;
        const key = [Math.round(next.x / 8), Math.round(next.y / 8), leaves].join(':');
        if (!seen.has(key)) { seen.add(key); queue.push({ player: next, leaves }); }
      }
    }
  }
  assert.ok(reached, `${name} can be cleared with every leaf`);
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
assert.match(element('#count').innerHTML, /0 \/ 10/);

key('Escape');
saved.set(saveKey, JSON.stringify({ scene: 'summer-playing', summerIndex: 0, x: 1214, summerCollected: summer.leafIds.filter(id => id.startsWith('0:')) }));
buttons[1].onclick();
key('ArrowRight');
tick(.3);
assert.equal(game.dataset.summerStage, '3');
key('Escape');
saved.set(saveKey, JSON.stringify({ scene: 'summer-playing', summerIndex: 1, x: 1214, summerCollected: summer.leafIds.filter(id => !id.startsWith('2:')) }));
buttons[1].onclick();
key('ArrowRight');
tick(.3);
assert.equal(game.dataset.summerStage, '4');
tick(2);
assert.equal(game.dataset.scene, 'summer-board');
tick(1.2);
assert.equal(game.dataset.scene, 'summer-boat');
const dock = Number(game.dataset.boatX);
tick(12);
assert.equal(game.dataset.scene, 'summer-boat');
assert.equal(Number(game.dataset.boatX), dock, 'The boat waits for steering instead of auto-playing');
key('ArrowLeft');
tick(.6);
assert.ok(Number(game.dataset.boatX) < dock);
key('ArrowLeft', 'keyup');
key('Escape');
const savedBoat = Number(game.dataset.boatX);
buttons[1].onclick();
assert.equal(Number(game.dataset.boatX), savedBoat, 'Continue restores the boat position');
key('ArrowRight');
tick(9);
assert.equal(game.dataset.scene, 'later-intro');
assert.equal(element('#later-chapter').textContent, 'Chapter 4');
tick(8.1);
assert.equal(game.dataset.scene, 'later-playing');
assert.match(element('#count').innerHTML, /0 \/ 12/);

for (const [chapterIndex, chapter] of later.chapters.entries()) {
  const chapterLeaves = chapter.stages.flatMap((stage, i) => stage.leaves.map((_, n) => summer.leafId(i, n)));
  for (const [chapterStage, stage] of chapter.stages.entries()) {
    key('Escape');
    saved.set(saveKey, JSON.stringify({
      scene: 'later-playing', chapterIndex, chapterStage, x: stage.exit - 4,
      chapterLeaves
    }));
    buttons[1].onclick();
    key('ArrowRight');
    tick(.3);
    if (chapterStage < chapter.stages.length - 1) {
      assert.equal(game.dataset.chapterStage, String(chapterStage + 2));
    }
  }
  if (chapterIndex === 0) {
    assert.equal(game.dataset.scene, 'later-intro');
    assert.equal(element('#later-chapter').textContent, 'Last Chapter');
    tick(8.1);
    assert.equal(game.dataset.scene, 'later-playing');
    assert.match(element('#count').innerHTML, /0 \/ 16/);
  }
}
assert.equal(game.dataset.scene, 'ending');
assert.equal(element('#ending').classList.contains('text-visible'), false);
assert.equal(element('#restart').hidden, true);
tick(2.8);
assert.equal(element('#ending').classList.contains('text-visible'), true);
assert.equal(element('#restart').hidden, false);
tick(4.6);
assert.equal(game.dataset.scene, 'ending');
tick(.3);
assert.equal(game.dataset.scene, 'menu');
saved.set(saveKey, JSON.stringify({ scene: 'later-playing', chapterIndex: 1, chapterStage: 1, x: 484 }));
buttons[1].onclick();
key('ArrowRight');
tick(.8);
assert.equal(Number(game.dataset.stoneX), 511, 'Walking alone cannot move the stone');
key('ShiftLeft');
tick(.8);
const pushedStone = Number(game.dataset.stoneX);
assert.ok(pushedStone > 550, 'Shift and right push the stone');
key('ShiftLeft', 'keyup');
tick(.5);
assert.equal(Number(game.dataset.stoneX), pushedStone, 'Release stops the stone');
key('Escape');
buttons[1].onclick();
tick(.2);
assert.equal(Number(game.dataset.stoneX), pushedStone, 'Continue retains the stone position');
const { create, advance, surface } = runtime.FifthSeasonAutumn;
const balance = create();
const deck = surface('seesaw', balance);
const rider = { x: 700, y: deck[2] + (deck[3] - deck[2]) * (700 - deck[0]) / (deck[1] - deck[0]), grounded: true };
const empty = { x: 90, y: 615 };
advance('seesaw', balance, rider, empty, 0, .25);
assert.ok(balance.angle > 0, 'Weight on the right lowers that end');
const platform = create();
const lifted = { x: 893, y: 501, grounded: true };
advance('lift', platform, lifted, empty, 0, .25);
assert.ok(platform.drop > 0 && lifted.y > 501, 'The rider moves down with the weighted platform');
const tree = create();
advance('tree', tree, rider, empty, 1, .2);
assert.ok(tree.sway > 0);
advance('tree', tree, rider, empty, -1, .2);
assert.ok(tree.sway < 0, 'The canopy follows both directions of the shake');
console.log('PASS: summer through autumn and the final chapter, all leaf routes, and interactive boat');
