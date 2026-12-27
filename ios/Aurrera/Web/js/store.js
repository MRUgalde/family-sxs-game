// Family data: Firebase Realtime Database behind the family code, with a local
// fallback so the game still plays if the phone is offline.
import { firebaseConfig, LAYOUT_AT, TRAILS } from './config.js?v=20261227-0955';

const V = '10.12.2';
let fb = null, db = null, auth = null, uid = null;
export let mode = 'local';           // 'online' once signed in to Firebase

const LS = 'sxs-family-v1';
const local = (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } })();
const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify(local)); } catch {} };
const lget = p => p.split('/').reduce((o, k) => (o && k in o ? o[k] : undefined), local);
function lset(p, v, later) { const ks = p.split('/'); let o = local; for (const k of ks.slice(0, -1)) o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {}; o[ks.at(-1)] = v; if (!later) saveLocal(); else { clearTimeout(lset.t); lset.t = setTimeout(saveLocal, 800); } }

export function normCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24); }

export async function init() {
  if (navigator.onLine === false) { mode = 'local'; return mode; }   // no signal: play from this phone right away
  try {
    const [app, a, d] = await Promise.race([
      Promise.all([
        import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${V}/firebase-database.js`)
      ]),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 9000))
    ]);
    fb = { ...a, ...d };
    const appI = app.initializeApp(firebaseConfig);
    try { auth = a.initializeAuth(appI, { persistence: [a.indexedDBLocalPersistence, a.browserLocalPersistence] }); } catch { auth = a.getAuth(appI); }   // initializeAuth: the iPhone app's web view hangs on getAuth's popup helper
    db = d.getDatabase(appI);
    const cred = await a.signInAnonymously(auth); uid = cred.user.uid;
    mode = 'online';
  } catch (e) { console.warn('Playing offline:', e); mode = 'local'; }
  return mode;
}

// Test drive mode: runs, badges and unlocks stay in a separate box on this phone and never touch the family board.
// Family names still come from the real board so the drivers look right.
const SBK = 'sxs-sandbox-v1';
export let sandbox = localStorage.getItem('sxs-test') === '1';
let sb = (() => { try { return JSON.parse(localStorage.getItem(SBK)) || {}; } catch { return {}; } })();
const saveSb = () => { try { localStorage.setItem(SBK, JSON.stringify(sb)); } catch {} };
const sget = p => p.split('/').reduce((o, k) => (o && k in o ? o[k] : undefined), sb);
function sset(p, v) { const ks = p.split('/'); let o = sb; for (const k of ks.slice(0, -1)) o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {}; o[ks.at(-1)] = v; saveSb(); }
const boxed = p => sandbox && p.startsWith('family/') && !p.startsWith('family/players');
export function setSandbox(on) { sandbox = !!on; localStorage.setItem('sxs-test', on ? '1' : '0'); }
export function resetSandbox() { sb = {}; saveSb(); }
// Clears every run, time, ghost, badge and unlock from the family board (names stay). For wiping test runs before the family plays.
export async function clearFamilyRuns() {
  const secs = ['progress', 'best', 'record', 'ghost', 'badges', 'beaten', 'caches', 'hexes', 'hexlock', 'challenges', 'cup', 'license', 'stats', 'postcards', 'br', 'chicken'];
  let n = 0;
  for (const sec of secs) {
    if (local.family) delete local.family[sec];
    if (mode === 'online') { const s = await fb.get(ref(`family/${sec}`)); const v = s.exists() ? s.val() : {};
      for (const k of Object.keys(v)) { await fb.remove(ref(`family/${sec}/${k}`)); n++; } }
  }
  saveLocal(); outbox = outbox.filter(e => !secs.includes(e.p.split('/')[1])); saveOb(); return n;
}

const ref = p => fb.ref(db, p);
const late = ms => new Promise(r => setTimeout(() => r(LATE), ms)); const LATE = Symbol('late');
// Reads: the family board when there's signal (kept on the phone as the last copy), the phone's copy when there isn't.
async function rget(p, real) { if (!real && boxed(p)) return sget(p); if (mode !== 'online') return lget(p);
  if (stalled) return lget(p);   // the connection already timed out once: don't keep the player waiting
  const s = await Promise.race([fb.get(ref(p)), late(4000)]).catch(() => LATE); if (s === LATE) { stalled = true; return lget(p); }
  const v = s.exists() ? s.val() : undefined; if (p.startsWith('family/') && v !== undefined) lset(p, v, true); return v; }
// Writes: always to the phone first. Family-board writes also go in an outbox until the board confirms them,
// so a run finished with no signal still reaches the family later, and the game never waits on a dead connection.
const OB = 'sxs-outbox-v1';
let outbox = (() => { try { return JSON.parse(localStorage.getItem(OB)) || []; } catch { return []; } })();
const saveOb = () => { try { localStorage.setItem(OB, JSON.stringify(outbox.slice(-400))); } catch {} };
let obN = Date.now();
function queue(e) { if (!e.p.startsWith('family/')) return null; e.id = ++obN; outbox.push(e); saveOb(); return e.id; }
function unqueue(id) { const n = outbox.length; outbox = outbox.filter(e => e.id !== id); if (outbox.length !== n) saveOb(); }
let stalled = false;   // set when the board stops answering; cleared the moment any write is confirmed
async function send(p, v, id) { const w = fb.set(ref(p), v).then(() => { stalled = false; unqueue(id); }, e => { unqueue(id); throw e; });
  if (stalled) { w.catch(() => {}); return; } const r = await Promise.race([w, late(2500)]); if (r === LATE) { stalled = true; w.catch(() => {}); } }
async function rset(p, v) { if (boxed(p)) { sset(p, v); return; } lset(p, v); const id = queue({ p, v }); if (mode === 'online') await send(p, v, id); }
// One driver per phone (Batch 22). Each phone keeps who it belongs to; the family board lists which phone holds which driver,
// so a driver can only be on one phone, and only Michael or Irene can free a phone. Never boxed by Test drive, and never touches times or badges.
async function rsetReal(p, v) { lset(p, v); const id = queue({ p, v }); if (mode === 'online') await send(p, v, id); }
export function phoneId() { let id = localStorage.getItem('sxs-phone'); if (!id) { id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('sxs-phone', id); } return id; }
export async function getPhones() { return (await rget(fam('phones'), true)) || {}; }
export async function claimPhone(slot) { await rsetReal(fam(`phones/${phoneId()}`), { slot, at: Date.now() }); }
export async function freePhone(id) { await rsetReal(fam(`phones/${id}`), { reset: true, at: Date.now() }); }
export async function forgetPhone() { await rsetReal(fam(`phones/${phoneId()}`), null); }
export function pendingCount() { return outbox.length; }
// Send what was saved with no signal. Times only replace a slower time, unlocks and badges add up, run counts add up.
export async function flushOutbox() {
  if (mode !== 'online' || !outbox.length) return 0; let n = 0;
  for (const e of outbox.slice()) {
    try { const cur = await Promise.race([fb.get(ref(e.p)), late(4000)]); if (cur === LATE) break; const sv = cur.exists() ? cur.val() : undefined; let v = e.v;
      const sec = e.p.split('/')[1];
      if (e.delta) { const d = e.delta, st = sv || {}; v = { runs: (st.runs || 0) + d.runs, fin: (st.fin || 0) + d.fin, miles: Math.round(((st.miles || 0) + d.miles) * 10) / 10, tr: { ...(st.tr || {}) } }; for (const [k, c] of Object.entries(d.tr)) v.tr[k] = (v.tr[k] || 0) + c; }
      else if (['best', 'record', 'ghost', 'cup'].includes(sec)) { if (sv && sv.t != null && v && v.t != null && sv.t <= v.t) { unqueue(e.id); continue; } }
      else if (['progress', 'badges', 'caches'].includes(sec) && sv && typeof sv === 'object' && v && typeof v === 'object') v = { ...v, ...sv };   // keep everything already on the board, add what's new
      else if (sec === 'license' && sv) { unqueue(e.id); continue; }
      await fb.set(ref(e.p), v); lset(e.p, v); unqueue(e.id); n++; }
    catch (err) { console.warn('outbox', e.p, err); unqueue(e.id); } }
  return n; }

export async function isMember() {
  if (mode !== 'online') return !!local.joined;
  try { return (await rget(`members/${uid}`)) !== undefined; } catch { return false; }
}
// Join with the family code. Returns true when the code matches.
export async function join(code) {
  code = normCode(code); if (code.length < 4) return false;
  if (mode !== 'online') { local.joined = true; saveLocal(); return true; }
  try { await Promise.race([fb.set(ref(`members/${uid}`), code), late(8000).then(() => { throw new Error('slow'); })]); local.joined = true; saveLocal(); return true; } catch (e) { console.warn('join', e); return /permission/i.test(String(e?.code || e?.message)) ? false : 'error'; }
}
// First phone only: make the family code. Fails if a code already exists.
export async function createCode(code) {
  code = normCode(code); if (code.length < 4) return 'short';
  if (mode !== 'online') { local.joined = true; saveLocal(); return 'ok'; }
  try { await fb.set(ref(`joinCodes/${code}`), true); } catch { return 'taken'; }
  return (await join(code)) === true ? 'ok' : 'error';
}

const fam = p => `family/${p}`;
export async function getPlayers() { return (await rget(fam('players'))) || {}; }
export async function setPlayer(slot, name, nick = '') { const v = { name: String(name).slice(0, 20) }; if (nick) v.nick = String(nick).slice(0, 16); await rset(fam(`players/s${slot}`), v); }

export async function getProgress(slot) { return (await rget(fam(`progress/s${slot}`))) || {}; }
// the driver's real unlocks, read past Test drive's own storage (what decides whether the last run may be shown to them)
export async function getRealProgress(slot) { return (await rget(fam(`progress/s${slot}`), true)) || {}; }
export async function markDone(slot, trailId) { const p = await getProgress(slot); p[trailId] = true; await rset(fam(`progress/s${slot}`), p); }

// runs from before the Y went in were driven on other roads (Empire is unchanged)
// Batch 19 (Michael, Dec 24: "Yes, start them over"): ten runs changed length, so best times, records, ghosts and challenges saved on
// their old layout no longer count there. Nothing is deleted: entries saved from now on carry lay: 19, and older ones on those runs are skipped.
// Dec 27 (Michael: "optimize each run time for each run to maximize fun and playability for a phone game"): ten runs got shorter, so their
// times start over again the same way. New saves carry lay: 27; on those ten runs anything saved before is skipped, never deleted.
const LAY = 27, relaid = new Set(TRAILS.filter(t => t.relaid).map(t => t.id)), relaid27 = new Set(TRAILS.filter(t => t.relaid27).map(t => t.id));
const fresh = (trail, at, lay) => { const id = String(trail).split('_')[0]; if (relaid27.has(id)) return (lay || 0) >= 27; if (relaid.has(id)) return (lay || 0) >= 19; return id === 'empire' || (at || 0) >= LAYOUT_AT; };
export async function getBests() { const b = (await rget(fam('best'))) || {}; for (const k of Object.keys(b)) if (!fresh(k, b[k]?.at, b[k]?.lay)) delete b[k]; return b; }
export async function setBest(trailId, slot, t, hex = []) { await rset(fam(`best/${trailId}_s${slot}`), { t, at: Date.now(), trail: trailId, slot, hex, lay: LAY }); }
export async function getRecord(trailId) { const r = await rget(fam(`record/${trailId}`)); return r && fresh(trailId, r.at, r.lay) ? r : undefined; }
export async function setRecord(trailId, slot, t) { await rset(fam(`record/${trailId}`), { t, slot, at: Date.now(), lay: LAY }); }
export async function getGhost(trailId) { const g = await rget(fam(`ghost/${trailId}`)); return g && fresh(trailId, g.at, g.lay) ? g : undefined; }
export async function setGhost(trailId, slot, t, data, wx = '') { await rset(fam(`ghost/${trailId}`), { t, slot, d: data, wx, at: Date.now(), lay: LAY }); }

// Ghost runs: x, z, heading every 0.1 s, packed as 16-bit numbers.
export function packGhost(samples) {
  const a = new Int16Array(samples.length * 3);
  samples.forEach((s, i) => { a[i * 3] = Math.round(s[0] * 4); a[i * 3 + 1] = Math.round(s[1] * 4); a[i * 3 + 2] = Math.round(s[2] * 5000); });
  let bin = ''; const u = new Uint8Array(a.buffer); for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]); return btoa(bin);
}
export function unpackGhost(str) {
  const bin = atob(str); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const a = new Int16Array(u.buffer); const out = []; for (let i = 0; i < a.length; i += 3) out.push([a[i] / 4, a[i + 1] / 4, a[i + 2] / 5000]); return out;
}

// Trail Badges, per family member: family/badges/s<slot> = { badgeId: time, sc_<trail>: time }
export async function getBadges(slot) { return (await rget(fam(`badges/s${slot}`))) || {}; }
export async function getAllBadges() { return (await rget(fam('badges'))) || {}; }
// the real badges, read past Test drive's own storage: rewards on the General come only from badges earned in real runs (Dec 27)
export async function getRealAllBadges() { return (await rget(fam('badges'), true)) || {}; }
// Batch 23: a badge's level (lv_<id>), a count (n_<id>) or another number kept beside the badges
export async function setBadgeVal(slot, key, val) { const b = await getBadges(slot); if (b[key] === val) return; b[key] = val; await rset(fam(`badges/s${slot}`), b); }
export async function putBadges(slot, obj) { await rset(fam(`badges/s${slot}`), obj); }
export async function getRecords() { const r = (await rget(fam('record'))) || {}; const o = {}; for (const k of Object.keys(r)) if (r[k] && fresh(k, r[k].at, r[k].lay)) o[k] = r[k]; return o; }
export async function addBadge(slot, id) { const b = await getBadges(slot); if (b[id]) return false; b[id] = Date.now(); await rset(fam(`badges/s${slot}`), b); return true; }

// "Beaten" notices: when someone beats your best time, you see it on your home screen.
export async function getBeaten(slot) { return (await rget(fam(`beaten/s${slot}`))) || []; }
export async function pushBeaten(slot, entry) { const a = (await getBeaten(slot)).slice(-5); a.push(entry); await rset(fam(`beaten/s${slot}`), a); }

// Geocache logbooks: family/caches/<trail> = { s1: time, ... }
export async function getCaches() { return (await rget(fam('caches'))) || {}; }
export async function signCache(trailId, slot) { const c = (await rget(fam(`caches/${trailId}`))) || {}; if (c['s' + slot]) return c; c['s' + slot] = Date.now(); await rset(fam(`caches/${trailId}`), c); return c; }
// Loose Hexes: family/hexes/<id> = { holder: slot|0, trail, x, z, lostBy, at }; family/hexlock/<id>_s<slot> = runs left
export async function getHexes() { return (await rget(fam('hexes'))) || {}; }
export async function setHex(id, v) { await rset(fam(`hexes/${id}`), v); }
export async function getHexLocks() { return (await rget(fam('hexlock'))) || {}; }
export async function setHexLock(key, n) { await rset(fam(`hexlock/${key}`), n); }

// Challenges: family/challenges/s<slot> = [{ from, trail, t, at }]
export async function getChallenges(slot) { return ((await rget(fam(`challenges/s${slot}`))) || []).filter(c => fresh(c.trail, c.at, c.lay)); }
export async function setChallenges(slot, list) { await rset(fam(`challenges/s${slot}`), list.slice(-8).map(c => ({ ...c, lay: c.lay || LAY }))); }
// Weekly Family Cup: family/cup/<weekKey>_s<slot> = { t, at }
// ---------- sunset postcards ----------
export async function addPostcard(slot, trail, img) { const at = Date.now(); await rset(fam(`postcards/${at}_s${slot}`), { slot, trail, at, img }); return at; }
export async function getPostcards() { return (await rget(fam('postcards'))) || {}; }
export async function removePostcard(id) { const p = fam(`postcards/${id}`); outbox = outbox.filter(e => e.p !== p); saveOb(); if (boxed(p)) { const o = sget(fam('postcards')); if (o) { delete o[id]; saveSb(); } return; } const o = lget(fam('postcards')); if (o) { delete o[id]; saveLocal(); } if (mode === 'online') await Promise.race([fb.remove(ref(p)), late(2500)]).catch(() => {}); }

// ---------- Trail Licenses and driving records ----------
export async function getLicenses() { return (await rget(fam('license'))) || {}; }
export async function setLicense(slot, issued) { await rset(fam(`license/s${slot}`), { issued }); }
export async function getStats() { return (await rget(fam('stats'))) || {}; }
export async function addRun(slot, trailId, finished, miles) { const p = fam(`stats/s${slot}`); const st = (await rget(p)) || {}; st.runs = (st.runs || 0) + 1; if (finished) st.fin = (st.fin || 0) + 1;
  st.miles = Math.round(((st.miles || 0) + miles) * 10) / 10; st.tr = st.tr || {}; st.tr[trailId] = (st.tr[trailId] || 0) + 1;
  if (boxed(p)) { sset(p, st); return st; } lset(p, st);
  const id = queue({ p, delta: { runs: 1, fin: finished ? 1 : 0, miles, tr: { [trailId]: 1 } } }); if (mode === 'online') await send(p, st, id); return st; }

// Bragging Rights (Batch 21): the holder, every past holder, the challenge in play and the last result
export async function getBR() { return (await rget(fam('br'))) || {}; }
export async function setBR(v) { await rset(fam('br'), v); }
export async function getCup() { return (await rget(fam('cup'))) || {}; }
// Batch 25: who wears the rubber chicken after losing a call-out: family/chicken/s<slot> = { since, by }
export async function getChicken() { return (await rget(fam('chicken'))) || {}; }
export async function setChicken(slot, v) { await rset(fam(`chicken/s${slot}`), v); }
export async function setCup(key, slot, t) { await rset(fam(`cup/${key}_s${slot}`), { t, at: Date.now(), lay: LAY }); }
