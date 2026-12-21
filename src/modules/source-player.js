// 原影片：上傳檔案、影片直連、YouTube、TikTok 或抖音。
// 對外提供統一介面（player），其他功能（變速、AB 循環、字幕…）只透過這個介面操作，
// 不要直接碰 <video> 或 YouTube API。
//
// player 介面：
//   kind            'file' | 'url' | 'youtube' | 'tiktok' | 'douyin' | null
//   supports(feature) -> bool  練習列可操作的 play、pause、seek、rate、loop
//   readMedia(signal, progress) -> Promise<ArrayBuffer>  讀取上傳檔或直連供本機分析
//   getSourceKey() -> string|null  目前影片的識別碼（註記等功能用來分開存資料）
//   play() / pause()
//   seek(sec)
//   getTime() -> sec
//   getDuration() -> sec
//   setRate(r)      播放速度（YouTube 只支援 0.25~2 的固定級距）
//   getRate() / getRates()  目前速度、可用速度
//   useCustomControls()  在載入影片前切換到練習控制列
//   isPlaying() -> bool
//   on('timeupdate' | 'loaded' | 'play' | 'pause' | 'reset' | 'ended' | 'ratechange', fn)

export function initSourcePlayer() {
  const video = document.getElementById('source-video');
  const ytHolder = document.getElementById('youtube-holder');
  const placeholder = document.getElementById('source-placeholder');
  const fileInput = document.getElementById('file-input');
  const urlInput = document.getElementById('url-input');
  const urlLoad = document.getElementById('url-load');
  const mirrorBtn = document.getElementById('source-mirror');

  const listeners = {};
  const emit = (ev, ...a) => (listeners[ev] || []).forEach((fn) => fn(...a));
  let kind = null;
  let sourceKey = null;
  let yt = null;
  let ytTimer = null;
  let objectUrl = null;

  let generation = 0;
  let linkRequest = 0;
  let clip = null;
  const native = () => kind === 'file' || kind === 'url';
  const tip = document.createElement('div');
  tip.className = 'pane-btn';
  tip.style.cssText = 'top:52px;left:50%;transform:translateX(-50%);width:max-content;max-width:94%;white-space:normal;height:auto;padding:7px 10px;text-align:center;pointer-events:none';
  tip.hidden = true;
  tip.setAttribute('role', 'status');
  video.parentElement.append(tip);
  let tipTimer;
  function hint(text) {
    clearTimeout(tipTimer);
    tip.textContent = text;
    tip.hidden = false;
    tipTimer = setTimeout(() => tip.hidden = true, 8000);
  }

  function command(type, value) {
    clip.frame.contentWindow.postMessage({ type, value, 'x-tiktok-player': true }, 'https://www.tiktok.com');
  }

  const player = {
    get kind() { return kind; },
    async readMedia(signal, progress) {
      if (!native()) throw new Error('這個來源請用 T 打拍子。');
      const response = await fetch(video.currentSrc || video.src, { signal });
      if (!response.ok) throw new Error('讀取影片失敗，請上傳檔案或手動打拍。');
      const size = Number(response.headers.get('content-length'));
      if (!size || !response.body) return response.arrayBuffer();
      const reader = response.body.getReader();
      let loaded = 0;
      const stream = new ReadableStream({
        async pull(controller) {
          const { done, value } = await reader.read();
          if (done) return controller.close();
          loaded += value.length;
          progress(Math.min(1, loaded / size));
          controller.enqueue(value);
        },
      });
      return new Response(stream).arrayBuffer();
    },
    getSourceKey() { return sourceKey; },
    supports(feature) {
      const basic = native() || kind === 'youtube' || (kind === 'tiktok' && clip?.ready === true);
      switch (feature) {
        case 'play': case 'pause': return basic;
        case 'seek': case 'loop': return basic && Number.isFinite(player.getDuration()) && player.getDuration() > 0;
        case 'rate': case 'setRate': return player.getRates().length > 1;
        default: return false;
      }
    },
    useCustomControls() { video.controls = false; },
    getRate() { return native() ? video.playbackRate : (yt?.getPlaybackRate?.() ?? 1); },
    getRates() {
      if (native()) return [0.25, 0.5, 0.75, 1, 1.25, 1.5];
      return yt?.getAvailablePlaybackRates?.() ?? [1];
    },
    play() {
      if (!player.supports('play')) return;
      if (native()) return video.play();
      if (clip) return command('play');
      yt?.playVideo?.();
    },
    pause() {
      if (!player.supports('pause')) return;
      if (native()) return video.pause();
      if (clip) return command('pause');
      yt?.pauseVideo?.();
    },
    seek(sec) {
      if (!player.supports('seek')) return;
      if (native()) video.currentTime = sec;
      else if (clip) command('seekTo', sec);
      else yt?.seekTo?.(sec, true);
    },
    getTime() { return native() ? video.currentTime : (clip?.time ?? yt?.getCurrentTime?.() ?? 0); },
    getDuration() { return native() ? video.duration : (clip?.duration ?? yt?.getDuration?.() ?? 0); },
    setRate(r) {
      if (!player.supports('rate')) return;
      if (native()) { video.preservesPitch = true; video.playbackRate = r; }
      else yt?.setPlaybackRate?.(r);
    },
    isPlaying() { return native() ? !video.paused : (clip?.playing ?? (yt?.getPlayerState?.() === 1)); },
    on(ev, fn) { (listeners[ev] ||= []).push(fn); },
    element: () => (native() ? video : ytHolder),
  };

  function reset() {
    generation++;
    linkRequest++;
    clip = null;
    tip.hidden = true;
    emit('reset');
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('crossorigin');
    video.load();
    video.hidden = true;
    if (objectUrl) URL.revokeObjectURL(objectUrl), (objectUrl = null);
    clearInterval(ytTimer);
    yt?.destroy?.();
    yt = null;
    ytHolder.innerHTML = '<div id="youtube-player"></div>';
    ytHolder.hidden = true;
    placeholder.hidden = false;
    kind = null;
    sourceKey = null;
  }

  // ---- 上傳檔案（保持原畫質，不轉檔）----
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    reset();
    sourceKey = 'file:' + file.name + ':' + file.size;
    loadNative(URL.createObjectURL(file), 'file');
    fileInput.value = '';
  });
  // 電腦：把影片（從「照片」App、Finder、檔案總管）拖進網頁任何地方都會載入（Claude 新增，FIX-03 修正）
  // 「照片」App 拖曳時瀏覽器不一定會先告訴我們是檔案，所以整個網頁一律擋下「拖進來就開新分頁」的預設行為。
  const pane = video.closest('.pane');
  let dragDepth = 0;
  const external = (e) => !e.dataTransfer || [...(e.dataTransfer.types || [])].some((t) => t !== 'text/plain' && t !== 'text/html') || e.dataTransfer.types.length === 0;
  window.addEventListener('dragenter', (e) => {
    if (!external(e)) return;
    e.preventDefault();
    dragDepth++;
    pane.classList.add('drop-ready');
  });
  window.addEventListener('dragover', (e) => {
    e.preventDefault(); // 不讓瀏覽器自己開檔案
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) pane.classList.remove('drop-ready');
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    pane.classList.remove('drop-ready');
    useFiles([...(e.dataTransfer?.files || [])]);
  });
  // 複製貼上：在「照片」App 或 Finder 複製影片（⌘C），回到網頁按 ⌘V（FIX-04）
  window.addEventListener('paste', (e) => {
    if (e.target.closest?.('input,textarea,[contenteditable="true"]')) return; // 在網址欄貼網址照舊
    const files = [...(e.clipboardData?.files || [])];
    if (!files.length) return;
    e.preventDefault();
    useFiles(files);
  });

  // 「照片」App 給的影片檔常常沒有正確的檔案類型、檔名也是一串亂碼，
  // 所以不只看類型和副檔名：其他檔案都實際試播看看，能播就用（FIX-04）
  function canPlay(file) {
    return new Promise((resolve) => {
      const test = document.createElement('video');
      const url = URL.createObjectURL(file);
      const done = (ok) => { clearTimeout(timer); URL.revokeObjectURL(url); test.removeAttribute('src'); resolve(ok); };
      const timer = setTimeout(() => done(false), 5000);
      test.muted = true;
      test.preload = 'metadata';
      test.onloadedmetadata = () => done(test.videoWidth > 0 || test.duration > 0);
      test.onerror = () => done(false);
      test.src = url;
    });
  }
  async function useFiles(files) {
    if (!files.length) return;
    const looksVideo = (f) => f.type.startsWith('video/') || /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(f.name);
    const others = files.filter((f) => !looksVideo(f) && !f.type.startsWith('image/') && !f.type.startsWith('text/'));
    let file = files.find(looksVideo);
    if (!file) {
      hint('讀取中…');
      for (const f of others) { if (await canPlay(f)) { file = f; break; } }
    }
    if (!file) {
      const photo = files.some((f) => f.type.startsWith('image/'));
      return hint(photo
        ? '只收到影片的縮圖，沒收到影片本身。請先把影片從「照片」App 拖到桌面，再從桌面拖進來；或換用 Safari 試試。'
        : '這不是影片檔（' + files.map((f) => f.type || f.name).join('、') + '）。請拖影片進來，或按「相簿／檔案」選擇。');
    }
    tip.hidden = true;
    const dt = new DataTransfer();
    dt.items.add(file);
    fileInput.files = dt.files;
    fileInput.dispatchEvent(new Event('change'));
  }
  function loadNative(src, type) {
    kind = type;
    if (type === 'file') objectUrl = src;
    else {
      sourceKey = 'url:' + src;
      // 允許跨來源讀取的直連才可送入本機骨架偵測。
      video.crossOrigin = 'anonymous';
    }
    video.src = src;
    video.hidden = false;
    placeholder.hidden = true;
  }
  video.addEventListener('error', () => {
    if (!native() || !video.error) return;
    if (kind === 'url' && video.hasAttribute('crossorigin') && !video.readyState) {
      // 不提供跨來源授權的網站仍可使用一般播放。
      video.removeAttribute('crossorigin');
      video.load();
      return;
    }
    reset();
    hint('無法播放，請確認影片格式與網址，或改用「上傳影片」。');
  });
  for (const event of ['ended', 'ratechange', 'loadedmetadata', 'timeupdate', 'play', 'pause']) {
    video.addEventListener(event, () => {
      if (native()) emit(event === 'loadedmetadata' ? 'loaded' : event, video.currentTime);
    });
  }

  // ---- YouTube ----
  function parseYouTubeId(url) {
    const m = url.match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
    return m ? m[1] : (/^[\w-]{11}$/.test(url.trim()) ? url.trim() : null);
  }

  let ytApiReady = null;
  function loadYouTubeApi() {
    if (ytApiReady) return ytApiReady;
    ytApiReady = new Promise((resolve) => {
      if (window.YT?.Player) return resolve();
      window.onYouTubeIframeAPIReady = resolve;
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    });
    return ytApiReady;
  }

  async function loadYouTube(id) {
    reset();
    const request = generation;
    await loadYouTubeApi();
    if (request !== generation) return;
    ytHolder.hidden = false;
    placeholder.hidden = true;
    kind = 'youtube';
    sourceKey = 'yt:' + id;
    yt = new window.YT.Player('youtube-player', {
      videoId: id,
      playerVars: { playsinline: 1, controls: video.controls ? 1 : 0, rel: 0, modestbranding: 1 },
      events: {
        onReady: () => {
          if (request !== generation) return;
          // 要求最高畫質（YouTube 不一定照做）
          yt.setPlaybackQuality?.('highres');
          emit('loaded');
        },
        onPlaybackRateChange: () => emit('ratechange'),
        onStateChange: (e) => {
          if (request !== generation) return;
          if (e.data === 0) emit('ended');
          if (e.data === 1) emit('play');
          if (e.data === 2) emit('pause');
        },
      },
    });
    // YouTube 沒有 timeupdate 事件，用輪詢模擬
    ytTimer = setInterval(() => yt?.getCurrentTime && emit('timeupdate', yt.getCurrentTime()), 100);
  }

  // 分享文字只取網址。嵌入網址由平台與數字編號組合，不直接載入任意網頁。
  function embed(platform, id) {
    reset();
    kind = platform;
    sourceKey = platform + ':' + id;
    const frame = document.createElement('iframe');
    frame.title = platform === 'tiktok' ? 'TikTok 影片' : '抖音影片';
    frame.allowFullscreen = true;
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    if (platform === 'tiktok') {
      clip = { frame, ready: false, playing: false, time: 0, duration: 0 };
      frame.src = 'https://www.tiktok.com/player/v1/' + id;
    } else {
      frame.src = 'https://open.douyin.com/player/video?vid=' + id + '&autoplay=0';
    }
    ytHolder.replaceChildren(frame);
    ytHolder.hidden = false;
    placeholder.hidden = true;
    emit('loaded');
    hint('請用內嵌播放器播放。要使用完整功能（變速、扒舞分析），請下載影片後用「上傳影片」。');
  }

  window.addEventListener('message', ({ origin, source, data }) => {
    if (!clip || origin !== 'https://www.tiktok.com' || source !== clip.frame.contentWindow ||
        data?.['x-tiktok-player'] !== true) return;
    const { type, value } = data;
    if (type === 'onPlayerReady' || (type === 'onCurrentTime' && !clip.ready)) {
      clip.ready = true;
      emit('loaded');
    }
    if (type === 'onCurrentTime' && Number.isFinite(value?.currentTime) && Number.isFinite(value.duration)) {
      clip.time = value.currentTime;
      clip.duration = value.duration;
      emit('timeupdate', clip.time);
    } else if (type === 'onStateChange' && [0, 1, 2].includes(value)) {
      clip.playing = value === 1;
      emit(['ended', 'play', 'pause'][value]);
    } else if (type === 'onPlayerError') {
      clip.ready = clip.playing = false;
      emit('reset');
      emit('loaded');
      hint('TikTok 無法播放這支影片，請確認分享權限或改用「上傳影片」。');
    }
  });

  function postId(url) {
    const path = url.pathname.match(/\/(?:video|share\/video|player\/v1|embed(?:\/v2)?|v)\/(\d{8,22})(?:\.html|\/|$)/);
    if (path) return path[1];
    for (const key of ['modal_id', 'item_id', 'vid']) {
      const id = url.searchParams.get(key);
      if (/^\d{8,22}$/.test(id)) return id;
    }
  }

  urlInput.placeholder = '貼上影片網址';
  urlInput.title = 'YouTube、抖音、TikTok 或 MP4、WebM、MOV 直連';
  placeholder.querySelector('.ph-sub').textContent = '從相簿或檔案選影片，或在上方貼上 YouTube、抖音、TikTok 網址';
  urlLoad.addEventListener('click', async () => {
    const attempt = ++linkRequest;
    const text = urlInput.value.trim();
    const raw = text.match(/https?:\/\/[^\s，。！？「」]+/i)?.[0] ?? text;
    if (/^[\w-]{11}$/.test(raw)) return loadYouTube(raw);
    let url;
    try {
      url = new URL(raw.includes('://') ? raw : 'https://' + raw);
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error();
    } catch {
      return hint('請貼上有效的影片網址。');
    }
    if (/\.(mp4|webm|mov)$/i.test(url.pathname)) {
      reset();
      return loadNative(url.href, 'url');
    }
    const host = url.hostname;
    if (/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(host)) {
      const id = parseYouTubeId(url.href);
      if (id) return loadYouTube(id);
    }
    const platform = host.match(/(?:^|\.)(douyin|tiktok)\.com$/)?.[1];
    if (!platform) return hint('請貼上 YouTube、抖音、TikTok 或 MP4、WebM、MOV 影片網址。');
    const id = postId(url);
    if (id) return embed(platform, id);
    if (/^(v\.douyin|v[mt]\.tiktok)\.com$/.test(host) || /^\/t\//.test(url.pathname)) {
      try {
        const response = await fetch(url, { method: 'HEAD', credentials: 'omit', signal: AbortSignal.timeout(5000) });
        if (attempt !== linkRequest) return;
        const resolved = new URL(response.url);
        const resolvedId = postId(resolved);
        if ((resolved.hostname === platform + '.com' || resolved.hostname.endsWith('.' + platform + '.com')) && resolvedId) return embed(platform, resolvedId);
      } catch {
        // 平台可能禁止跨來源讀取轉址，改由使用者在新分頁開啟。
      }
      if (attempt !== linkRequest) return;
      if (confirm('短網址無法自動展開。要開啟原始連結嗎？請複製轉址後含影片編號的完整網址，再回來貼上。')) {
        window.open(url.href, '_blank', 'noopener,noreferrer');
      }
      return;
    }
    hint('請開啟影片，再貼上含影片編號的完整網址。');
  });
  urlInput.addEventListener('keydown', (e) => e.key === 'Enter' && urlLoad.click());

  // ---- 原影片鏡像 ----
  let mirrored = localStorage.getItem('source.mirror') === '1';
  const applyMirror = () => {
    video.classList.toggle('mirrored', mirrored);
    ytHolder.classList.toggle('mirrored', mirrored);
    mirrorBtn.classList.toggle('on', mirrored);
  };
  applyMirror();
  mirrorBtn.addEventListener('click', () => {
    mirrored = !mirrored;
    localStorage.setItem('source.mirror', mirrored ? '1' : '0');
    applyMirror();
  });

  return player;
}
