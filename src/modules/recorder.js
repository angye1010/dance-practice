import { iconHTML } from './icons.js';
import './recorder.css';

// 清單只讀取縮圖與時間資料，影片在回放或下載時才讀取。
let database;
function openDatabase() {
  if (!database) database = new Promise((resolve, reject) => {
    const request = indexedDB.open('cuerina-recordings', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('takes');
      request.result.createObjectStore('videos');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database;
}

async function storeTake(id, info, blob) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['takes', 'videos'], 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    for (const [name, value] of [['takes', info], ['videos', blob]]) {
      const store = tx.objectStore(name);
      if (info) store.put(value, id);
      else store.delete(id);
    }
  });
}

async function read(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = id ? db.transaction('videos').objectStore('videos').get(id)
      : db.transaction('takes').objectStore('takes').getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function clock(seconds) {
  const n = Math.max(0, Math.floor(seconds));
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}

function thumbnail(video) {
  if (!video.videoWidth) return '';
  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = Math.round(180 * video.videoHeight / video.videoWidth);
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', .75);
}

function mimeType() {
  if (!window.MediaRecorder) return '';
  const apple = /iPhone|iPad|iPod|Safari/.test(navigator.userAgent) &&
    (!/Chrome|Chromium|Android/.test(navigator.userAgent) || /iPhone|iPad|iPod/.test(navigator.userAgent));
  const types = apple ? ['video/mp4'] : ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  return types.find(type => MediaRecorder.isTypeSupported(type));
}

export function initRecorder(player, camera) {
  const root = document.getElementById('camera-overlay');
  const button = (id, title, icon) =>
    `<button class="pane-btn" id="${id}" title="${title}" aria-label="${title}">${iconHTML(icon)}<span class="lbl">${title}</span></button>`;
  root.innerHTML = `
    <video id="take-review" playsinline muted hidden></video>
    <div id="take-tools">
      ${button('take-list','我的錄影','film')}
      <button class="pane-btn" id="take-record" title="開始錄影" aria-label="開始錄影"></button>
      ${button('take-restart','重新回放','play')}
      ${button('take-live','回到即時鏡頭','camera')}
    </div>
    <div id="take-clock" hidden></div>
    <output id="take-note" hidden></output>
    <dialog id="take-library" role="dialog" aria-labelledby="take-title">
      <header><strong id="take-title">我的錄影</strong>
        <button class="icon-btn" title="關閉" aria-label="關閉">${iconHTML('close')}</button></header>
      <p>只存在這個瀏覽器。清除網站資料前，請先下載想保留的錄影。</p>
      <div id="take-items"></div>
    </dialog>`;
  const get = id => root.querySelector('#take-' + id);
  const record = get('record'), review = get('review'), library = get('library');
  const list = get('list'), live = get('live'), restart = get('restart');
  const timer = get('clock'), note = get('note');
  const format = mimeType();
  let session, playback, noticeTimer, loopStart, pending;
  let frame = 0;
  live.hidden = restart.hidden = true;
  function notice(text) {
    clearTimeout(noticeTimer);
    note.textContent = text;
    note.hidden = false;
    noticeTimer = setTimeout(() => note.hidden = true, 4100);
  }

  // 控制列未公開 A 點事件。滑鼠和鍵盤都會觸發 A 按鈕，時間一律向 player 取得。
  const controls = document.getElementById('source-controls-bar');
  controls.addEventListener('click', e => {
    if (e.target.closest('[data-action="A"]')) loopStart = player.getTime();
  }, true);
  const hasLoop = () => loopStart != null && controls.querySelector('[data-action="B"][aria-pressed="true"]');

  async function download(info, blob) {
    const mp4 = blob.type.includes('mp4');
    const name = 'CueRina-' + info.id + (mp4 ? '.mp4' : '.webm');
    if (mp4 && navigator.canShare) {
      const file = new File([blob], name, { type: 'video/mp4' });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }

  function stop() {
    if (session?.recorder.state !== 'recording') return;
    sample();
    session.stopping = true;
    session.recorder.stop();
  }

  // 每次變速、跳轉或循環都建立新片段，保留鏡頭時間與原片時間的對應。
  function sample() {
    if (!session || session.stopping) return;
    const { info, started } = session;
    const elapsed = (performance.now() - started) / 1000;
    info.duration = elapsed;
    timer.textContent = clock(elapsed);
    if (!info.source) return;
    const t = player.getTime();
    const last = info.parts.at(-1);
    const rate = player.isPlaying() ? player.getRate() : 0;
    if (last.rate !== rate || Math.abs(t - last.start - (elapsed - last.offset) * rate) > .25) {
      info.parts.push({ offset: elapsed, start: t, rate });
    }
    info.low = Math.min(info.low, t);
    info.high = Math.max(info.high, t);
  }

  async function finish() {
    const { recorder, chunks, info, interval } = session;
    clearInterval(interval);
    sample();
    session = null;
    timer.hidden = true;
    record.classList.remove('recording');
    record.title = record.ariaLabel = '開始錄影';
    record.disabled = true;
    const blob = new Blob(chunks, { type: recorder.mimeType || format });
    try {
      if (!blob.size) return notice('沒有錄到畫面，請確認鏡頭後再試。');
      await storeTake(info.id, info, blob);
      notice('已存到「我的錄影」');
    } catch {
      pending = { info, blob };
      notice('儲存失敗，請到「我的錄影」下載暫存影片，重新整理後會消失。');
    } finally {
      list.disabled = record.disabled = false;
    }
  }

  record.onclick = () => {
    if (session) return stop();
    if (pending) return notice('請先下載並移除「我的錄影」裡的暫存影片。');
    if (!format) return notice('瀏覽器不支援錄影，請換用新版 Safari 或 Chrome。');
    const stream = camera.getStream();
    if (!stream?.active || camera.video.readyState < 2) return notice('請先開啟鏡頭，等畫面出現後再錄影。');
    const source = player.supports('seek') && player.supports('play');
    const loop = source && hasLoop();
    let start = source ? player.getTime() : 0;
    if (loop) start = loopStart;
    else if (source && start >= player.getDuration()) start = 0;
    const info = { id: Date.now(), source: source ? player.kind : null,
      key: source ? player.getSourceKey() : null, low: start, high: start,
      parts: [{ offset: 0, start, rate: source ? player.getRate() : 1 }] };
    try {
      info.thumb = thumbnail(camera.video);
      const recorder = new MediaRecorder(stream, { mimeType: format });
      const chunks = [];
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = finish;
      recorder.onerror = () => { stop(); notice('鏡頭錄影中斷，請檢查已錄片段。'); };
      recorder.start(1000);
      session = { recorder, chunks, info, started: performance.now(), interval: setInterval(sample, 100) };
      notice(source ? '正在錄影' : '單獨錄影，這個來源無法同步回放');
      timer.textContent = '0:00';
      timer.hidden = false;
      record.classList.add('recording');
      record.title = record.ariaLabel = '停止錄影';
      list.disabled = true;
      if (source && (loop || start === 0)) player.seek(start);
      if (source && !player.isPlaying()) player.play()?.catch(() => notice('請按原影片的播放鍵'));
    } catch {
      stop();
      notice('無法開始錄影，請檢查鏡頭或瀏覽器支援。');
    }
  };

  function leave() {
    if (!playback) return;
    cancelAnimationFrame(frame);
    playback = null;
    review.pause();
    URL.revokeObjectURL(review.src);
    review.removeAttribute('src');
    review.load();
    review.hidden = live.hidden = restart.hidden = true;
    record.hidden = false;
    root.classList.remove('reviewing');
  }
  live.onclick = leave;

  function mirror() {
    review.classList.toggle('mirrored', camera.isMirrored());
  }
  document.getElementById('camera-mirror').addEventListener('click', mirror);

  // 原片為主時鐘。每次播放、暫停、變速與跳秒都校準，避免兩邊累積誤差。
  function sync() {
    if (!playback?.linked || playback.waiting) return;
    const { info } = playback;
    const t = player.getTime();
    const playing = player.isPlaying();
    const parts = info.parts;
    let index = playback.index;
    const part = parts[index];
    const next = parts[index + 1];
    const end = next?.offset ?? info.duration;
    const boundary = part.start + (end - part.offset) * part.rate;
    const wrapped = t < playback.last - .15 && playback.last > boundary - .3;
    // 手動倒退到上一個變速區間時，重新找對應的錄影位置。
    if (!wrapped && t < part.start - .1 && index > 0) {
      while (index > 0 && t < parts[index].start - .1) index--;
      playback.index = index;
    } else if (next && (t >= boundary - .025 || wrapped) && playing) {
      do { index++; } while (parts[index] && !parts[index].rate);
      if (parts[index]) {
        playback.index = index;
        if (Math.abs(parts[index].start - t) > .18) {
          player.seek(parts[index].start);
          playback.last = parts[index].start;
          return;
        }
      }
    }
    playback.last = t;
    const current = parts[playback.index];
    const offset = current.offset + (t - current.start) / (current.rate || 1);
    if (offset >= info.duration - .025 && playing) {
      player.pause();
      review.pause();
      notice('對比回放結束，可按「重新回放」再看一次');
      return;
    }
    const position = Math.max(0, Math.min(info.duration, offset));
    if (review.readyState && !review.seeking && Math.abs(review.currentTime - position) > .11) {
      review.currentTime = position;
    }
    const speed = Math.max(.125, Math.min(8, player.getRate() / (current.rate || 1)));
    if (review.playbackRate !== speed) review.playbackRate = speed;
    if ((!playing || offset < 0) && !review.paused) review.pause();
    else if (playing && offset >= 0 && review.paused && !review.ended) review.play().catch(() => {});
  }

  function follow() {
    if (!playback?.linked) return;
    sync();
    if (player.isPlaying()) frame = requestAnimationFrame(follow);
  }

  function replay() {
    const state = playback;
    state.index = 0;
    state.last = state.info.parts[0].start;
    state.waiting = review.readyState < 2;
    review.currentTime = 0;
    review.play().catch(error => {
      if (playback === state && error.name !== 'AbortError') notice('無法回放，請下載影片查看。');
    });
    if (state.linked) {
      player.seek(state.last);
      player.play()?.catch(() => notice('請按原影片的播放鍵繼續'));
      cancelAnimationFrame(frame);
      follow();
    }
  }
  restart.onclick = replay;
  review.onplaying = () => {
    if (!playback?.waiting) return;
    playback.waiting = false;
    sync();
  };
  review.onended = () => { if (playback?.linked) player.pause(); };

  function compare(info, blob) {
    leave();
    const linked = !!info.source && player.supports('seek') && player.getSourceKey() === info.key;
    playback = { info, linked };
    root.classList.add('reviewing');
    review.hidden = live.hidden = restart.hidden = false;
    record.hidden = true;
    mirror();
    review.controls = !linked;
    review.src = URL.createObjectURL(blob);
    if (!linked && player.isPlaying()) player.pause();
    if (!linked && info.source) notice('請重新載入同一支原影片再選錄影，目前只播放錄影。');
    replay();
  }

  player.on('reset', () => {
    stop();
    loopStart = null;
    leave();
  });
  for (const event of ['timeupdate', 'pause', 'play', 'ratechange', 'ended']) {
    player.on(event, () => {
      if (session) sample();
      if (!playback?.linked) return;
      if (event === 'play') {
        cancelAnimationFrame(frame);
        follow();
      } else sync();
    });
  }

  function row(info, temporary) {
    const item = document.createElement('article');
    item.innerHTML = `<button class="btn take-open" title="播放錄影">
      <img alt=""><span><strong></strong><small></small></span>${iconHTML('play')}</button>
      <button class="icon-btn" title="下載錄影" aria-label="下載錄影">${iconHTML('upload')}</button>
      <button class="icon-btn" title="刪除錄影" aria-label="刪除錄影">${iconHTML('trash')}</button>`;
    const [open, save, remove] = item.querySelectorAll('button');
    item.querySelector('img').src = info.thumb;
    item.querySelector('strong').textContent = (temporary ? '暫存 · ' : '') +
      new Date(info.id).toLocaleString('zh-TW', { hour12: false });
    const position = t => clock(t) + '.' + Math.floor((t % 1) * 10);
    item.querySelector('small').textContent = position(info.duration) + ' · ' +
      (info.source ? '原片 ' + position(info.low) + ' – ' + position(info.high) : '單獨錄影');
    const getBlob = () => temporary ? pending.blob : read(info.id);
    open.onclick = async () => {
      try {
        const blob = await getBlob();
        if (!blob) throw new Error();
        library.close();
        compare(info, blob);
      } catch { alert('無法讀取這段錄影。'); }
    };
    save.onclick = async () => {
      try { await download(info, await getBlob()); } catch { alert('下載失敗，請再試一次。'); }
    };
    remove.onclick = async () => {
      if (!confirm('確定刪除這段錄影嗎？刪除後無法復原。')) return;
      try {
        if (temporary) pending = null;
        else await storeTake(info.id);
        if (playback?.info.id === info.id) leave();
        await showList();
      } catch { alert('刪除失敗，請再試一次。'); }
    };
    return item;
  }

  async function showList() {
    if (!library.open) {
      if (playback?.linked) player.pause();
      else if (playback) review.pause();
      library.showModal();
    }
    const items = get('items');
    items.textContent = '讀取中…';
    try {
      const takes = await read();
      items.replaceChildren(...takes.reverse().map(info => row(info, false)));
      if (!takes.length) items.textContent = '還沒有錄影。開啟鏡頭後，按紅色圓鈕開始。';
    } catch { items.textContent = '無法讀取瀏覽器儲存空間。'; }
    if (pending) items.prepend(row(pending.info, true));
  }
  list.onclick = showList;
  library.querySelector('header button').onclick = () => library.close();
}
