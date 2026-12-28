import json
import math
import random
import sys
from pathlib import Path

from shapely.affinity import scale, translate
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
from svgelements import Line, Move
from svgelements import Path as SvgPath

CENTER = 24
BACKGROUND_SIZE = 43.2
DRAWING_SCALE = 0.87
POINT_SPACING = 0.35
SLAB = [
    (4.2, 3.4), (20, 2.3), (33, 3.3), (45.2, 2.6), (44.2, 15), (45.6, 29),
    (44.6, 44.8), (30, 45.4), (17, 44.3), (3.2, 45.6), (2.4, 31), (3.4, 17),
]
STYLE = (
    "<style>.ground{fill:#000}.line{fill:#fff}"
    "@media (prefers-color-scheme:dark){.ground{fill:#fff}.line{fill:#000}}</style>"
)


def wobble(rng, waves):
    phased = [(frequency, amount, rng.uniform(0, 6.283)) for frequency, amount in waves]
    return lambda t: sum(amount * math.sin(frequency * t + phase) for frequency, amount, phase in phased)


def inward(value):
    return CENTER + (value - CENTER) * DRAWING_SCALE


def hand_drawn_line(path, width, roughness, rng):
    points = []
    for segment in SvgPath(path):
        if isinstance(segment, Move):
            continue
        length = abs(segment.end - segment.start) if isinstance(segment, Line) else segment.length(error=1e-3)
        steps = max(2, int(length / POINT_SPACING))
        points += [segment.point(i / steps) for i in range(steps)]
        end = segment.end
    points = [(inward(p.x), inward(p.y)) for p in [*points, end]]

    travelled = [0]
    for a, b in zip(points, points[1:]):
        travelled.append(travelled[-1] + math.dist(a, b))

    drift = [(0.16, roughness), (0.31, roughness * 0.5), (0.7, roughness * 0.18)]
    shift_x, shift_y = wobble(rng, drift), wobble(rng, drift)
    pressure = wobble(rng, [(0.13, 0.10), (0.34, 0.07), (0.8, 0.03)])
    tips = [
        Point(x + shift_x(t), y + shift_y(t)).buffer(width / 2 * (1 + pressure(t)), 16)
        for (x, y), t in zip(points, travelled)
    ]
    return unary_union([unary_union([a, b]).convex_hull for a, b in zip(tips, tips[1:])])


def hand_drawn_dot(x, y, radius, rng):
    edge = wobble(rng, [(2, 0.06), (3, 0.05), (5, 0.015)])
    angles = [i * 2 * math.pi / 60 for i in range(60)]
    return Polygon([
        (inward(x) + radius * (1 + edge(t)) * math.cos(t), inward(y) + radius * (1 + edge(t)) * math.sin(t))
        for t in angles
    ])


def smooth_outline(points):
    count = len(points)
    path = f"M{points[0][0]:.2f} {points[0][1]:.2f}"
    for i in range(count):
        a, b, c, d = points[i - 1], points[i], points[(i + 1) % count], points[(i + 2) % count]
        controls = (
            b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6,
            c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6,
            c[0], c[1],
        )
        path += "C" + " ".join(f"{v:.2f}" for v in controls)
    return path + "Z"


def pebble(seed, stretch=(1, 1), corners=2.6, unevenness=0.03):
    edge = wobble(random.Random(seed), [(2, unevenness), (3, 0.034), (4, 0.022), (5, 0.016), (7, 0.006)])
    points = []
    for i in range(48):
        t = 2 * math.pi * i / 48
        x, y = math.cos(t), math.sin(t)
        radius = (1 + edge(t)) / (abs(x) ** corners + abs(y) ** corners) ** (1 / corners)
        points.append((radius * x * stretch[0], radius * y * stretch[1]))
    left, top, right, bottom = Polygon(points).bounds
    size = BACKGROUND_SIZE / max(right - left, bottom - top)
    points = [
        (CENTER + (x - (left + right) / 2) * size, CENTER + (y - (top + bottom) / 2) * size) for x, y in points
    ]
    middle = Polygon(points).centroid
    return smooth_outline(points), (middle.x, middle.y)


def slab():
    return "M" + "L".join(f"{x} {y}" for x, y in SLAB) + "Z", (CENTER, CENTER)


def filled_path(shape):
    def ring(coordinates):
        return "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in list(coordinates)[:-1]) + "Z"

    shape = shape.simplify(0.02)
    pieces = getattr(shape, "geoms", [shape])
    return "".join(ring(p.exterior.coords) + "".join(ring(hole.coords) for hole in p.interiors) for p in pieces)


def draw(icon):
    background = dict(icon["background"])
    kind = background.pop("shape")
    lean = background.pop("lean", 0.5)
    ground, middle = slab() if kind == "slab" else pebble(**background)

    rng = random.Random(icon["seed"])
    marks = [
        hand_drawn_dot(*mark["dot"], rng)
        if "dot" in mark
        else hand_drawn_line(mark["line"], mark.get("width", 3), mark.get("roughness", 0.3), rng)
        for mark in icon["marks"]
    ]
    size = icon.get("scale", 1)
    drawing = scale(unary_union(marks), size, size, origin=(CENTER, CENTER))
    left, top, right, bottom = drawing.bounds
    x, y = (m * lean + CENTER * (1 - lean) for m in middle)
    drawing = translate(drawing, x - (left + right) / 2, y - (top + bottom) / 2)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" role="img" aria-label="{icon["label"]}">'
        f'{STYLE}<path class="ground" d="{ground}"/><path class="line" d="{filled_path(drawing)}"/></svg>\n'
    )


def main(arguments):
    here = Path(__file__).resolve().parent
    icons = here.parent.parent / "brand" / "icons"
    checking = "--check" in arguments
    names = [a for a in arguments if a != "--check"] or sorted(p.stem for p in (here / "drawings").glob("*.json"))
    outdated = []
    for name in names:
        svg = draw(json.loads((here / "drawings" / f"{name}.json").read_text(encoding="utf-8")))
        target = icons / f"{name}.svg"
        if not checking:
            target.write_text(svg, encoding="utf-8")
        elif not target.exists() or target.read_text(encoding="utf-8") != svg:
            outdated.append(name)
    if outdated:
        sys.exit(f"brand/icons differs from its drawing: {', '.join(outdated)}")


if __name__ == "__main__":
    main(sys.argv[1:])
