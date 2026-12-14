// 主題顏色：色票（Pantone 2026 Cloud Dancer 系列）＋ 光譜自訂 ＋ 我的色票
// 使用者選一個顏色，整個介面的背景、面板、重點色、文字色都由它自動推算。
// - 很淡的顏色（像 Pantone 粉彩）：直接當背景，重點色用同色相的深色
// - 中等亮度的鮮豔顏色：當重點色，背景用同色相的淡色
// - 很深的顏色：深色模式
import { iconHTML } from './icons.js';

export const DEFAULT_COLOR = '#F0EEE9'; // PANTONE 11-4201 Cloud Dancer

export const PRESETS = [
  { name: 'Cloud Dancer', code: '11-4201', hex: '#F0EEE9' },
  { name: 'Raindrops on Roses', code: '11-1400', hex: '#EAD8DC' },
  { name: 'Peach Dust', code: '12-1107', hex: '#EDD9CC' },
  { name: 'Lemon Icing', code: '11-0515', hex: '#F3ECC8' },
  { name: 'Ice Melt', code: '13-4306', hex: '#D6E4F1' },
  { name: 'Nimbus Cloud', code: '13-4108', hex: '#D5D5D7' },
];

// ---------- 顏色換算 ----------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function normHex(s) {
  s = String(s).trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toUpperCase() : null;
}
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1);
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}
const mix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(...A.map((v, i) => v + (B[i] - v) * t)); };
const rgba = (hex, a) => `rgba(${hexToRgb(hex).join(',')},${a})`;
function hsvToHex(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return rgbToHex(f(5) * 255, f(3) * 255, f(1) * 255);
}
function hexToHsv(hex) {
  const [r, g, b] = hexToRgb(hex).map((x) => x / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = (mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return [(h + 360) % 360, mx ? d / mx : 0, mx];
}

// ---------- 由一個顏色推算整套介面顏色 ----------
export function deriveTheme(hex) {
  const [h, s, l] = rgbToHsl(...hexToRgb(hex));
  const neutral = s < 0.25; // 接近白、灰、米色：重點色用深墨色，比較高級
  let bg, accent, dark = false;
  if (l >= 0.8) {
    bg = hex;
    accent = neutral
      ? hslToHex(h, s * 0.6, 0.2)
      : hslToHex(h, clamp(s * 0.8 + 0.08, 0.25, 0.42), 0.5);
  } else if (l >= 0.25) {
    bg = hslToHex(h, Math.min(s, 0.35), 0.94);
    accent = hslToHex(h, s, clamp(l, 0.38, 0.55));
  } else {
    dark = true;
    bg = hex;
    accent = neutral ? hslToHex(h, s * 0.6, 0.88) : hslToHex(h, Math.max(s, 0.4), 0.72);
  }
  const [ah, as, al] = rgbToHsl(...hexToRgb(accent));
  // 漸層第二色：同色相、稍微亮一點（不換色相，避免變成怪顏色）
  const accent2 = hslToHex(ah + 6, as * 0.9, clamp(al + (dark ? -0.08 : 0.1), 0, 0.9));
  const ink = dark ? '#FFFFFF' : '#000000';
  const ts = Math.min(s, 0.22);
  const lineBase = hslToHex(h, ts, dark ? 0.9 : 0.2);
  return {
    dark,
    '--bg': bg,
    '--bg-glow': rgba(mix(bg, '#FFFFFF', dark ? 0.12 : 0.7), dark ? 0.35 : 0.8),
    '--surface': rgba(mix(bg, '#FFFFFF', dark ? 0.07 : 0.55), dark ? 0.78 : 0.72),
    '--surface-solid': mix(bg, '#FFFFFF', dark ? 0.08 : 0.7),
    '--raised': mix(bg, '#FFFFFF', dark ? 0.12 : 0.82),
    '--raised-hover': mix(bg, ink, dark ? 0.2 : 0.06),
    '--field': mix(bg, dark ? '#000000' : '#FFFFFF', dark ? 0.2 : 0.9),
    '--pane': mix(bg, dark ? '#000000' : '#FFFFFF', dark ? 0.35 : 0.45),
    '--line': rgba(lineBase, 0.1),
    '--line-strong': rgba(lineBase, dark ? 0.18 : 0.17),
    '--text': hslToHex(h, ts, dark ? 0.95 : 0.14),
    '--text-2': hslToHex(h, Math.min(s, 0.16), dark ? 0.75 : 0.36),
    '--muted': hslToHex(h, Math.min(s, 0.12), dark ? 0.58 : 0.54),
    '--accent': accent,
    '--accent-2': accent2,
    '--accent-soft': rgba(accent, dark ? 0.2 : 0.1),
    '--accent-glow': rgba(accent, dark ? 0.35 : 0.22),
    '--on-accent': dark ? hslToHex(ah, 0.3, 0.12) : '#FFFFFF',
    '--shadow-color': dark ? 'rgba(0,0,0,0.45)' : rgba(hslToHex(h, Math.min(s, 0.3), 0.3), 0.12),
  };
}

export function applyTheme(hex) {
  const t = deriveTheme(hex);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(t)) if (k.startsWith('--')) root.style.setProperty(k, v);
  root.dataset.theme = t.dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t['--bg']);
}

// ---------- 介面：主題面板 ----------
export function initTheme() {
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  let current = normHex(load('theme.color', DEFAULT_COLOR)) || DEFAULT_COLOR;
  let mine = load('theme.mine', []).map(normHex).filter(Boolean);
  applyTheme(current);

  const btn = document.getElementById('theme-btn');
  const panel = document.createElement('div');
  panel.className = 'theme-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '主題顏色');
  panel.innerHTML = `
    <div class="tp-head">
      <span class="tp-title">主題顏色</span>
      <button class="icon-btn tp-close" title="關閉">${iconHTML('close')}</button>
    </div>
    <div class="tp-current">
      <span class="tp-chip"></span>
      <div class="tp-meta"><div class="tp-name"></div><div class="tp-code"></div></div>
    </div>
    <div class="tp-label">Pantone 2026 · Cloud Dancer 色票</div>
    <div class="swatches tp-presets"></div>
    <div class="tp-label">光譜自訂</div>
    <div class="sv"><div class="sv-thumb"></div></div>
    <input type="range" class="hue" min="0" max="359" step="1" aria-label="色相" />
    <div class="hex-row">
      <label class="hex-field"><span>#</span><input type="text" class="hex-input" maxlength="7" spellcheck="false" autocapitalize="off" aria-label="色碼" /></label>
      <button class="btn btn-sm tp-add" title="把目前的顏色加入「我的色票」">${iconHTML('plus')}<span>收藏</span></button>
    </div>
    <div class="tp-label tp-mine-label">我的色票</div>
    <div class="swatches tp-mine"></div>
    <button class="tp-reset">重設為預設（Cloud Dancer）</button>
  `;
  document.body.appendChild(panel);

  const $ = (s) => panel.querySelector(s);
  const presetsEl = $('.tp-presets'), mineEl = $('.tp-mine'), mineLabel = $('.tp-mine-label');
  const sv = $('.sv'), thumb = $('.sv-thumb'), hue = $('.hue'), hexInput = $('.hex-input');

  let [H, S, V] = hexToHsv(current);

  const swatch = (hex, title, removable) => {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.style.setProperty('--c', hex);
    b.dataset.hex = hex;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', () => setColor(hex, true));
    if (removable) {
      b.addEventListener('contextmenu', (e) => { e.preventDefault(); removeMine(hex); });
      const x = document.createElement('span');
      x.className = 'swatch-x';
      x.title = '刪除';
      x.addEventListener('click', (e) => { e.stopPropagation(); removeMine(hex); });
      b.appendChild(x);
    }
    return b;
  };
  PRESETS.forEach((p) => presetsEl.appendChild(swatch(p.hex, `${p.name}  PANTONE ${p.code}`)));
  const renderMine = () => {
    mineEl.innerHTML = '';
    mine.forEach((hex) => mineEl.appendChild(swatch(hex, `${hex}（點右上角 × 刪除）`, true)));
    mineEl.hidden = mineLabel.hidden = mine.length === 0;
    markSelected();
  };
  const removeMine = (hex) => { mine = mine.filter((m) => m !== hex); save('theme.mine', mine); renderMine(); };

  function markSelected() {
    panel.querySelectorAll('.swatch').forEach((el) => el.classList.toggle('selected', el.dataset.hex === current));
  }

  function renderPicker() {
    sv.style.setProperty('--hue', hsvToHex(H, 1, 1));
    thumb.style.left = S * 100 + '%';
    thumb.style.top = (1 - V) * 100 + '%';
    thumb.style.background = current;
    hue.value = Math.round(H);
    if (document.activeElement !== hexInput) hexInput.value = current.slice(1);
    const p = PRESETS.find((x) => x.hex === current);
    $('.tp-chip').style.background = current;
    $('.tp-name').textContent = p ? p.name : '自訂顏色';
    $('.tp-code').textContent = p ? `PANTONE ${p.code} · ${current}` : current;
    markSelected();
  }

  function setColor(hex, syncHsv) {
    hex = normHex(hex);
    if (!hex) return;
    current = hex;
    if (syncHsv) {
      const [h, s, v] = hexToHsv(hex);
      if (s > 0.001) H = h; // 灰色沒有色相，保留原本的
      S = s; V = v;
    }
    applyTheme(current);
    save('theme.color', current);
    renderPicker();
  }

  // 光譜：飽和度 / 明度方塊
  const fromPointer = (e) => {
    const r = sv.getBoundingClientRect();
    S = clamp((e.clientX - r.left) / r.width, 0, 1);
    V = 1 - clamp((e.clientY - r.top) / r.height, 0, 1);
    setColor(hsvToHex(H, S, V), false);
  };
  sv.addEventListener('pointerdown', (e) => { e.preventDefault(); sv.setPointerCapture(e.pointerId); fromPointer(e); });
  sv.addEventListener('pointermove', (e) => sv.hasPointerCapture(e.pointerId) && fromPointer(e));
  hue.addEventListener('input', () => { H = Number(hue.value); setColor(hsvToHex(H, S, V), false); });
  hexInput.addEventListener('input', () => { const h = normHex(hexInput.value); if (h) setColor(h, true); });
  hexInput.addEventListener('blur', renderPicker);

  $('.tp-add').addEventListener('click', () => {
    if (!mine.includes(current) && !PRESETS.some((p) => p.hex === current)) {
      mine = [current, ...mine].slice(0, 16);
      save('theme.mine', mine);
      renderMine();
    }
  });
  $('.tp-reset').addEventListener('click', () => setColor(DEFAULT_COLOR, true));

  // 開關面板
  const open = (on) => {
    panel.hidden = !on;
    btn.classList.toggle('active', on);
    if (on) renderPicker();
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); open(panel.hidden); });
  $('.tp-close').addEventListener('click', () => open(false));
  document.addEventListener('pointerdown', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) open(false);
  });
  document.addEventListener('keydown', (e) => e.key === 'Escape' && open(false));

  renderMine();
  renderPicker();
  return { setColor, get color() { return current; } };
}
