// What happens after a bridge has failed. This part is only a picture, not a calculation:
// joints fall as points held together by the bars that are left (Verlet integration).
(function (root) {
  'use strict';
  const R = typeof module !== 'undefined' && module.exports ? require('./rules.js') : root.Rules;

  const STEP = 1 / 240, ROUNDS = 14, WHEEL = 0.5, TOP_SPEED = 18, RISE = 2, PUSH = 0.006;

  // Outlines of the vehicles as they are drawn, seen from the front wheel: [forwards, up].
  // Order: bottom at the back, bottom at the front, top at the front, top at the back.
  const OUTLINE = {
    truck: l => [[-l - 1.2, -0.2], [1.1, -0.2], [1, 2.3], [-l - 1.2, 2.8]],
    tipper: l => [[-l - 0.9, -0.2], [1.15, -0.2], [1, 2.45], [-l - 1.2, 2.3]],
    artic: l => [[-l - 1.2, -0.2], [1.25, -0.2], [1.1, 2.7], [-l - 1.2, 3.25]],
    slag: l => [[-l - 1.45, -0.2], [1.45, -0.2], [-l / 2 + 2.6, 3.35], [-l / 2 - 2.6, 3.35]],
  };

  // shown: where each joint is drawn at the moment of failure
  function create(run, shown) {
    const { model, level, vehicle } = run, points = [], bars = [];
    const add = (x, y, mass, extra) => { points.push({ x, y, px: x, py: y, w: mass ? 1 / mass : 0, wy: mass ? 1 / mass : 0, ...extra }); return points.length - 1; };
    model.nodes.forEach((q, i) => {
      const p = shown[i];
      add(p.x, p.y, 1 + q.dead / 10);
      if (q.fixX) points[i].w = 0;
      if (q.fixY) { points[i].wy = 0; if (!q.fixX) points[i].slides = p.x; }
    });
    const tie = (a, b, extra) => bars.push({ a, b, L: Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y), ...extra });
    model.members.forEach((m, i) => {
      if (!m.broken || m.loose) return tie(m.a, m.b, { member: i });
      // A broken member hangs from its joints in two halves
      const A = points[m.a], B = points[m.b], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      const dx = (B.x - A.x) * 0.02, dy = (B.y - A.y) * 0.02;
      tie(m.a, add(mx - dx, my - dy, 1), { member: i, half: 0 });
      tie(add(mx + dx, my + dy, 1), m.b, { member: i, half: 1 });
    });
    openRoad(run, points, bars);
    const wheels = vehicle.axles.map(a => {
      const x = run.s - a.at;
      return add(x, roadHeight(points, bars, model, x) + WHEEL, 4 + a.load / 8, { wheel: true });
    });
    const front = points[wheels[0]], back = points[wheels[wheels.length - 1]];
    const long = Math.hypot(front.x - back.x, front.y - back.y), ux = (front.x - back.x) / long, uy = (front.y - back.y) / long;
    const shell = OUTLINE[vehicle.look](long).map(([x, y]) => add(front.x + ux * x - uy * y, front.y + uy * x + ux * y, 3, { body: true }));
    const body = [...wheels, ...shell];
    for (let i = 0; i < body.length; i++) for (let j = i + 1; j < body.length; j++) tie(body[i], body[j], { vehicle: true });
    for (const i of body) if (!run.ownWeight && !run.loadTest) points[i].px -= 3.2 * STEP;
    return { points, bars, wheels, shell, model, level, time: 0, splashes: [], events: [], rest: 0 };
  }

  // A road held at both ends would hang there like a tight rope. In reality it tears,
  // so it opens at the joint that gives way the most.
  function openRoad(run, points, bars) {
    const { model } = run;
    if (model.members.some(m => m.road && m.broken)) return;
    const free = run.mechanism && run.mechanism.mechanism, middle = run.ownWeight ? run.level.span / 2 : Math.max(0, Math.min(run.level.span, run.s));
    let joint = -1, most = -1;
    model.nodes.forEach((q, i) => {
      if (!q.road || q.fixY) return;
      const gives = (free ? Math.abs(free[i].y) : 0) + 0.05 / (1 + Math.abs(q.x - middle));
      if (gives > most) { most = gives; joint = i; }
    });
    const b = bars.find(b => b.member !== undefined && model.members[b.member].road && b.a === joint);
    if (!b) return;
    points.push({ ...points[joint] });
    b.a = points.length - 1;
  }

  function roadHeight(points, bars, model, x) {
    for (const b of bars) {
      if (b.member === undefined || !model.members[b.member].road) continue;
      const A = points[b.a], B = points[b.b];
      if (x >= A.x && x <= B.x && B.x > A.x) return A.y + (B.y - A.y) * (x - A.x) / (B.x - A.x);
    }
    return 0;
  }

  function step(sim) {
    const { points, bars, model, level } = sim, water = level.water;
    sim.time += STEP;
    for (const p of points) {
      if (p.slides !== undefined && Math.abs(p.x - p.slides) > 0.5) { p.wy = p.w; p.slides = undefined; } // off its bearing
      const wet = water !== null && p.y < water;
      if (wet && !p.wet && p.y > water - 1 && Math.hypot(p.x - p.px, p.y - p.py) / STEP > 2) sim.splashes.push({ x: p.x, t: sim.time, size: 1 / Math.max(p.w, 0.05) });
      p.wet = wet;
      const drag = wet ? 0.965 : 0.9995, pull = wet ? 3 : 9.81;
      let vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag;
      const fast = Math.hypot(vx, vy) / (TOP_SPEED * STEP);
      if (fast > 1) { vx /= fast; vy /= fast; }
      vy = Math.min(vy, RISE * STEP); // nothing bounces high in a collapse
      p.px = p.x; p.py = p.y;
      if (p.w) p.x += vx;
      if (p.wy) p.y += vy - pull * STEP * STEP;
    }
    for (let round = 0; round < ROUNDS; round++) {
      for (const b of bars) {
        const A = points[b.a], B = points[b.b];
        const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-9;
        const slack = b.member !== undefined && model.members[b.member].mat === 'cable' && d < b.L;
        if (slack) continue;
        const pull = (d - b.L) / d, wx = A.w + B.w, wy = A.wy + B.wy;
        if (wx) { A.x += dx * pull * A.w / wx; B.x -= dx * pull * B.w / wx; }
        if (wy) { A.y += dy * pull * A.wy / wy; B.y -= dy * pull * B.wy / wy; }
      }
      for (const i of sim.wheels) touchRoad(sim, points[i], round === 0);
      touchEdges(sim);
      for (const p of points) touchGround(level, p);
    }
    // Bars that are still far too long after all this have been torn apart
    for (let i = bars.length - 1; i >= 0; i--) {
      const b = bars[i];
      if (b.vehicle) continue;
      const A = points[b.a], B = points[b.b];
      if (Math.hypot(B.x - A.x, B.y - A.y) > b.L * 1.04 + 0.03) { bars.splice(i, 1); tear(sim, b); }
    }
  }

  function tear(sim, b) {
    const { points, bars } = sim, A = points[b.a], B = points[b.b];
    sim.events.push('snap');
    if (b.L < 0.8) return;
    const x = (A.x + B.x) / 2, y = (A.y + B.y) / 2;
    for (const end of [b.a, b.b]) {
      points.push({ x, y, px: x, py: y, w: 1, wy: 1 });
      bars.push({ ...b, a: end, b: points.length - 1, L: b.L / 2, half: end === b.a ? 0 : 1, torn: true });
    }
  }

  // Moves a point without giving it speed. Otherwise a wheel that has got into
  // something would be thrown out of it.
  function shift(p, x, y) {
    if (p.w) { p.x += x; p.px += x; }
    if (p.wy) { p.y += y; p.py += y; }
  }

  function touchRoad(sim, p, first) {
    if (first) p.on = new Set();
    for (const b of sim.bars) {
      if (b.member === undefined || !sim.model.members[b.member].road) continue;
      const A = sim.points[b.a], B = sim.points[b.b], dx = B.x - A.x, dy = B.y - A.y, dd = dx * dx + dy * dy;
      const t = ((p.x - A.x) * dx + (p.y - A.y) * dy) / dd;
      if (t < 0 || t > 1) continue;
      const d = Math.sqrt(dd), away = (dx * (p.y - A.y) - dy * (p.x - A.x)) / d * (dx < 0 ? -1 : 1);
      if (Math.abs(dx) < 0.45 * d) continue; // hanging down, no longer a road
      if (first && away > 0) p.on.add(b); // only a wheel on top of the road rests on it
      if (away >= WHEEL || !p.on.has(b)) continue;
      const side = dx < 0 ? -1 : 1, nx = -dy / d * side, ny = dx / d * side, push = Math.min(WHEEL - away, PUSH * 2);
      const wa = A.wy * (1 - t), wb = B.wy * t, sum = p.wy + wa + wb;
      if (!sum) continue;
      // Take out the speed towards each other, then the overlap
      const into = (p.x - p.px - (A.x - A.px) * (1 - t) - (B.x - B.px) * t) * nx + (p.y - p.py - (A.y - A.py) * (1 - t) - (B.y - B.py) * t) * ny;
      if (into < 0) {
        p.px += nx * into * p.w / sum; p.py += ny * into * p.wy / sum;
        for (const [q, w] of [[A, wa], [B, wb]]) { if (q.w) q.px -= nx * into * w / sum; if (q.wy) q.py -= ny * into * w / sum; }
      }
      shift(p, nx * push * p.wy / sum, ny * push * p.wy / sum);
      shift(A, -nx * push * wa / sum, -ny * push * wa / sum);
      shift(B, -nx * push * wb / sum, -ny * push * wb / sum);
    }
  }

  // The vehicle rests on the edges of the banks. An edge that has got into its outline
  // pushes out the side that is nearest.
  function touchEdges(sim) {
    const { points, shell, level } = sim;
    for (const edge of [0, level.span]) {
      let least = Infinity, hit = null;
      for (let i = 0; i < shell.length; i++) {
        const A = points[shell[i]], B = points[shell[(i + 1) % shell.length]], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-9;
        const nx = -dy / d, ny = dx / d, depth = (edge - A.x) * nx - A.y * ny; // how far the edge is inside this side
        if (depth <= 0) { hit = null; break; }
        if (depth < least) { least = depth; hit = { A, B, nx, ny, t: Math.max(0, Math.min(1, ((edge - A.x) * dx - A.y * dy) / (d * d))) }; }
      }
      if (!hit) continue;
      const { A, B, nx, ny, t } = hit, sum = (1 - t) ** 2 + t ** 2, push = Math.min(least, PUSH * 3);
      const into = Math.min(0, (A.x - A.px) * nx * (1 - t) + (B.x - B.px) * nx * t + (A.y - A.py) * ny * (1 - t) + (B.y - B.py) * ny * t);
      for (const [p, w] of [[A, (1 - t) / sum], [B, t / sum]]) {
        shift(p, nx * push * w, ny * push * w);
        p.px += nx * into * w; p.py += ny * into * w;
      }
    }
  }

  function touchGround(level, p) {
    if (!p.w && !p.wy) return;
    const size = p.wheel ? WHEEL : p.body ? 0 : 0.08, S = level.span;
    const ground = R.groundAt(level, p.x) + size;
    if (p.y >= ground) return;
    // Out through the wall of the bank if that is shorter than up
    const deep = ground - p.y, left = p.x < 0 ? -p.x : Infinity, right = p.x > S ? p.x - S : Infinity;
    const aside = Math.min(left, right);
    if (aside < deep && p.y < -0.3 && p.w) {
      shift(p, (left < right ? 1 : -1) * Math.min(aside, PUSH), 0);
      if ((p.x - p.px) * (left < right ? 1 : -1) < 0) p.px = p.x;
    } else if (p.wy) {
      shift(p, 0, Math.min(deep, PUSH));
      if (p.y < p.py) p.py = p.y;
      p.px += (p.x - p.px) * (p.wheel ? 0.004 : 0.05);
    }
  }

  function advance(sim, seconds) {
    const n = Math.min(12, Math.round(seconds / STEP));
    for (let i = 0; i < n; i++) step(sim);
    let fastest = 0;
    for (const p of sim.points) fastest = Math.max(fastest, Math.hypot(p.x - p.px, p.y - p.py) / STEP);
    sim.rest = fastest < 0.4 ? sim.rest + n * STEP : 0;
    return n * STEP;
  }

  const api = { create, advance, WHEEL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Collapse = api;
})(typeof window !== 'undefined' ? window : globalThis);
