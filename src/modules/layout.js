// 版面：
// - 拖曳分隔線調整兩個視窗大小（滑鼠、觸控都可以），雙擊回到一半
// - 左右 / 上下切換、交換位置
// - 每個視窗右上角「放大」：只顯示這個視窗，再按一次回來
// - 整頁全螢幕（裝置不支援就隱藏按鈕，例如 iPhone）
// - 工具列可收起，收起後左上角留一個小按鈕
// - 沒有手動選過方向時：直拿（直式）自動上下排列，橫拿自動左右排列
import { setIcon, iconHTML } from './icons.js';

const MIN = 10; // 最小 10%
const MAX = 90;

export function initLayout() {
  const stage = document.getElementById('stage');
  const divider = document.getElementById('divider');
  const sourcePane = document.getElementById('source-pane');
  const cameraPane = document.getElementById('camera-pane');
  const toolbar = document.getElementById('toolbar');

  // ---------- 比例 ----------
  let ratio = Number(localStorage.getItem('layout.ratio')) || 50;
  const applyRatio = () => {
    sourcePane.style.flexBasis = ratio + '%';
    localStorage.setItem('layout.ratio', String(ratio));
  };
  applyRatio();

  // ---------- 方向 ----------
  const layoutBtn = document.getElementById('layout-toggle');
  const setDir = (dir) => {
    stage.classList.remove('horizontal', 'vertical');
    stage.classList.add(dir);
    setIcon(layoutBtn, dir === 'vertical' ? 'layoutV' : 'layoutH');
  };
  const autoDir = () => (window.innerHeight > window.innerWidth ? 'vertical' : 'horizontal');
  const applyDir = () => setDir(localStorage.getItem('layout.dir') || autoDir());
  applyDir();
  // 使用者沒手動選過時，轉手機就自動換方向
  window.addEventListener('resize', () => {
    if (!localStorage.getItem('layout.dir')) applyDir();
  });

  if (localStorage.getItem('layout.swapped') === '1') stage.classList.add('swapped');

  layoutBtn.addEventListener('click', () => {
    const next = stage.classList.contains('vertical') ? 'horizontal' : 'vertical';
    setDir(next);
    localStorage.setItem('layout.dir', next); // 手動選過就記住
  });
  document.getElementById('swap-panes').addEventListener('click', () => {
    stage.classList.toggle('swapped');
    localStorage.setItem('layout.swapped', stage.classList.contains('swapped') ? '1' : '0');
  });

  // ---------- 拖曳分隔線 ----------
  divider.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    divider.setPointerCapture(e.pointerId);
    divider.classList.add('dragging');
    stage.classList.add('resizing');
  });
  divider.addEventListener('pointermove', (e) => {
    if (!divider.hasPointerCapture(e.pointerId)) return;
    const rect = stage.getBoundingClientRect();
    const vertical = stage.classList.contains('vertical');
    let pct = vertical
      ? ((e.clientY - rect.top) / rect.height) * 100
      : ((e.clientX - rect.left) / rect.width) * 100;
    if (stage.classList.contains('swapped')) pct = 100 - pct;
    ratio = Math.min(MAX, Math.max(MIN, pct));
    applyRatio();
  });
  const stopDrag = (e) => {
    if (divider.hasPointerCapture?.(e.pointerId)) divider.releasePointerCapture(e.pointerId);
    divider.classList.remove('dragging');
    stage.classList.remove('resizing');
  };
  divider.addEventListener('pointerup', stopDrag);
  divider.addEventListener('pointercancel', stopDrag);
  divider.addEventListener('dblclick', () => { ratio = 50; applyRatio(); });

  // ---------- 單一視窗放大 ----------
  let maxed = null; // 'source' | 'camera' | null
  const maxButtons = {};
  const setMax = (which) => {
    maxed = maxed === which ? null : which;
    stage.classList.toggle('max-source', maxed === 'source');
    stage.classList.toggle('max-camera', maxed === 'camera');
    for (const [k, btn] of Object.entries(maxButtons)) {
      setIcon(btn, maxed === k ? 'shrink' : 'expand');
      btn.title = maxed === k ? '回到兩個視窗' : '只顯示這個視窗';
      btn.classList.toggle('active', maxed === k);
    }
  };
  for (const [which, pane] of [['source', sourcePane], ['camera', cameraPane]]) {
    const btn = document.createElement('button');
    btn.className = 'pane-btn pane-max';
    btn.innerHTML = iconHTML('expand');
    btn.title = '只顯示這個視窗';
    btn.addEventListener('click', () => setMax(which));
    pane.appendChild(btn);
    maxButtons[which] = btn;
  }

  // ---------- 整頁全螢幕 ----------
  const fsBtn = document.getElementById('fullscreen-btn');
  const root = document.documentElement;
  const canFs = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (canFs) {
    fsBtn.hidden = false;
    fsBtn.addEventListener('click', () => {
      if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    });
    const sync = () => {
      setIcon(fsBtn, isFs() ? 'exitFullscreen' : 'fullscreen');
      fsBtn.title = isFs() ? '離開全螢幕' : '全螢幕';
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
  }

  // ---------- 收起工具列 ----------
  const showBtn = document.createElement('button');
  showBtn.id = 'toolbar-show';
  showBtn.className = 'pane-btn';
  showBtn.innerHTML = iconHTML('menu') + '<span>工具列</span>';
  showBtn.title = '顯示工具列';
  showBtn.hidden = true;
  document.body.appendChild(showBtn);
  const setToolbar = (visible) => {
    toolbar.hidden = !visible;
    showBtn.hidden = visible;
    localStorage.setItem('layout.toolbar', visible ? '1' : '0');
  };
  document.getElementById('toolbar-hide').addEventListener('click', () => setToolbar(false));
  showBtn.addEventListener('click', () => setToolbar(true));
  setToolbar(localStorage.getItem('layout.toolbar') !== '0');
}
