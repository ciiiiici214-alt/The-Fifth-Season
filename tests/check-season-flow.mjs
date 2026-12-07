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
    getContext: () => brush, addEventListener() {}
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
for (const file of ['level', 'spring', 'spring-foliage', 'interaction', 'game']) {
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
