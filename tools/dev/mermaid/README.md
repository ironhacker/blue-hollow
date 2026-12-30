# Making a mermaid with a moving face

Her face comes from **Rain**, (c) Blender Foundation, studio.blender.org, CC BY 4.0. The credit must be visible wherever the game is published.

1. Copy these files to `/tmp/mw`, and unpack Rain (studio.blender.org/characters/rain) to `/tmp/rain/x`, with a link to its `maps` folder at `/tmp/mw/maps`. Install Blender as a Python module: `pip install bpy`.
2. `python3 -I bake2.py` poses Rain's face and stores each expression.
3. `python3 -I char.py coral 800 e0,e1,b0` draws pictures in `/tmp/mw/out`: `e0` to `e7` are expressions, `b0` to `b2` the whole figure. Names: `coral` (copper hair), `tide` (dark straight hair), and the first looks `sun` and `moon` (`calm,smile`).
4. `python3 -I char.py coral 480 export` (or `tide`) writes the light version for the game to `/tmp/mw/game`: one mesh, one picture. Copy it to `assets/`.
5. `node tools/dev/mermaid-face.cjs <folder> lite .02` photographs her in the game.
