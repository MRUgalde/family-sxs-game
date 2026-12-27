// Game settings. Title: Aurrera! (Basque for "Forward!"), picked by the family on 20 December 2026.
export const VERSION = '20261227-0955';
// Runs saved before the Y north of Gerlach went in were driven on different roads; their times and ghosts are set aside.
export const LAYOUT_AT = Date.UTC(2026, 11, 20, 20, 30);
export const TITLE = 'Aurrera!';
export const SUBTITLE = 'High desert runs out of Gerlach';

// Public Firebase web config. Firebase says these keys are meant to be in app code;
// the database rules and the family code are what keep the data private.
export const firebaseConfig = {
  apiKey: 'AIzaSyBdrLUKkZLZKpaDbzBM4K3-RwHHIyGlbrM',
  authDomain: 'sxs-game.firebaseapp.com',
  databaseURL: 'https://sxs-game-default-rtdb.firebaseio.com',
  projectId: 'sxs-game',
  storageBucket: 'sxs-game.firebasestorage.app',
  messagingSenderId: '654515864951',
  appId: '1:654515864951:web:fc10b7085cb2aa5e7b0d72'
};

// Finish lines, nearest to farthest from Gerlach. Each one opens the next.
// len is the trail length in meters; it scales with the real distance and keeps
// every run under about 3.5 minutes. creeks = where creeks cross (share of the trail),
// shortcut = a hidden shortcut on this trail (only some trails have one), secrets = hidden badges.
export const TRAILS = [
  // Michael's order, easiest to hardest (Dec 20). Lengths set Dec 22 (Batch 5) so run times step up evenly in this order:
  // Empire about 1:00, each run about 14 s longer, Alturas the longest at about 3:30 in a clean test drive, so a real drive stays under 4:00.
  { id: 'empire',    name: 'Empire',            len: 1500, seed: 37, side: -1, hills: .5, shortcut: true },
  { id: 'granite',   name: 'Granite Mountain',  len: 1715, relaid: true, seed: 11, side: -1, hills: .6, climb: .07, creeks: [.32, .68], shortcut: 'Doobie Lane', secrets: ['fishin', 'campfire'], fork: 'R' },
  { id: 'red',       name: 'Red Mountain',      len: 1879, relaid27: true, oldLen: 2285, relaid: true, seed: 23, side: 1,  hills: .8, creeks: [.5], secrets: ['mustang'], fork: 'R' },
  { id: 'squaw',     name: 'Squaw Reservoir',   len: 2109, relaid27: true, oldLen: 2635, relaid: true, seed: 53, side: -1, hills: .7, creeks: [.45], shortcut: true, lake: 'lava', fork: 'L', overcast: .35 },
  { id: 'stockade',  name: 'Stockade',          len: 2262, relaid27: true, oldLen: 2565, relaid: true, seed: 83, side: 1,  hills: .8, fork: 'L' },
  { id: 'fox',       name: 'Fox Mountain',      len: 2692, relaid27: true, oldLen: 3315, relaid: true, seed: 41, side: 1,  hills: .9, fork: 'L' },
  { id: 'hole',      name: 'Hole in the Ground',len: 2868, relaid27: true, oldLen: 3580, relaid: true, seed: 71, side: -1, hills: 1, shortcut: true, creeks: [.975], fork: 'L' },
  { id: 'boulder',   name: 'Boulder Reservoir', len: 3012, relaid27: true, oldLen: 3745, relaid: true, seed: 67, side: 1,  hills: .7, lake: 'pond', golden: .5, fork: 'R' },
  // High Rock Canyon (Michael, Dec 21, Batch 3): the canyon that used to sit near the end of the Squaw run, as its own run, ending just past the
  // canyon at the Little High Rock Hilton. Michael, Dec 22 (Batch 5): it unlocks after Boulder Reservoir and before Vya, and finishing it opens Vya.
  { id: 'highrock',  name: 'High Rock Canyon',  len: 3333, relaid27: true, oldLen: 3965, relaid: true, seed: 53, side: -1, hills: .7, creeks: [.569], secrets: ['jaquith'], fork: 'L', overcast: .35, added: true, after: 'boulder', gate: true },
  { id: 'vya',       name: 'Vya',               len: 3511, relaid27: true, oldLen: 4425, relaid: true, seed: 97, side: -1, hills: .9, creeks: [.6], shortcut: true, secrets: ['geyser'], fork: 'R' },
  { id: 'cedarville',name: 'Cedarville',        len: 3771, relaid27: true, oldLen: 4990, relaid: true, seed: 101,side: 1,  hills: 1, fork: 'L' },
  { id: 'alturas',   name: 'Alturas',           len: 3814, relaid27: true, oldLen: 4760, seed: 113,side: -1, hills: .8, creeks: [.3], shortcut: true, fork: 'L' }
];

// Family slots. Real names are typed in once and saved in the family database.
{ const base = TRAILS.filter(t => !t.added); base.forEach((t, i) => { t.diff = i / (base.length - 1); }); }   // added runs don't shift the others
for (const t of TRAILS) if (t.added) t.diff = TRAILS.find(x => x.id === t.after).diff + .03;
export const BASE_TRAILS = TRAILS.filter(t => !t.added);

export const SLOTS = [
  { slot: 1, hint: 'Dad',      look: 'Dark gray cap' },
  { slot: 2, hint: 'Mom',      look: 'Long dark hair' },
  { slot: 3, hint: 'Daughter', look: 'Long dark hair' },
  { slot: 4, hint: 'Son',      look: 'Brown hair' }
];

export const WEATHER = {
  morning: { label: 'Morning',     zen: '#3f7fcf', hor: '#d9dfe2', gnd: '#8a7a62', sun: [ .6, .35, -.5], sunCol: '#ffe2b8', sunI: 2.6, hemi: .95, fog: '#cdd3d3', fogN: 400, fogF: 2600, glow: 1, night: 0, dust: 0, wind: .2, heat: .8 },
  overcast: { label: 'Overcast',   zen: '#6c7482', hor: '#c2c5c6', gnd: '#6e6456', sun: [ .3, .62, -.4], sunCol: '#e4e4e2', sunI: 1.15, hemi: 1.45, fog: '#b3b6b8', fogN: 380, fogF: 2400, glow: .15, night: 0, dust: 0, wind: .05, heat: .6, cloud: 1, cover: .3, cloudCol: '#767a82', cloudLit: '#d2d3d3', calm: 1 },
  midday:  { label: 'Midday heat', zen: '#2f6fc0', hor: '#c3d4df', gnd: '#8a7a62', sun: [ .2, .9, -.3],  sunCol: '#fff3d6', sunI: 3.1, hemi: 1.0, fog: '#c9d4da', fogN: 450, fogF: 3000, glow: 1, night: 0, dust: 0, wind: .3, heat: 1.4 },
  sunset:  { label: 'Sunset',      zen: '#26346e', hor: '#ffb058', gnd: '#5a4232', mid: '#e0708a', midAmt: .55, cloud: .6, cloudCol: '#4c3058', cloudLit: '#ffbf78', sun: [-.55, .055, -.83], sunCol: '#ff9346', sunI: 3.0, hemi: 1.3, hemiSky: '#ffc2a0', hemiGnd: '#77593f', lamps: .3, fog: '#e7956a', fogN: 140, fogF: 1500, glow: 1.7, night: 0, dust: 0, wind: .35, heat: .9, golden: 1 },
  dusk:    { label: 'Dusk',        zen: '#18204c', hor: '#f2866a', gnd: '#2c2430', mid: '#8a4c8c', midAmt: .7, cloud: .5, cloudCol: '#33264a', cloudLit: '#ff8a6c', sun: [-.6, -.035, -.8], sunCol: '#ff7c5c', sunI: 1.6, hemi: 1.25, hemiSky: '#d0a6bc', hemiGnd: '#5e4c4a', fog: '#8c5f70', fogN: 100, fogF: 1150, glow: 1.3, night: 0, lamps: 1, stars: .35, dust: 0, wind: .25, heat: .75, golden: 1 },
  night:   { label: 'Night',       zen: '#050913', hor: '#12192a', gnd: '#0a0a0c', sun: [ .3, .6, -.6],  sunCol: '#8fa6d6', sunI: .35, hemi: .18, fog: '#0b1018', fogN: 80,  fogF: 700,  glow: 0, night: 1, dust: 0, wind: .2, heat: .6 },
  dust:    { label: 'Dust storm',  zen: '#9c8a6e', hor: '#c9a679', gnd: '#8a7458', sun: [ .3, .5, -.4],  sunCol: '#ffd9a8', sunI: 1.4, hemi: .9,  fog: '#bf9e74', fogN: 20,  fogF: 240,  glow: .3, night: 0, dust: 1, wind: 1, heat: 1.1 },
  snow:    { label: 'Snow',        zen: '#7c8694', hor: '#d6dade', gnd: '#c8ccd0', sun: [ .3, .55, -.4], sunCol: '#e8eef4', sunI: 1.3, hemi: 1.5, hemiSky: '#e4ecf4', hemiGnd: '#b8bcc0', fog: '#c8ced4', fogN: 60, fogF: 650, glow: .1, night: 0, dust: 0, wind: .25, heat: .4, cloud: 1, cover: .35, cloudCol: '#9aa0a8', cloudLit: '#e6e8ea', precip: 'snow', grip: .72, slow: .9 },
  rain:    { label: 'Rain',        zen: '#4e5664', hor: '#9aa2aa', gnd: '#5a5248', sun: [ .3, .6, -.4],  sunCol: '#c8ced4', sunI: .9, hemi: 1.2, hemiSky: '#a8b2bc', hemiGnd: '#4a4238', fog: '#8a929a', fogN: 70, fogF: 800, glow: .05, night: 0, dust: 0, wind: .35, heat: .5, cloud: 1, cover: .38, cloudCol: '#4e545c', cloudLit: '#8a9098', precip: 'rain', grip: .82, slow: .94, wet: 1 },
  wind:    { label: 'High wind',   zen: '#4a7fbf', hor: '#d2d6d2', gnd: '#8a7a62', sun: [ .5, .55, -.3], sunCol: '#fff0d0', sunI: 2.7, hemi: .95, fog: '#ccd0cc', fogN: 300, fogF: 2000, glow: 1, night: 0, dust: .25, wind: .85, heat: 1 }
};

// Trail Badges earned in the game. Hidden ones show as "?" until someone finds them.
export const BADGES = [
  { id: 'fishin',   name: "Gone Fishin'",      field: '#24476e', icon: 'fish',  hint: 'Where the creek bends near Granite Mountain, somebody left a pole. Sit a spell.' },
  { id: 'mustang',  name: 'Mustang Run',       field: '#7a2e1a', icon: 'horse', hint: "Red Mountain's wild ones don't trust a hurry. Roll up easy." },
  { id: 'campfire', name: 'Campfire Stories',  field: '#7a2e1a', icon: 'fire',  hint: 'Near the end of the Granite Mountain trail, the coals wake up when the sun goes down.' },
  { id: 'dooby',    name: 'Doobie Lane',       field: '#2f5a33', icon: 'road',  hint: 'Granite Mountain has a back way, if you know where the sage hides it.', secret: true },
  { id: 'scout',    name: 'Shortcut Hunter',   field: '#2f5a33', icon: 'map',   hint: 'Some trails hide a faster way. Find three of them.', goal: 3 },
  { id: 'jalisco',  name: "Jalisco's Is Open", field: '#4a3566', icon: 'horn',  hint: 'An old friend on Gerlach Main Street just needs a little noise.' },
  { id: 'creek',    name: 'Creek Crosser',     field: '#24476e', icon: 'wave',  hint: 'Hit a creek with some speed and keep Barrett happy.' },
  { id: 'caches',   name: 'Cache Hunter',      field: '#4f5a33', icon: 'box',   hint: 'An ammo can hides off every trail. Sign five logbooks.', goal: 5 },
  { id: 'geyser',   name: 'Fly Geyser',        field: '#24476e', icon: 'geyser', hint: 'On the road to Vya, something paints itself orange and green and never stops spraying. Pull over and look.' },
  { id: 'hearth',   name: 'The Country Hearth', field: '#4a3566', icon: 'hearth', hint: "In Cedarville, beat the family record to the front porch and they'll open just for you.", secret: true },
  { id: 'stoneboys', name: 'Harri Mutilak',    field: '#3a3a40', icon: 'cairn', hint: 'Stone boys stand watch on the skylines. Spot all three on a trail, on three different trails.', goal: 3 },
  { id: 'carvings', name: 'Aspen Letters',     field: '#2f5a33', icon: 'tree',  hint: 'Old sheepherders left their names in the Granite Mountain aspens. Read all six in one run.' },
  { id: 'sheepdog', name: 'Sheepdog',          field: '#2f5a33', icon: 'dog',   hint: 'When a band of sheep crosses, work back and forth behind them like a good dog.' },
  { id: 'wagon',    name: 'Sheep Camp',        field: '#7a2e1a', icon: 'wagon', hint: 'Somewhere off the Stockade trail a herder parked his wagon. Pay a visit.', secret: true },
  { id: 'bread',    name: 'Sheepherder Bread', field: '#7a2e1a', icon: 'bread', hint: "The herder's dutch oven only comes off the coals around sunset or after dark." },
  { id: 'picon',    name: 'Picon Punch',       field: '#4a3566', icon: 'glass', hint: 'Swing the General back and forth down the road like you are dancing the jota.' },
  { id: 'jaquith',  name: 'George N. Jaquith', field: '#7a2e1a', icon: 'chisel', hint: 'An emigrant signed the wall of High Rock Canyon in July 1852. Stop and read it.' },
  { id: 'arrow',    name: 'Patch Job',         field: '#3a3a40', icon: 'arrow', hint: 'Lose a fight with an arrowhead, but cross the finish anyway.' }
];

// Geocaches: one ammo can hidden on every trail, with a family logbook and a prize from that place.
export const CACHES = {
  empire: 'Gypsum crystal', granite: 'Obsidian flake', red: 'Red jasper', squaw: 'Old fishing lure', stockade: 'Horseshoe nail',
  fox: 'Fox Mountain pin', hole: 'Crater pebble', boulder: 'Reservoir agate', vya: 'Vya post office stamp', cedarville: 'Country Hearth pie token', alturas: 'Modoc County patch', highrock: 'Wagon-tire nail' };

// Loose Hexes: six bolted teal tokens, each starting on its own trail. Whoever holds one gets its power.
// A hard hit can knock one loose onto that trail; the next family member to run it can grab it, and whoever
// lost it has to run that trail 3 more times before it shows up for them again.
export const HEXES = [
  { id: 'spark',     name: 'Spark Plug',      trail: 'empire',   power: 'Tap Boost once a run for 15 seconds of extra speed' },
  { id: 'horseshoe', name: 'Lucky Horseshoe', trail: 'granite',  power: 'Barrett takes 25% less from every hit' },
  { id: 'turquoise', name: 'Turquoise Stone', trail: 'red',      power: 'Slip past one animal a run, and Barrett feels nothing' },
  { id: 'feather',   name: 'Sage Hen Feather',trail: 'squaw',    power: 'Barrett shrugs off one hard hit a run' },
  { id: 'dollar',    name: 'Silver Dollar',   trail: 'stockade', power: 'Fuel and water cans count double' },
  { id: 'lantern',   name: 'Mine Lantern',    trail: 'fox',      power: 'Brighter lights at night that show hidden things' }
];

// What's new: the newest release first. Add an entry with every update.
export const NEWS = [
  { v: 'current', items: [
    'A new app icon: the wheel, with a silver lauburu and an orange ring over the Basque flag.',
    'The wrench meter is gone. Hits still slow you and cost Barrett, and one big hit still throws him out, but a rough start no longer slows you to the finish. The Lucky Horseshoe now spares Barrett a quarter of every hit.',
    'Badges: one honeycomb wall with all 61 badges. Each stays walnut until you earn it, then turns over to its color, and new ones join at the bottom.',
    'New secret badges are hidden around the runs. Each shows only a clue until someone earns it.',
    'Family Cup: a new twist every week, season points (4, 3, 2, 1) toward a season champion, a podium for the winners, and the Cup flag on last week\'s winner\'s General.',
    'Call-outs: challenge someone\'s time and they get 48 hours to beat it. Whoever loses wears the rubber chicken on the light bar until they win it back.',
    'Scenery: rush clumps along the Hole in the Ground creek, a wandering Red Mountain creek with dry grass and rougher cliffs, windows all the way around the Alturas hotel, and snow on the Fox and Vya hills when it snows.',
    'Rain rings now show on the road too, and cattle and horses call now and then when you drive near them.',
    'The Badges tab counts all 61 badges.',
    'The Granite campfire burns with real-looking flames, and no aspens grow up through its stone ring.',
    'Bragging Rights: earn every badge on the wall and the crown above it carries your name. Everyone else sees who claimed it.',
    'Rewards: every badge card\'s reward is real now, from trail stickers, flames and a jackalope hood ornament to snakeskin seats, a second Rotopax, Barrett\'s harness and the riders\' dust goggles. Switch each one on or off under Extras, plus earned paints and colors for everyone.',
    'The family cooler rides strapped down in the bed, beside Barrett.',
    'Animals walk, swish their tails and turn their heads, and Barrett\'s whole face turns with him.',
    'More of your approved art in the runs: the MU + IU carving on a Granite aspen, sheep bands, the plank shed, Fly Geyser, and new fuel and water cans.',
    'Driver training has three new steps: what to grab, what to steer around, and what a low meter looks like.',
    'Basque words and history: a new page from the home screen and About, with how to say each word, what the symbols mean, the sheepherders and the Jaquith carving. Basque words in play now show their English too.',
    'Smoother driving in Granite\'s far aspen groves, with the same trees.',
    'Speed check (Test drive): steadier numbers, and the near and far aspen rows work in every season.' ] },
  { v: '20261227-0615', items: [
    'Shorter runs, built for a phone: Red Mountain through Alturas now take about 1:20 to 3:00, rising a little each run, with the quiet road in the middle taken out. Every run keeps its creeks, shortcuts, finds and finish.',
    'Best times and ghosts start fresh on those ten runs. Empire and Granite keep theirs, and every badge, unlock and Family Cup win stays.' ] },
  { v: '20261226-2312', items: [
    'The General now sounds like the real one: its own startup, idle, revs and shutoff, from your recording and Landon\'s drive.',
    'When the phone is working hard, the picture now softens no further than 1.3x.',
    'Speed check (Test drive): new rows for near aspens off and far aspens off, to show which trees cost the most. The old dash effects row is gone; those effects are long out of the game.' ] },
  { v: '20261226-2114', items: [
    'Smoother driving: the driving picture is drawn with 44% fewer dots (sharpness C, your pick). Menus, the dash and the license cards stay just as sharp.',
    'Speed check (Test drive): the heading shows the sharpness the game really draws.' ] },
  { v: '20261226-1833', items: [
    'Smoother driving: shadows take a quarter of the work to draw, and the dash bars only redraw when they move. Nothing looks different.',
    'The black spike above the front seats is gone: the middle side posts now end at the seat backs.',
    'Speed check (Test drive): Aspens off and Sagebrush off now hide every tree and bush.' ] },
  { v: '20261226-1704', items: [
    'Smoother driving: shadows from trees and sagebrush take far less work, and the stretch out of Gerlach is ready before the run starts.',
    'Faraway aspens stand full height now instead of sitting half sunk in the ground.',
    'Speed check (Test drive) times the full picture between parts, so a hot phone shows up as drift instead of skewing the rows.' ] },
  { v: '20261226-1412', items: [
    'Finish replay: everyone\'s boots stay inside the General now, and the loose black bits by the windshield are gone.' ] },
  { v: '20261226-1053', items: [
    'One driver per phone: pick yourself once, and a name someone else has taken can\'t be picked. Michael or Irene can free a driver, and its times and badges stay.',
    'Every Nevada run now finishes between two stone boys, with a wood sign, a lantern and the place\'s name on screen, in place of the banner.',
    'Granite Mountain climbs gently the whole way, so you feel the mountain.',
    'Gerlach: the blue historical marker now has the real shape of Nevada.',
    'Jalisco\'s on Main Street is the tan building, with all its old signs. Honk at night and the neon lights up like the old photo.',
    'Wind no longer moves the General while it\'s stopped.',
    'The trail cards show a picture of each finish.' ] },
  { v: '20261226-0657', items: [
    'Smoother driving: the dash and the bar at the top look the same but take much less work for the phone to draw.',
    'Test drive, Options: a new Speed check button parks the General on Granite and times what slows your phone the most, all on one screen.' ] },
  { v: '20261226-0550', items: [
    'Empire: the store now sits level with the road, like the real one, with a low sidewalk and a gravel lot out front. In winter the lot is snowed over.',
    'Snow on the road no longer shows little squares.' ] },
  { v: '20261226-0116', items: [
    'Smoother driving: the game skips drawing what you can\'t see, and if the phone is working hard it softens the picture a little, then sharpens it again once it can.',
    'The menus, the pause screen and the finish card let the phone rest, so it stays cooler.',
    'The General now grips differently on each kind of ground on every run, the way it felt in Test drive.',
    'Test drive: the finish card also shows the slowest stretch of the run, and you can try the game with edge smoothing off.' ] },
  { v: '20261225-2351', items: [
    'Granite Mountain should start more smoothly: the game loads the aspens only for the runs that have them, and gets the picture ready while it loads.',
    'If the phone ever runs short of memory for the picture, the game says so and takes you back to the menu.',
    'The Christmas lights sit on the General\'s roof and rack now, not in the air beside it.',
    'The Back to the trail arrow shows whenever you are off the road, not only away from the shortcuts.',
    'The steering, pedals, light bar and horn take a thumb that lands a little low.',
    'Home Screen app: the empty strip under the tabs fills in when the phone allows it, and taps stay lined up when the page shifts.' ] },
  { v: '20261225-2233', items: [
    'New sounds for earning a badge, the light bar switch, the postcard camera and flipping your license.',
    'Barrett barks with his real voice now.',
    'If the game ever stops while starting up, a Start fresh button gets you going again and keeps your driver, times and badges.' ] },
  { v: '20261225-2216', items: [
    'Fixed: with Test drive and Touch check both on, the game could stop on the loading screen.' ] },
  { v: '20261225-2148', items: [
    'A new logo and loading screen with the sundown General, and the postcards show the whole sunset again.',
    'Pop-ups now show what you got, and questions like turning off Test drive use the game\'s own yes-or-no card.',
    'The horn switch shows a horn.' ] },
  { v: '20261225-2101', items: [
    'Button check: if buttons feel off when you play from the Home Screen, open Button check and tap five rings. The game lines up your taps if your phone reads them in the wrong spot.',
    'The ghost tag no longer sits on top of messages like "Ease off", and it goes away once the ghost has finished.',
    'Turning off Test drive now asks first.' ] },
  { v: '20261225-2009', items: [
    'The ride is calmer on smooth road, and the bounce feels the same however fast your phone draws the game.',
    'Quitting to the menu during the countdown no longer leaves GO on the screen, and nothing from a run shows through the Paused menu.',
    'The Start button no longer covers the last line of the menu, and the menus line up better on both phone sizes.',
    'Played from the Home Screen, the dash, tabs and Start button sit at the bottom of the page.' ] },
  { v: '20261225-1716', items: [
    "Music: an original soundtrack of Western guitar with Basque touches, with a menu theme, driving music and a short tune at the finish. It plays under the engine, steps aside for your own music app, and you can turn it off with the Music switch.",
    'The gold lauburu boost now shines like polished gold.' ] },
  { v: '20261225-0905', items: [
    'Aspens now change with the real seasons: fresh light green in spring, full green in summer, gold through fall as the leaves thin and drop, and bare white trunks in winter.',
    'Empire: the store has a concrete sidewalk along its front, and the ground around it is level.' ] },
  { v: '20261225-0721', items: [
    'Wind: the blowing dust, rain and dust devils now move the same way the gusts push the General.',
    'Creeks no longer show up as a flat white strip in low morning light.',
    'Long badge names now fit on the "Badge earned" strip instead of being cut off.',
    'The Happy New Year banner fits on the sign on every phone.' ] },
  { v: '20261225-0558', items: [
    "New sound all the way through: a deeper, rougher engine that barks when you hit the gas and burbles when you let off, tires that sound different on gravel, dirt, sand and mud, washboard rattle, creek splashes, wind and rain, and Barrett barking when the ride gets rough.",
    'High Rock Canyon: the cliff by the Jaquith carving now blends into the canyon wall, and the square black block at its foot is now a fallen basalt boulder.',
    'Test drives: the "Test drive · not saved" tag now sits under the top bar instead of on top of the progress line.' ] },
  { v: '20261225-0334', items: [
    'Run times step up evenly again. Granite Mountain, Red Mountain, Squaw Reservoir, Stockade, Fox Mountain, Hole in the Ground, Boulder Reservoir, High Rock Canyon, Vya and Cedarville changed length, so best times and ghosts on those ten start fresh. Badges and unlocked trails stay as they are.',
    'Spare fuel and water cans now sit along the long empty stretches, so missing one can no longer leaves you crawling to the finish.',
    'High Rock Canyon: rocks at the foot of the wall no longer hide the George N. Jaquith carving.',
    'All 12 Nevada runs have a new look: a pale graded road out of Gerlach, then two-track through thick sagebrush that flattens under your tires, real-looking willows, rocky brown mountains, and darker canyon walls at High Rock.' ] },
  { v: '20261224-2354', items: [
    'Empire: fixed an invisible wall by the store that could stop the General just before the finish line.' ] },
  { v: '20261222-1704', items: [
    'Run times now step up from one finish line to the next: Empire is the shortest at about a minute, each run is a little longer than the one before, and Alturas is the longest.',
    'High Rock Canyon now opens after Boulder Reservoir, and finishing it opens Vya. If you already reached Vya, you keep it.',
    "Watch the road for Barrett's bone treats on every run. Each one tops up his bar a little; his tennis ball is still the big one." ] },
  { v: '20261222-1518', items: [
    'Stockade now ends in a grassy clearing. Drive through the finish line and the General stops in the grass, with a small stream on your right and junipers all around.',
    'At the Stockade clearing, an old weathered board cabin and a gray metal shed stand side by side on the left, and a falling-apart round wooden corral sits across the stream.',
    'Stockade is a rocky road: it has the most rocks in the road of any run, with room to steer around them.' ] },
  { v: '20261222-1403', items: [
    'New run: High Rock Canyon. The canyon that used to be part of the Squaw run is now its own run, with taller, broken canyon walls. It opens with Squaw.',
    'In High Rock Canyon, watch the cliff on your right for the George N. Jaquith carving from July 16, 1852. Stop and look at it to earn the George N. Jaquith badge.',
    'High Rock Canyon ends in a dirt clearing at the Little High Rock Hilton, with a rock fire ring out front.',
    'Squaw Reservoir now ends in a dirt clearing beside the reservoir, ringed with big boulders and a metal fire pit.' ] },
  { v: '20261222-0540', items: [
    'Red Mountain now ends up a narrow creek bed. Drive through the finish line and the General stops among thick willows, with the shallow rocky creek on your left and a tall broken rock wall on your right.',
    'Granite Mountain has the most aspens of any run: the road now runs through eight more aspen groves. Their trunks are solid, so stay on the road.' ] },
  { v: '20261222-0332', items: [
    'Granite Mountain now ends in a small green clearing in the aspens. Drive through the finish line and the General stops in the grass, with a rock fire ring and the creek on your right.',
    'Jalisco\'s right window still glows from inside, without the ball of light.',
    'The ghost rides on its four tires and stays on the road instead of sinking into the ground.',
    'You can steer and press the gas at the same time, one thumb on each.' ] },
  { v: '20261222-0043', items: [
    'The General stays close behind you at speed instead of shrinking into the distance.',
    'Banners show one at a time just under the top bar, so they never cover the road ahead. The ghost tag stays below them.',
    'A light resting thumb anywhere on or beside the gas pedal holds full gas.',
    'Rocks, the cattle guard wings and fence lines are solid, and nothing stands in the middle of a shortcut any more.',
    'The checkered start banner in Gerlach is gone; the Welcome to Gerlach sign says where you are.',
    'At Empire, the Unleaded Gasoline sign stands on its own two legs beside the tall pole.' ] },
  { v: '20261221-2331', items: [
    'A new dashboard along the bottom holds every control, so nothing covers the General. The light bar and horn are lit rocker switches, and MPH is a round gauge with an orange ring.',
    'Tap a finish line and it opens right there, with its details and the Start button inside.',
    'All the bars at the top start full and drain. The wrench bar is now the General\'s condition and drops with each hit.',
    'Barrett\'s bar has a dog bone on it.',
    'The flat-tire and badge banners are half again as big.',
    'Arrowheads stand upright, point up, about as tall as a fuel can.' ] },
  { v: '20261221-2213', items: [
    'New LIGHT BAR button above the horn turns the long roof light bar on and off. The headlights stay the same; the light bar lights the trail far ahead at night.',
    'Fixed the flat patches that popped up on the road ahead: the ground poked through the road next to banks. It now stays under the road everywhere.',
    'Drive a little way off the trail and an orange arrow at the top points you back to it. It stays hidden on the secret shortcuts and at the Y.',
    'Steering and the gas pedal are more dependable: a thumb that was already down when the controls appeared now steers, and gas stays on if your thumb rolls a little off the pedal.' ] },
  { v: '20261221-2019', items: [
    'Fixes from Michael\'s test drive: the hills no longer rise across the hidden shortcuts, and every shortcut has a red fuel can.',
    'Sunset and dusk are brighter, and the light bar comes on at dusk so the road stays easy to read.',
    'Washboard only shows up where it really forms: short stretches before sharp corners and on climbs.',
    'No more message at the Y. The roadblock on the wrong arm is still there.',
    'The horn is back as a ringed button with a HORN label above the brake.',
    'A badge earned mid-run shows as a small strip at the top; the full celebration plays on the finish card.',
    'Buildings, the parked truck and trailer, the sheep wagon and fences are solid. Driving into one is a crash.',
    'The big old arrowhead is gone. Three small real-looking arrowheads (white, red and dark flint) lie on the trail with a soft glow around them. Hitting one shows a strip with its picture.',
    'When Barrett hops out, he stands up beside the trail and looks back at the General.',
    'The General sits on the ground under each tire, and rocks, arrowheads and cans no longer hide under the ground.',
    'Gerlach draws faster at the start line.',
    'In test drive mode the finish card shows how smoothly the game ran on your phone.' ] },
  { v: '20261221-1627', items: [
    'The family\'s F-350 and enclosed trailer are parked behind the Gerlach start. On the first run of the day the ramp drops and the General rolls down onto the start line. Tap to skip it; the timer and ghosts start at the countdown as before.' ] },
  { v: '20261221-1509', items: [
    'The family rides in the General as themselves: Michael driving, Irene shotgun, Landon behind the driver and Payton on the passenger side in back, with Barrett in the bed.',
    'Trail License cards show each driver\'s own portrait.',
    'Cattle guards now look like the real ones: green steel rails over a shallow pit, concrete edges and fence wings.' ] },
  { v: '20261221-1446', items: [
    'The General, Barrett and the wildlife are new 3D models. The wheels still roll and steer, the roof stays see-through, and Barrett rides where you can see him.',
    'New aspens, junipers, mountain mahogany, granite outcrops and rimrock; a new water tower and Jalisco\'s building; stone boys, the sheep wagon, and cattle guards across the range roads.',
    'Desert ground with real texture, sagebrush, rolling hills, tire dust, sharper shadows, and the General leans and dives over the bumps.',
    'Sunset glow, rain that splashes, snow that sparkles and builds on the road, creeks that ripple, and willows along the water.',
    'The dirt road now shows tire tracks and washboard.',
    'Premium pedals and a steering wheel that turns as you slide.' ] },
  { v: '20261221-0254', items: [
    'Empire runs now leave Gerlach out the south end of town.',
    "Barrett's tennis ball is hidden beside every trail. Find it and he settles right down.",
    'Three Nevada flags stand along every trail. Grab all three in one run to unlock the blue and silver Battle Born paint.',
    'Something with antlers hops around out there after dark.',
    'Sunset postcards: on a sunset or dusk run, tap the camera to snap one. They all go on the family postcard wall in the Family tab.' ] },
  { v: '20261221-0202', items: [
    'No signal on the trail? The finish card no longer waits, and those runs reach the family board the next time there is signal.',
    'The home screen shows the last family board even with no signal.',
    'The Sheep Camp badge can be earned in daylight now.',
    'Finishing at the Country Hearth also unlocks Alturas.',
    'Restart during Driver training stays in training.',
    'One big hit always throws Barrett out, even right after he settles.' ] },
  { v: '20261221-0012', items: [
    'Driver training: a one-minute drive out of Gerlach that shows the pedals, steering, Barrett and the ghost. It never saves a time.',
    'Finish training to earn your Trail License. Find everyone\'s in the Family tab, and tap one to flip it to the driving record.',
    'Replay training any time from Driver training at the bottom of the home screen.',
    'Pop-ups no longer land on top of the checkpoint time.' ] },
  { v: '20261220-2354', items: [
    'New gas and brake pedals, a slide pad that shows where you are steering, and a horn button that is easier to find.',
    'A cleaner top bar: your time and the ghost gap on the left, Barrett in the middle, pause on the right.',
    'The camera sits lower behind the General and looks further down the road.',
    'The ghost fades when it is right behind you, so it never blocks the view.',
    'The heart behind the Gerlach school has a new detail.',
    'One big hit now throws Barrett out: hitting a rock or a cow head-on at about 45 mph or faster. Scraping past is much gentler.',
    'New home-screen icon.' ] },
  { v: '20261220-2335', items: [
    'The ghost is a see-through General that nothing touches. It only replays its run.',
    "Weather follows the phone's season: snow in winter, rain in spring, dust devils in summer, wind and gold aspens in fall.",
    'Holidays start two weeks ahead. Right now: Christmas lights on the General, Santa\'s sleigh in the sky and reindeer crossing the road.',
    'Test drive mode can preview any season or holiday.',
    'Three new secrets: one behind the Gerlach school at night, one at a finish line on a clear night, and one Barrett will notice first.',
    "This What's new list." ] },
  { v: '20261220-2255', items: ['Ghost gap in seconds, a ghost name tag and checkpoint chimes', 'Race screen built around the ghost and Barrett', 'Slide to steer', 'Quick restart from pause', 'Earlier Barrett warning', 'Drive, Badges and Family tabs'] },
  { v: '20261220-2249', items: ['Windshield: one flat pane, raked back toward the riders'] },
  { v: '20261220-2226', items: ['Fox Mountain finish: aspen and mahogany camps, sage, rimrock'] },
  { v: '20261220-2211', items: ['Red Mountain: creek crossing under the red cliff, a crawdad, the summit'] },
  { v: '20261220-2205', items: ['Squaw Reservoir: mirror-still water, overcast skies, the willow canyon'] }];

// Birthday surprises for the family (month, day only). Shown only on the day, only to that driver.
export const BDAYS = { 2: [5, 29], 3: [10, 19], 4: [8, 3] };
