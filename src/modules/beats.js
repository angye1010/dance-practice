import { iconHTML } from "./icons.js";
import "./beats.css";

// 每格 5 毫秒，以低頻鼓點和全頻音量的上升量找出重音。
// 分批讓出主執行緒，分析期間仍可操作播放器。
const fps = 200;
const yieldUI = () => new Promise(resolve => setTimeout(resolve, 0));
async function detect(samples, sampleRate, progress) {
  const step = sampleRate / fps;
  const n = Math.floor(samples.length / step);
  if (n < fps * 5) throw new Error('音樂太短，請用 T 打拍子。');
  const flux = new Float32Array(n);
  let low = 0, bass = 0, energy = 0, max = 0;
  for (let i = 0; i < n; i++) {
    let sum = 0, bottom = 0;
    for (let j = Math.floor(i * step); j < Math.floor((i + 1) * step); j++) {
      const x = samples[j];
      low += .08 * (x - low);
      sum += x * x;
      bottom += low * low;
    }
    const b = Math.sqrt(bottom / step), e = Math.sqrt(sum / step);
    flux[i] = Math.max(0, b - bass) * 2 + Math.max(0, e - energy);
    max = Math.max(max, flux[i]);
    bass = Math.max(b, bass * .88);
    energy = Math.max(e, energy * .88);
    if (i % 3000 === 0) await progress(35 + 22 * i / n);
  }
  const peaks = [];
  for (let i = 1; i < n - 1; i++) {
    if (flux[i] < max * .065 || flux[i] <= flux[i - 1] || flux[i] < flux[i + 1]) continue;
    const last = peaks.at(-1);
    if (last != null && i - last < 12) {
      if (flux[i] > flux[last]) peaks[peaks.length - 1] = i;
    } else peaks.push(i);
  }
  if (peaks.length < 6) throw new Error('找不到足夠的鼓點，請用 T 打拍子。');

  // 將每個候選速度的重音摺疊到一拍內，集中程度越高，節奏越穩定。
  const bins = new Float64Array(64);
  let best = 0, tempo = 0, phase = 0;
  const total = peaks.reduce((sum, p) => sum + flux[p], 0);
  for (let k = 600; k <= 2000; k++) {
    bins.fill(0);
    const period = 600 * fps / k;
    for (const p of peaks) bins[Math.round(p / period * 64) % 64] += flux[p];
    for (let j = 0; j < 64; j++) {
      let score = 0;
      for (let d = -5; d <= 5; d++) score += bins[(j + d + 64) % 64] * (1 - Math.abs(d) / 6);
      // 避免只因為細分拍較多就選到倍速。
      score *= Math.sqrt(period);
      if (score > best) {
        best = score;
        tempo = k / 10;
        phase = j * period / 64;
      }
    }
    if (k % 50 === 0) await progress(57 + (k - 600) / 1400 * 41);
  }
  const period = 60 * fps / tempo;
  if (best / Math.sqrt(period) < total * .16) throw new Error('節奏不夠穩定，請用 T 打拍子。');
  const accents = new Float64Array(8);
  const hits = [];
  for (const p of peaks) {
    const beat = Math.round((p - phase) / period);
    if (Math.abs(p - phase - beat * period) > period * .09) continue;
    accents[(beat + 8) % 8] += flux[p];
    hits.push({ p, beat });
  }
  const strong = Math.max(...accents);
  const first = hits.find(h => accents[(h.beat + 8) % 8] >= strong * .85 && flux[h.p] > max * .15);
  if (!first) throw new Error('無法判斷第一拍，請手動定位。');
  return { bpm: tempo, origin: first.p / fps };
}

export function initBeats(player) {
  const pane = document.getElementById('source-pane');
  const root = document.createElement('div');
  root.className = 'beats';
  root.hidden = true;
  // 介面分成三步：找出拍子 → 校正 → 顯示（Claude 重新設計）
  root.innerHTML = `
    <button class="pane-btn beats-open" title="八拍與 BPM" aria-label="八拍與 BPM">${iconHTML('metronome')}<span class="lbl">八拍</span></button>
    <output class="beat-counter" hidden></output>
    <section class="cam-panel beats-panel" role="dialog" aria-label="八拍與 BPM" hidden>
      <header class="cp-head"><span class="cp-title">八拍與 BPM</span><button class="cp-icon" title="關閉" aria-label="關閉">${iconHTML('close')}</button></header>
      <div class="bp-summary">
        <div><b class="bp-bpm">—</b><small>BPM（速度）</small></div>
        <div><b class="bp-one">—</b><small>第 1 拍在</small></div>
      </div>
      <p class="bp-status" role="status"></p>
      <progress max="100" hidden></progress>

      <div class="bp-label"><span>1</span>找出拍子</div>
      <div class="bp-pair">
        <button class="bp-big" data-id="auto">自動抓拍子</button>
        <button class="bp-big" data-id="tap">跟著音樂按 T</button>
      </div>

      <div class="bp-label"><span>2</span>校正</div>
      <div class="bp-line"><span class="bp-name">速度</span>
        <button class="bp-step" data-id="slower" title="BPM −0.1">−</button>
        <input type="number" min="30" max="300" step="0.1" inputmode="decimal" aria-label="BPM">
        <button class="bp-step" data-id="faster" title="BPM +0.1">＋</button></div>
      <div class="bp-line"><span class="bp-name">第 1 拍</span>
        <button class="bp-step bp-wide" data-id="early" title="整排拍子往前 0.02 秒">早一點</button>
        <button class="bp-step bp-main" data-id="one" title="播到「1」的時候按，最接近的那一拍會變成 1">這裡是 1</button>
        <button class="bp-step bp-wide" data-id="late" title="整排拍子往後 0.02 秒">晚一點</button></div>
      <div class="bp-line"><span class="bp-name">延遲補償</span>
        <button class="bp-step" data-id="lag-" title="拍數晚一點出現">−</button>
        <output class="beats-lag-v"></output>
        <button class="bp-step" data-id="lag+" title="拍數早一點出現">＋</button></div>
      <p class="bp-hint">拍數比音樂慢就按＋。用藍牙耳機通常要提早 150～250 毫秒。</p>

      <div class="bp-label"><span>3</span>顯示</div>
      <button class="bp-toggle" data-id="show"><span>畫面顯示拍數</span><i class="sw"></i></button>
      <button class="bp-toggle" data-id="align"><span>設 A、B 時對齊八拍開頭</span><i class="sw"></i></button>
      <button class="bp-toggle" data-id="sound"><span>節拍器聲音</span><i class="sw"></i></button>
      <label class="bp-line bp-vol"><span class="bp-name">音量</span><input type="range" min="0" max="100" aria-label="節拍器音量"></label>
    </section>`;
  pane.append(root);
  const find = selector => root.querySelector(selector);
  const control = id => find('[data-id="' + id + '"]');
  const open = find('.beats-open'), panel = find('section'), counter = find('output');
  const status = find('p'), progress = find('progress'), bpm = find('[type=number]'), volume = find('[type=range]');
  const defaults = { bpm: 120, origin: 0, active: false, show: true, align: true, sound: false, volume: 40 };
  let state = { ...defaults };
  let key, ticks, job, audio, lastBeat, frame, length, manualStart;
  let taps = [];
  const native = () => ['file', 'url'].includes(player.kind);
  const external = () => player.kind === 'douyin' || (player.kind === 'tiktok' && !player.supports('play'));
  // 播放時間。YouTube 回報的時間更新不夠密（會卡一下才跳），用「上次回報＋經過時間」推算，拍數才不會慢半拍。（Claude 修改）
  let clk = { media: 0, wall: 0 };
  const time = () => {
    if (external()) return (performance.now() - manualStart) / 1000;
    const t = player.getTime();
    const now = performance.now();
    if (native() || !player.isPlaying()) { clk = { media: t, wall: now }; return t; }
    if (t !== clk.media) clk = { media: t, wall: now };
    return clk.media + (now - clk.wall) / 1000 * player.getRate();
  };
  // 延遲補償（全網站共用，不分影片）：正數＝拍數和節拍器提早出現
  let lag = Number(localStorage.getItem('cuerina.beatLag')) || 0;
  const beatTime = () => time() + lag / 1000;
  const step = () => 60 / state.bpm;

  function grid() {
    length = player.getDuration();
    ticks.hidden = !state.active || !Number.isFinite(length) || length <= 0;
    if (ticks.hidden) return;
    const span = step() * 8;
    const first = ((state.origin % span) + span) % span;
    ticks.style.backgroundSize = span / length * 100 + '% 100%';
    ticks.style.setProperty('--beat-start', first / length * 100 + '%');
  }

  function update() {
    if (!key || !state.active) return;
    if (length !== player.getDuration()) grid();
    const beat = Math.floor((beatTime() - state.origin) / step() + .001);
    if (beat === lastBeat) return;
    lastBeat = beat;
    const count = ((beat % 8) + 8) % 8 + 1;
    const bar = Math.floor(beat / 8) + 1;
    const dots = Array.from({ length: 8 }, (_, i) => `<i class="${i < count ? 'on' : ''}${i === 0 ? ' one' : ''}"></i>`).join('');
    counter.innerHTML = `<span class="bc-bar">${beat < 0 ? '準備' : '第 ' + bar + ' 個八拍'}</span>` +
      `<b class="bc-n${count === 1 ? ' bc-one' : ''}">${count}</b><span class="bc-dots">${dots}</span>`;
  }

  // 節拍器：每 25 毫秒往前看 0.15 秒，把接下來的拍子用音訊時鐘精準排好（Claude 修改）
  let scheduled = null, schedTimer = null;
  function click(at, strong) {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.frequency.value = strong ? 1480 : 920;
    gain.gain.setValueAtTime(state.volume / 350, at);
    gain.gain.exponentialRampToValueAtTime(.0001, at + .05);
    tone.connect(gain).connect(audio.destination);
    tone.start(at);
    tone.stop(at + .055);
  }
  function schedule() {
    const playing = external() || player.isPlaying();
    if (!key || !state.active || !state.sound || !playing || !audio || audio.state !== 'running' || !state.volume) {
      scheduled = null;
      return;
    }
    const rate = external() ? 1 : player.getRate();
    const now = beatTime();
    const ahead = .15 * rate;
    // 往回跳（AB 循環、拖時間軸）就重新排
    if (scheduled !== null && (now - state.origin) / step() < scheduled - 1.5) scheduled = null;
    let n = Math.ceil((now - state.origin) / step() - .001);
    if (scheduled !== null) n = Math.max(n, scheduled + 1);
    for (; state.origin + n * step() <= now + ahead; n++) {
      if (n < 0) continue;
      const at = audio.currentTime + Math.max(0, (state.origin + n * step() - now) / rate);
      click(at, ((n % 8) + 8) % 8 === 0);
      scheduled = n;
    }
  }
  function startScheduler() {
    clearInterval(schedTimer);
    scheduled = null;
    schedTimer = setInterval(schedule, 25);
  }
  startScheduler();

  function animate() {
    cancelAnimationFrame(frame);
    update();
    if (key && state.active && (external() || player.isPlaying())) frame = requestAnimationFrame(animate);
  }
  const fmt = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0');
  function render() {
    find('.bp-bpm').textContent = state.active ? state.bpm.toFixed(1) : '—';
    find('.bp-one').textContent = state.active ? fmt(Math.max(0, state.origin)) : '—';
    bpm.value = state.bpm.toFixed(1);
    volume.value = state.volume;
    for (const name of ['show', 'align', 'sound']) {
      control(name).classList.toggle('on', state[name]);
      control(name).setAttribute('aria-pressed', state[name]);
    }
    counter.hidden = !state.show || !state.active;
    control('auto').disabled = !native();
    grid();
    animate();
  }
  function cancel() {
    job?.abort();
    job = null;
    progress.hidden = true;
    control('auto').textContent = '自動抓拍子';
  }
  function save(message) {
    cancel();
    if (message) status.textContent = message;
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { status.textContent = '瀏覽器無法儲存，設定只在本次有效。'; }
    render();
  }
  function adjust(value) {
    if (!Number.isFinite(value) || value < 30 || value > 300) {
      bpm.value = state.bpm.toFixed(1);
      status.textContent = '請輸入 30 到 300 BPM。';
      return;
    }
    lastBeat = null;
    state.bpm = Math.round(value * 10) / 10;
    state.active = true;
    save('第 1 拍位置 ' + state.origin.toFixed(2) + ' 秒');
  }

  control('auto').onclick = async () => {
    if (job) { cancel(); status.textContent = '已取消分析'; return; }
    job = new AbortController();
    const { signal } = job;
    const advance = async value => {
      if (signal.aborted) throw new Error();
      progress.value = value;
      status.textContent = '分析拍子中 ' + Math.round(value) + '%';
      await yieldUI();
    };
    control('auto').textContent = '取消分析';
    progress.hidden = false;
    try {
      await advance(1);
      const bytes = await player.readMedia(signal, ratio => {
        if (!signal.aborted) {
          progress.value = 1 + ratio * 23;
          status.textContent = '讀取影片中 ' + Math.round(progress.value) + '%';
        }
      });
      await advance(25);
      status.textContent = '解讀音軌中…';
      const context = new OfflineAudioContext(1, 1, 12000);
      const buffer = await context.decodeAudioData(bytes);
      await advance(35);
      const samples = buffer.getChannelData(0).subarray(0, 120 * buffer.sampleRate);
      const result = await detect(samples, buffer.sampleRate, advance);
      if (signal.aborted) return;
      lastBeat = null;
      Object.assign(state, result, { active: true });
      save('估計 ' + result.bpm + ' BPM，第一拍 ' + result.origin.toFixed(2) + ' 秒。可用「這裡是 1」校正。');
    } catch (error) {
      if (signal.aborted) return;
      cancel();
      status.textContent = error.constructor === Error ? error.message : '無法讀取音軌，請上傳含音樂的影片或用 T 打拍子。';
    }
  };

  function tap() {
    const now = performance.now();
    const t = time();
    if (now - taps.at(-1)?.now > 2200) taps = [];
    taps.push({ now, t, origin: taps[0]?.origin ?? t });
    if (taps.length > 9) taps.shift();
    if (taps.length === 1) {
      status.textContent = '再跟著音樂按幾次 T';
      return;
    }
    const interval = (now - taps[0].now) / (taps.length - 1);
    const value = 60000 / interval / (player.isPlaying() ? player.getRate() : 1);
    if (value >= 30 && value <= 300) {
      // 每一下都推回「第一下應該在哪」，取平均，比只用第一下準
      const period = 60 / value;
      state.origin = taps.reduce((sum, tp, i) => sum + (tp.t - i * period), 0) / taps.length;
    }
    adjust(value);
  }
  control('tap').onclick = tap;
  bpm.onchange = () => adjust(bpm.valueAsNumber);
  control('slower').onclick = () => adjust(state.bpm - .1);
  control('faster').onclick = () => adjust(state.bpm + .1);
  control('one').onclick = () => {
    const t = time();
    if (state.active) {
      // 已經有拍子：把離現在最近的那一拍設成 1，拍子本身的位置不動（人按下去通常會慢 0.1～0.2 秒）
      state.origin += Math.round((t - state.origin) / step()) * step();
    } else state.origin = t;
    taps = [];
    adjust(state.bpm);
  };
  for (const [id, delta] of [['early', -.02], ['late', .02]]) {
    control(id).onclick = () => { state.origin += delta; adjust(state.bpm); };
  }
  const lagView = find('.beats-lag-v');
  const showLag = () => { lagView.textContent = (lag > 0 ? '提早 ' : lag < 0 ? '延後 ' : '') + Math.abs(lag) + ' 毫秒'; };
  for (const [id, d] of [['lag-', -20], ['lag+', 20]]) {
    control(id).onclick = () => {
      lag = Math.max(-400, Math.min(400, lag + d));
      try { localStorage.setItem('cuerina.beatLag', String(lag)); } catch {}
      lastBeat = null;
      scheduled = null;
      showLag();
      update();
    };
  }
  showLag();
  function unlock() {
    if (!state.sound) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  }
  for (const name of ['show', 'align', 'sound']) {
    control(name).onclick = () => {
      state[name] = !state[name];
      if (name === 'sound' && state.sound) { state.active = true; unlock(); }
      save();
    };
  }
  volume.oninput = () => { state.volume = +volume.value; };
  volume.onchange = () => save();
  function display(visible) {
    panel.hidden = !visible;
    open.classList.toggle('active', visible);
    open.setAttribute('aria-expanded', visible);
  }
  open.onclick = () => display(panel.hidden);
  find('header button').onclick = () => display(false);
  document.addEventListener('pointerdown', e => {
    if (key) unlock();
    if (!root.contains(e.target)) display(false);
  });
  document.addEventListener('keydown', e => {
    if (!key || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') display(false);
    if (e.target.closest('input,textarea,select,[contenteditable=true],dialog')) return;
    unlock();
    if (e.key.toLowerCase() === 't' && !e.repeat) {
      e.preventDefault();
      display(true);
      tap();
    }
  });
  player.on('reset', () => {
    cancel();
    display(false);
    key = null;
    root.hidden = ticks.hidden = true;
    cancelAnimationFrame(frame);
  });
  player.on('loaded', () => {
    const next = 'beats:' + player.getSourceKey();
    if (next === key) return;
    key = next;
    lastBeat = null;
    taps = [];
    manualStart = performance.now();
    state = { ...defaults };
    try { Object.assign(state, JSON.parse(localStorage.getItem(key))); } catch {}
    root.hidden = false;
    status.textContent = external() ? '此來源無播放時間，請按「這裡是 1」跟著音樂手動起拍，暫停後需重設。'
      : native() ? '可分析前 2 分鐘，或跟著音樂按 T。' : '請跟著音樂按 T，再設定第 1 拍。';
    render();
  });
  player.on('play', () => {
    lastBeat = null;
    scheduled = null;
    animate();
  });
  player.on('pause', animate);
  player.on('timeupdate', update);
  return {
    attach(el) { ticks = el; },
    snap(t) {
      if (!state.active || !state.align) return t;
      const span = 8 * step();
      const first = Math.ceil(-state.origin / span);
      const last = Math.floor((player.getDuration() - state.origin) / span);
      if (first > last) return t;
      const nearest = Math.round((t - state.origin) / span);
      return state.origin + Math.max(first, Math.min(last, nearest)) * span;
    },
  };
}
