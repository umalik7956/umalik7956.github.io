"""Checks that run on every build, on the finished page."""
import re
from html.parser import HTMLParser
from pathlib import Path

import german

# Text that is the same in both languages
SAME = {
    "Umar Malik", "UM", "DE", "LinkedIn", "GitHub", "in/umar-malik-5676221b0",
    "github.com/umalik7956", "umalik7956@gmail.com",
    "Wieland-Werke AG", "TAROX AG", "N. Hussain Engineering & EMP Company",
    "The Family Communication", "Karachi, Pakistan", "Operations & Marketing Manager",
    "Technische Hochschule Georg Agricola, Bochum", "Indus University, Karachi",
    "TH Georg Agricola, Bochum", "The Family Communication, Karachi",
    "Simulation & CAD", "Winter 2025", "Urdu", "Lean Six Sigma White Belt",
    "Introduction to Generative AI", "Applying Artificial Intelligence",
    "GoLeanSixSigma · 2026", "Google Skills · 2026", "IBM SkillsBuild · 2026",
}
# Tags that are the same in both languages
SAME_TAGS = {
    "ANSYS", "ANSYS Explicit", "ASTM D3332", "ASTM G102", "Arrhenius", "AutoCAD", "CIE Lab",
    "COMSOL", "CO₂e · Scope 3", "CPM", "CV", "CV · EIS", "Crushable foam", "DIN EN 12390",
    "DSC", "EIS", "EN 16096", "EPA SWMM5", "Excel", "Excel VBA", "FFT", "FMEA", "FTIR",
    "FTIR · Raman · XPS", "GNU Octave", "GaBi", "HTRI", "ISO 1167", "ISO 14040/44",
    "JavaScript", "MATLAB", "MS Project", "OIT", "OpenFOAM", "OriginLab", "Potentiostat",
    "Power BI", "Python", "RACI", "Reporting", "Revit", "SOPs", "SQL", "SciPy",
    "SolidWorks", "Word", "ecoinvent", "openLCA", "pandas", "pandas · NumPy", "pyswmm",
    "scikit-learn",
}
# HTML elements without a closing tag
VOID = {"meta", "link", "img", "br", "input", "hr"}


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack, self.texts, self.tags = [], set(), set()
        self.ids, self.links, self.title = [], [], ""

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag not in VOID:
            self.stack.append((tag, a.get("class", "") or ""))
        if "id" in a:
            self.ids.append(a["id"])
        for key in ("href", "src"):
            if a.get(key):
                self.links.append(a[key])
        for key in ("aria-label", "alt"):
            if a.get(key) and a.get("id") != "lang":
                self.texts.add(a[key])
        if tag == "meta" and (a.get("name") == "description" or a.get("property") in
                              ("og:title", "og:description", "og:image:alt")):
            self.texts.add(a["content"])
        if tag == "iframe" and a.get("title"):
            self.texts.add(a["title"])

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.stack.pop()

    def handle_endtag(self, tag):
        while self.stack and self.stack.pop()[0] != tag:
            pass

    def handle_data(self, data):
        text = re.sub(r"\s+", " ", data).strip()
        open_tags = {t for t, _ in self.stack}
        if not text or open_tags & {"script", "style", "svg"}:
            return
        if "tag" in self.stack[-1][1].split():
            self.tags.add(text)
        else:
            self.texts.add(text)


def check(html, folder: Path):
    """Problems on the English page, which lives in folder; an empty list means it is fine."""
    page = Page()
    page.feed(html)
    problems = []
    for text in sorted(page.texts - german.TEXT.keys() - SAME):
        if re.search(r"[A-Za-z]{2}", text):
            problems.append(f"No German text for: {text!r}")
    for text in sorted(page.tags - german.TAGS.keys() - SAME_TAGS):
        problems.append(f"No German text for tag: {text!r} (or add it to SAME_TAGS in src/check.py)")
    for text in sorted(german.TEXT.keys() - page.texts):
        problems.append(f"German text no longer used: {text!r}")
    for text in sorted(german.TAGS.keys() - page.tags):
        problems.append(f"German tag no longer used: {text!r}")
    for link in sorted(set(page.links)):
        if link.startswith("#"):
            if link[1:] not in page.ids:
                problems.append(f"Link to a missing section: {link}")
        elif not re.match(r"https?:|mailto:", link):
            if not (folder / link.split("#")[0].split("?")[0]).exists():
                problems.append(f"Missing file: {link}")
    for dup in sorted({i for i in page.ids if page.ids.count(i) > 1}):
        problems.append(f"Duplicate id: {dup}")
    return problems
