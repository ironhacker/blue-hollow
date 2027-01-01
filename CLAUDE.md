# Working on Blue Hollow

Read [GAME.md](GAME.md) first: it holds the design, the places and characters, how things are made, the publishing checklist and what is next.

- After any change, update the parts of GAME.md it touched and add a line to its change log.
- Work goes straight to `main`, which publishes the test site (GitHub Pages). Run the checks in the publishing checklist first.
- The same test versions are also on the game's own site: https://foxhollow.games/blue-hollow/test lists them, and https://foxhollow.games/blue-hollow/test/main/ is the newest `main`. Give the owner these addresses. To show something before it is on `main`, push a branch `test/NAME` (small letters, digits and dashes, stamped with `npm run stamp`): it gets its own address there within about five minutes, and deleting the branch removes it. Each version keeps its own saves. The GitHub test site stays, because test payments finish there.
- In the game's code, read the site's name only as `location.hostname`.
- Always run `npm run stamp -- "what changed"` before a push, or headsets keep the old version.
- This repository is public: no keys, names, server details or private details.

## Releasing to foxhollow.games

The public site, https://foxhollow.games/blue-hollow/, follows the `release` branch, not `main`. It picks up a new release by itself within a few minutes. Do not build another way to publish there.

- **Never push to `release` unless the owner says "release".** Each release needs its own go-ahead.
- To release:
  1. Check that `main` is ready: the publishing checklist is done, and `version.json` is current. Running `npm run stamp` again with the same note must change nothing. If it doesn't match `src/` and `assets/`, the site refuses the release.
  2. Move `release` forward to `main`, never by force: `git fetch origin main release`, then `git push origin origin/main:release`.
  3. After about five minutes, check that https://foxhollow.games/blue-hollow/version.json matches the one on `release`, and that the game opens.
- Only `index.html`, `version.json`, `src/`, `assets/` and `vendor/` are published. If the game needs any other top-level file or folder, tell the owner before releasing: the site has to be changed first.
- Keep every address in the game relative, because it runs from `/blue-hollow/`.
