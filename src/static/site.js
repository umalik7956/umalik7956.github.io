  // Theme toggle (remembers the choice)
  const root = document.documentElement;
  const saved = localStorage.getItem("theme");
  if (saved) root.dataset.theme = saved;
  document.getElementById("theme").addEventListener("click", () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    localStorage.setItem("theme", root.dataset.theme);
  });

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
    const idle = "Hover to inspect a grain";
    const fmt = n => n.toLocaleString(typeof lang !== "undefined" && lang === "de" ? "de-DE" : "en-GB", { maximumFractionDigits: 0 });
    let last = null;
    function show(i) {
      if (polys[i] === last) return;
      if (last) last.classList.remove("hot");
      last = polys[i];
      last.classList.add("hot");
      const a = area(cells[i]) * UM * UM;                    // µm²
      const d = 2 * Math.sqrt(a / Math.PI);                  // equivalent circle diameter, µm
      const de = typeof lang !== "undefined" && lang === "de";
      readout.textContent = (de ? "Korn " : "Grain ") + (i + 1) + " · A = " + fmt(a) + " µm² · d = " + fmt(d) + " µm";
    }
    function clear() {
      if (last) last.classList.remove("hot");
      last = null;
      readout.textContent = typeof L === "function" ? L(idle) : idle;
    }
    svg.addEventListener("pointermove", e => {
      const r = svg.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * S, y = (e.clientY - r.top) / r.height * S;
      let best = 0, bd = Infinity;
      pts.forEach((p, i) => { const dd = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (dd < bd) { bd = dd; best = i; } });
      show(best);
    });
    svg.addEventListener("pointerleave", clear);
  })();

  // Mobile menu
  const menuBtn = document.getElementById("menu");
  const mnav = document.getElementById("mnav");
  function setMenu(open) {
    mnav.hidden = !open;
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", L(open ? "Close menu" : "Open menu"));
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

  // Keep the project count in the hero in step with the cards
  document.getElementById("proj-count").textContent = projects.length;
