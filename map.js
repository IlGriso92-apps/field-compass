// Map view. Loaded the first time the Map tab is opened.
import {Map as Chart, Marker, AttributionControl, setWorkerUrl} from './maplibre/maplibre-gl.mjs';
import {chartStyle} from './chart.js';
import {drawInk, ratio} from './ink.js';
import {creatures} from './life.js';
import {seek, coordinates} from './seek.js';
import {PATH, plan, ahead, travel, forget} from './path.js';
setWorkerUrl(new URL('./maplibre/maplibre-gl-worker.mjs', import.meta.url).href);

const $ = i => document.getElementById(i), colours = SHIP.chart, words = SHIP.words;
let follow = true, courseUp = false, marking = false, moved = null;
let seen = null; // Last place shown, so the map opens there next time.
try { seen = JSON.parse(localStorage.fieldSeen || 'null'); } catch {}

const trailEnd = () => TRAIL.legs.at(-1)?.at(-1);
const here = () => NAV.pos && [NAV.pos.longitude, NAV.pos.latitude];
const map = new Chart({
  container: 'chart', style: chartStyle(colours), center: here() || trailEnd() || seen?.c || [-78.5, -1.4], zoom: here() || trailEnd() ? 16 : seen?.z || 5.5,
  attributionControl: false, pitchWithRotate: false, touchPitch: false, dragRotate: true, maxZoom: 19.5, fadeDuration: 150,
});
map.addControl(new AttributionControl({compact: true, customAttribution: 'Paths: Valhalla, FOSSGIS | Search: Photon'}), 'bottom-left');
// The map credit starts open, then folds into its (i) button.
setTimeout(() => { const a = $('chart').querySelector('.maplibregl-ctrl-attrib'); a?.classList.remove('maplibregl-compact-show'); a?.removeAttribute('open'); }, 7000);
map.setMissingStyleImageResolver(id => { if (!id || map.hasImage(id)) return; const d = drawInk(id, colours); if (d) map.addImage(id, d, {pixelRatio: ratio(id)}); });

const el = cls => Object.assign(document.createElement('div'), {className: cls});
const me = new Marker({element: el('me'), rotationAlignment: 'map', pitchAlignment: 'map'}), cross = new Marker({element: el('cross')});
cross.getElement().setAttribute('aria-label', 'Destination');

const feature = (type, coordinates) => ({type: 'Feature', properties: {}, geometry: {type, coordinates}});
const put = (id, f) => map.getSource(id)?.setData(f || {type: 'FeatureCollection', features: []});
function circle([lon, lat], r) {
  const k = 111320, c = Math.cos(lat * Math.PI / 180);
  return feature('Polygon', [Array.from({length: 49}, (_, i) => { const a = i / 24 * Math.PI; return [lon + Math.cos(a) * r / k / c, lat + Math.sin(a) * r / k]; })]);
}

function drawTrail() {
  const tip = here(), legs = TRAIL.legs.map(l => l);
  // Join the last saved point to the marker while it is moving.
  if (tip && legs.length && Date.now() - TRAIL.last < 45000 && NAV.pos.accuracy <= 40) legs[legs.length - 1] = [...legs.at(-1), tip];
  put('trail', feature('MultiLineString', legs.filter(l => l.length > 1)));
}
const clock = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); };
let rest = null, frame = false; // What is left of the path. frame = show all of it when it arrives.
const say = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
// The badge shows the course at a glance. Everything about marking sits in the panel behind it.
function panel() {
  const p = here(), goal = QUEST.at, found = QUEST.found, w = goal && p && QUEST.way(NAV.pos, NAV.facing), open = !$('plate').hidden;
  $('dock').hidden = open || marking; $('tip').hidden = !marking; $('cast').hidden = NAV.on;
  $('hand').toggleAttribute('hidden', !w || found); $('cx').hidden = !!w && !found; $('leg').hidden = !w;
  say('leg', found ? words.found : w ? NAV.far(w.metres) : '');
  if (w) $('hand').style.transform = `rotate(${w.bearing - (NAV.facing ?? map.getBearing())}deg)`;
  const label = !goal ? 'Mark the treasure' : found ? words.found : 'Treasure' + (w ? `, ${NAV.far(w.metres)}` : '') + '. Open';
  if ($('badge').getAttribute('aria-label') !== label) $('badge').setAttribute('aria-label', label);
  if (!open) return;
  say('ptitle', !goal ? words.idle : found ? words.found : QUEST.name || words.set);
  say('way', !goal ? words.how : found ? words.foundSub : w ? `${NAV.far(w.metres)}, ${NAV.compass(w.bearing).toLowerCase()}${w.turn}` : NAV.on ? 'Waiting for your position.' : words.start);
  say('gone', words.trail + ' ' + NAV.far(TRAIL.metres)); $('wipe').parentElement.hidden = !TRAIL.legs.length;
  say('mark', goal ? words.move : words.mark); $('unmark').hidden = !goal;
  $('by').hidden = !w || found; for (const b of ['foot', 'car']) $(b).setAttribute('aria-pressed', PATH.by === b);
  if (w) say('path', rest ? `Path ${NAV.far(rest.metres)}, about ${clock(rest.seconds)}` : {none: 'No path found. The dots show the straight way.', far: 'Too far for a path this way.', fail: navigator.onLine ? 'No answer from the path service. Trying again soon.' : 'Finding a path needs a connection.'}[PATH.state] || 'Finding the best path.');
}
function steer() {
  if (NAV.facing === null) return;
  me.setRotation(NAV.facing);
  if (courseUp && follow) map.setBearing(NAV.facing);
  panel();
}
function sail() {
  const p = here(), goal = QUEST.at;
  if (p) {
    me.setLngLat(p); if (!me._map) me.addTo(map);
    put('accuracy', NAV.pos.accuracy < 3000 ? circle(p, NAV.pos.accuracy) : null);
    if (follow) moved ? map.easeTo({center: p, duration: 700}) : map.jumpTo({center: p, zoom: Math.max(map.getZoom(), 16)});
    moved = p;
  }
  if (goal) { cross.setLngLat(goal); if (!cross._map) cross.addTo(map); } else cross.remove();
  rest = null; if (!goal) forget();
  if (goal && p && !QUEST.found) {
    if (!$('view').hidden) plan(p, NAV.pos.accuracy, goal, sail);
    if (PATH.line) rest = ahead(p);
  }
  // Dots cover what the path doesn't: the way to it and from its end to the X, or everything if there is none.
  const gaps = !goal || !p || QUEST.found ? [] : rest ? [[p, rest.line[0]], [rest.line.at(-1), goal]].filter(([a, b]) => TRAIL.dist(a, b) > 12) : [[p, goal]];
  put('course', gaps.length ? feature('MultiLineString', gaps) : null);
  put('route', rest && rest.line.length > 1 ? feature('LineString', rest.line) : null);
  if (frame && rest) { frame = false; if (!follow) fit(p, goal); }
  drawTrail(); panel();
}
const low = a => a.reduce((m, v) => Math.min(m, v)), high = a => a.reduce((m, v) => Math.max(m, v));
function fit(...points) { // Both ends of the course, and the path between them.
  const all = [...points, ...(rest?.line || [])], x = all.map(a => a[0]), y = all.map(a => a[1]);
  map.fitBounds([[low(x), low(y)], [high(x), high(y)]], {padding: {top: 40, bottom: 60, left: 55, right: 90}, maxZoom: 17, bearing: map.getBearing()});
}
function setGoal(g, name) {
  aim(false); show(false); QUEST.set(g, name);
  sail();
  if (g && here()) { follow = false; $('locate').classList.remove('on'); frame = !rest; fit(here(), g);
  } else if (g && name !== undefined) map.jumpTo({center: g, zoom: 15.5});
}
const place = l => setGoal([+l.lng.toFixed(6), +l.lat.toFixed(6)]);
map.on('click', e => { if (marking) place(e.lngLat); else show(false); });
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
  $('plate').hidden = !on; $('badge').setAttribute('aria-expanded', on);
  if (!on) { $('q').blur(); $('q').value = ''; results(null); }
  panel();
}
$('badge').onclick = () => show(true);
$('shut').onclick = () => { show(false); $('badge').focus({preventScroll: true}); };
$('plate').onkeydown = e => { if (e.key === 'Escape') $('shut').onclick(); };
$('mark').onclick = () => { show(false); aim(true); panel(); };
$('stop').onclick = () => { aim(false); panel(); };
$('unmark').onclick = () => setGoal(null);
for (const b of ['foot', 'car']) $(b).onclick = () => { if (PATH.by === b && PATH.line) return; travel(b); frame = true; sail(); };

// Search. list = places found, null = nothing asked. The other controls step aside meanwhile.
let asked = 0, wait = 0;
function results(list, note = '') {
  asked++; clearTimeout(wait);
  $('note').hidden = !note; say('note', note); $('hits').hidden = !list?.length;
  $('plate').classList.toggle('busy', !!(list?.length || note));
  $('hits').replaceChildren(...(list || []).map(h => {
    const b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('span'), d = document.createElement('i'), p = here();
    t.textContent = h.name || h.at.slice().reverse().join(', '); s.textContent = h.about; d.textContent = p ? NAV.far(TRAIL.dist(p, h.at)) : '';
    b.type = 'button'; b.append(t, d, s); b.onclick = () => setGoal(h.at.map(n => +n.toFixed(6)), h.name);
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
$('wipe').onclick = () => $('sure').showModal();
$('sure').onclose = () => { if ($('sure').returnValue === 'yes') { TRAIL.clear(); sail(); } $('sure').returnValue = ''; };

{ const d = drawInk('art:needle', colours), c = Object.assign(document.createElement('canvas'), {width: d.width, height: d.height}); c.getContext('2d').putImageData(d, 0, 0); me.getElement().append(c); } cross.getElement().innerHTML = SHIP.cross; $('rose').firstElementChild.innerHTML = SHIP.rose;
$('cx').innerHTML = SHIP.cross; $('tiptext').textContent = words.tap;
$('sureq').textContent = words.wipe; $('cast').textContent = words.cast;
$('locate').classList.add('on');
addEventListener('fix', sail); addEventListener('turn', steer); addEventListener('voyage', panel);
map.setPadding({top: 20, bottom: 40, left: 0, right: 0});
export const shown = () => { map.resize(); sail(); steer(); };
panel();
globalThis.CHART = map;
