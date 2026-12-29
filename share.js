// Turns the map on screen into a picture to send: the chart, the ship and the X, with a frame, a title and the map credit.
const INK = '#2d1a0c', PAPER = '#ecd7a5', CREDIT = '© OpenStreetMap contributors, OpenMapTiles, OpenFreeMap';
const GRAIN = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0125 .02" numOctaves="5" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .36 0 0 0 0 .2 0 0 0 0 .06 1 0 0 0 -.36"/></filter><rect width="400" height="400" filter="url(#f)"/></svg>`;
const load = async (svg, size) => {
  const i = new Image();
  i.src = 'data:image/svg+xml,' + encodeURIComponent(size ? svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" `) : svg);
  await i.decode(); return i;
};
// The map's drawing can only be read in the moment it is painted.
const paint = map => new Promise(done => {
  map.once('render', () => {
    const from = map.getCanvas(), c = document.createElement('canvas'); c.width = from.width; c.height = from.height;
    c.getContext('2d').drawImage(from, 0, 0); done(c);
  });
  map.triggerRepaint();
});

// ship and start = {at, art}, goal = [lon, lat], title and line = text under the map.
export async function picture(map, {ship, start, goal, title, line}) {
  const [grain, cross, rose] = await Promise.all([load(GRAIN), load(SHIP.cross, 176), load(SHIP.rose, 256), document.fonts.load('30px Pirata'), document.fonts.load('17px Fell')]);
  const spot = a => a && map.project(a), at = spot(ship?.at), x = spot(goal), a = spot(start?.at), turn = -map.getBearing() * Math.PI / 180;
  const sea = await paint(map), W = map.getContainer().clientWidth, H = map.getContainer().clientHeight, k = sea.width / W;
  const foot = line ? 88 : 66, T = H + foot, cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = sea.width; cv.height = Math.round(T * k);
  c.fillStyle = PAPER; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(sea, 0, 0); c.scale(k, k);
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
  if (a) { const h = 40 * start.art.height / start.art.width; c.drawImage(start.art, a.x - 20, a.y - h / 2, 40, h); }
  if (x) c.drawImage(cross, x.x - 22, x.y - 22, 44, 44);
  if (at) { const h = 56 * ship.art.height / ship.art.width; c.drawImage(ship.art, at.x - 28, at.y - h + 5, 56, h); }
  c.translate(W - 52, 54); c.beginPath(); c.arc(0, 0, 36, 0, 7); c.fillStyle = PAPER; c.globalAlpha = .75; c.fill(); c.globalAlpha = 1;
  c.rotate(turn); c.drawImage(rose, -32, -32, 64, 64); c.restore();

  c.fillStyle = c.createPattern(grain, 'repeat'); c.fillRect(0, 0, W, T);
  c.save(); c.scale(W / 2, T / 2); const g = c.createRadialGradient(1, 1, .7, 1, 1, 1.6); g.addColorStop(0, '#6b3f1400'); g.addColorStop(1, '#6b3f1488'); c.fillStyle = g; c.fillRect(0, 0, 2, 2); c.restore();
  // Ruled border in alternating bars, as on screen.
  c.strokeStyle = PAPER; c.lineWidth = 11; c.strokeRect(5.5, 5.5, W - 11, T - 11);
  c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(3.75, 3.75, W - 7.5, T - 7.5); c.strokeRect(10.25, 10.25, W - 20.5, T - 20.5);
  c.lineWidth = 5; c.setLineDash([24, 24]); c.strokeRect(7, 7, W - 14, T - 14); c.setLineDash([]);
  c.lineWidth = 2.5; c.beginPath(); c.moveTo(10, H); c.lineTo(W - 10, H); c.stroke();
  c.lineWidth = 1; c.beginPath(); c.moveTo(10, H + 4); c.lineTo(W - 10, H + 4); c.stroke();

  const write = (t, size, font, y) => {
    c.font = `${size}px ${font}`; const wide = c.measureText(t).width, room = W - 44;
    if (wide > room) { size = Math.max(size * .62, size * room / wide); c.font = `${size}px ${font}`; while (c.measureText(t).width > room) t = t.replace(/.…?$/u, '…'); }
    c.fillText(t, W / 2, y);
  };
  c.fillStyle = INK; c.textAlign = 'center';
  write(title, 30, 'Pirata, Fell, serif', H + 33); if (line) write(line, 17, 'Fell, serif', H + 54);
  write(CREDIT, 10.5, 'Roboto, system-ui, sans-serif', T - 17);
  const blob = await new Promise(done => cv.toBlob(done, 'image/jpeg', .92));
  return new File([blob], 'treasure-map.jpg', {type: 'image/jpeg'});
}
