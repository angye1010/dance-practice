// 遠距操作（TASK-10，Claude）
// 跳舞時離手機很遠，不用走回來碰螢幕：
// - 語音指令：播放、暫停、再一次、倒退、慢一點、快一點、原速、開始錄影、停止錄影
// - 藍牙耳機／線控按鍵（Media Session）：播放暫停、下一首＝再一次、上一首＝倒退
// - 翻頁器、鍵盤：PageDown＝再一次、PageUp＝倒退
// 所有指令都盡量「按」控制列上的按鈕，所以倒數、AB 循環等設定都照樣生效。
import { iconHTML } from './icons.js';
import './remote.css';

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5];
const BACK_SEC = 5;

// 語音指令：先比對長的、容易混淆的（「停止錄影」要比「停」先）
const COMMANDS = [
  { id: 'recStop', words: ['停止錄影', '結束錄影', '錄影結束', 'stop recording'], label: '停止錄影' },
  { id: 'recStart', words: ['開始錄影', '錄影', '錄起來', 'record'], label: '開始錄影' },
  { id: 'again', words: ['再一次', '再來一次', '再來', '重來', '從頭', 'again', 'one more'], label: '再一次' },
  { id: 'slower', words: ['慢一點', '慢一些', '放慢', '慢點', 'slower'], label: '慢一點' },
  { id: 'faster', words: ['快一點', '快一些', '加快', '快點', 'faster'], label: '快一點' },
  { id: 'normal', words: ['原速', '正常速度', '正常', 'normal speed'], label: '原速' },
  { id: 'back', words: ['倒退', '退後', '往回', '回去', 'back'], label: `倒退 ${BACK_SEC} 秒` },
  { id: 'pause', words: ['暫停', '停一下', '停', '等一下', 'stop', 'pause'], label: '暫停' },
  { id: 'play', words: ['播放', '開始', '繼續', 'play'], label: '播放' },
];

export function initRemote(player) {
  const bar = document.getElementById('source-controls-bar');
  const btn = document.getElementById('remote-btn');
  const action = (id) => bar.querySelector(`[data-action="${id}"]`);

  // ---------- 畫面中央的大字提示 ----------
  const toast = document.createElement('div');
  toast.className = 'remote-toast';
  toast.hidden = true;
  toast.setAttribute('aria-live', 'assertive');
  document.body.appendChild(toast);
  let toastTimer;
  function show(text, icon) {
    clearTimeout(toastTimer);
    toast.innerHTML = (icon ? iconHTML(icon) : '') + `<span></span>`;
    toast.querySelector('span').textContent = text;
    toast.hidden = false;
    toast.classList.remove('pop');
    void toast.offsetWidth; // 重新觸發動畫
    toast.classList.add('pop');
    toastTimer = setTimeout(() => (toast.hidden = true), 1400);
  }

  // ---------- 執行指令 ----------
  const ready = () => !!player.kind && !bar.hidden;
  const loopA = () => (bar.dataset.loopA === '' || bar.dataset.loopA == null ? null : Number(bar.dataset.loopA));
  const counting = () => {
    const out = bar.querySelector('output');
    return out && !out.hidden && !out.classList.contains('pc-note');
  };
  function setRate(r) {
    if (!player.supports('rate')) return show('這個來源不能變速', 'close');
    const ok = player.getRates();
    if (!ok.includes(r)) return;
    player.setRate(r);
    show(r + '×', 'timer');
  }
  function run(id) {
    if (!ready() && !id.startsWith('rec')) return show('請先放上影片', 'film');
    const playing = player.isPlaying();
    switch (id) {
      case 'play':
        if (!playing && !counting()) action('toggle')?.click();
        return show('播放', 'play');
      case 'pause':
        if (playing || counting()) action('toggle')?.click();
        return show('暫停', 'pause');
      case 'again': {
        const a = loopA();
        if (player.supports('seek')) player.seek(a ?? Math.max(0, player.getTime() - BACK_SEC));
        if (!player.isPlaying() && !counting()) action('toggle')?.click();
        return show(a != null ? '再一次（回到 A）' : `再一次（倒退 ${BACK_SEC} 秒）`, 'history');
      }
      case 'back':
        if (player.supports('seek')) player.seek(Math.max(0, player.getTime() - BACK_SEC));
        return show(`倒退 ${BACK_SEC} 秒`, 'backTwo');
      case 'forward':
        if (player.supports('seek')) player.seek(player.getTime() + BACK_SEC);
        return show(`快轉 ${BACK_SEC} 秒`, 'forwardTwo');
      case 'slower': {
        const cur = player.getRate();
        return setRate([...SPEEDS].reverse().find((v) => v < cur - 0.001) ?? SPEEDS[0]);
      }
      case 'faster': {
        const cur = player.getRate();
        return setRate(SPEEDS.find((v) => v > cur + 0.001) ?? SPEEDS.at(-1));
      }
      case 'normal':
        return setRate(1);
      case 'recStart':
      case 'recStop': {
        const rec = document.getElementById('take-record');
        if (!rec || rec.hidden) return show('請先開啟鏡頭', 'camera');
        const isRec = rec.classList.contains('recording');
        if ((id === 'recStart') !== isRec) rec.click();
        return show(id === 'recStart' ? '開始錄影' : '停止錄影', 'camera');
      }
    }
  }

  // ---------- 語音 ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false, wantVoice = false, lastHeard = '';
  let handled = new Map(); // 每一句只執行一次（語音辨識會一直更新同一句）

  function match(text) {
    const t = text.replace(/\s+/g, '').toLowerCase();
    for (const c of COMMANDS) if (c.words.some((w) => t.includes(w.replace(/\s+/g, '')))) return c;
    return null;
  }
  function startVoice() {
    if (!SR) return;
    wantVoice = true;
    if (listening) return;
    rec = new SR();
    rec.lang = 'zh-TW';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onstart = () => { listening = true; render(); };
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript;
        lastHeard = text;
        const c = match(text);
        // 同一句話只觸發一次；講完一句後（isFinal）才能再觸發
        if (c && handled.get(i) !== c.id) {
          handled.set(i, c.id);
          run(c.id);
        }
        if (e.results[i].isFinal) handled.delete(i);
      }
      render();
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        wantVoice = false;
        voiceMsg = '沒有麥克風權限。請到瀏覽器設定允許使用麥克風。';
      } else if (e.error === 'network') {
        voiceMsg = '語音辨識需要網路連線。';
      }
      render();
    };
    // 瀏覽器講一陣子就會自己停，想繼續聽就自動重開
    rec.onend = () => {
      listening = false;
      handled = new Map();
      render();
      if (wantVoice && !document.hidden) setTimeout(() => wantVoice && startVoice(), 250);
    };
    try { rec.start(); } catch { /* 已經在跑 */ }
  }
  function stopVoice() {
    wantVoice = false;
    try { rec?.stop(); } catch {}
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && wantVoice && !listening) startVoice();
  });

  // ---------- 耳機按鍵（Media Session） ----------
  let wantKeys = localStorage.getItem('cuerina.remote.keys') !== '0';
  const ms = navigator.mediaSession;
  function bindKeys() {
    if (!ms) return;
    const set = (name, fn) => { try { ms.setActionHandler(name, wantKeys ? fn : null); } catch {} };
    set('play', () => run('play'));
    set('pause', () => run('pause'));
    set('nexttrack', () => run('again'));
    set('previoustrack', () => run('back'));
    set('seekbackward', () => run('back'));
    set('seekforward', () => run('forward'));
    try {
      if (wantKeys && window.MediaMetadata) ms.metadata = new MediaMetadata({ title: 'CueRina 練舞中', artist: 'CueRina Dance Studio' });
    } catch {}
  }
  // 耳機的播放／暫停要跟著實際狀態，系統才會送對的指令
  player.on('play', () => { if (ms) ms.playbackState = 'playing'; });
  player.on('pause', () => { if (ms) ms.playbackState = 'paused'; });

  // 翻頁器、鍵盤
  document.addEventListener('keydown', (e) => {
    if (e.target.closest?.('input,select,textarea,[contenteditable="true"]')) return;
    if (e.key === 'PageDown') { e.preventDefault(); run('again'); }
    if (e.key === 'PageUp') { e.preventDefault(); run('back'); }
  });

  // ---------- 面板 ----------
  const panel = document.createElement('div');
  panel.className = 'remote-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '遠距操作');
  panel.innerHTML = `
    <div class="rp-head">
      <span class="rp-title">遠距操作</span>
      <button class="icon-btn rp-close" title="關閉" aria-label="關閉">${iconHTML('close')}</button>
    </div>
    <p class="rp-desc">跳舞時不用走回來碰螢幕。</p>

    <button class="rp-toggle" data-id="voice"><span class="rp-icon">${iconHTML('mic')}</span>
      <span class="rp-text"><b>語音指令</b><small class="rp-voice-state"></small></span><i class="sw"></i></button>
    <div class="rp-heard" hidden></div>
    <div class="rp-cmds">
      ${COMMANDS.map((c) => `<span><b>${c.words[0]}</b>${c.id === 'again' ? '<small>回到 A</small>' : ''}</span>`).join('')}
    </div>

    <button class="rp-toggle" data-id="keys"><span class="rp-icon">${iconHTML('headphones')}</span>
      <span class="rp-text"><b>耳機按鍵</b><small>按一下＝播放／暫停　按兩下＝再一次　按三下＝倒退</small></span><i class="sw"></i></button>

    <p class="rp-note"></p>`;
  document.body.appendChild(panel);
  const $ = (s) => panel.querySelector(s);
  let voiceMsg = '';

  function render() {
    const v = $('[data-id="voice"]'), k = $('[data-id="keys"]');
    v.setAttribute('aria-pressed', wantVoice);
    k.setAttribute('aria-pressed', wantKeys);
    v.disabled = !SR;
    $('.rp-voice-state').textContent = !SR ? '這個瀏覽器不支援語音辨識'
      : voiceMsg || (listening ? '聽取中…直接說指令' : wantVoice ? '啟動中…' : '說「播放」「暫停」「再一次」等');
    $('.rp-heard').hidden = !(wantVoice && lastHeard);
    $('.rp-heard').textContent = '聽到：' + lastHeard;
    btn.classList.toggle('active', wantVoice || panel.hidden === false);
    btn.classList.toggle('listening', listening);
    $('.rp-note').textContent =
      '提醒：語音辨識需要網路；音樂太大聲時可能聽不清楚，說話時靠近手機一點。' +
      ' 耳機按鍵只在播放「上傳的影片」時有效（YouTube 不支援）。';
  }
  $('[data-id="voice"]').onclick = () => {
    voiceMsg = '';
    if (wantVoice) stopVoice(); else startVoice();
    render();
  };
  $('[data-id="keys"]').onclick = () => {
    wantKeys = !wantKeys;
    try { localStorage.setItem('cuerina.remote.keys', wantKeys ? '1' : '0'); } catch {}
    bindKeys();
    render();
  };
  function open(on) {
    panel.hidden = !on;
    render();
  }
  btn.onclick = (e) => { e.stopPropagation(); open(panel.hidden); };
  $('.rp-close').onclick = () => open(false);
  document.addEventListener('pointerdown', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) open(false);
  });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });

  bindKeys();
  render();
  return { run, startVoice, stopVoice };
}
