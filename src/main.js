import { initPose } from './modules/pose.js';
import { initBeats } from './modules/beats.js';
import { initRecorder } from './modules/recorder.js';
import { initPracticeControls } from './modules/practice-controls.js';
import { initNotes } from './modules/notes.js';
import { initIcons } from './modules/icons.js';
import { initTheme } from './modules/theme.js';
import { initSourcePlayer } from './modules/source-player.js';
import { initCamera } from './modules/camera.js';
import { initLayout } from './modules/layout.js';
import { initGhost } from './modules/ghost.js';
import { initDelayMirror } from './modules/delay-mirror.js';
import { initRemote } from './modules/remote.js';

initIcons();
const theme = initTheme();
const source = initSourcePlayer();
initPracticeControls(source, initBeats(source));
initNotes(source);
const camera = initCamera();
initLayout();
initRecorder(source, camera);
initGhost(source, camera);
initDelayMirror(camera);
initRemote(source);

// 方便在瀏覽器 console 除錯
window.app = { source, camera, theme, pose: initPose(source, camera) };
