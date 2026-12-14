import { iconHTML, setIcon } from './icons.js';
import './practice-controls.css';

const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5];
const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

export function initPracticeControls(player, beats) {
  const bar = document.getElementById('source-controls-bar');
  const pane = bar.parentElement;
  const button = (id, title, icon) =>
    `<button class="icon-btn" data-action="${id}" title="${title}" aria-label="${title}">${icon ? iconHTML(icon) : id}</button>`;
  bar.hidden = true;
  bar.innerHTML = `
    <div class="pc-panel">
      <div class="pc-track">
        <span class="pc-time"></span>
        <div class="pc-axis">
          <input type="range" min="0" step="0.01" value="0" aria-label="播放位置">
          <div class="beat-ticks" hidden></div>
          <b hidden>A</b><b hidden>B</b>
        </div>
        <span class="pc-total"></span>
      </div>
      <div class="pc-row">
        ${button('back', '倒退 2 秒（←）', 'backTwo')}
        ${button('toggle', '播放（空白鍵）', 'play')}
        ${button('next', '快轉 2 秒（→）', 'forwardTwo')}
        <label title="播放速度（- / =）"><span></span><select aria-label="播放速度">
          ${speeds.map(v => `<option value="${v}">${v}×</option>`).join('')}
        </select></label>
        ${button('A', '設定循環起點（[）')}
        ${button('B', '設定循環終點（]）')}
        ${button('clear', '清除循環', 'close')}
        <label title="播放前倒數（每次按播放、每次循環都會倒數）">${iconHTML('timer')}<span></span><select aria-label="播放前倒數">
          <option value="0">不倒數</option><option value="3">3 秒</option><option value="5">5 秒</option>
        </select></label>
      </div>
    </div>
    ${button('fold', '收合播放列', 'chevronDown')}
    <output hidden></output>`;
  const find = selector => bar.querySelector(selector);
  const action = id => find('[data-action="' + id + '"]');
  const slider = find('input');
  beats.attach(find('.beat-ticks'));
  const [rate, delay] = bar.querySelectorAll('select');
  const markers = bar.querySelectorAll('b');
  const panel = find('.pc-panel');
  const message = find('output');
  const time = find('.pc-time');
  const total = find('.pc-total');
  let a = null, b = null, duration = 0;
  let counting = false, returning = false, playing = false;
  let timer, fade, frame;

  player.useCustomControls();
  function wake() {
    if (bar.classList.contains('pc-idle') && !panel.hidden) {
      describe(action('fold'), 'chevronDown', '收合播放列');
    }
    bar.classList.remove('pc-idle');
    clearTimeout(fade);
    if (playing && !panel.hidden) fade = setTimeout(() => {
      bar.classList.add('pc-idle');
      describe(action('fold'), 'chevronUp', '展開播放列');
    }, 2800);
  }
  function reveal(e) {
    if (!action('fold').contains(e.target)) wake();
  }
  pane.addEventListener('pointermove', reveal);
  pane.addEventListener('pointerdown', reveal);
  bar.addEventListener('focusin', reveal);
  function describe(el, icon, title) {
    setIcon(el, icon);
    el.title = title;
    el.setAttribute('aria-label', title);
  }
  function positionFold() {
    // 避開嵌入播放器右下角的全螢幕按鈕。
    const embedded = player.kind === 'douyin' || player.kind === 'tiktok';
    action('fold').style.bottom = embedded && panel.hidden ? '64px' : '';
  }
  action('fold').onclick = () => {
    if (bar.classList.contains('pc-idle')) {
      panel.hidden = false;
    } else {
      panel.hidden = !panel.hidden;
    }
    positionFold();
    describe(action('fold'), panel.hidden ? 'chevronUp' : 'chevronDown',
      panel.hidden ? '展開播放列' : '收合播放列');
    wake();
  };

  function syncRate() {
    rate.disabled = !player.supports('rate');
    const available = player.getRates();
    for (const option of rate.options) option.disabled = !available.includes(+option.value);
    rate.value = String(player.getRate());
    rate.previousElementSibling.textContent = player.getRate() + '×';
  }
  rate.onchange = () => {
    player.setRate(+rate.value);
    rate.blur();
    wake();
  };
  delay.onchange = () => {
    delay.previousElementSibling.textContent = delay.value + 's';
    delay.blur();
    wake();
  };
  delay.onchange();

  function marks() {
    [a, b].forEach((point, i) => {
      markers[i].hidden = point === null;
      markers[i].style.left = (duration ? point / duration * 100 : 0) + '%';
      action(i ? 'B' : 'A').setAttribute('aria-pressed', point !== null);
    });
    action('clear').disabled = a === null;
    // 公開目前的 A、B 時間，給遠距操作「再一次」用（Claude TASK-10）
    bar.dataset.loopA = a ?? '';
    bar.dataset.loopB = b ?? '';
  }
  let dragging = false;
  function draw() {
    if (dragging) return;
    const length = player.getDuration();
    if (Number.isFinite(length) && length > 0 && length !== duration) {
      duration = length;
      slider.max = duration;
      allSeekable(true);
      marks();
    }
    const t = player.getTime();
    slider.value = t;
    time.textContent = clock(t);
    total.textContent = clock(duration);
    slider.setAttribute('aria-valuetext', clock(t));
  }
  function allSeekable(enabled) {
    const seekable = enabled && player.supports('seek');
    for (const el of [slider, action('back'), action('next')]) el.disabled = !seekable;
    const loop = seekable && player.supports('loop');
    delay.disabled = action('A').disabled = action('B').disabled = !loop;
  }
  function cancel() {
    clearTimeout(timer);
    counting = returning = false;
    message.hidden = true;
  }
  function notify(text) {
    message.classList.add('pc-note');
    message.textContent = text;
    message.hidden = false;
    timer = setTimeout(() => message.hidden = true, 1800);
  }
  function play() {
    player.play()?.catch(error => {
      if (error.name !== 'AbortError') notify('請按播放繼續');
    });
  }
  function toggle() {
    if (counting) {
      cancel();
      state(false);
    } else if (player.isPlaying()) player.pause();
    else {
      if (b !== null && (player.getTime() >= b || player.getTime() < a)) player.seek(a);
      countdownThenPlay();
    }
  }
  // 有設定倒數時，每次按播放都先倒數再開始（不限 AB 循環）（Claude 依使用者需求修改）
  function countdownThenPlay() {
    const secs = Number(delay.value);
    if (!secs) return play();
    cancel();
    counting = true;
    state(false);
    const end = performance.now() + secs * 1000;
    function tick() {
      if (!counting) return;
      const left = Math.ceil((end - performance.now()) / 1000);
      message.hidden = left <= 0;
      if (left > 0) {
        message.classList.remove('pc-note');
        message.textContent = left;
        timer = setTimeout(tick, 100);
      } else {
        counting = false;
        state(false);
        play();
      }
    }
    tick();
  }
  function seek(t) {
    cancel();
    state(player.isPlaying());
    player.seek(Math.max(0, Math.min(duration, t)));
    draw();
  }
  slider.oninput = () => {
    dragging = true;
    time.textContent = clock(+slider.value);
  };
  slider.onchange = () => {
    dragging = false;
    seek(+slider.value);
    slider.blur();
  };
  slider.onpointercancel = () => { dragging = false; };
  action('toggle').onclick = toggle;
  action('back').onclick = () => seek(player.getTime() - 2);
  action('next').onclick = () => seek(player.getTime() + 2);
  function mark(start) {
    cancel();
    state(player.isPlaying());
    const t = beats.snap(player.getTime());
    if (start) {
      a = t;
      b = null;
    } else if (a === null || t <= a) {
      notify(a === null ? '請先設定 A 起點' : 'B 必須在 A 之後，可關閉八拍對齊');
    } else {
      b = t;
      if (playing) repeat();
    }
    marks();
  }
  action('A').onclick = () => mark(true);
  action('B').onclick = () => mark(false);
  action('clear').onclick = () => {
    cancel();
    a = b = null;
    state(player.isPlaying());
    marks();
  };

  // YouTube 跳轉後可能短暫回報舊時間，等播放位置回到區間再檢查 B。
  function repeat() {
    if (b === null || counting || returning) return;
    cancel();
    returning = true;
    counting = +delay.value > 0;
    if (counting) {
      player.pause();
      state(false);
    }
    player.seek(a);
    const end = performance.now() + Number(delay.value) * 1000;
    function tick() {
      const left = Math.ceil((end - performance.now()) / 1000);
      message.hidden = left <= 0;
      if (left > 0) {
        message.classList.remove('pc-note');
        message.textContent = left;
        timer = setTimeout(tick, 100);
      } else {
        counting = false;
        if (!player.isPlaying()) {
          state(false);
          play();
        }
      }
    }
    tick();
  }
  function update() {
    if (bar.hidden || dragging) return;
    draw();
    if (b !== null && !counting) checkBoundary();
  }
  function checkBoundary() {
    if (dragging) return;
    if (player.getTime() < b) returning = false;
    else if (player.isPlaying()) repeat();
  }
  function animate() {
    if (b !== null && !counting) checkBoundary();
    if (playing && (player.kind === 'file' || player.kind === 'url')) frame = requestAnimationFrame(animate);
  }
  function state(active) {
    playing = active;
    cancelAnimationFrame(frame);
    if (playing && (player.kind === 'file' || player.kind === 'url')) frame = requestAnimationFrame(animate);
    describe(action('toggle'), playing || counting ? 'pause' : 'play',
      counting ? '取消倒數' : playing ? '暫停（空白鍵）' : '播放（空白鍵）');
    wake();
  }
  player.on('reset', () => {
    cancel();
    state(false);
    bar.hidden = true;
    a = b = null;
    dragging = false;
    duration = 0;
  });
  player.on('loaded', () => {
    bar.hidden = false;
    panel.hidden = player.kind === 'douyin' || player.kind === 'tiktok';
    positionFold();
    describe(action('fold'), panel.hidden ? 'chevronUp' : 'chevronDown',
      panel.hidden ? '展開播放列' : '收合播放列');
    action('toggle').disabled = !player.supports('play') || !player.supports('pause');
    time.textContent = total.textContent = '0:00';
    allSeekable(false);
    marks();
    syncRate();
    draw();
    state(player.isPlaying());
  });
  player.on('play', () => {
    if (counting) cancel();
    state(true);
    syncRate();
  });
  player.on('pause', () => state(false));
  player.on('ended', () => {
    state(false);
    repeat();
  });
  player.on('timeupdate', update);
  player.on('ratechange', syncRate);

  document.addEventListener('keydown', e => {
    if (bar.hidden || e.isComposing || e.metaKey || e.ctrlKey || e.altKey ||
      e.target.isContentEditable || e.target.closest('input,select,textarea,[role="dialog"]')) return;
    if (e.key === ' ' && e.target.closest('button:focus-visible') && !bar.contains(e.target)) return;
    const keys = { ' ': 'toggle', ArrowLeft: 'back', ArrowRight: 'next', '[': 'A', ']': 'B' };
    if (Object.hasOwn(keys, e.key)) {
      if (action(keys[e.key]).disabled) return;
      if (!e.repeat || e.key.startsWith('Arrow')) action(keys[e.key]).click();
    } else if (e.key === '-' || e.key === '=') {
      if (rate.disabled) return;
      const rates = speeds.filter(v => player.getRates().includes(v));
      const current = player.getRate();
      const next = e.key === '-' ? rates.reverse().find(v => v < current) : rates.find(v => v > current);
      if (next) player.setRate(next);
    } else return;
    e.preventDefault();
    wake();
  });
}
