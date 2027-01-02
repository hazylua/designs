# Room drawings

`draw.py` draws every line of SELF's Room styling and writes them to [systems/self/drawings/room.json](../../systems/self/drawings/room.json): a sidebar's edge and its shadow, the divider, the five focus boxes, the frame and the marks of an index page, and the four drawings under its places.

```sh
pip install -r tools/room-drawings/requirements.txt
python tools/room-drawings/draw.py
```

With `--check` it writes nothing and fails when the file differs from what it draws.

Each line is laid out with a ruler and then drawn by a pen that strays about half a pixel (`DRIFT`) and swells by up to a fifth. Keep it that subtle: Room is meant to be noticed on a second look. The seeds are fixed, so the same file comes out every time; a new seed gives another take of the same line.

The four sidebar drawings start at y = 0, where a sidebar's list of places ends. Their trunk also runs up beside the places. A focus box is four strokes, each stretched along its own side only, so a box of any size keeps a line 2 px wide. `FOCUS_BOXES` gives, for each stroke, how far its two ends sit off the side, how far it bows, and where it starts and stops past the corners.

After a change, run `node systems/self/impl/html-css-js/tools/generate.mjs --write` and look at the index frame in both modes.
