// A pen. Everything drawn on the Ship map goes through here: each stroke wavers a little,
// swells and thins, and lifts at the ends, so nothing looks printed.
// The same seed always gives the same drawing.
const NS = 'http://www.w3.org/2000/svg';
export const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// Smooth waver. With a period it repeats exactly, for patterns that must join up.
function waver(r, period) {
  const w = [[1, 1], [2.3, .6], [5.1, .35]].map(([f, a]) => [period ? Math.max(1, Math.round(f * period / 90)) / period : f / 90, a, r() * 7]);
  return t => w.reduce((s, [f, a, p]) => s + a * Math.sin(t * f * 6.2832 + p), 0) / 1.5;
}
function trace(d) {
  const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d);
  const L = e.getTotalLength(), n = Math.max(2, Math.ceil(L / 1.6)), out = [];
  for (let i = 0; i <= n; i++) { const p = e.getPointAtLength(L * i / n); out.push([p.x, p.y]); }
  return out;
}
class Pen {
  constructor(x, c, seed) { this.x = x; this.c = c; this.r = random(seed); x.lineCap = x.lineJoin = 'round'; }
  // d = SVG path or list of points. fill = colour laid under the stroke.
  line(d, w = 1.3, {fill, rough = .7, ends = true, alpha = 1} = {}) {
    const x = this.x, a = typeof d === 'string' ? trace(d) : d, u = waver(this.r), v = waver(this.r), t = waver(this.r), n = a.length - 1;
    const p = a.map(([px, py], i) => [px + u(i * 4) * rough, py + v(i * 4) * rough]);
    if (fill) { x.fillStyle = fill === true ? this.c.land : fill; x.beginPath(); p.forEach(q => x.lineTo(...q)); x.fill(); }
    if (!w) return;
    x.strokeStyle = this.c.ink; x.globalAlpha = alpha;
    for (let i = 0; i < n; i++) {
      const lift = ends ? Math.min(1, .35 + Math.min(i, n - i) / 5) : 1;
      x.lineWidth = Math.max(.35, w * lift * (1 + .38 * t(i * 5))); x.beginPath(); x.moveTo(...p[i]); x.lineTo(...p[i + 1]); x.stroke();
    }
    x.globalAlpha = 1;
  }
  edge(d) { const x = this.x; x.strokeStyle = this.c.land; x.lineWidth = 7; x.stroke(new Path2D(d)); }
  dot(px, py, r) { this.x.fillStyle = this.c.ink; this.x.beginPath(); this.x.arc(px, py, r, 0, 7); this.x.fill(); }
  // Tapering body along a curve: tentacles, necks and coils. marks = 'suckers' or 'scales'.
  limb(d, w0, w1, marks) {
    const a = trace(d), n = a.length - 1, side = s => a.map(([px, py], i) => {
      const [ax, ay] = a[Math.max(0, i - 1)], [bx, by] = a[Math.min(n, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, w = (w0 + (w1 - w0) * i / n) / 2 * s;
      return [px - (by - ay) / l * w, py + (bx - ax) / l * w];
    });
    const A = side(1), B = side(-1);
    this.line([...A, ...B.slice().reverse()], 0, {fill: true, rough: 0});
    this.line(A, 1.5, {rough: .4}); this.line(B, 1.2, {rough: .4});
    for (let i = 3; i < n * .9; i += marks === 'suckers' ? 4 : 3) {
      const w = w0 + (w1 - w0) * i / n, k = marks === 'suckers' ? .27 : .1, q = [a[i][0] + (B[i][0] - a[i][0]) * 2 * k, a[i][1] + (B[i][1] - a[i][1]) * 2 * k];
      this.x.strokeStyle = this.c.ink; this.x.lineWidth = .7; this.x.beginPath();
      if (marks === 'suckers') this.x.arc(...q, Math.max(.5, w * .13), 0, 7);
      else { const m = a[i], e = A[i]; this.x.moveTo(...e); this.x.quadraticCurveTo((m[0] + e[0]) / 2 + (this.r() - .5) * 2, (m[1] + e[1]) / 2 + 1.5, ...q); }
      this.x.stroke();
    }
  }
  waves(px, py, w, rows = 2) {
    for (let j = 0; j < rows; j++) { let d = `M${px + j * 7} ${py + j * 5}`; for (let i = 0; i < (w - j * 14) / 12 - 1; i++) d += `q3-4 6-1q3 3 6 0`; this.line(d, .9, {rough: .5}); }
  }
}

// Drawings: [width, height, draw]. Sea creatures face left; the map mirrors some of them.
const mountain = (kind) => [72, 56, (p, r, n) => {
  const j = n => (r() - .5) * n, tx = [35, 28, 40][n] + j(5), snow = kind === 'snow' || kind === 'volcano', ty = kind === 'hill' ? 28 + j(6) : snow ? 13 : [10, 17, 13][n] + j(3);
  if (kind === 'hill') {
    p.line(`M6 50C14 ${40 + j(4)} 20 ${ty} ${tx} ${ty}C46 ${ty} 54 40 66 50`, 1.6, {fill: true});
    for (let i = 0; i < 6; i++) p.line(`M${tx + 6 + i * 4.4} ${ty + 3 + i * 2.6}q4 5 ${5 + j(2)} ${11 - i}`, .9);
    return;
  }
  // Sometimes a second summit on the left. Then a lower shoulder behind, then the peak.
  if (n === 2) { p.line(`M2 50Q10 40 13 ${32 + j(4)}L19 ${23 + j(3)}Q26 34 34 50`, 1.3, {fill: true}); for (let i = 0; i < 4; i++) p.line(`M${20 + i * 2.6} ${28 + i * 4}l3 7`, .8); }
  p.line(`M${44 + j(4)} 50L${55 + j(3)} ${31 + j(4)}Q61 40 70 50`, 1.2, {fill: true});
  for (let i = 0; i < 3; i++) p.line(`M${57 + i * 3.4} ${36 + i * 4}l2.4 ${10 - i * 2.6}`, .8);
  const top = kind === 'volcano' ? `L${tx - 6} ${ty + 2}Q${tx - 2} ${ty + 5} ${tx} ${ty + 3}T${tx + 7} ${ty + 2}` : `L${tx} ${ty}`;
  p.line(`M${tx - 31} 51C${tx - 25} 44 ${tx - 21} ${38 + j(4)} ${tx - 17} ${33 + j(3)}Q${tx - 11} ${27 + j(3)} ${tx - 8} ${22 + j(2)}${top}Q${tx + 8} ${24 + j(3)} ${tx + 12} ${29 + j(3)}T${tx + 21} ${41 + j(3)}Q${tx + 25} 46 ${tx + 29} 51`, 1.8, {fill: true});
  // Ridge, then shade on the right-hand side.
  p.line(`M${tx + 1} ${ty + 4}Q${tx - 3} ${ty + 11} ${tx + 2} ${ty + 17}T${tx - 1} ${ty + 31}`, 1.1);
  for (let i = 0; i < 9; i++) { const y = ty + 7 + i * 3.4, x0 = tx + 3 + i * 1.1; p.line(`M${x0} ${y}l${2.4 + i * 1.15 + j(1.5)} ${5 + i * .5 + j(2)}`, .95); }
  for (let i = 0; i < 3; i++) p.line(`M${tx - 8 - i * 5} ${ty + 17 + i * 6}q-2 4 -5 ${6 + j(2)}`, .75);
  if (snow) p.line(`M${tx - 10} ${ty + 13}l4-3 2 5 4-6 3 7 4-5 4 4`, 1.05, {rough: .4});
  if (kind === 'volcano') { p.line(`M${tx} ${ty + 1}C${tx - 5} ${ty - 3} ${tx + 5} ${ty - 5} ${tx + 1} ${ty - 9}`, 1.1); p.line(`M${tx + 3} ${ty}C${tx + 1} ${ty - 5} ${tx + 11} ${ty - 5} ${tx + 8} ${ty - 10}C${tx + 6} ${ty - 14} ${tx + 14} ${ty - 14} ${tx + 17} ${ty - 11}`, 1); }
}];
const oneFish = (p, x, y, s, r) => {
  const q = d => d.replace(/([MCLQ ,]|^)(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, c, a, b) => `${c}${x + a * s} ${y + b * s}`);
  p.line(q('M22 9 C27 2 35 3 38 11'), 1.1, {fill: true, rough: .4});
  p.line(q('M5 17 C14 6 32 5 45 16 L57 6 C53 13 53 21 57 29 L45 19 C32 29 14 28 5 17'), 1.4, {fill: true, rough: .5});
  p.line(q('M17 10 C21 14 21 20 17 25'), 1, {rough: .3}); p.line(q('M5 17 L11 18.5'), .9, {rough: .2}); p.dot(x + 11.5 * s, y + 14 * s, 1.35 * s ** .5);
  if (s > .7) for (let i = 0; i < 4; i++) for (let k = 0; k < (i > 2 ? 1 : 2); k++) p.line(q(`M${24 + i * 5} ${11.5 + k * 6 + i * .7} C${27 + i * 5} ${13 + k * 6 + i * .5} ${27 + i * 5} ${15 + k * 6} ${24 + i * 5} ${16.5 + k * 5.5}`), .75, {rough: .2});
  p.line(q('M25 26 L31 32 L34 24'), 1, {rough: .3}); for (let i = 0; i < 3; i++) p.line(q(`M${49 + i} ${15 + i * 2} L${54} ${11 + i * 6}`), .7, {rough: .2});
};
const house = (p, x, y, w, h) => { p.line(`M${x} ${y}V${y - h}H${x + w}V${y}Z`, 1.1, {fill: true, rough: .4}); p.line(`M${x - 1.5} ${y - h}L${x + w / 2} ${y - h - w * .6}L${x + w + 1.5} ${y - h}Z`, 1.2, {fill: true, rough: .4}); p.line(`M${x + w * .45} ${y}v-${h * .5}`, 1.3); };
const tree = (p, x, y, s, r) => {
  if (r() < .45) { p.line(`M${x} ${y}v${-4 * s}`, 1.2); p.line(`M${x} ${y - 15 * s}L${x - 4.4 * s} ${y - 3.5 * s}L${x + 4.4 * s} ${y - 3.5 * s}Z`, 1, {fill: true, rough: .5}); p.line(`M${x + .6 * s} ${y - 10 * s}l${1.8 * s} ${5.5 * s}`, .8); }
  else { p.line(`M${x} ${y}v${-5 * s}`, 1.3); p.line(`M${x - 4 * s} ${y - 5 * s}c${-3 * s}${-3 * s} ${-1 * s}${-7 * s} ${2 * s}${-6 * s}c0 ${-4 * s} ${6 * s} ${-4 * s} ${6 * s} 0c${4 * s} 0 ${3 * s} ${5 * s} 0 ${6 * s}c${-3 * s} ${2 * s} ${-6 * s} ${1 * s} ${-8 * s} 0`, 1, {fill: true, rough: .5}); p.line(`M${x + 1 * s} ${y - 6 * s}q${2.4 * s} ${-1 * s} ${2.6 * s} ${-3.4 * s}`, .8); }
};
export const ART = {
  peak: mountain('peak'), snow: mountain('snow'), volcano: mountain('volcano'), hill: mountain('hill'),
  fish: [64, 40, (p, r) => { oneFish(p, 3, 3, 1, r); }],
  shoal: [78, 56, (p, r) => { oneFish(p, 4, 2, .5, r); oneFish(p, 40, 12, .56, r); oneFish(p, 12, 30, .56, r); }],
  dolphin: [84, 60, p => {
    p.line('M38 14Q46 4 54 7Q50 12 52 18', 1.2, {fill: true});
    p.line('M6 40C10 34 14 32 17 28C26 12 50 8 63 26C68 34 69 40 70 47L79 52Q72 52 67 57Q66 50 62 46C56 34 46 30 36 32C28 34 22 40 16 41Q10 42 6 40Z', 1.6, {fill: true});
    p.line('M12 39Q18 38 22 34', .9); p.dot(22, 29.5, 1.3); p.line('M32 32Q32 42 40 44Q38 36 42 31', 1.1, {fill: true});
    for (let i = 0; i < 6; i++) p.line(`M${40 + i * 4} ${16 + i * i * .35}q3 5 3 9`, .7);
    p.waves(2, 54, 34, 1); p.waves(50, 57, 28, 1);
  }],
  whale: [140, 92, p => {
    p.line('M38 34C40 22 34 12 22 12', 1.1); p.line('M40 34C41 20 48 12 60 13', 1.1); p.line('M39 34C38 24 40 16 39 6', 1.1); for (const [a, b] of [[17, 16], [20, 21], [63, 17], [60, 22], [34, 6], [45, 5]]) p.dot(a, b, .9);
    p.line('M10 74C4 48 26 34 56 36C82 38 94 54 110 48C118 44 118 36 112 30Q102 26 98 17Q110 15 117 24Q120 12 133 10Q134 24 125 31C130 52 116 72 98 76', 1.8, {fill: true});
    p.line('M9 62Q24 68 40 56', 1.2); p.line('M34 47q4-4 8 0q-4 3-8 0', 1); p.dot(38, 47, 1.4); p.line('M31 43q6-5 13-1', 1);
    p.line('M50 64Q52 80 66 82Q62 72 64 62', 1.3, {fill: true});
    for (let i = 0; i < 6; i++) p.line(`M${13 + i * 5} ${69 - i * .6}l${2} 6`, .9);
    for (let i = 0; i < 9; i++) p.line(`M${58 + i * 5} ${42 + i * 1.6 - (i > 6 ? (i - 6) * 1.5 : 0)}q4 6 2 ${14 - i * .4}`, .75);
    p.waves(2, 77, 134, 3);
  }],
  serpent: [184, 112, p => {
    p.limb('M148 90C146 70 158 66 160 54C161 46 168 42 176 42', 13, 3, 'scales'); p.line('M176 42Q172 33 179 30Q180 36 183 39Q178 42 180 48Q176 47 176 42', 1.2, {fill: true});
    p.limb('M108 92C106 58 140 56 138 92', 17, 14, 'scales'); p.limb('M62 92C58 44 104 44 100 92', 20, 17, 'scales');
    for (const [x, y] of [[70, 50], [78, 45], [87, 46], [114, 60], [122, 56], [131, 60]]) p.line(`M${x - 3} ${y + 2}L${x} ${y - 7}L${x + 4} ${y + 1}`, 1.1, {fill: true, rough: .3});
    p.limb('M46 94C52 74 40 64 38 48C36 36 40 28 48 26', 21, 15, 'scales');
    for (const [x, y] of [[50, 74], [47, 62], [46, 51]]) p.line(`M${x} ${y - 4}L${x + 9} ${y - 3}L${x + 1} ${y + 4}`, 1.1, {fill: true, rough: .3});
    p.line('M56 28Q62 16 54 8Q48 12 46 15', 1.3, {fill: true});
    p.line('M58 32C60 20 48 12 38 15C30 17 26 22 16 22C8 22 5 27 8 31L24 33L10 37Q12 43 22 42C34 42 46 46 54 40Z', 1.7, {fill: true});
    for (let i = 0; i < 4; i++) p.line(`M${12 + i * 4} 31.5l1.4 3.4 1.4-3.2`, .9, {rough: .2}); p.line('M9 34Q0 33 2 40M3 36Q-1 36 1 32', 1);
    p.line('M34 23q5-5 9 0q-4 4-9 0', 1.1, {fill: true}); p.dot(38.5, 22.6, 1.6); p.line('M31 19q6-5 14-1', 1.4); p.dot(13, 26, 1);
    p.waves(26, 94, 40, 2); p.waves(56, 95, 56, 3); p.waves(104, 95, 44, 2); p.waves(140, 94, 32, 2);
  }],
  kraken: [176, 140, p => {
    p.limb('M62 112C36 104 26 84 34 62C40 46 26 36 16 46C10 54 18 62 24 56', 19, 3, 'suckers');
    p.limb('M116 112C144 104 154 84 144 64C136 48 150 34 160 46C166 56 156 62 152 55', 19, 3, 'suckers');
    p.limb('M50 116C24 116 8 106 6 88C5 78 14 74 18 82', 14, 3, 'suckers'); p.limb('M128 116C152 118 170 108 170 92C170 82 162 78 158 86', 14, 3, 'suckers');
    p.line('M58 106C66 88 50 72 52 48C54 24 72 8 90 6C108 10 126 26 127 48C128 72 112 88 122 106Z', 2, {fill: true});
    p.line('M64 70q10-11 20 0q-10 9-20 0', 1.4, {fill: true}); p.line('M96 70q10-11 20 0q-10 9-20 0', 1.4, {fill: true}); p.dot(75, 70, 3.2); p.dot(105, 70, 3.2);
    p.line('M61 61Q72 55 85 64', 1.9); p.line('M119 61Q108 55 95 64', 1.9);
    for (let i = 0; i < 9; i++) p.line(`M${108 + i * 1.7} ${20 + i * 4.4}q4 5 ${5 - i * .2} 11`, .8); for (const [x, y, s] of [[76, 30, 3], [90, 22, 4], [88, 40, 2.6], [70, 44, 2], [103, 36, 2.4]]) p.line(`M${x - s} ${y}a${s} ${s} 0 1 0 ${s * 2} 0a${s} ${s} 0 1 0 ${-s * 2} 0`, .8, {rough: .3});
    p.limb('M80 104C74 118 58 116 54 126', 13, 5, 'suckers'); p.limb('M100 104C106 118 122 116 126 126', 13, 5, 'suckers'); p.limb('M90 102C88 114 92 118 90 130', 13, 7, 'suckers');
    p.waves(10, 120, 60, 2); p.waves(104, 121, 62, 2); p.waves(48, 129, 84, 2);
  }],
  town: [30, 24, (p, r) => { house(p, 4, 21, 7, 6); house(p, 18, 22, 8, 7); house(p, 11, 22, 7, 9); }],
  city: [50, 40, p => {
    house(p, 4, 35, 9, 9); house(p, 36, 35, 9, 8); p.line('M20 36V13H29V36Z', 1.3, {fill: true}); p.line('M18.5 13L24.5 2L30.5 13Z', 1.3, {fill: true}); p.line('M24.5 18v4', 1.6); p.line('M24.5 36v-6', 2);
    house(p, 12, 36, 9, 13); house(p, 28, 36, 9, 14); p.line('M2 37Q24 34 48 37.5', 1.1);
  }],
  // The user's marker: a tall ship in black ink. It stays upright; the middle of its waterline is the spot.
  tallship: [84, 76, p => {
    const ink = p.c.ink, hull = 'M10 58Q15 61 22 61H58Q66 60 74 54L72 60Q69 68 62 69.5H25Q16 68 10 58Z';
    // [mast x, top, sails as [half width, top, bottom]]
    const masts = [[24, 14, [[6.5, 19, 28], [8.5, 30, 41], [10, 43, 55]]], [42, 5, [[7, 11, 21], [9.5, 23, 36], [11.5, 38, 54]]], [59, 16, [[5.5, 21, 30], [7.5, 32, 42], [8.5, 44, 53]]]];
    // Sails swell towards the bow, on the left.
    const sail = (x, [w, a, b]) => `M${x - w + 1} ${a}Q${x} ${a + 1.6} ${x + w - 1} ${a}Q${x + w - 2.5} ${(a + b) / 2} ${x + w} ${b}Q${x} ${b - 3.4} ${x - w} ${b}Q${x - w - 3.5} ${(a + b) / 2} ${x - w + 1} ${a}Z`;
    const jibs = ['M12 36L3 54L13 53Z', 'M15 28L11.5 35L14.5 51Z'], all = masts.flatMap(([x, , l]) => l.map(k => sail(x, k)));
    p.edge([hull, ...all, ...jibs, 'M12 59L1 53', ...masts.map(([x, t]) => `M${x} 60V${t - 4}`)].join(''));
    // Paper behind the rigging keeps the streets from showing through.
    p.x.fillStyle = p.c.land; p.x.fill(new Path2D('M3 54L24 12L42 3L59 14L70 54L60 62H12Z'));
    p.line('M13 60L1 53', 1.7, {rough: .2});
    for (const [x, t] of masts) { p.line(`M${x} 60V${t - 3}`, 1.5, {rough: .2}); p.line(`M${x} ${t - 3}Q${x + 5} ${t - 6} ${x + 9} ${t - 3}Q${x + 6} ${t - 1} ${x} ${t}Z`, .5, {fill: ink, rough: .2}); }
    for (const d of ['M24 12L2 53', 'M42 4L24 14', 'M59 14L42 5', 'M59 14L72 54']) p.line(d, .6, {rough: .15});
    for (const d of [...jibs, ...all]) p.line(d, .6, {fill: ink, rough: .25});
    p.line(hull, 1, {fill: ink, rough: .3});
    p.line('M4 71.5q4-3.5 8 0t8 0 8 0 8 0 8 0 8 0 8 0 8 0 8 0', 1.1, {rough: .3});
  }],
  // The chosen start of a voyage.
  anchor: [40, 46, p => {
    const ring = 'M20 4.5a3.6 3.6 0 1 0 .1 0Z', body = 'M20 12V39', stock = 'M11 17H29', arms = 'M5 27Q7 39 20 41Q33 39 35 27', flukes = ['M5 23L2.5 32.5L11 30Z', 'M35 23L37.5 32.5L29 30Z'];
    p.edge([ring, body, stock, arms, ...flukes].join(''));
    p.line(ring, 2, {rough: .2}); p.line(body, 3.4, {rough: .25}); p.line(stock, 3, {rough: .25}); p.line(arms, 3.4, {rough: .25});
    for (const d of flukes) p.line(d, 1, {fill: p.c.ink, rough: .2});
  }],
  spot: [10, 10, p => p.line('M3 5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0', 1.1, {fill: true, rough: .3})],
};
// Repeating textures: [size, draw]. Marks keep clear of the edges so tiles join invisibly.
const scatter = (r, size, gap, pad, f) => { const n = Math.floor(size / gap); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) f(Math.min(size - pad, Math.max(pad, (k + .5 + (i % 2 ? .25 : -.25) + (r() - .5) * .5) * size / n)), Math.min(size - pad, Math.max(pad, (i + .5 + (r() - .5) * .5) * size / n))); };
const TILE = {
  waves: [240, (p, r) => scatter(r, 240, 48, 22, (x, y) => { if (r() < .8) p.waves(x - 18, y, r() < .5 ? 26 : 38, r() < .25 ? 2 : 1); })],
  trees: [220, (p, r) => scatter(r, 220, 25, 14, (x, y) => tree(p, x, y + 9, .85 + r() * .3, r))],
  copse: [180, (p, r) => scatter(r, 180, 18, 9, (x, y) => tree(p, x, y + 5, .5 + r() * .15, r))],
  tufts: [180, (p, r) => scatter(r, 180, 45, 12, (x, y) => { for (const d of [-3.5, -.5, 3]) p.line(`M${x} ${y}q${d * .3}-4 ${d}-${6 + r() * 2}`, .8, {rough: .3}); })],
  dots: [120, (p, r) => scatter(r, 120, 13, 3, (x, y) => p.dot(x, y, .5 + r() * .35))],
  // Pen shading. Strokes run off one edge and come back on the opposite one.
  hatch: [96, (p, r) => { for (let i = 0; i < 16; i++) { const o = i * 6 + (r() - .5) * 1.6, w = .6 + r() * .35, s = r() * 1e6 | 0; for (const k of [-96, 0]) { p.r = random(s); p.line(`M${o + k} 97L${o + k + 98}-1`, w, {rough: .5, ends: false, alpha: .75}); } } }],
};
// Strokes for lines on the map: [height of the band the pen wanders in, thickness, waver, pen lifts]
const STROKE = {pen: [7, 1.25, 1.1], fine: [6, .8, 1], bold: [8, 2.1, 1.1], ripple: [6, .85, 1.1, 5], path: [6, 1.2, .8, 24], border: [8, 1.6, .7, 12], river: [8, 1.7, 1.4], route: [9, 3.6, .8, 13], rail: [12, 1, .5]};
export const band = id => STROKE[id][0];
// Textures are kept at 2x to save memory; drawings are sharper.
export const ratio = id => id.startsWith('tile') ? 2 : 3;
export function drawInk(id, c) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d', {willReadFrequently: true}), size = (w, h) => { const k = ratio(id); cv.width = w * k; cv.height = h * k; x.scale(k, k); };
  const [kind, name, n = '0', flip] = id.split(':'), seed = hash(kind + name + n), r = random(seed);
  if (kind === 'art' && ART[name]) { const [w, h, f] = ART[name]; size(w, h); if (flip) { x.translate(w, 0); x.scale(-1, 1); } f(new Pen(x, c, seed), r, +n || 0); }
  else if (kind === 'tile' && TILE[name]) { const [w, f] = TILE[name]; size(w, w); f(new Pen(x, c, seed), r); }
  else if (kind === 'line' && STROKE[name]) {
    const [h, w, amp, lifts] = STROKE[name], W = 360; size(W, h);
    const u = waver(r, W), t = waver(r, W); x.strokeStyle = name === 'route' ? c.mark : c.ink; x.lineCap = 'round';
    const gaps = lifts ? Array.from({length: lifts}, (_, i) => [(i + .5) * W / lifts, name === 'path' || name === 'route' || name === 'border' ? W / lifts * .2 : 4 + r() * 10]) : [];
    for (let i = -3; i < W + 3; i += 1) {
      if (gaps.some(([g, s]) => Math.abs(i - g) < s)) continue;
      x.lineWidth = Math.max(.4, w * (1 + .35 * t(i * 1))); x.beginPath(); x.moveTo(i, h / 2 + u(i) * amp); x.lineTo(i + 1, h / 2 + u(i + 1) * amp); x.stroke();
    }
    if (name === 'rail') for (let i = 6; i < W; i += 12) { x.lineWidth = 1; x.beginPath(); x.moveTo(i + (r() - .5) * 2, h / 2 - 4 - r()); x.lineTo(i + (r() - .5) * 2, h / 2 + 4 + r()); x.stroke(); }
  } else return null;
  return x.getImageData(0, 0, cv.width, cv.height);
}
