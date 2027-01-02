# Blue Hollow: game design document

The living overview of the game: what is in it, how it is made, what is decided and what comes next.
**Starting a new session? Read this first. Finishing a change? Update the parts it touched, and add a line to the change log.**

- Play: https://foxhollow.games/blue-hollow/ (the released version, from the `release` branch)
- Shared links show a picture kept on foxhollow.games, outside this repository. Mermaids stay a surprise: keep them out of the page title, description and start screen note
- Test site: https://ironhacker.github.io/blue-hollow/ (every push to `main` publishes it). It is the owner's standing place to try new features before a release: the whole game is open there, with no gate and no code (decided Dec 31, 2026). The same version is at https://foxhollow.games/blue-hollow/test/main/, and https://foxhollow.games/blue-hollow/test lists every test version: see [CLAUDE.md](CLAUDE.md)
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
| 2 | Cathedral of Stone | 38 m | Vast and quiet | Columns, stalactites, two holes of light. The larger leads up to the great tree (test site only) |
| 3 | The Crystal Vault | 46 m | Pale and glittering | Giant selenite beams |
| 4 | The Living Dark | 57 m | Black, then glowing | Glowing life that answers your hands |
| 5 | The Drowned Temple | 53 m | Ruins | Colonnade, ring gate, a manta, a turtle. The opening leads up to the temple courtyard (test site only) |
| 6 | Ocean's Edge | 45 m | The cave opens to blue | Coral gardens, reef fish, mantas, whale shark, whale |
| 7 | The Tide Garden | surface | Sunny cove | Tide pools, crabs, starfish, gulls, dolphins, rainbow. You can surface |

Fourteen pearls are hidden, two in each place. Found pearls are remembered on that headset between visits; **Hide the pearls again**, under Settings, Reset in the menu inside the game or on the start screen, begins a new hunt; the creature book and treasures stay. The pearls are back at once; one whose hiding place is right beside you waits until you have swum off, or it would be found again straight away. **Start completely over**, also under Reset, clears the pearls, the creature book and the treasures too, and goes back to the start. It asks once more. A purchase, a code, early access and the turning style always stay (`startOver` in `src/main.js`; `tools/dev/reset.cjs` tests it).

**Creature book.** 18 animals to meet. One is added when it has been well inside your view, close by with nothing in between, for about a second (schools count by their fish, not their middle; nothing counts while a page or sign hangs in front of you); anemones also count when touched. Unmet animals show as shapes with a hint of where to look. Open it from the menu, by clicking the left stick, or with B on a desktop. Meeting everyone gives the rainbow torch.

**Pages for what you find** (test site only, until the owner says release). Beside the creatures the book has a page for each place where things can be found: *Mermaids* (six gifts) and *Lost ship* (golden pearls, lantern with its switch, ship's lamps, key, treasure, octopus). A page isn't named before you have been there, and with no such page the book looks as it always did. Nothing on them counts towards the 18 creatures. After a find, the book opens at its page. To add a page for another place: a line in `PAGES` in `src/book.js`, a picture from `tools/dev/models/book-finds.cjs`, and its id where `main.js` builds the book. There is room for two pages beside the creatures; a third needs narrower tabs.

**Menu (VR).** Creature book, torch, drift with the current, go to a place, settings (sound, turning style, reset) and the controls. Torch and drift are there because bare hands have no buttons for them. *Go to a place* lists the seven places; you can go to those you have visited (`life.places`, saved with the book; a found pearl counts as a visit), and the hidden caves are not named before you have been there. A last row shows only when it applies: *Get the full game* in the free preview, which brings the sign in front of you (`offer` in `src/preview.js`), or *My code* for a buyer on the website. In the free preview, *Return to the start* takes the place of the list of places. Open it with the menu button on the left controller, a pinch with the left palm facing you, or a tap on the wrist display with the right hand. The menu button and the palm pinch were both confirmed on a Quest 2 on Dec 28.

**Above the water: the great tree** (test site only, until the owner says release). The Cathedral's larger opening comes up in a clearing under a huge old tree. Swim to the edge, wade out and walk. Roots hang all round in five groups, and light runs down them as you come near: touch one, and its lantern flowers open one after another up into the leaves. With all five open the tree wakes: its hollow glows and a message comes. The flowers stay open for that visit only. A sign counts the groups, and another reminds you what to touch if nothing has happened for a while.

- On land the eyes are 1.6 m above the ground, seated or standing, and kneeling works. The left stick walks, at 1.5 m/s. A trigger or a pinch shows a ring on the ground, and letting go steps there through a short blink. The trunk, the four slim trunks and the cliff stop you. The current and the manta wait until you are back in the water.
- After a try in the headset (Jan 1, 2027: the players took "roots" for the tree, then loved the flowers but kept slipping into the water): a touch counts within 34 cm, and the trunk, the roots on the ground and the slim trunks count too, one group for each touch. Roots barely sway or give way at the hand. Each group has roots over dry ground.
- At the water's edge you stop, and leaning out keeps your height. To swim again, keep walking into the water for a second and a half, or hold the ring on the water until it turns gold. Closing a hand or a trigger on a root never takes a step.
- It is in `src/tree.js`, with the walking ground in `src/land.js`, and nothing of it is in the baked cave files. The rock above the water is cut away there when it is drawn (`cutter`), the clearing joins what the diver may swim in (`land.open`), and everything above the water is drawn only once your head is out. `TREES` in `src/world.js` switches it. To make other openings like it, `makeLand` in `src/land.js` gives `src/player.js` what it needs.
- Two more openings stop the diver at the surface: the Cathedral's small one and the Crystal Vault's. Ideas in the same order: a wishing well you look out of, and a crystal bowl with rainbows. The owner likes both.

**Above the water: the temple courtyard** (test site only, until the owner says release). The Drowned Temple's opening comes up in the part of the temple that never sank: round steps out of the pool, paving with a band of mosaic waves, a ring of columns with vines, and a garden wall with cypresses. A golden sundial glints opposite the way in. Touch it and day turns to evening in nine seconds: the sky goes purple, stars come out, crickets start and lanterns rise from the water. Five coloured lanterns wait on stands round the pool: touch one and it flies. With all five away, stars fall. Touch the sundial again and the day comes back, and the lanterns with it.

- Walking, stepping, the water's edge and the touch distance are the tree's. Columns, stands, jars and the wall stop you. Signs say what to touch, in the day and in the evening. One touch of the sundial is one turn: the hand has to leave before it counts again.
- Without hands (a computer or a phone), walking up to the sundial or a lantern is enough.
- It is in `src/court.js`, and nothing of it is in the baked cave files. Evening is one number, `uDusk` in `src/shaders.js`; it is 0 everywhere else in the game. `COURTS` in `src/world.js` switches the courtyard. Plants of the cave that stood on the rock that was cut away are hidden there.

**The Shell Grotto: the mermaids' own room** (test site only, until the owner says release). A ring of shells and pearls on the wall between the Sunwell and Ocean's Edge marks a winding passage. Behind it is a violet room with a great mirror, shell seats, hanging pearls and lamps. One mermaid combs her hair at the mirror, one sits with a ring of pearls, and two swim round. They go about their business: the one with the pearls and the two who swim give a diver one glance and a smile. Asked for by a child who played.

- **The mermaids' gifts**: six things to take home, asked for by the same child. A hairbrush, a pearl necklace, perfume and a pot of moon shimmer are on the table beside the mirror; a hand mirror lies in the sand at the edge of the room, and a starfish clip sits high on the great shell. Each has a small star of light that comes and goes. Touch one (or, without hands, look at it from close by) and it flies to you and stands in the book. They stay taken (`life.keeps`); only *Start completely over* puts them back. Made by code in `src/keepsakes.js`; `gifts` checks them.
- **Using them**, as the child asked (`src/dress.js`): the hand that touches the hairbrush holds it, and you can swim on with it. The other hand takes it over with trigger or grip. The book puts it away and brings it back; put away, it also lies on the table again. The pearl necklace and the starfish clip are worn from the moment you take them: look down to see them. The book takes them off and on, and that is saved; the brush is never in your hand when a visit starts. Without a headset the brush shows at the lower right. `dress` checks all this.
- **Yourself in the great mirror** (`src/self.js`), the owner's choice for brushing your own hair: in front of the mirror you see yourself as a mermaid. She follows your head and hands, wears the necklace, clip and crown you wear, holds your brush, and her tail has your colour. Her hair starts out tangled; strokes smooth it bit by bit, on each side and from the ear to the ends, and swimming slowly tangles it again (nothing is saved). Quest 2 shows only her, on plain silver; Quest 3 and computers show the room too. Without hands she brushes by herself. She has the look you chose (below), bent by `src/pose.js`; nothing new to download. `mirror` and `mirror full` check it.
- **Your look** (`src/look.js`), asked for by the owner: choose who you are and what you wear, and see it at once. *Your look* in the menu (L on a computer, a button on phones) opens a mirror in front of you, anywhere under water, with a page beside it. In front of the great mirror that one is used. Choose one of four people and, apart from that, one of four outfits; then the color of skin, hair, eyes, fabric and tail; *Turn around*, *Surprise me*, and the necklace, clip and crown you own. It is saved in `life.look`, where 0 means "as she is made". Swimming off, Escape or the cross closes it.
  - The four mermaids share one skeleton and one picture layout, so the head of one goes with the outfit of another, and every color is changed while drawing. The page's small pictures (`assets/look.webp`) are the only new file. Take them again if a mermaid changes.
  - The called mirror is plain silver on every headset: only the great mirror on Quest 3 and computers shows a room behind you. Her head is tilted so that you see the face from straight ahead, with a wide smile; from lower down the same face looks worried (`turn` and `uMood` in `src/self.js`).
  - **Looking down**, a mermaid now sees her own chosen outfit as well as her tail (`buildTorso` in `src/self.js`): while the crown is worn, without head or arms. A diver sees nothing, as before.
  - On Quest 2, in simulation, the open mirror adds about 47,000 triangles for both eyes together (327,000 to 374,000 at the start of the Sunwell), the outfit about 14,000. `look` and `look full` check it all.
- **Long hair over your own shoulders** (`src/hair.js`), in a headset, while you hold the brush: look down and brush it, anywhere, with no mirror. It flows down when you take the brush and is gone when you put it away. It has the color you chose, is as tangled as the hair in the mirror, and the locks part round the brush.
- It is all in `src/grotto.js` (the room, its light, the furniture, the mirror) and `src/pose.js` (how a mermaid sits, holds and combs: the same model files as the visiting ones, bent further). Nothing of it is in the baked cave files. `GROTTO` and `SHELL` in `src/world.js` switch and place it.
- Its rock is made when the game loads. The old wall has a round hole cut in it when it is drawn, what grew there is left out, and the grotto's light is written into the light texture that every material asks. Seats, table and mirror stop the diver; mermaids don't.
- The passage winds so that the room can be seen from outside only in one narrow direction (`BEAM`). Anywhere else the room is not drawn, and from inside only what shows through the hole (`peep`, `through`) is drawn of the caves. Move the passage and `HOLE` and `BEAM` must follow; `grotto` checks it.
- The mirror really reflects: the room's shapes are drawn a second time, turned over, and only inside the glass. On Quest 2 and phones it is plain silver. Her comb stroke is worked out once at the start, as a list of 90 moments.
- The way in lies past the free preview's gate. The place has number 9 in saved games (`id`), with or without the hidden caves. The mermaids in here don't count for the creature book, and the visiting one stays away while you are inside. The dolphin friend waits outside (`PORCH`): anything that follows the diver knows only the old rock (`sdf`), where the room is solid, so it must not be let in without the room's own shape.
- The most drawn in the room on Quest 2 is about 180,000 triangles for each eye, in simulation. The owner found it smooth in a headset.

**The crown: becoming a mermaid** (test site only, until the owner says release). The crown in the lost ship's treasure chest can be taken and put on, and whoever wears it is a mermaid: looking down, they see a tail of their own, which beats as they swim. Asked for by a child who played.

- With hands: reach for the crown, then touch it to your head. To take it off, reach up, hold the grip or the trigger, lift, and let go. Without hands, on a computer or a phone, it goes on by itself near the open chest. The book then keeps it, on the lost ship's page: a switch, and four colours for the tail (`TAILS`: violet, sea, coral, gold).
- On land you have legs; the water brings the tail back. It makes you swim faster, and never moves the view by itself.
- All in `src/crown.js`, made by code without files, about 4,500 triangles. The body is guessed from the head: it turns after it, but not for a glance. The tail is what drives you (the owner's wish, Jan 1, 2027): it streams out opposite to the way you move, in every direction, and the waist stays under you so that it still shows when you look down. At rest it hangs forward, where a seated player sees it. A mermaid swims 35% faster than a diver (`SWIFT`; `player.swift` holds it), in every way of swimming but the drift tour and the manta, and no faster than 4.2 m/s on that account. `?crown` hangs a crown in front of you at the start, and leaves the saved game alone.
- Saved in `life`: `crown` (taken), `worn`, `tail` (its colour). *Start completely over* clears them. The check is `crown` (1, 2 and 3; 3 measures the tail's direction and the speed).

**Treasures** unlock at the most pearls ever held, so hiding the pearls again never takes them away:

| Pearls | Treasure |
|---|---|
| 3 | Torch colours: sunlight, sea green, violet, rose |
| 7 | Glowing trail behind the hands, faint |
| 10 | Dolphin friend: a young dolphin that joins you at Ocean's Edge and the Tide Garden, and chirps when stroked. It stays in the open sea when you enter the caves, and waits by the ring of shells while you visit the mermaids |
| 14 | Manta ride: a manta carries you round the whole loop in about 3½ minutes |

The trail and dolphin can be switched off in the book. Everything is saved on the headset.

**Touch.** Anemones, sea fans, grass and crabs react to hands. A touched anemone shuts with a small buzz, stays shut while the hand is there, then opens again over about four seconds.

**Current.** One slow swell crosses the whole reef, so neighbours move in turn (`swell` in `src/shaders.js`). Anemone tentacles also ripple one by one. There are about 70 large anemones; 36 of them were planted near the route so they are easy to reach, and clownfish live in some of these. Stony corals stay still, as real ones do.

**What is solid.** Rock, with its columns and stalactites, the crystals, and the temple's columns, ring, blocks and jars. The eyes stay 40 cm from a crystal or a stone, 75 cm from rock. Coral, plants and glowing life can be swum through, and so can all animals, whales included: players enjoy that, so keep it. Only the diver is stopped; animals follow their own roads. A new temple stone or crystal becomes solid with a line in `temple()` or by itself; check with `solid`.

**The reef** is planted the way real reefs sort themselves, by light, slope and current ([growth forms and depth](https://www.nature.com/scitable/knowledge/library/coral-reefs-15786954), [reef zones](https://livingoceansfoundation.org/education/portal/course/reef-zonation), [sea fans face the current](https://oceanexplorer.noaa.gov/explorations/05deepcorals/background/habitat_differences/media/coral_fans.html)). The rules for brain coral and staghorn are our own general knowledge, not from those pages. Shapes and places follow nature; colours stay magical. In `tools/bake.mjs`, `BED` holds the five kinds of garden:

| Garden | Where | Mostly |
|---|---|---|
| Thicket | Sunny shallows, gentle rock | Staghorn |
| Terrace | Shallow to middle depths | Table coral, held level to the light |
| Boulders | Ledges, mostly in middle depths | A few large brain corals with small pieces between |
| Wall | Steep rock at any depth | Sea fans side by side, all broadside to the current, and tube sponges |
| Deep | Below 28 m | Tube sponges and sea fans |

## 3. Characters

| Who | How many | Where | Made how |
|---|---|---|---|
| Mermaids (copper-haired: `red` in the book, dark-haired: `teal`, pale gold: `silver`, dark curls: `koi`) | 4, one at a time, each in turn | Cross in front of you, a few metres off, wherever there is room: the first after 3 to 5 minutes, then 10 to 15 minutes apart. Each waits for a calm moment (under water, no page or sign open), and one you never really saw (under 2.5 s in view) comes again after about a minute, then a little later each time. Slowly: 1.5 m/s far off, 0.75 m/s when close (a drifting diver does 1.25) | Made from Blender Studio's Rain, faces that move |
| Humpback whale | 1 | Ocean's Edge, deep | Sculpted model; its extra third flipper removed with `whale-fin.py` |
| Whale shark | 1 | Ocean's Edge, above the whale | Sculpted model |
| Manta rays | 6 | Ocean's Edge, one in the Temple | Sculpted model |
| Sea turtles | 3 | Sunwell, Temple | Sculpted model |
| Dolphins | 3 | Leap past the Tide Garden for about 20 seconds in every 2½ minutes | Sculpted model |
| Seagulls | 4 | Tide Garden, Sunwell | Sculpted model |
| Crabs | 40, many colours | Tide pools | Half the sculpted model, half the original design drawn by code, to compare |
| Butterflyfish, tang, parrotfish, Moorish idol, clownfish | Schools | Reef; clownfish live in anemones | Picture on a shaped body |
| Jellyfish and small fish | Many | Throughout | Drawn by code |

Mermaid rules: no scales on the upper body, cloth tops, and a fish-like swim.

**Mermaids with moving faces** (the owner saw them in a headset on Dec 30, 2026: "good to go"). On the test site, an address ending in `?newmermaid` is for looking at them: they come at once and keep coming back, a press of the right stick (N on a computer) calls the next one, and a message after each visit gives the frame rate with and without her. The four older ones, sculpted and without moving faces, no longer swim; their files (`mermaid-koi`, `-red`, `-silver`, `-teal`) stay in `assets/` until the owner agrees to delete them. The copper-haired one takes the red mermaid's place: she blinks, raises her brows, never opens and closes her mouth, and her eyes and head move. Her smile lifts the cheeks and lower lids, and her brows stay even: sloping brows looked worried. She is one mesh of about 21,000 triangles (the dark-haired one 19,000) on every device, against 9,000 for the older ones on Quest 2 (measured: 72 frames a second with either). Her face is fitted to and painted from a picture the owner liked (`fit.py`), and her look follows the owner's favourite design: waved copper hair, a top of coral petals with a high collar, a pearl belt, a slim tail from indigo to coral and one wide fin the water shows through. Alone she keeps a hint of a smile; near the diver it eases into a wide one. Her face comes from Rain, (c) Blender Foundation, studio.blender.org, CC BY: this credit must stay visible: it is on the start page and on the Controls page of the menu in VR. How she is made: `tools/dev/mermaid/README.md`. Owner's notes: a wide smile that looks real rather than a small one (a band of teeth in one even curve looked creepy; separate teeth, lifted cheeks and even brows work), eased into and held, never opening and closing like a fish, light thin brows, clean warm skin, a grown woman and not a little girl, hair that streams back, bare arms rather than frilled sleeves. The second one (`tide` in `tools/dev/mermaid/`: tanned, long straight dark hair, blue eyes) takes the teal mermaid's place, and all four take turns. She is made the same way, from her own picture: ivory cloth crossed over her chest and tied behind her neck, a turquoise leaf brooch, gold beads, her waist covered, a tail from pale green to deep blue and a fin with long tips. No creases beside their mouths: the owner found them too strong. They go about their business: they look where they swim, at plants and into the distance, and glance at the diver once in a visit, for about two seconds, with the smile then (once more if the diver comes within 3 m). The owner found constant staring too much. About one visit in five, at random, the glance comes with a wink (the owner's idea): one eye, a third of a second, with a little more smile on that side; at `?newmermaid` in every second visit. Their eyeballs never move; the iris is painted where they look, so an eye can't push through its lid. Their music (`mermaidMusic` in `audio.js`, the owner's pick of three; the book calls it a siren song) is one long, sliding line without a voice, quiet and far off, in the chamber's own key; it swells as she nears, comes from her side and fades as she leaves. The third (`moon` in `tools/dev/mermaid/`, file `mermaid-pearl`) has pale gold hair in a high tail, violet eyes, lilac shell petals, pearls and a pale fin with two round lobes; the fourth (`sun`, file `mermaid-sunset`) has big dark curls with gold beads, golden eyes, an orange wrap that covers her waist and a sunset tail. The owner, on their first pictures: "Love it". They take the places of the silver and koi mermaids in the book, so whoever had met everyone keeps the rainbow torch. The third has 20,000 triangles, the fourth 33,000, because of her curls.

## 4. Scenery

| What | Made how | State |
|---|---|---|
| Rock, light, water | Drawn and lit by code (`tools/bake.mjs`, `src/shaders.js`) | Good |
| Reef coral: staghorn, table, brain, tube sponge, anemone | Sculpted model, tinted by the game | New, Dec 2026. Table coral smoothed with `soften.py`; its original sculpt is not kept here. Brain coral rounded with `round-brain.py`. Quest 2 draws one shape of each at every distance (`reef-*-one.dat`), so none changes as you swim past; Quest 3 and computers use the full one near and `-far` beyond. Both copies: `coral-far.mjs`, `brain-far.mjs` |
| Sea fans | Cut-out picture on a curved sheet | New, Dec 2026 |
| Stalactites | Code | Good shapes; the surface looks like wood grain |
| Crystals | Code | New look, Dec 31, 2026, after the selenite of Naica: clear edges, a milky middle, a golden glow from the root. The way through each beam is worked out, so its far walls and inner veils shift as you move. One look at every distance, on every headset |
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
| `src/solid.js` | What stops the diver besides rock: crystals and the temple's stones |
| `src/scenery.js` | Plants, coral, crabs, crystals, temple |
| `src/fauna.js`, `src/models.js`, `src/mermaids.js`, `src/faces.js` | Animals, how models are loaded and moved, mermaids, and the one whose face moves |
| `src/shaders.js`, `src/effects.js`, `src/textures.js` | Water, light, surface, dust, patterns |
| `src/book.js` | The book: creatures, pages of finds, and what counts as a meeting |
| `src/friends.js` | Treasures you can see: trail, dolphin friend, manta ride |
| `src/pool.js` | The secret pool: its floor, the clues, and how it opens |
| `src/grotto.js` | The Shell Grotto, the mermaids' room: rock, light, furniture, mirror, and what the four do |
| `src/keepsakes.js` | The mermaids' gifts: their shapes, their twinkle, and taking them |
| `src/dress.js` | Holding the hairbrush, and wearing the necklace and the clip |
| `src/look.js` | Your look: the choices, their colors, the mirror you call and its page |
| `src/self.js` | You in the mirror and when you look down, and how tangled your hair is |
| `src/hair.js` | Long hair over your own shoulders while you hold the brush |
| `src/pose.js` | Mermaids who sit: spine, arms, closed hand, and combing |
| `src/tree.js` | The great tree above the Cathedral: the clearing, plants, and the lantern flowers |
| `src/court.js` | The temple courtyard above the Drowned Temple: steps, columns, garden, the sundial's evening, and the lanterns |
| `src/land.js` | Walking ground above the water, for the tree and the courtyard |
| `src/chest.js` | The lost ship's treasure chest and its golden key, made from code |
| `src/crown.js` | The crown from the chest, and the player's own mermaid tail |
| `src/caves.js` | What stands in the hidden caves: the lost ship and its octopus, the golden pearls, and the lantern you can carry |
| `src/app.js`, `assets/manifest.json` | The Quest store app: opening straight into VR, its name and icons |
| `src/lobby.js` | The begin menu shown in the app while the game loads. Its title letters (Cormorant Garamond, Open Font License) are inside the file |
| `src/menu.js` | The menu inside the game, for VR |
| `src/preview.js`, `src/shop.js`, `src/meta.js` | Selling the game: the ways out of The Sunwell and the sign; the website's panel and codes; Meta's purchase |
| `src/try.js` | "New things to try" on the test site's start screen |
| `src/touch.js` | Swimming on a phone: the thumb pad and buttons |
| `src/clock.js` | Counts screen refreshes per frame, so the world moves evenly when frames are late |
| `src/log.js` | Running notes on speed and place, kept on the headset |
| `src/audio.js` | Sound and music, all made by code |
| `tools/bake.mjs` | Builds the cave files, and plants the scenery |

**Publishing checklist**

1. If the layout or planting changed: `npm run bake`, and the two caves files as well (see [docs/HIDDEN-CAVES.md](docs/HIDDEN-CAVES.md)), or the caves version falls behind, and then `node tools/dev/models/pool-lid.mjs` for the secret pool's floor. After every bake, also run `tools/dev/models/far-shapes.mjs`: it lightens the rock in the two Quest 2 cave files. Then `tools/dev/see-lite.cjs` (about eight minutes): it works out what can be seen from every 4 m of water, so Quest 2 skips what the rock hides (the caves version still uses the coarser table from the bake). Run it after any change to where scenery, fish or rock is, or how it is split into blocks; until then the game warns in the console and uses the coarser table from the bake. `LOOK=1 node tools/bake.mjs` lists floating rocks and stops there.
2. Run the checks in `tools/dev/` against a local server on port 8080: `play`, `play-lite`, `controls`, `surface`, `visibility`, `mermaid-route`, `shark-route`, `pearls`, `book`, `book-vr`, `seen` (the book adds only what was in view), `plaques` and `plaques note` (messages face you), `animals` and `animals lite` (nothing swims through rock or temple), `companions` (the same for mermaids and the dolphin friend), `visits` and `visits 160 react` (is a mermaid's visit seen by divers swimming freely), `headsets.cjs "Quest 2"` and `"Quest 3"`, `app` (the store app: opens into VR, pauses behind the Meta menu), `menu` (the in-game menu, going to every place, and the running notes), `reset` (starting over never touches what was bought), `detail` (detail drops and comes back), `preview` and `live-site` (selling the game), `touch` (phones), `arms` (arm strokes with the controllers), `thumbs` (playing with bare hands), `tree`, `tree lite` and `tree-vr` (the great tree: coming ashore, walking, stepping, the flowers, and back in), `court`, `court lite` and `court-vr` (the temple courtyard: the same, with the sundial and the lanterns), `grotto` and `grotto lite` (the mermaids' room: in and out, nothing pops up, how much is drawn), `gifts` and `gifts lite` (the mermaids' gifts and the book's pages), `dress` (holding the brush, wearing the necklace and the clip), `mirror` and `mirror full` (yourself in the mirror, brushing your hair), `look` and `look full` (choosing your look). For the hidden caves: `pool`, `pool lite`, `caves`, `caves lite`, `caves-view`, `ship`, `ship lite`, `treasure`, `treasure lite`, and `crown` (becoming a mermaid: taking the crown, putting it on and off, land, the book, and what is saved). After any change to crystals, the temple or swimming: `solid` and `solid lite` (what is drawn is what stops you, nowhere is cut off, nobody gets stuck).
   The headset ones need the emulator: run them from a folder where `npm/` has had `npm i iwer`.
3. Compare the drawing load with the live game: `load-vs-live`. `load-route` and `load-reef` compare in more detail against an older copy served on port 8125.
   `close-coral` photographs an anemone, a sea fan and a table coral close up.
4. Update this document and the README.
5. `npm run stamp -- "Updated <date>: what changed"`, commit, push to `main`.
6. After a minute or two, check the test site: `live`.
7. Only when the owner says "release": follow the release steps in [CLAUDE.md](CLAUDE.md) to publish to foxhollow.games. If only part of `main` may go out: put just those commits on top of `release` (a branch from it, `cherry-pick`, stamp, checks, push without force), then merge `release` back into `main` keeping main's files, so the next full release can move forward.

**The Quest store app**

The store app is this same website in a wrapper made by Meta's tool, so a release on foxhollow.games updates it too. Free to download, with The Sunwell as the preview; the full game is bought through Meta. Packaging, signing and the site verification file are done from the owner's laptop, not here.

- The game counts as the app when `window.getDigitalGoodsService` exists and the page was opened by the app (`document.referrer`) or is not in an ordinary browser tab (`display-mode`), decided once in `index.html` as `window.packaged`. The function alone is not enough: Quest Browser 158 has it in every tab. Measured on a Quest 2: the app gives `android-app://games.foxhollow.bluehollow/` and `standalone`, a tab gives nothing and `browser`. Then `src/app.js` goes straight into VR and shows the lobby: the title, the controls, 14 pearls that light up as it loads, and a press to begin. `index.html` asks for VR before anything else loads. If VR can't start, or is left, the normal start screen appears with a working Enter VR.
- Before the press to begin, the lobby draws every part of the game once, unseen (`warm` in `src/lobby.js`), so nothing has to be prepared in the middle of a swim.
- To see it without the app: open the test site with `?app` in the headset's browser and press "Preview the app".
- Meta asks for at least 60 frames a second. Detail steps down through five levels when frames are missed, comes back after 20 smooth seconds (`detail` tests it), and less is shown behind the Meta menu (`rest` in `src/main.js`). The lightest level draws about 40% fewer triangles than the one before.
- Painting a canvas panel (menu, book, wrist display) can cost the headset a frame, so repaint one only when its words change and it can be seen. The outline round a menu row is a shape of its own for that reason.
- **Reading the notes:** in VR, a line starting `[Blue Hollow]` goes to the browser console every five seconds: frames a second, slowest frame, gaps, share of uneven frames, place, nearest large animal, position, direction, detail level, triangles, and what the diver was doing. The last two visits are in `localStorage` as `log` and `log-before`. Event lines say whether the headset allows bare hands and when a hand or controller is seen: with neither, check hand tracking in the headset's settings and the site's permission in its browser. Nothing is sent anywhere; the privacy page says so, so keep it that way.
- The game holds still, goes quiet and puts the hands away while the Meta menu is open or the headset is off (`away` and `pause` in `src/main.js`). The sound also stops on leaving VR and while the page is hidden (`sound` in `src/main.js`, `hold` in `src/audio.js`). This applies in the browser too.
- Recentring the headset keeps the diver where they are (`watchRecentre` in `src/player.js`).
- Mermaids stay out of the icons and all store text.

## 6. Switches

Add these to the web address. On the test site nobody has to type them: "New things to try" on its start screen has a button for whatever needs its own start. **A new unreleased feature gets a line in `ITEMS` in `src/try.js`**, and leaves it when released. The list never shows on foxhollow.games or in the Meta app.

| Switch | Effect |
|---|---|
| `?crabs=classic`, `?crabs=sculpted` | Only the original crabs, or only the new ones. Normally every pool has both. `CRABS` in `src/scenery.js` settles it for everyone |
| `?coral=classic` | The earlier, simpler coral shapes, in the new gardens |
| `?lite` | The Quest 2 version, which phones also get |
| `?full` | The full version on a phone, with VR in a cardboard holder where the phone offers it |
| `?app` | Acts as the Quest store app, for testing. In a headset's browser, press "Preview the app" first, because VR there needs a press |
| `?preview` | On the test site or a local copy: the free preview's gate and signs, to test selling. foxhollow.games always has them. See below |
| `?caves` | On a local copy: the hidden caves. The test site always has them, except at `?preview` and in the Meta test app: see [docs/HIDDEN-CAVES.md](docs/HIDDEN-CAVES.md) |
| `?caves=pool` | The same, but you begin beside the pool that leads down to them |
| `?grotto` | Test site or a local copy: you begin at the way into the mermaids' room |
| `?crown` | Test site, or with `?caves` on a local copy: a crown hangs in front of you, to become a mermaid at once |
| `?dress` | Test site or a local copy: the mirror for choosing your look opens by itself |
| `?tree` | Test site or a local copy: you begin just below the great tree |
| `?court` | Test site or a local copy: you begin just below the temple courtyard |
| `?caves=ship` | The same, but you begin in the cavern, with the lost ship ahead |
| `?newmermaid` | Mermaids come at once, and the right stick (N on a computer) calls one |
| `?try` | On a local copy: the test site's list of new things |
| `?q=0` to `?q=4` | Fixed starting detail, finest to lightest |

**Swimming with your arms**

The way the owner likes best (Dec 31, 2026: "really good"): with the controllers, hold the grip and pull the water past you, any way you like; you go the other way. The trigger still glides where you point, and moving that hand steers. Both keep their feel: don't change `src/player.js` there without asking. Each pull gives a small buzz, and a diver who hasn't tried it is told once a visit, on two visits at most. Known games do the same: Freediver holds the triggers and swings the arms.

Strokes with bare hands were tried at `?hands` and set aside the same day: they did not feel natural, and a real stroke takes the hands out of the cameras' view. Meta's own guidance counts smooth movement as hard for bare hands. They may be explored again; the last version in the game is commit `8d8c96b` (`src/strokes.js`, `tools/dev/hands.cjs`). 
**Playing with just your hands** (Dec 31, 2026, the owner's choice; tried in a headset the same evening: "works very well standing")

Only gestures Quest players know, by [Meta's guide](https://developers.meta.com/horizon/design/design-microgestures/): pinch glides where you point, a thumb swipe along the index finger turns 30 degrees, a thumb tap there starts and stops the drift, and a pinch with the left palm facing you opens the menu. Either hand does it. The Controls page shows these when bare hands are in use, and tips come on two visits at most: first that hands work best standing up, turning your body to turn around.

- The browser reports them as buttons of the hand: 4 palm pinch, 5 swipe left, 6 swipe right, 9 tap (from Meta's own WebXR emulator). If nothing happens in a headset, look at the running notes: "bare hand (N buttons) seen" and "thumb gesture".
- Ignored while pinching and for a third of a second after. A tap does nothing behind a page or a sign. Check with `tools/dev/thumbs.cjs`.
- Seated it was hard at first: you turn with your body when standing, and a wall ahead left no way back. Pinching while pointing at yourself does not glide backwards on a Quest. The likely reason, not confirmed: the headset's pointing ray for a hand always aims roughly ahead of you, and a pinch with the palm facing you is kept for the headset's own menus ([Meta's page](https://developers.meta.com/horizon/documentation/web/webxr-hands/)).

**Selling the game: a paid game with a free preview**

Decided Dec 29 and 30, 2026, released Dec 30, 2026 (version f7s8): The Sunwell is the free preview, and the full game is $2.99, paid once, the same on the website and in the Meta app. Word it that way, never as a purchase inside a game: no nagging is the point. foxhollow.games always has the gate and real payments. The test site is open to all since Dec 31, 2026; there, as on a local copy, `?preview` asks for the gate, with test payments, a label and test buttons. Only those two are named as open (`PREVIEW` in `src/main.js`), so any other address has the gate. The installed Meta test app opens the test site and still has Meta's gate, so buying can be tested in it. `window.LIVE` in `index.html` tells the real site apart; there `?app`, `?caves`, `?pos`, `?look` and `?dark` do nothing. Family and friends get free codes for foxhollow.games.

- The Sunwell has two ways out, to the Cathedral and to Ocean's Edge. Each slows you to a stop where you can see what lies beyond, marked by a wreath of light. The drift circles inside The Sunwell until the caves are open.
- No nagging: the sign shows only at a way out and while you face it. "Not now", or turning back, puts it away; for the rest of the visit it then comes only when you swim right up to where you are stopped.
- **Website** (`src/shop.js`): one press on the sign leaves VR and opens Stripe's page, in the same tab. Afterwards the game opens unlocked, shows the code for the buyer's other devices (on the page, then once in VR), and one press returns to the same way out, in VR. Changing your mind brings you back there too, and the sign keeps quiet. "Use my phone" is the other way. The start screen has a Buy button. Buying gives a ten-digit code; family codes have six. A small service on foxhollow.games checks them, so no code may ever be written here. A right code brings back a pass, which that device keeps (`preview-open`) in place of the code. A bought code is kept beside it, so the buyer finds it under "My code" in the VR menu and on the start screen; a family code is not.
- The sign, the start page and the Buy panel all say, before paying, that this is for playing in the browser and the Meta app is separate. The Meta app's version says nothing of it.
- Coming back from the payment page brings the code after `#code=` in the address, or `#back` if nothing was paid; it is taken out at once.
- A code goes in at "Bought it, or have a code? Enter it here", on the sign and the start screen: a friend's free code, or a buyer's own after their browser was cleared. The game also asks the browser to keep its saved data (`navigator.storage.persist`), which helps when space runs low, not when someone clears it.
- The pass is shown to the service once per visit, in the background. Only a clear "blocked" ends the unlock, and never during a dive. If the service or the internet is down, an open game stays open, and a new code gets "try again later". The service allows only a few tries, so tests use a stand-in.
- Whoever played before anything was for sale keeps the whole game, with a thank-you: their pearls or creature book are already on the device the first time the sign's code runs (`preview-met` marks that time). The Meta app sets the mark too, so playing its free part doesn't open the website.
- The game posts to the service's `/pay` (`toStripe` in `src/shop.js`), which opens Stripe's page. The real site posts `from=live`, the test site `from=game`; the service keeps the second in Stripe's test mode (test card 4242 4242 4242 4242) and sends each buyer back to the right site. With `/code` and `/pass` the game says `where: live` or `web`, so test codes don't open the real game. **The service must know `from=live` and take live payments before this is released.**
- **Meta app** (`src/meta.js`, seen with `?app&preview`): Meta's own purchase, with no word of codes or the website, as its rules ask. What it remembers (`preview-open-meta`) is separate, because the app and the website may share saved data. Meta is asked for real only in the packaged app (`META.on`), on both sites; on the test site only for a Meta test user. The add-on is `whole-hollow`, and the package needs Meta's billing. `?app` in a tab keeps the pretend payment. The payment page is asked for over VR; if it doesn't open, the game leaves VR and offers it on the page, then goes back to the same spot. Each step is in the log as `meta:`. An add-on already owned opens the caves at the start.
- The caves themselves are public files, so this is a convenience, not a lock.
- For testing: the start screen says which version it is, a page left open loads a newer version when you come back to it, and "Test: close the caves again" appears once open.
- Check it with `tools/dev/preview.cjs`, which also makes sure there is no other way out, and `tools/dev/live-site.cjs`, which loads it as foxhollow.games and the test site do, with nothing leaving the computer.

## 7. Next

**Suggested**

- Stalactites: a wet, glistening stone surface
- New characters: an octopus first, then seahorses and a sea otter

**Pick up here (written Dec 27, 2026)**

Everything below can start in a fresh session. None of it needs Tripo credits.

1. **Ask first** how these fixes look in the headset: messages turned sideways, black triangles on coral, floating rocks, the replanted reef and rounder brain coral, animals passing through rock, rarer dolphins and mermaids, slower mermaids, the whale with two flippers. Also ask whether the reef still feels smooth.
2. **Crabs: old, new or both?** Each pool now has both designs. Once chosen, set `CRABS` in `src/scenery.js`, or keep the mix.
3. **Make the manta ride easy to find.** At present: find all 14 pearls, open the creature book (left stick click or the menu; B on a keyboard), press "Call a manta". The unlock message only says "A manta carries you around the Hollow. Open your book". Suggested:
   - When the 14th pearl is found, have a manta come to the diver by itself, wait close by, and let a touch start the ride. `buildRide` in `src/friends.js` draws the ride; `player.setDrift(true,true)` in `src/main.js` starts it.
   - Say in the message how to open the book, and that swimming ends the ride.
   - Consider a lower price than all 14 pearls, or a short first ride.
   - It must still refuse inside the hidden caves (`noDrift`). Check with `book`, `book-vr` and `caves-view`.
4. **The hand trail** (7 pearls) is fainter, and its message says it can be switched off. If it still annoys, start with it off: `life.trail` in `src/main.js`.
5. **Release the hidden caves**: everything is built and on the test site. Needs a try in the headset and the owner's word. See "Start here" in [docs/HIDDEN-CAVES.md](docs/HIDDEN-CAVES.md).

**Ideas for new areas (to discuss; nothing decided)**

- A beach to explore: swim along the shore, and come out onto the sand a little
- Places that inspire us: the Nā Pali Coast (Kauaʻi) and Kealakekua Bay, by the Captain Cook monument (Hawaiʻi). Names to be confirmed
- Stay close to the caves, which are the heart of the game. Sea caves could link the two

- **A hidden second cave system** (finished and on the test site, not released: see [docs/HIDDEN-CAVES.md](docs/HIDDEN-CAVES.md)). Among the crabs and tide pools of the Tide Garden, a diver who searches hard enough finds a small tunnel of water in the ground. Going through it leads into a second underwater cave system
- The same idea, a secret way through that rewards careful looking, could be used wherever it suits best; some places will be more suitable than others

**To find out**

- The frame rate at the reef on a Quest 3 (shown on the wrist display)
- Whether the new or the original crabs are preferred
- Whether the creature book is easy to read and point at, and the manta ride is comfortable
- Whether the anemones' movement and touch feel right in the headset

## 8. Change log

| Date | Change |
|---|---|
| Jan 2, 2027 | *Your look*: choose who you are, your outfit and the colors of skin, hair, eyes, fabric and tail in front of a mirror you can call anywhere under water; looking down, a mermaid sees her outfit (test site only). Checked in simulation, not yet in a headset |
| Jan 1, 2027 | Long hair over your own shoulders while you hold the mermaids' brush, to brush smooth anywhere (test site only). Checked in simulation, not yet in a headset |
| Jan 1, 2027 | You see yourself as a mermaid in the great mirror and can brush your hair smooth there (test site only). The mirror also shows the strings of pearls now, which were missing in it. Checked in simulation, not yet in a headset |
| Jan 1, 2027 | The temple courtyard (test site only): the Drowned Temple's opening leads up steps to a ring of columns, where a sundial turns day into evening and lanterns can be let go. Checked in simulation, not yet in a headset |
| Jan 1, 2027 | The mermaids' gifts can be used (test site only): hold the hairbrush, wear the pearl necklace and the starfish clip, switched in the book. Checked in simulation, not yet in a headset |
| Jan 1, 2027 | The mermaid tail, after the owner's headset try ("very nice"): it now streams out behind you, opposite to the way you move, and a mermaid swims 35% faster than a diver (test site only). Checked in simulation |
| Jan 1, 2027 | The crown in the treasure chest makes you a mermaid (test site only): take it, put it on, and look down at your own tail. Four colours in the creature book. Checked in simulation, not yet in a headset |
| Jan 1, 2027 | Mermaids' gifts (test site only): six things to find and keep in the Shell Grotto, and the book has pages: creatures, mermaids, lost ship. The octopus and the lantern's switch moved from the book's head to the ship's page |
| Jan 1, 2027 | The great tree (test site only): the hanging roots glow as you come near and are easier to touch, signs say what to do and count the groups, and the water's edge stops you from slipping in |
| Jan 1, 2027 | The dolphin friend no longer swims through the walls of the Shell Grotto: it waits by the ring of shells and joins you again outside |
| Dec 31, 2026 | Released as version 2763: playing with just your hands and its tips, and nothing else. The release before it was kuu6 |
| Dec 31, 2026 | A tip for someone who puts the controllers down: hands work best standing up, turning your body to turn around |
| Dec 31, 2026 | Released as version kuu6: the buzz for each arm stroke and its how-to, and nothing else. The release before it was iavi |
| Dec 31, 2026 | With bare hands, swipe a thumb along the index finger to turn and tap it to drift; the Controls page shows the hand gestures |
| Dec 31, 2026 | The Shell Grotto (test site only): a room of the mermaids' own, where one combs her hair at a mirror. The owner tried it in a headset on Jan 1, 2027: it looked good and seemed smooth |
| Dec 31, 2026 | The great tree (test site only): the Cathedral's larger opening leads up to a clearing where you can walk, and touching the hanging roots opens lantern flowers. Checked in simulation, not yet in a headset |
| Dec 31, 2026 | Arm strokes with the controllers are the main way to swim by hand: a small buzz for each pull, and a one-line how-to. The bare-hand trial is set aside |
| Dec 31, 2026 | Released as version iavi: the new menu inside the game, and nothing else. The release before it was i97v |
| Dec 31, 2026 | The menu inside the game: torch and drift switches, go to a place you have visited, and in the free preview "Get the full game". Sound, turning and reset are under Settings. The wrist display names no buttons to bare hands. |
| Jan 1, 2027 | Hidden caves (test site only): the lost ship's three lamps have gone out, and the captain's lantern lights them again; with all three the ship wakes, and her glow leads to a golden key, which opens a treasure chest beside her |
| Dec 31, 2026 | Hidden caves, Quest 2: a finer table of what can be seen from where (`caves-lite-see.dat`), so about a quarter less is drawn than with the coarse one. Measured in simulation |
| Dec 31, 2026 | Hidden caves (test site only, now always there): five golden pearls light the captain's lantern, which can then be carried and shines all round; the octopus changes colour when touched and has a place in the book; fish and jellyfish around the ship; the grotto's water glows where a hand stirs it |
| Dec 31, 2026 | A player saw no mermaid in 23 minutes: they came on time, but under the diver along a fixed road, and were easily missed. Now each crosses in front of you, comes again soon if you never really saw her, and her siren song is a little louder. The timing is unchanged |
| Dec 31, 2026 | Hidden caves (test site only): the pool that leads down is hidden. It looks like any other pool, with light in its cracks, bubbles, a low note and crabs looking in; a touch opens it, for good |
| Dec 31, 2026 | Crystals have depth: milky inside, clear at the edges, glowing gold from the root, with blunter points. NOT released |
| Dec 31, 2026 | Released as version i97v: solid crystals and temple stones, and nothing else. Their new look is not in it |
| Dec 31, 2026 | Crystals and the temple's stones are solid: the diver slides along them, as along rock. Animals are not, on purpose. |
| Dec 31, 2026 | The test site is open: no gate, no code, and a list of new things to try with a button for each (hidden caves, pirate ship, calling a mermaid, testing the buying). foxhollow.games and the Meta app keep their gate. NOT released |
| Dec 31, 2026 | Released as version oi1u: Reset in the menu inside the game, and nothing else |
| Dec 31, 2026 | Reset in the menu inside the game, in the browser and in the Meta app: hide the pearls again, or start completely over (pearls, creature book and treasures). What was bought always stays |
| Dec 31, 2026 | Trial, only at `?hands`: swim with your bare hands by pushing the water with open palms |
| Dec 31, 2026 | Released as version 29dg: the code button and the words around it fit a free code as well as a bought one |
| Dec 31, 2026 | Released to foxhollow.games as version sgbw: the four new mermaids, with their siren song and an occasional wink. The release before it was jjd4 |
| Dec 31, 2026 | Now and then a mermaid winks at you as she glances |
| Dec 31, 2026 | A third and a fourth new mermaid: one with pale gold hair and pearls, one with dark curls and a sunset tail. The creature book has 18 animals again |
| Dec 30, 2026 | The two new mermaids replace the four old ones for everyone, with the siren song; new pictures and names in the creature book, which now has 16 animals; credit for Rain on the start page and the Controls page |
| Dec 30, 2026 | Trial, only at `?newmermaid`: a press of the right stick (N on a computer) calls the next mermaid, for looking at them without a wait. There the turning style is switched in the menu only |
| Dec 30, 2026 | Mermaids are rarer (owner's choice): the first after 3 to 5 minutes, then 10 to 15 minutes apart |
| Dec 30, 2026 | Trial, only at `?newmermaid`: the mermaids look around as they swim and glance at you once, instead of staring; their eyes stay inside the lids (the white used to spill onto the cheek); a quiet, mysterious siren song in place of the harp |
| Dec 30, 2026 | Trial, only at `?newmermaid`: the dark-haired mermaid has a new face, smile, top and tail too; the copper-haired one has no creases beside her mouth, and both have sharper eyes |
| Dec 30, 2026 | Trial, only at `?newmermaid`: the copper-haired mermaid has a new face made from a picture, a wide real smile, waved hair, a petal top, a slimmer tail and a thin, see-through fin |
| Dec 30, 2026 | The trial mermaids keep a calm closed mouth for now (`SMILE` in `faces.js`): the owner wants a wide smile that looks real, and the first one with teeth looked a little creepy |
| Dec 30, 2026 | Trial, only at `?newmermaid`: a second new mermaid, dark-haired and blue-eyed, takes turns with the copper-haired one |
| Dec 30, 2026 | The trial mermaid reworked after the owner's notes: softer face, subtle closed smile, streaming hair, bare arms, harp music as she passes |
| Dec 30, 2026 | Trial, only at `?newmermaid`: a new copper-haired mermaid whose face really moves, made from Blender Studio's Rain. Replaces the earlier trial that bent painted faces |
| Dec 30, 2026 | Released as version jjd4: a phone goes back to the touch view after paying, not into VR, and no longer offers Enter VR: Android says yes to VR on any phone |
| Dec 30, 2026 | Released to foxhollow.games as version f7s8: the free preview and real payments start there |
| Dec 30, 2026 | The sign keeps clear margins with the wider letters of the headset: a line too wide for it is drawn smaller |
| Dec 30, 2026 | A paid game with a free preview, on foxhollow.games and on the test site, and worded that way. The sign is quieter after "Not now" |
| Dec 30, 2026 | The start page: no sign left behind it after VR, the turtle as the browser's icon, and the same words as the sign, including that the Meta app is separate |
| Dec 30, 2026 | The creature book adds only what you have really seen: silver fish no longer count as the silver mermaid, and schools count by their fish. The preview's sign follows you on a soft spring, without jolts |
| Dec 29, 2026 | The packaged app on the test site asks Meta for the real purchase, to be tried with a Meta test user |
| Dec 29, 2026 | Buyers see their code in VR too, and find it later under "My code" in the menu and on the start screen |
| Dec 29, 2026 | "Already bought? Enter your code" on the sign and the start screen, and the browser is asked to keep the saved data |
| Dec 29, 2026 | The Quest browser no longer counts as the Meta app, so the website's sign and Enter VR show there |
| Dec 29, 2026 | The preview: one press on the sign to Stripe's page, and one press back into VR at the same spot |
| Dec 29, 2026 | Phones and tablets: a thumb pad to swim, drag to look, buttons, a way back to the start page, and the lighter version (`?full` for the other) |
| Dec 29, 2026 | The preview's Unlock button leads to the payment page, in test mode; people who played before keep the whole game |
| Dec 29, 2026 | The preview has two signs: the website's, with a panel to buy or enter a code on any device, and the Meta app's. Payments are pretend ones |
| Dec 29, 2026 | The preview's family code has six digits and is checked by a service, no longer in the game |
| Dec 29, 2026 | The preview's button outlines and code beads are sent to the headset before the dive, not when first shown |
| Dec 29, 2026 | A try-out of a free preview, only with `?preview` on the test site: The Sunwell is free to swim, with a sign at its two ways out, a pretend $2.99 button and a family code. The normal game is unchanged |
| Dec 29, 2026 | Rule: nothing near the diver may change at once; far off, in the haze, is fine. Fish now come and go only beyond about 12 m (clownfish 8 m) and shrink away one by one; sunbeams and specks fade when the detail level changes, and Quest 2 keeps all its grass; turtles change shape at 28 m. The Enter VR button waits until everything has been drawn once: going in sooner sent the rest to the headset during the dive, each piece with a hitch. A frame over 25 ms is noted in the running notes with what was new in it |
| Dec 29, 2026 | Quest 2: rock and sea fans no longer change shape as you swim up to them either. Rock has one lighter shape written into the cave files by `far-shapes.mjs` (about a third of the triangles, never more than 20 cm off, and about 3.5 MB less to download); large animals change shape only much further off; sea fans and grass go in larger blocks, for about a tenth fewer draws; and what the rock hides is skipped far more exactly (`*-lite-see.dat`, made by `see-lite.cjs`) |
| Dec 29, 2026 | Quest 2: corals no longer change shape as you swim up to them, which was jarring in a headset. Each kind has one shape at every distance (`reef-*-one.dat`), replacing the close-up, middle and simplest copies, and none is left out at the lightest detail level |
| Dec 28, 2026 | Quest 2: lighter coral between the Sunwell and Ocean's Edge (`QUIET` in `src/scenery.js`), from laps in a headset; about half as many triangles in that view. Distant rock and large animals have simpler shapes (`*-lite-far.dat`), and corals are drawn in full only within about 4.5 m |
| Dec 28, 2026 | The installed app drew everything twice, for the headset and for the page behind it, which made it jerky at a shown 120 frames per second. What is drawn now goes through `draw` in `src/app.js`; never call `renderer.setAnimationLoop` during VR |
| Dec 28, 2026 | From a full lap on Quest 2: plants no longer grow up as you approach (each is drawn as far as its size can be seen, `REACH` in `src/scenery.js`); a third, simpler coral shape from about 8 m (`reef-*-low.dat`, made by `coral-far.mjs`) and smaller coral blocks, about a fifth fewer triangles at the heaviest place; a change of detail moves the edge of sight slowly; `tools/dev/load-lite.cjs` counts triangles |
| Dec 28, 2026 | A four-character version, printed by `npm run stamp`, shows on the start screen, on the Controls page of the menu inside the game and in the notes |
| Dec 28, 2026 | The first mermaid is loaded before the dive and each later one is handed to the headset while nobody is about, so she no longer arrives with a hitch; detail recovers a little sooner |
| Dec 28, 2026 | The sound keeps a tenth of a second in hand, against crackling when the headset is busy, as when recording video |
| Dec 28, 2026 | No more hitch on entering a place: the start screen prepares the whole game ahead (`prepare` in `src/main.js`), as the app's lobby does, now including the rock itself, and the place names are painted before the dive |
| Dec 28, 2026 | The glyphs on the temple's ring gate lie on the stone and show whole; before, bits of them hung in front of it as pale triangles |
| Dec 28, 2026 | The music fades out and stops behind the Meta menu, after leaving VR and while the page is hidden, instead of crackling on; it fades back in on return |
| Dec 28, 2026 | A late frame while swimming: which rock each thing stands near is worked out once, not at every few metres; crabs, starfish and anemones shrink away before they are left out |
| Dec 28, 2026 | The notes say whether the headset allows bare hands, and when it hands over to them |
| Dec 28, 2026 | From a Quest 2 test: pointing at the menu no longer repaints it, the wrist display repaints only while in view, detail comes back when the headset keeps pace, crabs, starfish and anemones are drawn only nearby on Quest 2; the notes say how the menu was opened, the slowest game work and how many panels were repainted |
| Dec 28, 2026 | Jitter close to animals: movement keeps true time when frames are late (it ran slow and uneven before); the frame rate on the wrist display is the real one (it could show 72 at 60); detail steps down at half as many missed frames; on Quest 2 a school shows fewer fish the further off it is; the wrist display repaints only when something on it changes |
| Dec 28, 2026 | For the Quest store: a redesigned begin menu; a menu inside the game; smoother on Quest 2 (everything prepared before the dive, nearest things drawn first, a fifth and lighter detail level, less shown behind the Meta menu); running notes on speed and place, kept on the headset |
| Dec 28, 2026 | Prepared for the Quest store: the packaged app opens straight into VR with a lobby; the game pauses behind the Meta menu and when the headset is off; recentring no longer moves the diver; app manifest and icons added |
| Dec 28, 2026 | The page names foxhollow.games as its main address and has a picture and text for shared links; the start screen links to Foxhollow Games |
| Dec 28, 2026 | Released on foxhollow.games from the `release` branch; `main` is now the test site. The game itself is unchanged |
| Dec 27, 2026 | From players' feedback: the whale has two flippers instead of three, in the game and in the creature book; mermaids swim about 40% slower |
| Dec 27, 2026 | Reef replanted by light, slope and current; brain coral made smooth and round; about 100 rocks that floated in open water removed; old and new crabs side by side in the pools |
| Dec 27, 2026 | Messages always face you; no more black triangles on coral, with better far shapes; whale, turtle, manta, dolphins and clownfish kept clear of rock and temple; dolphins and mermaids made rarer; fainter hand trail |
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
