// Trail License: the card each driver earns by finishing the first-launch drive.
// It borrows the feel of a driver's license (portrait, labeled fields, signature, a ghost portrait and a
// holographic sheen) but it is plainly the game's own card: no state seal, no barcode, no ID number.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Riders as they look in the General (dark gray cap, long dark hair, brown hair). Simple flat portraits, not photos.
const LOOK = {
  1: { hair: 'Under a cap', shirt: '#3d4a57', cap: true, hairC: '#2a2522' },
  2: { hair: 'Long and dark', shirt: '#2f7f86', long: true, hairC: '#1a1412' },
  3: { hair: 'Long and dark', shirt: '#8a2e3b', long: true, hairC: '#1a1412' },
  4: { hair: 'Brown', shirt: '#556070', hairC: '#6a4426' } };

// the family's own portraits in a comic look on a desert sunset (Michael's pick, Dec 25: "3 Comic + desert"); new file names so phones
// don't keep the old photo-like ones in their cache; the drawn ones stay as a fallback
const PHOTO = { 1: 'michael-comic', 2: 'irene-comic', 3: 'payton-comic', 4: 'landon-comic' };
export function portrait(slot, ghost = false) {
  if (PHOTO[slot]) return `<svg class="portrait${ghost ? ' ghost' : ''}" viewBox="0 0 100 120" aria-hidden="true"><rect width="100" height="120" fill="#c98a52"/><image href="models/licenses/${PHOTO[slot]}.jpg" width="100" height="120" preserveAspectRatio="xMidYMid slice"/></svg>`;
  const L = LOOK[slot] || LOOK[1]; const id = 'pt' + slot + (ghost ? 'g' : '');
  const longHair = L.long ? `<path d="M26 44c-2 18 0 34 4 46h40c4-12 6-28 4-46-4-16-44-16-48 0z" fill="${L.hairC}"/>` : '';
  const top = L.cap
    ? `<path d="M30 40c0-14 10-21 20-21s20 7 20 21z" fill="#3a3f45"/><path d="M28 40h46c4 0 6 2 6 4H28z" fill="#2b3035"/><path d="M46 22h8" stroke="#555c63" stroke-width="2"/>`
    : `<path d="M31 46c-2-17 8-27 19-27s21 10 19 27c-3-8-10-12-19-12s-16 4-19 12z" fill="${L.hairC}"/>`;
  return `<svg class="portrait${ghost ? ' ghost' : ''}" viewBox="0 0 100 120" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfdbe4"/><stop offset="1" stop-color="#9fb2c1"/></linearGradient></defs>
    <rect width="100" height="120" fill="url(#${id})"/>${longHair}
    <path d="M14 120c2-20 16-30 36-30s34 10 36 30z" fill="${L.shirt}"/><path d="M42 80h16v14c-4 4-12 4-16 0z" fill="#c99a7a"/>
    <ellipse cx="50" cy="56" rx="18" ry="22" fill="#d9a888"/>${top}
    <circle cx="43" cy="57" r="1.8" fill="#2b2420"/><circle cx="57" cy="57" r="1.8" fill="#2b2420"/><path d="M44 67c4 3 8 3 12 0" stroke="#8a5a48" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;
}

const fmtT = t => { if (t == null) return '–'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };
const fmtD = ms => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
const SHORT = { empire: 'Empire', granite: 'Granite Mtn', red: 'Red Mtn', squaw: 'Squaw Res.', highrock: 'High Rock', stockade: 'Stockade', fox: 'Fox Mtn', hole: 'Hole in Ground', boulder: 'Boulder Res.', vya: 'Vya', cedarville: 'Cedarville', alturas: 'Alturas' };

// Mountains and sage behind the fields, drawn once
const BG = `<svg class="licbg" viewBox="0 0 320 202" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 150 L40 118 L70 132 L112 96 L150 126 L190 104 L232 130 L270 100 L320 122 L320 202 L0 202Z" fill="#c9b48e" opacity=".28"/>
  <path d="M0 170 L55 150 L100 160 L160 140 L220 158 L280 144 L320 152 L320 202 L0 202Z" fill="#a8916f" opacity=".25"/>
  ${(() => { let r = 7, o = ''; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 18; i++) { const x = rnd() * 320, y = 150 + rnd() * 46, k = 2.4 + rnd() * 3.2;
    o += `<g fill="#7d8a5f" opacity="${(.16 + rnd() * .12).toFixed(2)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k.toFixed(1)}"/><circle cx="${(x + k * .9).toFixed(1)}" cy="${(y + k * .3).toFixed(1)}" r="${(k * .8).toFixed(1)}"/><circle cx="${(x - k * .8).toFixed(1)}" cy="${(y + k * .35).toFixed(1)}" r="${(k * .7).toFixed(1)}"/></g>`; } return o; })()}
  <g fill="none" stroke="#8a7656" stroke-opacity=".12">${Array.from({ length: 9 }, (_, i) => `<path d="M0 ${30 + i * 12} C80 ${20 + i * 12} 160 ${42 + i * 12} 320 ${28 + i * 12}"/>`).join('')}</g></svg>`;

export function licenseFront(slot, name, issued, nick = '') {
  const L = LOOK[slot] || LOOK[1];
  return `<div class="lic front${nick ? ' nick' : ''}">${BG}
    <header><b>AURRERA!</b><span>TRAIL LICENSE</span></header>
    <div class="licbody">
      <div class="pcol">${portrait(slot)}<small>DRIVER ${slot} OF 4</small></div>
      <div class="fcol"><dl>
        <div class="wide"><dt>NAME</dt><dd class="nm">${esc(name).toUpperCase()}</dd></div>${nick ? `<div class="wide"><dt>TRAIL NAME</dt><dd>${esc(nick).toUpperCase()}</dd></div>` : ''}
        <div><dt>CLASS</dt><dd>SxS</dd></div><div><dt>ISSUED</dt><dd>${issued ? fmtD(issued) : '–'}</dd></div>
        <div><dt>EYES</dt><dd>On the trail</dd></div><div><dt>HAIR</dt><dd>${L.hair}</dd></div>
        <div><dt>RIDES WITH</dt><dd>Barrett</dd></div><div><dt>EXPIRES</dt><dd>Never</dd></div>
        <div class="wide"><dt>RESTRICTIONS</dt><dd>Must bring Barrett</dd></div>
      </dl>
      <div class="sigrow"><span class="sig">${esc(name)}</span><small>SIGNATURE</small></div></div>
      <div class="gcol">${portrait(slot, true)}</div>
    </div>
    <i class="holo"></i></div>`;
}

export function licenseBack(slot, name, d) {
  const st = d.stats || {}; const runs = st.runs || 0, fin = st.fin || 0;
  const fav = Object.entries(st.tr || {}).sort((a, b) => b[1] - a[1])[0];
  const bests = d.trails.map(t => ({ t, v: d.bests[`${t.id}_s${slot}`]?.t })).filter(x => x.v);
  return `<div class="lic back${bests.length > 8 ? ' full' : ''}">${BG}
    <header><b>DRIVING RECORD</b><span>${esc(name).toUpperCase()}</span></header>
    <div class="recgrid">
      <div><small>RUNS</small><b>${runs}</b></div><div><small>MILES</small><b>${(st.miles || 0).toFixed(1)}</b></div><div><small>BADGES</small><b>${d.badges} <em>of ${d.badgeTotal}</em></b></div>
      <div class="w2"><small>BARRETT STAYED ABOARD</small><b>${fin} <em>of ${runs} runs</em></b></div><div><small>FAVORITE</small><b class="sm">${fav ? esc(SHORT[fav[0]] || fav[0]) : '–'}</b></div>
    </div>
    <div class="bests"><small>BEST TIMES</small>${bests.length ? `<ul>${bests.map(x => `<li><span>${esc(SHORT[x.t.id] || x.t.name)}</span><b>${fmtT(x.v)}</b></li>`).join('')}</ul>` : '<p>No finishes yet. Every finish shows up here.</p>'}</div>
    <i class="holo"></i></div>`;
}
