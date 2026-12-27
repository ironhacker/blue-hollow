# Hidden caves: handoff

Written Dec 27, 2026. Read [GAME.md](../GAME.md) first, then this. **Nothing has been built yet.** The creature book and treasures are finished and live.

## Where it stands

- **Asked for:** in the Tide Garden, a diver who searches hard enough finds a small tunnel of water in the ground, leading to a second underwater cave system.
- **Done:** an illustrated plan was shared, and the rock beside the cove was checked for room.
- **Reaction so far:** the recommendations are generally liked. The open worry is whether the ship can look good enough without a model-making service.
- **Not yet received:** a pick for each choice below. No pictures or models have been approved or paid for.

## The plan

1. **The secret pool.** One tide pool has no bottom. Small clues point to it, and it opens only once touched. The game never mentions it.
2. **The squeeze.** A tunnel about 25 m long: the tightest in the game, still comfortable, with light ahead all the way. You can always turn back.
3. **The Starry Grotto.** Surface into a pocket of air inside the rock, under a ceiling of glow-worms.
4. **The drop and the Lost Ship.** A shaft down to a large cavern with an old wooden ship on the sand, lamps still lit, home to fish and an octopus.
5. **The water slide.** A fast current out to Ocean's Edge. The way in then stays open.

Calm, not scary: no skeletons, no sudden surprises. The drift tour, manta ride and start screen must not give the caves away.

## Choices to confirm

| Choice | Options | Suggested |
|---|---|---|
| What gives the pool away | Bubbles now and then; crabs wander towards it; a faint glow up close; several clues, hard to easy | Several clues |
| The big find | Ship to swim through; friendly stone dragon; mermaid village; giant fossils | Ship, if the test below looks good. The dragon is the fallback: solid rock is easier |
| The prize | Three golden pearls that unlock a captain's lantern; octopus friend on the shoulder; secret page in the creature book | Golden pearls and lantern |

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

**Test the bow first:** make a reference picture (ElevenLabs), get it approved, then make that one model and judge it close up in the game. The steps are in GAME.md, "Making a sculpted model". **Ask before spending Tripo credits.** The picture was offered but not yet agreed to.

## Building it

1. **Dig.** Carve everything, check nobody can get stuck, then have the squeeze tried in a headset before going on.
2. **Hide.** The pool and its clues; test how long it takes to find.
3. **Fill.** Glow-worms, ship, octopus, things to touch in each cave.
4. **Reward.** The prize, the book entry, the sounds.

**Keep it out of the live game until finished.** Every push to `main` publishes, but trying it in a headset needs a web address. Suggested: build it behind a switch such as `?caves`, with its own baked cave file so the normal game stays exactly as it is. Not built or agreed yet.

## Technical notes

Found in the code or the baked cave:

- Solid rock lies west of the cove, about x -24 to 8, z 48 to 90, from y -6 down to the grid floor. Keep a few metres of wall. `node tools/dev/find-rock.mjs` prints maps of it. The edge varies with depth.
- The bake grid (`GRID` in `src/world.js`) stops at x -24, y -68 and y 10. Moving it changes the size of every baked file.
- The passage from Ocean's Edge to the Sunwell passes close by, near (14, -24, 40). Don't break into it.
- The westernmost pools, and so the likeliest secret ones, are at (17, 84) and (14.5, 89.5): `COVE.pools`.
- Ocean's Edge is centred on (34, -32, 64). Its west wall is roughly x 10 to 14 at y -30: the slide's exit.
- Divers may surface only where `openAir()` says so; elsewhere they are held at y -0.45. The grotto needs adding there.
- `ROUTE` is the closed loop for the drift tour and manta ride. The caves need their own path, not extra points on it.
- `ZONES` holds each place's name, light, fog and music chord. A new cave needs an entry, and its name must not show before it is found.

Still to find out:

- Whether the rock above y 0 leaves room for the grotto's air pocket; only y -6 and below was mapped.
- How the baked visibility handles caves away from the main route.
- Download size: a rough guess is 2 to 3 MB on top of the 14 MB cave file.
- Whether the squeeze and slide are comfortable in a headset. The manta ride moves you in a similar way, so ask how that felt first.

## Start here

1. Ask for the three choices, and for headset impressions of the book and the manta ride.
2. Offer the bow test. It decides ship or dragon.
3. Start the dig; it doesn't depend on that answer.
