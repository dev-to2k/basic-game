import { W, H, clamp, dist, between } from './util.js';

export function createGame({ rand, sfx }) {
  const R = (a, b) => between(rand, a, b);
  let dropT = 0, batT = 0, frogT = 0, clock = 0;

  const game = {
    state: 'title', time: 0, level: 1, score: 0, combo: 0, comboT: 0, lit: 0, maxCombo: 0,
    shake: 0, dieT: 0, revived: false,
    P: { x: 128, y: 140, vx: 0, vy: 0, face: 1, light: 100, inv: 0, dashT: 0, dashCd: 0, anim: 0, dvx: 0, dvy: 0 },
    tgt: { x: 128, y: 140 },
    pads: [], drops: [], bats: [], frogs: [], lanterns: [], parts: [], floats: [],
    targetIdx: -1,
    reset, start, revive, update, dash, togglePause,
  };

  function reset(pads) {
    const g = game, P = g.P;
    g.pads = pads;
    g.time = 0; g.level = 1; g.score = 0; g.combo = 0; g.comboT = 0; g.shake = 0; g.lit = 0; g.maxCombo = 0;
    g.dieT = 0; g.revived = false;
    Object.assign(P, { x: 128, y: 150, vx: 0, vy: 0, face: 1, light: 100, inv: 0, dashT: 0, dashCd: 0, dvx: 0, dvy: 0 });
    g.tgt = { x: P.x, y: P.y };
    g.drops = []; g.bats = []; g.frogs = []; g.parts = []; g.floats = [];
    for (const p of pads) p.used = null;
    const order = pads.slice().sort((a, b) => b.r - a.r);
    g.lanterns = [];
    for (const p of order) {
      if (g.lanterns.length >= 6) break;
      if (g.lanterns.every(l => dist(l.x, l.y, p.x, p.y) > 52)) {
        p.used = 'l';
        g.lanterns.push({ x: p.x, y: p.y, on: 0, pad: p });
      }
    }
    dropT = 0.5; batT = 3; frogT = 4;
    g.targetIdx = -1;
    pickTarget();
    for (let i = 0; i < 3; i++) spawnDrop();
  }

  function start(pads) {
    reset(pads);
    game.state = 'play';
  }

  function revive() {
    const g = game, P = g.P;
    if (g.state !== 'over' || g.revived) return false;
    g.revived = true; g.state = 'play'; g.dieT = 0;
    P.light = 50; P.inv = 2; P.vx = 0; P.vy = 0;
    g.bats = g.bats.filter(b => dist(b.x, b.y, P.x, P.y) >= 40);
    for (const f of g.frogs) { f.st = 'idle'; f.t = 0; f.cd = 2; f.len = 0; f.hit = false; }
    g.combo = 0; g.comboT = 0;
    g.tgt = { x: P.x, y: P.y };
    return true;
  }

  function pickTarget() {
    const { lanterns, P } = game;
    const free = lanterns.map((l, i) => i).filter(i => i !== game.targetIdx && lanterns[i].on <= 0);
    const pool = free.length ? free : lanterns.map((l, i) => i).filter(i => i !== game.targetIdx);
    if (!pool.length) { game.targetIdx = -1; return; }
    pool.sort((a, b) => dist(lanterns[b].x, lanterns[b].y, P.x, P.y) - dist(lanterns[a].x, lanterns[a].y, P.x, P.y));
    const top = pool.slice(0, Math.max(1, Math.ceil(pool.length / 2)));
    game.targetIdx = top[Math.floor(rand() * top.length)];
  }

  function spawnDrop() {
    const P = game.P;
    for (let k = 0; k < 20; k++) {
      const x = R(14, W - 14), y = R(30, H - 16);
      if (dist(x, y, P.x, P.y) > 34) { game.drops.push({ x, y, t: R(8, 11), ph: R(0, 6) }); return; }
    }
  }

  function spawnBat() {
    const level = game.level;
    const left = rand() < 0.5, sp = 36 + level * 5 + R(-4, 8);
    game.bats.push({
      x: left ? -10 : W + 10, y: 0, by: R(36, H - 24), vx: left ? sp : -sp,
      amp: R(6, 26), fq: R(1.5, 3.2), ph: R(0, 6.28), t: 0, home: level >= 3 && rand() < 0.5,
    });
  }

  function spawnFrog() {
    const P = game.P;
    const free = game.pads.filter(p => !p.used && dist(p.x, p.y, P.x, P.y) > 60);
    if (!free.length) return;
    const p = free[Math.floor(rand() * free.length)];
    p.used = 'f';
    game.frogs.push({ x: p.x, y: p.y, pad: p, st: 'idle', t: 0, cd: 1.2, ang: 0, len: 0, max: 76 + game.level * 2, hit: false, pop: 0.4 });
    burst(p.x, p.y, '#7fb0ff', 10, 40);
    sfx.splash();
  }

  function burst(x, y, col, n, sp) {
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.28), s = R(sp * 0.3, sp);
      game.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: R(0.3, 0.8), c: col });
    }
  }

  function floatText(x, y, s, c) { game.floats.push({ x, y, s, c, t: 1 }); }

  function hurt(d) {
    const P = game.P;
    if (P.inv > 0 || P.dashT > 0 || game.state !== 'play') return;
    P.light -= d; P.inv = 1.2; game.shake = 0.3; game.combo = 0; game.comboT = 0;
    burst(P.x, P.y, '#ffe46b', 14, 70);
    sfx.hit();
  }

  function dash() {
    const P = game.P;
    if (game.state !== 'play' || P.dashCd > 0 || P.light < 8) return;
    let vx = P.vx, vy = P.vy, m = Math.hypot(vx, vy);
    if (m < 5) { vx = P.face; vy = 0; m = 1; }
    P.dvx = vx / m * 300; P.dvy = vy / m * 300;
    P.dashT = 0.17; P.dashCd = 0.65; P.light -= 5;
    sfx.dash();
  }

  function togglePause() {
    if (game.state === 'play') game.state = 'pause';
    else if (game.state === 'pause') game.state = 'play';
    return game.state;
  }

  function stepParts(dt, damp) {
    for (const p of game.parts) {
      p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (damp) { p.vx *= 0.92; p.vy *= 0.92; }
    }
    game.parts = game.parts.filter(p => p.l > 0);
  }

  function play(dt, input) {
    const g = game, P = g.P;
    g.time += dt; g.level = 1 + Math.floor(g.time / 20);
    const level = g.level;
    P.anim += dt;
    // movement
    const kx = input.kx || 0, ky = input.ky || 0;
    const spd = 105;
    let wx = 0, wy = 0;
    if (kx || ky) {
      const m = Math.hypot(kx, ky);
      wx = kx / m * spd; wy = ky / m * spd;
      g.tgt = { x: P.x, y: P.y };
    } else {
      if (input.mouse && input.mouseFresh && !input.dragging) g.tgt = { x: input.mouse.x, y: input.mouse.y };
      const dx = g.tgt.x - P.x, dy = g.tgt.y - P.y, d = Math.hypot(dx, dy);
      if (d > 1) { const s = Math.min(spd, d * 7); wx = dx / d * s; wy = dy / d * s; }
    }
    const k = Math.min(1, dt * 12);
    P.vx += (wx - P.vx) * k; P.vy += (wy - P.vy) * k;
    if (P.dashT > 0) {
      P.dashT -= dt; P.x += P.dvx * dt; P.y += P.dvy * dt;
      if (rand() < 0.8) g.parts.push({ x: P.x, y: P.y, vx: 0, vy: 0, l: 0.3, c: '#ffe46b' });
      g.tgt = { x: P.x, y: P.y };
    } else { P.x += P.vx * dt; P.y += P.vy * dt; }
    P.x = clamp(P.x, 6, W - 6); P.y = clamp(P.y, 22, H - 6);
    if (Math.abs(P.vx) > 8) P.face = P.vx > 0 ? 1 : -1;
    P.dashCd -= dt; P.inv -= dt;
    // light
    P.light -= (3.2 + level * 0.38) * dt;
    // combo
    if (g.comboT > 0) { g.comboT -= dt; if (g.comboT <= 0) g.combo = 0; }
    // drops
    dropT -= dt;
    if (dropT <= 0) { dropT = R(1.1, 1.8) + level * 0.04; if (g.drops.length < 7) spawnDrop(); }
    for (const d of g.drops) {
      d.t -= dt; d.ph += dt * 3;
      if (dist(d.x, d.y, P.x, P.y) < 8) {
        d.t = -1; P.light = Math.min(100, P.light + 16); g.score += 1;
        sfx.drop(); burst(d.x, d.y, '#fff7c2', 6, 30);
      }
    }
    g.drops = g.drops.filter(d => d.t > 0);
    // lanterns
    g.lanterns.forEach((l, i) => {
      if (l.on > 0) l.on -= dt;
      if (i === g.targetIdx && dist(l.x, l.y - 3, P.x, P.y) < 10) {
        g.combo = g.comboT > 0 ? g.combo + 1 : 1; g.comboT = 7; g.maxCombo = Math.max(g.maxCombo, g.combo);
        const pts = 10 * g.combo; g.score += pts; g.lit++;
        l.on = 16; P.light = Math.min(100, P.light + 22);
        floatText(l.x, l.y - 14, '+' + pts, '#ff8fb8');
        if (g.combo > 1) floatText(l.x, l.y - 21, 'x' + g.combo, '#ffe46b');
        burst(l.x, l.y - 3, '#ff8fb8', 18, 60); burst(l.x, l.y - 3, '#ffe46b', 10, 40);
        sfx.lantern(g.combo);
        pickTarget();
      }
    });
    // bats
    batT -= dt;
    if (batT <= 0) {
      batT = Math.max(0.65, 3 - level * 0.28) * R(0.7, 1.3);
      spawnBat();
      if (level >= 5 && rand() < 0.3) spawnBat();
    }
    for (const b of g.bats) {
      b.t += dt; b.x += b.vx * dt;
      if (b.home) b.by += clamp(P.y - b.by, -1, 1) * 14 * dt;
      b.y = b.by + Math.sin(b.t * b.fq + b.ph) * b.amp;
      if (dist(b.x, b.y, P.x, P.y) < 6.5) hurt(22);
    }
    g.bats = g.bats.filter(b => b.x > -20 && b.x < W + 20);
    // frogs
    frogT -= dt;
    if (frogT <= 0) { frogT = R(3, 5); if (g.frogs.length < Math.min(5, level)) spawnFrog(); }
    for (const f of g.frogs) {
      f.cd -= dt; if (f.pop > 0) f.pop -= dt;
      const d = dist(f.x, f.y, P.x, P.y);
      if (f.st === 'idle') {
        if (f.cd <= 0 && d < 72 && f.pop <= 0) { f.st = 'aim'; f.t = 0.62; f.ang = Math.atan2(P.y - f.y, P.x - f.x); }
      } else if (f.st === 'aim') {
        f.t -= dt;
        if (f.t > 0.24) f.ang = Math.atan2(P.y - f.y, P.x - f.x);
        if (f.t <= 0) { f.st = 'out'; f.len = 0; f.hit = false; sfx.tongue(); }
      } else if (f.st === 'out') {
        f.len += 320 * dt;
        if (f.len >= f.max) { f.len = f.max; f.st = 'in'; }
      } else if (f.st === 'in') {
        f.len -= 190 * dt;
        if (f.len <= 0) { f.len = 0; f.st = 'idle'; f.cd = R(1.3, 2.3); }
      }
      if ((f.st === 'out' || f.st === 'in') && !f.hit) {
        const ux = Math.cos(f.ang), uy = Math.sin(f.ang), rx = P.x - f.x, ry = P.y - (f.y - 1);
        const t = clamp(rx * ux + ry * uy, 0, f.len), px = rx - ux * t, py = ry - uy * t;
        if (Math.hypot(px, py) < 4.5) { f.hit = true; hurt(26); }
      }
    }
    // particles and texts
    stepParts(dt, true);
    for (const f of g.floats) { f.t -= dt * 0.8; f.y -= dt * 14; }
    g.floats = g.floats.filter(f => f.t > 0);
    if (g.shake > 0) g.shake -= dt;
    if (P.light <= 0) {
      P.light = 0; g.state = 'dying'; g.dieT = 1.6;
      sfx.die(); burst(P.x, P.y, '#ffe46b', 20, 50);
    }
  }

  function update(dt, input = {}) {
    const g = game, P = g.P;
    clock += dt;
    if (g.state === 'play') {
      play(dt, input);
    } else if (g.state === 'dying') {
      g.dieT -= dt; P.anim += dt;
      stepParts(dt, false);
      if (g.dieT <= 0) { g.state = 'over'; return 'over'; }
    } else if (g.state === 'title') {
      P.anim += dt;
      P.x = 128 + Math.sin(clock * 0.7) * 30;
      P.y = 150 + Math.sin(clock * 1.3) * 10;
      P.face = Math.cos(clock * 0.7) > 0 ? 1 : -1;
    }
    return null;
  }

  return game;
}
