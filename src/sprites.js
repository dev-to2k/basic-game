const FP = { g: '#e8c547', G: '#fff7c2', b: '#6b4a33', h: '#22182c', w: '#9fbbe8', W: '#eef5ff', k: '#3a2a22' };
const BP = { k: '#2a1f3d', K: '#4a3a70', R: '#7a2030' };
const FRP = { e: '#d8d070', E: '#fffbd0', p: '#141414', g: '#3f8f4a', G: '#6cc25b', d: '#24502c' };
const LP = { p: '#b23a6e', P: '#ff8fb8', Y: '#ffe46b', l: '#1d5236', L: '#2f7d4f' };

export const PALETTES = { FLY: FP, BAT: BP, FROG: FRP, BUD: LP, LOTUS: LP };

export const SPRITE_ROWS = {
  FLY: [
    ['...wW...', '..wWWw..', '...ww...', '.ggbbbh.', 'gGGbbbhh', '.ggbbbk.', '..k..k..'],
    ['........', '........', '........', '.ggbbbh.', 'gGGbbbhh', '.ggwWwk.', '..wWWw..']
  ],
  BAT: [
    ['kk.........kk', 'kKk.k...k.kKk', '.kKkkk.kkkKk.', '..kkkkkkkkk..', '....kRkRk....', '.....kkk.....'],
    ['.............', '....k...k....', '...kkkkkkk...', '.kKkkRkRkkKk.', 'kKkk.kkk.kkKk', 'kk.........kk']
  ],
  FROG: ['..eE....Ee..', '.eppe..eppe.', '.gggggggggg.', 'gggGGGGGGggg', 'ggGGggggGGgg', '.gggggggggg.', '.dd......dd.'],
  BUD: ['...........', '.....p.....', '....pPp....', '...pPPPp...', '...pPPPp...', '....pPp....', '.lllllllll.', 'lLLLLLLLLLl', '.lllllllll.'],
  LOTUS: ['..p..p..p..', '.pPp.P.pPp.', 'pPPpPYPpPPp', '.pPPYYYPPp.', '..ppPYPpp..', '...ppppp...', '.lllllllll.', 'lLLLLLLLLLl', '.lllllllll.']
};

export const BAT_EYE_ROW = [4, 3];

const mirror = (rows) => rows.map((r) => [...r].reverse().join(''));

function spr(makeCanvas, rows, pal) {
  const h = rows.length, w = rows[0].length, c = makeCanvas(w, h), x = c.getContext('2d');
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const ch = rows[j][i];
      if (ch !== '.' && pal[ch]) {
        x.fillStyle = pal[ch];
        x.fillRect(i, j, 1, 1);
      }
    }
  }
  return c;
}

export function buildSprites(makeCanvas) {
  const s = (rows, pal) => spr(makeCanvas, rows, pal);
  return {
    FLY: SPRITE_ROWS.FLY.map((r) => s(r, FP)),
    FLYL: SPRITE_ROWS.FLY.map((r) => s(mirror(r), FP)),
    BAT: SPRITE_ROWS.BAT.map((r) => s(r, BP)),
    FROG: s(SPRITE_ROWS.FROG, FRP),
    BUD: s(SPRITE_ROWS.BUD, LP),
    LOTUS: s(SPRITE_ROWS.LOTUS, LP)
  };
}

const FONT = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111',
  '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010',
  '8': '111101111101111', '9': '111101111001111', '+': '000010111010000', 'x': '000101010101000'
};

export function drawPixelText(ctx, s, x, y, color, alpha) {
  ctx.globalAlpha = alpha;
  const w = s.length * 4 - 1;
  const ox = Math.round(x - w / 2), oy = Math.round(y);
  for (const pass of [1, 0]) {
    ctx.fillStyle = pass ? '#120a20' : color;
    for (let k = 0; k < s.length; k++) {
      const f = FONT[s[k]];
      if (!f) continue;
      for (let i = 0; i < 15; i++) {
        if (f[i] === '1') ctx.fillRect(ox + k * 4 + (i % 3) + pass, oy + Math.floor(i / 3) + pass, 1, 1);
      }
    }
  }
  ctx.globalAlpha = 1;
}
