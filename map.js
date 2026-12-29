// Map view. Loaded the first time the Map tab is opened.
import {Map as Chart, Marker, AttributionControl, setWorkerUrl} from './maplibre/maplibre-gl.mjs';
import {chartStyle} from './chart.js';
import {drawInk, ratio} from './ink.js';
import {creatures} from './life.js';
import {seek, coordinates} from './seek.js';
import {picture} from './share.js';
import {PATH, plan, ahead, travel, forget, seed} from './path.js';
import {pack, unpack} from './link.js';
setWorkerUrl(new URL('./maplibre/maplibre-gl-worker.mjs', import.meta.url).href);

const $ = i => document.getElementById(i), colours = SHIP.chart, words = SHIP.words;
let follow = true, courseUp = false, marking = false, moved = null;
let seen = null; // Last place shown, so the map opens there next time.
try { seen = JSON.parse(localStorage.fieldSeen || 'null'); } catch {}

const here = () => NAV.pos && [NAV.pos.longitude, NAV.pos.latitude];
const map = new Chart({
  container: 'chart', style: chartStyle(colours), center: here() || seen?.c || [-78.5, -1.4], zoom: here() ? 16 : seen?.z || 5.5,
  attributionControl: false, pitchWithRotate: false, touchPitch: false, dragRotate: true, maxZoom: 19.5, fadeDuration: 150,
});
map.addControl(new AttributionControl({compact: true, customAttribution: 'Paths: Valhalla, FOSSGIS | Search: Photon'}), 'bottom-left');
// The map credit starts open, then folds into its (i) button.
setTimeout(() => { const a = $('chart').querySelector('.maplibregl-ctrl-attrib'); a?.classList.remove('maplibregl-compact-show'); a?.removeAttribute('open'); }, 7000);
map.setMissingStyleImageResolver(id => { if (!id || map.hasImage(id)) return; const d = drawInk(id, colours); if (d) map.addImage(id, d, {pixelRatio: ratio(id)}); });

const el = cls => Object.assign(document.createElement('div'), {className: cls});
const me = new Marker({element: el('me'), anchor: 'bottom', offset: [0, 5]}), cross = new Marker({element: el('cross')}), start = new Marker({element: el('start')});
start.getElement().setAttribute('aria-label', 'Start');
let end = 'to'; // Which end of the voyage the panel is setting: 'from' or 'to'.
cross.getElement().setAttribute('aria-label', 'Destination');

const feature = (type, coordinates) => ({type: 'Feature', properties: {}, geometry: {type, coordinates}});
const put = (id, f) => map.getSource(id)?.setData(f || {type: 'FeatureCollection', features: []});
function circle([lon, lat], r) {
  const k = 111320, c = Math.cos(lat * Math.PI / 180);
  return feature('Polygon', [Array.from({length: 49}, (_, i) => { const a = i / 24 * Math.PI; return [lon + Math.cos(a) * r / k / c, lat + Math.sin(a) * r / k]; })]);
}

const clock = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); };
let rest = null, frame = false; // What is left of the path. frame = show all of it when it arrives.
const say = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
const say2 = (id, t) => { const b = $(id).lastElementChild; if (b.textContent !== t) b.textContent = t; };
// The badge shows the course at a glance. Everything about marking sits in the panel behind it.
function panel() {
  const p = here(), goal = QUEST.at, found = QUEST.found, from = QUEST.from, w = goal && p && QUEST.way(NAV.pos, NAV.facing), open = !$('plate').hidden;
  $('dock').hidden = open || marking; $('tip').hidden = !marking; $('cast').hidden = NAV.on;
  $('hand').toggleAttribute('hidden', !w || found); $('cx').hidden = !!w && !found; $('leg').hidden = !w;
  say('leg', found ? words.found : w ? NAV.far(w.metres) : '');
  if (w) $('hand').style.transform = `rotate(${w.bearing - (NAV.facing ?? map.getBearing())}deg)`;
  const label = !goal ? 'Mark the treasure' : found ? words.found : 'Treasure' + (w ? `, ${NAV.far(w.metres)}` : '') + '. Open';
  if ($('badge').getAttribute('aria-label') !== label) $('badge').setAttribute('aria-label', label);
  if (!open) return;
  say('ptitle', !goal ? words.idle : found ? words.found : words.set);
  say('way', !goal ? words.how : found ? words.foundSub : w ? `${NAV.far(w.metres)}, ${NAV.compass(w.bearing).toLowerCase()}${w.turn}` : from ? '' : NAV.on ? 'Waiting for your position.' : words.start);
  say2('from', from ? QUEST.fromName || 'Marked on the map' : 'My position'); say2('to', goal ? QUEST.name || 'Marked on the map' : 'Not marked yet');
  for (const b of ['from', 'to']) $(b).setAttribute('aria-pressed', end === b);
  const hint = end === 'to' ? 'Search a destination' : 'Search a start'; if ($('q').placeholder !== hint) { $('q').placeholder = hint; $('q').setAttribute('aria-label', hint); }
  say('mark', goal ? words.move : words.mark); say('unmark', end === 'to' ? 'Remove' : 'Use my position'); $('unmark').hidden = end === 'to' ? !goal : !from;
  const course = goal && (from || p && !found);
  $('by').hidden = !course; for (const b of ['foot', 'car']) $(b).setAttribute('aria-pressed', PATH.by === b);
  if (course) say('path', rest ? `Path ${NAV.far(rest.metres)}, about ${clock(rest.seconds)}` : {none: 'No path found. The dots show the straight way.', far: 'Too far for a path this way.', fail: navigator.onLine ? 'No answer from the path service. Trying again soon.' : 'Finding a path needs a connection.'}[PATH.state] || 'Finding the best path.');
}
function steer() {
  if (NAV.facing === null) return;
  if (courseUp && follow) map.setBearing(NAV.facing);
  panel();
}
let again = 0;
function sail() {
  const p = here(), goal = QUEST.at, from = QUEST.from || p, open = goal && from && (QUEST.from || !QUEST.found);
  if (p) {
    me.setLngLat(p); if (!me._map) me.addTo(map);
    put('accuracy', NAV.pos.accuracy < 3000 ? circle(p, NAV.pos.accuracy) : null);
    if (follow) moved ? map.easeTo({center: p, duration: 700}) : map.jumpTo({center: p, zoom: Math.max(map.getZoom(), 16)});
    moved = p;
  }
  if (goal) { cross.setLngLat(goal); if (!cross._map) cross.addTo(map); } else cross.remove();
  if (QUEST.from) { start.setLngLat(QUEST.from); if (!start._map) start.addTo(map); } else start.remove();
  rest = null; if (!goal) forget();
  if (open) {
    if (!$('view').hidden) plan(from, QUEST.from ? 0 : NAV.pos.accuracy, goal, QUEST.from, sail);
    if (PATH.line) rest = ahead(from);
    // Without GPS nothing else would bring a second try.
    clearTimeout(again); if (PATH.state === 'fail') again = setTimeout(sail, 46000);
  }
  // Dots cover what the path doesn't: the way to it and from its end to the X, or everything if there is none.
  const gaps = !open ? [] : rest ? [[from, rest.line[0]], [rest.line.at(-1), goal]].filter(([a, b]) => GEO.dist(a, b) > 12) : [[from, goal]];
  put('course', gaps.length ? feature('MultiLineString', gaps) : null);
  put('route', rest && rest.line.length > 1 ? feature('LineString', rest.line) : null);
  if (frame && rest) { frame = false; if (!follow) fit(from, goal); }
  panel();
}
const low = a => a.reduce((m, v) => Math.min(m, v)), high = a => a.reduce((m, v) => Math.max(m, v));
function fit(...points) { // Both ends of the course, and the path between them.
  const all = [...points, ...(rest?.line || [])], x = all.map(a => a[0]), y = all.map(a => a[1]);
  map.fitBounds([[low(x), low(y)], [high(x), high(y)]], {padding: {top: 40, bottom: 60, left: 55, right: 90}, maxZoom: 17, bearing: map.getBearing()});
}
function setGoal(g, name) {
  aim(false); show(false); QUEST.set(g, name);
  sail();
  if (g && (QUEST.from || here())) look(); else if (g && name !== undefined) map.jumpTo({center: g, zoom: 15.5});
}
// Shows the whole voyage, and again once its path arrives.
function look() { follow = false; $('locate').classList.remove('on'); frame = !rest; fit(QUEST.from || here(), QUEST.at); }
function setStart(g, name) {
  aim(false); show(false); QUEST.setFrom(g, name);
  if (g) { follow = false; $('locate').classList.remove('on'); }
  sail();
  if (QUEST.at && (g || here())) look();
  else if (g) { map.jumpTo({center: g, zoom: Math.max(map.getZoom(), 14)}); show(true); } // Next, the destination.
}
const place = (l, which = 'to') => (which === 'to' ? setGoal : setStart)([+l.lng.toFixed(6), +l.lat.toFixed(6)]);
map.on('click', e => { if (marking) place(e.lngLat, end); else show(false); });
// Press and hold also places the mark.
let hold = 0;
const drop = () => { clearTimeout(hold); hold = 0; };
map.on('touchstart', e => { drop(); if (e.points.length === 1) hold = setTimeout(() => { hold = 0; navigator.vibrate?.(30); place(e.lngLat); }, 600); });
for (const t of ['touchend', 'touchcancel', 'move']) map.on(t, drop);
map.on('dragstart', () => { follow = false; $('locate').classList.remove('on'); });
map.on('rotate', () => { $('rose').firstElementChild.style.transform = `rotate(${-map.getBearing()}deg)`; });
map.on('moveend', () => { const c = map.getCenter(); try { localStorage.fieldSeen = JSON.stringify({c: [+c.lng.toFixed(4), +c.lat.toFixed(4)], z: +map.getZoom().toFixed(1)}); } catch {} });
map.on('style.load', () => { life = ''; sail(); });
let life = '';
map.on('idle', () => {
  if (!map.getSource('life')) return;
  const features = creatures(map), sign = features.map(f => f.geometry.coordinates.join()).join(' ');
  if (sign !== life) { life = sign; put('life', {type: 'FeatureCollection', features}); }
});

function aim(on) { marking = on; $('view').classList.toggle('marking', on); }
function show(on) {
  if (on === !$('plate').hidden) return;
  if (on) end = 'to';
  $('plate').hidden = !on; $('badge').setAttribute('aria-expanded', on);
  if (!on) { $('q').blur(); $('q').value = ''; results(null); }
  panel();
}
$('badge').onclick = () => show(true);
$('shut').onclick = () => { show(false); $('badge').focus({preventScroll: true}); };
$('plate').onkeydown = e => { if (e.key === 'Escape') $('shut').onclick(); };
$('mark').onclick = () => { show(false); aim(true); say('tiptext', end === 'to' ? words.tap : words.begin); panel(); };
for (const b of ['from', 'to']) $(b).onclick = () => { end = b; $('q').value = ''; results(null); panel(); };
$('stop').onclick = () => { aim(false); panel(); };
$('unmark').onclick = () => end === 'to' ? setGoal(null) : setStart(null);
for (const b of ['foot', 'car']) $(b).onclick = () => { if (PATH.by === b && PATH.line) return; travel(b); frame = true; sail(); };

// Search. list = places found, null = nothing asked. The other controls step aside meanwhile.
let asked = 0, wait = 0;
function results(list, note = '') {
  asked++; clearTimeout(wait);
  $('note').hidden = !note; say('note', note); $('hits').hidden = !list?.length;
  $('plate').classList.toggle('busy', !!(list?.length || note));
  $('hits').replaceChildren(...(list || []).map(h => {
    const b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('span'), d = document.createElement('i'), p = here();
    t.textContent = h.name || h.at.slice().reverse().join(', '); s.textContent = h.about; d.textContent = p ? NAV.far(GEO.dist(p, h.at)) : '';
    b.type = 'button'; b.append(t, d, s); b.onclick = () => (end === 'to' ? setGoal : setStart)(h.at.map(n => +n.toFixed(6)), h.name);
    const li = document.createElement('li'); li.append(b); return li;
  }));
}
async function ask() {
  const text = $('q').value.trim();
  if (text.length < 3) return results(null, text ? 'Keep typing.' : '');
  results(null, 'Searching the charts.');
  const mine = asked, c = map.getCenter();
  try {
    const list = await seek(text, here() || [c.lng, c.lat]);
    if (mine === asked) results(list, list.length ? '' : 'Nothing found. Try another spelling, or add the city.');
  } catch (e) {
    if (mine === asked) results(null, navigator.onLine ? 'Search is not answering. Try again in a moment, or point on the chart.' : 'Search needs a connection. You can still point on the chart.');
  }
}
$('q').oninput = () => { clearTimeout(wait); asked++; const t = $('q').value.trim(); if (!t || coordinates(t)) ask(); else wait = setTimeout(ask, 450); };
$('seek').onsubmit = e => { e.preventDefault(); clearTimeout(wait); ask(); $('q').blur(); };
$('cast').onclick = () => NAV.start();
$('locate').onclick = () => { follow = true; $('locate').classList.add('on'); const p = here(); if (p) map.easeTo({center: p, zoom: Math.max(map.getZoom(), 15.5), duration: 600}); else if (!NAV.on) NAV.start(); };
$('rose').onclick = () => {
  courseUp = !courseUp && NAV.facing !== null; $('rose').classList.toggle('on', courseUp);
  $('rose').setAttribute('aria-label', courseUp ? 'Turn the map north up' : 'Turn the map the way you face');
  if (courseUp) { follow = true; $('locate').classList.add('on'); sail(); steer(); } else map.easeTo({bearing: 0, duration: 400});
};

// Share the map on screen as a picture, a link that opens the same voyage, or both. Shown first, so it is clear what will be sent.
let file = null, link = '', text = '', saves = false; // saves = this phone can't share pictures, so the button saves instead.
$('send').onclick = async () => {
  if ($('send').disabled) return;
  $('send').disabled = true; show(false); aim(false); panel();
  try {
    const p = here(), goal = QUEST.at, from = QUEST.from, own = goal && !from && p && !QUEST.found ? p : null, w = own && QUEST.way(NAV.pos, null);
    const long = goal && (from || own) ? rest ? NAV.far(rest.metres) + (PATH.by === 'car' ? ' by car' : ' on foot') : NAV.far(GEO.dist(from || own, goal)) : '';
    file = await picture(map, {ship: p && {at: p, art: me.getElement().firstChild}, start: from && {at: from, art: start.getElement().firstChild}, goal,
      title: goal ? QUEST.name || words.set : words.chart,
      line: from && goal ? `From ${QUEST.fromName || 'the anchor'}, ${long}` : w ? `${NAV.far(w.metres)} ${NAV.compass(w.bearing).toLowerCase()} of the ship` : ''});
    // Without a chosen start the voyage begins at the ship, so the link has to carry that spot.
    link = goal ? pack({to: goal, name: QUEST.name, from: from || own, fromName: QUEST.fromName, by: from || own ? PATH.by : null}) : '';
    text = `A treasure map for you: ${QUEST.name || words.set}` + (from && QUEST.fromName ? `, from ${QUEST.fromName}` : '') + (long ? ` (${long})` : '');
    $('shot').src = URL.createObjectURL(file);
    say('tell', own ? 'The link starts at your exact position.' : p && map.getBounds().contains(p) ? 'Your position is on this picture.' : '');
    saves = !navigator.canShare?.(parcel()); $('lone').hidden = !link; say('lone', 'Link only'); passes();
    $('post').showModal(); $('pass').focus();
  } catch (e) { console.error(e); $('fail').hidden = false; say('fail', 'The picture could not be made. Try again.'); setTimeout(() => $('fail').hidden = true, 4000); }
  $('send').disabled = false;
};
const parcel = () => ({files: [file], ...(link && {text: text + '\n' + link})});
const passes = () => say('pass', saves ? 'Save picture' : link ? 'Picture + link' : 'Share picture');
$('keep').onclick = () => $('post').close();
$('post').onclose = () => { URL.revokeObjectURL($('shot').src); $('shot').removeAttribute('src'); file = null; };
$('pass').onclick = async () => {
  if (saves) { const a = document.createElement('a'); a.href = $('shot').src; a.download = file.name; a.click(); say('tell', 'Saved to your downloads.'); return; }
  try { await navigator.share(parcel()); $('post').close(); }
  catch (e) { if (e.name !== 'AbortError' && file) { saves = true; passes(); say('tell', 'Sharing did not work. You can save the picture instead.'); } }
};
$('lone').onclick = async () => {
  try { if (navigator.share) { await navigator.share({text, url: link}); $('post').close(); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(link); say('tell', 'Link copied.'); } catch { say('tell', 'The link could not be shared or copied.'); }
};

// A voyage arriving by link. It never replaces one of the user's own without asking.
let coming = null;
function arrive() {
  const v = unpack(location.hash); if (!location.hash) return;
  history.replaceState(null, '', location.pathname + location.search); // So a reload doesn't bring it back.
  if (!v) return;
  const near = (a, b) => !a && !b || a && b && GEO.dist(a, b) < 3;
  coming = v;
  if (!QUEST.at || near(QUEST.at, v.to) && near(QUEST.from, v.from)) return embark();
  say('swapt', `${v.name || words.set}${v.fromName ? ', from ' + v.fromName : ''}. Opening it replaces the voyage on your map.`);
  if (!$('swap').open) $('swap').showModal();
}
function embark() {
  const v = coming; coming = null;
  QUEST.setFrom(v.from, v.fromName); seed(v.to, v.from, v.by); setGoal(v.to, v.name);
}
$('swap').querySelector('[value=yes]').onclick = () => { if (coming) embark(); };
addEventListener('hashchange', arrive);

for (const [m, art] of [[me, 'art:tallship'], [start, 'art:anchor']]) { const d = drawInk(art, colours), c = Object.assign(document.createElement('canvas'), {width: d.width, height: d.height}); c.getContext('2d').putImageData(d, 0, 0); m.getElement().append(c); } cross.getElement().innerHTML = SHIP.cross; $('rose').firstElementChild.innerHTML = SHIP.rose;
$('cx').innerHTML = SHIP.cross;
$('cast').textContent = words.cast;
$('locate').classList.add('on');
addEventListener('fix', sail); addEventListener('turn', steer); addEventListener('voyage', panel);
map.setPadding({top: 20, bottom: 40, left: 0, right: 0});
export const shown = () => { map.resize(); sail(); steer(); };
panel();
arrive();
globalThis.CHART = map;
