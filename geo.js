// Distance in metres and direction between two points, each [longitude, latitude].
const GEO = {
  dist(a, b) {
    const R = Math.PI / 180, s = Math.sin((b[1] - a[1]) * R / 2), t = Math.sin((b[0] - a[0]) * R / 2);
    return 12742000 * Math.asin(Math.sqrt(s * s + Math.cos(a[1] * R) * Math.cos(b[1] * R) * t * t));
  },
  // Initial compass direction from a to b, from true north.
  bearing(a, b) {
    const R = Math.PI / 180, d = (b[0] - a[0]) * R, y = Math.sin(d) * Math.cos(b[1] * R);
    return (Math.atan2(y, Math.cos(a[1] * R) * Math.sin(b[1] * R) - Math.sin(a[1] * R) * Math.cos(b[1] * R) * Math.cos(d)) / R + 360) % 360;
  },
};
// Earlier versions kept a trail of where the user had been. Remove it from the phone.
try { delete localStorage.fieldTrail; } catch {}
