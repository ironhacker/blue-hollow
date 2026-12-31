# Making a mermaid with a moving face

Her face comes from **Rain**, (c) Blender Foundation, studio.blender.org, CC BY 4.0. The credit must be visible wherever the game is published.

1. Copy these files to `/tmp/mw`, and unpack Rain (studio.blender.org/characters/rain) to `/tmp/rain/x`, with a link to its `maps` folder at `/tmp/mw/maps`. Install Blender as a Python module: `pip install bpy scipy`.
2. `python3 -I bake2.py`, then `python3 -I bake3.py`, pose Rain's face and store each expression; `bake3.py` holds the wide smile, `grin1`.
3. `python3 -I char.py coral 800 e0,e1,b0` draws pictures in `/tmp/mw/out`: `e0` to `e7` are expressions, `b0` to `b2` the whole figure. Names: `coral` (copper hair), `tide` (dark straight hair), and the first looks `sun` and `moon` (`calm,smile`).
4. `python3 -I char.py coral 480 export` (with `SMILE=grin1` in front) writes the light version for the game to `/tmp/mw/game`: one mesh, one picture. Copy it to `assets/`.
5. `node tools/dev/mermaid-face.cjs <folder> lite .02` photographs her in the game.

**A face from a picture.** The copper-haired one's face is fitted to `front.webp`, a front view of a smiling face made for this game (save it as `/tmp/mw/front.png`). `fit.py` holds pairs of places, on her smiling face and in the picture. It moves her whole face, in every expression, until they meet, then paints her skin, brows, lashes and lips from the picture. For another mermaid: make a front view, mark the same places, and paint a small hair picture like `hairpic.png`.

`tide` in `assets/` is still from the version before this. A new export of her stores positions for a size of 1.5, so give her the same `form` as `copper` in `HER` (`src/faces.js`), and her tail needs the longer shape too.
