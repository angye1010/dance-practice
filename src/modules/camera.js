// 鏡頭：選擇裝置（內建鏡頭、外接相機、擷取卡）、鏡像開關
import { setIcon } from './icons.js';

export function initCamera() {
  const video = document.getElementById('camera-video');
  const placeholder = document.getElementById('camera-placeholder');
  const select = document.getElementById('camera-select');
  const startBtn = document.getElementById('camera-start');
  const mirrorBtn = document.getElementById('camera-mirror');
  const selectWrap = document.getElementById('camera-select-wrap');
  const msg = document.getElementById('camera-msg');
  const cta = document.getElementById('camera-cta');
  const defaultMsg = msg.textContent;
  const startLabel = startBtn.querySelector('.lbl');
  const setRunning = (on) => {
    startLabel.textContent = on ? '關閉鏡頭' : '開啟鏡頭';
    setIcon(startBtn, on ? 'cameraOff' : 'camera');
    startBtn.classList.toggle('active', on);
  };

  let stream = null;
  let mirrored = localStorage.getItem('camera.mirror') !== '0';
  const applyMirror = () => {
    video.classList.toggle('mirrored', mirrored);
    mirrorBtn.classList.toggle('on', mirrored);
  };
  applyMirror();

  async function listDevices() {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cams = devices.filter((d) => d.kind === 'videoinput');
    const current = select.value;
    select.innerHTML = '';
    cams.forEach((d, i) => {
      const opt = document.createElement('option');
      opt.value = d.deviceId;
      opt.textContent = d.label || `鏡頭 ${i + 1}`;
      select.appendChild(opt);
    });
    if (current) select.value = current;
    // 只有一個鏡頭時不用顯示選單
    selectWrap.hidden = cams.length < 2;
  }

  async function start(deviceId) {
    stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          // 盡量要最高畫質，裝置不支援時瀏覽器會自動降
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 60 },
        },
      });
      video.srcObject = stream;
      video.hidden = false;
      placeholder.hidden = true;
      msg.textContent = defaultMsg;
      msg.classList.remove('error');
      setRunning(true);
      await listDevices(); // 取得權限後才看得到裝置名稱
      const track = stream.getVideoTracks()[0];
      if (track?.getSettings().deviceId) select.value = track.getSettings().deviceId;
    } catch (err) {
      msg.textContent = err.name === 'NotAllowedError'
        ? '沒有鏡頭權限。請在瀏覽器設定裡允許使用相機，再按一次。'
        : '無法開啟鏡頭：' + err.message;
      msg.classList.add('error');
      placeholder.hidden = false;
    }
  }

  function stop() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    video.hidden = true;
    placeholder.hidden = false;
    setRunning(false);
  }

  startBtn.addEventListener('click', () => (stream ? stop() : start(select.value)));
  cta.addEventListener('click', () => start(select.value));
  select.addEventListener('change', () => stream && start(select.value));
  mirrorBtn.addEventListener('click', () => {
    mirrored = !mirrored;
    localStorage.setItem('camera.mirror', mirrored ? '1' : '0');
    applyMirror();
  });
  navigator.mediaDevices?.addEventListener?.('devicechange', listDevices);
  listDevices().catch(() => {});

  return { start, stop, getStream: () => stream, isMirrored: () => mirrored, video };
}
