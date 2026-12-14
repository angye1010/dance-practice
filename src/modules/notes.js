// 註記＋透明字幕（TASK-07，Claude）
// - 在原影片的某個時間點加提醒，例如「這裡手要更高」
// - 播到那個時間時，畫面上出現透明底字幕，顯示幾秒後消失
// - 每支影片各自存（用 player.getSourceKey() 分開），存在 localStorage
// - 快捷鍵 N：在目前時間新增註記
import { iconHTML } from './icons.js';
import './notes.css';

const DURATIONS = [2, 3, 5, 8];
const DEFAULT_DUR = 3;
const clock = (t) => {
  t = Math.max(0, t || 0);
  return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '.' + Math.floor((t % 1) * 10);
};
const uid = () => Math.random().toString(36).slice(2, 10);

export function initNotes(player) {
  const pane = document.getElementById('source-pane');

  // ---------- 畫面元件 ----------
  const btn = document.createElement('button');
  btn.className = 'pane-btn notes-btn';
  btn.title = '註記（N）';
  btn.setAttribute('aria-label', '註記');
  btn.innerHTML = iconHTML('note') + '<span class="notes-count" hidden></span>';
  btn.hidden = true;

  const subs = document.createElement('div');
  subs.className = 'notes-subs';
  subs.setAttribute('aria-live', 'polite');

  const panel = document.createElement('div');
  panel.className = 'notes-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '註記');
  panel.innerHTML = `
    <div class="np-head">
      <span class="np-title">註記</span>
      <button class="np-icon np-close" title="關閉（Esc）" aria-label="關閉">${iconHTML('close')}</button>
    </div>
    <div class="np-unsupported" hidden>這個來源拿不到播放時間，沒辦法加註記。請下載影片後用「上傳影片」。</div>
    <form class="np-add">
      <button type="button" class="np-time" title="點一下改成目前時間"></button>
      <input type="text" class="np-input" placeholder="在這個時間提醒自己…" maxlength="80" enterkeyhint="done" autocomplete="off" />
      <select class="np-dur" title="字幕顯示幾秒" aria-label="字幕顯示幾秒">
        ${DURATIONS.map((d) => `<option value="${d}"${d === DEFAULT_DUR ? ' selected' : ''}>${d} 秒</option>`).join('')}
      </select>
      <button type="submit" class="np-icon np-submit" title="新增（Enter）" aria-label="新增">${iconHTML('plus')}</button>
    </form>
    <ol class="np-list"></ol>
    <div class="np-empty">還沒有註記。<br>播放時按 <kbd>N</kbd>，或在上面輸入，就能在目前時間加提醒。</div>
  `;
  pane.append(subs, panel, btn);

  const $ = (s) => panel.querySelector(s);
  const form = $('.np-add'), input = $('.np-input'), timeBtn = $('.np-time'), durSel = $('.np-dur');
  const list = $('.np-list'), empty = $('.np-empty'), unsupported = $('.np-unsupported');
  const countEl = btn.querySelector('.notes-count');

  // ---------- 資料 ----------
  let key = null;
  let notes = [];
  let pendingTime = 0;

  const storeKey = () => 'cuerina.notes.' + key;
  function load() {
    try { notes = JSON.parse(localStorage.getItem(storeKey())) || []; } catch { notes = []; }
    notes = notes.filter((n) => n && Number.isFinite(n.t) && typeof n.text === 'string');
  }
  function save() {
    if (!key) return;
    try {
      if (notes.length) localStorage.setItem(storeKey(), JSON.stringify(notes));
      else localStorage.removeItem(storeKey());
    } catch {}
  }
  const sorted = () => notes.slice().sort((a, b) => a.t - b.t);

  // ---------- 清單 ----------
  function renderList() {
    list.innerHTML = '';
    for (const n of sorted()) {
      const li = document.createElement('li');
      li.dataset.id = n.id;
      li.innerHTML = `
        <button class="np-time np-jump" title="跳到這個時間">${clock(n.t)}</button>
        <input type="text" class="np-text" maxlength="80" aria-label="註記內容" />
        <select class="np-dur" aria-label="字幕顯示幾秒" title="字幕顯示幾秒">
          ${DURATIONS.map((d) => `<option value="${d}"${d === n.dur ? ' selected' : ''}>${d} 秒</option>`).join('')}
        </select>
        <button class="np-icon np-del" title="刪除" aria-label="刪除">${iconHTML('trash')}</button>`;
      li.querySelector('.np-text').value = n.text;
      li.querySelector('.np-jump').onclick = () => {
        if (player.supports('seek')) player.seek(Math.max(0, n.t - 0.2));
      };
      li.querySelector('.np-text').onchange = (e) => {
        const v = e.target.value.trim();
        if (!v) return remove(n.id);
        n.text = v; save(); refreshSubs(true);
      };
      li.querySelector('.np-dur').onchange = (e) => { n.dur = +e.target.value; save(); refreshSubs(true); };
      li.querySelector('.np-del').onclick = () => remove(n.id);
      list.appendChild(li);
    }
    empty.hidden = notes.length > 0;
    countEl.hidden = notes.length === 0;
    countEl.textContent = notes.length;
    markActive();
  }
  function remove(id) {
    notes = notes.filter((n) => n.id !== id);
    save(); renderList(); refreshSubs(true);
  }

  // ---------- 新增 ----------
  const canTime = () => player.supports('seek');
  function captureTime() {
    pendingTime = player.getTime() || 0;
    timeBtn.textContent = clock(pendingTime);
  }
  timeBtn.onclick = () => { captureTime(); input.focus(); };
  input.addEventListener('focus', () => { if (!input.value) captureTime(); });
  form.onsubmit = (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || !key || !canTime()) return;
    notes.push({ id: uid(), t: Math.round(pendingTime * 10) / 10, text, dur: +durSel.value });
    save();
    input.value = '';
    renderList();
    refreshSubs(true);
    captureTime();
  };

  // ---------- 字幕 ----------
  let shown = '';
  function activeAt(t) {
    return sorted().filter((n) => t >= n.t && t < n.t + n.dur);
  }
  function refreshSubs(force) {
    const act = key ? activeAt(player.getTime() || 0) : [];
    const sig = act.map((n) => n.id + n.text).join('|');
    if (!force && sig === shown) return;
    shown = sig;
    subs.innerHTML = '';
    for (const n of act) {
      const d = document.createElement('div');
      d.className = 'notes-sub';
      d.textContent = n.text;
      subs.appendChild(d);
    }
    markActive(act);
  }
  function markActive(act = activeAt(player.getTime() || 0)) {
    const ids = new Set(act.map((n) => n.id));
    list.querySelectorAll('li').forEach((li) => li.classList.toggle('active', ids.has(li.dataset.id)));
  }

  // ---------- 開關面板 ----------
  function open(on, focus) {
    panel.hidden = !on;
    btn.classList.toggle('active', on);
    if (on) {
      unsupported.hidden = canTime();
      form.hidden = !canTime();
      captureTime();
      if (focus && canTime()) setTimeout(() => input.focus(), 0);
    }
  }
  btn.onclick = () => open(panel.hidden, true);
  $('.np-close').onclick = () => open(false);
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); open(false); btn.focus(); }
  });

  document.addEventListener('keydown', (e) => {
    if (btn.hidden || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input,select,textarea,[contenteditable="true"],[role="dialog"]')) return;
    if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      open(true, true);
    }
  });

  // ---------- 跟著原影片 ----------
  player.on('reset', () => {
    key = null; notes = []; shown = '';
    subs.innerHTML = '';
    btn.hidden = true;
    open(false);
    renderList();
  });
  player.on('loaded', () => {
    const k = player.getSourceKey?.();
    if (!k) return;
    if (k !== key) {
      key = k;
      load();
      renderList();
    }
    btn.hidden = false;
    if (!panel.hidden) open(true);
    refreshSubs(true);
  });
  player.on('timeupdate', () => refreshSubs(false));
  // 拖曳時間軸、跳秒時也要馬上更新（timeupdate 會跟著觸發，這裡再保險一次）
  player.on('pause', () => refreshSubs(true));

  return { get notes() { return sorted(); } };
}
