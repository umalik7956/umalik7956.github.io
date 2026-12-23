  /* ---------- English / German ----------
     The page is written in English. For German, every visible text and label is looked
     up in DE by its English wording and swapped in place; switching back restores the
     English. Skill tags use TAGS, so names such as "CV" (cyclic voltammetry) stay as
     they are. Anything missing from the lists simply stays English.
     DE, TAGS and descDe are written by build.py from src/german.py. */
  const norm = s => s.replace(/\s+/g, " ").trim();
  let lang = "en";
  function L(s) { return lang === "de" && DE[s] ? DE[s] : s; }

  // Collect every visible text and translatable attribute once, with its English original
  const texts = [], attrs = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: n => n.parentElement.closest("script, style, svg") || !n.nodeValue.trim()
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  for (let n; (n = walker.nextNode());) {
    const key = norm(n.nodeValue);
    const dict = n.parentElement.classList.contains("tag") ? TAGS : DE;
    if (dict[key]) {
      const [, lead, , trail] = n.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
      texts.push({ n, en: n.nodeValue, de: lead + dict[key] + trail });
    }
  }
  document.querySelectorAll("[aria-label], [alt], iframe[title]").forEach(el => {
    for (const a of ["aria-label", "alt", "title"]) {
      const v = el.getAttribute(a);
      if (v && DE[norm(v)] && !(el.id === "menu" && a === "aria-label")) attrs.push({ el, a, en: v, de: DE[norm(v)] });
    }
  });
  const titleEn = document.title;
  const descEl = document.querySelector('meta[name="description"]');
  const descEn = descEl.content;
  const langBtn = document.getElementById("lang");

  function setLang(next) {
    lang = next;
    const de = lang === "de";
    texts.forEach(t => { t.n.nodeValue = de ? t.de : t.en; });
    attrs.forEach(t => t.el.setAttribute(t.a, de ? t.de : t.en));
    document.documentElement.lang = lang;
    document.title = de ? (DE[titleEn] || titleEn) : titleEn;
    descEl.content = de ? descDe : descEn;
    // German page offers the German Lebenslauf, English page the English CV
    document.querySelectorAll("a[data-cv]").forEach(a => {
      const f = de ? "Umar_Malik_Lebenslauf.pdf" : "Umar_Malik_CV.pdf";
      a.href = "assets/" + f;
      a.download = f;
    });
    const ro = document.getElementById("readout");
    if (ro && !document.querySelector(".micro .hot")) ro.textContent = L("Hover to inspect a grain");
    langBtn.textContent = de ? "EN" : "DE";
    langBtn.lang = de ? "en" : "de";
    langBtn.setAttribute("aria-label", de ? "Show in English" : "Auf Deutsch anzeigen");
    menuBtn.setAttribute("aria-label", L(mnav.hidden ? "Open menu" : "Close menu"));
    try { localStorage.setItem("lang", lang); } catch (e) {}
  }
  langBtn.addEventListener("click", () => setLang(lang === "de" ? "en" : "de"));

  // ?lang=de in the link wins, then the visitor's last choice; English otherwise
  const wanted = new URLSearchParams(location.search).get("lang") || (() => { try { return localStorage.getItem("lang"); } catch (e) { return null; } })();
  if (wanted === "de") setLang("de");
