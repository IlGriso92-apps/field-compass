// Fills open water with creatures. The world is cut into cells for each zoom step; a cell's number
// decides what lives there, so a creature stays put while the map moves and returns after a reload.
import {hash, random} from './ink.js';
const SIZE = 512, X = (lon, W) => (lon + 180) / 360 * W, Y = (lat, W) => { const s = Math.sin(lat * Math.PI / 180); return (.5 - Math.log((1 + s) / (1 - s)) / 4 / Math.PI) * W; };
const LON = (x, W) => x / W * 360 - 180, LAT = (y, W) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / W))) * 180 / Math.PI;
// [drawing, clear water needed around it in pixels, and in metres on the ground]
const BIG = [['kraken', 84, 2500], ['serpent', 86, 2500], ['whale', 70, 1200]], SMALL = [['dolphin', 46, 500], ['shoal', 38, 0], ['fish', 32, 0]];
const known = new Map();
export function creatures(map) {
  const Z = Math.floor(map.getZoom()), W = SIZE * 2 ** Z, b = map.getBounds(), {clientWidth: w, clientHeight: h} = map.getContainer(), out = [], big = [];
  const water = (x, y) => { const p = map.project([LON(x, W), LAT(y, W)]); const wet = map.queryRenderedFeatures([p.x, p.y], {layers: ['sea']}).some(f => /ocean|lake|river|dock/.test(f.properties.class)); return wet || (p.x >= 0 && p.y >= 0 && p.x <= w && p.y <= h ? false : null); };
  // True, false, or null when part of the area is off screen and can't be judged yet.
  const clear = (x, y, r) => { let unsure = false; for (const k of [0, .55, 1]) for (let i = 0; i < (k ? 10 : 1); i++) { const v = water(x + Math.cos(i * .628) * r * k, y + Math.sin(i * .628) * r * k); if (v === false) return false; if (v === null) unsure = true; } return unsure ? null : true; };
  const pass = (step, kinds, chance, keep) => {
    const x0 = Math.floor(X(b.getWest(), W) / step), x1 = Math.floor(X(b.getEast(), W) / step), y0 = Math.floor(Y(Math.min(85, b.getNorth()), W) / step), y1 = Math.floor(Y(Math.max(-85, b.getSouth()), W) / step);
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
      const key = `${Z}/${step}/${i}/${j}`; let f = known.get(key);
      if (f === undefined) {
        const r = random(hash(key)), x = (i + .3 + r() * .4) * step, y = (j + .3 + r() * .4) * step, luck = r(), first = Math.floor(r() * kinds.length), flip = r() < .5, v = Math.floor(r() * 3);
        const metres = 40075016 * Math.cos(LAT(y, W) * Math.PI / 180) / W; f = null;
        // Try this cell's own creature, then smaller ones that fit.
        if (luck < chance) for (let k = first; k < kinds.length; k++) {
          const [n, px, m] = kinds[k]; if (px * metres < m) continue;
          const c = clear(x, y, px); if (c === null) { f = undefined; break; }
          if (c) { f = {x, y, px, feature: {type: 'Feature', properties: {img: `art:${n}:${v}${flip ? ':m' : ''}`, size: .85 + r() * .2}, geometry: {type: 'Point', coordinates: [LON(x, W), LAT(y, W)]}}}; break; }
        }
        if (f === undefined) continue;
        known.set(key, f);
      }
      if (f && keep(f)) out.push(f.feature);
    }
  };
  if (known.size > 6000) known.clear();
  pass(330, BIG, 1, f => big.push(f));
  pass(140, SMALL, .7, f => big.every(g => Math.hypot(g.x - f.x, g.y - f.y) > g.px + f.px));
  return out;
}
