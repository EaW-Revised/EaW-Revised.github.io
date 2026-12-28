// Release links: prefer the same-origin releases.json written at build time,
// fall back to the public GitHub API. The static hrefs in index.html
// (releases/latest) stay in place if both fail.
(() => {
  const REPO = "EaW-Revised/EaW-Revised";
  const ASSETS = {
    windows: [/windows-x64-setup\.exe$/i, /windows-x64-player\.zip$/i],
    linux: [/linux-x64-player\.AppImage$/i, /x86_64\.AppImage$/i, /linux-x64-player\.zip$/i],
    macos: [/macos-arm64\.zip$/i],
  };

  // "v0.3.14-preview.1" -> [0,3,14,1]; a stable release sorts after its previews.
  const ver = (tag) => {
    const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-preview\.(\d+))?/i.exec(tag) || [];
    return [+m[1] || 0, +m[2] || 0, +m[3] || 0, m[4] === undefined ? Infinity : +m[4]];
  };
  const cmp = (a, b) => { const x = ver(a.tag_name), y = ver(b.tag_name);
    for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };

  const fmtSize = (b) => b > 1e9 ? (b / 1e9).toFixed(1) + " GB" : Math.round(b / 1e6) + " MB";
  const fmtDate = (s) => new Date(s).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

  function findAsset(release, os) {
    for (const re of ASSETS[os]) {
      const a = (release.assets || []).find((x) => re.test(x.name));
      if (a) return a;
    }
    return null;
  }

  // For each channel and platform: the newest release in that channel that
  // actually carries the asset (a fresh release may not have its Linux build yet).
  function resolve(releases) {
    const all = releases.filter((r) => !r.draft).sort(cmp);
    const pick = (list) => {
      const head = list[0];
      if (!head) return null;
      const out = { head, files: {} };
      for (const os of Object.keys(ASSETS)) {
        for (const r of list) {
          const a = findAsset(r, os);
          if (a) { out.files[os] = { asset: a, release: r }; break; }
        }
      }
      return out;
    };
    return {
      stable: pick(all.filter((r) => !r.prerelease)),
      preview: pick(all), // preview players also take newer stables
    };
  }

  const getJson = async (url, opts) => {
    const r = await fetch(url, opts);
    if (!r.ok) throw new Error(url + " " + r.status);
    return r.json();
  };
  // Snapshot written by the deploy workflow (same origin, no rate limit).
  const loadSnapshot = () => getJson("releases.json", { cache: "no-cache" });
  // Live list, fresher than the snapshot; limited to 60 requests/hour per IP.
  const loadLive = () => getJson(`https://api.github.com/repos/${REPO}/releases?per_page=30`, {
    headers: { Accept: "application/vnd.github+json" },
  });

  let channels = null;
  let current = "stable";

  function render() {
    const line = document.getElementById("release-line");
    let ch = channels && channels[current];
    if (!ch && current === "stable" && channels && channels.preview) ch = channels.preview;
    if (!ch) return;

    const h = ch.head;
    line.innerHTML = "";
    const a = document.createElement("a");
    a.href = h.html_url; a.textContent = h.tag_name;
    line.append(current === "stable" ? "Stable " : "Preview ", a, ` · ${fmtDate(h.published_at)}`);

    for (const os of Object.keys(ASSETS)) {
      const el = document.getElementById("dl-" + os);
      const meta = el.querySelector("[data-field=meta]");
      const f = ch.files[os];
      if (f) {
        el.href = f.asset.browser_download_url;
        el.classList.remove("is-disabled");
        const mac = os === "macos";
        const kind = mac ? "untested" : /\.AppImage$/i.test(f.asset.name) ? "AppImage" : /\.exe$/i.test(f.asset.name) ? "installer" : "portable zip";
        const lag = f.release.tag_name !== h.tag_name ? ` · ${f.release.tag_name}` : "";
        meta.textContent = `${mac ? "Apple Silicon" : "x64"} · ${kind} · ${fmtSize(f.asset.size)}${lag}`;
      } else {
        el.href = h.html_url;
        el.classList.add("is-disabled");
        meta.textContent = "Not available yet";
      }
    }
  }

  // Highlight the visitor's own platform.
  const ua = navigator.userAgent;
  const mine = /Windows/i.test(ua) ? "windows" : /Linux|X11/i.test(ua) && !/Android/i.test(ua) ? "linux"
    : /Macintosh/i.test(ua) && !navigator.maxTouchPoints ? "macos" : null; // an iPad also says Macintosh
  if (mine) document.getElementById("dl-" + mine).classList.add("is-primary");

  document.querySelectorAll(".ch").forEach((b) => b.addEventListener("click", () => {
    current = b.dataset.channel;
    document.querySelectorAll(".ch").forEach((x) => x.classList.toggle("is-active", x === b));
    render();
  }));

  const apply = (rel) => { if (Array.isArray(rel) && rel.length) { channels = resolve(rel); render(); return true; } return false; };
  let gotLive = false;
  const live = loadLive().then((r) => (gotLive = apply(r))).catch(() => false);
  const snapshot = loadSnapshot().then((r) => !gotLive && apply(r)).catch(() => false);
  Promise.all([snapshot, live]).then(([a, b]) => {
    if (!a && !b) document.getElementById("release-line").textContent = "See all releases on GitHub";
  });
})();

// Click-to-load YouTube: nothing is requested from Google until the visitor presses play.
(() => {
  const v = document.getElementById("video");
  v.querySelector(".play").addEventListener("click", () => {
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${v.dataset.yt}?autoplay=1&rel=0`;
    f.title = "Empire at War Revised showcase";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    v.append(f);
    v.classList.add("is-playing");
  });
})();

// Section kicker bars animate in when scrolled into view.
(() => {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in-view"); io.unobserve(e.target); }
  }), { threshold: 0.3 });
  document.querySelectorAll(".section").forEach((s) => io.observe(s));
})();
