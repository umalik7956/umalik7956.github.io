  // Theme toggle (remembers the choice; the saved one is applied in <head>)
  const root = document.documentElement;
  const german = root.lang === "de";
  const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  // Browser toolbar on phones follows the theme that is showing
  function tintToolbar() {
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.content = isDark() ? "#111215" : "#f4f1ea"; });
  }
  if (root.dataset.theme) tintToolbar();
  document.getElementById("theme").addEventListener("click", () => {
    root.dataset.theme = isDark() ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    tintToolbar();
  });

  // Switching language keeps the reader in the same section
  document.getElementById("lang").addEventListener("click", e => { e.currentTarget.hash = here ? "#" + here : ""; });

  // Fig. 1: a generated grain structure, drawn like an etched metallographic section.
  // It is a Voronoi tessellation of jittered seed points: each grain is the set of points
  // nearest to one seed, so the grain under the cursor is simply the nearest seed.
  (function grains() {
    const svg = document.getElementById("grains");
    if (!svg) return;
    const S = 600, N = 9, UM = 0.5;             // 9 x 9 grains; field of view 300 µm, so 0.5 µm per unit
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const pts = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      pts.push([(i + .15 + .7 * rnd()) * S / N, (j + .15 + .7 * rnd()) * S / N]);
    }
    // Clip the square by the half-plane "closer to p than to q" for every other seed q
    function cell(p) {
      let poly = [[0, 0], [S, 0], [S, S], [0, S]];
      for (const q of pts) {
        if (q === p) continue;
        const nx = q[0] - p[0], ny = q[1] - p[1];
        const c = (q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1]) / 2;
        const out = [];
        for (let k = 0; k < poly.length; k++) {
          const a = poly[k], b = poly[(k + 1) % poly.length];
          const da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
          if (da <= 0) out.push(a);
          if ((da < 0) !== (db < 0)) { const t = da / (da - db); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
        }
        poly = out;
        if (!poly.length) break;
      }
      return poly;
    }
    const area = poly => Math.abs(poly.reduce((s, v, k) => { const w = poly[(k + 1) % poly.length]; return s + v[0] * w[1] - w[0] * v[1]; }, 0)) / 2;
    const NS = "http://www.w3.org/2000/svg";
    const mk = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
    const cells = pts.map(p => cell(p));
    const polys = cells.map(poly => {
      // Every grain etches to its own shade, as crystal orientation does under the microscope
      const el = mk("polygon", { points: poly.map(v => v[0].toFixed(1) + "," + v[1].toFixed(1)).join(" ") });
      el.style.fillOpacity = (0.015 + 0.16 * rnd() ** 1.6).toFixed(3);
      svg.appendChild(el);
      return el;
    });
    // Scale bar, 50 µm
    const bar = mk("g", { class: "bar" });
    bar.append(mk("rect", { x: 16, y: 536, width: 132, height: 48 }), mk("line", { x1: 32, y1: 568, x2: 132, y2: 568 }));
    const t = mk("text", { x: 32, y: 556 }); t.textContent = "50 µm"; bar.append(t);
    svg.appendChild(bar);
    requestAnimationFrame(() => svg.classList.add("ready"));

    const readout = document.getElementById("readout");
    const idle = readout.textContent;
    const fmt = n => n.toLocaleString(german ? "de-DE" : "en-GB", { maximumFractionDigits: 0 });
    let last = null;
    function show(i) {
      if (polys[i] === last) return;
      if (last) last.classList.remove("hot");
      last = polys[i];
      last.classList.add("hot");
      const a = area(cells[i]) * UM * UM;                    // µm²
      const d = 2 * Math.sqrt(a / Math.PI);                  // equivalent circle diameter, µm
      readout.textContent = (german ? "Korn " : "Grain ") + (i + 1) + " · A = " + fmt(a) + " µm² · d = " + fmt(d) + " µm";
    }
    function clear() {
      if (last) last.classList.remove("hot");
      last = null;
      readout.textContent = idle;
    }
    function measure(e) {
      const r = svg.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * S, y = (e.clientY - r.top) / r.height * S;
      let best = 0, bd = Infinity;
      pts.forEach((p, i) => { const dd = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (dd < bd) { bd = dd; best = i; } });
      show(best);
    }
    svg.addEventListener("pointermove", measure);
    svg.addEventListener("pointerdown", measure);
    // After a tap the reading stays; a mouse clears it by leaving
    svg.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") clear(); });
  })();

  // Mobile menu
  const menuBtn = document.getElementById("menu");
  const mnav = document.getElementById("mnav");
  function setMenu(open) {
    mnav.hidden = !open;
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", german ? (open ? "Menü schließen" : "Menü öffnen") : (open ? "Close menu" : "Open menu"));
  }
  menuBtn.addEventListener("click", () => setMenu(mnav.hidden));
  mnav.addEventListener("click", e => {
    const a = e.target.closest("a");
    if (!a) return;
    // Close first, then scroll, so the shrinking menu doesn't cut the scroll short
    e.preventDefault();
    setMenu(false);
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelector(a.hash).scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
    history.pushState(null, "", a.hash);
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && !mnav.hidden) { setMenu(false); menuBtn.focus(); } });

  // Project filters
  const filters = document.querySelectorAll(".filter");
  const projects = document.querySelectorAll(".proj");
  filters.forEach(btn => btn.addEventListener("click", () => {
    filters.forEach(b => b.setAttribute("aria-pressed", b === btn));
    const f = btn.dataset.f;
    projects.forEach(p => { p.hidden = f !== "all" && !p.dataset.cat.split(" ").includes(f); });
    fitPreviews();
  }));

  // Scale the live preview to fill its box
  function fitPreviews() {
    document.querySelectorAll(".preview iframe").forEach(f => {
      const box = f.parentElement;
      f.style.transform = `scale(${Math.max(box.clientWidth / 1280, box.clientHeight / 800)})`;
    });
  }
  addEventListener("resize", fitPreviews);
  addEventListener("load", fitPreviews);
  fitPreviews();

  // Subtle reveal on scroll (skipped for reduced motion)
  const els = document.querySelectorAll(".reveal");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    els.forEach(e => e.classList.add("in"));
  } else {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach(e => io.observe(e));
  }

  document.getElementById("year").textContent = new Date().getFullYear();

  // Mark the section being read in the navigation
  let here = "";
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  function markSection() {
    const line = innerHeight * .35;
    here = "";
    document.querySelectorAll("main > section").forEach(s => { if (s.getBoundingClientRect().top <= line) here = s.id; });
    navLinks.forEach(a => a.hash === "#" + here ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  }
  addEventListener("scroll", markSection, { passive: true });
  markSection();
