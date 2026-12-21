// The bridge to the iPhone app. In Safari these all do nothing; inside the Aurrera! app they reach native iOS:
// haptics, the alternate app icon, and the app's version.
const H = window.webkit?.messageHandlers?.aurrera;
export const inApp = !!H;
export const appInfo = window.AURRERA_APP || null;   // set by the app before the page loads: { version, build, icon }
const post = m => { try { H?.postMessage(m); } catch {} };
let lastBuzz = 0;
// kind: light | medium | heavy | success | warning | error | hit (power scales it)
export function haptic(kind, power = 1) { if (!H) return; const now = performance.now(); if (now - lastBuzz < 60) return; lastBuzz = now; post({ type: 'haptic', kind, power: Math.max(0, Math.min(1, power)) }); }
export function setAppIcon(name) { post({ type: 'icon', name }); if (window.AURRERA_APP) window.AURRERA_APP.icon = name; }
