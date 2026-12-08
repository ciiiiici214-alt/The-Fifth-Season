(function (root) {
  'use strict';

  let audio;
  let output;
  let noiseBuffer;

  function unlock() {
    const AudioContext = root.AudioContext || root.webkitAudioContext;
    if (!AudioContext) return;
    try {
      if (!audio) {
        audio = new AudioContext();
        output = audio.createGain();
        output.gain.value = .56;
        output.connect(audio.destination);
        noiseBuffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * .5), audio.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch { /* Keep playing if audio output is unavailable. */ }
  }

  function envelope(node, start, duration, volume) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    node.connect(gain);
    gain.connect(output);
    return gain;
  }

  function rustle(start, duration, frequency, volume, type = 'bandpass') {
    const source = audio.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = .65;
    source.connect(filter);
    const gain = envelope(filter, start, duration, volume);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    source.start(start, Math.random() * .2, duration);
  }

  function tone(start, duration, frequency, endFrequency, volume) {
    const voice = audio.createOscillator();
    voice.frequency.setValueAtTime(frequency, start);
    voice.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    const gain = envelope(voice, start, duration, volume);
    voice.onended = () => { voice.disconnect(); gain.disconnect(); };
    voice.start(start);
    voice.stop(start + duration);
  }

  function step(surface, landing) {
    if (audio?.state !== 'running') return;
    const now = audio.currentTime;
    const texture = { snow: 2300, grass: 1450, stone: 1020 }[surface];
    const variation = .87 + Math.random() * .26;
    rustle(now, landing ? .19 : .12, texture * variation, landing ? .20 : .14);
    tone(now, .075, (landing ? 110 : 140) * variation, 55, landing ? .12 : .065);
  }

  function leaf() {
    if (audio?.state !== 'running') return;
    const now = audio.currentTime;
    rustle(now, .18, 1900, .17, 'highpass');
    tone(now + .025, .22, 699, 665, .055);
    tone(now + .09, .25, 1047, 1035, .035);
  }

  root.FifthSeasonAudio = { unlock, step, leaf };
})(globalThis);
