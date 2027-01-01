# Blue Hollow

An underwater cave dive for Meta Quest 3. It runs in the headset's browser, with nothing to install, and also on a desktop.

Seven places form one swimmable loop:

1. **The Sunwell**: a jungle sinkhole with shafts of sun and the sky above. You can surface here
2. **Cathedral of Stone**: columns and stalactites lit by two holes in the roof
3. **The Crystal Vault**: milky selenite beams, modelled on the real Cave of the Crystals at Naica, Mexico
4. **The Living Dark**: bioluminescence that brightens when you reach for it. Turn your torch off
5. **The Drowned Temple**: a ruined colonnade around a ring gate
6. **Ocean's Edge**: a coral reef at the mouth of the cave, with mantas, a whale shark and a whale beyond
7. **The Tide Garden**: a sunlit cove above the reef. Lift your head out of the water to look over the tide pools and their crabs, with dolphins and a rainbow out to sea

Now and then a mermaid swims by near you, anywhere in the loop: the first after a few minutes, then every ten to fifteen. There are four of them, taking turns, and one is in memory at a time. You hear a quiet siren song as she nears. She looks around as she swims, blinks, and smiles when she glances at you, now and then with a wink. How she is made: `tools/dev/mermaid/README.md`. The humpback whale, sea turtles, dolphins, manta rays, seagulls and tide pool crabs began as paintings, were sculpted by an image-to-3D service, then simplified and repainted from the original artwork (`src/models.js`); older headsets get the `-lite` versions. The larger reef fish wear generated pictures wrapped round shaped bodies. The whale shark and the reef corals (staghorn, table, brain, tube sponge and anemone) came the same way too. The corals are painted one colour and tinted by the game, planted in crowded gardens by `tools/bake.mjs`, and swapped for simpler shapes at a distance (`assets/reef-*`, `sculptReef` in `src/scenery.js`). Sea fans are a cut-out picture on a curved sheet. `?coral=classic` shows the earlier, simpler coral shapes. The tide pools hold both the original crabs and the sculpted ones, side by side: `?crabs=classic` or `?crabs=sculpted` shows only one kind.

Fourteen pearls are hidden along the way, and the ones you find stay found between visits. Reach out to the anemones: they close when touched, then slowly open. They unlock treasures at 3, 7, 10 and 14: torch colours, a glowing trail, a dolphin friend and a manta ride. A creature book fills in as you meet the 18 animals. There is no timer, no air gauge and nothing hostile.

## Play

Open **https://foxhollow.games/blue-hollow/** in the Quest browser and choose **Enter VR**. The Sunwell is a free preview, and the full game is $2.99, paid once.

Every push to `main` publishes the test site, https://ironhacker.github.io/blue-hollow/, where the whole game and what is new are open to try (**Settings → Pages → Deploy from a branch → main, / (root)**).

| | Quest 3 | Desktop |
|---|---|---|
| Swim | Left stick, or grip and pull with your arms | WASD, Space / C |
| Glide where you point | Trigger (or pinch with bare hands) | |
| Turn | Right stick (click it to switch between smooth and 30° snap). Bare hands: swipe a thumb along the index finger | Drag |
| Drift tour | A (bare hands: tap a thumb on the index finger) | T |
| Torch | B | F |
| Menu | Left menu button, tap the wrist display, or pinch with your left palm facing you | |
| Creature book | Left stick click, or from the menu | B |
| Mute | X | M |
| Return to start | Y | |

## Run it locally

```bash
python3 -m http.server 8080
```

WebXR needs HTTPS or `localhost`. To test on a headset over USB, run `adb reverse tcp:8080 tcp:8080` and open `http://localhost:8080`.

## Publish

Run `npm run stamp -- "what changed"` before each push. It writes `version.json`, which lets headsets pick up the update at once and shows the note on the start screen.

foxhollow.games shows the `release` branch, which moves only when a version is released. The steps are in [CLAUDE.md](CLAUDE.md).

## How it works

- `tools/bake.mjs` carves the caves from a density field, meshes them, path-traces sunlight and bounce light, scatters the scenery, and writes `assets/cave.dat`. The headset only has to display the result.
- `src/world.js` holds the layout: chambers, route, roof openings, colours and exposure. **After changing it, run `npm run bake`** (about a minute, for both cave files; `node tools/bake.mjs 0.8 24` gives a 15-second preview).
- `src/shaders.js` is the shared water model: colour absorption, light scattered in the water, caustics and the torch.
- Plants, ruins, small creatures, rock textures and sound are generated in code at start-up. The sculpted animals and corals are in `assets/`.
- [GAME.md](GAME.md) is the design document: places, characters, how things are made, and what is next. `tools/dev/` holds the checks and the model-making scripts.
- Quest 2 and Quest Pro load a lighter cave (`assets/cave-lite.dat`), draw at a slightly lower resolution and see a little less far. Any headset that misses frames steps down through five detail levels. The wrist display shows the current frame rate and level. Add `?lite` to the address to try the lighter version on a desktop.

[three.js](https://threejs.org) r188 is included in `vendor/` (MIT licence, see `vendor/LICENSE`).

The mermaids are based on Rain Rig © Blender Foundation | [studio.blender.org](https://studio.blender.org/characters/rain/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), changed.
