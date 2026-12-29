// A voyage packed into a link. It sits after the #, a part browsers never send to the website.
const spot = p => p[1].toFixed(5) + ',' + p[0].toFixed(5), trim = s => (s || '').trim().slice(0, 80);
export function pack({to, name, from, fromName, by}) {
  const out = ['to=' + spot(to)], add = (k, v) => { if (v) out.push(k + '=' + encodeURIComponent(trim(v)).replace(/%20/g, '+').replace(/[!'()*~]/g, c => '%' + c.charCodeAt(0).toString(16))); };
  add('name', name); if (from) { out.push('from=' + spot(from)); add('start', fromName); } if (by) out.push('by=' + by);
  return new URL('./', location.href).href + '#' + out.join('&');
}
// Returns null unless the link holds a real place.
export function unpack(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const read = k => { const m = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(q.get(k) || ''); return m && Math.abs(m[1]) <= 90 && Math.abs(m[2]) <= 180 ? [+m[2], +m[1]] : null; };
  const to = read('to'); if (!to) return null;
  const from = read('from'), by = q.get('by');
  return {to, name: trim(q.get('name')), from, fromName: from ? trim(q.get('start')) : '', by: by === 'car' || by === 'foot' ? by : null};
}
