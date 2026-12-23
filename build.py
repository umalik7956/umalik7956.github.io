"""Build the portfolio: python build.py

Fills src/templates/index.html and writes the finished page to index.html,
which is the file GitHub Pages serves. Never edit index.html by hand.
"""
import json
import sys
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined
from markupsafe import Markup

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

sys.path.insert(0, str(SRC))
import content  # noqa: E402  (src/content.py)
import german   # noqa: E402  (src/german.py)
from check import check  # noqa: E402  (src/check.py)


def escape(value):
    """Escape plain text for HTML; Markup (our own CSS and JS) passes through."""
    if isinstance(value, Markup):
        return value
    return (str(value).replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


def static(name):
    """Read a CSS or JS file that is placed inside the page."""
    return Markup((SRC / "static" / name).read_text(encoding="utf-8").rstrip("\n"))


def german_js():
    """Hand the German wording to the language switch in src/static/language.js."""
    def const(name, value):
        data = json.dumps(value, ensure_ascii=False, indent=2).replace("</", "<\\/")
        return f"const {name} = {data};"
    return Markup("\n".join([
        const("DE", german.TEXT),
        const("TAGS", german.TAGS),
        const("descDe", german.DESCRIPTION),
    ]))


def render():
    env = Environment(
        loader=FileSystemLoader(SRC / "templates"),
        undefined=StrictUndefined, finalize=escape,
        trim_blocks=True, lstrip_blocks=True, keep_trailing_newline=True,
    )
    return env.get_template("index.html").render(
        jobs=content.JOBS,
        filters=content.FILTERS,
        projects=content.PROJECTS,
        skills=content.SKILLS,
        education=content.EDUCATION,
        extras=content.EXTRAS,
        css=static("styles.css"),
        site_js=static("site.js"),
        german_js=german_js(),
        language_js=static("language.js"),
    )


if __name__ == "__main__":
    page = render()
    problems = check(page, ROOT)
    if problems:
        sys.exit("Not built:\n  " + "\n  ".join(problems))
    (ROOT / "index.html").write_text(page, encoding="utf-8", newline="\n")
    print(f"Built index.html ({len(page.encode('utf-8')) / 1024:.0f} KB), all checks passed")
