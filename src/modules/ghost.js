// 疊影模式（TASK-09，Claude）
// 把原影片半透明疊在「我的鏡頭」視窗上，直接對齊舞者的動作。
// - 透明度、大小、黑白、鏡像可調；「調整位置」模式下拖曳移動、雙指／滾輪縮放
// - 只適用上傳檔案和影片直連（YouTube、TikTok、抖音的畫面拿不到）
// - 疊影的 canvas 不接收點擊，不會擋到錄影按鈕；調整位置時才蓋一層透明的操作層
import { iconHTML } from './icons.js';
import './ghost.css';

const MAX_W = 960; // 疊影畫面的最大寬度（省效能）
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function initGhost(player, camera) {
  const pane = document.getElementById('camera-pane');
  const src = document.getElementById('source-video');
  const srcMirrorBtn = document.getElementById('source-mirror');

  // ---------- 狀態 ----------
  const st = Object.assign(
    { on: false, opacity: 0.4, gray: false, mirror: null, x: 0, y: 0, s: 1 },
    load('cuerina.ghost', {}),
  );
  st.on = false; // 每次打開網頁預設關閉
  const persist = () => save('cuerina.ghost', { opacity: st.opacity, gray: st.gray, mirror: st.mirror, x: st.x, y: st.y, s: st.s });
  // 鏡像預設跟原影片的鏡像設定一樣
  const isMirror = () => (st.mirror ?? src.classList.contains('mirrored'));
  const available = () => (player.kind === 'file' || player.kind === 'url') && src.videoWidth > 0;

  // ---------- 元件 ----------
  const canvas = document.createElement('canvas');
  canvas.className = 'ghost-canvas';
  canvas.hidden = true;
  const ctx = canvas.getContext('2d');

  const adjust = document.createElement('div');
  adjust.className = 'ghost-adjust';
  adjust.hidden = true;
  adjust.innerHTML = `<div class="ghost-adjust-hint">拖曳移動 · 雙指或滾輪縮放</div>
    <button class="ghost-done">完成</button>`;

  const btn = document.createElement('button');
  btn.className = 'pane-btn cam-tool ghost-btn';
  btn.title = '疊影：把原影片疊在鏡頭上';
  btn.setAttribute('aria-label', '疊影');
  btn.innerHTML = iconHTML('layers');

  const panel = document.createElement('div');
  panel.className = 'cam-panel ghost-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '疊影');
  panel.innerHTML = `
    <div class="cp-head">
      <span class="cp-title">疊影</span>
      <button class="cp-icon cp-close" title="關閉（疊影會保持開著）" aria-label="關閉">${iconHTML('close')}</button>
    </div>
    <div class="cp-msg" hidden>疊影只能用在「上傳影片」或影片直連。YouTube、TikTok、抖音的畫面拿不到，請下載影片後上傳。</div>
    <div class="cp-body">
      <label class="cp-switch"><input type="checkbox" class="g-on"><span>顯示疊影</span></label>
      <label class="cp-row"><span>透明度</span><input type="range" class="g-op" min="10" max="90" step="5"><output class="g-op-v"></output></label>
      <label class="cp-row"><span>大小</span><input type="range" class="g-size" min="40" max="250" step="5"><output class="g-size-v"></output></label>
      <div class="cp-chips">
        <button class="cp-chip g-gray" aria-pressed="false">黑白</button>
        <button class="cp-chip g-mirror" aria-pressed="false">鏡像</button>
        <button class="cp-chip g-move">${iconHTML('move')}調整位置</button>
        <button class="cp-chip g-reset">重設</button>
      </div>
    </div>`;
  pane.append(canvas, adjust, panel, btn);
  // 舊版瀏覽器不支援 overflow: clip 時的保險：被捲動就立刻捲回來
  pane.addEventListener('scroll', () => { pane.scrollLeft = 0; pane.scrollTop = 0; });

  const $ = (s) => panel.querySelector(s);
  const onBox = $('.g-on'), op = $('.g-op'), size = $('.g-size');
  const msg = $('.cp-msg'), body = $('.cp-body');

  // ---------- 位置與大小 ----------
  let baseW = 0, baseH = 0;
  function layout() {
    if (!src.videoWidth) return;
    const pw = pane.clientWidth, ph = pane.clientHeight;
    const ar = src.videoWidth / src.videoHeight;
    // 和影片一樣用「完整放進框內」的大小當基準
    if (pw / ph > ar) { baseH = ph; baseW = ph * ar; } else { baseW = pw; baseH = pw / ar; }
    const w = Math.min(MAX_W, src.videoWidth);
    if (canvas.width !== w) { canvas.width = w; canvas.height = Math.round(w / ar); }
    canvas.style.width = baseW + 'px';
    canvas.style.height = baseH + 'px';
    apply();
  }
  function apply() {
    canvas.style.transform =
      `translate(-50%, -50%) translate(${st.x * baseW}px, ${st.y * baseH}px) scale(${st.s}) scaleX(${isMirror() ? -1 : 1})`;
    canvas.style.opacity = st.opacity;
    canvas.classList.toggle('gray', st.gray);
    op.value = Math.round(st.opacity * 100);
    $('.g-op-v').textContent = op.value + '%';
    size.value = Math.round(st.s * 100);
    $('.g-size-v').textContent = size.value + '%';
    $('.g-gray').setAttribute('aria-pressed', st.gray);
    $('.g-mirror').setAttribute('aria-pressed', isMirror());
    onBox.checked = st.on;
    btn.classList.toggle('active', st.on);
  }
  new ResizeObserver(layout).observe(pane);

  // ---------- 畫面更新 ----------
  let running = false;
  function draw() {
    if (src.readyState >= 2) ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  }
  function loop() {
    if (!running) return;
    draw();
    if (src.requestVideoFrameCallback) src.requestVideoFrameCallback(loop);
    else requestAnimationFrame(loop);
  }
  function refresh() {
    const show = st.on && available();
    canvas.hidden = !show;
    if (show) {
      layout();
      draw();
      if (!running) { running = true; loop(); }
    } else {
      running = false;
    }
    if (!panel.hidden) syncPanel();
    apply();
  }
  // 暫停時跳時間，畫面也要跟著換
  src.addEventListener('seeked', () => st.on && draw());
  src.addEventListener('loadeddata', refresh);
  src.addEventListener('play', () => { if (st.on && available() && !running) { running = true; loop(); } });
  player.on('reset', () => { setAdjust(false); refresh(); });
  player.on('loaded', refresh);
  srcMirrorBtn.addEventListener('click', () => setTimeout(apply, 0));

  // ---------- 面板 ----------
  function syncPanel() {
    const ok = available();
    msg.hidden = ok;
    body.hidden = !ok;
  }
  function openPanel(on) {
    panel.hidden = !on;
    if (on) { syncPanel(); apply(); document.dispatchEvent(new CustomEvent('cam-panel', { detail: 'ghost' })); }
  }
  // 同一時間只開一個鏡頭工具面板
  document.addEventListener('cam-panel', (e) => { if (e.detail !== 'ghost') panel.hidden = true; });
  btn.onclick = () => {
    if (panel.hidden && !st.on && available()) { st.on = true; refresh(); }
    openPanel(panel.hidden);
  };
  $('.cp-close').onclick = () => openPanel(false);
  onBox.onchange = () => { st.on = onBox.checked; if (!st.on) setAdjust(false); refresh(); };
  op.oninput = () => { st.opacity = op.value / 100; apply(); persist(); };
  size.oninput = () => { st.s = size.value / 100; apply(); persist(); };
  $('.g-gray').onclick = () => { st.gray = !st.gray; apply(); persist(); };
  $('.g-mirror').onclick = () => { st.mirror = !isMirror(); apply(); persist(); };
  $('.g-reset').onclick = () => { Object.assign(st, { x: 0, y: 0, s: 1, mirror: null }); apply(); persist(); };
  $('.g-move').onclick = () => { if (!st.on) { st.on = true; refresh(); } setAdjust(true); };
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); openPanel(false); } });

  // ---------- 調整位置：拖曳、雙指、滾輪 ----------
  function setAdjust(on) {
    adjust.hidden = !on;
    pane.classList.toggle('ghost-adjusting', on);
    if (on) openPanel(false);
  }
  adjust.querySelector('.ghost-done').onclick = (e) => { e.stopPropagation(); setAdjust(false); openPanel(true); };
  const pts = new Map();
  let start = null;
  const clampS = (v) => Math.min(2.5, Math.max(0.4, v));
  adjust.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.ghost-done')) return;
    adjust.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    begin();
  });
  function begin() {
    const p = [...pts.values()];
    start = { x: st.x, y: st.y, s: st.s, p: p.map((q) => ({ ...q })) };
    if (p.length >= 2) start.d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
  }
  adjust.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = [...pts.values()];
    if (p.length >= 2 && start.d) {
      st.s = clampS(start.s * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / start.d);
    } else if (baseW) {
      st.x = start.x + (p[0].x - start.p[0].x) / baseW;
      st.y = start.y + (p[0].y - start.p[0].y) / baseH;
    }
    apply();
  });
  const end = (e) => { pts.delete(e.pointerId); begin(); persist(); };
  adjust.addEventListener('pointerup', end);
  adjust.addEventListener('pointercancel', end);
  adjust.addEventListener('wheel', (e) => {
    e.preventDefault();
    st.s = clampS(st.s * Math.exp(-e.deltaY * 0.0015));
    apply(); persist();
  }, { passive: false });

  apply();
  return { refresh, get state() { return { ...st }; } };
}
