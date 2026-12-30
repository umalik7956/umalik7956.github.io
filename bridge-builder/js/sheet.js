// The calculation sheet: a page to print with the drawing, the largest forces and the bearings
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const M = node ? require('./mechanics.js') : root.Mechanics, T = node ? require('./text.js') : root.Lang;

  const PULL = '#1f66c7', PUSH = '#cf3328', INK = '#1d2d35', IDLE = '#7c8b92';
  const THICK = { timber: [4, 6, 8], steel: [3, 5, 7], concrete: [6, 8, 10], cable: [1.5, 2.2, 3] };
  const escape = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const force = n => (n < 0.05 ? '–' : T.num(n, n < 9.95 ? 1 : 0));
  const share = use => T.percent(Math.min(use, 0.99)); // the bridge holds, so nothing is at 100 %

  // Members from left to right, so that a number is easy to find in the drawing
  function numbered(all) {
    const { nodes, members } = all.model, middle = m => [(nodes[m.a].x + nodes[m.b].x) / 2, (nodes[m.a].y + nodes[m.b].y) / 2];
    return members.map((m, i) => ({ m, e: all.members[i], at: middle(m) })).filter(o => !o.m.road)
      .sort((p, q) => p.at[0] - q.at[0] || q.at[1] - p.at[1]);
  }

  function drawing(level, all, list) {
    const { nodes } = all.model, used = nodes.filter((q, i) => !q.anchor || all.anchors.some(a => a.node === i));
    const xs = used.map(q => q.x), ys = used.map(q => q.y), low = Math.min(...level.bed.map(b => b[1]));
    const x0 = Math.min(0, ...xs) - level.span * 0.09, x1 = Math.max(level.span, ...xs) + level.span * 0.09;
    const k = 1000 / (x1 - x0), top = Math.max(0, ...ys) * k + 28, H = Math.round(top - low * k + 52);
    const X = x => +((x - x0) * k).toFixed(1), Y = y => +(top - y * k).toFixed(1);
    const line = (a, b, colour, w, more = '') => `<line x1="${X(a.x)}" y1="${Y(a.y)}" x2="${X(b.x)}" y2="${Y(b.y)}" stroke="${colour}" stroke-width="${w}" ${more}/>`;
    const text = (s, x, y, size, colour) => `<text x="${x}" y="${y}" font-size="${size}" fill="${colour}" text-anchor="middle" dominant-baseline="central">${s}</text>`;
    const out = [];
    const ground = [[x0, 0], [0, 0], ...level.bed, [level.span, 0], [x1, 0]].map(p => `${X(p[0])},${Y(p[1])}`).join(' ');
    out.push(`<polygon points="${ground} 1000,${H - 34} 0,${H - 34}" fill="#eef1ee"/><polyline points="${ground}" fill="none" stroke="${INK}" stroke-width="1.6"/>`);
    if (level.water !== null) out.push(`<line x1="${X(0)}" y1="${Y(level.water)}" x2="${X(level.span)}" y2="${Y(level.water)}" stroke="#6b9fc0" stroke-width="1.2" stroke-dasharray="14 6"/>`);
    out.push(line({ x: 0, y: 0 }, { x: level.span, y: 0 }, INK, 7));
    for (const { m, e } of list)
      out.push(line(nodes[m.a], nodes[m.b], Math.max(e.pull, e.push) < 0.05 ? IDLE : e.pull >= e.push ? PULL : PUSH, THICK[m.mat][m.size], 'stroke-linecap="round"'));
    for (const q of used) out.push(`<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="4.5" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
    const taken = [];
    const free = (x, y) => !taken.some(t => Math.abs(t[0] - x) < 25 && Math.abs(t[1] - y) < 19);
    all.anchors.forEach((a, i) => {
      const q = nodes[a.node], x = X(q.x), y = Y(q.y), left = q.x < level.span / 2 ? -1 : 1;
      out.push(`<path d="M${x} ${y + 5}l-10 15h20z" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`);
      if (!q.fixX) out.push(`<path d="M${x - 11} ${y + 24}h22" stroke="${INK}" stroke-width="1.6"/>`);
      const lx = q.fixY && q.x > 0 && q.x < level.span ? x + 24 : x + left * 24;
      out.push(text(String.fromCharCode(65 + i), lx, y + 15, 17, INK)); taken.push([lx, y + 15]);
    });
    list.forEach(({ m }, i) => {
      const a = nodes[m.a], b = nodes[m.b];
      const spots = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74].map(t => [X(a.x + (b.x - a.x) * t), Y(a.y + (b.y - a.y) * t)]);
      const [x, y] = spots.find(p => free(...p)) || spots[0], w = i < 9 ? 18 : i < 99 ? 24 : 32;
      taken.push([x, y]);
      out.push(`<rect x="${x - w / 2}" y="${y - 9}" width="${w}" height="18" rx="3" fill="#fff" stroke="${INK}" stroke-width=".8"/>`, text(i + 1, x, y, 13, INK));
    });
    const d = H - 16, l = X(0), r = X(level.span);
    out.push(`<path d="M${l} ${d}H${r}M${l} ${d - 7}v14M${r} ${d - 7}v14" stroke="${INK}" stroke-width="1" fill="none"/>`,
      `<rect x="${(l + r) / 2 - 34}" y="${d - 11}" width="68" height="22" fill="#fff"/>`, text(`${level.span} m`, (l + r) / 2, d, 16, INK));
    return `<svg viewBox="0 0 1000 ${H}" role="img" aria-label="${escape(T.w.sheet.drawing)}">${out.join('')}</svg>`;
  }

  // Returns the page as HTML, or null if the bridge does not carry its vehicle
  function html(level, design, vehicle, link, today) {
    const all = M.survey(level, design, vehicle);
    if (!all || all.members.some(e => e.use >= 1)) return null;
    const { nodes } = all.model;
    all.anchors.sort((a, b) => nodes[a.node].x - nodes[b.node].x || nodes[b.node].y - nodes[a.node].y);
    const S = T.w.sheet, list = numbered(all), cost = M.cost(level, design), limit = M.loadLimit(level, design, vehicle);
    const road = all.model.members.map((m, i) => ({ m, e: all.members[i] })).filter(o => o.m.road);
    const stars = level.free ? 0 : cost <= level.stars[1] ? 3 : cost <= level.stars[0] ? 2 : 1;
    const used = list.map((o, i) => [o.e.use, i]).sort((p, q) => q[0] - p[0])[0], roadUse = Math.max(...road.map(o => o.e.use));
    const cells = ({ m, e }) => [force(e.pull), force(e.push), force(m.res.tension), force(m.res.compression), share(e.use), `${T.num(e.at, 1)} m`];
    const row = (first, second, length, rest) => `<tr><td>${first}</td><td>${second}</td><td>${length}</td>${rest.map(c => `<td>${c}</td>`).join('')}</tr>`;
    const head = (...names) => `<thead><tr>${names.map(n => `<th scope="col">${n}</th>`).join('')}</tr></thead>`;
    const fact = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
    const L = m => `${T.num(m.L, 1)} m`;
    const tonnes = limit && vehicle.tonnes * limit.factor;
    return `<header><h1>${S.title}: ${T.place(level).name}</h1><time>${today}</time></header>
      <dl>${fact(T.w.span, `${level.span} m`)}${fact(S.vehicle, `${T.w.vehicles[level.vehicle]}, ${T.short(vehicle.tonnes)} t`)}${fact(S.road, S.roadText(M.ROADS[level.road].label, T.short(level.roadWeight)))}${fact(S.cost, `${T.euro(cost)} ${stars ? `<span role="img" aria-label="${T.w.starsOf(stars)}">${'★'.repeat(stars)}</span>` : `(${S.noStars})`}`)}</dl>
      <figure>${drawing(level, all, list)}<figcaption>${S.drawing}</figcaption></figure>
      <h2>${S.result}</h2>
      <ul><li>${used && used[0] >= roadUse ? S.highest(used[1] + 1, share(used[0])) : S.highestRoad(share(roadUse))}</li>
        <li>${S.sag(T.num(Math.max(1, Math.round(all.sag * 1000))), T.num(M.SAG_LIMIT * level.span * 1000))}</li>
        ${limit ? `<li>${S.limit(T.num(tonnes, tonnes < 100 ? 1 : 0), T.num(limit.factor, 2))}</li>` : ''}</ul>
      <h2>${S.members}</h2>
      <div class="wide-table"><table class="members">${head(S.no, S.section, S.length, S.pull, S.push, S.canPull, S.canPush, S.use, S.at)}
        <tbody>${list.map((o, i) => row(i + 1, `${T.w.materials[o.m.mat]} ${T.size(o.m.mat, o.m.size)}`, L(o.m), cells(o))).join('')}
        ${road.map(o => row('–', S.roadRow(o.m.x0, o.m.x0 + o.m.L), L(o.m), cells(o))).join('')}</tbody></table></div>
      <p class="note">${S.note}</p>
      <h2>${S.bearings}</h2>
      <div class="wide-table"><table>${head(S.bearing, S.up, S.down, S.side)}
        <tbody>${all.anchors.map((a, i) => `<tr><td>${String.fromCharCode(65 + i)}</td><td>${force(a.up)}</td><td>${force(a.down)}</td><td>${nodes[a.node].fixX ? force(a.side) : S.roller}</td></tr>`).join('')}</tbody></table></div>
      <p class="note">${S.bearingNote}</p>
      <h2>${S.how}</h2>
      <ul>${S.points.map(p => `<li>${p}</li>`).join('')}</ul>
      <h2>${S.guaranteeTitle}</h2>
      <p>${S.guarantee} <a href="${S.liability}" target="_blank" rel="noopener">${S.liability}</a></p>
      ${link ? `<p class="address">${escape(link)}</p>` : ''}`;
  }

  const api = { html };
  if (node) module.exports = api;
  root.Sheet = api;
})(typeof window !== 'undefined' ? window : globalThis);
