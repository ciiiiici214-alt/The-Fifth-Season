/* Pure gesture state machines, shared with the interaction tests. */
(function (root) {
  'use strict';
  class ClockwiseRing {
    constructor() { this.reset(); }
    reset() { this.angle = null; this.rotation = 0; this.updatedAt = 0; this.displayRotation = 0; }
    smooth(dt) {
      this.displayRotation += (this.rotation - this.displayRotation) * (1 - Math.exp(-18 * dt));
      return this.displayRotation;
    }
    release() { this.angle = null; }
    move(x, y, cx, cy, radius, now) {
      const distance = Math.hypot(x - cx, y - cy);
      if (distance < radius * .38 || distance > radius * 1.9) { this.release(); return false; }
      const angle = Math.atan2(y - cy, x - cx);
      if (this.angle !== null && now - this.updatedAt < 750) {
        let delta = Math.atan2(Math.sin(angle - this.angle), Math.cos(angle - this.angle));
        // Screen coordinates have positive y downwards: positive is clockwise.
        if (Math.abs(delta) < 1.1) this.rotation = Math.max(0, this.rotation + delta);
      }
      this.angle = angle;
      this.updatedAt = now;
      return this.rotation >= Math.PI * 2 - 1e-6;
    }
  }
  function pinchRatio(points) {
    return Math.hypot(points[4].x - points[8].x, points[4].y - points[8].y) /
      Math.max(.025, Math.hypot(points[0].x - points[9].x, points[0].y - points[9].y));
  }
  // A single thumb/index pinch confirms. Two hands also work, but are optional.
  class PinchConfirm {
    constructor() { this.reset(); }
    reset() { this.startedAt = null; this.latched = false; }
    update(hands, now) {
      const ratios = hands.map(pinchRatio);
      if (!ratios.length || ratios.every(value => value > .6)) { this.reset(); return false; }
      if (this.latched) return false;
      if (ratios.some(value => value < .42)) {
        if (this.startedAt === null) this.startedAt = now;
        if (now - this.startedAt >= 150) { this.latched = true; return true; }
      } else this.startedAt = null;
      return false;
    }
  }
  class FistToOpen {
    constructor() { this.reset(); }
    reset() { this.fistSince = null; this.openSince = null; this.armedAt = null; this.latched = false; }
    update(pose, now) {
      if (!pose) { this.reset(); return false; }
      if (this.latched) return false;
      if (this.armedAt !== null && now - this.armedAt > 2500) this.reset();
      if (pose === 'fist') {
        this.openSince = null;
        if (this.fistSince === null) this.fistSince = now;
        if (now - this.fistSince >= 200) this.armedAt = now;
      } else {
        this.fistSince = null;
        if (pose === 'open' && this.armedAt !== null) {
          if (this.openSince === null) this.openSince = now;
          if (now - this.openSince >= 200) { this.latched = true; return true; }
        } else this.openSince = null;
      }
      return false;
    }
  }
  function extendedFingers(points) {
    const wrist = points[0];
    return [8, 12, 16, 20].map(tip =>
      Math.hypot(points[tip].x - wrist.x, points[tip].y - wrist.y) >
      Math.hypot(points[tip - 2].x - wrist.x, points[tip - 2].y - wrist.y) * 1.18);
  }

  class LevelGestures {
    constructor() { this.reset(); }
    reset() {
      this.separated = false;
      this.nearHands = null;
      this.lastClap = null;
      this.victorySince = null;
      this.victoryLatched = false;
      this.releaseSince = null;
    }
    update(hands, now, canSkip) {
      if (this.lastClap !== null && now - this.lastClap > 1800) this.lastClap = null;
      let contact = false;
      if (hands.length === 2) {
        const [a, b] = hands;
        const distance = Math.hypot(a[9].x - b[9].x, a[9].y - b[9].y);
        const scale = Math.max(.025, (palmSize(a) + palmSize(b)) / 2);
        if (distance >= scale * 2.1) this.separated = true;
        contact = distance <= scale * 1.35;
        // A palm can hide behind the other at contact, particularly on the slower tracker.
        if (this.separated && distance <= scale * 3) {
          this.nearHands = { x: (a[9].x + b[9].x) / 2, y: (a[9].y + b[9].y) / 2, scale, at: now };
        } else this.nearHands = null;
      } else {
        const near = this.nearHands;
        if (hands.length === 1 && near && now - near.at <= 240) {
          const palm = hands[0][9];
          contact = Math.hypot(palm.x - near.x, palm.y - near.y) <= near.scale * .85;
        }
        this.separated = false;
        this.nearHands = null;
      }

      if (contact && (hands.length === 1 || this.separated)) {
        this.separated = false;
        this.nearHands = null;
        if (this.lastClap === null) this.lastClap = now;
        else if (now - this.lastClap >= 130) {
          this.lastClap = null;
          return 'exit';
        }
      }

      const victory = canSkip && hands.length === 1 && isVictory(hands[0]);
      if (victory) {
        this.releaseSince = null;
        if (this.victorySince === null) this.victorySince = now;
        if (!this.victoryLatched && now - this.victorySince >= 300) {
          this.victoryLatched = true;
          return 'skip';
        }
      } else {
        this.victorySince = null;
        if (this.releaseSince === null) this.releaseSince = now;
        if (now - this.releaseSince >= 210) this.victoryLatched = false;
      }
      return null;
    }
  }

  function palmSize(points) {
    return Math.hypot(points[0].x - points[9].x, points[0].y - points[9].y);
  }

  function isVictory(points) {
    const [index, middle, ring, little] = extendedFingers(points);
    return index && middle && !ring && !little &&
      Math.hypot(points[8].x - points[12].x, points[8].y - points[12].y) > palmSize(points) * .28;
  }
  function palmDirection(points, previous = 0) {
    const dx = points[0].x - points[9].x;
    const dy = points[0].y - points[9].y;
    const lean = dx / Math.max(.01, Math.hypot(dx, dy));
    const threshold = .28;
    if (lean < -threshold || (previous < 0 && lean < -.16)) return -1;
    if (lean > threshold || (previous > 0 && lean > .16)) return 1;
    return 0;
  }

  root.FifthSeasonInput = { ClockwiseRing, PinchConfirm, FistToOpen, LevelGestures, extendedFingers, palmDirection, pinchRatio };
})(globalThis);
