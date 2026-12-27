# Blue Hollow: game design document

The living overview of the game: what is in it, how it is made, what is decided and what comes next.
**Starting a new session? Read this first. Finishing a change? Update the parts it touched, and add a line to the change log.**

- Play: https://ironhacker.github.io/blue-hollow/ (every push to `main` publishes it)
- How to play, controls and running it locally: [README.md](README.md)

## 1. What the game is

A calm underwater cave dive in virtual reality, where the scenery is the point. No timer, no air gauge, no danger.

Principles we have settled on:

- **Scenery first.** Every place should make you stop and look.
- **Magical over realistic.** A slightly cartoonish, magical look is preferred to a realistic one. The glowing anemones and cone-shaped plants are the model to follow. Beautifully sculpted animals, like the turtles, are loved too.
- **Less is more.** Special animals, such as mermaids and dolphins, stay special by being met rarely and in the right places.
- **Friendly.** Creatures are playful and beautiful, never frightening. It is a family game.
- **Quest 3 is the target and is not held back.** Quest 2 gets lighter versions of the same things.
- **Comfort.** Smooth, gentle turning, with snap turning as an option.
- **Keep what people love.** When something popular is redrawn, the old one stays available (see section 6).

## 2. The world

Metres; the water surface is height 0. The seven places form one closed swimming loop, about 6½ minutes on the drift tour. The layout lives in `src/world.js`.

| # | Place | Depth of floor | Mood | What to see |
|---|---|---|---|---|
| 1 | The Sunwell | 25 m | Jungle sinkhole, sun shafts | Ferns, vines, palms, turtles, a gull. You can surface |
| 2 | Cathedral of Stone | 38 m | Vast and quiet | Columns, stalactites, two holes of light |
| 3 | The Crystal Vault | 46 m | Pale and glittering | Giant selenite beams |
| 4 | The Living Dark | 57 m | Black, then glowing | Glowing life that answers your hands |
| 5 | The Drowned Temple | 53 m | Ruins | Colonnade, ring gate, a manta, a turtle |
| 6 | Ocean's Edge | 45 m | The cave opens to blue | Coral gardens, reef fish, mantas, whale shark, whale |
| 7 | The Tide Garden | surface | Sunny cove | Tide pools, crabs, starfish, gulls, dolphins, rainbow. You can surface |

Fourteen pearls are hidden, two in each place. Found pearls are remembered on that headset between visits; **Hide the pearls again** on the start screen begins a new hunt.

**Creature book.** 18 animals to meet. One is added when you look at it, close by with nothing in between, for about a second; anemones also count when touched. Unmet animals show as shapes with a hint of where to look. Open it by tapping the wrist display with the right hand, by clicking the left stick, or with B on a desktop. Meeting everyone gives the rainbow torch.

**Treasures** unlock at the most pearls ever held, so hiding the pearls again never takes them away:

| Pearls | Treasure |
|---|---|
| 3 | Torch colours: sunlight, sea green, violet, rose |
| 7 | Glowing trail behind the hands |
| 10 | Dolphin friend: a young dolphin that swims along, and chirps when stroked |
| 14 | Manta ride: a manta carries you round the whole loop in about 3½ minutes |

The trail and dolphin can be switched off in the book. Everything is saved on the headset.

**Touch.** Anemones, sea fans, grass and crabs react to hands. A touched anemone shuts with a small buzz, stays shut while the hand is there, then opens again over about four seconds.

**Current.** One slow swell crosses the whole reef, so neighbours move in turn (`swell` in `src/shaders.js`). Anemone tentacles also ripple one by one. There are about 70 large anemones; 36 of them were planted near the route so they are easy to reach, and clownfish live in some of these. Stony corals stay still, as real ones do.

## 3. Characters

| Who | How many | Where | Made how |
|---|---|---|---|
| Mermaids (koi, red, silver, teal) | 4, one at a time | Pass beneath you anywhere | Sculpted model |
| Humpback whale | 1 | Ocean's Edge, deep | Sculpted model |
| Whale shark | 1 | Ocean's Edge, above the whale | Sculpted model |
| Manta rays | 6 | Ocean's Edge, one in the Temple | Sculpted model |
| Sea turtles | 3 | Sunwell, Temple | Sculpted model |
| Dolphins | 4 | Off the Tide Garden | Sculpted model |
| Seagulls | 4 | Tide Garden, Sunwell | Sculpted model |
| Crabs | 40, many colours | Tide pools | Sculpted model |
| Butterflyfish, tang, parrotfish, Moorish idol, clownfish | Schools | Reef; clownfish live in anemones | Picture on a shaped body |
| Jellyfish and small fish | Many | Throughout | Drawn by code |

Mermaid rules: no scales on the upper body, cloth tops, and a fish-like swim.

## 4. Scenery

| What | Made how | State |
|---|---|---|
| Rock, light, water | Drawn and lit by code (`tools/bake.mjs`, `src/shaders.js`) | Good |
| Reef coral: staghorn, table, brain, tube sponge, anemone | Sculpted model, tinted by the game | New, Dec 2026. Table coral smoothed with `soften.py`; its original sculpt is not kept here |
| Sea fans | Cut-out picture on a curved sheet | New, Dec 2026 |
| Stalactites | Code | Good shapes; the surface looks like wood grain |
| Crystals | Code | Flat and papery; needs depth and glow |
| Plants, ruins, glowing life | Code | Fine |

## 5. How things are made

**Two kinds of art.** *Drawn by code* is like vector art: tiny files, endlessly adjustable, but simple. *Sculpted* is a 3D shape with a painted picture wrapped on it: much richer, but larger, and it needs lighter copies for distance and for Quest 2. We mix them: sculpted for anything you look at closely, code for rock, water and light.

**Making a sculpted model**

1. Generate a reference picture: one subject, three-quarter view, plain grey background, flat even light, nothing cropped (ElevenLabs, a few cents).
2. Turn it into 3D with Tripo (40 credits). Its key is saved in the cloud environment and is never written here. `tools/dev/models/submit.sh`, then `fetch.py`.
3. Simplify and pack it: `prep.mjs`, then `pack-animals.py`, `pack-corals.py` or `pack-crab.py`.
   If simplifying leaves shards or a jagged rim, `soften.py` repairs the packed file.
   For a new animal, add it to `CREATURES` in `src/book.js` and repaint the pictures with `book-pictures.cjs`.
4. Add it to the game: animals in `src/fauna.js` with `animal()`, coral and crabs in `src/scenery.js`.

Tips: paint anything that should come in many colours in one strong orange with cream details, and the game recolours the orange. Animals must face +z. Sharks and fish use `fishlike` (side-to-side tail); whales and dolphins do not. These scripts are working tools, run from a folder holding the pictures and models; expect to adjust names inside them.

**Main files**

| File | Job |
|---|---|
| `src/world.js` | Places, route, openings, colours |
| `src/main.js` | Start-up, detail levels, game loop |
| `src/player.js` | Swimming, turning, hands |
| `src/scenery.js` | Plants, coral, crabs, crystals, temple |
| `src/fauna.js`, `src/models.js`, `src/mermaids.js` | Animals, how models are loaded and moved, mermaids |
| `src/shaders.js`, `src/effects.js`, `src/textures.js` | Water, light, surface, dust, patterns |
| `src/book.js` | Creature book: the page, the animals, what counts as a meeting |
| `src/friends.js` | Treasures you can see: trail, dolphin friend, manta ride |
| `src/caves.js` | What stands in the hidden caves: the lost ship, lantern and octopus |
| `src/audio.js` | Sound and music, all made by code |
| `tools/bake.mjs` | Builds the cave files, and plants the scenery |

**Publishing checklist**

1. If the layout or planting changed: `npm run bake`.
2. Run the checks in `tools/dev/` against a local server on port 8080: `play`, `play-lite`, `controls`, `surface`, `visibility`, `mermaid-route`, `shark-route`, `pearls`, `book`, `book-vr`, `headsets.cjs "Quest 2"` and `"Quest 3"`. For the hidden caves: `caves`, `caves lite`, `caves-view`, `ship`, `ship lite`.
   The headset ones need the emulator: run them from a folder where `npm/` has had `npm i iwer`.
3. Compare the drawing load with the live game: `load-vs-live`. `load-route` and `load-reef` compare in more detail against an older copy served on port 8125.
   `close-coral` photographs an anemone, a sea fan and a table coral close up.
4. Update this document and the README.
5. `npm run stamp -- "Updated <date>: what changed"`, commit, push to `main`.
6. After a minute or two, check the live site: `live`.

## 6. Switches

Add these to the web address.

| Switch | Effect |
|---|---|
| `?crabs=classic` | The original crabs, a favourite. `CRABS` in `src/scenery.js` brings them back for everyone |
| `?coral=classic` | The earlier, simpler coral shapes, in the new gardens |
| `?lite` | The Quest 2 version |
| `?caves` | The hidden caves, unfinished: see [docs/HIDDEN-CAVES.md](docs/HIDDEN-CAVES.md) |
| `?q=0` to `?q=3` | Fixed starting detail, finest to lightest |

## 7. Next

**Suggested**

- Stalactites: a wet, glistening stone surface
- Crystals: depth and inner glow
- New characters: an octopus first, then seahorses and a sea otter

**Noticed while playing (Dec 27, 2026; notes only, nothing fixed yet)**

- **Coloured bubbles from the hands** (near the torch and wrist display) are a little annoying, and it was not clear what started them. Most likely the glowing trail, the 7-pearl treasure. It can be switched off in the creature book, but that is too hard to discover: say so when it unlocks, and consider making it fainter or off at first.
- **Message plaques often face the wrong way**, turned almost 90 degrees, so they cannot be read. An old bug. Likely cause, from reading the code: `rigPlace` in `src/main.js` uses `player.rig.rotation.y`, which is wrong once the player has turned more than 90 degrees. The creature book is placed the same way.
- **Rocks floating in open water**, attached to nothing. Find and remove them in the bake. Where they were seen is not recorded.
- **Coral placement looks random**, brain coral above all. Research how real reefs form and where each kind grows, then plant to match.
- **Brain coral often looks angular**, with points. Smooth its shape.
- **Black triangles stick up from some coral.** A drawing fault: find which kinds and at what distance (the simpler far-away copies are the first suspects).
- **Dolphins turn up where they should not.** They are special: keep them to a few chosen places. Check whether these were the four off the Tide Garden or the dolphin friend, which follows the diver everywhere on the main route.
- **Fewer mermaids.** Make them rarer, so meeting one is special. Sometimes less is more. At present the next one comes 25 to 80 seconds after the last has gone.
- **Many animals swim through walls** or behave oddly. Go through each kind: keep it clear of rock, and check its movements look natural.
- **The original crabs seem cuter**; something was lost in the new ones. Put a mix of both in the pools, side by side, to compare them properly. Both designs are still in the game (see Switches).
- **The manta ride is hard to find.** It needs all 14 pearls, then is started from the creature book. The game should make that clearer.

**Ideas for new areas (to discuss; nothing decided)**

- A beach to explore: swim along the shore, and come out onto the sand a little
- Places that inspire us: the Nā Pali Coast (Kauaʻi) and Kealakekua Bay, by the Captain Cook monument (Hawaiʻi). Names to be confirmed
- Stay close to the caves, which are the heart of the game. Sea caves could link the two

- **A hidden second cave system** (dug, with its ship in place, only with `?caves`: see [docs/HIDDEN-CAVES.md](docs/HIDDEN-CAVES.md)). Among the crabs and tide pools of the Tide Garden, a diver who searches hard enough finds a small tunnel of water in the ground. Going through it leads into a second underwater cave system
- The same idea, a secret way through that rewards careful looking, could be used wherever it suits best; some places will be more suitable than others

**To find out**

- The frame rate at the reef on a Quest 3 (shown on the wrist display)
- Whether the new or the original crabs are preferred
- Whether the creature book is easy to read and point at, and the manta ride is comfortable
- Whether the anemones' movement and touch feel right in the headset

## 8. Change log

| Date | Change |
|---|---|
| Dec 27, 2026 | The whole lost ship stands in the hidden cavern (`?caves`): stern, mast, wheel, lantern, lit lamps, a hull you can swim into, and an octopus that watches you. The normal game is unchanged |
| Dec 27, 2026 | Notes from playing, and the magical look added to the principles; the game itself is unchanged |
| Dec 27, 2026 | The lost ship's bow, as a test, in the hidden cavern (`?caves`) |
| Dec 27, 2026 | Hidden caves dug behind `?caves`: pool, squeeze, starry grotto, drop, cavern and slide. The normal game is unchanged |
| Dec 27, 2026 | Plan and handoff for the hidden caves; the game itself is unchanged |
| Dec 27, 2026 | Creature book with 18 animals; treasures at 3, 7, 10 and 14 pearls |
| Dec 27, 2026 | 36 more large anemones near the route at Ocean's Edge and the Tide Garden, with clownfish; hidden cave idea recorded |
| Dec 27, 2026 | Anemones ripple in a shared current and close when touched; smooth sea fan edges; smoother table coral; pearls saved between visits; start screen scrolls on small screens |
| Dec 27, 2026 | Sculpted coral gardens, whale shark, this document |
| Dec 2026 | Manta rays, seagulls, crabs and reef fish redrawn |
| Dec 2026 | Whale, turtles and dolphins redrawn |
| Dec 2026 | Four mermaids |
| Dec 2026 | Surfacing, Tide Garden, rainbow, first crabs |
| Dec 2026 | First version |
