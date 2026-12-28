// Map view. Loaded the first time the Map tab is opened.
import {Map as Chart, Marker, AttributionControl, setWorkerUrl} from './maplibre/maplibre-gl.mjs';
import {chartStyle} from './chart.js';
import {drawInk, ratio} from './ink.js';
import {creatures} from './life.js';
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
map.addControl(new AttributionControl({compact: true}), 'bottom-left');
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
  // Join the last saved point to the ship while it is moving.
  if (tip && legs.length && Date.now() - TRAIL.last < 45000 && NAV.pos.accuracy <= 40) legs[legs.length - 1] = [...legs.at(-1), tip];
  put('trail', feature('MultiLineString', legs.filter(l => l.length > 1)));
}
function panel() {
  const p = here(), goal = QUEST.at, found = QUEST.found;
  $('cast').hidden = NAV.on; $('gone').textContent = TRAIL.metres >= 1 ? words.trail + ' ' + NAV.far(TRAIL.metres) : words.noTrail;
  $('wipe').parentElement.hidden = !TRAIL.legs.length; $('mark').textContent = marking ? 'Cancel' : goal ? words.move : words.mark;
  $('unmark').hidden = !goal || marking; $('hand').toggleAttribute('hidden', !(goal && p) || marking || found);
  let head = words.idle, sub = words.how;
  if (marking) { head = words.tap; sub = 'You can move and zoom the map first.'; }
  else if (goal && !p) { head = words.set; sub = NAV.on ? 'Waiting for your position.' : words.start; }
  else if (goal) {
    const w = QUEST.way(NAV.pos, NAV.facing);
    head = found ? words.found : NAV.far(w.metres); sub = found ? words.foundSub : NAV.compass(w.bearing) + w.turn;
    $('hand').style.transform = `rotate(${w.bearing - (NAV.facing ?? 0)}deg)`;
  } else if (!NAV.on) sub = words.start;
  if ($('leg').textContent !== head) $('leg').textContent = head;
  if ($('way').textContent !== sub) $('way').textContent = sub;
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
  put('course', goal && p && !QUEST.found ? feature('LineString', [p, goal]) : null);
  drawTrail(); panel();
}
function setGoal(g) {
  marking = false; $('view').classList.remove('marking'); QUEST.set(g);
  sail();
  if (g && here()) { // Show both ends of the course.
    follow = false; $('locate').classList.remove('on');
    const p = here(); map.fitBounds([[Math.min(p[0], g[0]), Math.min(p[1], g[1])], [Math.max(p[0], g[0]), Math.max(p[1], g[1])]], {padding: {top: 60, bottom: 50, left: 55, right: 100}, maxZoom: 17, bearing: map.getBearing()});
  }
}
const place = l => setGoal([+l.lng.toFixed(6), +l.lat.toFixed(6)]);
map.on('click', e => { if (marking) place(e.lngLat); });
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

$('mark').onclick = () => { marking = !marking; $('view').classList.toggle('marking', marking); panel(); };
$('unmark').onclick = () => setGoal(null);
$('cast').onclick = () => NAV.start();
$('locate').onclick = () => { follow = true; $('locate').classList.add('on'); const p = here(); if (p) map.easeTo({center: p, zoom: Math.max(map.getZoom(), 15.5), duration: 600}); else if (!NAV.on) NAV.start(); };
$('rose').onclick = () => {
  courseUp = !courseUp && NAV.facing !== null; $('rose').classList.toggle('on', courseUp);
  $('rose').setAttribute('aria-label', courseUp ? 'Turn the map north up' : 'Turn the map the way you face');
  if (courseUp) { follow = true; $('locate').classList.add('on'); sail(); steer(); } else map.easeTo({bearing: 0, duration: 400});
};
$('wipe').onclick = () => $('sure').showModal();
$('sure').onclose = () => { if ($('sure').returnValue === 'yes') { TRAIL.clear(); sail(); } $('sure').returnValue = ''; };

me.getElement().innerHTML = SHIP.me; cross.getElement().innerHTML = SHIP.cross; $('rose').firstElementChild.innerHTML = SHIP.rose;
$('sureq').textContent = words.wipe; $('cast').textContent = words.cast;
$('locate').classList.add('on');
addEventListener('fix', sail); addEventListener('turn', steer); addEventListener('voyage', panel);
// Keep the ship centred in the part of the map above the panel.
const room = () => map.setPadding({top: 40, bottom: $('plate').offsetHeight + 12, left: 0, right: 0});
new ResizeObserver(room).observe($('plate'));
export const shown = () => { map.resize(); room(); sail(); steer(); };
panel();
globalThis.CHART = map;
