"""Style the GitHub stats renderer's public outputs for the Dark Hour profile."""
import argparse
from html import escape
from pathlib import Path
import re
import xml.etree.ElementTree as ET

W, H = 420, 264
METRICS = [
    ("stars", "Stars earned"),
    ("commits", "Commits", "past year"),
    ("prs", "Pull requests"),
    ("issues", "Issues opened"),
    ("contribs", "Repos contributed to", "past year"),
]
PALETTE = ["#72e5ff", "#6499ff", "#b5a7ff", "#7de0b7", "#ffc581", "#fba5c7"]


def values(file, test_id):
    root = ET.parse(file).getroot()
    return ["".join(el.itertext()).strip() for el in root.iter()
            if el.tag.endswith("}text") and el.get("data-testid") == test_id]


def text(x, y, value, css, anchor="start"):
    return f'<text x="{x}" y="{y}" class="{css}" text-anchor="{anchor}">{escape(value)}</text>'


def card(number, title, detail, lines, caption):
    return '\n'.join([
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title description">',
        f'<title id="title">{escape(title)}</title><desc id="description">{escape(detail)}</desc>',
        '<defs><linearGradient id="fill" x2="1" y2="1"><stop stop-color="#07142e"/><stop offset="1" stop-color="#132a62"/></linearGradient></defs>',
        """<style>
        text{font-family:Arial,Helvetica,sans-serif;fill:#eaf5ff}
        .eyebrow{font:700 10px Consolas,'Courier New',monospace;letter-spacing:1.8px;fill:#84ddff}
        .heading{font-size:27px;font-weight:800;letter-spacing:-.6px}
        .label{font-size:13px;font-weight:600}
        .number{font-size:14px;font-weight:700;fill:#e9f9ff;font-variant-numeric:tabular-nums}
        .muted{font-size:10px;fill:#9eb7db}
        .footer{font:700 10px Consolas,'Courier New',monospace;letter-spacing:.55px;fill:#adc8ec}
        </style>""",
        '<path d="M.5.5H419.5V246L401 263.5H.5Z" fill="url(#fill)" stroke="#315b97"/>',
        '<path d="M1 1h5v67H1z" fill="#73e3ff"/><path d="M367 1h53v57z" fill="#2d68d1" opacity=".25"/>',
        '<path d="M397 1h14l-19 22h-14z" fill="#6bcbff" opacity=".3"/>',
        text(23, 25, f"STATUS / {number}", "eyebrow"),
        text(22, 57, title, "heading"),
        '<path d="M22 71H398" stroke="#386198" opacity=".62"/>',
        *lines,
        '<path d="M22 229H398" stroke="#386198" opacity=".6"/>',
        text(22, 247, caption, "footer"),
        '</svg>', '',
    ])


def activity(file):
    lines, detail = [], []
    for i, (key, label, *qualifier) in enumerate(METRICS):
        found = values(file, key)
        if len(found) != 1 or not re.fullmatch(r"[\d,.]+\s*[kKmMbB]?", found[0]):
            raise ValueError(f"Missing or invalid activity metric: {key}")
        y = 96 + 28 * i
        lines += [f'<path d="M24 {y-8}l4 4-4 4-4-4z" fill="#78ddff" opacity="{.95 if i < 3 else .57}"/>',
                  text(38, y, label, "label"), text(396, y, found[0], "number", "end")]
        if qualifier:
            lines.append(text(306, y, qualifier[0], "muted", "end"))
        if i < len(METRICS) - 1:
            lines.append(f'<path d="M38 {y+9}H396" stroke="#31558e" opacity=".44"/>')
        detail.append(f"{label}{' (' + qualifier[0] + ')' if qualifier else ''}: {found[0]}")
    return card("01", "GitHub Activity", "; ".join(detail), lines, "PUBLIC GITHUB STATS")


def languages(file):
    entries = []
    for string in values(file, "lang-name"):
        match = re.fullmatch(r"(.+?)\s+(\d+(?:\.\d+)?)%", string)
        if not match:
            raise ValueError("Invalid language distribution")
        entries.append((match[1], match[2], float(match[2])))
    if not 1 <= len(entries) <= len(PALETTE) or not 99 <= sum(k for _, _, k in entries) <= 101:
        raise ValueError("Missing language data or invalid percentages")
    lines, detail = [], []
    for i, (language, display, share) in enumerate(entries):
        y = 94 + 23 * i
        display_name = language if len(language) <= 27 else language[:26] + "…"
        lines += [text(22, y, display_name, "label"), text(396, y, display + "%", "number", "end"),
                  f'<rect x="185" y="{y-8}" width="125" height="6" rx="3" fill="#07132c" stroke="#31548d"/>']
        if share:
            lines.append(f'<rect x="185" y="{y-8}" width="{max(1.3,125*share/100):.2f}" height="6" rx="3" fill="{PALETTE[i]}"/>')
        detail.append(f"{language}: {display}%")
    return card("02", "Top Languages", "; ".join(detail), lines, "CODE VOLUME IN PUBLIC REPOSITORIES")


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("activity", type=Path)
    cli.add_argument("languages", type=Path)
    cli.add_argument("directory", type=Path)
    args = cli.parse_args()
    cards = {"status-activity.svg": activity(args.activity),
             "status-languages.svg": languages(args.languages)}
    args.directory.mkdir(parents=True, exist_ok=True)
    for name, svg in cards.items():
        ET.fromstring(svg)
        dest = args.directory / name
        tmp = dest.with_suffix(".tmp")
        with tmp.open("w", encoding="utf-8", newline="\n") as file:
            file.write(svg)
        tmp.replace(dest)


if __name__ == "__main__":
    main()
