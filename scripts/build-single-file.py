"""Bundle the portal into one HTML file that opens with a double-click (no server needed).

Usage:  python scripts/build-single-file.py
Output: dist/stis-portal.html
"""
import base64, pathlib, re

root = pathlib.Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "assets/css/styles.css").read_text(encoding="utf-8")
html = re.sub(r'<link rel="stylesheet" href="assets/css/styles\.css(\?v=\d+)?">', lambda m: f"<style>\n{css}</style>", html)

def inline_js(m):
    src = (root / m.group(1)).read_text(encoding="utf-8")
    return f"<script>\n{src}</script>"

html = re.sub(r'<script src="(assets/js/[^"?]+)(?:\?v=\d+)?"></script>', inline_js, html)
for img in sorted((root / "assets/img").glob("*.webp")):
    b64 = base64.b64encode(img.read_bytes()).decode()
    html = html.replace(f"assets/img/{img.name}", f"data:image/webp;base64,{b64}")
for vid in sorted((root / "assets/video").glob("*.mp4")):
    b64 = base64.b64encode(vid.read_bytes()).decode()
    html = html.replace(f"assets/video/{vid.name}", f"data:video/mp4;base64,{b64}")
out = root / "dist" / "stis-portal.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding="utf-8")
print(f"Wrote {out} ({out.stat().st_size // 1024} KB)")
