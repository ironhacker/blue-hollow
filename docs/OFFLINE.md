# Playing when the site is down (Dec 30, 2026)

**Paused by the owner on Dec 30, 2026, to be looked at again later.** It is only on the branch `claude/project-thread-f059q4`: never published, neither on `main` nor on the test site. If it is picked up again, `index.html` keeps it off on foxhollow.games (`!LIVE`) until it has been tried in a headset.

In the start page's note, don't use the word "test": `live-site.cjs 1` rightly fails on it, as it did here. `sw.js` keeps a copy of the game on the player's device. `tools/dev/offline.cjs` tests it in a desktop Chromium with a small server that goes down, crawls, updates and breaks off (about two minutes; `offline.cjs full` for the Quest 3 version).

## How it works

- The site comes first. If it answers within three seconds, the player gets the newest version, as today. If not, or with an error, the saved copy starts.
- The copy is saved after the game has loaded. It counts only when every file is in and matches its hash in `version.json`, so old and new files never mix. An update fetches only the files that changed.
- About 19 MB for Quest 2 and phones, 29 MB for Quest 3 and computers (the hidden caves are left out).
- Payments and codes are never touched. A saved unlock opens the caves without a connection; buying and entering a new code need one.
- The way back: publish `tools/dev/sw-off.js` as `sw.js`.

## Before it can go live

1. `sw.js` is a new top-level file: the server's publish script must allow it (from the laptop), and so must the list in `tools/dev/live-site.cjs` for the real site. Then take `!LIVE` out of `index.html`.
2. `sw.js` must be sent with `cache-control: no-cache`, like the other files.
3. A headset test: saving must not disturb the frame rate, and the packaged app must start with Wi-Fi off, and with the site down.

## Not solved by this

- The very first start needs the site.
- **The packaged app may refuse to start when the site is down but the internet works.** The browser checks `/.well-known/assetlinks.json` at each cold start. In Chromium's source, only "no internet" and "name not found" fall back to the remembered answer; a refused connection, a timeout or an error page counts as failed, and Meta says an immersive app does not launch then. Meta's own browser may differ: to be tested. That file therefore needs to be on something that stays up.
- Clearing the browser's data removes the copy together with pearls and unlocks.

## If the server moves

Keep the same address. Saved copies, pearls, unlocks and the packaged app all belong to `https://foxhollow.games`. The new server needs a valid certificate, `/.well-known/assetlinks.json`, `/unlock` and `sw.js` before the address is pointed at it.
