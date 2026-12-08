(function (root) {
  'use strict';

  class DoubleClap {
    constructor() {
      this.floor = .002;
      this.lastClap = null;
      this.quietSince = null;
      this.ready = true;
    }

    update(peak, rms, now) {
      const threshold = Math.max(.006, this.floor * 2.6);
      if (rms < threshold || peak < Math.max(.027, this.floor * 5)) {
        this.floor += (rms - this.floor) * .025;
        this.quietSince ??= now;
        if (now - this.quietSince >= 36) this.ready = true;
        return false;
      }
      this.quietSince = null;
      if (!this.ready || peak < rms * 2) return false;
      this.ready = false;
      const gap = this.lastClap === null ? Infinity : now - this.lastClap;
      if (gap < 135) return false;
      this.lastClap = gap <= 1400 ? null : now;
      return gap <= 1400;
    }
  }

  async function listen(onClaps, onState = () => {}) {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new DOMException('Microphone capture unavailable', 'NotSupportedError');
    }
    const context = new (root.AudioContext || root.webkitAudioContext)();
    let stream;
    let timer;
    const stop = () => {
      clearInterval(timer);
      stream?.getTracks().forEach(track => track.stop());
      if (context.state !== 'closed') void context.close().catch(() => {});
    };
    try {
      const resume = context.resume().then(() => true, () => false);
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: { ideal: true }, noiseSuppression: { ideal: false }, autoGainControl: { ideal: true } }
      });
      if (context.state !== 'running') {
        const running = await Promise.race([
          resume, context.resume().then(() => true, () => false),
          new Promise(resolve => setTimeout(() => resolve(false), 1500))
        ]);
        if (!running && context.state !== 'running') throw new DOMException('Audio suspended', 'InvalidStateError');
      }
      const highPass = context.createBiquadFilter();
      highPass.type = 'highpass';
      highPass.frequency.value = 650;
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      const silent = context.createGain();
      silent.gain.value = 0;
      context.createMediaStreamSource(stream).connect(highPass).connect(analyser).connect(silent).connect(context.destination);
      const samples = new Float32Array(analyser.fftSize);
      let detector = new DoubleClap();
      const start = performance.now();
      timer = setInterval(() => {
        if (document.hidden) { detector = new DoubleClap(); return; }
        const now = performance.now();
        if (now - start < 350) return;
        analyser.getFloatTimeDomainData(samples);
        let peak = 0, energy = 0;
        for (const sample of samples) {
          peak = Math.max(peak, Math.abs(sample));
          energy += sample * sample;
        }
        const previous = detector.lastClap;
        if (previous !== null && now - previous > 1400) {
          detector.lastClap = null;
          onState('ready');
        }
        if (detector.update(peak, Math.sqrt(energy / samples.length), now)) onClaps();
        else if (detector.lastClap !== null && detector.lastClap !== previous) onState('first');
      }, 12);
      for (const track of stream.getAudioTracks()) {
        track.addEventListener('ended', () => { stop(); onState('ended'); }, { once: true });
      }
      return stop;
    } catch (error) {
      stop();
      throw error;
    }
  }

  root.FifthSeasonClap = { DoubleClap, listen };
})(globalThis);
