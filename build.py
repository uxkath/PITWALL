#!/usr/bin/env python3
"""Zero-dependency bundler: stitches styles/*.css and js/*.js into dist/pitwall.html."""
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))

CSS_FILES = [
    "styles/01-theme-and-base.css",
    "styles/02-layout-and-views.css",
    "styles/03-components-and-overrides.css",
]

JS_FILES = [
    "js/01-data-and-hydration.js",
    "js/02-state-and-chrome.js",
    "js/03-championship-and-circuit.js",
    "js/04-render-views.js",
    "js/05-overlays-and-events.js",
]

def read(rel):
    with open(os.path.join(ROOT, rel), "r", encoding="utf-8") as f:
        return f.read()

def main():
    html = read("index.html")
    css = "".join(read(p) for p in CSS_FILES)
    js = "".join(read(p) for p in JS_FILES)

    style_block = '<style>' + css + "</style>"
    js_block = '<script>' + js + "</script>"

    html = re.sub(
        r"\n  <!-- @BUILD_CSS -->.*?<!-- @/BUILD_CSS -->\n",
        lambda _: style_block,
        html,
        count=1,
        flags=re.S,
    )
    html = re.sub(
        r"<!-- @BUILD_JS -->.*?<!-- @/BUILD_JS -->",
        lambda _: js_block,
        html,
        count=1,
        flags=re.S,
    )

    out_dir = os.path.join(ROOT, "dist")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "pitwall.html")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Built {out_path} ({len(html.splitlines()):,} lines, {len(html.encode('utf-8'))/1024:.1f} KB)")

if __name__ == "__main__":
    main()
