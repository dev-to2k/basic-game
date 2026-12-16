import { W, H, clamp } from './util.js';
import { buildSprites, drawPixelText } from './sprites.js';
import { createAudio } from './audio.js';
import { genPads, genShimmer, paintBackground } from './world.js';
import { createGame } from './game.js';
import { createRenderer } from './render.js';
import { t, pickLang } from './i18n.js';
import { createPlatform } from './platform.js';

const $ = id => document.getElementById(id);
const makeCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
};

const cv = $('cv');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;

let storage = null;
try { storage = localStorage; } catch (e) { storage = null; }
const audio = createAudio(storage);
const platform = createPlatform(window);
let adOpen = false;
let adsUnavailable = false; // set after a rewarded ad fails, e.g. ads are off in Basic launch
let lang = 'vi';

const sfx = {
  ...audio.sfx,
  hit() {
    audio.sfx.hit();
    try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* ignore */ }
  },
};
const game = createGame({ rand: Math.random, sfx });
const renderer = createRenderer(ctx, { sprites: buildSprites(makeCanvas), drawPixelText, makeCanvas });

let best = 0;
try { best = +localStorage.getItem('domdom-best') || 0; } catch (e) { best = 0; }
let runBest = best;

let pads = [];
function newWorld() {
  pads = genPads(Math.random);
  const bg = makeCanvas(W, H);
  paintBackground(bg.getContext('2d'), pads, Math.random);
  renderer.setWorld(bg, genShimmer(Math.random));
}

/* ---------- flow ---------- */
function show(id, on) { $(id).hidden = !on; }
function start() {
  audio.init();
  newWorld();
  game.start(pads);
  runBest = best;
  show('ovStart', false); show('ovOver', false); show('ovPause', false); show('adMsg', false);
  platform.gameplayStart();
}
function togglePause() {
  if (game.state === 'play') { game.togglePause(); show('ovPause', true); platform.gameplayStop(); }
  else if (game.state === 'pause') { game.togglePause(); show('ovPause', false); audio.init(); platform.gameplayStart(); }
}
function gameOver() {
  platform.gameplayStop();
  const score = game.score;
  if (score > best) {
    best = score;
    try { localStorage.setItem('domdom-best', String(best)); } catch (e) { /* ignore */ }
  }
  const nb = score > runBest;
  $('fScore').textContent = t(lang, 'points', { n: score });
  $('fInfo').textContent = t(lang, 'overInfo', { lit: game.lit, sec: Math.floor(game.time), combo: Math.max(1, game.maxCombo) });
  $('fBest').textContent = nb ? t(lang, 'newBest') : t(lang, 'best', { n: best });
  $('bRevive').disabled = false;
  show('bRevive', platform.canRewarded() && !game.revived && !adsUnavailable);
  show('adMsg', false);
  show('ovOver', true);
  setTimeout(() => $('bAgain').focus({ preventScroll: true }), 50);
}
function playAgain() {
  if (adOpen) return;
  adOpen = true;
  let started = false;
  platform.midgame({
    onStart() { started = true; audio.setAdMute(true); platform.gameplayStop(); },
    onDone() {
      adOpen = false;
      if (started) audio.setAdMute(false);
      start();
    },
  });
}
function revive() {
  if (adOpen || game.state !== 'over' || game.revived) return;
  adOpen = true;
  $('bRevive').disabled = true;
  let started = false;
  platform.rewarded({
    onStart() { started = true; audio.setAdMute(true); platform.gameplayStop(); },
    onReward() {
      if (!game.revive()) return;
      show('ovOver', false);
      platform.gameplayStart();
    },
    onDone(ok) {
      adOpen = false;
      if (started) audio.setAdMute(false);
      if (!ok) { adsUnavailable = true; show('bRevive', false); show('adMsg', true); }
    },
  });
}
function pageLang() {
  if (String(document.documentElement.lang || '').toLowerCase().startsWith('vi')) return 'vi';
  return pickLang(platform.locale() || navigator.language);
}
function applyLang() {
  lang = pageLang();
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(lang, el.getAttribute('data-i18n'));
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(lang, el.getAttribute('data-i18n-aria')));
  for (const el of document.querySelectorAll('[data-i18n-title]')) el.setAttribute('title', t(lang, el.getAttribute('data-i18n-title')));
  soundLabel();
  $('bestS').textContent = best ? t(lang, 'best', { n: best }) : '';
}
function soundLabel() { $('snd').textContent = t(lang, audio.isMuted() ? 'soundOff' : 'soundOn'); }
function toggleSound() { audio.toggleMute(); soundLabel(); }

/* ---------- input ---------- */
const keys = {};
let mouse = null, mouseAt = -9, dragging = false, last = null;
function toLogical(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && game.state !== 'title' && game.state !== 'over') e.preventDefault();
  if (adOpen) return;
  if (k === 'p' || k === 'escape') { togglePause(); return; }
  if (k === 'm') { toggleSound(); return; }
  if (k === ' ' || k === 'shift' || k === 'j' || k === 'k') { if (!e.repeat) game.dash(); return; }
  if (k === 'enter' && game.state === 'title') { if (document.activeElement && document.activeElement.tagName === 'BUTTON') return; start(); return; }
  if (k === 'enter' && game.state === 'over') { if (document.activeElement && document.activeElement.tagName === 'BUTTON') return; playAgain(); return; }
  keys[k] = true;
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  if (game.state === 'play') togglePause();
});
const wrap = $('wrap');
wrap.addEventListener('pointerdown', e => {
  if (adOpen) return;
  if (e.target.closest('button')) return;
  if (e.pointerType === 'mouse') { if (e.button === 0) game.dash(); return; }
  dragging = true; last = toLogical(e);
  game.tgt = { x: game.P.x, y: game.P.y };
  try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  e.preventDefault();
});
wrap.addEventListener('pointermove', e => {
  if (adOpen) return;
  const p = toLogical(e);
  if (e.pointerType === 'mouse') { mouse = p; mouseAt = game.time; return; }
  if (!dragging || !last) return;
  game.tgt.x = clamp(game.tgt.x + (p.x - last.x) * 1.6, 6, W - 6);
  game.tgt.y = clamp(game.tgt.y + (p.y - last.y) * 1.6, 22, H - 6);
  last = p; e.preventDefault();
});
const endDrag = () => { dragging = false; last = null; };
wrap.addEventListener('pointerup', endDrag);
wrap.addEventListener('pointercancel', endDrag);
wrap.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') mouse = null; });
$('dash').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!adOpen) game.dash(); });
$('dash').addEventListener('click', e => e.preventDefault());

soundLabel();
$('snd').addEventListener('click', () => { if (adOpen) return; audio.init(); toggleSound(); });
$('bStart').addEventListener('click', start);
$('bAgain').addEventListener('click', playAgain);
$('bRevive').addEventListener('click', revive);
$('bResume').addEventListener('click', togglePause);
document.addEventListener('visibilitychange', () => { if (document.hidden && game.state === 'play') togglePause(); });
applyLang();

/* ---------- hud ---------- */
const hud = { sc: $('sc'), lb: $('lb'), combo: $('combo'), tm: $('tm') };
let hudLast = '';
function drawHud() {
  const { score, combo, time, P } = game;
  const s = score + '|' + Math.round(P.light) + '|' + combo + '|' + Math.floor(time);
  if (s === hudLast) return;
  hudLast = s;
  hud.sc.textContent = score;
  hud.lb.style.width = Math.max(0, P.light) + '%';
  hud.lb.classList.toggle('low', P.light < 30);
  hud.combo.textContent = combo > 1 ? 'x' + combo : '';
  hud.tm.textContent = Math.floor(time) + 's';
}

/* ---------- loop ---------- */
function readInput() {
  const kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  const ky = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  return { kx, ky, mouse, mouseFresh: !!mouse && game.time - mouseAt < 3, dragging };
}
let prev = 0, T = 0;
function frame(ts) {
  const dt = Math.min(0.05, prev ? (ts - prev) / 1000 : 0);
  prev = ts; T += dt;
  const playing = game.state === 'play';
  if (game.update(dt, readInput()) === 'over') gameOver();
  if (playing) audio.music(dt);
  renderer.render(game, T);
  drawHud();
  requestAnimationFrame(frame);
}

newWorld();
game.reset(pads);
requestAnimationFrame(frame);
platform.init().then(() => {
  applyLang();
  platform.loadingStop();
  if (game.state === 'play') platform.gameplayStart();
});
