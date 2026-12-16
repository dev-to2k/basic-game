import { W, H } from './util.js';
import { BAT_EYE_ROW } from './sprites.js';

export function createRenderer(ctx, { sprites, drawPixelText, makeCanvas }) {
  const g = ctx;
  const dk = makeCanvas(W, H), dx = dk.getContext('2d');
  const { FLY, FLYL, BAT, FROG, BUD, LOTUS } = sprites;
  let bg = null, shimmer = [];

  function setWorld(bgCanvas, shim) {
    bg = bgCanvas;
    shimmer = shim || [];
  }

  function hole(x, y, r, a) {
    const gr = dx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(0,0,0,' + a + ')');
    gr.addColorStop(0.5, 'rgba(0,0,0,' + (a * 0.85) + ')');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    dx.fillStyle = gr;
    dx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function glow(x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col.replace('A', a));
    gr.addColorStop(1, col.replace('A', 0));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const jitter = () => Math.round(-2 + Math.random() * 4);
  const frogJump = (f) => (f.pop > 0 ? Math.round(-Math.sin(f.pop / 0.4 * Math.PI) * 4) : 0);

  function render(game, T) {
    const { state, P, drops, bats, frogs, lanterns, parts, floats, targetIdx, shake, dieT } = game;
    const sx = shake > 0 ? jitter() : 0, sy = shake > 0 ? jitter() : 0;
    g.setTransform(1, 0, 0, 1, sx, sy);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    if (bg) g.drawImage(bg, 0, 0);
    // shimmer
    for (const s of shimmer) {
      const a = (Math.sin(T * 1.6 + s.ph) + 1) / 2;
      if (a > 0.55) {
        g.fillStyle = 'rgba(150,170,255,' + ((a - 0.55) * 1.4) + ')';
        g.fillRect(s.x, s.y, s.w, 1);
      }
    }
    // lanterns
    for (const l of lanterns) g.drawImage(l.on > 0 ? LOTUS : BUD, l.x - 5, l.y - 8);
    // drops body
    for (const d of drops) {
      g.fillStyle = '#fff7c2';
      g.fillRect(Math.round(d.x) - 1, Math.round(d.y + Math.sin(d.ph) * 1.5) - 1, 2, 2);
    }
    // frogs
    for (const f of frogs) g.drawImage(FROG, f.x - 6, f.y - 5 + frogJump(f));
    // bats
    for (const b of bats) {
      const fr = Math.floor(b.t * 8) % 2;
      g.drawImage(BAT[fr], Math.round(b.x) - 6, Math.round(b.y) - 3);
    }
    // darkness
    dx.globalCompositeOperation = 'source-over';
    dx.fillStyle = 'rgba(3,4,18,0.94)';
    dx.fillRect(0, 0, W, H);
    dx.globalCompositeOperation = 'destination-out';
    const pr = state === 'over' ? 0 : (16 + P.light * 0.52) * (state === 'dying' ? Math.max(0, dieT / 1.6) : 1);
    const fl = 1 + Math.sin(T * 9) * 0.03;
    if (pr > 0) hole(P.x, P.y, pr * fl, 1);
    for (const l of lanterns) if (l.on > 0) hole(l.x, l.y - 3, (30 + Math.sin(T * 5 + l.x) * 2) * Math.min(1, l.on / 2), 0.95);
    if (targetIdx >= 0 && lanterns[targetIdx]) hole(lanterns[targetIdx].x, lanterns[targetIdx].y - 3, 13 + Math.sin(T * 4) * 2, 0.75);
    for (const d of drops) hole(d.x, d.y, 9, 0.7 * Math.min(1, d.t / 2));
    for (const f of frogs) if (f.st !== 'idle') hole(f.x, f.y, 12, 0.5);
    dx.globalCompositeOperation = 'source-over';
    g.drawImage(dk, 0, 0);
    // glow pass
    g.globalCompositeOperation = 'lighter';
    if (pr > 0) glow(P.x, P.y, pr * 0.8, 'rgba(255,214,90,A)', 0.13);
    for (const l of lanterns) if (l.on > 0) glow(l.x, l.y - 3, 24, 'rgba(255,130,180,A)', 0.22 * Math.min(1, l.on / 2));
    for (const d of drops) {
      const bl = d.t < 2 ? (Math.sin(T * 20) > 0 ? 1 : 0.3) : 1;
      glow(d.x, d.y + Math.sin(d.ph) * 1.5, 6, 'rgba(255,240,170,A)', 0.55 * bl);
    }
    if (targetIdx >= 0 && state !== 'over') {
      const l = lanterns[targetIdx];
      if (l) {
        glow(l.x, l.y - 4, 12, 'rgba(255,143,184,A)', 0.35 + Math.sin(T * 6) * 0.15);
        for (let i = 0; i < 3; i++) {
          const a = T * 2.2 + i * 2.09;
          g.fillStyle = 'rgba(255,247,194,.9)';
          g.fillRect(Math.round(l.x + Math.cos(a) * 9), Math.round(l.y - 4 + Math.sin(a) * 6), 1, 1);
        }
      }
    }
    g.globalCompositeOperation = 'source-over';
    // lit lantern sprites over darkness for crispness
    for (const l of lanterns) {
      if (l.on > 0) {
        g.globalAlpha = Math.min(1, l.on / 2);
        g.drawImage(LOTUS, l.x - 5, l.y - 8);
        g.globalAlpha = 1;
      }
    }
    // bat eyes
    for (const b of bats) {
      const fr = Math.floor(b.t * 8) % 2, ex = Math.round(b.x) - 6, ey = Math.round(b.y) - 3 + BAT_EYE_ROW[fr];
      g.fillStyle = '#ff4b5c';
      g.fillRect(ex + 5, ey, 1, 1);
      g.fillRect(ex + 7, ey, 1, 1);
    }
    // frog eyes, aim dots and tongue
    for (const f of frogs) {
      const jump = frogJump(f);
      const aim = f.st === 'aim';
      g.fillStyle = aim ? (Math.sin(T * 40) > 0 ? '#ff4b5c' : '#ffe46b') : 'rgba(216,208,112,.55)';
      g.fillRect(f.x - 3, f.y - 4 + jump, 1, 1);
      g.fillRect(f.x + 2, f.y - 4 + jump, 1, 1);
      if (aim && f.t < 0.4) {
        g.fillStyle = 'rgba(255,90,120,.45)';
        for (let s = 8; s < f.max; s += 6) {
          g.fillRect(Math.round(f.x + Math.cos(f.ang) * s), Math.round(f.y - 1 + Math.sin(f.ang) * s), 1, 1);
        }
      }
      if (f.len > 0) {
        g.strokeStyle = '#e25a7a';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(f.x, f.y - 1);
        const tx = f.x + Math.cos(f.ang) * f.len, ty = f.y - 1 + Math.sin(f.ang) * f.len;
        g.lineTo(tx, ty);
        g.stroke();
        g.fillStyle = '#ff8fb8';
        g.fillRect(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3);
      }
    }
    // firefly
    if (state !== 'over') {
      const blink = P.inv > 0 && Math.floor(T * 16) % 2 === 0;
      if (!blink) {
        let yy = P.y;
        if (state === 'dying') yy += (1.6 - dieT) * 10;
        const fr = Math.floor(P.anim * 14) % 2, img = (P.face > 0 ? FLY : FLYL)[fr];
        if (state === 'dying') g.globalAlpha = Math.max(0, dieT / 1.6);
        g.drawImage(img, Math.round(P.x) - 4, Math.round(yy) - 4);
        const ax = P.face > 0 ? Math.round(P.x) - 3 : Math.round(P.x) + 2;
        g.globalCompositeOperation = 'lighter';
        glow(ax, yy, 5, 'rgba(255,240,150,A)', 0.7 * (P.light / 100 * 0.6 + 0.4));
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
      }
    }
    // particles
    for (const p of parts) {
      g.globalAlpha = Math.min(1, p.l * 2);
      g.fillStyle = p.c;
      g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    g.globalAlpha = 1;
    for (const f of floats) drawPixelText(g, f.s, f.x, f.y, f.c, Math.min(1, f.t * 2));
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { setWorld, render };
}
