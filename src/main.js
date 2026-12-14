import { initRecorder } from './modules/recorder.js';
import { initPracticeControls } from './modules/practice-controls.js';
import { initNotes } from './modules/notes.js';
import { initIcons } from './modules/icons.js';
import { initTheme } from './modules/theme.js';
import { initSourcePlayer } from './modules/source-player.js';
import { initCamera } from './modules/camera.js';
import { initLayout } from './modules/layout.js';

initIcons();
const theme = initTheme();
const source = initSourcePlayer();
initPracticeControls(source);
initNotes(source);
const camera = initCamera();
initLayout();
initRecorder(source, camera);

// 方便在瀏覽器 console 除錯
window.app = { source, camera, theme };
