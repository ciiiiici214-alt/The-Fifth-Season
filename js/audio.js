(function (root) {
  'use strict';

  let audio;
  let output;
  let noiseBuffer;
  let grassSteps = [];
  let nextGrassStep = 0;
  let music;
  let musicEnabled = false;
  let musicPriming;
  let musicPrimed = false;
  const musicVolume = .34;

  function prepareMusic() {
    if (!music && root.Audio) {
      music = new root.Audio();
      for (const [src, type] of [
        ['https://res.cloudinary.com/rhpuueep/video/upload/v1796803253/%E8%83%8C%E6%99%AF%E9%9F%B3%E4%B9%90.mp3', 'audio/mpeg'],
        ['assets/background-music.m4a', 'audio/mp4']
      ]) {
        const source = document.createElement('source');
        source.src = src;
        source.type = type;
        music.appendChild(source);
      }
      music.preload = 'auto';
      music.loop = true;
      music.volume = musicVolume;
    }
  }

  function setMusic(enabled) {
    musicEnabled = enabled;
    if (enabled) {
      prepareMusic();
      if (music && !musicPriming) music.play().catch(() => {});
    } else if (music) {
      music.pause();
      music.currentTime = 0;
    }
  }

  function primeMusic() {
    if (!music || musicPrimed || musicPriming) return;
    // Hand recognition enters the menu from an animation frame, after browser activation.
    music.volume = 0;
    if (music.volume !== 0) music.muted = true;
    musicPriming = music.play().then(() => {
      musicPrimed = true;
    }).catch(() => {}).finally(() => {
      musicPriming = null;
      if (!musicEnabled) music.pause();
      music.currentTime = 0;
      music.volume = musicVolume;
      music.muted = false;
      if (musicEnabled && music.paused) music.play().catch(() => {});
    });
  }

  function unlock() {
    prepareMusic();
    if (musicEnabled && music?.paused) music.play().catch(() => {});
    else if (!musicEnabled) primeMusic();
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
        grassSteps = [1, 2, 3].map(index => {
          const sample = new Audio(`assets/grass-step-${index}.wav`);
          sample.preload = 'auto';
          sample.volume = .48;
          return sample;
        });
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
    if (!landing) {
      if (surface !== 'grass' || !grassSteps.length) return;
      const sample = grassSteps[nextGrassStep];
      nextGrassStep = (nextGrassStep + 1) % grassSteps.length;
      sample.currentTime = 0;
      sample.play().catch(() => {});
      return;
    }
    if (audio?.state !== 'running') return;
    const now = audio.currentTime;
    const texture = surface === 'snow' ? 2250 : 1420;
    const variation = .78 + Math.random() * .44;
    const volume = .12 * (.85 + Math.random() * .3);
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

  root.FifthSeasonAudio = { unlock, setMusic, step, leaf };
})(globalThis);
