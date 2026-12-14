// 延遲鏡子（TASK-09，Claude）
// 鏡頭畫面延遲 3／5／8 秒才顯示：跳完一段，直接回頭看剛剛的自己，不用錄影。
// 做法：把鏡頭畫面縮小後存成一張張圖（ImageBitmap），畫出「N 秒前」的那一張。
// 為了 iPhone 的記憶體：手機用 480 寬、每秒 15 張；電腦用 640 寬、每秒 24 張。
// 最多存 8 秒多一點，舊的會立刻釋放。
import { iconHTML } from './icons.js';

const DELAYS = [0, 3, 5, 8];
const MOBILE = matchMedia('(pointer: coarse)').matches;
const W = MOBILE ? 480 : 640;
const FPS = MOBILE ? 15 : 24;

export function initDelayMirror(camera) {
  const pane = document.getElementById('camera-pane');
  const video = camera.video;
  const mirrorBtn = document.getElementById('camera-mirror');

  let delay = 0;
  let frames = []; // { t, bmp }
  let capTimer = null, raf = 0, busy = false;

  // ---------- 元件 ----------
  const view = document.createElement('canvas');
  view.className = 'delay-canvas';
  view.hidden = true;
  const vctx = view.getContext('2d');
  const grab = document.createElement('canvas');
  const gctx = grab.getContext('2d');

  const tag = document.createElement('div');
  tag.className = 'delay-tag';
  tag.hidden = true;

  const btn = document.createElement('button');
  btn.className = 'pane-btn cam-tool delay-btn';
  btn.title = '延遲鏡子：鏡頭晚幾秒才顯示';
  btn.setAttribute('aria-label', '延遲鏡子');
  btn.innerHTML = iconHTML('history') + '<span class="delay-badge" hidden></span>';
  const badge = btn.querySelector('.delay-badge');

  const menu = document.createElement('div');
  menu.className = 'cam-panel delay-panel';
  menu.hidden = true;
  menu.setAttribute('role', 'dialog');
  menu.setAttribute('aria-label', '延遲鏡子');
  menu.innerHTML = `
    <div class="cp-head">
      <span class="cp-title">延遲鏡子</span>
      <button class="cp-icon cp-close" title="關閉" aria-label="關閉">${iconHTML('close')}</button>
    </div>
    <p class="cp-desc">鏡頭畫面晚幾秒才出現。跳完一段，直接回頭看剛剛的自己。</p>
    <div class="cp-seg">${DELAYS.map((d) => `<button data-d="${d}">${d ? d + ' 秒' : '關'}</button>`).join('')}</div>`;
  pane.append(view, tag, menu, btn);

  // ---------- 擷取 ----------
  function clear() {
    frames.forEach((f) => f.bmp.close?.());
    frames = [];
  }
  async function capture() {
    if (busy || video.readyState < 2 || !video.videoWidth) return;
    busy = true;
    try {
      const h = Math.round(W * video.videoHeight / video.videoWidth);
      if (grab.width !== W || grab.height !== h) { grab.width = W; grab.height = h; }
      gctx.drawImage(video, 0, 0, W, h);
      const bmp = await createImageBitmap(grab);
      const now = performance.now();
      frames.push({ t: now, bmp });
      // 只留「延遲秒數＋0.5 秒」內的畫面
      const keepFrom = now - (delay + 0.5) * 1000;
      while (frames.length && frames[0].t < keepFrom) frames.shift().bmp.close?.();
    } catch {
      // 某一張失敗就跳過
    } finally {
      busy = false;
    }
  }

  // ---------- 顯示 ----------
  function render() {
    if (!delay) return;
    const target = performance.now() - delay * 1000;
    let pick = null;
    for (let i = frames.length - 1; i >= 0; i--) {
      if (frames[i].t <= target) { pick = frames[i]; break; }
    }
    if (pick) {
      if (view.width !== pick.bmp.width || view.height !== pick.bmp.height) {
        view.width = pick.bmp.width; view.height = pick.bmp.height;
      }
      vctx.drawImage(pick.bmp, 0, 0);
      view.hidden = false;
      tag.textContent = `延遲 ${delay} 秒`;
      tag.classList.remove('waiting');
    } else {
      // 還沒存滿：顯示倒數，畫面先暗著
      const first = frames[0]?.t ?? performance.now();
      const left = Math.max(1, Math.ceil(delay - (performance.now() - first) / 1000));
      tag.textContent = `延遲 ${delay} 秒 · 準備中 ${left}`;
      tag.classList.add('waiting');
      view.hidden = false;
      vctx.fillStyle = '#000';
      vctx.fillRect(0, 0, view.width || 16, view.height || 9);
    }
    raf = requestAnimationFrame(render);
  }

  function setDelay(d) {
    delay = d;
    clearInterval(capTimer);
    cancelAnimationFrame(raf);
    clear();
    const on = d > 0 && !!camera.getStream()?.active;
    pane.classList.toggle('delaying', d > 0);
    btn.classList.toggle('active', d > 0);
    badge.hidden = !d;
    badge.textContent = d;
    menu.querySelectorAll('[data-d]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.d === d));
    tag.hidden = !d;
    view.hidden = true;
    if (!on) {
      if (d) { tag.textContent = `延遲 ${d} 秒 · 請先開啟鏡頭`; tag.classList.add('waiting'); }
      return;
    }
    applyMirror();
    capTimer = setInterval(capture, 1000 / FPS);
    raf = requestAnimationFrame(render);
  }

  function applyMirror() { view.classList.toggle('mirrored', camera.isMirrored()); }
  mirrorBtn.addEventListener('click', () => setTimeout(applyMirror, 0));

  // 鏡頭開關時重新開始
  video.addEventListener('loadeddata', () => delay && setDelay(delay));
  video.addEventListener('emptied', () => delay && setDelay(delay));
  document.getElementById('camera-start').addEventListener('click', () => setTimeout(() => delay && setDelay(delay), 300));
  document.getElementById('camera-cta')?.addEventListener('click', () => setTimeout(() => delay && setDelay(delay), 300));

  // 切到背景時停掉，省電
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearInterval(capTimer); cancelAnimationFrame(raf); clear(); }
    else if (delay) setDelay(delay);
  });

  // ---------- 選單 ----------
  function open(on) {
    menu.hidden = !on;
    if (on) document.dispatchEvent(new CustomEvent('cam-panel', { detail: 'delay' }));
  }
  // 同一時間只開一個鏡頭工具面板
  document.addEventListener('cam-panel', (e) => { if (e.detail !== 'delay') menu.hidden = true; });
  btn.onclick = () => open(menu.hidden);
  menu.querySelector('.cp-close').onclick = () => open(false);
  menu.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { setDelay(+b.dataset.d); }));
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); open(false); } });

  setDelay(0);
  return { setDelay, get delay() { return delay; } };
}
