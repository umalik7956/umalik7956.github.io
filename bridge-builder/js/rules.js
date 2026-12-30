// What may be built where, and how a new member joins the ones already there
(function (root) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./mechanics.js') : root.Mechanics;

  // Height of the ground at x
  function groundAt(level, x) {
    if (x < 0 || x > level.span) return 0;
    const b = level.bed;
    for (let i = 1; i < b.length; i++) if (x <= b[i][0]) {
      const t = (x - b[i - 1][0]) / (b[i][0] - b[i - 1][0]);
      return b[i - 1][1] + t * (b[i][1] - b[i - 1][1]);
    }
    return b[b.length - 1][1];
  }

  const isAnchor = (level, x, y) => level.anchors.some(a => a.x === x && a.y === y);
  const isRoadJoint = (level, x, y) => y === 0 && x >= 0 && x <= level.span && x % level.panel === 0;

  function jointAllowed(level, x, y) {
    if (isAnchor(level, x, y) || isRoadJoint(level, x, y)) return true;
    const a = level.area;
    if (x < a.left || x > a.right || y < a.bottom || y > a.top) return false;
    if (y === 0 && x >= 0 && x <= level.span) return false; // on the road, but not at one of its joints
    return y >= groundAt(level, x);
  }

  // Joints in use: bearings, road joints and the ends of all members
  function joints(level, design) {
    const all = new Map(), add = (x, y) => all.set(M.keyOf(x, y), { x, y });
    level.anchors.forEach(a => add(a.x, a.y));
    for (let x = 0; x <= level.span; x += level.panel) add(x, 0);
    design.forEach(d => { add(d.ax, d.ay); add(d.bx, d.by); });
    return all;
  }

  // True if (x, y) lies on the member, but not at its ends
  function inside(d, x, y) {
    const dx = d.bx - d.ax, dy = d.by - d.ay, px = x - d.ax, py = y - d.ay;
    if (dx * py - dy * px !== 0) return false;
    const t = (px * dx + py * dy) / (dx * dx + dy * dy);
    return t > 0 && t < 1;
  }

  function split(d, points) {
    const along = p => (p.x - d.ax) * (d.bx - d.ax) + (p.y - d.ay) * (d.by - d.ay);
    const stops = [{ x: d.ax, y: d.ay }, ...points.sort((p, q) => along(p) - along(q)), { x: d.bx, y: d.by }];
    return stops.slice(1).map((p, i) => ({ ax: stops[i].x, ay: stops[i].y, bx: p.x, by: p.y, mat: d.mat, size: d.size }));
  }

  const same = (d, e) => (d.ax === e.ax && d.ay === e.ay && d.bx === e.bx && d.by === e.by)
    || (d.ax === e.bx && d.ay === e.by && d.bx === e.ax && d.by === e.ay);

  // Why a member cannot be built, or null if it can. The reason is a name and, for some, the material:
  // text.js has the sentences.
  function problem(level, d) {
    const L = Math.hypot(d.bx - d.ax, d.by - d.ay), m = M.MATERIALS[d.mat];
    if (!L) return ['none'];
    if (!level.materials.includes(d.mat)) return ['material', d.mat];
    for (const [x, y] of [[d.ax, d.ay], [d.bx, d.by]]) if (!jointAllowed(level, x, y)) {
      if (y === 0 && x > 0 && x < level.span) return ['onRoad'];
      return ['place'];
    }
    if (d.ay === 0 && d.by === 0 && Math.min(d.ax, d.bx) >= 0 && Math.max(d.ax, d.bx) <= level.span) return ['road'];
    const n = Math.ceil(L / 0.1);
    for (let i = 1; i < n; i++) {
      const x = d.ax + (d.bx - d.ax) * i / n, y = d.ay + (d.by - d.ay) * i / n;
      if (y < groundAt(level, x) - 1e-6) return ['ground'];
      if (level.clear && x > 0 && x < level.span && y < level.clear.top - 1e-6) return ['clear'];
    }
    if (split(d, onTheWay(level, [], d)).some(p => Math.hypot(p.bx - p.ax, p.by - p.ay) > m.maxLength + 1e-9))
      return ['long', d.mat];
    return null;
  }

  const onTheWay = (level, design, d) => [...joints(level, design).values()].filter(p => inside(d, p.x, p.y));

  // Adds a member. It connects to every joint it passes, and existing members connect to its ends.
  function add(level, design, d) {
    const pieces = split(d, onTheWay(level, design, d));
    for (const p of pieces) { const why = problem(level, p); if (why) return { design, why }; }
    let next = [];
    for (const e of design) {
      const cuts = [[d.ax, d.ay], [d.bx, d.by]].filter(([x, y]) => inside(e, x, y)).map(([x, y]) => ({ x, y }));
      next.push(...(cuts.length ? split(e, cuts) : [e]));
    }
    next = next.filter(e => !pieces.some(p => same(p, e)));
    return { design: [...next, ...pieces], why: null };
  }

  const fixed = (level, x, y) => isAnchor(level, x, y) || isRoadJoint(level, x, y);

  // Moves joints and everything attached to them. pairs: [[joint, new place], ...], all moved at once.
  function move(level, design, pairs) {
    const goes = new Map(pairs.map(([p, q]) => [M.keyOf(p.x, p.y), q]));
    for (const [p, q] of pairs) {
      if (fixed(level, p.x, p.y)) return { design, why: ['fixed'] };
      if (!jointAllowed(level, q.x, q.y)) return { design, why: ['place'] };
    }
    const still = [], moving = [];
    for (const d of design) {
      const a = goes.get(M.keyOf(d.ax, d.ay)), b = goes.get(M.keyOf(d.bx, d.by));
      if (!a && !b) { still.push(d); continue; }
      const e = { ...d, ...(a && { ax: a.x, ay: a.y }), ...(b && { bx: b.x, by: b.y }) };
      // A member that has shrunk to nothing or now lies on the road is no longer needed
      const onRoad = e.ay === 0 && e.by === 0 && Math.min(e.ax, e.bx) >= 0 && Math.max(e.ax, e.bx) <= level.span;
      if ((e.ax !== e.bx || e.ay !== e.by) && !onRoad) moving.push(e);
    }
    let next = still;
    for (const d of moving) {
      const made = add(level, next, d);
      if (made.why) return { design, why: made.why };
      next = made.design;
    }
    return { design: next, why: null };
  }

  const mirrored = (level, d) => ({ ...d, ax: level.span - d.ax, bx: level.span - d.bx });

  const api = { groundAt, isAnchor, isRoadJoint, jointAllowed, joints, inside, same, problem, add, fixed, move, mirrored };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
