"""Content Security Policy: tells the browser to run only the scripts written here.

Every script gets a fingerprint in the page head. A script that was injected,
changed or loaded from elsewhere has no fingerprint, so the browser refuses it.
"""
import base64
import hashlib
import re

POLICY = ("default-src 'none'; script-src {scripts}; style-src 'self' 'unsafe-inline'; img-src 'self'; "
          "font-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'")
META = re.compile(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n')
SCRIPT = re.compile(r"<script>(.*?)</script>", re.S)
CHARSET = '<meta charset="UTF-8">\n'


def lock(html):
    """The page with an up-to-date policy right after its charset."""
    html = META.sub("", html)
    if html.count(CHARSET) != 1:
        raise ValueError("page needs exactly one " + CHARSET.strip())
    prints = dict.fromkeys(
        "'sha256-" + base64.b64encode(hashlib.sha256(code.encode("utf-8")).digest()).decode() + "'"
        for code in SCRIPT.findall(html))
    meta = f'<meta http-equiv="Content-Security-Policy" content="{POLICY.format(scripts=" ".join(prints))}">\n'
    return html.replace(CHARSET, CHARSET + meta)


def unsafe(html):
    """Things the policy would block, or that would weaken the page."""
    found = []
    for tag in re.findall(r"<[a-zA-Z][^>]*>", re.sub(r"<(script|style)\b[^>]*>.*?</\1>", "", html, flags=re.S)):
        if re.search(r"\son[a-z]+\s*=", tag):
            found.append(f"Inline event handler: {tag[:90]}")
        if re.search(r"(href|src)\s*=\s*[\"']?\s*javascript:", tag, re.I):
            found.append(f"javascript: link: {tag[:90]}")
        if re.match(r"<(img|iframe|embed|object|link)\b", tag) and re.search(r'src="https?:', tag):
            found.append(f"Loaded from another site: {tag[:90]}")
        if 'target="_blank"' in tag and "noopener" not in tag:
            found.append(f"New tab without rel=noopener: {tag[:90]}")
    for tag in re.findall(r"<script\b[^>]*>", html):
        if tag not in ("<script>", '<script type="application/ld+json">'):
            found.append(f"Script the policy does not cover: {tag}")
    return found
