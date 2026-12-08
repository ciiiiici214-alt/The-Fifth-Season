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

  function envelope(node, start, duration, volume, attack = .012) {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    node.connect(gain);
    gain.connect(output);
    return gain;
  }

  function rustle(start, duration, frequency, volume, type = 'bandpass', attack = .012) {
    const source = audio.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = .65;
    source.connect(filter);
    const gain = envelope(filter, start, duration, volume, attack);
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
    const texture = surface === 'snow' ? 2250 : 1420;
    const variation = .78 + Math.random() * .44;
    const volume = (landing ? .12 : .085) * (.85 + Math.random() * .3);
    const tail = .19 + Math.random() * .07;
    rustle(now, tail, texture * variation, volume, 'bandpass', .037);
    rustle(now + .035, .17, 3100 * variation, volume * .26, 'bandpass', .046);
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
