"""Build the portfolio: python build.py

Text is in src/content.py and its German in src/german.py. The build writes the
files GitHub Pages serves: index.html (English), de/index.html (German) and
sitemap.xml. Never edit those by hand. The pages in LOCKED are written by hand;
the build only renews their security policy, so run it after changing them too.
"""
import json
import sys
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined
from markupsafe import Markup

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
SITE = "https://umalik7956.github.io/"   # change this if you get your own domain

sys.path.insert(0, str(SRC))
import content  # noqa: E402  (src/content.py)
from check import check  # noqa: E402  (src/check.py)
from lock import lock, unsafe  # noqa: E402  (src/lock.py)
from translate import escape, to_german  # noqa: E402  (src/translate.py)

LOCKED = ("heat-pump-estimator/index.html", "impressum.html", "datenschutz.html")


def static(name, root=""):
    """A CSS or JS file to place inside the page; root leads to the assets folder."""
    text = (SRC / "static" / name).read_text(encoding="utf-8").rstrip("\n")
    return Markup(text.replace("{{ root }}", root))


def person():
    """Who the page is about, in the form search engines read."""
    return Markup(json.dumps({
        "@context": "https://schema.org",
        "@type": "Person",
        "name": "Umar Malik",
        "description": "M.Sc. student in materials engineering",
        "url": SITE,
        "image": SITE + "assets/img/portrait.jpg",
        "address": {"@type": "PostalAddress", "addressLocality": "Ulm", "addressCountry": "DE"},
        "alumniOf": {"@type": "CollegeOrUniversity", "name": "Indus University, Karachi"},
        "affiliation": {"@type": "CollegeOrUniversity", "name": "Technische Hochschule Georg Agricola, Bochum"},
        "knowsAbout": [skill["title"] for skill in content.SKILLS],
        "sameAs": ["https://www.linkedin.com/in/umar-malik-5676221b0", "https://github.com/umalik7956"],
    }, ensure_ascii=False).replace("</", "<\\/"))


def render(lang):
    env = Environment(
        loader=FileSystemLoader(SRC / "templates"),
        undefined=StrictUndefined,
        finalize=lambda v: v if isinstance(v, Markup) else escape(str(v)),
        trim_blocks=True, lstrip_blocks=True, keep_trailing_newline=True,
    )
    root = "../" if lang == "de" else ""
    counts = {key: sum(key in p["areas"] for p in content.PROJECTS) for key in content.FILTERS}
    counts["all"] = len(content.PROJECTS)
    html = env.get_template("index.html").render(
        lang=lang, root=root, site=SITE, person=person(), counts=counts,
        cv="Umar_Malik_Lebenslauf.pdf" if lang == "de" else "Umar_Malik_CV.pdf",
        jobs=content.JOBS, filters=content.FILTERS, projects=content.PROJECTS, main_projects=content.MAIN_PROJECTS,
        skills=content.SKILLS, education=content.EDUCATION, extras=content.EXTRAS,
        css=static("styles.css", root), site_js=static("site.js"),
    )
    return to_german(html) if lang == "de" else html


def sitemap():
    links = "".join(
        f'<xhtml:link rel="alternate" hreflang="{code}" href="{SITE}{path}"/>'
        for code, path in (("en", ""), ("de", "de/")))
    urls = "".join(f"  <url><loc>{SITE}{path}</loc>{links}</url>\n" for path in ("", "de/"))
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
            'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls + "</urlset>\n")


if __name__ == "__main__":
    pages = {"index.html": lock(render("en")), "de/index.html": lock(render("de")), "sitemap.xml": sitemap()}
    pages |= {name: lock((ROOT / name).read_text(encoding="utf-8")) for name in LOCKED}
    (ROOT / "de").mkdir(exist_ok=True)
    problems = check(pages["index.html"], ROOT)
    problems += [f"{name}: {p}" for name, text in pages.items() if name.endswith(".html") for p in unsafe(text)]
    if problems:
        sys.exit("Not built:\n  " + "\n  ".join(problems))
    for name, text in pages.items():
        (ROOT / name).write_text(text, encoding="utf-8", newline="\n")
        print(f"Built {name} ({len(text.encode('utf-8')) / 1024:.0f} KB)")
