import { initPracticeControls } from './modules/practice-controls.js';
import { initIcons } from './modules/icons.js';
import { initTheme } from './modules/theme.js';
import { initSourcePlayer } from './modules/source-player.js';
import { initCamera } from './modules/camera.js';
import { initLayout } from './modules/layout.js';

initIcons();
const theme = initTheme();
const source = initSourcePlayer();
initPracticeControls(source);
const camera = initCamera();
initLayout();

// 方便在瀏覽器 console 除錯
window.app = { source, camera, theme };
