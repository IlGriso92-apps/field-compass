// Finds landmarks and addresses by name with Photon (photon.komoot.io, OpenStreetMap data).
// Free shared service: wait for a pause in typing, send one request at a time, remember answers.
const memory = new Map();
let job = null;
const LABEL = {city: 'City', town: 'Town', village: 'Village', suburb: 'District', peak: 'Mountain', volcano: 'Volcano', bus_stop: 'Bus stop', place_of_worship: 'Church or temple', attraction: 'Landmark', museum: 'Museum', viewpoint: 'Viewpoint', residential: 'Street', house: 'Address', yes: ''};
const tidy = s => { const t = LABEL[s] ?? (s || '').replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
// Coordinates typed or pasted, such as "-0.1807, -78.4678".
export function coordinates(text) {
  const m = text.trim().match(/^(-?\d{1,2}(?:\.\d+)?)°?\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)°?$/);
  return m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180 ? {name: '', about: 'Coordinates', at: [+m[2], +m[1]]} : null;
}
// near = [lon, lat]. Rounded to about 1 km before it is sent; it only ranks nearby places first.
export async function seek(text, near) {
  const q = text.trim(), own = coordinates(q);
  if (own) return [own];
  const url = 'https://photon.komoot.io/api/?' + new URLSearchParams({q, limit: 8, lat: near[1].toFixed(2), lon: near[0].toFixed(2), zoom: 12});
  if (memory.has(url)) return memory.get(url);
  job?.abort(); job = new AbortController();
  const late = setTimeout(c => c.abort(new DOMException('Too slow', 'TimeoutError')), 9000, job);
  try {
    const r = await fetch(url, {signal: job.signal});
    if (!r.ok) throw new Error('Search answered ' + r.status);
    const had = new Set(), out = [];
    for (const {properties: p = {}, geometry: g} of (await r.json()).features || []) {
      const name = p.name || [p.street, p.housenumber].filter(Boolean).join(' ');
      if (!name || !Array.isArray(g?.coordinates)) continue;
      const about = [...new Set([tidy(p.osm_value), p.name && p.street, p.city || p.county, p.state, p.country])].filter(s => s && s !== name).slice(0, 4).join(', '), key = name + about;
      if (!had.has(key)) { had.add(key); out.push({name, about, at: g.coordinates.slice(0, 2)}); }
    }
    memory.set(url, out); return out;
  } finally { clearTimeout(late); }
}
