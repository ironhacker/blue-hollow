# Hidden caves: handoff

Written Dec 27, 2026. Read [GAME.md](../GAME.md) first, then this. **The caves are dug, but still bare, and only appear with `?caves`.** The creature book and treasures are finished and live.

## Where it stands

- **Asked for:** in the Tide Garden, a diver who searches hard enough finds a small tunnel of water in the ground, leading to a second underwater cave system.
- **Chosen (Dec 27, 2026):** several clues for the pool; the ship, if the bow test looks good (the stone dragon is the fallback); golden pearls and the captain's lantern as the prize.
- **Dug:** all five parts exist behind `?caves` and can be swum from end to end: pool, squeeze, grotto with air, drop, empty cavern, slide. The normal game's cave file is unchanged, byte for byte.
- **Bow made and standing in the cavern** (`src/caves.js`), from [ship-bow.jpg](ship-bow.jpg). Seen in a headset and loved: **the ship is chosen**. The balance is now 280 credits.
- **Live since Dec 27, 2026**, behind `?caves`: https://ironhacker.github.io/blue-hollow/?caves
- **Tried in a headset:** the way in, as far as the ship. No word yet on the comfort of the squeeze or the slide. The manta ride has not been tried.

## The plan

1. **The secret pool.** One tide pool has no bottom. Small clues point to it, and it opens only once touched. The game never mentions it.
2. **The squeeze.** A tunnel about 25 m long: the tightest in the game, still comfortable, with light ahead all the way. You can always turn back.
3. **The Starry Grotto.** Surface into a pocket of air inside the rock, under a ceiling of glow-worms.
4. **The drop and the Lost Ship.** A shaft down to a large cavern with an old wooden ship on the sand, lamps still lit, home to fish and an octopus.
5. **The water slide.** A fast current out to Ocean's Edge. The way in then stays open.

Calm, not scary: no skeletons, no sudden surprises. The drift tour, manta ride and start screen must not give the caves away.

## Making the ship

The Tripo balance was 320 credits on Dec 27, 2026, at 40 a model. Tripo models are usually solid, so one whole ship could not be swum through. Suggested split:

| Part | Made with | Credits |
|---|---|---|
| Bow with a carved figurehead | Tripo | 40 |
| Stern with the captain's windows | Tripo | 40 |
| Broken mast with torn sail | Tripo | 40 |
| Ship's wheel | Tripo | 40 |
| Captain's lantern (the prize) | Tripo | 40 |
| Octopus | Tripo; we animate the arms, the hardest piece | 40 |
| Middle of the hull: ribs and planks with gaps | Code, painted wood texture | 0 |
| Caves, glow-worms, light, bubbles, slide | Code | 0 |

That is 240, leaving 80 for two do-overs. Broken planks, sand and coral can hide the joins.

**The bow** is 8.5 m long, 4.6 m wide and open at the back, so the coded middle of the hull can join on there. Its steps: `submit.sh bow`, `fetch.py bow` (Tripo's site refuses plain `curl` downloads; this uses their own SDK), `prep-ship.mjs`, `pack-ship.py`. **Ask before spending more Tripo credits.**

## Building it

1. **Dig.** Done, and checked that nobody can get stuck. The squeeze and slide still need trying in a headset before going on.
2. **Hide.** The pool and its clues; test how long it takes to find.
3. **Fill.** Glow-worms, ship, octopus, things to touch in each cave.
4. **Reward.** The prize, the book entry, the sounds.

**Keep it out of the live game until finished.** The caves only appear with `?caves` (and `?caves&lite` for the Quest 2 version). They load their own files, `caves.dat` and `caves-lite.dat`; when finished, these replace the normal ones and the switch goes.

## How the dig works

- The layout is `SECRET` in `src/world.js`: points and widths for the passages, centre and size for the rooms.
- Bake with `CAVES=1 node tools/bake.mjs 0.45 64 caves.dat` and `CAVES=1 node tools/bake.mjs 0.68 48 caves-lite.dat` (side by side, about 1½ minutes). The baker plants the whole normal game first, then digs, so nothing else moves. It clears whatever stood on the dug-out rock (3 crabs and a few small things at the pool).
- `secretness()` says how far inside the caves a point is. It drives their light, fog, names and sound, and is 0 along the whole main route.
- Inside, the drift and the manta refuse to start, new mermaids do not come, and the dolphin friend waits outside.
- The slide's current is `SLIDE` in `src/player.js`: speed 3.6 m/s, easing in and out over 5 m. The ride takes about 25 seconds.
- The grotto has its own water surface, in `src/cave.js`, which reflects the glow-worms.
- Checks: `tools/dev/caves.cjs` (add `lite`) swims through, back, and down the slide, and looks for leaks; `tools/dev/caves-view.cjs` checks nothing in view is skipped.

Measured: 1 MB more to download (15.4 MB instead of 14.4). The caves draw less than the Tide Garden does. The squeeze is about 28 m long and takes 11 to 13 seconds.

## Technical notes

- Room left for later: solid rock from x -24 to 8, z 48 to 90. `node tools/dev/find-rock.mjs` prints maps of it. The bake grid (`GRID`) stops at x -24, y -68 and y 10.
- The passage from Ocean's Edge to the Sunwell passes close by, near (14, -24, 40). Don't break into it.
- Places: pool (14.5, 89.5); grotto (-9, 0, 70), air up to about 6 m; cavern (-8, -33, 68), about 26 m wide, 36 m long, floor at -44.5; slide out at (16, -38, 65).
- The diver needs 0.75 m on every side. The rock lookup is on a 1 m grid and rounds passages off, so a passage under about 1.7 m in radius is too tight.

Still to do that is easy to forget:

- You can swim through the bow's planks: it has no solid shape yet.
- The ship is dark without the torch. Its own lamps should light it.
- The pool is simply open. It should look like any other pool until touched, and stay open once found.
- The slide's exit is a visible hole at Ocean's Edge; decide whether to disguise it, and what happens to someone who swims up it.
- The names The Starry Grotto and The Lost Ship show on entering; the start screen and the tour do not mention them.

## Start here

1. Get the pictures approved, then make their models (40 credits each): [stern](ship-stern.jpg), [mast](ship-mast.jpg), [wheel](ship-wheel.jpg), [lantern](ship-lantern.jpg), [octopus](ship-octopus.jpg). Only seven of the octopus's arms show; count them on the model.
2. Ask how the squeeze and the slide felt in a headset, at `?caves`.
3. Hide the pool: the plug that opens on touch, then the clues (glow, bubbles, crabs).
