# Brand icons

`draw.py` draws the project icons in [brand/icons/](../../brand/icons) from the strokes in [drawings/](drawings), in the uneven line of the moon. The moon itself comes from [systems/self/brand/](../../systems/self/brand), so it has no file here.

```sh
pip install -r tools/brand-icons/requirements.txt
python tools/brand-icons/draw.py rewind
```

It writes `brand/icons/rewind.svg`. Without a name it writes every icon, and with `--check` it writes nothing and fails when an SVG differs from its drawing.

## A drawing

One JSON file per icon, on a 48 by 48 grid:

- **`label`** names the subject, for assistive technology.
- **`background`** is `{ "shape": "slab" }` for a system, or `{ "shape": "pebble", "seed": 23 }` for a project. Each seed gives another pebble. `stretch` makes it wider or taller, `corners` rounder or squarer, and `unevenness` more or less regular. `lean` says how far the drawing follows the pebble's middle, from 0 to 1.
- **`seed`** decides how the line wobbles.
- **`scale`** makes the drawing larger or smaller. Its lines scale with it.
- **`marks`** are drawn in order. `{ "line": "M8 41C…", "width": 3, "roughness": 0.3 }` is an SVG path with one stroke, and `{ "dot": [22, 18, 2.7] }` is a filled dot at x, y with a radius.

The rules for a new icon, such as its line width and spacing, are in the [agent guidelines](https://hazylua.dev/agents/), under "Drawing an icon".

The saved icons and the full mockingbirds in [brand/icons/](../../brand/icons) have no drawing here, only their SVG.
