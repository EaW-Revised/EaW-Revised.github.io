# eaw-revised.github.io

Landing page for [Empire at War Revised](https://github.com/EaW-Revised/EaW-Revised).
Plain static HTML/CSS/JS, no build step, deployed to GitHub Pages by
`.github/workflows/deploy.yml`.

## Download links

Release asset names carry the version (`eaw-revised-v0.3.15.1-windows-x64-setup.exe`)
and a new release can appear before its Linux build, so links are never hardcoded:

1. The deploy workflow writes `releases.json`, a trimmed snapshot of the release list.
   It runs on push, on a `repository_dispatch` (`release-published`) from the main
   repo, and twice an hour as a safety net (skipped when nothing changed).
2. `site.js` reads the snapshot, and also asks the GitHub API directly; the live
   answer wins when it arrives (unauthenticated limit: 60 requests/hour per IP).
3. Per channel and platform it links the newest release that actually has the file:
   Windows `*-windows-x64-setup.exe` (installer), else `*-windows-x64-player.zip`
   (previews ship only the zip); Linux `*-linux-x64-player.AppImage`,
   `*-x86_64.AppImage` or `*-linux-x64-player.zip`; Mac `*-macos-arm64.zip`. Stable skips prereleases;
   Preview includes everything.
4. Without JS, or if both sources fail, every button goes to `releases/latest`.

## Local preview

    python -m http.server 8765

## Notes

- The YouTube video is click-to-load (youtube-nocookie); nothing loads from Google
  until a visitor presses play. Fonts are self-hosted (OFL, see `assets/fonts`).
- `assets/hero.jpg` and `assets/poster.jpg` are stills from the showcase video.
- GitHub disables scheduled workflows after 60 days without repository activity;
  the live API fallback keeps the links current regardless.
