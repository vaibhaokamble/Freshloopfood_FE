"""Local preview of the profile, before anything is pushed.

Usage: python3 preview.py <profile-repo-folder>

1. Draws profile/city-3d.svg and profile/fish.svg from the user's real data
   (needs a GitHub token: GITHUB_TOKEN, or a logged-in `gh` CLI).
2. Renders README.md with GitHub's own Markdown API.
3. Writes preview/index.html: a mock of the GitHub profile page. Open it in any browser.
"""
import html
import json
import os
import pathlib
import re
import subprocess
import sys
import urllib.request


def token():
    if os.environ.get("GITHUB_TOKEN"):
        return os.environ["GITHUB_TOKEN"]
    try:
        return subprocess.run(["gh", "auth", "token"], capture_output=True, text=True, check=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        raise SystemExit("Needs a GitHub token: run `gh auth login`, or set GITHUB_TOKEN.")


def api(path, tok, data=None, accept="application/json"):
    req = urllib.request.Request("https://api.github.com" + path, data=data, headers={
        "Authorization": f"bearer {tok}", "Accept": accept, "User-Agent": "github-profile-alive",
        **({"Content-Type": "application/json"} if data else {})})
    return urllib.request.urlopen(req, timeout=60).read()


def main():
    out = pathlib.Path(sys.argv[1]).resolve()
    tok = token()
    wf = (out / ".github/workflows/profile.yml").read_text()
    accent = re.search(r'--accent "([^"]+)"', wf).group(1)
    login = re.search(r'alt="([^"]+)\'s last 12 months', (out / "README.md").read_text()).group(1)
    env = {**os.environ, "GITHUB_TOKEN": tok}
    for script, target in (("city.py", "profile/city-3d.svg"), ("fish.py", "profile/fish.svg")):
        subprocess.run([sys.executable, str(out / "scripts" / script), login, str(out / target), "--accent", accent], check=True, env=env)

    md = (out / "README.md").read_text()
    body = api("/markdown", tok, json.dumps({"text": md, "mode": "gfm", "context": f"{login}/{login}"}).encode(), "text/html").decode()
    body = re.sub(r'(src|srcset)="[^"]*?/((?:assets|profile)/[^"]+)"', r'\1="../\2"', body)
    body = re.sub(r'(src|srcset)="((?:assets|profile)/[^"]+)"', r'\1="../\2"', body)
    u = json.loads(api(f"/users/{login}", tok))
    bio = os.environ.get("PREVIEW_BIO", u.get("bio") or "")
    loc = os.environ.get("PREVIEW_LOCATION", u.get("location") or "")
    page = f"""<!doctype html><html><head><meta charset="utf-8"><title>{login} · preview</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.8.1/github-markdown.min.css">
<style>
:root{{--bg:#fff;--fg:#1f2328;--mu:#59636e;--bd:#d1d9e0}}
@media (prefers-color-scheme:dark){{:root{{--bg:#0d1117;--fg:#f0f6fc;--mu:#9198a1;--bd:#3d444d}}}}
body{{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif}}
.wrap{{max-width:1280px;margin:0 auto;padding:32px 24px;display:flex;gap:24px}}
.side{{width:296px;flex:none}} .side img{{width:296px;height:296px;border-radius:50%;border:1px solid var(--bd)}}
.side h1{{margin:16px 0 0;font-size:24px;line-height:1.25}} .login{{font-size:20px;font-weight:300;color:var(--mu)}}
.bio{{margin:16px 0;font-size:16px}} .meta{{color:var(--mu)}} .main{{flex:1;min-width:0}}
.box{{border:1px solid var(--bd);border-radius:6px;padding:24px}} .hd{{font-size:12px;color:var(--mu);margin-bottom:16px;font-family:ui-monospace,Menlo,monospace}}
.markdown-body{{background:transparent}} .note{{margin-top:12px;color:var(--mu);font-size:12px}}
@media (max-width:760px){{.wrap{{flex-direction:column}} .side{{width:auto}} .side img{{width:90px;height:90px}}}}
</style></head><body><div class="wrap">
<div class="side"><img src="{u['avatar_url']}" alt=""><h1>{html.escape(u.get('name') or login)}<div class="login">{login}</div></h1>
<div class="bio">{html.escape(bio)}</div><div class="meta">{u['followers']} followers · {u['following']} following<br>{html.escape(loc)}</div></div>
<div class="main"><div class="box"><div class="hd">{login} / README.md</div><article class="markdown-body">{body}</article></div>
<div class="note">LOCAL PREVIEW. Nothing is pushed. Rendered by GitHub's Markdown API; the city and the fish use your real data.</div></div>
</div></body></html>"""
    (out / "preview").mkdir(exist_ok=True)
    (out / "preview/index.html").write_text(page)
    print(f"preview: {out / 'preview/index.html'}")


if __name__ == "__main__":
    main()
