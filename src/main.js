import { initSourcePlayer } from './modules/source-player.js';
import { initCamera } from './modules/camera.js';
import { initLayout } from './modules/layout.js';

const source = initSourcePlayer();
const camera = initCamera();
initLayout();

// 方便在瀏覽器 console 除錯
window.app = { source, camera };
