---
name: github-profile-alive
description: Turn a plain GitHub profile README into a living, dark-themed page - animated panels, a 3D city of the last 12 months of contributions with real stats, and a fish tank where a fish eats only the empty days - redrawn every day by a GitHub Action. Use when someone asks to make, redesign, glow up or animate their GitHub profile or profile README. Always shows a local preview and gets a yes before pushing.
---

# GitHub profile, alive

You build a profile README for one GitHub user from their real data, preview it locally, change it
until they like it, and push only when they say yes.

What they get:
- Dark gradient panels: hero (name, roles, chips), about (rotating headline), link buttons,
  featured project cards, tools.
- `profile/city-3d.svg`: the last 12 months as an animated 3D city, one building per day, with
  commits, PRs, stars, forks, repos, best streak and top languages.
- `profile/fish.svg`: a fish tank on the contribution graph. The fish eats food dots in the empty
  days only; days with contributions stay.
- `.github/workflows/profile.yml`: redraws the city and the fish every day from fresh data.

Everything is SVG with SMIL animation, so it plays inside GitHub's `<img>` tags. No external
services at view time; the scripts use only the Python standard library.

## Files in this skill

Paths below are relative to this skill's own folder (the folder that holds this SKILL.md). Run
the scripts from there with absolute paths, e.g. `python3 <skill-dir>/build.py ...`. They need
Python 3.9+ and nothing else.

| File | Use |
|---|---|
| `build.py` | `python3 build.py profile.json <folder>`: writes README.md, assets/, scripts/, the workflow |
| `preview.py` | `python3 preview.py <folder>`: draws city + fish with real data, writes `<folder>/preview/index.html` |
| `profile.example.json` | the config shape |
| `files/scripts/city.py`, `files/scripts/fish.py` | copied into the profile repo; the workflow runs them |
| `fonts/` | Space Grotesk + Inter (SIL OFL), embedded into the panels |

## Steps

1. **Check access.** `gh auth status` (or a `GITHUB_TOKEN`). The city and fish need a token to read
   the contribution calendar. Never print a token.

2. **Read the real profile.** With `gh api users/<user>` and
   `gh api "users/<user>/repos?per_page=100&sort=pushed"` get the name, bio, top non-fork repos
   (stars, recent pushes), their descriptions and languages. Look at the current README of
   `<user>/<user>` if it exists.

3. **Draft `profile.json`** in a new folder named after the user (copy `profile.example.json`).
   - Use only true facts from the API or from the user. Never invent numbers, jobs or projects.
   - Pick 2 to 4 featured repos that have descriptions; rewrite each description as one clear
     sentence (max ~90 characters). Language colours: GitHub's linguist colours.
   - Ask the user for anything you can't know: roles, links (kind: instagram, youtube, linkedin,
     x, website, github, guides), the accent colour (default lime `#d7ff3c`). Keep questions short
     and offer a sensible default for each.
   - `tools` are skillicons.dev ids (`ts, py, react, nextjs, nodejs, go, rust, java, docker,
     kubernetes, aws, gcp, azure, postgres, mongodb, redis, ...`), up to 12 reads best.

4. **Build.** If `<user>/<user>` exists, clone it into the folder first so the build adds to it;
   otherwise `git init` the folder. Then `python3 build.py <folder>/profile.json <folder>`.
   Keep `profile.json` in the repo so later edits are easy.

5. **Preview.** `python3 preview.py <folder>`, then open `<folder>/preview/index.html` (a browser
   tool if you have one, or `open` / `xdg-open`). Check: every panel loads, text fits, light and
   dark mode, phone width. Show it to the user (screenshot if you can) and ask what to change.

6. **Change until they like it.** Edit `profile.json` (or the accent) and run build + preview
   again. Common asks: different accent, shorter about, other projects, slower fish
   (`SPEED` in scripts/fish.py), more/less city height (`HMAX` in scripts/city.py).

7. **Push only after an explicit yes.** Tell them exactly what will change first: the README of
   `<user>/<user>` is replaced (the old one stays in git history), panels + scripts + workflow are
   added. Then:
   - Create the repo if missing: `gh repo create <user>/<user> --public` (it must be public and
     named exactly like the username).
   - Commit `README.md assets scripts profile .github profile.json .gitignore` (not `preview/`)
     and push to the default branch.
   - The push starts the workflow. Check it with `gh run list -R <user>/<user> -L 1` and
     `gh run watch <id> -R <user>/<user>`. If it fails, read `gh run view <id> --log-failed`.
   - Open `https://github.com/<user>` and confirm every image loads.

8. **Optional bio.** Changing the profile bio needs the `user` scope:
   `gh auth refresh -h github.com -s user` (the user runs it and approves in the browser), then
   `gh api -X PATCH user -f bio="..."`. Only with their yes.

## Rules

- Never push, create repos or change the bio without the user's yes in this conversation.
- Never invent facts. Stats are drawn from the API by the scripts; text comes from the user or
  their repos.
- Don't print tokens or put them in files.
- Keep every panel readable: if a name or line is long, the builder shrinks the font; if it still
  looks cramped in the preview, shorten the text.
- Undo is easy: revert the commit, or restore the old README from git history.
