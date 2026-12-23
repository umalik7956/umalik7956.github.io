"""Turn the finished English page into the German one.

Every visible text and label is looked up in src/german.py by its exact English
wording. Skill and project tags use their own list, so names such as "CV"
(cyclic voltammetry) stay as they are.
"""
import re
from html import unescape

import german

# Comments, scripts, styles and icons are copied as they are; then come single tags
PIECES = re.compile(r"(<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>|<[^>]+>)", re.S)
LABELS = re.compile(r'\b(aria-label|alt|title|content)="([^"]*)"')


def escape(text):
    return (text.replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


def look_up(text, words):
    key = re.sub(r"\s+", " ", unescape(text)).strip()
    return escape(words[key]) if key in words else None


def to_german(html):
    out, in_tag = [], False
    for piece in PIECES.split(html):
        if piece.startswith(("<!--", "<script", "<style", "<svg")):
            out.append(piece)
        elif piece.startswith("<"):
            in_tag = piece == '<span class="tag">'
            out.append(LABELS.sub(
                lambda m: f'{m[1]}="{look_up(m[2], german.TEXT) or m[2]}"', piece))
        else:
            new = look_up(piece, german.TAGS if in_tag else german.TEXT)
            if new:
                body = piece.strip()
                piece = piece.replace(body, new, 1)
            out.append(piece)
    return "".join(out)
