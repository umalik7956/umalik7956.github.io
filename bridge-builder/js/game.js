// The game: input, undo, driving, results and saved progress
(function () {
  'use strict';
  const M = Mechanics, R = Rules, T = Lang, { LEVELS, VEHICLES } = Levels, $ = id => document.getElementById(id);
  const canvas = $('view'), stage = $('stage'), ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), night = matchMedia('(prefers-color-scheme: dark)');

  const { euro, kN, percent } = T;
  const starText = (n, of = 3) => '★'.repeat(n) + (n < of ? `<i>${'★'.repeat(of - n)}</i>` : '');

  // ---------- Saved progress ----------
  const STORE = 'bridge-builder';
  let saved = { levels: {}, sound: true, current: 'farm' };
  try { saved = { ...saved, ...JSON.parse(localStorage.getItem(STORE) || '{}') }; } catch { /* start fresh */ }
  if (!saved.levels || typeof saved.levels !== 'object') saved.levels = {};
  const asked = new URLSearchParams(location.search).get('lang');
  for (const l of [(navigator.language || '').slice(0, 2), saved.lang, asked]) T.use(l); // the last one that exists counts
  let started = false; // nothing is stored until the player does something
  const save = () => { if (started) try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch { /* private window: play without saving */ } };
  const record = level => saved.levels[level.id] || (saved.levels[level.id] = { design: [], best: null });

  // Saved designs may come from an older version of the levels, so each member is checked again
  function clean(level, design) {
    let out = [];
    for (const d of Array.isArray(design) ? design : []) {
      if (!d || ![d.ax, d.ay, d.bx, d.by].every(Number.isFinite)) continue;
      if (!M.MATERIALS[d.mat] || !M.MATERIALS[d.mat].sizes[d.size]) continue;
      const r = R.add(level, out, d);
      if (!r.why) out = r.design;
    }
    return out;
  }

  // ---------- State ----------
  let level, vehicle, design = [], model, past = [], future = [];
  let tool = { mat: 'timber', size: 1, erase: false, move: false }, mirror = false;
  let mode = 'build', look = 0, run = null, sim = null, wait = 0, limit = null, ramp = 0, shake = 0, time = 0, bend = 10;
  let selected = null, from = null, to = null, why = null, hover = null, cursor = null, tested = null;
  let grab = null, fails = 0, helping = false; // joint being moved, failed drives on this sheet, dashed help lines
  let guest = false; // the drawing came from a link and has not been changed yet
  let view, fitted = true, W = 1, H = 1, ratio = 1, dirty = true, messageUntil = 0;

  // shared: a drawing from a link. It is only saved once the player changes it.
  function open(id, shared) {
    level = LEVELS.find(l => l.id === id) || LEVELS[0];
    vehicle = VEHICLES[level.vehicle];
    saved.current = level.id;
    const mine = clean(level, record(level).design);
    design = shared || mine; guest = !!shared; if (!shared) clearAddress();
    past = shared && mine.length ? [mine] : []; future = []; tested = null; selected = from = to = cursor = grab = null; fails = 0; helping = false;
    if (!level.materials.includes(tool.mat)) tool.mat = level.materials[0];
    tool.erase = tool.move = false;
    title();
    toBuild();
    refit();
    changed();
    save();
    if (guest) card(() => [`<h2>${T.w.guest}</h2><p>${T.w.guestText}</p>`, [...(mine.length ? [[T.w.ownDrawing, () => open(level.id)]] : []), [T.w.close, () => card(null)]]], 'small');
  }

  function title() {
    $('sheetNo').textContent = T.w.sheetOf(LEVELS.indexOf(level) + 1, LEVELS.length);
    $('levelName').textContent = T.place(level).name;
    $('spanText').textContent = `${level.span} m`;
    $('loadText').innerHTML = `<span class="wide">${T.w.vehicles[level.vehicle]}, </span>${T.short(vehicle.tonnes)} t`;
  }

  // Puts every text on the page in the chosen language
  function speak() {
    document.documentElement.lang = T.lang; document.title = T.w.title;
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = T.w[e.dataset.t];
    for (const e of document.querySelectorAll('[data-label]')) { e.setAttribute('aria-label', T.w[e.dataset.label]); if (e.tagName === 'BUTTON') e.title = T.w[e.dataset.label]; }
    if (!level) return;
    title(); tools(); vehicleText(); messageUntil = 0; say(); dirty = true;
    if (!$('card').hidden) card(shownCard, $('card').dataset.place); else goText();
  }

  function changed() {
    model = M.buildModel(level, design);
    if (!guest) record(level).design = design;
    tools(); say(); dirty = true;
  }

  const alike = (a, b) => a.length === b.length && a.every(d => b.some(e => R.same(d, e) && d.mat === e.mat && d.size === e.size));

  function edit(next) {
    if (alike(next, design)) { tools(); dirty = true; return; } // nothing to undo
    past.push(design); if (past.length > 200) past.shift();
    future = []; design = next; tested = null; own();
    changed(); save();
  }

  // From now on the drawing is the player's own
  function own() { if (guest) { guest = false; clearAddress(); } }

  function travel(back) {
    const a = back ? past : future, b = back ? future : past;
    if (!a.length || mode !== 'build') return;
    b.push(design); design = a.pop(); own();
    selected = from = to = grab = null; tested = null; card(null);
    changed(); save();
  }

  // ---------- Building ----------
  const twin = d => design.findIndex(e => R.same(e, R.mirrored(level, d)));

  function build(a, b) {
    const d = { ax: a.x, ay: a.y, bx: b.x, by: b.y, mat: tool.mat, size: tool.size };
    const made = R.add(level, design, d);
    if (made.why) { refuse(made.why); return false; }
    let next = made.design;
    if (mirror) { const other = R.add(level, next, R.mirrored(level, d)); if (!other.why) next = other.design; }
    edit(next); sound('tick');
    return true;
  }

  // ---------- Moving joints ----------
  const hasJoint = p => R.joints(level, design).has(M.keyOf(p.x, p.y));

  function lift(j) {
    if (R.fixed(level, j.x, j.y)) { refuse(['fixed']); return false; }
    select(null); grab = { from: j, to: j, why: null, design, model }; dirty = true;
    return true;
  }

  // Shows the bridge as it would be with the joint at this point
  function carry(point) {
    const { from: a } = grab, middle = level.span / 2, twin = { x: level.span - a.x, y: a.y }, pairs = [];
    if (mirror && a.x === middle) point = { x: middle, y: point.y };
    if (point.x === grab.to.x && point.y === grab.to.y) return;
    pairs.push([a, point]);
    if (mirror && a.x !== middle && hasJoint(twin) && !R.fixed(level, twin.x, twin.y)) pairs.push([twin, { x: level.span - point.x, y: point.y }]);
    const made = R.move(level, design, pairs);
    grab = { from: a, to: point, why: made.why, design: made.design, model: made.why ? model : M.buildModel(level, made.design) };
    $('costText').textContent = euro(M.cost(level, grab.design));
    dirty = true;
  }

  function drop(keep) {
    const g = grab; grab = null; dirty = true;
    if (!g) return;
    const moved = g.to.x !== g.from.x || g.to.y !== g.from.y;
    if (keep && moved && !g.why) { edit(g.design); sound('tick'); } else { if (keep) refuse(g.why); tools(); }
    say();
  }

  function remove(i) {
    if (i === null || !design[i]) return;
    const gone = new Set([i]);
    if (mirror) { const t = twin(design[i]); if (t >= 0) gone.add(t); }
    selected = null; card(null);
    edit(design.filter((_, j) => !gone.has(j)));
  }

  function choose(change) {
    Object.assign(tool, change, { erase: false, move: false }); drop(false);
    if (selected !== null) {
      const d = { ...design[selected], ...change }, why = R.problem(level, d);
      if (why) refuse(why);
      else {
        const t = mirror ? twin(d) : -1, i = selected;
        edit(design.map((e, j) => (j === i || j === t ? { ...e, ...change } : e)));
        select(i);
      }
    }
    tools();
  }

  // Dashed lines that are still to be drawn: for the first bridge, as long as the player
  // follows them, and for the others when the player has asked for help
  function guide() {
    const lines = level.starter ? level.starter.map(([ax, ay, bx, by]) => ({ ax, ay, bx, by })) : helping ? Examples.lines(level.id) : [];
    if (!helping && (record(level).best || design.some(d => !lines.some(l => R.same(l, d))))) return [];
    const on = (d, x, y) => (d.ax === x && d.ay === y) || (d.bx === x && d.by === y) || R.inside(d, x, y);
    return lines.filter(l => !design.some(d => on(d, l.ax, l.ay) && on(d, l.bx, l.by)));
  }

  function select(i) {
    selected = i; from = to = null; dirty = true;
    if (i === null) return card(null);
    card(() => about(i), 'small');
  }

  function about(i) {
    const d = design[i], m = M.MATERIALS[d.mat], L = Math.hypot(d.bx - d.ax, d.by - d.ay), r = M.resistance(d.mat, d.size, L);
    const p = tested && tested.peak[model.members.findIndex(q => q.design === i)];
    let text = `<p>${T.w.canTake(kN(r.tension), r.compression && kN(r.compression))}</p>`;
    if (p && p.use > 0.005) {
      text += `<div class="meter"><i style="width:${Math.min(100, p.use * 100)}%;background:var(--${p.N >= 0 ? 'pull' : 'push'})"></i></div>
        <p>${T.w.wasUsed(p.N >= 0, kN(p.N), percent(p.use))}</p>`;
    } else if (p) text += `<p>${T.w.noWork}</p>`;
    return [`<h2>${T.w.materials[d.mat]}, ${T.size(d.mat, d.size)}</h2><p>${T.w.long(T.num(L, 1))}, ${euro(L * m.sizes[d.size].price)}. ${T.w.change}</p>${text}`,
      [[T.w.remove, () => remove(selected)], [T.w.close, () => select(null)]]];
  }

  // ---------- Tool bar and texts ----------
  function tools() {
    const pick = (box, list) => {
      const had = box.contains(document.activeElement) ? [...box.children].indexOf(document.activeElement) : -1;
      box.replaceChildren(...list.map(o => {
        const b = document.createElement('button');
        b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', o.on); b.setAttribute('aria-label', o.label); b.title = o.label;
        b.innerHTML = o.html; b.onclick = o.act;
        return b;
      }));
      if (had >= 0 && box.children[had]) box.children[had].focus();
    };
    const now = selected !== null && design[selected] ? design[selected] : tool;
    pick($('materials'), level.materials.map(k => ({ on: !tool.erase && !tool.move && now.mat === k, label: `${T.w.materials[k]}, ${T.w.grades[k]}`,
      html: `<i class="swatch ${k}"></i>${T.w.materials[k]}`, act: () => choose({ mat: k }) })));
    pick($('sizes'), M.MATERIALS[now.mat].sizes.map((s, i) => ({ on: !tool.erase && !tool.move && now.size === i, label: T.w.perMetre(T.size(now.mat, i), euro(s.price)),
      html: `${Math.round(s.b * 1000)} mm<small>${euro(s.price)}/m</small>`, act: () => choose({ size: i }) })));
    $('erase').setAttribute('aria-pressed', tool.erase); $('move').setAttribute('aria-pressed', tool.move);
    $('mirror').setAttribute('aria-pressed', mirror);
    $('undo').disabled = !past.length; $('redo').disabled = !future.length; $('clear').disabled = !design.length;
    $('sound').setAttribute('aria-pressed', saved.sound);
    const cost = M.cost(level, design), best = record(level).best;
    $('costText').textContent = euro(cost);
    $('targetShort').textContent = T.w.cost;
    if (level.free) { $('targetLabel').textContent = T.w.target; $('targetText').textContent = T.w.noTarget; }
    else {
      const [two, three] = level.stars, n = cost <= three ? 3 : cost <= two ? 2 : 1;
      $('targetShort').innerHTML = `<span class="stars">${'★'.repeat(n)}</span> ${n === 1 ? `★★ ${euro(two)}` : T.w.to(euro(n === 3 ? three : two))}`;
      $('targetLabel').textContent = best ? T.w.best(euro(best.cost)) : T.w.ifHolds;
      $('targetText').innerHTML = `<span class="stars">${starText(n)}</span> ${n === 3 ? T.w.upTo(euro(three)) : n === 2 ? T.w.upToBoth(euro(two), euro(three)) : T.w.twoFrom(euro(two))}`;
    }
  }

  function tell(text, bad) {
    $('hint').textContent = text; $('hint').classList.toggle('bad', !!bad);
    messageUntil = performance.now() + (bad ? 3500 : 2500);
  }

  // Says why something cannot be built. Drawing a member of no length needs no comment.
  function refuse(reason) { if (reason && reason[0] !== 'none') tell(T.why(reason, level), true); }

  function say() {
    if (performance.now() < messageUntil) return;
    messageUntil = 0;
    let text = '';
    if (mode === 'build' && selected === null) {
      if (tool.erase) text = T.w.hintErase;
      else if (tool.move) text = T.w.hintMove;
      else if (from) text = T.w.hintEnd;
      else if (helping && guide().length) text = T.w.hintHelp;
      else if (tested) text = '';
      else if (helping) text = T.w.hintHelpDone;
      else if (guide().length) text = T.w.hintGuide;
      else if (level.starter && !record(level).best && design.length === level.starter.length) text = T.w.hintGuideDone;
      else if (design.length < 3) text = T.place(level).hint;
    } else if (mode === 'drive' && run && run.state && time > 0.6) text = bend > 1 ? T.w.bending(bend) : '';
    if ($('hint').textContent !== text) $('hint').textContent = text;
    $('hint').classList.remove('bad');
  }

  // make returns the text and the buttons, and is called again when the language changes.
  // place: 'small' while building, 'high' over a wreck so that it stays visible
  let shownCard = null;
  function card(make, place = '') {
    const box = $('card');
    box.hidden = !make; shownCard = make;
    if (!make) return goText();
    const [html, buttons] = make();
    box.className = `card ${place}`; box.dataset.place = place;
    box.innerHTML = html;
    const row = document.createElement('div'); row.className = 'row';
    for (const [text, act, main] of buttons) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (main ? ' main' : ''); b.textContent = typeof text === 'function' ? text() : text; b.onclick = act; row.append(b);
    }
    box.append(row);
    goText();
  }

  // The large button drives, stops, or goes back once a result is shown
  function goText() {
    $('drive').textContent = mode === 'build' ? T.w.drive : mode === 'inspect' || shownCard ? T.w.back : T.w.stop;
  }

  // ---------- Driving ----------
  function drive() {
    if (mode === 'inspect') return passed(true);
    if (mode !== 'build') return toBuild();
    if (selected !== null) select(null);
    drop(false);
    from = to = hover = null; tested = null; refit(); card(null);
    limit = null; run = M.createRun(level, design, vehicle); sim = null; wait = calm.matches ? 0.2 : 0.8; time = 0;
    start('drive');
  }

  // Bending is drawn larger, so that it can be seen, but not so much that it looks silly
  function start(next) {
    const model = M.buildModel(level, design), { sag } = M.envelope(model, vehicle, limit ? limit.factor : 1, 0.5);
    bend = [10, 5, 3, 2].find(n => n * sag < level.span * 0.04) || 1;
    mode = next; dirty = true; messageUntil = 0; slider(false);
    document.body.classList.add('driving'); goText(); say();
  }

  function toBuild() {
    mode = 'build'; run = sim = null; limit = null; card(null); slider(false); dirty = true; messageUntil = 0;
    document.body.classList.remove('driving'); goText(); if (model) say();
  }

  // After a crossing the vehicle can be put anywhere on the bridge to see the forces there
  function slider(on) {
    $('spot').hidden = !on; $('scale').hidden = on;
    if (!on) return;
    vehicleText();
    $('place').max = run.end; $('place').value = run.s;
  }
  const wagon = () => vehicle.look === 'slag';
  const vehicleText = () => { $('spotText').textContent = T.w.moveVehicle(wagon()); };

  function inspect(s) {
    if (mode !== 'crossed' && mode !== 'inspect') return;
    if (mode === 'crossed') { mode = 'inspect'; card(null); }
    run.s = s; run.state = M.analyse(run.model, vehicle, s, 1);
    $('place').setAttribute('aria-valuetext', `${T.num(s, 1)} m`);
    dirty = true;
  }

  function shownJoints() {
    if (!run) return null;
    const moved = run.state && run.state.moved;
    return run.model.nodes.map((q, i) => (moved ? { x: q.x + moved[i].x * bend * look, y: q.y + moved[i].y * bend * look } : { x: q.x, y: q.y }));
  }

  function tick(dt) {
    time += dt;
    const goal = mode === 'build' ? 0 : 1;
    if (look !== goal) { look = calm.matches ? goal : goal > look ? Math.min(1, look + dt / 0.6) : Math.max(0, look - dt / 0.35); dirty = true; }
    if (shake > 0) { shake = Math.max(0, shake - dt); dirty = true; }
    if (mode === 'drive' || mode === 'load') {
      dirty = true;
      if (wait > 0) { wait -= dt; return; }
      const breaks = run.broken.length;
      if (mode === 'drive') {
        const speed = Math.max(5.5, (run.end + 1) / 6.5), aim = run.s + Math.min(dt, 0.1) * speed + (run.rest || 0);
        while (run.status === 'driving' && run.s + 0.1 <= aim) M.advance(run);
        run.rest = Math.max(0, Math.min(0.1, aim - run.s));
      } else {
        ramp += Math.min(dt, 0.1) / 2.8;
        run.factor = 1 + (limit.factor - 1) * ramp + Math.max(0, ramp - 1) * 0.5;
        M.settle(run);
      }
      if (run.broken.length > breaks) { sound('snap'); if (!calm.matches) shake = 0.35; }
      if (run.status === 'collapse') {
        sim = Collapse.create(run, shownJoints()); mode = mode === 'load' ? 'loadfall' : 'fall'; wait = 1.5;
        if (run.ownWeight || run.mechanism) sound('creak');
      } else if (run.status === 'crossed') { mode = 'crossed'; passed(); }
      else if (run.status === 'sagged') { mode = 'stuck'; sound('creak'); sagged(); }
    } else if (sim && (mode === 'fall' || mode === 'loadfall' || mode === 'lying')) {
      if (sim.rest < 1 && sim.time < 9) {
        const splashes = sim.splashes.length;
        Collapse.advance(sim, dt); dirty = true;
        if (sim.splashes.length > splashes) sound('splash');
        if (sim.events.length) { sim.events.length = 0; sound('snap'); }
      }
      if (mode !== 'lying' && (wait -= dt) <= 0) { if (mode === 'fall') failed(); else overloaded(); mode = 'lying'; }
    } else if ((mode === 'crossed' || mode === 'stuck') && level.water !== null && !calm.matches) dirty = true;
  }

  const describe = (m, word) => T.w.describe(!m.road && m.mat, m.road ? '' : T.size(m.mat, m.size), T.num(m.L, 1), word);

  function passed(again) {
    if (again) { inspect(run.end); mode = 'crossed'; }
    const cost = M.cost(level, design), rec = record(level), stars = level.free ? 0 : cost <= level.stars[1] ? 3 : cost <= level.stars[0] ? 2 : 1;
    const better = !rec.best || cost < rec.best.cost;
    if (better && !guest) { rec.best = { cost, stars, design }; save(); }
    tested = { peak: run.peak };
    const whole = !run.broken.length;
    slider(whole); // the forces at other places would not fit a bridge that broke on the way
    if (!again) sound('good');
    let top = -1; run.peak.forEach((p, i) => { if (!run.model.members[i].broken && (top < 0 || p.use > run.peak[top].use)) top = i; });
    const n = LEVELS.indexOf(level), more = LEVELS[n + 1], m = run.model.members[top];
    tools();
    card(() => [`<h2>${T.w.holds}${level.free ? '' : ` <span class="stars" role="img" aria-label="${T.w.starsOf(stars)}">${starText(stars)}</span>`}</h2>
      <p>${T.w.costs(euro(cost))}${level.free || stars === 3 ? '' : ' ' + T.w.nextStars(stars === 2, euro(level.stars[stars === 2 ? 1 : 0]))}${whole ? '' : ' ' + T.w.lost(run.broken.length)}</p>
      <p>${T.w.hardest(describe(m), percent(run.peak[top].use))} ${T.w.sagBy(T.num(Math.max(1, Math.round(run.sag * 1000))))}</p>`,
    [...(more ? [[T.w.next, () => open(more.id), stars === 3 || level.free]] : []),
      ...(whole ? [[T.w.overload, overload], [T.w.openSheet, () => paper(true)]] : []), [T.w.toDrawing, toBuild, stars < 3 && !level.free], ...bestAgain()]]);
  }

  // The way back to the cheapest bridge that held, if the drawing is another one now. It can be undone.
  function bestAgain() {
    const { best } = record(level), kept = best && !guest ? clean(level, best.design) : [];
    return kept.length && !alike(kept, design) ? [[T.w.toBest, () => { toBuild(); edit(kept); }]] : [];
  }

  // After two failures the card offers dashed lines to follow
  function help() {
    if (++fails < 2 || helping || !(level.starter || Examples.lines(level.id).length)) return [];
    return [[() => T.w.showShape, () => { helping = true; toBuild(); }]];
  }

  const backOrAgain = again => [[T.w.toDrawing, toBuild, true], [T.w.again, again || (() => { toBuild(); drive(); })]];

  function failed() {
    const more = help(), b = run.broken[0], { mechanism, ownWeight } = run;
    tested = { peak: run.peak, failed: b ? b.member : null };
    if (!b) {
      tested.free = mechanism.mechanism;
      return card(() => [`<h2>${T.w.folded(wagon(), ownWeight)}</h2><p>${mechanism.slack ? T.w.slack : T.w.loose} ${T.w.arrows}</p>`, [...backOrAgain(), ...more, ...bestAgain()]], 'high');
    }
    const m = run.model.members[b.member], pull = b.N >= 0, can = pull ? m.res.tension : m.res.compression;
    card(() => {
      const title = T.w.broke[m.mat === 'cable' ? 'cable' : b.mode];
      const what = m.road ? T.w.roadForce(pull, kN(b.N)) : T.w.force(describe(m, T.w.this), pull, kN(b.N), kN(can));
      return [`<h2>${ownWeight ? T.w.ownWeight(title) : title}</h2><p>${what}</p><p>${T.w.advice[b.mode]} ${T.w.circled}</p>`, [...backOrAgain(), ...more, ...bestAgain()]];
    }, 'high');
  }

  function sagged() {
    const more = help();
    tested = { peak: run.peak };
    card(() => [`<h2>${T.w.sagTitle}</h2><p>${T.w.sagText(T.num(M.SAG_LIMIT * level.span * 1000))}</p><p>${T.w.sagAdvice}</p>`, [...backOrAgain(), ...more, ...bestAgain()]]);
  }

  function overload() {
    limit = M.loadLimit(level, design, vehicle);
    if (!limit) return toBuild();
    card(null);
    run = M.createRun(level, design, vehicle); run.loadTest = true;
    run.s = Math.round(limit.at * 10) / 10; ramp = 0; wait = 0.5; time = 0; sim = null;
    M.settle(run);
    start('load');
  }

  function overloaded() {
    const b = run.broken[0], { factor } = limit, tonnes = vehicle.tonnes * factor, m = b && run.model.members[b.member];
    tested = { peak: run.peak, failed: b ? b.member : null };
    card(() => [`<h2>${T.w.brokeAt(T.num(tonnes, tonnes < 100 ? 1 : 0))}</h2>
      <p>${T.w.times(T.num(factor, 2))}${m ? ' ' + T.w.first(describe(m)) : ''}</p><p>${factor > 1.5 ? T.w.room : T.w.noRoom}</p>`, backOrAgain(overload)], 'high');
  }

  // ---------- Calculation sheet and link ----------
  const linkTo = () => `${location.origin === 'null' ? 'file://' : location.origin}${location.pathname}#${Link.pack(level, design)}`;

  function paper(on) {
    const page = on && Sheet.html(level, design, vehicle, linkTo(), T.date(new Date()));
    if (on && !page) return;
    document.body.classList.toggle('paper', !!on); $('paper').hidden = !on; $('copied').textContent = '';
    if (on) { $('paperText').innerHTML = page; scrollTo(0, 0); $('print').focus(); } else { $('paperText').replaceChildren(); resize(); canvas.focus({ preventScroll: true }); }
  }

  async function copyLink() {
    const link = linkTo();
    try { await navigator.clipboard.writeText(link); $('copied').textContent = T.w.sheet.copied; }
    catch {
      const box = document.createElement('input'); box.readOnly = true; box.value = link; box.setAttribute('aria-label', T.w.sheet.copyThis);
      $('copied').replaceChildren(T.w.sheet.copyThis + ' ', box); box.select();
    }
  }

  // The bridge stays in the address until the player changes it or goes somewhere else
  function clearAddress() { if (location.hash) try { history.replaceState(null, '', location.pathname + location.search); } catch { /* stays there */ } }

  // Opens the bridge in the address, if there is one
  function fromLink() {
    const text = location.hash.slice(1), found = text && Link.unpack(LEVELS, text);
    if (!text) return false;
    const shared = found && clean(found.level, found.design);
    if (!shared || !shared.length) { clearAddress(); if (!level) open(saved.current); tell(T.w.badLink, true); return true; }
    if (document.body.classList.contains('paper')) paper(false);
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    open(found.level.id, shared);
    return true;
  }

  // ---------- Pointer ----------
  const pointers = new Map();
  let press = null, pinch = null;
  const place = e => { const r = canvas.getBoundingClientRect(); return { px: e.clientX - r.left, py: e.clientY - r.top }; };
  const snap = p => { const g = level.grid; return { x: Math.round(view.wx(p.px) / g) * g + 0, y: Math.round(view.wy(p.py) / g) * g + 0 }; };

  function jointNear(p, reach) {
    let best = null, near = reach;
    for (const j of R.joints(level, design).values()) { const d = Math.hypot(view.X(j.x) - p.px, view.Y(j.y) - p.py); if (d < near) { near = d; best = j; } }
    return best;
  }

  function memberNear(p, reach) {
    let best = null, near = reach;
    design.forEach((d, i) => {
      const ax = view.X(d.ax), ay = view.Y(d.ay), dx = view.X(d.bx) - ax, dy = view.Y(d.by) - ay;
      const t = Math.max(0, Math.min(1, ((p.px - ax) * dx + (p.py - ay) * dy) / (dx * dx + dy * dy))), q = Math.hypot(ax + t * dx - p.px, ay + t * dy - p.py);
      if (q < near) { near = q; best = i; }
    });
    return best;
  }

  function aim(point) {
    to = point && from && (point.x !== from.x || point.y !== from.y) ? point : null; why = null;
    if (to) why = R.add(level, design, { ax: from.x, ay: from.y, bx: to.x, by: to.y, mat: tool.mat, size: tool.size }).why;
    dirty = true;
  }

  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'build') return;
    const p = place(e), touch = e.pointerType !== 'mouse';
    pointers.set(e.pointerId, p); cursor = null;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    if (pointers.size === 2) { // two fingers: zoom and move
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a.px - b.px, a.py - b.py), mx: (a.px + b.px) / 2, my: (a.py + b.py) / 2, view };
      press = null; from = to = null; drop(false); dirty = true; return;
    }
    if (pointers.size > 2) return;
    const reachJ = touch ? 26 : 14, reachM = touch ? 18 : 9;
    if (e.button === 2) { remove(memberNear(p, reachM)); return; }
    if (e.button === 1) { press = { pan: p, view }; return; }
    if (tool.erase) { press = { erase: true }; remove(memberNear(p, reachM)); return; }
    if (tool.move) {
      const j = jointNear(p, reachJ);
      if (!j) press = { pan: p, view };
      else if (lift(j)) press = { carry: true };
      return;
    }
    if (from) { // second tap
      const end = snap(p), start = from;
      from = to = null; press = null; dirty = true;
      if (end.x !== start.x || end.y !== start.y) build(start, end);
      say(); return;
    }
    const j = jointNear(p, reachJ);
    if (j) { if (selected !== null) select(null); from = j; to = null; press = { drag: true, touch }; dirty = true; say(); return; }
    const m = memberNear(p, reachM);
    select(m); say();
    if (m === null) press = { pan: p, view };
  });

  canvas.addEventListener('pointermove', e => {
    if (mode !== 'build') return;
    const p = place(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()], o = pinch.view, base = Draw.fit(level, W, H, 24).k;
      const k = Math.max(base * 0.8, Math.min(base * 6, o.k * Math.hypot(a.px - b.px, a.py - b.py) / pinch.d)), mx = (a.px + b.px) / 2, my = (a.py + b.py) / 2;
      setView(k, mx - o.wx(pinch.mx) * k, my + o.wy(pinch.my) * k); return;
    }
    if (press && press.pan) { const o = press.view; if (Math.hypot(p.px - press.pan.px, p.py - press.pan.py) > 5 || press.moved) { press.moved = true; setView(o.k, o.ox + p.px - press.pan.px, o.oy + p.py - press.pan.py); } return; }
    if (press && press.erase) { remove(memberNear(p, 9)); return; }
    if (press && press.carry) { if (grab) carry(snap(p)); return; }
    if (from && (press || e.pointerType === 'mouse')) { aim(snap(p)); return; }
    if (e.pointerType === 'mouse') {
      const j = tool.erase ? null : jointNear(p, 14);
      if ((j && j.x) !== (hover && hover.x) || (j && j.y) !== (hover && hover.y) || !j !== !hover) { hover = j; dirty = true; }
      canvas.style.cursor = j ? (tool.move ? (R.fixed(level, j.x, j.y) ? 'not-allowed' : 'move') : 'crosshair') : !tool.move && memberNear(p, 9) !== null ? 'pointer' : 'default';
    }
  });

  function release(e) {
    pointers.delete(e.pointerId);
    if (pinch) { if (!pointers.size) pinch = null; return; }
    const was = press; press = null;
    if (was && was.carry) return drop(e.type !== 'pointercancel');
    if (!was || !was.drag || mode !== 'build') return;
    if (e.type === 'pointercancel') { from = to = null; dirty = true; return; }
    if (to) { const a = from, b = to; from = to = null; build(a, b); }
    dirty = true; say(); // without a drag the joint stays chosen and waits for a second tap
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => { if (hover) { hover = null; dirty = true; } });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'build') zoom(Math.exp(-e.deltaY * 0.0015), place(e)); }, { passive: false });

  // ---------- Keyboard ----------
  addEventListener('keydown', e => {
    if (document.body.classList.contains('paper')) { if (e.key === 'Escape') paper(false); return; }
    if (document.querySelector('dialog[open]')) return;
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y')) { e.preventDefault(); travel(key === 'z' && !e.shiftKey); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (key === 'd') { if (!e.repeat) drive(); return; }
    if (key === 'escape') { if (mode !== 'build') return toBuild(); from = to = null; if (grab) { drop(false); return; } tool.erase = tool.move = false; select(null); tools(); return say(); }
    if (mode !== 'build') return;
    if (/^[1-4]$/.test(key) && level.materials[key - 1]) return choose({ mat: level.materials[key - 1] });
    if (key === 'm') return $('move').click();
    if (key === 's') return choose({ size: ((selected !== null ? design[selected].size : tool.size) + 1) % 3 });
    if (key === 'n' && design.length) return select(selected === null ? 0 : (selected + 1) % design.length);
    if ((key === 'delete' || key === 'backspace') && selected !== null) { e.preventDefault(); return remove(selected); }
    if (document.activeElement !== canvas) return;
    const move = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, 1], arrowdown: [0, -1] }[key];
    if (move) {
      e.preventDefault();
      cursor = cursor ? { x: cursor.x + move[0] * level.grid, y: cursor.y + move[1] * level.grid } : { x: 0, y: 0 };
      const a = level.area;
      cursor.x = Math.max(a.left, Math.min(a.right, cursor.x)); cursor.y = Math.max(a.bottom, Math.min(a.top, cursor.y));
      if (from) aim(cursor);
      if (grab) { carry(cursor); cursor = { ...grab.to }; }
      const j = R.joints(level, design).has(M.keyOf(cursor.x, cursor.y));
      const no = grab ? grab.why : from ? why : null;
      tell(`${T.w.at(cursor.x, cursor.y)}${j ? ', ' + T.w.joint : ''}${no && no[0] !== 'none' ? '. ' + T.why(no, level) : ''}`);
      dirty = true;
    } else if (key === 'enter' || key === ' ') {
      e.preventDefault();
      if (!cursor) cursor = { x: 0, y: 0 };
      if (grab) { const ok = !grab.why; drop(true); if (ok) tell(T.w.moved); }
      else if (tool.move) { if (!hasJoint(cursor)) tell(T.w.goToJoint, true); else if (lift({ ...cursor })) tell(T.w.pickedUp); }
      else if (from) { const a = from; from = to = null; if (a.x !== cursor.x || a.y !== cursor.y) { if (build(a, cursor)) tell(T.w.added); } }
      else if (R.joints(level, design).has(M.keyOf(cursor.x, cursor.y))) { select(null); from = { ...cursor }; tell(T.w.started); }
      else tell(T.w.startAtJoint, true);
      dirty = true;
    }
  });

  // ---------- View ----------
  function setView(k, ox, oy) {
    // Keep at least part of the bridge on the screen
    const m = 60, l = level.area.left, r = level.area.right;
    ox = Math.min(W - m - l * k, Math.max(m - r * k, ox)); oy = Math.min(H - m + level.area.top * k, Math.max(m + Math.min(0, level.area.bottom) * k, oy));
    view = Draw.makeView(k, ox, oy); fitted = false; dirty = true;
  }
  function zoom(by, at = { px: W / 2, py: H / 2 }) {
    const base = Draw.fit(level, W, H, 24).k, k = Math.max(base * 0.8, Math.min(base * 6, view.k * by));
    setView(k, at.px - view.wx(at.px) * k, at.py + view.wy(at.py) * k);
  }
  function refit() {
    view = Draw.fit(level, W, H, 24); fitted = true; dirty = true;
    // Paint the landscape while nothing else is going on, so that driving starts without a pause
    clearTimeout(refit.later);
    refit.later = setTimeout(() => { if (fitted && mode === 'build') Draw.prepare(W, H, ratio, view, level, night.matches); }, 400);
  }
  function resize() {
    if (!stage.clientWidth) return; // hidden behind the calculation sheet
    W = stage.clientWidth; H = stage.clientHeight; ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    if (level) { if (fitted || mode !== 'build') refit(); paint(); } // at once, or the sheet would flash
  }
  new ResizeObserver(resize).observe(stage);
  night.addEventListener('change', () => { dirty = true; });

  // ---------- Sound, made on the spot ----------
  let audio = null;
  function sound(kind) {
    if (!saved.sound) return;
    try {
      audio = audio || new AudioContext();
      const t = audio.currentTime, out = audio.createGain(); out.connect(audio.destination);
      const tone = (f, at, length, loud, type = 'triangle', end = f) => {
        const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(end, t + at + length);
        g.gain.setValueAtTime(loud, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + length); o.connect(g).connect(out); o.start(t + at); o.stop(t + at + length);
      };
      const noise = (length, loud, pitch) => {
        const b = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
        const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = pitch; f.Q.value = 0.7; g.gain.value = loud;
        s.connect(f).connect(g).connect(out); s.start(t);
      };
      if (kind === 'tick') tone(620, 0, 0.05, 0.05, 'square', 420);
      if (kind === 'snap') { noise(0.18, 0.7, 1500); tone(150, 0, 0.22, 0.25, 'sawtooth', 50); }
      if (kind === 'creak') tone(180, 0, 0.5, 0.09, 'sawtooth', 70);
      if (kind === 'splash') noise(0.7, 0.35, 700);
      if (kind === 'good') { tone(523, 0, 0.22, 0.12); tone(784, 0.13, 0.4, 0.12); }
    } catch { /* no sound on this device */ }
  }

  // ---------- Dialogs and buttons ----------
  function listLevels() {
    $('levelList').replaceChildren(...LEVELS.map(l => {
      const rec = record(l), b = document.createElement('button'), v = VEHICLES[l.vehicle];
      b.type = 'button'; b.setAttribute('aria-current', l === level);
      b.innerHTML = `<canvas aria-hidden="true"></canvas><div><b>${T.place(l).name}</b>${l.free ? '<span></span>' : `<span class="stars" role="img" aria-label="${T.w.starsOf(rec.best ? rec.best.stars : 0)}">${starText(rec.best ? rec.best.stars : 0)}</span>`}
        <span>${l.span} m, ${T.w.vehicles[l.vehicle]} ${T.short(v.tonnes)} t</span><span>${rec.best ? euro(rec.best.cost) : ''}</span></div>`;
      b.onclick = () => { $('levels').close(); open(l.id); };
      return b;
    }));
    $('levels').showModal();
    [...$('levelList').children].forEach((b, i) => {
      const l = LEVELS[i], rec = record(l), show = l === level ? design : clean(l, rec.best ? rec.best.design : rec.design);
      Draw.thumbnail(b.querySelector('canvas'), l, show, night.matches);
    });
  }

  $('openLevels').onclick = listLevels;
  $('openHelp').onclick = () => $('help').showModal();
  for (const d of document.querySelectorAll('dialog')) {
    d.querySelector('.close').onclick = () => d.close();
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
  }
  $('drive').onclick = drive;
  $('move').onclick = () => { drop(false); tool.move = !tool.move; tool.erase = false; from = to = null; select(null); messageUntil = 0; tools(); say(); };
  $('place').oninput = () => inspect(Number($('place').value));
  $('erase').onclick = () => { drop(false); tool.erase = !tool.erase; tool.move = false; select(null); messageUntil = 0; tools(); say(); };
  $('mirror').onclick = () => { mirror = !mirror; messageUntil = 0; tools(); dirty = true; tell(mirror ? T.w.mirrorOn : T.w.mirrorOff); };
  $('undo').onclick = () => travel(true);
  $('redo').onclick = () => travel(false);
  $('clear').onclick = () => { selected = null; card(null); edit([]); };
  $('sound').onclick = () => { saved.sound = !saved.sound; save(); tools(); sound('tick'); };
  $('zoomIn').onclick = () => zoom(1.35);
  $('zoomOut').onclick = () => zoom(1 / 1.35);
  $('zoomFit').onclick = refit;
  for (const b of document.querySelectorAll('.lang')) b.onclick = () => {
    saved.lang = T.lang === 'de' ? 'en' : 'de'; T.use(saved.lang); save();
    if (asked) try { history.replaceState(null, '', location.pathname + location.hash); } catch { /* the address keeps its language */ }
    speak();
  };
  $('print').onclick = () => print();
  $('copy').onclick = copyLink;
  $('leave').onclick = () => paper(false);
  addEventListener('hashchange', fromLink);

  // ---------- Loop ----------
  function paint() {
    const usable = tested && mode === 'build' && !grab;
    if (shake > 0) canvas.style.transform = `translate(${Math.sin(shake * 90) * shake * 12}px, ${Math.cos(shake * 70) * shake * 9}px)`; else canvas.style.transform = '';
    Draw.scene(ctx, W, H, ratio, view, {
      level, dark: night.matches, look, time, mirror, model: run ? run.model : grab ? grab.model : model, run, sim, shown: shownJoints(),
      forces: run && !sim && run.state && mode !== 'crossed' && mode !== 'stuck' ? run.model.members.map((m, i) => ({ N: run.state.N[i], use: run.state.use[i] })) : usable || mode === 'crossed' || mode === 'stuck' ? tested && tested.peak : null,
      selected, hover: from ? null : hover, from, to, bad: !!why, cursor,
      toMirror: mirror && from && to ? [{ x: level.span - from.x, y: from.y }, { x: level.span - to.x, y: to.y }] : null,
      ghost: mode === 'build' ? guide() : null, all: mode === 'inspect', grab,
      failed: usable ? tested.failed : null, freeMotion: usable ? tested.free : null,
    });
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    tick(dt);
    if (messageUntil && now > messageUntil) say();
    if (dirty && stage.clientWidth) { dirty = false; paint(); }
    requestAnimationFrame(frame);
  }

  resize();
  speak();
  if (!fromLink()) open(saved.current);
  started = true;
  requestAnimationFrame(frame);
})();
