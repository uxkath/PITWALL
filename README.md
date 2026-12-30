# Pitwall — Split Project

This folder contains the cleaned Pitwall app split into manageable files for GitHub and easy editing.

## Structure
- `index.html` — HTML markup shell (~960 lines)
- `styles/` — Stylesheets split into 3 files (~3,000 lines each)
- `js/` — Application code split into 5 files (~1,100–2,900 lines each)
- `build.py` — Zero-dependency bundler that builds `dist/pitwall.html`

## Build a Single Preview HTML
```bash
python3 build.py
```
This outputs a single self-contained file at `dist/pitwall.html` (ready to open in any browser or preview in Canvas).

## Note
Because the original app shares one script scope (`(function () { ... })();`), **edit the files in `js/` and run `python3 build.py`** rather than opening `index.html` directly without bundling.
