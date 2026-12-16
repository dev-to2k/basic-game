import { W, H, dist, between } from './util.js';

export function genPads(rand) {
  const pads = [];
  let tries = 0;
  while (pads.length < 17 && tries < 2000) {
    tries++;
    const r = Math.round(between(rand, 8, 14));
    const x = between(rand, r + 12, W - r - 12);
    const y = between(rand, r + 28, H - r - 14);
    if (pads.every((p) => dist(p.x, p.y, x, y) > p.r + r + 9)) {
      pads.push({ x: Math.round(x), y: Math.round(y), r, notch: between(rand, 0, 6.28), used: null });
    }
  }
  return pads;
}

export function genShimmer(rand) {
  const shimmer = [];
  for (let i = 0; i < 60; i++) {
    shimmer.push({
      x: between(rand, 4, W - 4) | 0,
      y: between(rand, 24, H - 6) | 0,
      ph: between(rand, 0, 6.28),
      w: between(rand, 2, 5) | 0,
    });
  }
  return shimmer;
}

export function paintBackground(ctx, pads, rand) {
  const R = (a, b) => between(rand, a, b);
  // water
  for (let y = 0; y < H; y++) {
    const t = y / H;
    ctx.fillStyle = `rgb(${Math.round(14 - t * 5)},${Math.round(22 - t * 8)},${Math.round(66 - t * 18)})`;
    ctx.fillRect(0, y, W, 1);
  }
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#0a1030' : '#18245c';
    ctx.fillRect(R(0, W) | 0, R(0, H) | 0, R(2, 6) | 0, 1);
  }
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = rand() < 0.3 ? '#8e9ad8' : '#3f4c94';
    ctx.fillRect(R(0, W) | 0, R(0, H) | 0, 1, 1);
  }
  // moon reflection
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = 'rgba(220,226,255,' + (0.25 - i * 0.015) + ')';
    ctx.fillRect((196 - R(0, 10)) | 0, 40 + i * 4, R(6, 16) | 0, 1);
  }
  // reeds along edges
  const reed = (x, base, hgt) => {
    ctx.fillStyle = '#16351f';
    ctx.fillRect(x, base - hgt, 1, hgt);
    if (rand() < 0.5) {
      ctx.fillStyle = '#4a2e1c';
      ctx.fillRect(x, base - hgt - 3, 2, 4);
    }
  };
  for (let x = 0; x < W; x += R(2, 5)) reed(x | 0, H, R(4, 13) | 0);
  for (let y = 30; y < H; y += R(3, 7)) {
    ctx.fillStyle = '#16351f';
    const l = R(4, 10) | 0;
    ctx.fillRect(0, y | 0, l, 1);
    // the right-hand reed sits 2px lower; past the bottom edge it would be clipped anyway
    if (((y + 2) | 0) < H) ctx.fillRect(W - l, (y + 2) | 0, l, 1);
  }
  // pads
  for (const p of pads) {
    for (let j = -p.r; j <= p.r; j++) {
      for (let i = -p.r; i <= p.r; i++) {
        const d = Math.hypot(i, j * 1.12);
        if (d > p.r) continue;
        let a = Math.atan2(j, i) - p.notch;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        if (Math.abs(a) < 0.32 && d > 1.5) continue;
        let c = '#24603b';
        if (d > p.r - 1.3) c = '#153d26';
        else if (i < 0 && j < 0 && d > p.r * 0.5) c = '#2f7d4f';
        else if ((i + j) % 5 === 0 && d < p.r - 2) c = '#1d5236';
        ctx.fillStyle = c;
        ctx.fillRect(p.x + i, p.y + j, 1, 1);
      }
    }
  }
}
