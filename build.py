"""Join the files in src/ into one self-contained page, index.html.

Run it from anywhere:  python3 build.py
Needs Python 3.8 or later and no packages.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent

# The order matters: each script uses names defined in the ones before it.
SCRIPTS = [
    "base.js", "physics.js", "thermal.js", "sim.js", "flow.js", "scene3d.js",
    "draw.js", "old2d.js", "stator.js", "charts.js", "ui.js",
]


def read(name):
    return (ROOT / "src" / name).read_text(encoding="utf-8").rstrip("\n")


def build():
    scripts = "\n".join(read(name) for name in SCRIPTS)
    return (
        read("top.html")
        + "\n\n<script>\n{\n'use strict';\n" + scripts + "\n}\n</script>\n</body>\n</html>\n"
    )


if __name__ == "__main__":
    page = build()
    with open(ROOT / "index.html", "w", encoding="utf-8", newline="\n") as f:
        f.write(page)
    print(f"index.html built, {len(page.encode('utf-8')):,} bytes")
