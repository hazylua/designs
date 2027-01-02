"""python draw.py [--check]: writes systems/self/drawings/room.json, every line of SELF's Room styling.

Each line is laid out with a ruler and then drawn by a slightly unsteady pen: it strays by about half a pixel and
gets a little thicker and thinner along the way. The seeds are fixed, so the same file comes out every time.
"""
import json
import math
import random
import sys
from pathlib import Path

from shapely.affinity import translate
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

OUT = Path(__file__).resolve().parents[2] / "systems/self/drawings/room.json"
WIDTH = 1.15
DRIFT = 0.42
POINT_SPACING = 1.1

TRUNK_X = 32
TRUNK_TOP_BESIDE_PLACES = -640
BOTTOM = 2000
KEPT_UNDER_PLACES = 1400


def wobble(rng, waves):
    phased = [(frequency, amount, rng.uniform(0, math.tau)) for frequency, amount in waves]
    return lambda t: sum(amount * math.sin(frequency * t + phase) for frequency, amount, phase in phased)


def pen_line(rng, points, width=WIDTH, drift=DRIFT):
    path = []
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        steps = max(2, int(math.dist((x0, y0), (x1, y1)) / POINT_SPACING))
        path += [(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps) for i in range(steps)]
    path.append(points[-1])
    travelled = [0]
    for a, b in zip(path, path[1:]):
        travelled.append(travelled[-1] + math.dist(a, b))
    waves = [(0.05, drift), (0.11, drift * 0.55), (0.27, drift * 0.2)]
    shift_x, shift_y = wobble(rng, waves), wobble(rng, waves)
    pressure = wobble(rng, [(0.05, 0.14), (0.13, 0.1), (0.3, 0.05)])
    tips = [Point(x + shift_x(t), y + shift_y(t)).buffer(width / 2 * (1 + pressure(t)), 5) for (x, y), t in zip(path, travelled)]
    return unary_union([unary_union([a, b]).convex_hull for a, b in zip(tips, tips[1:])])


def curve(start, control, end, steps=40):
    t = [i / steps for i in range(steps + 1)]
    return [tuple((1 - u) ** 2 * a + 2 * u * (1 - u) * b + u * u * c for a, b, c in zip(start, control, end)) for u in t]


def svg_path(*shapes, tolerance=0.06, decimals=1):
    shape = unary_union(shapes).intersection(box(-50, TRUNK_TOP_BESIDE_PLACES, 300, KEPT_UNDER_PLACES)).simplify(tolerance)
    ring = lambda points: "M" + "L".join(f"{x:.{decimals}f} {y:.{decimals}f}" for x, y in list(points)[:-1]) + "Z"
    polygons = [p for p in getattr(shape, "geoms", [shape]) if p.area > 0.2]
    return "".join(ring(p.exterior.coords) + "".join(ring(h.coords) for h in p.interiors) for p in polygons)


def fine_path(*shapes):
    return svg_path(*shapes, tolerance=0.02, decimals=2)


class Pen:
    """Draws on a pixel grid: a line at x covers the pixel x to x + 1."""

    def __init__(self, seed, drift=DRIFT):
        self.rng = random.Random(seed)
        self.drift = drift

    def off(self, amount):
        return self.rng.uniform(-amount, amount)

    def line(self, x0, y0, x1, y1, width=WIDTH):
        return pen_line(self.rng, [(x0 + 0.5, y0 + 0.5), (x1 + 0.5, y1 + 0.5)], width, self.drift)

    def corners(self, x, y, half):
        reach = half + 0.5
        return [(x + 0.5 + sx * reach + self.off(self.drift), y + 0.5 + sy * reach + self.off(self.drift)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

    def square(self, x, y, half=2):
        return Polygon(self.corners(x, y, half)).buffer(0.35)

    def open_square(self, x, y, half=4):
        corners = self.corners(x, y, half - 0.5)
        return unary_union([pen_line(self.rng, [a, b], WIDTH, self.drift) for a, b in zip(corners, corners[1:] + corners[:1])])

    def disc(self, x, y, radius):
        edge = wobble(self.rng, [(2, self.drift * 0.5), (3, self.drift * 0.4), (5, self.drift * 0.25)])
        angles = [i * math.tau / 72 for i in range(72)]
        return Polygon([(x + 0.5 + (radius + edge(a)) * math.cos(a), y + 0.5 + (radius + edge(a)) * math.sin(a)) for a in angles])

    def circle(self, x, y, radius, width=1.3):
        disc = self.disc(x, y, radius)
        return disc.difference(disc.buffer(-width - 0.12))

    def hatch(self, x0, y0, x1, y1, gap=6):
        width, height = x1 - x0, y1 - y0
        lines = []
        for i in range(1, int((height + width) // gap) + 1):
            c = i * gap + self.off(0.8)
            left, right = max(0, c - height), min(width, c)
            if right - left > 3:
                start, stop = left + self.rng.uniform(0.3, 1.6), right - self.rng.uniform(0.3, 1.6)
                lines.append(pen_line(self.rng, [(x0 + start, y0 + c - left - 0.9), (x0 + stop, y0 + c - right + 0.9)], 1, self.drift))
        return unary_union(lines).intersection(box(x0, y0, x1, y1))


def trunk(pen):
    return pen.line(TRUNK_X, TRUNK_TOP_BESIDE_PLACES, TRUNK_X, BOTTOM)


def square_corners():
    """Lines that branch off at right angles. A branch ends in an open square."""
    pen = Pen(51)
    lines = [trunk(pen)]
    branches = [
        (32, 72, 32, 1160), (72, 112, 96, 280), (72, 112, 360, 1064), (112, 152, 424, 616), (112, 152, 696, 1256),
        (152, 192, 760, 936), (32, 52, 560, 816), (32, 72, 1288, BOTTOM), (72, 112, 1384, 1672), (112, 152, 1448, 1544), (72, 112, 1768, BOTTOM),
    ]
    for start, x, y, end in branches:
        lines += [pen.line(start, y, x, y), pen.line(x, y, x, end)]
        if end < BOTTOM:
            lines.append(pen.open_square(x, end + 4))
    beads = {
        32: [160, 320, 480, 680, 880, 1008, 1200, 1400, 1600, 1840], 72: [192, 288, 520, 720, 960, 1360, 1560, 1720, 1900],
        112: [176, 560, 840, 992, 1480, 1600, 1880], 152: [520, 872, 1100, 1500], 52: [680],
    }
    lines += [pen.square(x, y) for x, ys in beads.items() for y in ys]
    return lines, []


def hatched_strips():
    """Strips of hatching between long lines that run on a little past where they cross."""
    pen = Pen(52)
    lines = [trunk(pen), pen.line(56, 24, 56, BOTTOM), pen.line(184, 256, 184, BOTTOM), pen.line(208, 256, 208, BOTTOM)]
    bands = [(40, 20, 240), (280, 20, 240), (304, 44, 240), (624, 20, 220), (904, 20, 240), (928, 44, 240), (1248, 20, 220), (1528, 20, 240), (1552, 44, 240)]
    lines += [pen.line(a, y, b, y) for y, a, b in bands]
    strips = [
        (33, 41, 56, 280), (57, 281, 240, 304), (185, 305, 208, 624), (33, 625, 56, 904), (57, 905, 240, 928), (185, 929, 208, 1248),
        (33, 1249, 56, 1528), (57, 1529, 240, 1552), (185, 1553, 208, BOTTOM),
    ]
    return lines, [pen.hatch(*strip) for strip in strips]


def ruler():
    """A scale with a short mark every 8 and a longer one every 40, and a few measurements taken off it."""
    pen = Pen(53)
    lines, faint = [trunk(pen)], []
    spans = [(112, 352, 120), (272, 752, 168), (512, 672, 96), (832, 992, 136), (1112, 1432, 120), (1272, 1752, 168), (1552, 1672, 96)]
    measured = {y for a, b, _ in spans for y in (a, b)}
    for i, y in enumerate(range(32, BOTTOM, 8)):
        if y not in measured:
            (faint if i % 5 else lines).append(pen.line(33, y, 33 + (20 if i % 10 == 0 else 13 if i % 5 == 0 else 7), y))
    for a, b, x in spans:
        lines += [pen.line(33, a, x + 9, a), pen.line(33, b, x + 9, b), pen.line(x, a, x, b)]
        for y in (a, b):
            lines.append(pen_line(pen.rng, [(x - 3.1 + pen.off(0.5), y + 4.1), (x + 4.1 + pen.off(0.5), y - 3.1)], WIDTH, DRIFT))
    return lines, faint


def grid_of_crosses():
    """Small crosses on an even grid, and one line that goes from cross to cross."""
    pen = Pen(54)
    faint = [stroke for x in range(32, 225, 32) for y in range(48, BOTTOM, 32) for stroke in (pen.line(x - 3, y, x + 3, y), pen.line(x, y - 3, x, y + 3))]
    turns = [
        (32, 80), (96, 80), (96, 176), (192, 176), (192, 304), (128, 304), (128, 432), (64, 432), (64, 528), (160, 528), (160, 688), (224, 688),
        (224, 784), (96, 784), (96, 912), (160, 912), (160, 1136), (64, 1136), (64, 1296), (192, 1296), (192, 1456), (128, 1456), (128, 1712), (224, 1712),
    ]
    points = [(32, TRUNK_TOP_BESIDE_PLACES), *turns, (224, BOTTOM)]
    lines = [pen.line(*a, *b) for a, b in zip(points, points[1:])] + [pen.square(x, y) for x, y in turns]
    return lines, faint


FOCUS_BOXES = [
    [(-0.6, 0.7, 0.5, -1, 1.6), (0.6, -0.4, 0.5, -2, 3.5), (0.9, -0.2, -0.6, -1.2, 0.6), (-0.5, 0.6, -0.4, -3, 4)],
    [(0.9, -0.9, -0.5, 0.4, 0.8), (-0.7, 0.6, 0.7, -3.5, 1), (-0.8, 0.9, 0.5, 0.5, 2), (0.8, -0.6, 0.5, 0, 4)],
    [(0.2, 1.1, 0.9, -1.8, 0.2), (0.9, 0.1, -0.6, 1, 3), (-0.3, -1, -0.9, -0.4, 1.4), (-0.9, -0.1, 0.7, -4, 2)],
    [(-1, 0.1, -0.6, -0.3, 2.2), (-0.2, 1, -0.7, -3, 2), (0.3, 0.8, 0.8, -2, 0.3), (0.3, -1, 0.6, 1, 3)],
    [(0.7, 0.3, -0.9, -1.4, 0.9), (0.4, -0.9, 0.8, -1, 4), (1, -0.6, 0.4, 0.2, 1.9), (-0.3, 0.9, -0.8, -3.5, 0)],
]
CHAIN_WIDTH = 12
CHAIN_MIDDLE = CHAIN_WIDTH / 2
BEAD_RADIUS = 1.9
BEAD_PITCH = 8.2
BEADS_DRAWN = 10
LAST_BEAD_ABOVE_END = 3.1
WIRE = 0.75


THREADS = 5
THREADS_ACROSS = 3.8
THREADS_FLARE = 1.68


class ChainPen:
    """Draws the small parts of a pull chain, where half a pixel would look like a lump: it strays a tenth of one."""

    def __init__(self, seed):
        self.rng = random.Random(seed)

    def bead(self, y, radius):
        edge = wobble(self.rng, [(2, 0.05), (3, 0.035), (5, 0.02)])
        x, y = CHAIN_MIDDLE + self.rng.uniform(-0.1, 0.1), y + self.rng.uniform(-0.1, 0.1)
        radius *= self.rng.uniform(0.95, 1.05)
        angles = [i * math.tau / 40 for i in range(40)]
        return Polygon([(x + (radius + edge(a)) * math.cos(a), y + (radius + edge(a)) * math.sin(a)) for a in angles])

    def wire(self, top, bottom):
        half = WIRE / 2
        return box(CHAIN_MIDDLE - half, top, CHAIN_MIDDLE + half, bottom)

    def turned(self, *right_edge):
        """A part as a lathe would make it, from its right edge, top to bottom, as (distance from the middle, y)."""
        off = lambda: self.rng.uniform(-0.09, 0.09)
        right = [(CHAIN_MIDDLE + x + off(), y + off()) for x, y in right_edge]
        left = [(CHAIN_MIDDLE - x + off(), y + off()) for x, y in reversed(right_edge)]
        return Polygon(right + left).buffer(0.35)


def chain_beads():
    pen = ChainPen(91)
    height = BEAD_PITCH * BEADS_DRAWN
    beads = [pen.bead(height - LAST_BEAD_ABOVE_END - BEAD_PITCH * i, BEAD_RADIUS) for i in range(BEADS_DRAWN)]
    return art(CHAIN_WIDTH, round(height), fine_path(pen.wire(0, height), *beads), repeat="block", description="A pull chain's beads, spaced along a wire. The next length of chain follows on from it.")


def chain_insulator():
    pen = ChainPen(92)
    tube = pen.turned((1.5, 0.4), (1.6, 4), (1.5, 7.8))
    return art(CHAIN_WIDTH, 15, fine_path(pen.wire(0, 1), tube), description="A chain's end: a small tube, which kept the current from the hand.")


def chain_insulator_bead():
    pen = ChainPen(96)
    return art(CHAIN_WIDTH, 15, fine_path(pen.wire(8, 11), pen.bead(12.1, 2.6)), description="The bead that hangs under a chain's insulator, in the same box.")


def chain_bell():
    pen = ChainPen(93)
    bell = pen.turned((1, 0.35), (1.65, 1), (2, 2.6), (2.85, 6.6), (3.6, 9.5), (4.25, 10.5), (4.15, 10.9), (2.6, 10.9), (1.5, 11.4), (0.5, 11))
    return art(CHAIN_WIDTH, 12, fine_path(pen.wire(0, 1), bell), description="A chain's end: a small bell, narrow at the top, with a lip.")


def chain_tassel():
    pen = ChainPen(94)
    cap = pen.turned((0.6, 0.3), (1.6, 1), (2.1, 2.6))
    band = pen.turned((1.5, 3.95), (1.8, 4.5))
    return art(CHAIN_WIDTH, 14, fine_path(pen.wire(0, 1), cap, band), description="A chain's end: a tassel's cap and the band its threads hang from.")


def chain_thread(place):
    """One of the tassel's threads, from 1 to THREADS, left to right."""
    pen = ChainPen(96 + place)
    off = lambda reach=0.07: pen.rng.uniform(-reach, reach)
    left = -THREADS_ACROSS / 2 + THREADS_ACROSS / THREADS * (place - 1)
    right = left + THREADS_ACROSS / THREADS
    gap = 0.3
    thread = Polygon([
        (CHAIN_MIDDLE + left + off(), 4.3),
        (CHAIN_MIDDLE + right + off(), 4.3),
        (CHAIN_MIDDLE + right * THREADS_FLARE - gap + off(), 13.5 + off(0.35)),
        (CHAIN_MIDDLE + left * THREADS_FLARE + gap + off(), 13.5 + off(0.35)),
    ]).buffer(0.16)
    return art(CHAIN_WIDTH, 14, fine_path(thread), description=f"Thread {place} of {THREADS} in a chain's tassel, left to right, in the tassel's box.")


def chain_ball():
    pen = ChainPen(95)
    return art(CHAIN_WIDTH, 8, fine_path(pen.wire(0, 1), pen.bead(3.95, 3.7)), description="A chain's end: a ball twice as wide as its beads.")


SIDES = ("top", "end", "bottom", "start")
BOX_LENGTH = (100, 30)
BOX_MARGIN = 4


def focus_box(number, strokes):
    sides = {}
    for i, (side, (first, last, bow, before, after)) in enumerate(zip(SIDES, strokes)):
        upright = i % 2
        length = BOX_LENGTH[upright]
        ends = [(before, BOX_MARGIN + first), (length / 2, BOX_MARGIN + (first + last) / 2 + 2 * bow), (length + after, BOX_MARGIN + last)]
        if upright:
            ends = [(across, along) for along, across in ends]
        rng = random.Random(80 + 7 * number + i)
        sides[side] = svg_path(pen_line(rng, curve(*ends), 2, 0.22))
    return sides


def strokes(seed, *lines, width=WIDTH, drift=DRIFT):
    rng = random.Random(seed)
    return svg_path(*[pen_line(rng, points, width, drift) for points in lines])


def art(width, height, path, **more):
    return {"width": width, "height": height, "path": path, **more}


def drawings():
    edge = pen_line(random.Random(71), [(3.5, -3), (3.5, BOTTOM + 3)], 1.5, 0.5)
    square_pen, dot_pen = Pen(55), Pen(56)
    glyphs = {
        "square-corners": strokes(61, [(4, 2), (4, 18)], [(4, 6), (10, 6), (10, 18)], [(10, 10), (16, 10), (16, 15)], drift=0.25),
        "hatched-strips": strokes(62, [(1, 5), (19, 5)], [(5, 1), (5, 19)], [(11, 1), (11, 19)], [(1, 11), (19, 11)], [(5.5, 9), (9, 5.5)], [(5.5, 14.5), (10.5, 9.5)], [(7, 18.5), (10.5, 15)], drift=0.25),
        "ruler": strokes(63, [(4, 1), (4, 19)], *[[(4, y), (x, y)] for y, x in ((3, 15), (6.5, 9), (10, 12), (13.5, 9), (17, 15))], drift=0.2),
        "grid-of-crosses": strokes(64, *[line for x in (4, 10, 16) for y in (4, 10, 16) for line in ([(x - 1.8, y), (x + 1.8, y)], [(x, y - 1.8), (x, y + 1.8)])], drift=0.15),
    }
    titles = {"square-corners": square_corners, "hatched-strips": hatched_strips, "ruler": ruler, "grid-of-crosses": grid_of_crosses}
    sidebars = {}
    for name, draw in titles.items():
        lines, faint = draw()
        shifted = {"lines": svg_path(*lines)}
        if faint:
            shifted["faint"] = svg_path(*faint, tolerance=0.12)
        sidebars[name] = {"description": draw.__doc__, **shifted, "glyph": glyphs[name]}
    return {
        "$schema": "../schemas/drawings.schema.json",
        "description": "Every line of the Room styling (STYLES.md, Room and Desk), as filled outlines in px. Written by tools/room-drawings/draw.py: change a layout or the pen there and write it again.",
        "pen": {"width": WIDTH, "drift": DRIFT},
        "art": {
            "edge": art(8, KEPT_UNDER_PLACES, svg_path(edge), repeat="block", description="A band's edge, its middle at 3.5: 1.5 wide where a hairline is 1."),
            "edge-shadow": art(8, KEPT_UNDER_PLACES, svg_path(*[translate(edge, i / 2) for i in range(8)]), repeat="block", description="The shadow beside the edge: the edge, moved 3.5 away."),
            "divider": art(208, 8, strokes(72, [(0.5, 3.8), (207.5, 4.2)], width=1.3), description="A line across, under what heads a list."),
            "frame": art(28, 28, strokes(73, [(1.2, 1.6), (26.8, 1.1)], [(26.6, 0.9), (26.9, 26.8)], [(27, 26.7), (1, 26.9)], [(1.3, 27), (1.1, 1.3)], width=1.3, drift=0.3), description="A square around a small control."),
            "node": art(16, 16, svg_path(square_pen.square(7, 7)), description="Beside a place in the list."),
            "node-current": art(16, 16, svg_path(square_pen.open_square(7, 7, 6), square_pen.square(7, 7)), description="Beside the place the reader is at."),
            "dot": art(16, 16, svg_path(dot_pen.disc(7, 7, 2.5)), description="Beside a place in the list, with the ruler."),
            "dot-current": art(16, 16, svg_path(dot_pen.circle(7, 7, 6.5), dot_pen.disc(7, 7, 2.5)), description="Beside the place the reader is at, with the ruler."),
            "chain": chain_beads(),
            "chain-insulator": chain_insulator(),
            "chain-insulator-bead": chain_insulator_bead(),
            "chain-bell": chain_bell(),
            "chain-tassel": chain_tassel(),
            **{f"chain-thread-{place}": chain_thread(place) for place in range(1, THREADS + 1)},
            "chain-ball": chain_ball(),
        },
        "focus": {
            "description": "The focus box, drawn five ways and taken in turn, so two neighbors never match. Each side is a stroke of its own, in a box 8 across whose middle is the ring's line, stretched along its side and never across it.",
            "length": list(BOX_LENGTH),
            "boxes": [focus_box(i, b) for i, b in enumerate(FOCUS_BOXES)],
        },
        "sidebars": {
            "description": "The drawing under a sidebar's places. Its top, y = 0, is where the places end, and its trunk runs up beside them from `above`.",
            "width": 240,
            "above": -TRUNK_TOP_BESIDE_PLACES,
            "height": KEPT_UNDER_PLACES,
            "drawings": sidebars,
        },
    }


if __name__ == "__main__":
    text = json.dumps(drawings(), indent=1, ensure_ascii=False) + "\n"
    if "--check" in sys.argv[1:]:
        if not OUT.exists() or OUT.read_text() != text:
            sys.exit(f"{OUT.name} is not what draw.py writes now: run python tools/room-drawings/draw.py")
        print("The Room drawings match.")
    else:
        OUT.write_text(text)
        print(f"wrote {OUT} ({len(text) // 1024} KB)")
