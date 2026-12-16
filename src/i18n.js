export const STRINGS = {
  vi: {
    startTitle: 'Đom Đóm Đêm Sen',
    startText: 'Bay tới bông sen đang lấp lánh để thắp đèn. Nhặt giọt sáng để ánh sáng không cạn.',
    startBtn: 'Bắt đầu',
    pauseTitle: 'Tạm dừng',
    resumeBtn: 'Chơi tiếp',
    overTitle: 'Ánh sáng đã tắt',
    againBtn: 'Chơi lại',
    reviveBtn: 'Hồi sinh (xem quảng cáo)',
    adUnavailable: 'Hiện chưa có quảng cáo.',
    canvasLabel: 'Màn chơi Đom Đóm Đêm Sen',
    lightLabel: 'Ánh sáng',
    dashLabel: 'Lướt',
    points: '{n} điểm',
    overInfo: 'Thắp {lit} đèn sen, sống {sec} giây, chuỗi dài nhất x{combo}.',
    newBest: 'Kỷ lục mới!',
    best: 'Kỷ lục: {n}',
    soundOn: 'Âm thanh: bật',
    soundOff: 'Âm thanh: tắt',
    dashBtn: 'LƯỚT',
    hintKeys: 'Di chuyển: WASD hoặc phím mũi tên, hoặc rê chuột. Lướt: Space hoặc click. Tạm dừng: P hoặc Esc. Tắt/bật âm thanh: M.',
    hintTouch: 'Kéo ngón tay ở bất kỳ đâu trên màn chơi để di chuyển. Lướt: bấm nút LƯỚT.'
  },
  en: {
    startTitle: 'Firefly Lotus Night',
    startText: 'Fly to the shimmering lotus to light its lantern. Collect light drops so your glow never fades.',
    startBtn: 'Start',
    pauseTitle: 'Paused',
    resumeBtn: 'Resume',
    overTitle: 'Your light went out',
    againBtn: 'Play again',
    reviveBtn: 'Revive (watch ad)',
    adUnavailable: 'No ad available right now.',
    canvasLabel: 'Firefly Lotus Night game screen',
    lightLabel: 'Light',
    dashLabel: 'Dash',
    points: '{n} points',
    overInfo: 'Lit {lit} lotus lanterns, survived {sec}s, best combo x{combo}.',
    newBest: 'New best!',
    best: 'Best: {n}',
    soundOn: 'Sound: on',
    soundOff: 'Sound: off',
    dashBtn: 'DASH',
    hintKeys: 'Move: WASD or arrow keys, or the mouse. Dash: Space or click. Pause: P or Esc. Mute/unmute: M.',
    hintTouch: 'Drag anywhere on the play area to move. Dash: tap the DASH button.'
  }
};

export function pickLang(locale) {
  return String(locale || '').toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

export function t(lang, key, vars) {
  const table = Object.hasOwn(STRINGS, lang) ? STRINGS[lang] : STRINGS.en;
  if (!Object.hasOwn(table, key)) return key;
  const s = table[key];
  if (!vars || typeof vars !== 'object') return s;
  return s.replace(/\{(\w+)\}/g, (m, name) => (Object.hasOwn(vars, name) ? String(vars[name]) : m));
}
