// The calculation behind the game: a plane truss with pinned joints, solved with
// the stiffness method. Units are kN and m throughout.
(function (root) {
  'use strict';

  const G = 9.81;

  // Characteristic strengths without safety factors, in kN/m² (1 MPa = 1000 kN/m²).
  // sizes: b = outside width in m, t = wall thickness, price per metre.
  const MATERIALS = {
    timber: {
      name: 'Timber', grade: 'C24', E: 11e6, E05: 7.4e6, density: 420, fc: 21e3, ft: 14.5e3,
      // Bolts and cut-outs weaken a timber member at its ends. Half is an assumption.
      jointFactor: 0.5, maxLength: 6,
      sizes: [
        { label: '80 × 80 mm', b: 0.08, price: 10 },
        { label: '120 × 120 mm', b: 0.12, price: 22 },
        { label: '180 × 180 mm', b: 0.18, price: 49 },
      ],
    },
    steel: {
      name: 'Steel', grade: 'S235', E: 210e6, density: 7850, fy: 235e3, maxLength: 12,
      sizes: [
        { label: '60 × 4 mm tube', b: 0.06, t: 0.004, price: 28 },
        { label: '100 × 5 mm tube', b: 0.1, t: 0.005, price: 60 },
        { label: '160 × 8 mm tube', b: 0.16, t: 0.008, price: 150 },
      ],
    },
    concrete: {
      name: 'Concrete', grade: 'C30/37, no reinforcement', E: 33e6, density: 2400, fc: 30e3, ft: 2e3, maxLength: 8,
      sizes: [
        { label: '200 × 200 mm', b: 0.2, price: 45 },
        { label: '300 × 300 mm', b: 0.3, price: 75 },
        { label: '400 × 400 mm', b: 0.4, price: 110 },
      ],
    },
    cable: {
      name: 'Cable', grade: '1570 MPa wire', E: 160e6, density: 7850, fu: 1570e3, fill: 0.6, maxLength: Infinity,
      sizes: [
        { label: '16 mm', b: 0.016, price: 15 },
        { label: '24 mm', b: 0.024, price: 30 },
        { label: '36 mm', b: 0.036, price: 65 },
      ],
    },
  };

  // Steel beams under the road, one per girder. A in m², I in m⁴, W in m³.
  const ROADS = {
    ipe200: { label: 'IPE 200', A: 28.5e-4, I: 1943e-8, W: 194e-6 },
    ipe240: { label: 'IPE 240', A: 39.1e-4, I: 3892e-8, W: 324e-6 },
    ipe300: { label: 'IPE 300', A: 53.8e-4, I: 8356e-8, W: 557e-6 },
    ipe360: { label: 'IPE 360', A: 72.7e-4, I: 16270e-8, W: 904e-6 },
  };

  const JOINT_PRICE = 60;
  const SAG_LIMIT = 1 / 100; // of the span. Real road bridges have to stay well below this.

  function section(mat, size) {
    const m = MATERIALS[mat], s = m.sizes[size];
    if (mat === 'steel') {
      const inner = s.b - 2 * s.t;
      return { A: s.b ** 2 - inner ** 2, I: (s.b ** 4 - inner ** 4) / 12 };
    }
    if (mat === 'cable') return { A: m.fill * Math.PI * s.b ** 2 / 4, I: 0 };
    return { A: s.b ** 2, I: s.b ** 4 / 12 };
  }

  // Eurocode 3, buckling curve a (hot-finished hollow sections)
  function steelChi(A, I, L, alpha) {
    const { E, fy } = MATERIALS.steel;
    const slender = Math.sqrt(A * fy / (Math.PI ** 2 * E * I / L ** 2));
    if (slender <= 0.2) return 1;
    const phi = 0.5 * (1 + alpha * (slender - 0.2) + slender ** 2);
    return Math.min(1, 1 / (phi + Math.sqrt(phi ** 2 - slender ** 2)));
  }

  // Eurocode 5, solid timber
  function timberKc(A, I, L) {
    const { E05, fc } = MATERIALS.timber;
    const slender = L / Math.sqrt(I / A) / Math.PI * Math.sqrt(fc / E05);
    if (slender <= 0.3) return 1;
    const k = 0.5 * (1 + 0.2 * (slender - 0.3) + slender ** 2);
    return Math.min(1, 1 / (k + Math.sqrt(k ** 2 - slender ** 2)));
  }

  // Eurocode 2, plain concrete, with an unintended eccentricity of L/400
  function concretePhi(b, L) {
    const e = 1 - 2 * (L / 400) / b;
    return Math.max(0, Math.min(e, 1.14 * e - 0.02 * L / b));
  }

  // Largest tension and compression a member of length L can take, in kN
  function resistance(mat, size, L) {
    const m = MATERIALS[mat], { A, I } = section(mat, size);
    if (mat === 'cable') return { tension: A * m.fu, compression: 0, reduction: 0 };
    if (mat === 'steel') {
      const chi = steelChi(A, I, L, 0.21);
      return { tension: A * m.fy, compression: chi * A * m.fy, reduction: chi };
    }
    if (mat === 'timber') {
      const kc = timberKc(A, I, L);
      return { tension: m.jointFactor * A * m.ft, compression: kc * A * m.fc, reduction: kc };
    }
    const phi = concretePhi(m.sizes[size].b, L);
    return { tension: A * m.ft, compression: phi * A * m.fc, reduction: phi };
  }

  function roadResistance(type, L) {
    const r = ROADS[type], fy = MATERIALS.steel.fy;
    return { tension: r.A * fy, compression: steelChi(r.A, r.I, L, 0.21) * r.A * fy, moment: r.W * fy };
  }

  const keyOf = (x, y) => x + ',' + y;

  // Turns a level and the drawn members into joints and bars
  function buildModel(level, design) {
    const nodes = [], index = new Map(), members = [];
    const node = (x, y) => {
      const k = keyOf(x, y);
      if (!index.has(k)) { index.set(k, nodes.length); nodes.push({ x, y, fixX: false, fixY: false, dead: 0 }); }
      return index.get(k);
    };
    for (const a of level.anchors) {
      const n = nodes[node(a.x, a.y)];
      n.fixY = true; n.fixX = !a.roller; n.anchor = true;
    }
    for (let x = 0; x < level.span; x += level.panel) {
      const a = node(x, 0), b = node(x + level.panel, 0), L = level.panel, r = ROADS[level.road];
      nodes[a].dead += level.roadWeight * L / 2; nodes[b].dead += level.roadWeight * L / 2;
      nodes[a].road = nodes[b].road = true;
      members.push({ a, b, road: true, x0: x, L, EA: MATERIALS.steel.E * r.A, res: roadResistance(level.road, L), broken: false });
    }
    design.forEach((d, i) => {
      const a = node(d.ax, d.ay), b = node(d.bx, d.by);
      const L = Math.hypot(d.bx - d.ax, d.by - d.ay), A = section(d.mat, d.size).A;
      const weight = A * MATERIALS[d.mat].density * G / 1000 * L;
      nodes[a].dead += weight / 2; nodes[b].dead += weight / 2;
      members.push({ a, b, mat: d.mat, size: d.size, design: i, L, weight,
        EA: MATERIALS[d.mat].E * A, res: resistance(d.mat, d.size, L), broken: false });
    });
    for (const m of members) {
      m.c = (nodes[m.b].x - nodes[m.a].x) / m.L; m.s = (nodes[m.b].y - nodes[m.a].y) / m.L;
    }
    let dofs = 0;
    for (const n of nodes) { n.ix = n.fixX ? -1 : dofs++; n.iy = n.fixY ? -1 : dofs++; }
    return { nodes, members, dofs, level, cache: null };
  }

  // Splits the stiffness matrix into L·D·Lᵀ. Reports a mechanism if a pivot vanishes.
  function factorise(model, active) {
    const n = model.dofs, K = new Float64Array(n * n), diag = new Float64Array(n);
    model.members.forEach((m, i) => {
      if (!active[i]) return;
      const k = m.EA / m.L, A = model.nodes[m.a], B = model.nodes[m.b];
      const at = [A.ix, A.iy, B.ix, B.iy], g = [-m.c, -m.s, m.c, m.s];
      for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++)
        if (at[p] >= 0 && at[q] >= 0) K[at[p] * n + at[q]] += k * g[p] * g[q];
    });
    for (const q of model.nodes) if (q.gone) for (const i of [q.ix, q.iy]) if (i >= 0) K[i * n + i] = 1;
    for (let i = 0; i < n; i++) diag[i] = K[i * n + i];
    for (let j = 0; j < n; j++) {
      let d = K[j * n + j];
      for (let k = 0; k < j; k++) d -= K[j * n + k] ** 2 * K[k * n + k];
      if (!(d > 1e-8 * diag[j])) return { mechanism: freeMotion(model, K, j) };
      K[j * n + j] = d;
      for (let i = j + 1; i < n; i++) {
        let v = K[i * n + j];
        for (let k = 0; k < j; k++) v -= K[i * n + k] * K[j * n + k] * K[k * n + k];
        K[i * n + j] = v / d;
      }
    }
    return { LD: K };
  }

  // The way the joints can move without stretching any bar, scaled to 1
  function freeMotion(model, LD, j) {
    const n = model.dofs, u = new Float64Array(n);
    u[j] = 1;
    for (let i = j - 1; i >= 0; i--) for (let k = i + 1; k <= j; k++) u[i] -= LD[k * n + i] * u[k];
    let big = 0;
    for (const v of u) big = Math.max(big, Math.abs(v));
    return model.nodes.map(q => ({ x: q.ix < 0 ? 0 : u[q.ix] / big, y: q.iy < 0 ? 0 : u[q.iy] / big }));
  }

  function backSolve(LD, n, f) {
    const u = Float64Array.from(f);
    for (let i = 0; i < n; i++) for (let k = 0; k < i; k++) u[i] -= LD[i * n + k] * u[k];
    for (let i = 0; i < n; i++) u[i] /= LD[i * n + i];
    for (let i = n - 1; i >= 0; i--) for (let k = i + 1; k < n; k++) u[i] -= LD[k * n + i] * u[k];
    return u;
  }

  // Forces in all members with the front axle of the vehicle at x = s
  function analyse(model, vehicle, s, factor) {
    const { nodes, members, dofs, level } = model;
    const f = new Float64Array(dofs), weight = new Float64Array(nodes.length); // weight: vertical load on each joint
    const down = (n, P) => { weight[n] += P; if (nodes[n].iy >= 0) f[nodes[n].iy] -= P; };
    nodes.forEach((q, i) => { if (!q.gone) down(i, q.dead); });
    const axles = vehicle ? vehicle.axles.map(a => ({ x: s - a.at, P: a.load * (factor === undefined ? 1 : factor) })) : [];
    const moment = new Float64Array(members.length);
    members.forEach((m, i) => {
      if (!m.road || m.broken) return;
      const L = m.L, on = axles.filter(a => a.x > m.x0 && a.x <= m.x0 + L).map(a => ({ x: a.x - m.x0, P: a.P }));
      for (const a of on) { down(m.a, a.P * (1 - a.x / L)); down(m.b, a.P * a.x / L); }
      for (const x of [L / 2, ...on.map(a => a.x)]) {
        let M = level.roadWeight * x * (L - x) / 2;
        for (const a of on) M += a.P * (x < a.x ? x * (L - a.x) : a.x * (L - x)) / L;
        moment[i] = Math.max(moment[i], M);
      }
    });

    // A cable cannot push. Leave slack ones out and solve again until nothing changes.
    const active = members.map(m => !m.broken);
    let u, elongation;
    for (let round = 0; ; round++) {
      const id = active.map(Number).join('');
      if (!model.cache || model.cache.id !== id) model.cache = { id, ...factorise(model, active) };
      if (model.cache.mechanism) return { mechanism: model.cache.mechanism, slack: members.some((m, i) => !m.broken && !active[i]) };
      u = backSolve(model.cache.LD, dofs, f);
      elongation = members.map(m => {
        const A = nodes[m.a], B = nodes[m.b], at = (v) => v < 0 ? 0 : u[v];
        return (at(B.ix) - at(A.ix)) * m.c + (at(B.iy) - at(A.iy)) * m.s;
      });
      let changed = false;
      members.forEach((m, i) => {
        if (m.mat !== 'cable' || m.broken) return;
        const taut = active[i] ? elongation[i] >= -1e-9 : elongation[i] > 1e-9;
        if (taut !== active[i]) { active[i] = taut; changed = true; }
      });
      if (!changed || round > 40) break;
    }

    const N = new Float64Array(members.length), use = new Float64Array(members.length);
    let worst = -1;
    members.forEach((m, i) => {
      if (m.broken) return;
      N[i] = active[i] ? m.EA / m.L * elongation[i] : 0;
      use[i] = N[i] >= 0 ? N[i] / m.res.tension : m.res.compression > 0 ? -N[i] / m.res.compression : (N[i] < -1e-6 ? 9 : 0);
      if (m.road) use[i] += moment[i] / m.res.moment;
      if (worst < 0 || use[i] > use[worst]) worst = i;
    });
    const moved = nodes.map(q => ({ x: q.ix < 0 ? 0 : u[q.ix], y: q.iy < 0 ? 0 : u[q.iy] }));
    return { N, use, moment, worst, moved, axles, weight };
  }

  // Why a member fails, in one word
  function failureMode(m, N) {
    if (m.road) return 'road';
    if (N >= 0) return m.mat === 'concrete' ? 'crack' : 'tension';
    return m.res.reduction < 0.75 ? 'buckling' : 'crushing';
  }

  const vehicleLength = v => Math.max(...v.axles.map(a => a.at));

  // Drives the vehicle across in steps of 0.1 m. Broken members drop out and the rest
  // is solved again, so a bridge with spare members can survive losing one.
  function createRun(level, design, vehicle) {
    const model = buildModel(level, design);
    const run = { model, vehicle, level, s: -1, end: level.span + vehicleLength(vehicle) + 1, broken: [], state: null,
      status: 'driving', peak: model.members.map(() => ({ use: 0, N: 0, s: 0 })), sag: 0, factor: 1 };
    settle(run, true);
    return run;
  }

  const sagOf = (model, r) => model.nodes.reduce((most, q, i) => (q.road ? Math.max(most, -r.moved[i].y) : most), 0);

  // After a break, bars that hang on by one end only no longer matter. They drop out
  // and leave their weight on the joint they hang from.
  function dropLoose(model) {
    for (let again = true; again;) {
      again = false;
      model.nodes.forEach((q, i) => {
        if (q.road || q.anchor || q.gone) return;
        const held = model.members.filter(m => !m.broken && (m.a === i || m.b === i));
        if (held.length > 1) return;
        q.gone = again = true;
        if (!held.length) return;
        const m = held[0];
        m.broken = m.loose = true;
        model.nodes[m.a === i ? m.b : m.a].dead += q.dead;
      });
    }
    model.cache = null;
  }

  function settle(run, ownWeight) {
    const { model } = run;
    for (;;) {
      if (run.broken.length) dropLoose(model);
      const r = analyse(model, run.vehicle, run.s, run.factor);
      if (r.mechanism) { run.status = 'collapse'; run.mechanism = r; run.ownWeight = !!ownWeight; return; }
      run.state = r;
      model.members.forEach((m, i) => { if (!m.broken && r.use[i] > run.peak[i].use) run.peak[i] = { use: r.use[i], N: r.N[i], s: run.s }; });
      run.sag = Math.max(run.sag, sagOf(model, r));
      if (r.worst < 0 || r.use[r.worst] < 1) {
        if (run.sag > SAG_LIMIT * run.level.span && !run.loadTest) run.status = 'sagged';
        return;
      }
      const m = model.members[r.worst];
      m.broken = true;
      run.broken.push({ member: r.worst, N: r.N[r.worst], mode: failureMode(m, r.N[r.worst]), s: run.s, use: r.use[r.worst] });
      if (m.road) { run.status = 'collapse'; run.ownWeight = !!ownWeight; return; }
    }
  }

  function advance(run) {
    if (run.status !== 'driving') return;
    run.s = Math.round((run.s + 0.1) * 10) / 10;
    settle(run);
    if (run.status === 'driving' && run.s >= run.end) run.status = 'crossed';
  }

  function drive(level, design, vehicle) {
    const run = createRun(level, design, vehicle);
    while (run.status === 'driving') advance(run);
    return run;
  }

  // Highest use of any member over the whole crossing, and where the vehicle stands then
  function envelope(model, vehicle, factor, step) {
    let use = 0, at = 0, sag = 0;
    for (let s = 0; s <= model.level.span + vehicleLength(vehicle); s += step) {
      const r = analyse(model, vehicle, s, factor);
      if (r.mechanism) return { use: Infinity, at: s, sag: Infinity };
      sag = Math.max(sag, sagOf(model, r));
      if (r.use[r.worst] > use) { use = r.use[r.worst]; at = s; }
    }
    return { use, at, sag };
  }

  // What the bearings do to the bridge: upwards and to the right are positive
  function bearings(model, r) {
    const sum = model.nodes.map((q, i) => ({ x: 0, y: r.weight[i] }));
    model.members.forEach((m, i) => {
      sum[m.a].x -= r.N[i] * m.c; sum[m.a].y -= r.N[i] * m.s;
      sum[m.b].x += r.N[i] * m.c; sum[m.b].y += r.N[i] * m.s;
    });
    return sum;
  }

  // Extreme values of one crossing for the calculation sheet, or null if the bridge can move
  function survey(level, design, vehicle) {
    const model = buildModel(level, design), end = level.span + vehicleLength(vehicle);
    const members = model.members.map(() => ({ pull: 0, push: 0, use: 0, at: 0, moment: 0 }));
    const anchors = model.nodes.flatMap((q, i) => (q.anchor && model.members.some(m => m.a === i || m.b === i) ? [{ node: i, up: 0, down: 0, side: 0 }] : []));
    let sag = 0;
    for (let i = 0; i <= Math.round(end * 10); i++) {
      const s = i / 10, r = analyse(model, vehicle, s, 1);
      if (r.mechanism) return null;
      members.forEach((e, j) => {
        e.pull = Math.max(e.pull, r.N[j]); e.push = Math.max(e.push, -r.N[j]);
        if (r.use[j] > e.use) { e.use = r.use[j]; e.at = s; e.moment = r.moment[j]; }
      });
      const held = bearings(model, r);
      for (const a of anchors) {
        const { x, y } = held[a.node];
        a.up = Math.max(a.up, y); a.down = Math.max(a.down, -y); a.side = Math.max(a.side, Math.abs(x));
      }
      sag = Math.max(sag, sagOf(model, r));
    }
    return { model, members, anchors, sag };
  }

  // How many times the planned load the undamaged bridge carries
  function loadLimit(level, design, vehicle) {
    const model = buildModel(level, design);
    let low = 1, high = 2;
    if (envelope(model, vehicle, 1, 0.2).use >= 1) return null;
    while (envelope(model, vehicle, high, 0.2).use < 1 && high < 200) { low = high; high *= 2; }
    for (let i = 0; i < 14; i++) {
      const mid = (low + high) / 2;
      if (envelope(model, vehicle, mid, 0.2).use < 1) low = mid; else high = mid;
    }
    return { factor: low, at: envelope(model, vehicle, high, 0.2).at };
  }

  function cost(level, design) {
    const free = new Set(level.anchors.map(a => keyOf(a.x, a.y)));
    for (let x = 0; x <= level.span; x += level.panel) free.add(keyOf(x, 0));
    const joints = new Set();
    let total = 0;
    for (const d of design) {
      total += Math.hypot(d.bx - d.ax, d.by - d.ay) * MATERIALS[d.mat].sizes[d.size].price;
      for (const k of [keyOf(d.ax, d.ay), keyOf(d.bx, d.by)]) if (!free.has(k)) joints.add(k);
    }
    return Math.round(total + joints.size * JOINT_PRICE);
  }

  const api = { G, MATERIALS, ROADS, JOINT_PRICE, SAG_LIMIT, section, resistance, roadResistance, buildModel, analyse, createRun, advance, settle,
    drive, envelope, bearings, survey, loadLimit, cost, failureMode, vehicleLength, keyOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Mechanics = api;
})(typeof window !== 'undefined' ? window : globalThis);
