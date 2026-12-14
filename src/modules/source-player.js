// 原影片：上傳檔案 或 YouTube。
// 對外提供統一介面（player），其他功能（變速、AB 循環、字幕…）只透過這個介面操作，
// 不要直接碰 <video> 或 YouTube API。
//
// player 介面：
//   kind            'file' | 'youtube' | null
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
  let yt = null;
  let ytTimer = null;
  let objectUrl = null;

  const player = {
    get kind() { return kind; },
    useCustomControls() { video.controls = false; },
    getRate() { return kind === 'file' ? video.playbackRate : (yt?.getPlaybackRate?.() ?? 1); },
    getRates() {
      return kind === 'file' ? [0.25, 0.5, 0.75, 1, 1.25, 1.5] : (yt?.getAvailablePlaybackRates?.() ?? [1]);
    },
    play() { return kind === 'file' ? video.play() : yt?.playVideo(); },
    pause() { kind === 'file' ? video.pause() : yt?.pauseVideo(); },
    seek(sec) { kind === 'file' ? (video.currentTime = sec) : yt?.seekTo(sec, true); },
    getTime() { return kind === 'file' ? video.currentTime : (yt?.getCurrentTime?.() ?? 0); },
    getDuration() { return kind === 'file' ? video.duration : (yt?.getDuration?.() ?? 0); },
    setRate(r) {
      if (kind === 'file') { video.preservesPitch = true; video.playbackRate = r; }
      else yt?.setPlaybackRate(r);
    },
    isPlaying() { return kind === 'file' ? !video.paused : yt?.getPlayerState?.() === 1; },
    on(ev, fn) { (listeners[ev] ||= []).push(fn); },
    element: () => (kind === 'file' ? video : ytHolder),
  };

  function reset() {
    emit('reset');
    video.pause();
    video.removeAttribute('src');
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
  }

  // ---- 上傳檔案（保持原畫質，不轉檔）----
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    reset();
    objectUrl = URL.createObjectURL(file);
    video.src = objectUrl;
    video.hidden = false;
    placeholder.hidden = true;
    kind = 'file';
    fileInput.value = '';
  });
  video.addEventListener('ended', () => emit('ended'));
  video.addEventListener('ratechange', () => emit('ratechange'));
  video.addEventListener('loadedmetadata', () => emit('loaded'));
  video.addEventListener('timeupdate', () => emit('timeupdate', video.currentTime));
  video.addEventListener('play', () => emit('play'));
  video.addEventListener('pause', () => emit('pause'));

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
    await loadYouTubeApi();
    ytHolder.hidden = false;
    placeholder.hidden = true;
    kind = 'youtube';
    yt = new window.YT.Player('youtube-player', {
      videoId: id,
      playerVars: { playsinline: 1, controls: video.controls ? 1 : 0, rel: 0, modestbranding: 1 },
      events: {
        onReady: () => {
          // 要求最高畫質（YouTube 不一定照做）
          yt.setPlaybackQuality?.('highres');
          emit('loaded');
        },
        onPlaybackRateChange: () => emit('ratechange'),
        onStateChange: (e) => {
          if (e.data === 0) emit('ended');
          if (e.data === 1) emit('play');
          if (e.data === 2) emit('pause');
        },
      },
    });
    // YouTube 沒有 timeupdate 事件，用輪詢模擬
    ytTimer = setInterval(() => yt?.getCurrentTime && emit('timeupdate', yt.getCurrentTime()), 100);
  }

  urlLoad.addEventListener('click', () => {
    const url = urlInput.value.trim();
    const id = parseYouTubeId(url);
    if (id) return loadYouTube(id);
    // TODO(TASK-03)：抖音 / TikTok 連結
    alert('目前只支援 YouTube 網址，或用「上傳影片」');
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
