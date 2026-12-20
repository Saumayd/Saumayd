"""Create an isometric SVG of 26 complete weeks of the public profile calendar.

Input is a GitHub GraphQL response on stdin. The same anonymous GitHub profile
calendar is checked to prevent authenticated, non-public activity leaking.
A saved public HTML fixture can replace the network request through --public-html.
"""
from __future__ import annotations

import argparse
import calendar
from datetime import date, timedelta
from html import escape
from html.parser import HTMLParser
import json
from math import ceil
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen


class CalendarParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.days = {}
        self.counts = {}
        self.current = None
        self.tip = []

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if tag == "td" and "data-date" in attrs and "id" in attrs:
            self.days[attrs["id"]] = attrs["data-date"]
        if tag == "tool-tip" and attrs.get("for", "").startswith("contribution-day"):
            self.current = attrs["for"]
            self.tip = []

    def handle_data(self, text):
        if self.current is not None:
            self.tip.append(text)

    def handle_endtag(self, tag):
        if tag == "tool-tip" and self.current is not None:
            match = re.match(r"(No|[0-9,]+) contribution(?:s)? on ", "".join(self.tip).strip())
            if match:
                number = match.group(1)
                self.counts[self.current] = 0 if number == "No" else int(number.replace(",", ""))
            self.current = None

    def daily(self):
        return {self.days[key]: count for key, count in self.counts.items() if key in self.days}


def complete_range(days):
    """Use the latest available complete Sunday–Saturday window in the API."""
    newest = max(date.fromisoformat(day) for day in days)
    last = newest - timedelta(days=(newest.weekday() + 2) % 7)
    first = last - timedelta(days=181)
    range_days = [first + timedelta(days=index) for index in range(182)]
    if any(day.isoformat() not in days for day in range_days):
        raise ValueError("GraphQL result does not cover 26 full weeks")
    return range_days


def public_counts(login, date_range, fixture):
    if fixture is not None:
        document = fixture.read_text(encoding="utf-8")
    else:
        # This request is deliberately anonymous, without any cookies or tokens.
        start, end = date_range[0], date_range[-1]
        url = f"https://github.com/users/{login}/contributions?from={start}&to={end}"
        req = Request(url, headers={"User-Agent": "public-profile-contribution-svg"})
        with urlopen(req, timeout=20) as resp:
            document = resp.read().decode("utf-8")
    parser = CalendarParser()
    parser.feed(document)
    available = parser.daily()
    missing = [day.isoformat() for day in date_range if day.isoformat() not in available]
    if missing:
        raise ValueError(f"Anonymous calendar missing {len(missing)} date(s); keeping previous SVG")
    return [available[day.isoformat()] for day in date_range]


def polygon(points, fill, stroke="none", width=1):
    return (
        '<polygon points="' + " ".join(f"{x:.1f},{y:.1f}" for x, y in points) + '"'
        + f' fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>'
    )


def render(days, counts):
    maximum = max(counts)
    active = sum(count > 0 for count in counts)
    total = sum(counts)
    scale = min(19.0, 86 / max(1, maximum))
    first, last = days[0], days[-1]
    period = f"{first.day} {calendar.month_abbr[first.month]} {first.year} – {last.day} {calendar.month_abbr[last.month]} {last.year}"
    pieces = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="455" viewBox="0 0 1100 455" role="img" aria-labelledby="title desc">',
        '<title id="title">Activity skyline</title>',
        f'<desc id="desc">Isometric public GitHub activity for {period}: {total} contributions across {active} active days. Each block represents a day. Taller blocks mean more contributions.</desc>',
        '''<defs>
      <linearGradient id="bg" x2="1" y2="1"><stop stop-color="#050f29"/><stop offset=".61" stop-color="#101e53"/><stop offset="1" stop-color="#123898"/></linearGradient>
      <radialGradient id="moon"><stop stop-color="#2f80ec" stop-opacity=".68"/><stop offset="1" stop-color="#2f80ec" stop-opacity="0"/></radialGradient>
      <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#18367c"/><stop offset="1" stop-color="#102252"/></linearGradient>
      <pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".64" fill="#8dc9fd"/></pattern>
      <clipPath id="bg-crop"><path d="M0 0h1100v427l-28 28H0z"/></clipPath>
    </defs>
    <g clip-path="url(#bg-crop)">
    <path d="M0 0h1100v455H0z" fill="url(#bg)"/>
    <ellipse cx="856" cy="242" rx="328" ry="226" fill="url(#moon)"/>
    <path d="M1050-21h117V73L839 455H672z" fill="#398bf4" opacity=".14"/>
    <path d="M1037 0h62L713 455h-62z" fill="url(#dots)" opacity=".2"/>
    <path d="M707 43l101-25-31 21 31 4-73 13-58-4zM973 65h97l-21 16h-55z" fill="#4cd7ff" opacity=".24"/>
    <path d="M44 44h18l-11 12H33zm24 0h7l-11 12h-7z" fill="#81e9ff"/>
    <text x="88" y="54" fill="#9cecff" font-family="Consolas,'Courier New',monospace" font-size="18" font-weight="700" letter-spacing="3">STATUS / GITHUB ACTIVITY</text>
    <text x="42" y="117" fill="#1c59c9" font-family="'Arial Black',Arial,sans-serif" font-size="56" font-style="italic" font-weight="900" letter-spacing="-1">ACTIVITY SKYLINE</text>
    <text x="42" y="112" fill="#eefcff" font-family="'Arial Black',Arial,sans-serif" font-size="56" font-style="italic" font-weight="900" letter-spacing="-1">ACTIVITY SKYLINE</text>''',
        f'<text x="44" y="145" fill="#b7daf8" font-family="Arial,sans-serif" font-size="21">26 weeks · {escape(period)}</text>',
        f'<text x="1047" y="60" text-anchor="end" fill="#e8faff" font-family="Arial,sans-serif" font-size="40" font-weight="700">{total:,}</text>',
        '<text x="1047" y="84" text-anchor="end" fill="#a1dbfc" font-family="Consolas,monospace" font-size="16" font-weight="700" letter-spacing="1.5">PROFILE CONTRIBUTIONS</text>',
        f'<text x="1047" y="106" text-anchor="end" fill="#b5d1f0" font-family="Arial,sans-serif" font-size="16">{active} active days · peak {maximum} in one day</text>',
    ]

    def project(week, weekday, elevation=0):
        return 216 + week * 29 - weekday * 12, 271 - week * 2.7 + weekday * 14.6 - elevation

    board = [project(0, 0, -5), project(26, 0, -5), project(26, 7, -5), project(0, 7, -5)]
    bottom = [(x, y + 9) for x, y in board]
    pieces += [
        polygon([board[3], board[2], bottom[2], bottom[3]], "#081537", "#2b5295"),
        polygon([board[1], board[2], bottom[2], bottom[1]], "#12335f", "#2b5295"),
        polygon(board, "url(#floor)", "#3665aa"),
    ]
    for week in range(26):
        for weekday in range(7):
            top = [project(week+.08, weekday+.09), project(week+.86, weekday+.09),
                   project(week+.86, weekday+.9), project(week+.08, weekday+.9)]
            pieces.append(polygon(top, "#101e48", "#3d66a4", .45))

    for week, weekday in sorted(((w, d) for w in range(26) for d in range(7)), key=lambda x: (x[1] - x[0], x[1])):
        index = week * 7 + weekday
        count = counts[index]
        if not count:
            continue
        h = count * scale
        floor = [project(week+.12, weekday+.12), project(week+.82, weekday+.12),
                 project(week+.82, weekday+.87), project(week+.12, weekday+.87)]
        top = [(x, y-h) for x, y in floor]
        if count >= max(2, ceil(maximum * .68)):
            colors = ("#b0faff", "#42aaf5", "#2671d7")
        elif count >= max(2, ceil(maximum * .33)):
            colors = ("#65dfff", "#2986ed", "#1a49ae")
        else:
            colors = ("#39acf5", "#235ecc", "#203e94")
        title = f"{days[index].isoformat()}: {count} contribution" + ("s" if count != 1 else "")
        pieces.extend((
            f'<g><title>{title}</title>',
            polygon([top[3], top[2], floor[2], floor[3]], colors[2], "#101e49", .5),
            polygon([top[1], top[2], floor[2], floor[1]], colors[1], "#101e49", .5),
            polygon(top, colors[0], "#b2e7ff", .46),
            "</g>",
        ))

    for weekday, label in ((0, "SUN"), (3, "WED"), (6, "SAT")):
        x,y=project(0,weekday+.55)
        pieces.append(f'<text x="{x-15:.1f}" y="{y+4:.1f}" text-anchor="end" fill="#91b4e4" font-family="Consolas,monospace" font-size="14">{label}</text>')
    shown_months = []
    for week in range(26):
        month = days[week * 7].month
        if month not in shown_months:
            shown_months.append(month)
            x, y = project(week + .15, 7.3, -10)
            pieces.append(f'<text x="{x:.1f}" y="{y+12:.1f}" fill="#9cc3eb" font-family="Consolas,monospace" font-size="15">{calendar.month_abbr[month].upper()}</text>')

    pieces.extend((
        '<path d="M41 419h1004" stroke="#4485c3" stroke-opacity=".52"/>',
        '<text x="43" y="443" fill="#a8c8ed" font-family="Arial,sans-serif" font-size="18">Calendar visible to signed-out visitors</text>',
        '<path d="M764 431h15v10h-15z" fill="#1e3769" stroke="#5586c4"/>',
        '<path d="M785 431h15v10h-15z" fill="#39acf5"/>',
        '<path d="M806 431h15v10h-15z" fill="#b0faff"/>',
        '<text x="830" y="443" fill="#a8c8ed" font-family="Arial,sans-serif" font-size="17">Taller = more in a day</text>',
        '<path d="M1 1h1098v426l-28 27H1z" stroke="#428cda" stroke-opacity=".48" fill="none"/>',
        '</g></svg>',
    ))
    return "\n".join(pieces) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--login", required=True)
    ap.add_argument("--output", type=Path, required=True)
    ap.add_argument("--public-html", type=Path)
    args = ap.parse_args()
    if re.fullmatch(r"[A-Za-z0-9-]{1,39}", args.login) is None:
        ap.error("invalid GitHub login")
    source = json.load(sys.stdin)
    if source.get("errors"):
        raise ValueError("GitHub GraphQL returned errors")
    weeks = source["data"]["user"]["contributionsCollection"]["contributionCalendar"]["weeks"]
    authenticated = {day["date"]: day["contributionCount"] for week in weeks for day in week["contributionDays"]}
    days = complete_range(authenticated)
    counts = public_counts(args.login, days, args.public_html)
    comparison = sum(authenticated[day.isoformat()] != count for day, count in zip(days, counts))
    print(f"Anonymous calendar verified for {len(days)} dates ({comparison} differ from authenticated API); using anonymous values.")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(render(days, counts), encoding="utf-8")


if __name__ == "__main__":
    main()
