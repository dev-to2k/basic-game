const MUTE_KEY = 'domdom-mute';
const SCALE = [392, 440, 494, 587, 659, 784, 880];
const VOLUME = 0.55;

export function createAudio(storage) {
  let ac = null;
  let master = null;
  let muted = false;
  let adMuted = false;
  let musT = 0;
  let musStep = 0;

  try {
    muted = !!storage && storage.getItem(MUTE_KEY) === '1';
  } catch (e) {
    muted = false;
  }

  function init() {
    if (ac) {
      try {
        if (ac.state === 'suspended') {
          const p = ac.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch (e) {
        // ignore
      }
      return;
    }
    try {
      const A = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!A) return;
      ac = new A();
      master = ac.createGain();
      master.gain.value = (muted || adMuted) ? 0 : VOLUME;
      master.connect(ac.destination);
    } catch (e) {
      ac = null;
      master = null;
    }
  }

  function toggleMute() {
    muted = !muted;
    try {
      if (storage) storage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (e) {
      // ignore
    }
    if (master) master.gain.value = (muted || adMuted) ? 0 : VOLUME;
    return muted;
  }

  // Temporary mute while an ad plays. Never touches the saved preference.
  function setAdMute(on) {
    adMuted = !!on;
    if (master) master.gain.value = (muted || adMuted) ? 0 : VOLUME;
  }

  function isMuted() {
    return muted;
  }

  function tone(f, d, type, v, f2, delay) {
    if (!ac || muted || adMuted) return;
    try {
      const t = ac.currentTime + (delay || 0);
      const o = ac.createOscillator();
      const gn = ac.createGain();
      o.type = type || 'triangle';
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(v || 0.12, t + 0.012);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(gn);
      gn.connect(master);
      o.start(t);
      o.stop(t + d + 0.05);
    } catch (e) {
      // ignore
    }
  }

  function noise(d, v, freq) {
    if (!ac || muted || adMuted) return;
    try {
      const n = Math.floor(ac.sampleRate * d);
      const b = ac.createBuffer(1, n, ac.sampleRate);
      const ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = ac.createBufferSource();
      const f = ac.createBiquadFilter();
      const gn = ac.createGain();
      s.buffer = b;
      f.type = 'bandpass';
      f.frequency.value = freq || 800;
      gn.gain.value = v || 0.2;
      s.connect(f);
      f.connect(gn);
      gn.connect(master);
      s.start();
    } catch (e) {
      // ignore
    }
  }

  function music(dt) {
    if (!ac || muted || adMuted) return;
    musT -= dt;
    if (musT > 0) return;
    musT = 0.42;
    musStep++;
    if (musStep % 8 === 1) tone(SCALE[[0, 3, 1, 4][(musStep >> 3) % 4]] / 2, 1.6, 'sine', 0.05);
    if (Math.random() < 0.5) tone(SCALE[Math.floor(Math.random() * SCALE.length)], 0.5, 'triangle', 0.035);
    if (Math.random() < 0.06) tone(2400, 0.05, 'square', 0.012, 2600);
  }

  const sfx = {
    drop() {
      tone(988, 0.12, 'sine', 0.12, 1480);
    },
    lantern(c) {
      const b = [0, 2, 4, 5][Math.max(0, Math.min(3, (c | 0) - 1))];
      [0, 2, 4].forEach((k, i) => tone(SCALE[(b + k) % 7] * (b + k > 6 ? 2 : 1), 0.35, 'triangle', 0.11, 0, i * 0.07));
    },
    hit() {
      noise(0.25, 0.35, 500);
      tone(180, 0.3, 'sawtooth', 0.08, 60);
    },
    dash() {
      tone(320, 0.16, 'triangle', 0.07, 760);
    },
    tongue() {
      tone(420, 0.14, 'square', 0.035, 160);
    },
    splash() {
      noise(0.18, 0.12, 1400);
    },
    die() {
      [784, 659, 523, 392, 262].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, 0, i * 0.16));
    },
  };

  return { init, toggleMute, setAdMute, isMuted, music, sfx };
}
