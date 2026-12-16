export const W = 256, H = 256;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
export const between = (rand, a, b) => a + rand() * (b - a);
