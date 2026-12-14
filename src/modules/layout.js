// 版面：可拖曳分隔線調整兩個視窗大小、左右/上下切換、交換位置
const MIN = 10;  // 最小 10%
const MAX = 90;

export function initLayout() {
  const stage = document.getElementById('stage');
  const divider = document.getElementById('divider');
  const sourcePane = document.getElementById('source-pane');

  let ratio = Number(localStorage.getItem('layout.ratio')) || 50;
  const apply = () => {
    sourcePane.style.flexBasis = ratio + '%';
    localStorage.setItem('layout.ratio', String(ratio));
  };
  apply();

  const saved = localStorage.getItem('layout.dir');
  if (saved === 'vertical') { stage.classList.replace('horizontal', 'vertical'); }
  if (localStorage.getItem('layout.swapped') === '1') stage.classList.add('swapped');

  divider.addEventListener('pointerdown', (e) => {
    divider.setPointerCapture(e.pointerId);
    divider.classList.add('dragging');
    stage.classList.add('resizing');
  });
  divider.addEventListener('pointermove', (e) => {
    if (!divider.hasPointerCapture(e.pointerId)) return;
    const rect = stage.getBoundingClientRect();
    const vertical = stage.classList.contains('vertical');
    const swapped = stage.classList.contains('swapped');
    let pct = vertical
      ? ((e.clientY - rect.top) / rect.height) * 100
      : ((e.clientX - rect.left) / rect.width) * 100;
    if (swapped) pct = 100 - pct;
    ratio = Math.min(MAX, Math.max(MIN, pct));
    apply();
  });
  const stop = (e) => {
    if (divider.hasPointerCapture?.(e.pointerId)) divider.releasePointerCapture(e.pointerId);
    divider.classList.remove('dragging');
    stage.classList.remove('resizing');
  };
  divider.addEventListener('pointerup', stop);
  divider.addEventListener('pointercancel', stop);
  divider.addEventListener('dblclick', () => { ratio = 50; apply(); });

  document.getElementById('layout-toggle').addEventListener('click', () => {
    const vertical = stage.classList.contains('vertical');
    stage.classList.replace(vertical ? 'vertical' : 'horizontal', vertical ? 'horizontal' : 'vertical');
    localStorage.setItem('layout.dir', vertical ? 'horizontal' : 'vertical');
  });
  document.getElementById('swap-panes').addEventListener('click', () => {
    stage.classList.toggle('swapped');
    localStorage.setItem('layout.swapped', stage.classList.contains('swapped') ? '1' : '0');
  });
}
