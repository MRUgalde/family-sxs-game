// The Aurrera! look in one place (Dec 25): the hex mark, the picture on every trail banner, the six Loose Hex pictures and the
// game's own yes-or-no card. Before this the logo and every banner used a blank orange hexagon, a Loose Hex was a letter,
// and four questions popped up as gray browser boxes.
let n = 0;
// the A! hex he picked as the second app icon, redrawn as shapes so it stays sharp at any size
export function mark(cls = '') { const id = 'bm' + (n++);
  return `<svg class="bmark ${cls}" viewBox="0 0 700 760" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset=".5" stop-color="#ff8a2a"/><stop offset="1" stop-color="#d5450f"/></linearGradient></defs>
  <path d="M350 20 670 200V560L350 740 30 560V200Z" fill="#1a1613" stroke="url(#${id})" stroke-width="48" stroke-linejoin="round"/>
  <g transform="translate(192 556) scale(4.4)"><path d="M1 0 12.1-80H35.7L46.8 0H31.4L29.7-16.7H18.1L16.4 0ZM19.5-29.9H28.3L26.5-47.6 25.3-66.8H22.5L21.3-47.6Z" fill="#f6efe4"/><path transform="translate(47)" d="M7-22 5-61.4V-80H20V-61.4L18-22ZM4 0V-13.9H21V0Z" fill="#ff6a1a"/></g></svg>`; }

const S = d => `<g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g>`, F = d => `<path d="${d}" fill="#fff" fill-rule="evenodd"/>`;
const PIC = {
  can: F('M5 21V8l4-4h3v3h5l2 2v12Z M8.2 11.4l1.3-1.3 2.5 2.5 2.5-2.5 1.3 1.3-2.5 2.5 2.5 2.5-1.3 1.3-2.5-2.5-2.5 2.5-1.3-1.3 2.5-2.5Z'),
  drop: F('M12 2.5s6.5 7.4 6.5 12a6.5 6.5 0 0 1-13 0C5.5 9.9 12 2.5 12 2.5Z M8.4 14.6a3.8 3.8 0 0 0 3.8 3.9v-1.6a2.2 2.2 0 0 1-2.2-2.3Z'),
  bone: `<g fill="#fff" transform="rotate(-35 12 12)"><rect x="5.5" y="10.2" width="13" height="3.6" rx="1"/><circle cx="5.6" cy="9.6" r="2.7"/><circle cx="5.6" cy="14.4" r="2.7"/><circle cx="18.4" cy="9.6" r="2.7"/><circle cx="18.4" cy="14.4" r="2.7"/></g>`,
  ball: `<circle cx="12" cy="12" r="8.5" fill="#fff"/><path d="M5.6 6.4c3.6 2.6 3.6 8.6 0 11.2M18.4 6.4c-3.6 2.6-3.6 8.6 0 11.2" fill="none" stroke="#1a1613" stroke-width="1.6"/>`,
  flag: `<path d="M5 22V3" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>` + F('M7 4h13l-3 4.2 3 4.3H7Z'),
  heart: F('M12 20.5C5 15.4 3 12 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8c0 3.2-2 6.6-9 11.7Z'),
  clover: `<g fill="#fff"><circle cx="12" cy="7" r="4"/><circle cx="7.4" cy="13" r="4"/><circle cx="16.6" cy="13" r="4"/><path d="M11 12h2l1.6 9h-2.4Z"/></g>`,
  egg: F('M12 2.5c4 0 6.8 6 6.8 11a6.8 6.8 0 0 1-13.6 0c0-5 2.8-11 6.8-11Z M6.4 12.4l2.8-1.8 2.8 1.8 2.8-1.8 2.8 1.8v2.2l-2.8-1.8-2.8 1.8-2.8-1.8-2.8 1.8Z'),
  star: F('M12 2.6l2.8 6.1 6.6.7-4.9 4.5 1.4 6.6L12 17.2l-5.9 3.3 1.4-6.6L2.6 9.4l6.6-.7Z'),
  wrench: F('M20.6 7.4a5.4 5.4 0 0 1-7.2 6.2l-6.6 6.6a2.2 2.2 0 0 1-3-3l6.6-6.6A5.4 5.4 0 0 1 16.6 3.4L13.4 6.6l.6 3.4 3.4.6Z'),
  paint: F('M4 4h13v5H4Z M18 5.5h3V12h-8v2.2h1.2V21H9.8v-6.8H11V10h8V7.5h-1Z'),
  camera: F('M3 7.5h4.2L8.8 5h6.4l1.6 2.5H21V20H3Z M12 9.6a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M12 11.4a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4Z'),
  paw: F('M12 12c-3 0-5.6 3.4-5.6 5.8 0 1.7 1.3 2.6 3 2.6 1.2 0 1.6-.6 2.6-.6s1.4.6 2.6.6c1.7 0 3-.9 3-2.6 0-2.4-2.6-5.8-5.6-5.8Z M4 10.8a1.9 2.4 0 1 0 3.8 0a1.9 2.4 0 1 0-3.8 0Z M7.5 6.4a1.9 2.4 0 1 0 3.8 0a1.9 2.4 0 1 0-3.8 0Z M12.7 6.4a1.9 2.4 0 1 0 3.8 0a1.9 2.4 0 1 0-3.8 0Z M16.2 10.8a1.9 2.4 0 1 0 3.8 0a1.9 2.4 0 1 0-3.8 0Z'),
  claw: F('M6 21c-1-5 1-8 4-10-3-1-5-4-3.6-8 1 2 2.4 3 4 3.2C10.6 4.6 11.4 3 13 2c2.6 3 2.4 6.6 0.4 9 4 1.4 5.6 5 4.2 10-1.6-1.6-3.4-2.4-5.6-2.4S7.6 19.4 6 21Z'),
  rabbit: F('M8.5 11C6.5 7 6.6 3.4 8 2.6c1.6 0 2.8 3.4 3 7h2c.2-3.6 1.4-7 3-7 1.4.8 1.5 4.4-.5 8.4a6 6 0 1 1-7 0Z'),
  cup: F('M7 3h10v2h4v3a5 5 0 0 1-4.6 5A5 5 0 0 1 13.2 15.5V18H16v3H8v-3h2.8v-2.5A5 5 0 0 1 7.6 13 5 5 0 0 1 3 8V5h4Z M5 7v1a3 3 0 0 0 2 2.8V7Z M17 7v3.8A3 3 0 0 0 19 8V7Z'),
  spark: F('M10.5 1.5h3V5h1.5v2H9V5h1.5Z M8 8h8v2.2H8Z M9 11.2h6v5H9Z M10 17.2h4v1.6h-1.2v1.6H15V22h-3.8v-3.2H10Z'),
  horseshoe: F('M12 2.5c-5 0-8 3.8-8 8.5 0 3.4 1 6 2 8.5H4.6V22h5.2c-1.6-3.6-2.6-7-2.6-10.6 0-3.2 1.8-5.5 4.8-5.5s4.8 2.3 4.8 5.5c0 3.6-1 7-2.6 10.6h5.2v-2.5H18c1-2.5 2-5.1 2-8.5 0-4.7-3-8.5-8-8.5Z M5.3 9.5h1.4V11H5.3Z M17.3 9.5h1.4V11h-1.4Z M11.3 3.6h1.4V5h-1.4Z'),
  stone: F('M7 4.5h9.5L21 10l-3.5 8.5-7 1.5L3.5 15 4 8.5Z M7.8 6.5 6 9.3l5 .9 2.8-3.7Z M6 11.3l-.3 2.9 4 2.9 1-4.9Z M12.7 12l-1 5.8 4.6-1Z M15.7 7.2l-2.5 3.2 4.9 5.4L19 11Z'),
  feather: F('M20.5 3C13 3.5 7 8 6.3 15.3L3.5 20.5l1.7 1L8 17c7.5 0 12-5.5 12.5-14Z M9 15.2 16.5 7l.7.6-6.4 7.6Z'),
  coin: F('M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Z M12 4.6a7.4 7.4 0 1 1 0 14.8 7.4 7.4 0 0 1 0-14.8Z M11.1 6.6h1.8v1.3c1.5.2 2.5 1.1 2.7 2.5h-1.9c-.2-.6-.8-1-1.7-1-1 0-1.6.4-1.6 1 0 .7.7.9 1.9 1.1 1.9.4 3.5.9 3.5 2.8 0 1.5-1.1 2.5-2.9 2.7v1.2h-1.8V17c-1.7-.2-2.8-1.2-2.9-2.8h2c.1.8.8 1.2 1.9 1.2s1.7-.4 1.7-1.1-.7-.9-2-1.2c-1.8-.4-3.3-.9-3.3-2.7 0-1.3 1-2.3 2.6-2.5Z'),
  lantern: `<path d="M8 7a4 4 0 0 1 8 0" fill="none" stroke="#fff" stroke-width="1.8"/>` + F('M7.5 7h9l1 3h-11Z M8 11h8l.8 7H7.2Z M12 12.2c1.2 1.5 1.6 2.3 1.6 3.2a1.6 1.6 0 0 1-3.2 0c0-.9.4-1.7 1.6-3.2Z M6.5 19h11v2.5h-11Z') };
const HEX = { spark: 'spark', horseshoe: 'horseshoe', turquoise: 'stone', feather: 'feather', dollar: 'coin', lantern: 'lantern' };
export const pic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${PIC[k] || ''}</svg>`;
export const hexPic = id => pic(HEX[id] || 'star');

// which picture goes with which banner, read from its own words, so every place that shows a banner gets one without being changed
const ON = [[/^Fuel/, 'can'], [/^Water/, 'drop'], [/^Treat/, 'bone'], [/^Fetch/, 'ball'], [/Nevada flag/i, 'flag'], [/ paint unlocked/i, 'paint'], [/^Shamrock/, 'clover'], [/^A heart|^M \+ I/, 'heart'], [/^Egg |^All the eggs/, 'egg'],
  [/^Tire plugged/, 'wrench'], [/^Postcard|^Press and hold/, 'camera'], [/^Good boy/, 'paw'], [/^Make a wish|^Happy birthday/, 'star'], [/jackalope|rabbit/i, 'rabbit'], [/^Crawdad/, 'claw'], [/mustang|horses\b/i, '+horse'], [/^Geocache/, '+box'], [/^Stone boy|stone boys/i, '+cairn'],
  [/^Aspen carving/, '+tree'], [/bread is/, '+bread'], [/campfire is/, '+fire'], [/closed$/, '+hearth'], [/Jalisco/, '+horn'], [/^Challenge/, 'cup'], [/^Spark Plug/, 'spark'], [/Horseshoe/, 'horseshoe'], [/Turquoise/, 'stone'], [/Feather/, 'feather'], [/Silver Dollar/, 'coin'], [/Mine Lantern/, 'lantern'], [/./, null]];
export function bannerPic(a, b, ICON = {}) { if (/shortcut/i.test(b || '')) return `<svg viewBox="0 0 24 24">${ICON.map}</svg>`;
  const k = ON.find(([re]) => re.test(a))?.[1]; if (!k) return ''; if (k[0] === '+') return ICON[k.slice(1)] ? `<svg viewBox="0 0 24 24">${ICON[k.slice(1)]}</svg>` : ''; return pic(k); }

// the words for every yes-or-no card, so they stay in one voice. A new one is one line here, then: if (await BR.ask(BR.ASK.name)) ...
export const ASK = {
  testOn: { kick: 'TEST DRIVE', title: 'Take a test drive?', text: 'Every trail opens. Your runs stay on this phone and never reach the family board.', yes: 'Start test driving' },
  testOff: { kick: 'TEST DRIVE', title: 'Turn off Test drive?', text: 'Your runs will count on the family board again.', yes: 'Turn it off', no: 'Keep test driving' },
  testReset: { kick: 'TEST DRIVE', title: 'Reset test data?', text: 'This erases the test runs, badges and unlocks on this phone. The family board is not touched.', yes: 'Reset it', no: 'Keep it' },
  wipe: { kick: 'FAMILY BOARD', title: 'Clear the whole board?', text: 'This erases ALL times, ghosts, badges and unlocks for all four of you. Family names stay. It cannot be undone.', yes: 'Clear everything', no: 'Keep it' },
  wipeSure: { kick: 'FAMILY BOARD', title: 'Are you sure?', text: "Everyone's times, ghosts and badges will be gone for good.", yes: 'Yes, clear it all', no: 'Keep it' },
  postcard: { kick: 'POSTCARD', title: 'Take it off the wall?', text: 'The whole family loses this postcard.', yes: 'Take it down', no: 'Keep it' } };
// the game's own yes-or-no card, in place of the browser's gray box. Answers true or false. One at a time: a new card answers no to the old one.
let closeAsk = null;
export function ask({ kick = '', title, text = '', yes = 'Yes', no = 'Not now' }) { closeAsk?.(false); return new Promise(done => {
  const el = document.createElement('div'); el.id = 'ask'; el.className = 'askwrap'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'askT');
  el.innerHTML = `<div class="card">${kick ? `<small class="kick"></small>` : ''}<h2 class="h2" id="askT"></h2><p class="muted"></p><button class="btn primary"></button><button class="btn ghost"></button></div>`;
  if (kick) el.querySelector('.kick').textContent = kick; el.querySelector('h2').textContent = title; el.querySelector('p').textContent = text; const [y, x] = el.querySelectorAll('button'); y.textContent = yes; x.textContent = no;
  const born = performance.now(), end = v => { closeAsk = null; removeEventListener('keydown', key, true); el.remove(); done(v); }, key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); } };
  closeAsk = end; y.onclick = () => { if (performance.now() - born > 350) end(true); };   // a double tap on the button that opened the card can't also say yes
  x.onclick = () => end(false); addEventListener('keydown', key, true); document.body.appendChild(el); x.focus({ preventScroll: true }); }); }

// the mark as a picture, for drawing on a postcard
export const markImg = () => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(mark().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="140" height="152" ')); });

// put the mark wherever the page left room for it
export function dress(root = document) { for (const e of root.querySelectorAll('[data-mark]')) if (!e.firstChild) e.innerHTML = mark(); }
