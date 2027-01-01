# Hidden caves: handoff

Written Dec 27, 2026. Read [GAME.md](../GAME.md) first, then this. **Everything is built (Dec 31, 2026). The test site always has the caves; the released game does not, and a local copy needs `?caves`.** Below, "only with `?caves`" means the same thing. Read "What is in them" and "Start here" first; the rest is how it was made.

## What is in them

- **Golden pearls**: five, listed in `GOLD` in `src/caves.js`: in the squeeze, across the grotto's water, half way down the drop, at the crow's nest, and behind the ship's stern. They do not count towards the 14 pearls of the game.
- **The captain's lantern** grows brighter with each of them. With all five it can be picked up: it hangs from the right hand in place of the torch, swings, and lights all round (`uTorchWide` in `src/shaders.js`). It works everywhere in the game. The torch button puts it out; a switch at the top of the creature book puts it away.
- **The ship's three lamps** (two on posts by the wheel, one before the mast) are out. People took one for a second lantern, so now they belong to the first: held to a lamp, the lantern lights it. With all three the ship wakes: a warm glow runs along her to the bow, and comes again now and then (`LAMPS` and `wakeUp` in `src/caves.js`, `SHIP` in `src/models.js`).
- **The key** then shows itself before the figurehead, and hangs beside the lantern once taken. **The treasure chest** (`src/chest.js`) stands on the sand beside the ship, locked until the key is brought. Inside: coins, jewels, pearls and a crown, which ring when touched. It is all code, no Tripo credits. The crown makes you a mermaid (`src/crown.js`, see GAME.md).
- **The octopus** changes colour from the head down when touched, five colours in turn. Its place in the book is on the lost ship's own page (`PAGES` in `src/book.js`, with the golden pearls, lantern, lamps, key and treasure), not among the 18, and that page is not named before something was found or the caves were visited: so nothing gives the caves away, and nobody loses the rainbow torch.
- **Around the ship**: silver fish, two small families of reef fish, and seven jellyfish. The grotto's water lights up where a hand stirs it.
- **The slide's way out** at Ocean's Edge stays visible, with a stream of bubbles. Its current is stronger than a diver, so it is no way in.
- Saved in `life` (`src/main.js`): `pool`, `gold`, `lantern`, `carry`, `lamps`, `key`, `chest`, `octopus`. The released game keeps them if it finds them. *Start completely over* clears them.
- Checks: `pool`, `treasure`, `caves`, `caves-view`, `ship`, each also with `lite`, and `animals caves`.
- Quest 2 has a finer table of what can be seen from where, `caves-lite-see.dat`. **After any change to the planting run `see-lite.cjs caves`** (about 15 minutes), or the game falls back to the coarse one.

## Where it stands

- **Asked for:** in the Tide Garden, a diver who searches hard enough finds a small tunnel of water in the ground, leading to a second underwater cave system.
- **Chosen (Dec 27, 2026):** several clues for the pool; the ship, if the bow test looks good (the stone dragon is the fallback); golden pearls and the captain's lantern as the prize.
- **Dug:** all five parts exist behind `?caves` and can be swum from end to end: pool, squeeze, grotto with air, drop, empty cavern, slide. The normal game's cave file is unchanged, byte for byte.
- **The whole ship is made and in place** (Dec 27, 2026): bow, stern, mast, wheel, lantern and octopus from Tripo, and the broken middle of the hull from code. It is solid, its lamps are lit, and you can swim into the hull from above or through the hole in its right-hand side. The octopus moves its arms, turns to look at you and brightens as you come near. **80 Tripo credits are left**, enough for two do-overs; none was needed so far.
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

**How it was done.** Pictures: [bow](ship-bow.jpg), [stern](ship-stern.jpg), [mast](ship-mast.jpg), [wheel](ship-wheel.jpg), [lantern](ship-lantern.jpg), [octopus](ship-octopus.jpg). For each: `submit.sh <part>`, `fetch.py <part>` (Tripo's site refuses plain `curl` downloads; this uses their own SDK), `prep-ship.mjs <part>`. Then `pack-ship.py <assets folder>` packs them all, builds the middle of the hull from planks painted with the stern's own wood, and writes `ship-solid.dat`, the shape the diver bumps into. **Ask before spending more Tripo credits.**

- The ship is about 20 m long. Where she lies, how she leans and where her lamps are is `SHIP` in `src/world.js`. Her parts are placed in `src/caves.js`; if one moves, move it in `PLACE` in `pack-ship.py` too, and pack again.
- Her lamplight and soft shadow are baked, so **bake the caves again after moving her or her lamps**.
- In her pictures, blue near zero means "this glows". Everything else is kept above that.
- `tools/dev/ship.cjs` (add `lite`) checks that she is solid and that you can get in and out. She adds about 4.3 MB to download, 1.4 MB on Quest 2, only with `?caves`.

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
- Checks: `pool`, `treasure`, `caves`, `caves-view`, `ship`, each also with `lite`, and `animals caves`.

Measured: 1 MB more to download (15.4 MB instead of 14.4). The caves draw less than the Tide Garden does. The squeeze is about 28 m long and takes 11 to 13 seconds.

## Technical notes

- Room left for later: solid rock from x -24 to 8, z 48 to 90. `node tools/dev/find-rock.mjs` prints maps of it. The bake grid (`GRID`) stops at x -24, y -68 and y 10.
- The passage from Ocean's Edge to the Sunwell passes close by, near (14, -24, 40). Don't break into it.
- Places: pool (14.5, 89.5); grotto (-9, 0, 70), air up to about 6 m; cavern (-8, -33, 68), about 26 m wide, 36 m long, floor at -44.5; slide out at (16, -38, 65).
- The diver needs 0.75 m on every side. The rock lookup is on a 1 m grid and rounds passages off, so a passage under about 1.7 m in radius is too tight.

## Start here

*State on Dec 31, 2026: built and on the test site, checked only in simulation. 80 Tripo credits left: ask before spending any.*

1. Ask how it goes in a headset: finding the pool, the squeeze, the slide, the lantern in the hand, the octopus, and the frame rate at the ship on a Quest 2.
2. The pool (`src/pool.js`): its floor is cut from the normal game's cave by `tools/dev/models/pool-lid.mjs` (run it after every bake). A hand laid on it for a third of a second, or a diver settling on it, opens it in five seconds; it stays open. From below it opens by itself. `?caves=pool` hides it at every visit, for trying.
3. To release, on the owner's word: `CAVES` in `src/world.js` becomes true everywhere, the caves files replace the normal ones, their buttons leave `src/try.js`, and `live-site` part 2 changes. Think about the free preview: the caves belong to the paid part.
