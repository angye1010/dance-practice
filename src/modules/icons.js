// 線條圖示（SVG）。HTML 裡寫 <i data-icon="名稱"></i>，啟動時自動換成圖示。
// JS 裡要換圖示用 setIcon(元素, '名稱')。
const P = {
  pose: '<circle cx="12" cy="4" r="2"/><path d="m3 6 9 4 9-4M12 10v5l-6 6m6-6 6 6"/>',
  play: '<path d="M6 4v16l13-8z"/>',
  pause: '<path d="M7 4v16M17 4v16"/>',
  backTwo: '<path d="M8 3 4 7l4 4M4 7h9a7 7 0 1 1-7 10M11 13a2 2 0 1 1 3 2l-3 3h4"/>',
  forwardTwo: '<path d="m16 3 4 4-4 4M20 7h-9a7 7 0 1 0 7 10M9 13a2 2 0 1 1 3 2l-3 3h4"/>',
  timer: '<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v4m0 8 3-3m3-3 2-2"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>',
  camera: '<rect x="3" y="6" width="12.5" height="12" rx="2.5"/><path d="m15.5 10.5 5-3v9l-5-3"/>',
  cameraOff: '<rect x="3" y="6" width="12.5" height="12" rx="2.5"/><path d="m15.5 10.5 5-3v9l-5-3"/><path d="M3 3l18 18"/>',
  mirror: '<path d="M12 3v18" stroke-dasharray="2 2.6"/><path d="M8.5 7 3.5 12l5 5z"/><path d="m15.5 7 5 5-5 5z"/>',
  layoutH: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M12 4.5v15"/>',
  layoutV: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 12h18"/>',
  swap: '<path d="M7 3.5 3.5 7 7 10.5"/><path d="M3.5 7H20"/><path d="M17 13.5l3.5 3.5-3.5 3.5"/><path d="M20.5 17H4"/>',
  expand: '<path d="M14.5 3.5h6v6M9.5 20.5h-6v-6M20.5 3.5l-7 7M3.5 20.5l7-7"/>',
  shrink: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
  fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  exitFullscreen: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  chevronUp: '<path d="m6 15 6-6 6 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.8 17 3 12 3z"/><circle cx="7.5" cy="11.5" r="1.1"/><circle cx="10" cy="7.5" r="1.1"/><circle cx="14.5" cy="7.5" r="1.1"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  note: '<path d="M5 4h14a1 1 0 0 1 1 1v10l-5 5H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M14 20v-4a1 1 0 0 1 1-1h5M8 9h8M8 13h5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5" opacity=".55"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4h4"/><path d="M12 7.5V12l3 2"/>',
  metronome: '<path d="M9 3h6l4 18H5z"/><path d="M12 15 17 6"/><path d="M7.5 15h9"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4" height="6.5" rx="1.5"/><rect x="16.5" y="14" width="4" height="6.5" rx="1.5"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9v6l5-3z"/>',
};

const svg = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ` +
  `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

export function setIcon(el, name) {
  const target = el.matches?.('[data-icon]') ? el : el.querySelector('[data-icon]');
  if (!target) return;
  target.dataset.icon = name;
  target.innerHTML = svg(name);
}

export function initIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = svg(el.dataset.icon)));
}

export function iconHTML(name) {
  return `<i data-icon="${name}">${svg(name)}</i>`;
}
