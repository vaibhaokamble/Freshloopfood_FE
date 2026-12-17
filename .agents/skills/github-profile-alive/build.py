"""Build an animated, dark-themed GitHub profile README from profile.json.

Usage: python3 build.py profile.json <profile-repo-folder>

Writes into the folder: README.md, assets/*.svg, scripts/city.py, scripts/fish.py and
.github/workflows/profile.yml. Nothing else in the folder is touched, and nothing is pushed.
The 3D city and the fish tank (profile/*.svg) are drawn by preview.py locally and by the
workflow every day on GitHub.
"""
import base64
import html
import json
import math
import pathlib
import shutil
import sys
import textwrap
import urllib.request

HERE = pathlib.Path(__file__).resolve().parent
FONTS_DIR = HERE / "fonts"


def esc(s):
    return html.escape(str(s), quote=True)


def font(name):
    return base64.b64encode((FONTS_DIR / name).read_bytes()).decode()


FONTS = f"""<style>
@font-face{{font-family:SG;font-weight:700;src:url(data:font/woff2;base64,{font("space-grotesk-latin-700-normal.woff2")}) format('woff2')}}
@font-face{{font-family:SG;font-weight:500;src:url(data:font/woff2;base64,{font("space-grotesk-latin-500-normal.woff2")}) format('woff2')}}
@font-face{{font-family:IN;font-weight:500;src:url(data:font/woff2;base64,{font("inter-latin-500-normal.woff2")}) format('woff2')}}
.sg{{font-family:SG,'Segoe UI',sans-serif;font-weight:700}}
.sg5{{font-family:SG,'Segoe UI',sans-serif;font-weight:500}}
.in{{font-family:IN,'Segoe UI',sans-serif;font-weight:500}}
</style>"""
MONO = 'font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-weight="600"'
BG = ('<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#161c4e"/>'
      '<stop offset=".55" stop-color="#0b1030"/><stop offset="1" stop-color="#060a16"/></linearGradient>')
CYAN, VIOLET, ORANGE = "#3de0ff", "#8b6cff", "#ff7a45"


def fit(text, size, max_w, em=.56):
    """Font size so text fits max_w (approximate glyph width = em * size)."""
    return round(min(size, max_w / max(1, len(text) * em)), 1)


def blob(cx, cy, r, color, dx, dy, dur):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{color}" opacity=".55" filter="url(#blur)">'
            f'<animateTransform attributeName="transform" type="translate" values="0 0;{dx} {dy};0 0" dur="{dur}s" '
            f'repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/></circle>')


BLUR = '<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter>'


def panel(W, H, title, body, label, A):
    head = f'<text x="34" y="44" {MONO} font-size="15" fill="{A}">{esc(title)}</text>' if title else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{esc(label)}">'
            f'{FONTS}<defs>{BG}{BLUR}<clipPath id="pc"><rect width="{W}" height="{H}" rx="18"/></clipPath>'
            f'<pattern id="pd" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#ffffff" fill-opacity=".06"/></pattern></defs>'
            f'<g clip-path="url(#pc)"><rect width="{W}" height="{H}" fill="url(#bg)"/><rect width="{W}" height="{H}" fill="url(#pd)"/>{head}{body}</g>'
            f'<rect x=".75" y=".75" width="{W - 1.5}" height="{H - 1.5}" rx="18" fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="1.5"/></svg>')


def hero(p, A):
    W, H = 1200, 400
    name = p["name"]
    ns = fit(name, 92, 800, .58)
    roles = " / ".join(p["roles"])
    rs = fit(roles, 29, 860, .5)
    role_svg = f' <tspan fill="{A}">/</tspan> '.join(esc(r) for r in p["roles"])
    rings = ""
    for i, (r, dur, c) in enumerate([(70, 14, A), (112, 22, CYAN), (154, 30, VIOLET), (196, 40, ORANGE)]):
        dash = ' stroke-dasharray="3 9"' if i % 2 else ""
        rings += (f'<g><circle r="{r}" fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="1.4"{dash}/>'
                  f'<circle cx="{r}" cy="0" r="{7 - i}" fill="{c}"><animate attributeName="opacity" values="1;.45;1" dur="2.4s" repeatCount="indefinite" begin="{i * .4}s"/></circle>'
                  f'<animateTransform attributeName="transform" type="rotate" from="{i * 70} 0 0" to="{i * 70 + (360 if i % 2 == 0 else -360)} 0 0" dur="{dur}s" repeatCount="indefinite"/></g>')
    chips, x = "", 64
    for k, chip in enumerate(p.get("chips", [])[:2]):
        w = round(len(chip) * 10.6 + (44 if k == 0 else 66))
        if k == 0:
            chips += (f'<rect x="{x}" y="300" width="{w}" height="44" rx="22" fill="{A}"/>'
                      f'<text x="{x + w / 2}" y="328" text-anchor="middle" fill="#111" font-weight="700">{esc(chip)}</text>')
        else:
            chips += (f'<rect x="{x}" y="300" width="{w}" height="44" rx="22" fill="none" stroke="#ffffff" stroke-opacity=".28"/>'
                      f'<circle cx="{x + 24}" cy="322" r="6" fill="#3ddc84"><animate attributeName="r" values="6;9;6" dur="1.6s" repeatCount="indefinite"/></circle>'
                      f'<text x="{x + 40}" y="328" fill="#e8e8ef">{esc(chip)}</text>')
        x += w + 14
    cmd = "whoami"
    cw = len(cmd) * 15.4
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{esc(name)}. {esc(roles)}.">
{FONTS}<defs>{BG}{BLUR}<clipPath id="card"><rect width="{W}" height="{H}" rx="22"/></clipPath>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#ffffff" fill-opacity=".09"/></pattern>
<linearGradient id="name" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ffffff"/>
<stop offset=".55" stop-color="{A}"><animate attributeName="offset" values="-.2;1.2" dur="4.5s" repeatCount="indefinite"/></stop>
<stop offset=".65" stop-color="#ffffff"><animate attributeName="offset" values="-.1;1.3" dur="4.5s" repeatCount="indefinite"/></stop><stop offset="1" stop-color="#ffffff"/></linearGradient>
<clipPath id="typed"><rect x="122" y="70" height="40" width="0"><animate attributeName="width" values="0;0;{cw};{cw};0" keyTimes="0;.08;.3;.9;1" dur="7s" repeatCount="indefinite"/></rect></clipPath></defs>
<g clip-path="url(#card)"><rect width="{W}" height="{H}" fill="url(#bg)"/>
{blob(180, 60, 170, VIOLET, 60, 40, 11)}{blob(980, 330, 190, "#1aa6c4", -70, -30, 13)}{blob(620, 420, 150, A, 50, -50, 9)}
<rect width="{W}" height="{H}" fill="url(#dots)"/>
<g {MONO} font-size="25"><text x="64" y="98" fill="{A}">~ $</text><text x="124" y="98" fill="#e8e8ef" clip-path="url(#typed)">{cmd}</text>
<rect x="124" y="76" width="13" height="28" fill="{A}"><animate attributeName="x" values="124;124;{126 + cw};{126 + cw};124" keyTimes="0;.08;.3;.9;1" dur="7s" repeatCount="indefinite"/>
<animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></rect></g>
<text x="60" y="208" class="sg" font-size="{ns}" letter-spacing="-2" fill="url(#name)">{esc(name)}</text>
<text x="64" y="262" class="sg5" font-size="{rs}" fill="#c9c9d3">{role_svg}</text>
<g class="in" font-size="19">{chips}</g>
<g transform="translate(985 205)">{rings}<circle r="26" fill="{A}"/><text y="8" text-anchor="middle" {MONO} font-size="20" fill="#111">&lt;/&gt;</text></g></g>
<rect x=".75" y=".75" width="{W - 1.5}" height="{H - 1.5}" rx="22" fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="1.5"/></svg>"""


def about(p, A):
    W = 1200
    lines = textwrap.wrap(p["about"], 84)[:5]
    H = 172 + len(lines) * 30 + (60 if p.get("now") else 20)
    heads = p.get("headlines") or [p["roles"][0]]
    step, T = 3.2, 3.2 * len(heads)
    rot = ""
    for i, line in enumerate(heads):
        a, b = i * step / T, (i + 1) * step / T
        kt = f"0;{a:.4f};{a + .03:.4f};{max(b - .03, a + .04):.4f};{b:.4f};1"
        rot += (f'<text x="34" y="100" class="sg" font-size="{fit(line, 34, 1120, .55)}" fill="#ffffff" opacity="{1 if len(heads) == 1 else 0}">{esc(line)}'
                + ("" if len(heads) == 1 else
                   f'<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="{kt}" dur="{T}s" repeatCount="indefinite"/>'
                   f'<animateTransform attributeName="transform" type="translate" values="0 18;0 18;0 0;0 0;0 -14;0 -14" keyTimes="{kt}" dur="{T}s" repeatCount="indefinite"/>')
                + "</text>")
    bar = f'<rect x="34" y="122" width="64" height="4" rx="2" fill="{A}"><animate attributeName="width" values="64;180;64" dur="{step}s" repeatCount="indefinite"/></rect>'
    text = "".join(f'<text x="34" y="{172 + i * 30}" class="in" font-size="20" fill="#c9cde6">{esc(t)}</text>' for i, t in enumerate(lines))
    now = ""
    if p.get("now"):
        now = (f'<rect x="34" y="{H - 52}" width="12" height="12" rx="6" fill="#3ddc84"><animate attributeName="opacity" values="1;.35;1" dur="1.6s" repeatCount="indefinite"/></rect>'
               f'<text x="56" y="{H - 41}" class="in" font-size="19" fill="#ffffff"><tspan font-weight="700">Right now:</tspan> {esc(p["now"])}</text>')
    body = blob(1060, 40, 160, VIOLET, -40, 30, 12) + blob(1150, H, 140, "#1aa6c4", -30, -20, 10) + rot + bar + text + now
    label = " ".join(heads) + " " + p["about"] + (f" Right now: {p['now']}" if p.get("now") else "")
    return panel(W, H, "~/about", body, label, A), label


def icon(kind, c):
    if kind == "instagram":
        return f'<rect x="-13" y="-13" width="26" height="26" rx="8" fill="none" stroke="{c}" stroke-width="2.6"/><circle r="6" fill="none" stroke="{c}" stroke-width="2.6"/><circle cx="7.5" cy="-7.5" r="1.8" fill="{c}"/>'
    if kind == "youtube":
        return f'<rect x="-15" y="-11" width="30" height="22" rx="7" fill="{c}"/><polygon points="-4,-6 7,0 -4,6" fill="#0b1030"/>'
    if kind == "linkedin":
        return f'<rect x="-13" y="-13" width="26" height="26" rx="5" fill="{c}"/><text y="7" text-anchor="middle" class="sg" font-size="17" fill="#0b1030">in</text>'
    if kind == "x":
        return f'<path d="M-10 -11 L10 11 M10 -11 L-10 11" stroke="{c}" stroke-width="3" stroke-linecap="round"/>'
    if kind == "website":
        return f'<circle r="13" fill="none" stroke="{c}" stroke-width="2.4"/><ellipse rx="6" ry="13" fill="none" stroke="{c}" stroke-width="2"/><path d="M-13 0 H13" stroke="{c}" stroke-width="2"/>'
    if kind == "guides":
        return f'<path d="M-13 -11 h10 q3 0 3 3 v20 q0 -3 -3 -3 h-10 Z M13 -11 h-10 q-3 0 -3 3 v20 q0 -3 3 -3 h10 Z" fill="none" stroke="{c}" stroke-width="2.4" stroke-linejoin="round"/>'
    return f'<text y="8" text-anchor="middle" {MONO} font-size="20" fill="{c}">&lt;/&gt;</text>'


LINK_COLORS = {"instagram": "#ff5c8a", "youtube": "#ff4444", "linkedin": "#4ea3ff", "x": "#e8e8ef", "website": CYAN, "github": "#e8e8ef"}


def link_button(link, A):
    W, H = 390, 84
    c = LINK_COLORS.get(link["kind"], A)
    handle = link["handle"]
    body = (f'<circle cx="52" cy="{H / 2}" r="26" fill="{c}" fill-opacity=".14"><animate attributeName="r" values="24;28;24" dur="2.4s" repeatCount="indefinite"/></circle>'
            f'<g transform="translate(52 {H / 2})">{icon(link["kind"], c)}</g>'
            f'<text x="94" y="36" class="in" font-size="15" fill="#9aa0c4">{esc(link["label"])}</text>'
            f'<text x="94" y="62" class="sg" font-size="{fit(handle, 22, 240, .56)}" fill="#ffffff">{esc(handle)}</text>'
            f'<text x="{W - 26}" y="{H / 2 + 7}" {MONO} font-size="20" fill="{c}" text-anchor="end">-&gt;</text>')
    return panel(W, H, "", body, f'{link["label"]} {handle}', A)


def header(title, sub, A):
    W, H = 1200, 64
    body = (f'<text x="34" y="40" {MONO} font-size="17" fill="{A}">{esc(title)}</text>'
            f'<text x="{W - 34}" y="40" class="in" font-size="15" fill="#9aa0c4" text-anchor="end">{esc(sub)}</text>'
            f'<rect y="{H - 3}" width="260" height="3" fill="{A}" opacity=".7"><animate attributeName="x" values="-260;{W}" dur="5s" repeatCount="indefinite"/></rect>')
    return panel(W, H, "", body, f"{title}: {sub}", A)


def card(pr, acc):
    W, H = 580, 190
    name = pr["repo"]
    lines = textwrap.wrap(pr.get("description", ""), 46)
    if len(lines) > 2:
        lines = [lines[0], textwrap.shorten(" ".join(lines[1:]), 46, placeholder="...")]
    lang, lc = pr.get("language", ""), pr.get("language_color", "#8a8a99")
    desc = "".join(f'<text x="30" y="{98 + i * 26}" class="in" font-size="17.5" fill="#b4b4c0">{esc(t)}</text>' for i, t in enumerate(lines))
    lang_svg = f'<circle cx="38" cy="160" r="7" fill="{lc}"/><text x="54" y="166" class="in" font-size="16" fill="#d0d0da">{esc(lang)}</text>' if lang else ""
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{esc(name)}: {esc(pr.get("description", ""))}">'
           f'{FONTS}<defs>{BG}<clipPath id="c"><rect width="{W}" height="{H}" rx="18"/></clipPath>'
           f'<linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="{acc}" stop-opacity="0"/><stop offset=".5" stop-color="{acc}" stop-opacity=".9"/><stop offset="1" stop-color="{acc}" stop-opacity="0"/></linearGradient></defs>'
           f'<g clip-path="url(#c)"><rect width="{W}" height="{H}" fill="url(#bg)"/><circle cx="{W - 40}" cy="-10" r="120" fill="{acc}" opacity=".13"/>'
           f'<rect y="0" width="220" height="3" fill="url(#g)"><animate attributeName="x" values="-220;{W}" dur="3.2s" repeatCount="indefinite"/></rect>'
           f'<text x="30" y="58" class="sg" font-size="{fit(name, 30, 520, .56)}" letter-spacing="-.5" fill="#fff">{esc(name)}</text>{desc}{lang_svg}'
           f'<text x="{W - 30}" y="166" text-anchor="end" {MONO} font-size="16" fill="{acc}">open repo -&gt;</text></g>'
           f'<rect x=".75" y=".75" width="{W - 1.5}" height="{H - 1.5}" rx="18" fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="1.5"/></svg>')
    return svg


def tools(ids, A):
    W = 1200
    n = len(ids)
    per = min(n, 12)
    rows = math.ceil(n / per)
    req = urllib.request.Request(f"https://skillicons.dev/icons?i={','.join(ids)}&perline={per}", headers={"User-Agent": "github-profile-alive"})
    icons = base64.b64encode(urllib.request.urlopen(req, timeout=30).read()).decode()
    iw = per * 75
    H = 100 + rows * (iw / per) + 10
    body = (f'<text x="{W - 34}" y="44" class="in" font-size="15" fill="#9aa0c4" text-anchor="end">what I build with</text>'
            f'<image x="{(W - iw) / 2}" y="70" width="{iw}" height="{rows * iw / per}" href="data:image/svg+xml;base64,{icons}"/>')
    return panel(W, H, "~/tools", body, "Tools I use: " + ", ".join(ids), A)


def repo_url(user, repo):
    return f"https://github.com/{user}/{repo}"


def main():
    cfg_path, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    p = json.loads(cfg_path.read_text())
    A = p.get("accent", "#d7ff3c")
    user = p["username"]
    (out / "assets").mkdir(parents=True, exist_ok=True)
    (out / "scripts").mkdir(exist_ok=True)
    (out / ".github/workflows").mkdir(parents=True, exist_ok=True)
    (out / "profile").mkdir(exist_ok=True)

    (out / "assets/hero.svg").write_text(hero(p, A))
    about_svg, about_label = about(p, A)
    (out / "assets/about.svg").write_text(about_svg)
    links = p.get("links", [])[:4]
    for i, l in enumerate(links):
        (out / f"assets/link-{i + 1}.svg").write_text(link_button(l, A))
    projects = p.get("projects", [])[:4]
    accents = [A, CYAN, VIOLET, ORANGE]
    for i, pr in enumerate(projects):
        (out / f"assets/project-{i + 1}.svg").write_text(card(pr, accents[i % 4]))
    if projects:
        (out / "assets/header-work.svg").write_text(header("~/featured-work", p.get("work_subtitle", "things I built"), A))
    if p.get("tools"):
        (out / "assets/tools.svg").write_text(tools(p["tools"], A))

    for f in ("city.py", "fish.py"):
        shutil.copy(HERE / "files/scripts" / f, out / "scripts" / f)
    wf = (HERE / "files/profile.yml").read_text().replace("{{ACCENT}}", A)
    (out / ".github/workflows/profile.yml").write_text(wf)
    gi = out / ".gitignore"
    if "preview/" not in (gi.read_text() if gi.exists() else ""):
        with gi.open("a") as fh:
            fh.write("preview/\nscripts/__pycache__/\n")

    md = [f'<p align="center">\n  <img src="assets/hero.svg" width="100%" alt="{esc(p["name"])}. {esc(" / ".join(p["roles"]))}.">\n</p>',
          f'<p align="center">\n  <img src="assets/about.svg" width="100%" alt="{esc(about_label)}">\n</p>']
    if links:
        w = 96 // len(links)
        md.append('<p align="center">\n' + "\n".join(
            f'  <a href="{esc(l["url"])}"><img src="assets/link-{i + 1}.svg" width="{w}%" alt="{esc(l["label"])} {esc(l["handle"])}"></a>'
            for i, l in enumerate(links)) + "\n</p>")
    if projects:
        md.append('<p align="center">\n  <img src="assets/header-work.svg" width="100%" alt="Featured work">\n</p>')
        md.append('<p align="center">\n' + "\n".join(
            f'  <a href="{esc(pr.get("url") or repo_url(user, pr["repo"]))}"><img src="assets/project-{i + 1}.svg" width="49%" alt="{esc(pr["repo"])}: {esc(pr.get("description", ""))}"></a>'
            for i, pr in enumerate(projects)) + "\n</p>")
    if p.get("tools"):
        md.append(f'<p align="center">\n  <img src="assets/tools.svg" width="100%" alt="Tools I use: {esc(", ".join(p["tools"]))}">\n</p>')
    md.append(f'<p align="center">\n  <img src="profile/city-3d.svg" width="100%" alt="{esc(user)}\'s last 12 months of contributions as an animated 3D city, one building per day, with commits, pull requests, stars, forks, repos, best streak and top languages. Updated daily.">\n</p>')
    md.append(f'<p align="center">\n  <img src="profile/fish.svg" width="100%" alt="Fish tank: a fish swims through the empty days of {esc(user)}\'s contribution graph and eats the food in them, while every day with contributions stays. Updated daily.">\n</p>')
    (out / "README.md").write_text("\n\n".join(md) + "\n")
    print(f"built {out}/README.md and {len(list((out / 'assets').glob('*.svg')))} panels")


if __name__ == "__main__":
    main()
