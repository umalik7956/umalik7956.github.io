// Draws everything on the canvas. There are two backgrounds: the drawing sheet for
// building and the landscape for driving. `look` fades from one (0) to the other (1).
(function (root) {
  'use strict';
  const M = root.Mechanics, R = root.Rules, T = root.Lang;

  const FONT = '"Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif';

  const LIGHT = {
    paper: '#f8faf7', fine: '#e3eee8', grid: '#bfd8cd', ink: '#1d2d35', ink2: '#5b6d75', hatch: '#8aa09a',
    pull: '#1f66c7', push: '#cf3328', free: '#8a4bb8', draft: '#1d2d35', bad: '#b3261e', label: '#ffffff', keep: '#d99a00',
    timber: ['#d39a55', '#7a4d1c'], steel: ['#8aa0b3', '#34495a'], concrete: ['#c9ccc6', '#6d726c'], cable: ['#2b3238', '#2b3238'],
    road: '#3c474e', joint: '#ffffff',
    sky: ['#8dbfe0', '#dbe9e6', '#f3ecd9'], far: '#a9c3c9', mid: '#8fb0b2', soil: ['#a9865d', '#6f5438'], grass: '#6f9a4e', strata: 'rgba(60,40,20,.16)',
    water: ['#4f93ab', '#2c6680'], glint: 'rgba(255,255,255,.5)', stone: ['#b7b2a6', '#7b776d'],
  };
  const DARK = {
    paper: '#123453', fine: '#183e61', grid: '#2b5a83', ink: '#eaf3fa', ink2: '#a9c6dc', hatch: '#6f9bbd',
    pull: '#6fb4ff', push: '#ff8577', free: '#d7a8ff', draft: '#ffffff', bad: '#ffb0a6', label: '#0d2740', keep: '#ffd04a',
    timber: ['#d9a765', '#f3d3a2'], steel: ['#8fb0cc', '#dcebf7'], concrete: ['#a9b3b8', '#e8eef0'], cable: ['#f1f6fa', '#f1f6fa'],
    road: '#dfe9f0', joint: '#123453',
    sky: ['#152243', '#5b4a72', '#dd8a5f'], far: '#5c4b6c', mid: '#3e3856', soil: ['#4b3a3a', '#2a2129'], grass: '#4a5c45', strata: 'rgba(0,0,0,.22)',
    water: ['#4d4a6d', '#23284a'], glint: 'rgba(255,205,170,.45)', stone: ['#756d78', '#4a4552'],
  };

  const mix = (a, b, t) => {
    const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
  };

  // ---------- Backgrounds, drawn once and kept until size, zoom or level change ----------
  const layers = {};
  function layer(name, key, W, H, ratio, paint) {
    const l = layers[name] || (layers[name] = { canvas: document.createElement('canvas'), key: null });
    if (l.key !== key) {
      l.key = key;
      l.canvas.width = Math.round(W * ratio); l.canvas.height = Math.round(H * ratio);
      const c = l.canvas.getContext('2d');
      c.scale(ratio, ratio);
      paint(c);
    }
    return l.canvas;
  }

  function groundPath(c, v, level) {
    c.beginPath();
    c.moveTo(v.X(-400), v.Y(0)); c.lineTo(v.X(0), v.Y(0));
    for (const [x, y] of level.bed) c.lineTo(v.X(x), v.Y(y));
    c.lineTo(v.X(level.span), v.Y(0)); c.lineTo(v.X(level.span + 400), v.Y(0));
    c.lineTo(v.X(level.span + 400), v.Y(-400)); c.lineTo(v.X(-400), v.Y(-400));
    c.closePath();
  }

  function paintSheet(c, W, H, v, level, P) {
    c.fillStyle = P.paper; c.fillRect(0, 0, W, H);
    const g = level.grid, lines = (step, colour, width) => {
      if (step * v.k < 5) return;
      c.strokeStyle = colour; c.lineWidth = width; c.beginPath();
      for (let x = Math.ceil(v.wx(0) / step) * step; v.X(x) < W; x += step) { const p = Math.round(v.X(x)) + 0.5; c.moveTo(p, 0); c.lineTo(p, H); }
      for (let y = Math.ceil(v.wy(H) / step) * step; v.Y(y) > 0; y += step) { const p = Math.round(v.Y(y)) + 0.5; c.moveTo(0, p); c.lineTo(W, p); }
      c.stroke();
    };
    lines(g / 5, P.fine, 1); lines(g, P.grid, 1);

    // Ground in section: a firm line with hatching just below it
    c.save();
    groundPath(c, v, level); c.clip();
    c.fillStyle = P.paper; c.globalAlpha = 0.72; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    const depth = 16, outline = [[-400, 0], [0, 0], ...level.bed, [level.span, 0], [level.span + 400, 0]];
    c.beginPath();
    outline.forEach(([x, y], i) => (i ? c.lineTo(v.X(x), v.Y(y)) : c.moveTo(v.X(x), v.Y(y))));
    c.lineWidth = depth * 2; c.strokeStyle = P.paper; c.stroke();
    c.save();
    // Hatch only a band along the line
    const band = new Path2D();
    for (let i = 1; i < outline.length; i++) {
      const a = [v.X(Math.max(-60, outline[i - 1][0])), v.Y(outline[i - 1][1])], b = [v.X(Math.min(level.span + 60, outline[i][0])), v.Y(outline[i][1])];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * depth, ny = (b[0] - a[0]) / d * depth;
      band.moveTo(...a); band.lineTo(...b); band.lineTo(b[0] + nx, b[1] + ny); band.lineTo(a[0] + nx, a[1] + ny); band.closePath();
    }
    c.clip(band);
    c.strokeStyle = P.hatch; c.lineWidth = 1; c.beginPath();
    for (let x = -H; x < W + H; x += 7) { c.moveTo(x, H); c.lineTo(x + H, 0); }
    c.stroke();
    c.restore(); c.restore();
    c.beginPath();
    outline.forEach(([x, y], i) => (i ? c.lineTo(v.X(x), v.Y(y)) : c.moveTo(v.X(x), v.Y(y))));
    c.strokeStyle = P.ink; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();

    c.font = `13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (level.water !== null) {
      c.save(); groundPath(c, v, level);
      const y = v.Y(level.water), all = new Path2D(); all.rect(0, 0, W, H);
      const over = new Path2D(); over.rect(v.X(0), 0, v.X(level.span) - v.X(0), H); c.clip(over);
      c.strokeStyle = P.pull; c.lineWidth = 1.2; c.beginPath();
      const [x0, x1] = waterEdges(level);
      c.moveTo(v.X(x0), y); c.lineTo(v.X(x1), y);
      for (let i = 1; i < 4; i++) { const m = v.X((x0 + x1) / 2); c.moveTo(m - 22 + i * 5, y + i * 4); c.lineTo(m + 22 - i * 5, y + i * 4); }
      c.stroke(); c.restore();
    }
    for (const a of level.anchors) if (a.pier) {
      c.fillStyle = P.paper; c.strokeStyle = P.ink; c.lineWidth = 1.6;
      const w = 0.9 * v.k, top = v.Y(a.y) + 12, foot = v.Y(R.groundAt(level, a.x));
      c.beginPath(); c.rect(v.X(a.x) - w, top, 2 * w, foot - top); c.fill(); c.stroke();
    }
    if (level.clear) {
      const x0 = v.X(0), x1 = v.X(level.span), y0 = v.Y(level.clear.top) + (level.clear.top === 0 ? 14 : 0), y1 = v.Y(level.water === null ? level.bed[0][1] : level.water);
      c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
      c.strokeStyle = P.keep; c.globalAlpha = 0.35; c.lineWidth = 1; c.beginPath();
      for (let x = x0 - (y1 - y0); x < x1; x += 14) { c.moveTo(x, y0); c.lineTo(x + (y1 - y0), y1); }
      c.stroke(); c.restore();
      c.setLineDash([7, 5]); c.strokeStyle = P.keep; c.lineWidth = 1.5; c.strokeRect(x0 + 1, y0, x1 - x0 - 2, y1 - y0); c.setLineDash([]);
      tag(c, T.place(level).clear, (x0 + x1) / 2, (y0 + y1) / 2, P.ink, P.paper, 13);
    }
    // Span, as a dimension line
    const lowest = Math.min(...level.bed.map(b => b[1])), y = Math.min(H - 16, v.Y(lowest) + 34), a = v.X(0), b = v.X(level.span);
    c.strokeStyle = P.ink2; c.lineWidth = 1; c.beginPath();
    c.moveTo(a, y); c.lineTo(b, y);
    for (const x of [a, b]) { c.moveTo(x, y - 7); c.lineTo(x, y + 7); c.moveTo(x - 5, y + 5); c.lineTo(x + 5, y - 5); }
    c.stroke();
    tag(c, `${level.span} m`, (a + b) / 2, y, P.ink, P.paper, 14);
  }

  function waterEdges(level) {
    let x0 = 0, x1 = level.span;
    while (x0 < level.span && R.groundAt(level, x0 + 1e-6) > level.water) x0 += 0.05;
    while (x1 > 0 && R.groundAt(level, x1 - 1e-6) > level.water) x1 -= 0.05;
    return [x0, x1];
  }

  function paintLandscape(c, W, H, v, level, P) {
    const horizon = v.Y(0), sky = c.createLinearGradient(0, 0, 0, Math.max(horizon, 60));
    sky.addColorStop(0, P.sky[0]); sky.addColorStop(0.65, P.sky[1]); sky.addColorStop(1, P.sky[2]);
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const u = Math.max(3.2, Math.min(W / 150, H / 80)), base = horizon + 4;
    // Spoil heaps far away
    c.fillStyle = P.far; c.beginPath(); c.moveTo(0, base);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, base - u * (7 + 4.5 * Math.sin(x / W * 5 + 1) + 2 * Math.sin(x / W * 13)));
    c.lineTo(W, base); c.fill();
    skyline(c, W, base, u, P);
    // Haze in front of the skyline
    const haze = c.createLinearGradient(0, base - 16 * u, 0, base);
    haze.addColorStop(0, 'rgba(255,255,255,0)'); haze.addColorStop(1, P.sky[2]);
    c.globalAlpha = 0.55; c.fillStyle = haze; c.fillRect(0, base - 16 * u, W, 16 * u); c.globalAlpha = 1;

    // Behind the gap: the far side of the valley, then water
    const lowest = Math.min(...level.bed.map(b => b[1])), x0 = v.X(0), x1 = v.X(level.span);
    valley(c, x0, x1, horizon, v.Y(level.water === null ? lowest : level.water), H, P);
    if (level.water !== null) {
      const y = v.Y(level.water), g = c.createLinearGradient(0, y, 0, v.Y(lowest));
      g.addColorStop(0, P.water[0]); g.addColorStop(1, P.water[1]);
      c.fillStyle = g; c.fillRect(x0, y, x1 - x0, H - y);
      c.fillStyle = P.glint; c.fillRect(x0, y, x1 - x0, 1.5);
    }
    c.save(); groundPath(c, v, level);
    const soil = c.createLinearGradient(0, horizon, 0, Math.max(v.Y(lowest) + 40, horizon + 80));
    soil.addColorStop(0, P.soil[0]); soil.addColorStop(1, P.soil[1]);
    c.fillStyle = soil; c.fill(); c.clip();
    c.strokeStyle = P.strata; c.lineWidth = Math.max(3, 0.35 * v.k);
    for (let y = -1.1; v.Y(y) < H; y -= 1.7) {
      c.beginPath();
      for (let x = -30; x <= W + 30; x += 30) { const w = v.wx(x), yy = v.Y(y + 0.25 * Math.sin(w * 0.55 + y * 3) + 0.12 * Math.sin(w * 1.7)); x < 0 ? c.moveTo(x, yy) : c.lineTo(x, yy); }
      c.stroke();
    }
    c.fillStyle = P.grass;
    const turf = Math.max(4, 0.3 * v.k);
    c.fillRect(0, horizon, x0, turf); c.fillRect(x1, horizon, W - x1, turf);
    c.restore();
    // Road on the banks
    c.fillStyle = P.road; const thick = Math.max(3, 0.16 * v.k);
    c.fillRect(0, horizon - thick / 2, x0, thick); c.fillRect(x1, horizon - thick / 2, W - x1, thick);
    if (level.water === null) { // railway below
      const y = v.Y(level.bed[0][1]);
      c.fillStyle = P.stone[1]; c.fillRect(x0, y - 0.25 * v.k, x1 - x0, 0.25 * v.k);
      for (let x = x0 + 4; x < x1; x += 0.7 * v.k) { c.fillStyle = P.soil[1]; c.fillRect(x, y - 0.36 * v.k, 0.28 * v.k, 0.14 * v.k); }
      c.fillStyle = P.road; c.fillRect(x0, y - 0.5 * v.k, x1 - x0, Math.max(2, 0.13 * v.k));
    }
    for (const a of level.anchors) if (a.pier) {
      const w = 0.9 * v.k, top = v.Y(a.y), foot = v.Y(R.groundAt(level, a.x)) + 6, g = c.createLinearGradient(v.X(a.x) - w, 0, v.X(a.x) + w, 0);
      g.addColorStop(0, P.stone[0]); g.addColorStop(1, P.stone[1]);
      c.fillStyle = g; c.fillRect(v.X(a.x) - w, top, 2 * w, foot - top); c.fillRect(v.X(a.x) - w * 1.25, top, 2.5 * w, 0.4 * v.k);
    }
    for (const a of level.anchors) if (!a.pier && (a.y < 0 || a.x < 0 || a.x > level.span)) {
      const s = 0.55 * v.k, dir = a.x <= 0 ? -1 : 1;
      c.fillStyle = P.stone[0]; c.fillRect(v.X(a.x) - (dir < 0 ? 1.6 * s : 0.2 * s), v.Y(a.y) - 0.5 * s, 1.8 * s, 1.5 * s);
    }
  }

  // The valley running on behind the bridge: paler slopes with trees, closer ones greener
  function valley(c, x0, x1, top, foot, H, P) {
    const depth = foot - top, wide = x1 - x0;
    c.save(); c.beginPath(); c.rect(x0, top - 1, wide, H - top + 1); c.clip();
    c.fillStyle = mix(P.far, P.sky[2], 0.35); c.fillRect(x0, top - 1, wide, H);
    [[0.12, 0.75], [0.36, 0.5], [0.62, 0.22]].forEach(([down, haze], n) => {
      c.fillStyle = mix(P.grass, P.far, haze);
      const line = x => top + depth * (down + 0.07 * Math.sin((x - x0) / wide * (5 + 2 * n) + n * 2.1) + 0.025 * Math.sin((x - x0) / wide * 17 + n));
      c.beginPath(); c.moveTo(x0, H);
      for (let x = x0; x <= x1 + 6; x += 6) c.lineTo(x, line(x));
      c.lineTo(x1, H); c.fill();
      const size = depth * (0.045 + 0.022 * n), trees = Math.round(wide / (size * 3.4));
      c.fillStyle = mix(P.grass, P.far, haze * 0.8); c.beginPath();
      for (let i = 0; i <= trees; i++) {
        const pick = Math.sin(i * 12.9 + n * 7.7) * 0.5 + 0.5; if (pick < 0.35) continue;
        const x = x0 + (i + pick) / trees * wide, s = size * (0.6 + 0.7 * pick), y = line(x) - s * 0.5;
        c.moveTo(x + s, y); c.arc(x, y, s, 0, 7); c.moveTo(x + s * 1.7, y + s * 0.35); c.arc(x + s, y + s * 0.35, s * 0.7, 0, 7);
      }
      c.fill();
    });
    c.restore();
  }

  // Works, winding tower, gasholder and chimneys as silhouettes
  function skyline(c, W, base, u, P) {
    c.save(); c.fillStyle = c.strokeStyle = P.mid; c.lineCap = 'butt'; c.lineJoin = 'round';
    const line = (w, ...p) => { c.lineWidth = w * u; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    const box = (x, w, h) => c.fillRect(x, base - h * u, w * u, h * u);
    let x = W * 0.09; // winding tower with two trestles
    const at = (dx, h) => [x + dx * u, base - h * u];
    line(0.8, at(-9, 0), at(-1.5, 19), at(9, 19), at(16.5, 0));
    line(0.6, at(-1.5, 0), at(0, 19)); line(0.6, at(9, 0), at(7.5, 19));
    for (const h of [5, 10, 15]) line(0.4, at(-9 + h * 0.39, h), at(16.5 - h * 0.39, h));
    line(0.4, at(-7, 5), at(-1, 10)); line(0.4, at(14.5, 5), at(8.5, 10));
    for (const dx of [0.4, 7.1]) { c.lineWidth = 0.5 * u; c.beginPath(); c.arc(...at(dx, 21.2), 2.1 * u, 0, 7); c.stroke(); }
    box(x + 18 * u, 13, 5); box(x + 22 * u, 5, 7.5);
    x = W * 0.4; // chimneys and halls
    for (const [dx, h] of [[0, 21], [5, 24], [10, 19]]) { c.beginPath(); c.moveTo(x + dx * u, base); c.lineTo(x + (dx + 0.5) * u, base - h * u); c.lineTo(x + (dx + 1.7) * u, base - h * u); c.lineTo(x + (dx + 2.2) * u, base); c.fill(); }
    c.beginPath(); c.moveTo(x - 9 * u, base);
    for (let i = 0; i < 5; i++) { c.lineTo(x + (-9 + i * 5) * u, base - 4 * u); c.lineTo(x + (-9 + i * 5) * u, base - 6.5 * u); c.lineTo(x + (-4 + i * 5) * u, base - 4 * u); }
    c.lineTo(x + 16 * u, base); c.fill();
    x = W * 0.63; // blast furnace
    c.beginPath(); [[0, 0], [1, 6], [0, 9], [1.6, 17], [4.4, 17], [6, 9], [5, 6], [6, 0]].forEach(([dx, h], i) => (i ? c.lineTo(...at(dx, h)) : c.moveTo(...at(dx, h)))); c.fill();
    line(0.8, at(2, 17), at(2, 21), at(9, 21), at(12, 13)); line(0.7, at(-10, 0), at(2.5, 18.5));
    for (const dx of [10.5, 14, 17.5]) { box(x + dx * u, 2.8, 11); c.beginPath(); c.arc(...at(dx + 1.4, 11), 1.4 * u, Math.PI, 0); c.fill(); }
    x = W * 0.88; // gasholder
    box(x, 11, 17); c.beginPath(); c.moveTo(x, base - 17 * u); c.quadraticCurveTo(x + 5.5 * u, base - 20.5 * u, x + 11 * u, base - 17 * u); c.fill();
    c.restore();
  }

  // ---------- Parts of the bridge ----------
  function tag(c, text, x, y, ink, fill, size, edge) {
    c.save();
    c.font = `600 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + size * 0.8, h = size * 1.45;
    c.fillStyle = fill; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 3); c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1.2; c.stroke(); }
    c.fillStyle = ink; c.fillText(text, x, y + size * 0.06);
    c.restore();
  }

  const WIDTH = { timber: [5, 7, 10], steel: [4, 6, 9], concrete: [8, 11, 14], cable: [1.6, 2.4, 3.4], road: [6, 6, 6] };
  const thickness = (v, mat, size) => WIDTH[mat][size] * Math.max(0.62, Math.min(1.5, v.k / 34));

  function member(c, v, P, A, B, mat, size, force) {
    const w = thickness(v, mat, size), [fill, edge] = P[mat];
    const ax = v.X(A.x), ay = v.Y(A.y), bx = v.X(B.x), by = v.Y(B.y), L = Math.hypot(bx - ax, by - ay);
    if (L < 0.5) return;
    const strength = force ? Math.min(1, 0.25 + 0.75 * force.use) * (force.use > 0.02 ? 1 : 0) : 0;
    const colour = strength ? mix(fill, force.N >= 0 ? P.pull : P.push, strength) : fill;
    c.save();
    c.translate(ax, ay); c.rotate(Math.atan2(by - ay, bx - ax));
    if (mat === 'cable') {
      c.strokeStyle = strength ? colour : edge; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.stroke();
    } else {
      c.fillStyle = colour; c.strokeStyle = edge; c.lineWidth = 1.2;
      c.beginPath(); c.rect(0, -w / 2, L, w); c.fill(); c.stroke();
      if (mat === 'timber' && w > 4) { c.globalAlpha = 0.45; c.lineWidth = 0.8; c.beginPath(); c.moveTo(3, -w * 0.14); c.lineTo(L - 6, -w * 0.18); c.moveTo(7, w * 0.2); c.lineTo(L - 3, w * 0.16); c.stroke(); }
      if (mat === 'steel') { c.globalAlpha = 0.55; c.fillStyle = '#ffffff'; c.fillRect(1, -w * 0.28, L - 2, Math.max(1, w * 0.16)); }
      if (mat === 'concrete') { c.globalAlpha = 0.35; c.fillStyle = edge; for (let x = 5; x < L - 4; x += 7) c.fillRect(x, ((x * 7.3) % (w - 4)) - w / 2 + 2, 1.4, 1.4); }
    }
    c.restore();
  }

  function road(c, v, P, A, B, force) {
    const ax = v.X(A.x), ay = v.Y(A.y), bx = v.X(B.x), by = v.Y(B.y), w = Math.max(4, Math.min(9, 0.2 * v.k));
    c.save(); c.translate(ax, ay); c.rotate(Math.atan2(by - ay, bx - ax));
    const L = Math.hypot(bx - ax, by - ay), strength = force && force.use > 0.02 ? Math.min(1, 0.2 + 0.8 * force.use) : 0;
    c.fillStyle = strength ? mix(P.steel[0], force.N >= 0 ? P.pull : P.push, strength) : P.steel[0];
    c.fillRect(0, 0, L, w * 0.75);
    c.fillStyle = P.road; c.fillRect(-0.5, -w * 0.55, L + 1, w * 0.6);
    c.restore();
  }

  function bearing(c, v, P, a) {
    const x = v.X(a.x), y = v.Y(a.y), s = 11;
    c.fillStyle = P.paper; c.strokeStyle = P.ink; c.lineWidth = 1.6; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - s * 0.75, y + s); c.lineTo(x + s * 0.75, y + s); c.closePath(); c.fill(); c.stroke();
    c.beginPath();
    if (a.roller) { for (const dx of [-4.5, 4.5]) { c.moveTo(x + dx + 2.4, y + s + 3.4); c.arc(x + dx, y + s + 3.4, 2.4, 0, 7); } c.moveTo(x - s, y + s + 7); c.lineTo(x + s, y + s + 7); }
    else { c.moveTo(x - s, y + s); c.lineTo(x + s, y + s); }
    c.stroke();
  }

  function joint(c, v, P, p, r, colour) {
    c.fillStyle = P.joint; c.strokeStyle = colour || P.ink; c.lineWidth = 1.6;
    c.beginPath(); c.arc(v.X(p.x), v.Y(p.y), r, 0, 7); c.fill(); c.stroke();
  }

  // ---------- Vehicles ----------
  function vehicle(c, v, P, car, front, back, turn, load) {
    const last = M.vehicleLength(car), k = v.k;
    c.save();
    c.translate(v.X(front.x), v.Y(front.y)); c.rotate(-Math.atan2(front.y - back.y, front.x - back.x)); c.scale(k, k);
    c.lineJoin = 'round';
    const box = (x0, x1, y0, y1, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, r); c.fill(); };
    const dark = '#232b31', glass = '#bfe0ec';
    const cab = (nose, rear, top, colour) => {
      c.fillStyle = colour; c.beginPath();
      c.moveTo(rear, 0.05); c.lineTo(rear, top + 0.2); c.quadraticCurveTo(rear, top, rear + 0.2, top);
      c.lineTo(nose - 0.45, top); c.quadraticCurveTo(nose - 0.2, top, nose - 0.12, top + 0.3); c.lineTo(nose, -1); c.lineTo(nose, 0.05); c.closePath(); c.fill();
      c.fillStyle = glass; c.beginPath(); c.moveTo(nose - 0.95, top + 0.3); c.lineTo(nose - 0.36, top + 0.3); c.lineTo(nose - 0.16, -1.15); c.lineTo(nose - 0.95, -1.15); c.closePath(); c.fill();
      box(nose - 0.12, nose + 0.06, -0.45, -0.2, 0.05, '#ffe9a8');
    };
    const write = (text, x, y, size, colour) => { c.fillStyle = colour; c.font = `700 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y); };
    const label = `${T.short(car.tonnes * load)} t`;
    if (car.look === 'truck') {
      box(-last - 1.2, 0.9, -0.12, 0.12, 0.05, dark);
      cab(1.15, -0.95, -2.35, '#d8452e');
      box(-last - 1.25, -1.1, -2.85, -0.12, 0.1, '#f4f1e8'); box(-last - 1.25, -1.1, -0.62, -0.42, 0, '#d8452e');
      write(label, (-last - 2.35) / 2, -1.72, 1.15, '#2a3238');
    } else if (car.look === 'tipper') {
      box(-last - 1, 0.9, -0.12, 0.14, 0.05, dark);
      cab(1.2, -1.05, -2.5, '#e0a100');
      c.fillStyle = '#7d6a54'; c.beginPath(); c.moveTo(-last - 0.9, -2.1); c.quadraticCurveTo(-3.6, -3.2, -1.5, -2.1); c.fill();
      c.fillStyle = '#4b5a66'; c.beginPath(); c.moveTo(-1.2, -2.3); c.lineTo(-1.4, -0.15); c.lineTo(-last - 0.7, -0.15); c.lineTo(-last - 1.3, -2.3); c.closePath(); c.fill();
      write(label, -last / 2 - 1.2, -1.2, 1.15, '#ffffff');
    } else if (car.look === 'artic') {
      box(-5, 0.9, -0.1, 0.14, 0.05, dark); cab(1.3, -1, -2.75, '#1f5f8b');
      box(-last - 1.2, -1.7, -3.3, -0.2, 0.08, '#eef1ee'); box(-last - 1.2, -1.7, -0.42, -0.1, 0, '#1f5f8b');
      write(label, -last / 2 - 1.5, -1.85, 1.5, '#1f3b4f');
    } else {
      box(-last - 1.5, 1.5, -0.35, 0.1, 0.06, dark);
      for (const x of [-1.6, -last + 1.6]) box(x - 0.25, x + 0.25, -2.2, -0.3, 0.05, '#3b454c');
      const m = -last / 2;
      c.fillStyle = '#5a4a44'; c.beginPath(); c.moveTo(m - 2.7, -3.4); c.lineTo(m + 2.7, -3.4); c.quadraticCurveTo(m + 2.3, -0.5, m, -0.45); c.quadraticCurveTo(m - 2.3, -0.5, m - 2.7, -3.4); c.fill();
      c.fillStyle = '#ff9a2e'; c.beginPath(); c.ellipse(m, -3.4, 2.6, 0.3, 0, 0, 7); c.fill();
      c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(m - 0.4, -3.42, 1.5, 0.15, 0, 0, 7); c.fill();
      write(label, m, -2.05, 1.1, '#ffd9a8');
    }
    for (const a of car.axles) {
      c.save(); c.translate(-a.at, 0); c.rotate(turn);
      c.fillStyle = '#1b2024'; c.beginPath(); c.arc(0, 0, 0.5, 0, 7); c.fill();
      c.fillStyle = car.look === 'slag' ? '#59646b' : '#c5ccd0'; c.beginPath(); c.arc(0, 0, 0.27, 0, 7); c.fill();
      c.fillStyle = '#1b2024'; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(0.12, -0.035, 0.12, 0.07); }
      c.restore();
    }
    c.restore();
  }

  // ---------- The whole picture ----------
  const keyFor = (W, H, ratio, v, level, dark) => [W, H, ratio, v.k, v.ox, v.oy, level.id, dark].join();
  const prepare = (W, H, ratio, v, level, dark) =>
    layer('land', keyFor(W, H, ratio, v, level, dark), W, H, ratio, l => paintLandscape(l, W, H, v, level, dark ? DARK : LIGHT));

  function scene(c, W, H, ratio, v, S) {
    const P = S.dark ? DARK : LIGHT, level = S.level;
    const key = keyFor(W, H, ratio, v, level, S.dark);
    c.setTransform(ratio, 0, 0, ratio, 0, 0); c.globalAlpha = 1;
    if (S.look < 1) c.drawImage(layer('sheet', key, W, H, ratio, l => paintSheet(l, W, H, v, level, P)), 0, 0, W, H);
    if (S.look > 0) {
      c.globalAlpha = S.look;
      c.drawImage(prepare(W, H, ratio, v, level, S.dark), 0, 0, W, H);
      if (level.water !== null) waves(c, v, level, P, S.time);
      c.globalAlpha = 1;
    }
    if (S.sim) collapsed(c, v, P, S);
    else standing(c, v, P, S);
    if (S.look < 1 && !S.run) sheetNotes(c, v, P, S);
  }

  function waves(c, v, level, P, time) {
    const [x0, x1] = waterEdges(level), y = v.Y(level.water);
    c.strokeStyle = P.glint; c.lineWidth = 1.4; c.beginPath();
    for (let i = 0; i < level.span * 0.8; i++) {
      const x = x0 + ((i * 1.93 + time * 0.25) % (x1 - x0)), row = 6 + (i * 7) % 26, w = (0.35 + 0.25 * Math.sin(time + i)) * v.k;
      if (v.wy(y + row) < R.groundAt(level, x) + 0.2 || x + w / v.k > x1) continue;
      c.moveTo(v.X(x), y + row); c.lineTo(v.X(x) + w, y + row);
    }
    c.stroke();
  }

  function standing(c, v, P, S) {
    const { model, forces } = S;
    const at = model.nodes.map((q, i) => (S.shown ? S.shown[i] : q));
    model.members.forEach((m, i) => { if (m.road && !m.broken) road(c, v, P, at[m.a], at[m.b], forces && forces[i]); });
    // The vehicle drives between the two girders, so the members in front cover it
    if (S.run) {
      const car = S.run.vehicle, height = x => roadLevel(model, at, x) + 0.5;
      const front = { x: S.run.s, y: height(S.run.s) }, end = S.run.s - M.vehicleLength(car);
      vehicle(c, v, P, car, front, { x: end, y: height(end) }, S.run.s * 2, S.run.factor);
    }
    model.members.forEach((m, i) => {
      if (m.road) return;
      const A = at[m.a], B = at[m.b];
      if (m.broken) {
        if (m.loose) return;
        const part = (p, q) => ({ x: p.x + (q.x - p.x) * 0.42, y: p.y + (q.y - p.y) * 0.42 - 0.15 });
        member(c, v, P, A, part(A, B), m.mat, m.size); member(c, v, P, B, part(B, A), m.mat, m.size);
        return;
      }
      if (S.selected === m.design) { c.strokeStyle = P.keep; c.lineWidth = thickness(v, m.mat, m.size) + 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(v.X(A.x), v.Y(A.y)); c.lineTo(v.X(B.x), v.Y(B.y)); c.stroke(); c.lineCap = 'butt'; }
      member(c, v, P, A, B, m.mat, m.size, forces && forces[i]);
    });
    if (S.look < 1) { c.globalAlpha = 1 - S.look; S.level.anchors.forEach(a => bearing(c, v, P, a)); c.globalAlpha = 1; }
    const r = Math.max(2.6, Math.min(4.6, v.k * 0.13));
    model.nodes.forEach((q, i) => { if (!q.gone) joint(c, v, P, at[i], r); });
    if (forces) percent(c, v, P, S, at);
  }

  function roadLevel(model, at, x) {
    for (const m of model.members) if (m.road && x >= m.x0 && x <= m.x0 + m.L) {
      const t = (x - m.x0) / m.L;
      return at[m.a].y * (1 - t) + at[m.b].y * t;
    }
    return 0;
  }

  function percent(c, v, P, S, at) {
    const { model, forces } = S;
    const rank = model.members.map((m, i) => i).filter(i => !model.members[i].broken && forces[i].use >= 0.05).sort((a, b) => forces[b].use - forces[a].use);
    const most = !S.run ? rank.length : S.all ? Math.max(4, Math.round(S.level.span * v.k / 60)) : 1, taken = []; // only as many as fit
    for (const i of rank.slice(0, most)) {
      const m = model.members[i], x = (v.X(at[m.a].x) + v.X(at[m.b].x)) / 2, y = (v.Y(at[m.a].y) + v.Y(at[m.b].y)) / 2 + (m.road ? 13 : 0);
      if (taken.some(t => Math.abs(t[0] - x) < 34 && Math.abs(t[1] - y) < 17)) continue;
      taken.push([x, y]);
      const colour = forces[i].N >= 0 ? P.pull : P.push;
      tag(c, T.percent(forces[i].use), x, y, colour, P.label, 12, colour);
    }
  }

  function sheetNotes(c, v, P, S) {
    c.globalAlpha = 1 - S.look;
    if (S.ghost) {
      c.setLineDash([6, 6]); c.lineWidth = 3;
      for (const g of S.ghost) {
        c.strokeStyle = g.mat ? P[g.mat][S.dark ? 0 : 1] : P.keep;
        c.beginPath(); c.moveTo(v.X(g.ax), v.Y(g.ay)); c.lineTo(v.X(g.bx), v.Y(g.by)); c.stroke();
      }
      c.setLineDash([]);
    }
    if (S.mirror) {
      const x = v.X(S.level.span / 2);
      c.setLineDash([12, 4, 2, 4]); c.strokeStyle = P.ink2; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, v.oy + 400); c.stroke(); c.setLineDash([]);
    }
    if (S.freeMotion) S.freeMotion.forEach((m, i) => {
      const size = Math.hypot(m.x, m.y), q = S.model.nodes[i];
      if (size < 0.25 || !q) return;
      const x = v.X(q.x), y = v.Y(q.y), dx = m.x / size, dy = -m.y / size, l = 14 + 12 * size;
      c.strokeStyle = c.fillStyle = P.free; c.lineWidth = 2.4;
      for (const s of [-1, 1]) {
        const ex = x + s * dx * l, ey = y + s * dy * l;
        c.beginPath(); c.moveTo(x + s * dx * 7, y + s * dy * 7); c.lineTo(ex, ey); c.stroke();
        c.beginPath(); c.moveTo(ex + s * dx * 6, ey + s * dy * 6); c.lineTo(ex - dy * 5, ey + dx * 5); c.lineTo(ex + dy * 5, ey - dx * 5); c.fill();
      }
    });
    if (S.failed !== undefined && S.failed !== null) {
      const m = S.model.members[S.failed];
      if (m) {
        const A = S.model.nodes[m.a], B = S.model.nodes[m.b], x = v.X((A.x + B.x) / 2), y = v.Y((A.y + B.y) / 2);
        c.strokeStyle = P.push; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 24, 0, 7); c.stroke();
      }
    }
    if (S.from) {
      const A = S.from;
      if (S.to) {
        const lines = [[A, S.to], ...(S.toMirror ? [S.toMirror] : [])];
        c.strokeStyle = S.bad ? P.bad : P.draft; c.lineWidth = S.bad ? 2 : 3; c.setLineDash(S.bad ? [5, 5] : []);
        c.beginPath(); for (const [p, q] of lines) { c.moveTo(v.X(p.x), v.Y(p.y)); c.lineTo(v.X(q.x), v.Y(q.y)); } c.stroke(); c.setLineDash([]);
        for (const [p, q] of lines) { joint(c, v, P, p, 6, S.bad ? P.bad : P.keep); joint(c, v, P, q, 6, S.bad ? P.bad : P.keep); }
        const L = Math.hypot(S.to.x - A.x, S.to.y - A.y);
        if (L) tag(c, `${T.num(L, 1)} m`, v.X((A.x + S.to.x) / 2), v.Y((A.y + S.to.y) / 2) - 18, S.bad ? P.bad : P.ink, P.label, 13, S.bad ? P.bad : P.ink2);
      } else { c.strokeStyle = P.keep; c.lineWidth = 3; c.beginPath(); c.arc(v.X(A.x), v.Y(A.y), 9, 0, 7); c.stroke(); }
    } else if (S.hover) { c.strokeStyle = P.keep; c.lineWidth = 2.5; c.beginPath(); c.arc(v.X(S.hover.x), v.Y(S.hover.y), 9, 0, 7); c.stroke(); }
    if (S.grab) {
      const { from: A, to: B, why } = S.grab, x = v.X(B.x), y = v.Y(B.y);
      if (why) { c.setLineDash([5, 5]); c.strokeStyle = P.bad; c.lineWidth = 2; c.beginPath(); c.moveTo(v.X(A.x), v.Y(A.y)); c.lineTo(x, y); c.stroke(); c.setLineDash([]); }
      c.strokeStyle = why ? P.bad : P.keep; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 10, 0, 7); c.stroke();
    }
    if (S.cursor) { const x = v.X(S.cursor.x), y = v.Y(S.cursor.y); c.strokeStyle = P.ink; c.lineWidth = 2; c.strokeRect(x - 9, y - 9, 18, 18); }
    c.globalAlpha = 1;
  }

  function collapsed(c, v, P, S) {
    const { sim } = S, { points, bars, model } = sim;
    for (const b of bars) if (b.member !== undefined && model.members[b.member].road) road(c, v, P, points[b.a], points[b.b]);
    const front = points[sim.wheels[0]], back = points[sim.wheels[sim.wheels.length - 1]];
    vehicle(c, v, P, S.run.vehicle, front, back, front.x * 2, S.run.factor);
    for (const b of bars) if (b.member !== undefined && !model.members[b.member].road) { const m = model.members[b.member]; member(c, v, P, points[b.a], points[b.b], m.mat, m.size); }
    const r = Math.max(2.4, Math.min(4.2, v.k * 0.12));
    model.nodes.forEach((q, i) => joint(c, v, P, points[i], r));
    if (S.level.water !== null) {
      // Whatever is under water looks bluish
      const [x0, x1] = waterEdges(S.level), y = v.Y(S.level.water);
      c.save(); c.globalAlpha = 0.45 * S.look; c.fillStyle = P.water[0]; c.beginPath(); c.moveTo(v.X(x0), y);
      for (let x = x0; x <= x1; x += 0.5) c.lineTo(v.X(x), v.Y(R.groundAt(S.level, x)));
      c.lineTo(v.X(x1), y); c.fill(); c.restore();
      for (const s of sim.splashes) {
        const t = sim.time - s.t; if (t > 1.1) continue;
        const reach = Math.min(2.2, 0.5 + Math.sqrt(s.size) * 0.4);
        c.fillStyle = P.glint;
        for (let i = 0; i < 9; i++) {
          const a = (i / 8 - 0.5) * 1.9, px = s.x + Math.sin(a) * reach * 1.6 * t, py = S.level.water + Math.cos(a) * reach * 3.4 * t - 4.9 * t * t;
          if (py > S.level.water) { c.beginPath(); c.arc(v.X(px), v.Y(py), Math.max(1.4, 0.13 * v.k * (1.1 - t)), 0, 7); c.fill(); }
        }
      }
    }
  }

  // A small picture of a level for the list
  function thumbnail(canvas, level, design, dark) {
    const ratio = Math.min(2, root.devicePixelRatio || 1), W = canvas.clientWidth || 150, H = canvas.clientHeight || 74, P = dark ? DARK : LIGHT;
    canvas.width = W * ratio; canvas.height = H * ratio;
    const c = canvas.getContext('2d'); c.scale(ratio, ratio);
    const v = fit(level, W, H, 6);
    c.fillStyle = P.paper; c.fillRect(0, 0, W, H);
    if (level.water !== null) { c.fillStyle = P.water[0]; c.globalAlpha = 0.5; c.fillRect(v.X(0), v.Y(level.water), v.X(level.span) - v.X(0), H); c.globalAlpha = 1; }
    groundPath(c, v, level); c.fillStyle = P.grid; c.fill();
    const line = (ax, ay, bx, by, w, colour) => { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.moveTo(v.X(ax), v.Y(ay)); c.lineTo(v.X(bx), v.Y(by)); c.stroke(); };
    for (const a of level.anchors) if (a.pier) line(a.x, a.y, a.x, R.groundAt(level, a.x), 4, P.hatch);
    for (const d of design || []) line(d.ax, d.ay, d.bx, d.by, d.mat === 'cable' ? 0.8 : 1.8, P[d.mat][1]);
    line(0, 0, level.span, 0, 2.6, P.road);
  }

  function fit(level, W, H, pad) {
    const lowest = Math.min(...level.bed.map(b => b[1])), top = Math.max(level.area.top, 4.5);
    const x0 = level.area.left - level.span * 0.06, x1 = level.area.right + level.span * 0.06;
    const k = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad - (pad > 10 ? 30 : 0)) / (top - lowest));
    // On tall screens the bridge sits above the middle, which leaves room for the result below it
    const room = H - 2 * pad - (pad > 10 ? 30 : 0) - k * (top - lowest), above = room > H * 0.3 ? 0.3 : 0.5;
    return makeView(k, W / 2 - k * (x0 + x1) / 2, pad + room * above + k * top);
  }

  function makeView(k, ox, oy) {
    return { k, ox, oy, X: x => ox + x * k, Y: y => oy - y * k, wx: px => (px - ox) / k, wy: py => (oy - py) / k };
  }

  root.Draw = { scene, prepare, thumbnail, fit, makeView, LIGHT, DARK, FONT };
})(window);
