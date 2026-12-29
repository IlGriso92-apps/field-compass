// The marked X. Shared by the compass and the map, and kept on this phone.
const QUEST = {
  at: null, name: '', found: false,
  set(p, name = '') { this.at = p; this.name = p ? name : ''; this.found = false; try { if (p) { localStorage.fieldGoal = JSON.stringify(p); localStorage.fieldGoalName = this.name; } else { delete localStorage.fieldGoal; delete localStorage.fieldGoalName; } } catch {} dispatchEvent(new Event('quest')); },
  // Where the voyage starts. null = wherever the user is.
  from: null, fromName: '',
  setFrom(p, name = '') { this.from = p; this.fromName = p ? name : ''; try { if (p) localStorage.fieldFrom = JSON.stringify({p, name}); else delete localStorage.fieldFrom; } catch {} },
  // Called with each new position. Arriving buzzes once; leaving again brings the course back.
  check(p) {
    if (!this.at) return;
    const d = GEO.dist([p.longitude, p.latitude], this.at);
    if (!this.found && p.accuracy < 60 && d < Math.max(15, p.accuracy)) { this.found = true; navigator.vibrate?.([200, 100, 200]); }
    else if (this.found && d > 80) this.found = false;
  },
  // Distance, direction from true north, and wording. facing is also from true north, or null.
  way(p, facing) {
    const here = [p.longitude, p.latitude], metres = GEO.dist(here, this.at), bearing = GEO.bearing(here, this.at);
    let turn = '';
    if (facing !== null) { const t = (bearing - facing + 540) % 360 - 180; turn = Math.abs(t) < 12 ? ', dead ahead' : Math.abs(t) > 150 ? ', behind you' : t > 0 ? ', to your right' : ', to your left'; }
    return {metres, bearing, turn};
  },
};
try { const p = JSON.parse(localStorage.fieldGoal || 'null'); if (Array.isArray(p) && p.every(Number.isFinite)) { QUEST.at = p; QUEST.name = localStorage.fieldGoalName || ''; } } catch {}
try { const {p, name} = JSON.parse(localStorage.fieldFrom || '{}'); if (Array.isArray(p) && p.every(Number.isFinite)) { QUEST.from = p; QUEST.fromName = String(name || ''); } } catch {}
