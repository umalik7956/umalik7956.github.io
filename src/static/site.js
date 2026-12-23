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
  const grid = document.querySelector(".grid");
  const showAll = document.getElementById("show-all");
  let expanded = false;
  showAll.addEventListener("click", () => {
    expanded = true;
    grid.classList.add("all");
    showAll.hidden = true;
    // Keep keyboard users where they were: at the first project that just appeared
    const first = grid.querySelector(".more h3");
    first.tabIndex = -1;
    first.focus({ preventScroll: true });
  });
  filters.forEach(btn => btn.addEventListener("click", () => {
    filters.forEach(b => b.setAttribute("aria-pressed", b === btn));
    const f = btn.dataset.f;
    // A filter shows every match, also projects that start out collapsed
    grid.classList.toggle("all", f !== "all" || expanded);
    showAll.hidden = f !== "all" || expanded;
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
