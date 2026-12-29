// Best path to the X along real streets and trails, from Valhalla (FOSSGIS server, OpenStreetMap data).
// A free shared service, so ask rarely: for a new X, a change of travel, or after leaving the path.
const URL_ = 'https://valhalla1.openstreetmap.de/route?json=';
export const PATH = {line: null, goal: null, start: null, by: 'foot', metres: 0, seconds: 0, state: '', // state: '', 'wait', 'none', 'far', 'fail'
  chosen: false};
const same = (a, b) => a === b || !!a && !!b && a[0] === b[0] && a[1] === b[1];
try { const p = JSON.parse(localStorage.fieldPath || 'null'); if (p && Array.isArray(p.line) && p.line.length > 1) Object.assign(PATH, p); } catch {}
const save = () => { try { const {line, goal, start, by, metres, seconds, chosen} = PATH; line ? localStorage.fieldPath = JSON.stringify({line, goal, start, by, metres, seconds, chosen}) : delete localStorage.fieldPath; } catch {} };

// Valhalla packs lines as text: differences between points, in millionths of a degree.
export function unpack(s) {
  const out = []; let i = 0, lat = 0, lon = 0;
  const next = () => { let b, k = 0, v = 0; do { b = s.charCodeAt(i++) - 63; v += (b & 31) * 2 ** k; k += 5; } while (b >= 32); return v % 2 ? -(v + 1) / 2 : v / 2; };
  while (i < s.length) { lat += next(); lon += next(); out.push([lon / 1e6, lat / 1e6]); }
  return out;
}
// Closest spot on the path: how far off it is, and what is left from there.
export function ahead(p) {
  const L = PATH.line, k = Math.cos(p[1] * Math.PI / 180); let best = Infinity, at = 0, spot = L[0];
  for (let i = 0; i < L.length - 1; i++) {
    const [ax, ay] = L[i], [bx, by] = L[i + 1], dx = (bx - ax) * k, dy = by - ay, t = Math.max(0, Math.min(1, ((p[0] - ax) * k * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1))), q = [ax + (bx - ax) * t, ay + dy * t], d = ((p[0] - q[0]) * k) ** 2 + (p[1] - q[1]) ** 2;
    if (d < best) { best = d; at = i; spot = q; }
  }
  const line = [spot, ...L.slice(at + 1)]; let metres = 0;
  for (let i = 1; i < line.length; i++) metres += GEO.dist(line[i - 1], line[i]);
  return {off: GEO.dist(p, spot), line, metres, seconds: PATH.metres ? PATH.seconds * metres / PATH.metres : 0};
}
let job = null, asked = 0, retry = 0;
export function forget() { job?.abort(); job = null; retry = 0; Object.assign(PATH, {line: null, goal: null, start: null, state: '', chosen: false}); save(); }
// For a shared voyage, whose way of travel is already chosen.
export function seed(goal, start, by) { forget(); if (by) Object.assign(PATH, {goal, start, by, chosen: true}); }
export function travel(by) { job?.abort(); job = null; retry = 0; Object.assign(PATH, {by, chosen: true, line: null, state: ''}); }
// Called with every position. Returns true when it started a request; then() runs once it is answered.
// start = a chosen start, whose path never changes, or null when from is the user's own position.
export function plan(from, accuracy, goal, start, then) {
  if (!same(PATH.goal, goal) || !same(PATH.start || null, start)) { forget(); PATH.goal = goal; PATH.start = start; }
  if (job || accuracy > 200 || PATH.state === 'none' || PATH.state === 'far') return false;
  const now = Date.now();
  if (now < retry) return false;
  if (PATH.line && start) return false;
  if (PATH.line) { const {off} = ahead(from); if (off < Math.max(PATH.by === 'car' ? 120 : 60, accuracy * 2) || now - asked < 30000) return false; }
  if (!PATH.chosen) PATH.by = GEO.dist(from, goal) > 10000 ? 'car' : 'foot';
  const own = job = new AbortController(), late = setTimeout(() => own.abort('slow'), 15000), place = p => ({lon: +p[0].toFixed(5), lat: +p[1].toFixed(5)});
  asked = now; if (!PATH.line) PATH.state = 'wait';
  const ask = {locations: [place(from), place(goal)], costing: PATH.by === 'car' ? 'auto' : 'pedestrian', directions_type: 'none', units: 'kilometers', ...(PATH.by === 'foot' && {costing_options: {pedestrian: {max_hiking_difficulty: 2}}})};
  fetch(URL_ + encodeURIComponent(JSON.stringify(ask)), {signal: own.signal}).then(async r => {
    const d = await r.json().catch(() => ({}));
    if (job !== own) return;
    const line = d.trip?.legs?.flatMap(l => unpack(l.shape));
    if (r.ok && line?.length > 1) Object.assign(PATH, {line, metres: d.trip.summary.length * 1000, seconds: d.trip.summary.time, state: ''});
    // 154: longer than the service allows. 171 and 442: no road or trail near, or none that connects.
    else if (d.error_code === 154) Object.assign(PATH, {line: null, state: 'far'});
    else if (d.error_code === 171 || d.error_code === 442) Object.assign(PATH, {line: null, state: 'none'});
    else throw new Error('Path service answered ' + r.status);
    save();
  }).catch(() => { if (job === own) { retry = Date.now() + 45000; if (!PATH.line) PATH.state = 'fail'; } }).finally(() => { clearTimeout(late); if (job === own) { job = null; then(); } });
  return true;
}
