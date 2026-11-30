// Embervale — sound: every effect is synthesised with WebAudio, no files.
// One clear job: tiny one-shot sounds (chop, pickup, craft, hurt, wolf howl,
// eat, win) plus a soft wind loop. Silent until the player first interacts,
// and it never throws if audio is unavailable (headless play-tests).

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let windNodes = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), c.currentTime + dur);
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      o.connect(g);
      g.connect(master);
      o.start();
      o.stop(c.currentTime + dur + 0.02);
    } catch {
      /* audio is cosmetic; a failure must never break the game */
    }
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = filterFreq;
      const g = c.createGain();
      g.gain.value = vol;
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start();
    } catch {
      /* cosmetic only */
    }
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === "suspended") c.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.35;
      return muted;
    },
    isMuted() {
      return muted;
    },
    chop() {
      noiseBurst(0.09, 0.5, 900);
      tone(140, 0.08, "triangle", 0.25, 70);
    },
    pickup() {
      tone(660, 0.09, "sine", 0.3, 990);
    },
    craft() {
      tone(392, 0.12, "triangle", 0.3);
      setTimeout(() => tone(523, 0.14, "triangle", 0.3), 90);
      setTimeout(() => tone(659, 0.18, "triangle", 0.3), 180);
    },
    eat() {
      tone(520, 0.07, "sine", 0.25, 760);
      setTimeout(() => tone(700, 0.07, "sine", 0.22, 900), 80);
    },
    hurt() {
      tone(180, 0.22, "sawtooth", 0.3, 70);
    },
    wolfHit() {
      noiseBurst(0.12, 0.4, 1400);
      tone(220, 0.1, "square", 0.18, 110);
    },
    howl() {
      tone(520, 0.9, "sine", 0.12, 880);
      setTimeout(() => tone(660, 0.7, "sine", 0.09, 420), 350);
    },
    fire() {
      noiseBurst(0.5, 0.12, 500);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, "triangle", 0.3), i * 130));
    },
    startWind() {
      const c = ensure();
      if (!c || windNodes) return;
      try {
        const len = c.sampleRate * 2;
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const f = c.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 320;
        const g = c.createGain();
        g.gain.value = 0.035;
        const lfo = c.createOscillator();
        lfo.frequency.value = 0.09;
        const lfoGain = c.createGain();
        lfoGain.gain.value = 0.02;
        lfo.connect(lfoGain);
        lfoGain.connect(g.gain);
        src.connect(f);
        f.connect(g);
        g.connect(master);
        src.start();
        lfo.start();
        windNodes = { src, lfo };
      } catch {
        /* cosmetic only */
      }
    },
  };
}
