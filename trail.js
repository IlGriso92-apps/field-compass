// The path travelled. Recorded while the app is open and kept on this phone only.
// legs = list of unbroken lines; a new leg starts after a gap, so gaps are never drawn as if walked.
const TRAIL = {
  legs: [], metres: 0, last: 0, dirty: false,
  dist(a, b) {
    const R = Math.PI / 180, s = Math.sin((b[1] - a[1]) * R / 2), t = Math.sin((b[0] - a[0]) * R / 2);
    return 12742000 * Math.asin(Math.sqrt(s * s + Math.cos(a[1] * R) * Math.cos(b[1] * R) * t * t));
  },
  // Initial compass direction from a to b, from true north.
  bearing(a, b) {
    const R = Math.PI / 180, d = (b[0] - a[0]) * R, y = Math.sin(d) * Math.cos(b[1] * R);
    return (Math.atan2(y, Math.cos(a[1] * R) * Math.sin(b[1] * R) - Math.sin(a[1] * R) * Math.cos(b[1] * R) * Math.cos(d)) / R + 360) % 360;
  },
  // Returns true when the point was added.
  add(lon, lat, accuracy, speed, time) {
    if (accuracy > 40) return false;
    const p = [+lon.toFixed(5), +lat.toFixed(5)], leg = this.legs.at(-1), q = leg?.at(-1);
    if (q) {
      const d = this.dist(q, p), gap = time - this.last;
      // Standing still, GPS wanders by a few metres. Ignore that, and space points out at speed.
      if (d < Math.max(6, accuracy * .6, (speed || 0) * 2)) { this.last = time; return false; }
      if (gap > 45000 && d > 60) this.legs.push([p]);
      else { leg.push(p); this.metres += d; }
    } else this.legs.push([p]);
    this.last = time; this.dirty = true;
    // Forget the oldest leg or points before the phone's storage limit is reached.
    let n = this.legs.reduce((s, l) => s + l.length, 0);
    while (n > 60000) { const l = this.legs[0]; if (this.legs.length > 1) { n -= l.length; this.legs.shift(); } else { l.splice(0, 5000); n -= 5000; } }
    return true;
  },
  save() {
    if (!this.dirty) return;
    try { localStorage.fieldTrail = JSON.stringify({legs: this.legs, metres: Math.round(this.metres), last: this.last}); this.dirty = false; } catch {}
  },
  clear() { this.legs = []; this.metres = 0; this.last = 0; this.dirty = true; this.save(); },
};
try { const t = JSON.parse(localStorage.fieldTrail || '{}'); if (Array.isArray(t.legs)) Object.assign(TRAIL, {legs: t.legs, metres: t.metres || 0, last: t.last || 0}); } catch {}
setInterval(() => TRAIL.save(), 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden) TRAIL.save(); });
addEventListener('pagehide', () => TRAIL.save());
