/* The Fifth Season — classic script, usable through file:// and localhost. */
(function () {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const game = $('#game');
  const canvas = $('#world');
  const ctx = canvas.getContext('2d');
  const { level, step, jump } = globalThis.FifthSeasonLevel;
  const spring = globalThis.FifthSeasonSpring;
  const summer = globalThis.FifthSeasonSummer;
  const later = globalThis.FifthSeasonFinalChapters;
  const laterScenes = ['later-intro', 'later-playing'];
  let chapterIndex = 0;
  let chapterStage = 0;
  let stoneX;
  const autumn = globalThis.FifthSeasonAutumn;
  let mechanismState = autumn.create();
  let treeHandX = null;
  let treeShake = 0;
  let treeInputAt = 0;
  const fistPush = new globalThis.FifthSeasonInput.FistPush();
  let chapterBlend = null;
  const chapterLeaves = new Set();
  const chapterPlates = new WeakMap();
  const audio = globalThis.FifthSeasonAudio;
  let footstepDistance = 0;
  const summerScenes = ['summer-intro', 'summer-playing', 'summer-board', 'summer-boat'];
  const playableScenes = ['playing', 'spring-playing', 'summer-playing', 'later-playing'];
  const savedScenes = ['story', 'tutorial', 'mission', 'playing', 'spring-intro', 'spring-playing',
    'summer-intro', 'summer-playing', 'summer-boat', ...laterScenes];
  let summerIndex = 0;
  const summerCollected = new Set();
  let boatX = summer.boat.start;
  let boatSpeed = 0;
  let boatFacing = 1;
  let boatArrival = 0;
  let summerBlend = null;
  let summerFocus = { x: 0, y: 0 };
  let summerJumpBuffer = 0;
  let summerGroundGrace = 0;
  let springIndex = 0;
  let springCamera = { x: 0, y: 0 };
  const springCollected = new Set();
  const preview = new URLSearchParams(location.search).get('chapter');
  const springPreview = preview === 'spring';
  const summerPreview = preview === 'summer';
  const laterPreview = ['autumn', 'last'].includes(preview);
  const hero = { x: 450, y: level.ground, vy: 0, grounded: true, face: 1 };
  const keys = new Set();
  const collected = new Set();
  const backgrounds = {};
  const cached = {};
  const particles = [];
  const companion = { x: 395, y: level.ground };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = 'portal';
  let sceneAge = 0;
  let time = 0;
  let previousFrame = 0;
  let accumulator = 0;
  let cameraX = 0;
  let width = 0;
  let height = 0;
  let assetsReady = false;
  let progress = 0;
  let fade = 0;
  let handDirection = 0;
  let handWasPointing = false;
  let stream = null;
  let landmarker = null;
  let cameraBusy = false;
  let cameraGeneration = 0;
  let lastHandFrame = -1;
  let lastDetection = 0;
  const ring = new globalThis.FifthSeasonInput.ClockwiseRing();
  const { FistToOpen, PinchConfirm, pinchRatio } = globalThis.FifthSeasonInput;
  const storyGesture = new FistToOpen();
  const menuPinch = new PinchConfirm();
  const levelGestures = new globalThis.FifthSeasonInput.LevelGestures();
  let pinchTarget = null;
  const menuButtons = [...document.querySelectorAll('[data-action]')];
  let selectedOption = null;
  let selectedAt = 0;
  let draggingRing = false;
  let lastSave = 0;
  let lastDiagnostics = 0;
  let displayRing = 0;
  let pointer = null;
  let displayedPointer = null;
  let characterStride = 0;
  let lastDrawnRingProgress = -1;
  let movement = 0;
  let hoverCandidate = null;
  let hoverSince = 0;
  let handMissingSince = 0;
  let lastMetrics = 0;
  let averageRenderMs = 0;
  const SAVE_KEY = 'the-fifth-season-save-v1';

  function readSave() {
    try {
      const save = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!save || !savedScenes.includes(save.scene)) return null;
      if (save.scene === 'spring-playing' && (!Number.isInteger(save.springIndex) || save.springIndex < 0 || save.springIndex >= spring.stages.length || !Number.isFinite(save.x))) return null;
      if (save.scene === 'playing' && (!Number.isFinite(save.x) || !Array.isArray(save.collected))) return null;
      if (save.scene === 'summer-playing' && (!Number.isInteger(save.summerIndex) ||
        !summer.stages[save.summerIndex] || !Number.isFinite(save.x))) return null;
      if (laterScenes.includes(save.scene) && (!Number.isInteger(save.chapterIndex) ||
        !later.chapters[save.chapterIndex]?.stages[save.chapterStage])) return null;
      return save;
    } catch { return null; }
  }
  function saveGame() {
    if (springPreview || summerPreview || laterPreview || !savedScenes.includes(scene)) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ scene, x: hero.x, y: hero.y, boatX, springIndex, summerIndex,
      chapterIndex, chapterStage, stoneX, chapterLeaves: [...chapterLeaves],
      collected: [...collected], springCollected: [...springCollected], summerCollected: [...summerCollected] })); } catch { /* Private mode can disable storage. */ }
  }
  function chooseOption(button) {
    if (!button || button.disabled) return;
    selectedOption = button;
    selectedAt = performance.now();
    if (!button.classList.contains('selected')) menuButtons.forEach(option => option.classList.toggle('selected', option === button));
  }
  function activateOption(button) {
    if (scene !== 'menu' || !button || button.disabled) return;
    if (button.dataset.action === 'new') {
      if (!springPreview && !summerPreview && !laterPreview) try { localStorage.removeItem(SAVE_KEY); } catch { /* Optional storage. */ }
      setScene('loading');
      progress = 0;
    } else if (button.dataset.action === 'continue') {
      const save = readSave();
      if (!save) return;
      if (laterScenes.includes(save.scene)) {
        chapterIndex = save.chapterIndex;
        chapterStage = save.chapterStage;
        chapterLeaves.clear();
        if (Array.isArray(save.chapterLeaves)) {
          const validLeaves = laterLeafIds();
          save.chapterLeaves.filter(id => validLeaves.includes(id)).forEach(id => chapterLeaves.add(id));
        }
      }
      if (save.scene === 'spring-playing') springIndex = save.springIndex;
      if (save.scene === 'summer-playing') {
        summerIndex = save.summerIndex;
        summerCollected.clear();
        if (Array.isArray(save.summerCollected)) {
          save.summerCollected.filter(id => summer.leafIds.includes(id)).forEach(id => summerCollected.add(id));
        } else {
          // Older saves could reach a later panel before leaves were added.
          for (const id of summer.leafIds) if (Number(id.split(':')[0]) < summerIndex) summerCollected.add(id);
        }
      }
      if (save.scene === 'spring-playing') {
        springCollected.clear();
        if (Array.isArray(save.springCollected)) for (const id of save.springCollected) {
          if (spring.leafIds.includes(id)) springCollected.add(id);
        }
      }
      setScene(save.scene, save.scene === 'summer-boat' ? save.boatX : save.x, save.y, save.stoneX);
      if (save.scene === 'playing') {
        hero.x = Math.max(30, Math.min(level.width - 30, save.x));
        save.collected.filter(i => Number.isInteger(i) && i >= 0 && i < level.embers.length).forEach(i => collected.add(i));
        updateCount();
        cameraX = Math.max(0, hero.x - width / (height / 800) * .395);
        saveGame();
      }
    } else {
      stopCamera(); ring.reset(); setScene('portal');
    }
  }
  menuButtons.forEach(button => {
    button.addEventListener('pointerenter', () => chooseOption(button));
    button.addEventListener('focus', () => chooseOption(button));
    button.onclick = () => activateOption(button);
  });

  function resize() {
    width = Math.max(1, innerWidth);
    height = Math.max(1, innerHeight);
    // Bound the fill rate on high-DPI/4K displays instead of rendering 8M pixels.
    const pixelBudget = scene.startsWith('spring-') || summerScenes.includes(scene) ? 1600000 : 2400000;
    const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(pixelBudget / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const key of Object.keys(cached)) delete cached[key];
  }
  resize();
  addEventListener('resize', resize);

  function setScene(next, resumeX, resumeY, resumeStoneX) {
    if (scene === 'portal' && next === 'menu') audio.setMusic(true);
    else if (next === 'portal') audio.setMusic(false);
    const usedLowerBudget = scene.startsWith('spring-') || summerScenes.includes(scene);
    scene = next;
    if (usedLowerBudget !== (next.startsWith('spring-') || summerScenes.includes(next))) resize();
    sceneAge = 0;
    footstepDistance = 0;
    fade = ['loading', 'summer-board'].includes(next) ? 0 : 1;
    keys.clear();
    handDirection = 0;
    fistPush.reset();
    movement = 0; hoverCandidate = null;
    game.dataset.scene = next;
    $('#clap-control').hidden = !canClapIn(next);
    if (!canClapIn(next)) stopClapListening();
    summerBlend = null;
    for (const name of ['portal', 'menu', 'loading', 'title', 'story', 'tutorial', 'mission', 'ending', 'spring-intro', 'summer-intro', 'later-intro']) {
      $('#' + name).hidden = name !== next;
    }
    $('#next').hidden = !['story', 'tutorial', 'mission'].includes(next);
    const aboard = next === 'summer-boat';
    $('#camera').hidden = ['loading', 'title', 'ending', 'summer-board'].includes(next);
    $('#count').hidden = !playableScenes.includes(next);
    $('#touch').hidden = !playableScenes.includes(next) && !aboard;
    $('#boat-hint').hidden = !aboard;
    const phone = $('#summer-phone');
    phone.hidden = !['summer-intro', 'summer-playing', 'summer-boat'].includes(next);
    $('#summer-phone-help').textContent = aboard ? '手机可用屏幕上的左右方向键划船。' : '手机可用屏幕上的方向键行走，向上箭头跳跃。';
    phone.setAttribute('aria-expanded', 'false');
    $('#summer-phone-help').hidden = true;
    if (!summerScenes.includes(next)) game.classList.remove('show-summer-touch');
    $('#spring-stage-title').hidden = true;
    if (next === 'spring-intro') {
      $('#spring-intro').classList.remove('text-visible');
      springIndex = 0;
      springCollected.clear();
    }
    if (next === 'spring-playing') {
      const tile = spring.tiles[springIndex];
      const [startX, startY] = tile.stage.start;
      const x = Number.isFinite(resumeX) && spring.tileIndex(resumeX) === springIndex ? resumeX : tile.x + startX;
      const surfaces = spring.world.surfaces.filter(([left, right]) => x >= left && x <= right)
        .map(([left, right, from, to]) => from + (to - from) * (x - left) / (right - left));
      const y = surfaces.length ? Math.max(...surfaces) : tile.y + startY;
      Object.assign(hero, { x: surfaces.length ? x : tile.x + startX, y, vy: 0, grounded: true, face: 1 });
      springCamera = springCameraTarget(spring.viewport(width, height));
      companion.x=hero.x-45; companion.y=hero.y;
      updateCount();
      game.dataset.springStage=String(springIndex+1);
    }
    if (next === 'summer-intro') {
      summerIndex = 0;
      summerCollected.clear();
      loadSummer();
    }
    if (next === 'summer-playing') {
      loadSummer();
      placeSummerPlayer(resumeX, resumeY);
      updateCount();
    }
    if (aboard) {
      loadSummer();
      boatX = Number.isFinite(resumeX) ? Math.max(summer.boat.start - 125, Math.min(summer.boat.end, resumeX)) : summer.boat.start;
      boatSpeed = 0;
      boatFacing = 1;
      boatArrival = 0;
      game.dataset.boatX = boatX.toFixed(1);
    }
    if (laterScenes.includes(next)) {
      loadChapter(chapterIndex);
      chapterBlend = null;
      game.dataset.chapter = chapterIndex ? 'last' : 'autumn';
      game.dataset.chapterStage = String(chapterStage + 1);
      if (next === 'later-intro') {
        const [heading, title, line] = later.chapters[chapterIndex].text;
        $('#later-intro').dataset.chapter = String(chapterIndex);
        $('#later-chapter').textContent = heading;
        $('#later-title').textContent = title;
        $('#later-line').textContent = line;
      } else {
        const stone = currentStone();
        stoneX = stone && Number.isFinite(resumeStoneX) ? Math.max(stone.x, Math.min(stone.maxX, resumeStoneX)) : stone?.x;
        placeChapterPlayer(resumeX, resumeY);
        updateCount();
      }
    }
    $('#finger-light').hidden = true;
    $('#second-light').hidden = true;
    ring.release(); storyGesture.reset(); menuPinch.reset(); pinchTarget = null;
    pointer = null; displayedPointer = null;
    particles.length = 0;
    selectedOption = null;
    menuButtons.forEach(option => option.classList.remove('selected'));
    if (next === 'menu') {
      const resume = $('[data-action="continue"]');
      resume.disabled = !readSave();
      resume.title = resume.disabled ? '暂无存档' : '继续上次的旅程';
    }
    if (next === 'playing') {
      Object.assign(hero, { x: 450, y: level.ground, vy: 0, grounded: true, face: 1 });
      cameraX = 0;
      collected.clear();
      companion.x = hero.x - 55; companion.y = hero.y;
      updateCount();
    }
    if (next === 'ending') {
      stopCamera();
      $('#ending').classList.remove('text-visible');
      $('#restart').hidden = true;
    }
    saveGame();
  }

  function advance() {
    if (sceneAge < .65) return;
    if (scene === 'portal' || scene === 'menu') return;
    if (scene === 'title') setScene('story');
    else if (scene === 'story') setScene('tutorial');
    else if (scene === 'tutorial') setScene('mission');
    else if (scene === 'mission') setScene('playing');
  }
  $('#next').onclick = advance;
  $('#restart').onclick = () => setScene('playing');
  $('#summer-phone').onclick = () => {
    const help = $('#summer-phone-help');
    help.hidden = !help.hidden;
    $('#summer-phone').setAttribute('aria-expanded', String(!help.hidden));
    game.classList.toggle('show-summer-touch', !help.hidden);
  };
  canvas.addEventListener('click', advance);
  $('#portal-key').onclick = () => setScene('menu');

  function shape(c, points, fill) {
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }

  const characterAtlases = {};
  function characterAtlas() {
    const image = backgrounds.characters;
    if (!image) return null;
    const season = scene === 'later-playing' ? (chapterIndex ? 'summer' : 'autumn') :
      scene === 'spring-playing' ? 'spring' : summerScenes.includes(scene) ? 'summer' : 'winter';
    if (!characterAtlases[season]) {
      const atlas = document.createElement('canvas');
      atlas.width = image.width;
      atlas.height = image.height;
      const paint = atlas.getContext('2d');
      paint.filter = {
        spring: 'sepia(.26) hue-rotate(15deg) saturate(.78)',
        autumn: 'sepia(.38) saturate(1.12) brightness(.94)',
        summer: 'grayscale(1) sepia(.76) hue-rotate(163deg) saturate(1.32) brightness(.87) contrast(.91)',
        winter: 'grayscale(1)'
      }[season];
      paint.drawImage(image, 0, 0);
      characterAtlases[season] = atlas;
    }
    return characterAtlases[season];
  }

  function drawTraveler(c, x, y, scale, moving, facing, light = false) {
    const image = characterAtlas();
    if (image) {
      const pose = moving ? 1 : 0;
      const frames = [[175, 58, 335, 571], [647, 67, 410, 562]];
      const [sx, sy, sw, sh] = frames[pose];
      const h = 92 * scale;
      const w = h * sw / sh;
      c.save(); c.translate(x, y); c.scale(facing, 1);
      const bob = moving && !reducedMotion ? Math.sin(characterStride / 8) * 1.2 : 0;
      c.translate(0, bob);
      if (moving && !reducedMotion) {
        // Animate a single aligned pose continuously; never alternate idle/walk
        // silhouettes every few frames (the cause of the visible stutter).
        const unit = h / sh, phase = characterStride / 27;
        for (const [lx, lw, sign] of [[780, 150, 1], [930, 127, -1]]) {
          c.save();
          const hipX = -w * .64 + (lx + lw * .5 - sx) * unit;
          c.translate(hipX, -h + 400 * unit);
          c.rotate(Math.sin(phase) * .22 * sign);
          c.drawImage(image, lx, 467, lw, 162, -lw * unit * .5, 0, lw * unit, 162 * unit);
          c.restore();
        }
        c.drawImage(image, sx, sy, sw, 410, -w * .64, -h, w, 410 * unit);
      } else c.drawImage(image, sx, sy, sw, sh, -w * .64, -h, w, h);
      c.restore();
      return;
    }
    c.save();
    c.translate(x, y);
    c.scale(scale * facing, scale);
    const swing = moving ? Math.sin(time * 10) : 0;
    const bob = moving ? Math.abs(Math.sin(time * 10)) * 1.3 : 0;
    c.translate(0, -bob);
    const dark = light ? '#b9b9b9' : '#25252a';
    c.strokeStyle = dark;
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-4, -16); c.lineTo(-6 - swing * 5, -2); c.lineTo(-2 - swing * 5, 0);
    c.moveTo(3, -16); c.lineTo(7 + swing * 5, -2); c.lineTo(11 + swing * 5, -1);
    c.stroke();
    // Coat and scarf follow the same silhouette as the reference traveler.
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(0, -62);
    c.bezierCurveTo(-8, -52, -12, -29, -22 - swing * 1.5, -18);
    c.quadraticCurveTo(-9, -9, 13, -16);
    c.quadraticCurveTo(8, -37, 4, -60);
    c.fill();
    c.strokeStyle = light ? '#e2e2e2' : '#626269';
    c.lineWidth = .7;
    c.beginPath(); c.moveTo(0, -53); c.quadraticCurveTo(-4, -29, -13, -18); c.stroke();
    c.fillStyle = '#efefeb';
    c.beginPath();
    c.moveTo(-1, -61);
    c.bezierCurveTo(-14, -58, -23, -55, -40, -64 + Math.sin(time * 3) * 3);
    c.bezierCurveTo(-30, -52, -13, -48, 3, -57);
    c.fill();
    // White hair, a small face, and uneven hair ends rather than a circle.
    c.fillStyle = '#dddeda';
    c.beginPath(); c.ellipse(3, -66, 5.5, 7, .1, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f0f0ec';
    c.beginPath();
    c.moveTo(-7, -65); c.bezierCurveTo(-10, -77, 8, -83, 11, -70);
    c.lineTo(15, -66); c.lineTo(8, -67); c.lineTo(5, -63);
    c.lineTo(3, -69); c.lineTo(-1, -63); c.lineTo(-2, -68); c.lineTo(-7, -62);
    c.fill();
    c.restore();
  }

  function drawCat(c, x, y, moving = true, facing = 1, scale = 1) {
    const image = characterAtlas();
    const phase = characterStride / 38 * Math.PI * 2;
    if (image) {
      const frame = !moving ? 0 : reducedMotion || Math.cos(phase) < 0 ? 1 : 2;
      const [sx, sy, sw, sh, anchor] = [
        [235, 643, 270, 244, .61], [700, 631, 320, 258, .57], [1185, 628, 350, 261, .57]
      ][frame];
      const h = 35 * scale, w = h * sw / sh;
      c.save(); c.translate(x, y); c.scale(facing, 1);
      const lift = moving && !reducedMotion ? Math.abs(Math.sin(phase)) * 1.2 : 0;
      c.drawImage(image, sx, sy, sw, sh, -w * anchor, -h - lift, w, h);
      c.restore();
      return;
    }
    c.save(); c.translate(x, y);
    c.fillStyle = '#b9b9b9';
    c.beginPath(); c.ellipse(-1, -8, 10, 5, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(9, -14, 5, 0, Math.PI * 2); c.fill();
    shape(c, [[5, -16], [5, -23], [10, -18], [14, -22], [14, -14]], '#b9b9b9');
    c.strokeStyle = '#b9b9b9'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-10, -9); c.bezierCurveTo(-24, -10, -22, -24, -17, -23);
    for (let i = 0; moving && i < 4; i++) {
      const step = Math.sin(phase + i * Math.PI);
      c.moveTo(i * 4 - 7, -6); c.lineTo(i * 4 - 7 + step * 3, -1 - Math.max(0, step) * 2);
    }
    c.stroke(); c.restore();
  }

  function drawLoading(dt) {
    const target = assetsReady ? 1 : .9;
    progress += (target - progress) * (1 - Math.exp(-dt * 2.1));
    if (assetsReady && progress > .995) progress = 1;
    $('#load-fill').style.width = `${progress * 100}%`;
    $('#walkers').style.left = `${Math.max(.045, progress) * 100}%`;
    const c = $('#walkers').getContext('2d');
    c.clearRect(0, 0, 240, 130);
    drawTraveler(c, 206, 128, 1.25, true, 1, true);
    drawCat(c, 133, 128);
    if (progress >= 1 && sceneAge > 2.5) setScene('story');
  }

  const random = (seed) => {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  function drawSnow(strength) {
    if (reducedMotion) return;
    ctx.save();
    for (let i = 0; i < (strength > 1 ? 80 : 30); i++) {
      const depth = .3 + random(i + 7);
      const gust = 1 + Math.sin(time * .4) * .25;
      const x = ((random(i) * width + time * (50 + depth * 130) * strength * gust) % (width + 80)) - 40;
      const y = ((random(i + 50) * height + time * (14 + depth * 26)) % (height + 40)) - 20;
      ctx.globalAlpha = .12 + depth * .24;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = depth * 1.3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + depth * 9 * strength, y + depth * 4); ctx.stroke();
    }
    ctx.restore();
  }

  function drawWinter() {
    const image = backgrounds.winter;
    if (image) ctx.drawImage(image, 0, 0, width, height);
    drawSnow(1.6);
  }

  function ringGeometry() {
    return { x: width / 2, y: height / 2, radius: Math.min(width, height) * .27 };
  }
  function drawRing(x, y, radius, angle) {
    const image = backgrounds.ring;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    if (image) {
      // Crop only the ring from the supplied black plate; keep its original lights.
      ctx.drawImage(image, image.width * .34, image.height * .205,
        image.width * .32, image.height * .57, -radius * 1.06, -radius * 1.06, radius * 2.12, radius * 2.12);
    } else {
      ctx.strokeStyle = '#888'; ctx.lineWidth = 1;
      for (const factor of [1, .96, .82, .72]) {
        ctx.beginPath(); ctx.arc(0, 0, radius * factor, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawPortal() {
    const { x, y, radius } = ringGeometry();
    drawRing(x, y, radius, displayRing);
    const measured = Math.round(Math.min(1, ring.rotation / (Math.PI * 2)) * 100);
    if (measured !== lastDrawnRingProgress) { game.dataset.ringProgress = String(measured / 100); lastDrawnRingProgress = measured; }
  }

  function drawEnding() {
    const progress = reducedMotion ? 1 : Math.min(1, sceneAge / 2.7);
    const turn = progress * progress * (3 - 2 * progress);
    const { x, y } = ringGeometry();
    const radius = Math.min(width, height) * (.23 + .08 * (1 - turn));
    drawRing(x, y, radius, -turn * 2 * Math.PI);
    if (progress === 1 && !$('#ending').classList.contains('text-visible')) {
      $('#ending').classList.add('text-visible');
      $('#restart').hidden = false;
    }
    if (sceneAge >= (reducedMotion ? 0 : 2.7) + 5) setScene('menu');
  }
  function drawMenu() {
    const image = backgrounds.menu;
    if (!image) return;
    if (!cached.menu) {
      const plate = document.createElement('canvas'); plate.width = width; plate.height = height;
      const scale = Math.max(width / image.width, height / image.height);
      const w = image.width * scale, h = image.height * scale;
      plate.getContext('2d').drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
      cached.menu = plate;
    }
    ctx.drawImage(cached.menu, 0, 0, width, height);
    // The light is clipped to the sky above the original mountain silhouette.
    const scale = Math.max(width / image.width, height / image.height);
    const ox = (width - image.width * scale) / 2, oy = (height - image.height * scale) / 2;
    const rise = reducedMotion ? 1 : Math.min(1, sceneAge / 15);
    const ease = Math.sin(rise * Math.PI / 2);
    const px = n => ox + image.width * scale * n;
    const py = n => oy + image.height * scale * n;
    ctx.save(); ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(width, 0); ctx.lineTo(width, py(.44));
    for (const [x, y] of [[1,.44],[.88,.30],[.80,.22],[.70,.31],[.61,.27],[.53,.14],[.51,.17],[.484,.14],[.40,.29],[.30,.37],[.18,.29],[0,.38]]) ctx.lineTo(px(x),py(y));
    ctx.closePath(); ctx.clip();
    const sunX = px(.515), sunY = py(.21 - ease * .117), radius = image.height * scale * .043;
    const halo = ctx.createRadialGradient(sunX,sunY,0,sunX,sunY,radius*4);
    halo.addColorStop(0,'#ffffffbb'); halo.addColorStop(.35,'#fff9e873'); halo.addColorStop(1,'#fff9e800');
    ctx.fillStyle=halo; ctx.fillRect(sunX-radius*4,sunY-radius*4,radius*8,radius*8);
    ctx.fillStyle='#fffff0'; ctx.globalAlpha=.65; ctx.beginPath(); ctx.arc(sunX,sunY,radius,0,Math.PI*2); ctx.fill(); ctx.restore();
    if (!reducedMotion) {
      drawMenuBirds(px, py, image.height * scale);
      drawMenuScarf(image, ox, oy, scale);
    }
    game.dataset.sunrise = ease.toFixed(3);
  }

  function drawMenuBirds(px, py, skyHeight) {
    ctx.save();
    ctx.strokeStyle = '#475f9e';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const flight = ((sceneAge + 4 + i * 1.6) * (.028 + i * .001)) % 1;
      const x = px(-.09 + flight * 1.18);
      const y = py(.145 + (i % 3) * .035 - flight * .057 + Math.sin(flight * 8 + i) * .013);
      const wing = skyHeight * (.004 + (i % 3) * .0008);
      const flap = Math.sin(sceneAge * (8 + i * .55) + i * 1.3);
      ctx.globalAlpha = .44 + i % 3 * .06;
      ctx.lineWidth = wing * .28;
      ctx.beginPath();
      ctx.moveTo(x - wing, y - flap * wing * .78);
      ctx.quadraticCurveTo(x - wing * .56, y - wing * .28, x, y);
      ctx.quadraticCurveTo(x + wing * .46, y - wing * .4, x + wing, y - flap * wing);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMenuScarf(image, ox, oy, scale) {
    // Warp only the painted tails of the scarf. The collar stays fixed.
    const left = 822, top = 661, bandHeight = 22, strip = 3, strips = 17;
    const gust = Math.sin(sceneAge * 2.6) * 2.3 + Math.sin(sceneAge * 4.1) * .9;
    for (let i = 0; i < strips; i++) {
      const t = i / (strips - 1);
      const bend = Math.sin(t * Math.PI) * t * (gust * 2 + Math.sin(sceneAge * 3.4 - t * 5) * 3.1);
      const sx = left + i * strip;
      const x = ox + sx * scale, y = oy + top * scale;
      ctx.drawImage(image, sx, top, strip, bandHeight, x, y, strip * scale, (bandHeight + bend) * scale);
      ctx.drawImage(image, sx, top + bandHeight, strip, bandHeight,
        x, y + (bandHeight + bend) * scale, strip * scale, (bandHeight - bend) * scale);
    }
  }
  function moveLight(element, x, y) {
    element.hidden = false;
    element.style.transform = `translate(${x}px, ${y}px)`;
  }
  function pointAt(x, y, now, turnRing) {
    if (!stream) moveLight($('#finger-light'), x, y);
    if (scene === 'portal' && turnRing) {
      const center = ringGeometry();
      ring.move(x, y, center.x, center.y, center.radius, now);
    } else if (scene === 'menu') {
      const target = menuButtons.find(button => {
        if (button.disabled) return false;
        const rect = button.getBoundingClientRect();
        return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
      });
      if (target && stream) {
        if (hoverCandidate !== target) { hoverCandidate = target; hoverSince = now; selectedOption = null; menuButtons.forEach(b=>b.classList.remove('selected')); }
        if (now - hoverSince >= 220) chooseOption(target);
      } else if (target) chooseOption(target);
      else if (stream) {
        hoverCandidate = null;
        if (selectedOption) {
          selectedOption.classList.remove('selected');
          selectedOption = null;
        }
      }
      else if (now - selectedAt > 1000) {
        selectedOption = null;
        menuButtons.forEach(button => button.classList.remove('selected'));
      }
    }
  }
  function updateCount() {
    const inSpring = scene === 'spring-playing';
    const inSummer = scene === 'summer-playing';
    const inLater = scene === 'later-playing';
    const leaves = inLater ? laterLeafIds() : inSummer ? summer.leafIds : inSpring ? spring.leafIds : level.embers.map((_, index) => index);
    const picked = inLater ? chapterLeaves : inSummer ? summerCollected : inSpring ? springCollected : collected;
    $('#count').innerHTML = `<span class="leaf-total">${picked.size} / ${leaves.length}</span><span class="leaf-slots" aria-hidden="true">${leaves.map(id => `<i class="${picked.has(id) ? 'found' : ''}"></i>`).join('')}</span>`;
  }
  function collectibleBurst(x, y) {
    audio.leaf();
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2;
      particles.push({ x, y, vx: Math.cos(a) * 34, vy: Math.sin(a) * 25 - 25, age: 0 });
    }
    $('#count').classList.remove('collected');
    void $('#count').offsetWidth;
    $('#count').classList.add('collected');
  }
  game.addEventListener('pointermove', event => {
    if (!['portal', 'menu'].includes(scene) || stream) return;
    pointAt(event.clientX, event.clientY, performance.now(), draggingRing);
  });
  game.addEventListener('pointerleave', () => { $('#finger-light').hidden = true; ring.release(); });

  function drawEmber(x, y, seed) {
    y += Math.sin(time * 2 + seed) * 3;
    ctx.save();
    if (!cached.leafGlow) {
      const glowCanvas = document.createElement('canvas'); glowCanvas.width = glowCanvas.height = 64;
      const gc = glowCanvas.getContext('2d');
      const glow = gc.createRadialGradient(32, 32, 2, 32, 32, 32);
      glow.addColorStop(0, '#ffffff99'); glow.addColorStop(1, '#ffffff00');
      gc.fillStyle = glow; gc.fillRect(0, 0, 64, 64); cached.leafGlow = glowCanvas;
    }
    ctx.drawImage(cached.leafGlow, x - 32, y - 32);
    ctx.translate(x, y); ctx.rotate(Math.sin(time + seed) * .15);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, 11);
    ctx.bezierCurveTo(-17, -1, -9, -12, 10, -15);
    ctx.bezierCurveTo(15, -1, 11, 7, -2, 11);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, 16); ctx.quadraticCurveTo(0, -1, 8, -11); ctx.stroke();
    ctx.restore();
  }

  function drawForestTiles(plate, tile, offset, view) {
    const first = Math.floor(offset / tile);
    const last = Math.floor((offset + view) / tile);
    for (let i = first; i <= last; i++) {
      const x = i * tile - offset;
      ctx.save();
      if (i % 2) { ctx.translate(x + tile, 0); ctx.scale(-1, 1); }
      else ctx.translate(x, 0);
      ctx.drawImage(plate, 0, 0, tile + 1, 800);
      ctx.restore();
    }
  }

  function prepareForestForeground(plate) {
    const front = document.createElement('canvas');
    front.width = plate.width;
    front.height = plate.height;
    const paint = front.getContext('2d');
    // Trace the original foreground stones in artwork coordinates.
    paint.save();
    paint.scale(front.width / 900, front.height / 593);
    paint.beginPath();
    paint.moveTo(0, 449);
    paint.bezierCurveTo(20, 447, 33, 451, 43, 458);
    paint.bezierCurveTo(53, 465, 58, 488, 56, 521);
    paint.bezierCurveTo(119, 510, 174, 536, 195, 593);
    paint.lineTo(0, 593);
    paint.closePath();
    paint.moveTo(900, 488);
    paint.bezierCurveTo(853, 483, 808, 492, 773, 501);
    paint.bezierCurveTo(739, 510, 725, 530, 698, 550);
    paint.bezierCurveTo(779, 547, 851, 519, 900, 509);
    paint.closePath();
    paint.clip();
    paint.drawImage(plate, 0, 0, 900, 593);
    paint.restore();
    return front;
  }

  function drawForest() {
    const scale = height / 800;
    const view = width / scale;
    const tile = Math.max(1215, view);
    ctx.save(); ctx.scale(scale, scale);
    const image = backgrounds.forest;
    // Mirrored adjoining plates keep the bank continuous and prevent hard seams.
    const offset = scene === 'playing' ? cameraX : 0;
    if (image) {
      if (!cached.forest) {
        const plate = document.createElement('canvas'); plate.width = Math.ceil(tile); plate.height = 800;
        plate.getContext('2d').drawImage(image, 0, 0, plate.width, 800);
        cached.forest = plate;
        cached.forestForeground = prepareForestForeground(plate);
      }
      drawForestTiles(cached.forest, tile, offset, view);
    }
    if (scene === 'playing') {
      ctx.save();
      ctx.translate(-cameraX, 0);
      level.embers.forEach((ember, index) => {
        if (ember.x < cameraX - 40 || ember.x > cameraX + view + 40) return;
        if (!collected.has(index)) drawEmber(ember.x, ember.y, index);
      });
      drawTraveler(ctx, hero.x, hero.y, 1.15, Math.abs(movement) > .02, hero.face);
      drawCat(ctx, companion.x, companion.y, companionIsMoving(), hero.face, 1.1);
      for (const particle of particles) {
        ctx.globalAlpha = Math.max(0, 1 - particle.age / .7);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(particle.x, particle.y, 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      if (image) drawForestTiles(cached.forestForeground, tile, offset, view);
    }
    ctx.restore();
    drawSnow(.5);
  }

  function direction() {
    const keyboard = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) -
      (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    return keyboard || handDirection;
  }

  function companionIsMoving() {
    return !hero.grounded || Math.abs(movement) > .02;
  }

  function updateCompanion(dt, distance) {
    const target = hero.x - hero.face * distance;
    const moving = companionIsMoving();
    companion.x += (target - companion.x) * (1 - Math.exp(-dt * (moving ? 4 : 12)));
    if (!moving && Math.abs(companion.x - target) < 1) companion.x = target;
    companion.y += (hero.y - companion.y) * (1 - Math.exp(-dt * 7));
    if (!moving && Math.abs(companion.y - hero.y) < 1) companion.y = hero.y;
  }

  function playFootsteps(startX, wasGrounded, surface, spacing) {
    if (!hero.grounded) { footstepDistance = 0; return; }
    if (!wasGrounded) { audio.step(surface, true); footstepDistance = 0; return; }
    footstepDistance += Math.abs(hero.x - startX);
    if (footstepDistance >= spacing) {
      audio.step(surface, false);
      footstepDistance -= spacing;
    }
  }

  function update(dt) {
    if (scene !== 'playing') return;
    const move = direction();
    if (move) hero.face = move;
    movement += (move - movement) * (1 - Math.exp(-dt * 16));
    if (Math.abs(movement) < .005) movement = 0;
    const { x, grounded } = hero;
    step(hero, movement, dt);
    playFootsteps(x, grounded, 'snow', 88);
    level.embers.forEach((ember, index) => {
      if (!collected.has(index) && Math.hypot(hero.x - ember.x, hero.y - 42 - ember.y) < 48) {
        collected.add(index);
        updateCount(); collectibleBurst(ember.x, ember.y);
      }
    });
    const visible = width / (height / 800);
    const target = Math.max(0, Math.min(level.width - visible, hero.x - visible * .395));
    cameraX += (target - cameraX) * Math.min(1, dt * 5);
    if (collected.size === 10 && hero.x > 4900) setScene('spring-intro');
    // These DOM values allow QA to read actual game state without changing it.
    updateCompanion(dt, 55);
    characterStride += Math.abs(movement) * level.speed * dt;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.age > .7) particles.splice(i, 1);
    }
    if (time - lastDiagnostics > .15) {
      game.dataset.playerX = hero.x.toFixed(1); game.dataset.playerY = hero.y.toFixed(1);
      game.dataset.collected = String(collected.size); lastDiagnostics = time;
    }
    if (time - lastSave > 2) { saveGame(); lastSave = time; }
  }

  function drawSpringIntro(image) {
    if (!image) return;
    const scale = Math.max(width / image.width, height / image.height);
    const w = image.width * scale, h = image.height * scale;
    const x = (width - w) / 2, y = (height - h) / 2;
    ctx.drawImage(image, x, y, w, h);
    if (!reducedMotion) globalThis.FifthSeasonSpringFoliage.drawPlants(ctx, image, 'spring1', x, y, w, h, time);
  }

  function springCameraTarget(view) {
    const tile = spring.tiles[spring.tileIndex(hero.x)];
    return {
      x: Math.max(0, Math.min(spring.world.width - view.width, hero.x - view.width * .39)),
      y: Math.max(tile.y - 140, hero.y - view.height * .83)
    };
  }
  function updateSpring(dt, view) {
    const move=direction();
    if(!spring.tiles.every(tile => backgrounds[tile.stage.image]))return;
    if(move)hero.face=move;
    movement+=(move-movement)*(1-Math.exp(-dt*16));
    if (Math.abs(movement) < .005) movement = 0;
    const { x: startX, grounded } = hero;
    spring.step(hero,movement,dt,spring.world);
    playFootsteps(startX, grounded, 'grass', 88);
    springIndex = spring.tileIndex(hero.x);
    const tile = spring.tiles[springIndex];
    characterStride+=Math.abs(movement)*220*dt;
    updateCompanion(dt, 45);
    if(hero.y>tile.y+950) {
      const [x,y] = tile.stage.start;
      Object.assign(hero,{x:tile.x+x,y:tile.y+y,vy:0,grounded:true});
      companion.x=hero.x-45;companion.y=hero.y;
    }
    spring.worldLeaves.forEach(({x, y, id}) => {
      if (springCollected.has(id) || Math.hypot(hero.x - x, hero.y - 42 - y) >= 48) return;
      springCollected.add(id);
      updateCount();
      audio.leaf();
      saveGame();
    });
    const target = springCameraTarget(view);
    springCamera.x += (target.x - springCamera.x) * (1 - Math.exp(-dt * 5));
    springCamera.y += (target.y - springCamera.y) * (1 - Math.exp(-dt * 3));
    if (hero.x > spring.world.width - 700) loadSummer();
    if (hero.x > spring.world.width - 50) setScene('summer-intro');
    if(time-lastSave>2){saveGame();lastSave=time;}
    if (time - lastDiagnostics > .15) {
      game.dataset.playerX = hero.x.toFixed(1);
      game.dataset.playerY = hero.y.toFixed(1);
      lastDiagnostics = time;
    }
  }
  function drawSpring(view) {
    const art = globalThis.FifthSeasonSpringFoliage;
    const left = springCamera.x, right = left + view.width;
    ctx.fillStyle = '#606941';
    ctx.fillRect(0, 0, width, height);
    ctx.save(); ctx.scale(view.scale, view.scale);
    ctx.translate(-springCamera.x,-springCamera.y);
    for (const tile of spring.tiles) {
      if (tile.x + spring.tileWidth < left || tile.x > right) continue;
      const image = backgrounds[tile.stage.image];
      if(!image)continue;
      art.drawLandscape(ctx, image, tile, spring.tileWidth, spring.tileHeight, time, reducedMotion, spring.overlap, left, right);
    }
    spring.worldLeaves.forEach(({x,y,id},i)=>{
      if (x >= left - 40 && x <= right + 40 && !springCollected.has(id)) drawEmber(x,y,i);
    });
    drawTraveler(ctx,hero.x,hero.y,1.05,Math.abs(movement)>.02,hero.face);
    drawCat(ctx,companion.x,companion.y,companionIsMoving(),hero.face,1.1);
    ctx.restore();
    art.drawLight(ctx,width,height,reducedMotion ? 0 : time);
    $('#spring-stage-title').hidden=!(springIndex===2&&sceneAge>=5);
  }
  function placeSummerPlayer(x, y) {
    summer.place(hero, summer.stages[summerIndex], x, Number.isFinite(y) ? y : undefined);
    hero.face = 1;
    summerJumpBuffer = 0;
    summerGroundGrace = 0;
    footstepDistance = 0;
    companion.x = hero.x - 33;
    companion.y = hero.y;
    summerFocus = { x: hero.x, y: hero.y };
    game.dataset.summerStage = String(summerIndex + 2);
  }

  function updateSummer(dt) {
    if (!summerImage(summerIndex + 1)) return;
    const stage = summer.stages[summerIndex];
    const stepDirection = direction();
    if (stepDirection) hero.face = stepDirection;
    movement += (stepDirection - movement) * (1 - Math.exp(-dt * 16));
    if (Math.abs(movement) < .005) movement = 0;
    summerGroundGrace = hero.grounded ? .11 : Math.max(0, summerGroundGrace - dt);
    if (summerJumpBuffer > 0 && summerGroundGrace > 0) {
      hero.vy = summer.jumpVelocity;
      hero.grounded = false;
      summerJumpBuffer = 0;
      summerGroundGrace = 0;
    } else summerJumpBuffer = Math.max(0, summerJumpBuffer - dt);
    const { x: startX, grounded } = hero;
    spring.step(hero, movement, dt, stage);
    playFootsteps(startX, grounded, 'grass', 64);
    characterStride += Math.abs(movement) * stage.speed * dt;
    updateCompanion(dt, 33);
    const ground = summer.groundAt(stage, companion.x, hero.y);
    if (hero.grounded && ground !== undefined && Math.abs(ground - hero.y) < 24) {
      companion.y += (ground - companion.y) * Math.min(1, dt * 14);
    }
    if (hero.y > summer.height - 20) placeSummerPlayer();
    for (const [index, [x, y]] of stage.leaves.entries()) {
      const id = summer.leafId(summerIndex, index);
      if (summerCollected.has(id) || Math.hypot(hero.x - x, hero.y - 24 - y) > 37) continue;
      summerCollected.add(id);
      updateCount();
      collectibleBurst(x, y);
      saveGame();
    }
    for (const particle of particles) {
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
    }
    while (particles[0]?.age > .7) particles.shift();
    const cameraEase = 1 - Math.exp(-dt * 6);
    summerFocus.x += (hero.x - summerFocus.x) * cameraEase;
    summerFocus.y += (hero.y - summerFocus.y) * cameraEase;
    const hasStageLeaves = stage.leaves.every((_, index) => summerCollected.has(summer.leafId(summerIndex, index)));
    if (hero.grounded && hero.x >= stage.exit && hasStageLeaves) nextSummerStage();
    if (summerBlend) {
      summerBlend.remaining -= dt;
      if (summerBlend.remaining <= 0) summerBlend = null;
    }
    if (time - lastSave > 2) { saveGame(); lastSave = time; }
  }

  function nextSummerStage() {
    if (!summerImage(summerIndex + 2) && !(summerIndex === summer.stages.length - 1 && summerImage(5))) return;
    if (summerIndex === summer.stages.length - 1) setScene('summer-board');
    else {
      summerBlend = { index: summerIndex, focus: summerFocus, remaining: .65 };
      particles.length = 0;
      summerIndex++;
      placeSummerPlayer();
      saveGame();
    }
  }

  function drawSummerImage(image, stars, focus = summer.width / 2, zoom = 1, drawScene, focusY) {
    if (!image) return;
    const scale = Math.max(width / summer.width, height / summer.height) * zoom;
    const x = Math.max(width - summer.width * scale, Math.min(0, width * .48 - focus * scale));
    const minY = height - summer.height * scale;
    const y = focusY === undefined ? minY * .6 : Math.max(minY, Math.min(0, height * .72 - focusY * scale));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.drawImage(image, 0, 0);
    summer.drawStars(ctx, stars, time, reducedMotion);
    if (drawScene) drawScene();
    ctx.restore();
  }

  function drawSummerWalk(index, focus, drawActors) {
    const image = summerImage(index + 1);
    if (!image) return;
    const plate = summer.walkingPlate(image, index);
    drawSummerImage(plate, summer.stages[index].stars, focus.x, 1, () => {
      if (!reducedMotion) {
        globalThis.FifthSeasonSpringFoliage.drawPlants(ctx, plate, `summer${index + 2}`, 0, 0, summer.width, summer.height, time);
      }
      for (const [leaf, [x, y]] of summer.stages[index].leaves.entries()) {
        if (!summerCollected.has(summer.leafId(index, leaf))) drawEmber(x, y, leaf);
      }
      if (drawActors) drawSummerPlayer();
    }, focus.y);
  }

  function drawSummerPlayer() {
    const stage = summer.stages[summerIndex];
    for (const [actor, radius] of [[hero, 16], [companion, 11]]) {
      const ground = summer.groundAt(stage, actor.x, actor.y);
      if (ground === undefined || ground < actor.y - 6 || ground > actor.y + 75) continue;
      ctx.save();
      ctx.globalAlpha *= Math.max(0, .6 - Math.abs(ground - actor.y) / 130);
      ctx.fillStyle = '#061733';
      ctx.beginPath(); ctx.ellipse(actor.x, ground + 1, radius, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    drawTraveler(ctx, hero.x, hero.y, .54, Math.abs(movement) > .02, hero.face);
    drawCat(ctx, companion.x, companion.y, companionIsMoving(), hero.face, .59);
    ctx.save();
    ctx.fillStyle = '#c9edff';
    for (const particle of particles) {
      ctx.globalAlpha = Math.max(0, 1 - particle.age / .7);
      ctx.beginPath(); ctx.arc(particle.x, particle.y, 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function renderSummer(dt) {
    if (scene === 'summer-intro') {
      if (!summerImage(0)) sceneAge = 0;
      drawSummerImage(summerImage(0), summer.introStars);
      if (sceneAge > 9 && summerImage(1)) setScene('summer-playing');
    } else if (scene === 'summer-playing') {
      accumulator += dt;
      while (accumulator >= 1 / 120 && scene === 'summer-playing') {
        updateSummer(1 / 120);
        accumulator -= 1 / 120;
      }
      if (scene === 'summer-board') { renderBoarding(); return; }
      if (scene !== 'summer-playing') return;
      drawSummerWalk(summerIndex, summerFocus, true);
      if (summerBlend) {
        ctx.globalAlpha = summerBlend.remaining / .65;
        drawSummerWalk(summerBlend.index, summerBlend.focus);
        ctx.globalAlpha = 1;
      }
    } else if (scene === 'summer-board') renderBoarding();
    else renderBoat(dt);
  }

  function renderBoarding() {
    if (sceneAge < .7) {
      drawSummerWalk(summerIndex, summerFocus, true);
      ctx.fillStyle = `rgba(0,0,0,${sceneAge / .7})`;
      ctx.fillRect(0, 0, width, height);
      return;
    }
    // Once covered, hold pure black until the boat plate is ready.
    const image = summerImage(4) || summerImage(5);
    if (sceneAge >= 1.15 && image) {
      summer.boatPlate(image);
      setScene('summer-boat');
    }
  }

  function renderBoat(dt) {
    const image = summerImage(4) || summerImage(5);
    if (!image) return;
    const { start, end, speed } = summer.boat;
    if (boatX < end) {
      const steer = direction();
      if (steer) boatFacing = steer;
      boatSpeed += (steer * speed - boatSpeed) * (1 - Math.exp(-dt * (steer ? 4 : 8)));
      if (Math.abs(boatSpeed) < .5) boatSpeed = 0;
      boatX = Math.max(start - 125, Math.min(end, boatX + boatSpeed * dt));
    } else {
      boatSpeed = 0;
      boatArrival += dt;
    }
    if (boatSpeed) $('#boat-hint').hidden = true;
    game.dataset.boatX = boatX.toFixed(1);
    const { lake, hull } = summer.boatPlate(image);
    drawSummerImage(lake, summer.boatStars, boatX, 1, () => drawBoat(hull), summer.boat.waterline);
    if (boatArrival > 0) {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(1, boatArrival / 1.2)})`;
      ctx.fillRect(0, 0, width, height);
    }
    if (boatArrival > 1.2) {
      startChapter(0);
    }
  }

  function drawBoat(hull) {
    const bob = reducedMotion ? 0 : Math.sin(time * 2.1) * 2;
    ctx.save();
    ctx.translate(boatX, summer.boat.waterline);
    ctx.fillStyle = '#08265266';
    ctx.beginPath(); ctx.ellipse(0, 4, 94, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (Math.abs(boatSpeed) > 8 && !reducedMotion) {
      ctx.strokeStyle = '#a3e1ff50';
      for (let i = 0; i < 3; i++) {
        const x = -boatFacing * (82 + i * 18 + Math.sin(time * 5 + i) * 6);
        ctx.beginPath(); ctx.ellipse(x, 5 + i * 3, 24 - i * 3, 3, 0, 0, Math.PI); ctx.stroke();
      }
    }
    ctx.translate(0, bob);
    drawTraveler(ctx, 3, -17, .54, false, boatFacing);
    drawCat(ctx, 40, -16, false, boatFacing, .59);
    ctx.drawImage(hull, -103, -29);
    ctx.restore();
  }

  function laterLeafIds() {
    return later.chapters[chapterIndex].stages.flatMap((stage, index) =>
      stage.leaves.map((_, leaf) => summer.leafId(index, leaf)));
  }

  function startChapter(index) {
    chapterIndex = index;
    chapterStage = 0;
    chapterLeaves.clear();
    setScene('later-intro');
  }

  function finishGame() {
    setScene('ending');
    if (!springPreview && !summerPreview && !laterPreview) {
      try { localStorage.removeItem(SAVE_KEY); } catch { /* Optional storage. */ }
    }
  }

  function nextChapterStage() {
    const stages = later.chapters[chapterIndex].stages;
    const next = stages[chapterStage + 1];
    if (next) {
      if (!backgrounds[next.image]) return;
      chapterBlend = { stage: stages[chapterStage], focus: summerFocus, stoneX, mechanismState, remaining: .65 };
      chapterStage++;
      stoneX = currentStone()?.x;
      fistPush.reset();
      game.dataset.chapterStage = String(chapterStage + 1);
      placeChapterPlayer();
      saveGame();
    } else if (chapterIndex === 0) startChapter(1);
    else finishGame();
  }

  function skipChapter() {
    if (scene === 'playing') setScene('spring-intro');
    else if (scene === 'spring-playing') setScene('summer-intro');
    else if (scene === 'summer-playing' || scene === 'summer-boat') startChapter(0);
    else if (scene === 'later-playing') {
      if (chapterIndex === 0) startChapter(1);
      else finishGame();
    }
  }

  function exitToMenu() {
    saveGame();
    setScene('menu');
  }

  function canClapIn(current) {
    return playableScenes.includes(current) || ['story', 'tutorial', 'mission', 'spring-intro',
      'summer-intro', 'summer-board', 'summer-boat', 'later-intro'].includes(current);
  }

  function placeChapterPlayer(x, y) {
    const stage = later.chapters[chapterIndex].stages[chapterStage];
    mechanismState = autumn.create();
    const deck = autumn.surface(stage.mechanism, mechanismState);
    summer.place(hero, deck ? { ...stage, surfaces: [...stage.surfaces, deck] } : stage,
      x, Number.isFinite(y) ? y : undefined);
    treeHandX = null;
    treeShake = 0;
    const stone = stage.stone;
    if (stone && hero.y > stone.y + 3 && hero.x > stoneX - 9 && hero.x < stoneX + stone.width + 9) {
      summer.place(hero, stage, stoneX - 9);
    }
    hero.face = 1;
    summerJumpBuffer = 0;
    summerGroundGrace = 0;
    footstepDistance = 0;
    companion.x = hero.x - 33;
    companion.y = hero.y;
    summerFocus = { x: hero.x, y: hero.y };
  }

  function currentStone() {
    return later.chapters[chapterIndex].stages[chapterStage].stone;
  }

  function atAutumnTree() {
    return scene === 'later-playing' && later.chapters[chapterIndex].stages[chapterStage].mechanism === 'tree' &&
      hero.grounded && Math.abs(hero.x - 650) <= 120;
  }

  function chapterLeaf(stage, index, x, y, blockX = stoneX, state = mechanismState) {
    if (stage.stone && index === 1) return [x + blockX - stage.stone.x, y];
    if (stage.mechanism === 'seesaw' && index === 1) {
      const deck = autumn.surface(stage.mechanism, state);
      return [x, deck[2] + (deck[3] - deck[2]) * (x - deck[0]) / (deck[1] - deck[0]) - 30];
    }
    return [x, y];
  }

  function updateChapter(dt) {
    const chapter = later.chapters[chapterIndex];
    const stage = chapter.stages[chapterStage];
    if (!backgrounds[stage.image]) return;
    const pushing = stage.stone && (fistPush.active || keys.has('ShiftLeft') || keys.has('ShiftRight'));
    const atTree = atAutumnTree();
    const shake = atTree ? (keys.has('KeyQ') ? -1 : keys.has('KeyE') ? 1 :
      time - treeInputAt < .18 ? treeShake : 0) : 0;
    const move = atTree && shake && !keys.has('ArrowRight') && !keys.has('ArrowLeft') ? 0 :
      direction() || (stage.stone && fistPush.active ? 1 : 0);
    if (move) hero.face = move;
    movement += (move - movement) * (1 - Math.exp(-dt * 16));
    if (Math.abs(movement) < .005) movement = 0;
    summerGroundGrace = hero.grounded ? .11 : Math.max(0, summerGroundGrace - dt);
    if (summerJumpBuffer > 0 && summerGroundGrace > 0) {
      hero.vy = later.jumpVelocity;
      hero.grounded = false;
      summerJumpBuffer = summerGroundGrace = 0;
    } else summerJumpBuffer = Math.max(0, summerJumpBuffer - dt);
    const { x, grounded } = hero;
    const stone = stage.stone;
    const board = autumn.advance(stage.mechanism, mechanismState, hero, companion, shake, dt);
    const movingSurface = stone ? [stoneX, stoneX + stone.width, stone.y, stone.y] : board;
    const collisionStage = movingSurface ? { ...stage, surfaces: [...stage.surfaces, movingSurface] } : stage;
    spring.step(hero, movement, dt, collisionStage);
    if (stone) {
      stoneX = later.stepStone(stage, stoneX, hero, x, pushing && move > 0, dt);
      game.dataset.stoneX = stoneX.toFixed(1);
    }
    playFootsteps(x, grounded, chapterIndex ? 'snow' : 'grass', 66);
    characterStride += Math.abs(hero.x - x);
    updateCompanion(dt, 34);
    if (board && hero.grounded && companion.x >= board[0] && companion.x <= board[1]) {
      const deckY = at => board[2] + (board[3] - board[2]) * (at - board[0]) / (board[1] - board[0]);
      if (Math.abs(hero.y - deckY(hero.x)) < 3) companion.y = deckY(companion.x);
    }
    if (stage.mechanism) game.dataset.mechanismMotion =
      (stage.mechanism === 'tree' ? mechanismState.sway : stage.mechanism === 'lift' ? mechanismState.drop : mechanismState.angle).toFixed(3);
    if (hero.y > summer.height + 24) placeChapterPlayer();
    for (const [index, [lx, ly]] of stage.leaves.entries()) {
      const id = summer.leafId(chapterStage, index);
      const [leafX, leafY] = chapterLeaf(stage, index, lx, ly);
      if (chapterLeaves.has(id) || Math.hypot(hero.x - leafX, hero.y - 24 - leafY) > 38) continue;
      chapterLeaves.add(id);
      audio.leaf();
      updateCount();
      saveGame();
    }
    const ease = 1 - Math.exp(-dt * 6);
    summerFocus.x += (hero.x - summerFocus.x) * ease;
    summerFocus.y += (hero.y - summerFocus.y) * ease;
    if (chapterBlend && (chapterBlend.remaining -= dt) <= 0) chapterBlend = null;
    const canExit = stage.leaves.every((_, leaf) => chapterLeaves.has(summer.leafId(chapterStage, leaf)));
    if (hero.grounded && hero.x >= stage.exit && canExit) nextChapterStage();
    if (time - lastSave > 2) { saveGame(); lastSave = time; }
  }

  function drawChapterStage(stage, focus, actors, blockX = stoneX, state = mechanismState) {
    const image = backgrounds[stage.image];
    if (!image) return;
    let plate = chapterPlates.get(image);
    if (!plate) {
      plate = document.createElement('canvas');
      plate.width = summer.width;
      plate.height = summer.height;
      const painter = plate.getContext('2d');
      painter.drawImage(image, 0, 0, summer.width, summer.height);
      for (const [x, y, w, h, sourceX] of stage.patches) {
        summer.featherPatch(painter, image, [x, y, w, h], sourceX, 13);
      }
      if (stage.stone) later.clearStone(painter, image, stage.stone);
      if (stage.mechanism) autumn.clearActors(painter, image, stage.mechanism);
      chapterPlates.set(image, plate);
    }
    drawSummerImage(plate, [], focus.x, 1, () => {
      const stone = stage.stone;
      if (stone) ctx.drawImage(image, stone.x, stone.y, stone.width, stone.height,
        blockX, stone.y, stone.width, stone.height);
      if (stage.mechanism) autumn.draw(ctx, image, plate, stage.mechanism, state);
      if (!actors) return;
      stage.leaves.forEach(([x, y], index) => {
        const [leafX, leafY] = chapterLeaf(stage, index, x, y, blockX, state);
        if (!chapterLeaves.has(summer.leafId(chapterStage, index))) drawEmber(leafX, leafY, index);
      });
      drawTraveler(ctx, hero.x, hero.y, .61, Math.abs(movement) > .02, hero.face);
      drawCat(ctx, companion.x, companion.y, companionIsMoving(), hero.face, .63);
    }, focus.y);
    if (chapterIndex && actors) drawSnow(.32);
  }

  function renderChapter(dt) {
    const chapter = later.chapters[chapterIndex];
    if (scene === 'later-intro') {
      const image = backgrounds[chapter.intro];
      if (!image) sceneAge = 0;
      drawSummerImage(image, []);
      if (chapterIndex && image) drawSnow(.24);
      if (sceneAge > 8 && backgrounds[chapter.stages[0].image]) setScene('later-playing');
      return;
    }
    accumulator += dt;
    while (accumulator >= 1 / 120 && scene === 'later-playing') {
      updateChapter(1 / 120);
      accumulator -= 1 / 120;
    }
    if (scene !== 'later-playing') return;
    drawChapterStage(chapter.stages[chapterStage], summerFocus, true);
    if (chapterBlend) {
      ctx.globalAlpha = chapterBlend.remaining / .65;
      drawChapterStage(chapterBlend.stage, chapterBlend.focus, false, chapterBlend.stoneX, chapterBlend.mechanismState);
      ctx.globalAlpha = 1;
    }
  }

  function jumpCharacter() {
    if (scene === 'summer-playing' || scene === 'later-playing') summerJumpBuffer = .14;
    else if (scene === 'spring-playing') {
      if (hero.grounded) {
        hero.vy = -750;
        hero.grounded = false;
      }
    }
    else if (scene === 'playing') jump(hero);
  }
  function render(now) {
    const renderStart = performance.now();
    const dt = Math.min((now - previousFrame) / 1000 || 0, .06);
    previousFrame = now;
    time += dt;
    sceneAge += dt;
    if (scene === 'loading') characterStride += dt * 105;
    displayRing = ring.smooth(dt);
    if (scene === 'portal' && ring.rotation >= Math.PI * 2 - 1e-6 &&
        displayRing >= Math.PI * 2 - .09) setScene('menu');
    if (pointer && ['portal', 'menu'].includes(scene)) {
      if (!displayedPointer) displayedPointer = { ...pointer };
      const ease = 1 - Math.exp(-dt * 25);
      displayedPointer.x += (pointer.x - displayedPointer.x) * ease;
      displayedPointer.y += (pointer.y - displayedPointer.y) * ease;
      moveLight($('#finger-light'), displayedPointer.x, displayedPointer.y);
    }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height);
    if (scene === 'portal') drawPortal();
    else if (scene === 'ending') drawEnding();
    else if (scene === 'menu') drawMenu();
    else if (scene === 'loading') drawLoading(dt);
    else if (scene === 'title') { if (sceneAge > 2) setScene('story'); }
    else if (scene === 'story') drawWinter();
    else if (summerScenes.includes(scene)) renderSummer(dt);
    else if (laterScenes.includes(scene)) renderChapter(dt);
    else if (scene === 'spring-intro') {
      if(!backgrounds.spring1)sceneAge=0;
      drawSpringIntro(backgrounds.spring1);
      const status=spring.timeline(sceneAge);
      $('#spring-intro').classList.toggle('text-visible',status.textVisible);
      if(status.finished&&spring.tiles.every(tile => backgrounds[tile.stage.image]))setScene('spring-playing');
    }
    else if (scene === 'spring-playing') {
      const view = spring.viewport(width, height);
      accumulator += dt;
      while (accumulator >= 1 / 120 && scene === 'spring-playing') {
        updateSpring(1 / 120, view);
        accumulator -= 1 / 120;
      }
      if (scene === 'spring-playing') {
        game.dataset.springStage = String(springIndex + 1);
        drawSpring(view);
      }
    }
    else if (scene !== 'ending') {
      accumulator += dt;
      // Fixed physics steps keep jumping consistent at different frame rates.
      while (accumulator >= 1 / 120) { update(1 / 120); accumulator -= 1 / 120; }
      if (scene !== 'ending') {
        drawForest();
        globalThis.FifthSeasonSpringFoliage.drawLight(ctx,width,height,reducedMotion ? 0 : time,true);
      }
    }
    if (fade > 0) {
      fade = Math.max(0, fade - dt * .9);
      ctx.fillStyle = `rgba(0,0,0,${fade})`;
      ctx.fillRect(0, 0, width, height);
    }
    averageRenderMs = averageRenderMs * .9 + (performance.now() - renderStart) * .1;
    if (time - lastMetrics > 1) {
      game.dataset.renderMs = averageRenderMs.toFixed(2);
      game.dataset.leafCount = String(level.embers.length);
      lastMetrics = time;
    }
    requestAnimationFrame(render);
  }

  function clearInput() { keys.clear(); handDirection = 0; storyGesture.reset(); fistPush.reset(); }
  addEventListener('pointerdown', audio.unlock);
  addEventListener('pointerup', audio.unlock);
  addEventListener('keydown', (event) => {
    audio.unlock();
    if (event.code === 'Escape') { exitToMenu(); return; }
    if (scene === 'portal') {
      if (event.code === 'Enter') { event.preventDefault(); setScene('menu'); }
      return;
    }
    if (scene === 'menu') {
      if (['ArrowDown', 'ArrowUp'].includes(event.code)) {
        event.preventDefault();
        const available = menuButtons.filter(button => !button.disabled);
        const i = available.indexOf(selectedOption);
        const next = available[(i + (event.code === 'ArrowDown' ? 1 : -1) + available.length) % available.length];
        chooseOption(next); next.focus();
      } else if (event.code === 'Enter' && !(event.target instanceof HTMLButtonElement)) activateOption(selectedOption);
      return;
    }
    if (event.target instanceof HTMLButtonElement && event.code === 'Space') return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if (playableScenes.includes(scene) && !event.repeat && ['ArrowUp', 'KeyW', 'Space'].includes(event.code)) jumpCharacter();
    else if (!event.repeat && ['Enter', 'ArrowRight', 'Space'].includes(event.code)) advance();
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });
  for (const button of document.querySelectorAll('[data-key]')) {
    button.onpointerdown = (event) => {
      event.preventDefault(); button.setPointerCapture(event.pointerId);
      keys.add(button.dataset.key);
      if (button.dataset.key === 'Space') jumpCharacter();
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => keys.delete(button.dataset.key);
  }
  let swipeStart = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (scene === 'portal') { draggingRing = true; ring.release(); canvas.setPointerCapture(event.pointerId); pointAt(event.clientX, event.clientY, performance.now(), true); }
    swipeStart = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerup', (event) => {
    if (swipeStart && event.clientX - swipeStart.x > 80 && Math.abs(event.clientY - swipeStart.y) < 100) advance();
    swipeStart = null;
    draggingRing = false; ring.release();
  });
  canvas.addEventListener('pointercancel', () => { draggingRing = false; ring.release(); });

  function stopCamera() {
    treeHandX = null;
    treeShake = 0;
    fistPush.reset();
    levelGestures.reset();
    storyGesture.reset();
    menuPinch.reset(); pinchTarget = null;
    cameraGeneration++;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    $('#video').srcObject = null;
    $('#camera-panel').hidden = true;
    $('#camera').title = '开启手势摄像头：比耶进入下一章';
    handDirection = 0;
    handWasPointing = false;
    $('#finger-light').hidden = true; $('#second-light').hidden = true;
    pointer = null; displayedPointer = null;
    ring.release();
  }
  $('#close-camera').onclick = stopCamera;

  $('#camera').onclick = async () => {
    audio.unlock();
    if (cameraBusy) return;
    if (stream) { stopCamera(); return; }
    cameraBusy = true;
    const generation = ++cameraGeneration;
    $('#camera').setAttribute('aria-busy', 'true');
    $('#camera').dataset.error = 'false';
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera unavailable');
      // The game itself does not depend on this optional network import.
      const modelPromise = landmarker ? Promise.resolve(landmarker) : globalThis.FifthSeasonHandTracker.create();
      let timeout;
      try {
        landmarker = await Promise.race([modelPromise, new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('Model download timeout')), 45000);
        })]);
      } finally { clearTimeout(timeout); }
      game.dataset.trackingThread = landmarker.threaded ? 'worker' : 'gpu-fallback';
      if (generation !== cameraGeneration) return;
      const opened = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, frameRate: { ideal: 24, max: 30 }, facingMode: 'user' }, audio: false });
      if (generation !== cameraGeneration) { opened.getTracks().forEach(track => track.stop()); return; }
      stream = opened;
      $('#video').srcObject = stream;
      await $('#video').play();
      $('#camera-panel').hidden = false;
      $('#camera').title = '关闭手势摄像头';
      game.dataset.trackingThread = landmarker.threaded ? 'worker' : 'gpu-fallback';
      lastHandFrame = -1;
      requestAnimationFrame(detectHands);
    } catch (error) {
      stopCamera();
      const message = error.name === 'NotAllowedError'
        ? '摄像头权限未开启。可以用左右方向键行走、空格跳跃。'
        : '手势模型或摄像头未能开启。可重试，也可用左右方向键行走、空格跳跃。';
      $('#status').textContent = message;
      $('#camera').title = message;
      $('#camera').dataset.error = 'true';
      console.warn('Optional hand control:', error.name, error.message);
    } finally {
      cameraBusy = false;
      $('#camera').setAttribute('aria-busy', 'false');
    }
  };

  async function detectHands(now) {
    if (!stream) return;
    const video = $('#video');
    const generation = cameraGeneration;
    try {
      if (video.currentTime !== lastHandFrame && now - lastDetection > (landmarker.threaded ? 32 : 90)) {
        lastHandFrame = video.currentTime;
        lastDetection = now;
        const hands = await landmarker.detect(video, now);
        if (!stream || generation !== cameraGeneration) return;
        const p = hands[0];
        const canSkip = playableScenes.includes(scene) || scene === 'summer-boat';
        const action = levelGestures.update(canSkip && !document.hidden ? hands : [], now, canSkip);
        if (action) {
          handDirection = 0;
          handWasPointing = false;
          skipChapter();
          if (stream) requestAnimationFrame(detectHands);
          return;
        }
        if (!p || document.hidden) {
          treeHandX = null;
          treeShake = 0;
          fistPush.reset();
          if (!handMissingSince) handMissingSince = now;
          if (now - handMissingSince > 160 || document.hidden) handDirection = 0;
          handWasPointing = false;
          $('#hand-indicator').textContent = '·';
          $('#finger-light').hidden = true; $('#second-light').hidden = true;
          pointer = null; displayedPointer = null;
          ring.release(); storyGesture.reset(); menuPinch.reset(); pinchTarget = null;
          if (scene === 'menu') pointAt(-1, -1, now, false);
        } else {
          handMissingSince = 0;
          const extended = globalThis.FifthSeasonInput.extendedFingers(p);
          const open = extended.every(Boolean);
          if (open && atAutumnTree()) {
            const x = 1 - p[9].x;
            if (treeHandX !== null && Math.abs(x - treeHandX) >= .013) {
              treeShake = Math.max(-1, Math.min(1, (x - treeHandX) * 24));
              treeInputAt = time;
            }
            treeHandX = x;
          } else treeHandX = null;
          const fist = extended.every(value => !value);
          fistPush.update(1 - p[9].x, scene === 'later-playing' && !!currentStone() && fist);
          const pose = open ? 'open' : fist ? 'fist' : 'other';
          const indexOnly = extended[0] && !extended[1] && !extended[2] && !extended[3];
          if (scene === 'portal' || scene === 'menu') {
            const touching = scene === 'menu' && pinchRatio(p) < .6;
            if (indexOnly || touching) {
              pointer = { x: (1 - p[8].x) * width, y: p[8].y * height };
              if (!touching) pointAt(pointer.x, pointer.y, now, scene === 'portal');
            } else {
              pointer = null; displayedPointer = null;
              $('#finger-light').hidden = true;
              ring.release();
            }
            if (scene === 'menu') {
              if (!touching && !indexOnly) pointAt(-1, -1, now, false);
              if (touching && pinchTarget === null) {
                pinchTarget = selectedOption && selectedOption === hoverCandidate &&
                  now - selectedAt < 250 ? selectedOption : false;
              } else if (!touching) pinchTarget = null;
              if (menuPinch.update([p], now) && pinchTarget) activateOption(pinchTarget);
            }
            requestAnimationFrame(detectHands);
            return;
          }
          if (['story', 'tutorial', 'mission'].includes(scene)) {
            const triggered = storyGesture.update(sceneAge >= .65 ? pose : null, now);
            $('#hand-indicator').textContent = fist || open ? '→' : '·';
            if (triggered) advance();
            requestAnimationFrame(detectHands);
            return;
          }
          const point = indexOnly && p[8].y < p[6].y;
          handDirection = open ? globalThis.FifthSeasonInput.palmDirection(p, handDirection) : 0;
          if (point && !handWasPointing && playableScenes.includes(scene)) jumpCharacter();
          handWasPointing = point;
          $('#hand-indicator').textContent = point ? '↑' : handDirection < 0 ? '←' : handDirection > 0 ? '→' : '·';
        }
      }
    } catch (error) {
      stopCamera(); $('#camera').dataset.error = 'true';
      return;
    }
    requestAnimationFrame(detectHands);
  }
  let stopMicrophone;
  let micGeneration = 0;
  const micButton = $('#clap-control');
  const micStatus = $('#clap-status');

  function showMicStatus(message) {
    micStatus.textContent = message;
    micStatus.hidden = !message;
  }

  function stopClapListening() {
    micGeneration++;
    stopMicrophone?.();
    stopMicrophone = null;
    micButton.disabled = false;
    micButton.setAttribute('aria-pressed', 'false');
    micButton.title = '开启麦克风，拍掌两下返回主页';
    showMicStatus('');
  }

  micButton.onclick = async () => {
    if (stopMicrophone) { stopClapListening(); return; }
    const generation = ++micGeneration;
    micButton.disabled = true;
    showMicStatus('正在请求麦克风权限…');
    try {
      const stop = await globalThis.FifthSeasonClap.listen(() => {
        if (generation === micGeneration && canClapIn(scene)) exitToMenu();
      }, state => {
        if (generation !== micGeneration) return;
        if (state === 'ended') {
          stopClapListening();
          showMicStatus('麦克风已断开，点击重试');
        } else showMicStatus(state === 'first' ? '已听到 1 / 2 次，请再拍一下' : '正在监听拍掌声');
      });
      if (generation !== micGeneration) { stop(); return; }
      stopMicrophone = stop;
      micButton.setAttribute('aria-pressed', 'true');
      micButton.title = '麦克风已开启。拍掌两下返回主页，点击关闭';
      showMicStatus('正在监听拍掌声');
    } catch (error) {
      if (generation !== micGeneration) return;
      const messages = {
        NotAllowedError: '麦克风权限未开启，请在浏览器的站点权限中允许',
        NotFoundError: '未找到麦克风，请连接后重试',
        NotReadableError: '无法读取麦克风，请检查系统设置或关闭占用麦克风的应用',
        NotSupportedError: '此页面无法使用麦克风，请用 HTTPS 或 localhost 打开'
      };
      showMicStatus(messages[error.name] || '麦克风未能启动，请点击重试');
    } finally {
      if (generation === micGeneration) micButton.disabled = false;
    }
  };
  addEventListener('pagehide', () => { saveGame(); stopCamera(); stopClapListening(); });

  function loadImage(name, path) {
    return new Promise(resolve => {
      const image = new Image();
      image.onload = () => { backgrounds[name] = image; resolve(); };
      image.onerror = () => { console.error('Missing background:', name); resolve(); };
      image.src = path || (name.startsWith('spring') ? `assets/spring/${name}.png` : `assets/${name}.png`);
    });
  }
  let summerLoading;
  const chapterLoads = [];
  function loadChapter(index) {
    if (!chapterLoads[index]) {
      const { intro, stages } = later.chapters[index];
      chapterLoads[index] = Promise.all([intro, ...stages.map(stage => stage.image)]
        .map(file => loadImage(file, `image/${file}`)));
    }
    return chapterLoads[index];
  }
  function summerImage(index) {
    return backgrounds[`summer-${index}`];
  }
  function loadSummer() {
    if (!summerLoading) summerLoading = Promise.all(summer.files.map((file, i) =>
      loadImage(`summer-${i}`, `image/${encodeURIComponent(file)}`)));
    return summerLoading;
  }
  const fontReady = document.fonts.load('32px Palmetto').then(fonts => {
    game.dataset.fontLoaded = String(fonts.length > 0);
  }).catch(() => { game.dataset.fontLoaded = 'false'; });
  Promise.all([loadImage('forest'), loadImage('winter'), loadImage('ring'), loadImage('menu'), loadImage('characters'), fontReady]).then(() => { assetsReady = true; });
  const springArt = globalThis.FifthSeasonSpringFoliage;
  Promise.all([loadImage('spring1'), ...spring.tiles.map(async tile => {
    await loadImage(tile.stage.image);
    const image = backgrounds[tile.stage.image];
    if (image) springArt.prepareLandscape(image, tile, spring.tileWidth, spring.tileHeight, spring.overlap);
  })]).then(() => {
    if (springPreview) setScene('spring-intro');
  });
  if (summerPreview) setScene('summer-intro');
  if (laterPreview) startChapter(preview === 'last' ? 1 : 0);
  // Never leave the loading bar permanently blocked by a font or asset request.
  setTimeout(() => { assetsReady = true; }, 6000);
  requestAnimationFrame(render);
})();
