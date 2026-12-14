import { iconHTML } from './icons.js';
import './pose.css';

// 骨向量 a、b 及 c、d 之間的夾角（度），建議傳入世界座標。三點時以 b 為頂點。
export function boneAngle(a, b, c, d) {
  const vector = (p, q) => [p.x - q.x, p.y - q.y, (p.z ?? 0) - (q.z ?? 0)];
  const u = vector(a, b), v = vector(c, d ?? b);
  const scale = Math.hypot(...u) * Math.hypot(...v);
  if (!scale) return null;
  const cosine = u.reduce((sum, x, i) => sum + x * v[i], 0) / scale;
  return Math.acos(Math.min(1, Math.max(-1, cosine))) * 180 / Math.PI;
}

// 以左右髖關節中點為原點，最高至最低關節的垂直距離為一個身高。
// 蹲姿可傳入先前站直時量得的 height。保留可見度，不改動原陣列。
export function normalizeLandmarks(points, height) {
  if (!points[23] || !points[24]) return [];
  const ys = points.map(p => p.y);
  const size = height ?? Math.max(...ys) - Math.min(...ys);
  if (!(size > 0)) return [];
  const center = key => ((points[23][key] ?? 0) + (points[24][key] ?? 0)) / 2;
  const x = center('x'), y = center('y'), z = center('z');
  return points.map(p => ({ ...p, x: (p.x - x) / size, y: (p.y - y) / size, z: ((p.z ?? 0) - z) / size }));
}

const paths = [
  [0,1,2,3,7], [0,4,5,6,8], [9,10], [11,12,24,23,11],
  [11,13,15,17,19,15,21], [12,14,16,18,20,16,22],
  [23,25,27,29,31,27], [24,26,28,30,32,28],
];

function draw(canvas, people) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  const colors = getComputedStyle(canvas);
  ctx.lineJoin = ctx.lineCap = 'round';
  people.forEach(({ landmarks }, i) => {
    const visible = p => p.visibility >= .4;
    ctx.beginPath();
    for (const path of paths) {
      let connect = false;
      for (const index of path) {
        const p = landmarks[index];
        if (visible(p)) {
          if (connect) ctx.lineTo(p.x * width, p.y * height);
          else ctx.moveTo(p.x * width, p.y * height);
        }
        connect = visible(p);
      }
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = colors.getPropertyValue('--pose-edge');
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = colors.getPropertyValue('--pose-' + i);
    ctx.stroke();
    ctx.fillStyle = colors.getPropertyValue('--pose-dot');
    for (const p of landmarks) {
      if (!visible(p)) continue;
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, 2.5, 0, 2 * Math.PI);
      ctx.fill();
    }
  });
}

// pose.subscribe('source' | 'camera', ({ time, people }) => …) 回傳取消函式。
// time 為影片或鏡頭時間（秒）。每人含 33 個未鏡像的 landmarks（相對影像）與
// worldLandmarks（公尺），score 為平均可見度，陣列順序不代表固定人物身分。
// pose.status.camera / source 與 pose.onStatus(fn) 提供 { target, state, delegate, error }。
// configure({ fps: 20, model: 'lite' | 'full' }) 調整上限或切換模型。
export function initPose(player, camera) {
  const states = {}, channels = {}, listeners = new Set();
  let model = 'lite', fps = 20;
  const workerURL = new URL(import.meta.env.BASE_URL + 'models/pose-worker.js', location.href);
  const targets = ['source', 'camera'];

  function createChannel(target) {
    const source = target === 'source';
    const pane = document.getElementById(target + '-pane');
    const video = () => source ? (['file', 'url'].includes(player.kind) ? player.element() : null) : camera.video;
    const subscribers = new Set();
    const canvas = document.createElement('canvas');
    canvas.className = 'pose-lines';
    canvas.hidden = true;
    const button = document.createElement('button');
    button.className = 'pane-btn pose-switch';
    button.title = '顯示骨架';
    button.setAttribute('aria-label', '顯示骨架');
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = iconHTML('pose') + '<span class="lbl">骨架</span>';
    const note = document.createElement('output');
    note.className = 'pose-note';
    note.hidden = true;
    pane.append(canvas, button, note);

    let worker, delegate, busy, ready, unsubscribe, raf, previous, last = 0, timeout;
    const capture = document.createElement('canvas');
    const context = capture.getContext('2d', { alpha: false });
    function publish(state, error = null) {
      states[target] = Object.freeze({ target, state, delegate, error });
      for (const fn of listeners) {
        try { fn(states[target]); } catch (error) { console.error(error); }
      }
    }
    function message(text, temporary = false) {
      clearTimeout(timeout);
      note.textContent = text;
      note.hidden = !text;
      if (temporary) timeout = setTimeout(() => note.hidden = true, 4000);
    }
    function dispose() {
      cancelAnimationFrame(raf);
      worker?.terminate();
      worker = null;
      ready = busy = false;
      previous = undefined;
      canvas.hidden = true;
      capture.width = 0;
    }
    function fail(reason) {
      toggle(false);
      dispose();
      publish('error', reason);
      message(reason, true);
    }
    function start(type = 'GPU') {
      dispose();
      delegate = type;
      publish('loading');
      if (unsubscribe) message('骨架載入中…');
      const fallback = error => {
        if (type === 'GPU') start('CPU');
        else {
          console.warn('骨架偵測失敗', error);
          fail('無法載入骨架，請確認網路與瀏覽器支援後重試。');
        }
      };
      try {
        const task = new Worker(workerURL, { type: 'module' });
        worker = task;
        task.onerror = event => { if (task === worker) fallback(event.message); };
        task.onmessage = ({ data }) => {
          if (task !== worker) return;
          if (data.error) return fallback(data.error);
          if (data.ready) {
            ready = true;
            if (unsubscribe) message('正在辨識第一張畫面…');
            tick();
            return;
          }
          busy = false;
          if (states[target].state === 'loading') {
            message('');
            publish('running');
          }
          if (source && Math.abs(player.getTime() - data.time) > .35) return;
          for (const callback of subscribers) {
            try { callback(data); } catch (error) { console.error(error); }
          }
        };
        task.postMessage({ model, count: source ? 8 : 1, delegate });
      } catch (error) { fallback(error); }
    }

    // 一次最多一張待處理畫面。跳過重複影格、背景頁和偵測器忙碌期間的影格。
    function tick(now = performance.now()) {
      if (!ready || !subscribers.size) return;
      raf = requestAnimationFrame(tick);
      if (busy || document.hidden || now - last < 1000 / fps - 1) return;
      const input = video();
      if (!input || input.readyState < 2 || input.seeking || !input.videoWidth) {
        canvas.hidden = true;
        previous = undefined;
        return;
      }
      const time = source ? player.getTime() : input.currentTime;
      if (time === previous) return;
      previous = time;
      last = now;
      const ratio = Math.min(1, (source ? 960 : 640) / Math.max(input.videoWidth, input.videoHeight));
      const w = Math.round(input.videoWidth * ratio), h = Math.round(input.videoHeight * ratio);
      if (capture.width !== w || capture.height !== h) {
        canvas.width = capture.width = w;
        canvas.height = capture.height = h;
      }
      busy = true;
      const task = worker;
      captureFrame(task, time, input, w, h);
    }

    async function captureFrame(task, time, input, w, h) {
      try {
        context.drawImage(input, 0, 0, w, h);
        const image = await createImageBitmap(capture);
        if (task !== worker) return image.close();
        task.postMessage({ image, time }, [image]);
      } catch {
        capture.width = 0;
        if (task === worker) fail('影片不允許讀取畫面，請下載後改用「上傳影片」。');
      }
    }

    function subscribe(callback) {
      if (typeof callback !== 'function') throw new TypeError('需要回呼函式');
      const entry = data => callback(data);
      subscribers.add(entry);
      if (!worker && (!source || video())) start();
      return () => {
        if (!subscribers.delete(entry) || subscribers.size) return;
        dispose();
        publish('idle');
      };
    }
    function toggle(on) {
      unsubscribe?.();
      unsubscribe = null;
      canvas.hidden = true;
      message('');
      if (on) {
        message('骨架載入中…');
        unsubscribe = subscribe(({ people }) => {
          canvas.hidden = false;
          draw(canvas, people);
        });
        previous = undefined;
        if (ready) message('');
      }
      button.classList.toggle('active', on);
      button.setAttribute('aria-pressed', on);
    }
    button.onclick = () => {
      if (unsubscribe) return toggle(false);
      if (source && !video()) return message('請先上傳影片或載入影片直連。', true);
      if (!source && !camera.getStream()?.active) return message('請先開啟鏡頭。', true);
      toggle(true);
    };
    if (source) player.on('reset', () => {
      toggle(false);
      if (subscribers.size) { dispose(); publish('idle'); }
    });
    if (source) {
      player.on('loaded', () => {
        if (subscribers.size && video() && !worker) start();
      });
    } else {
      camera.video.addEventListener('emptied', () => {
        if (!camera.getStream()?.active) toggle(false);
      });
      const delayed = pane.querySelector('.delay-canvas');
      const review = pane.querySelector('#take-review');
      const changes = new MutationObserver(() => {
        if (unsubscribe && (delayed?.hidden === false || review?.hidden === false)) toggle(false);
      });
      for (const el of [delayed, review]) if (el) changes.observe(el, { attributeFilter: ['hidden'] });
    }
    publish('idle');
    return { subscribe, reload() { if (subscribers.size) start(); } };
  }

  for (const name of targets) channels[name] = createChannel(name);
  return {
    get status() { return { ...states }; },
    subscribe(target, callback) {
      if (!targets.includes(target)) throw new TypeError('來源必須是 camera 或 source');
      return channels[target].subscribe(callback);
    },
    onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    configure(options) {
      if (options.fps != null) {
        if (!Number.isFinite(options.fps) || options.fps < 1 || options.fps > 60) throw new RangeError('頻率須為 1 至 60');
        fps = options.fps;
      }
      if (options.model && options.model !== model) {
        if (!['lite', 'full'].includes(options.model)) throw new RangeError('未知模型');
        model = options.model;
        for (const name of targets) channels[name].reload();
      }
    },
    boneAngle, normalizeLandmarks,
  };
}
