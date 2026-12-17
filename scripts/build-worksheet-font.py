"""Build "Worksheet Sans": Atkinson Hyperlegible Next with a plain (unslashed) zero.

Atkinson Hyperlegible Next draws 0 with a diagonal slash and has no
unslashed alternate. In its outline the slash is made by splitting the
counter (the hole) of the 0 into two pieces. This script joins them back
into one counter (see unslash_zero), which leaves
the outer shape, the stroke weight and the advance width untouched.

The family is renamed so it is never mistaken for the upstream font
(SIL OFL 1.1, see public/fonts/worksheet-sans/OFL.txt).

Usage (needs fonttools + brotli):
  pip install fonttools brotli
  python3 scripts/build-worksheet-font.py node_modules/@fontsource/atkinson-hyperlegible-next/files public/fonts/worksheet-sans
"""
import math
import os
import sys

from fontTools.pens.basePen import BasePen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import ttProgram

FAMILY = 'Worksheet Sans'
STYLES = [
    ('400-normal', 'Regular'),
    ('700-normal', 'Bold'),
    ('400-italic', 'Italic'),
    ('700-italic', 'Bold Italic'),
]


class SamplingPen(BasePen):
    """Collects each contour as a dense list of on-curve points."""

    def __init__(self, glyphSet=None, steps=24):
        super().__init__(glyphSet)
        self.steps = steps
        self.contours = []

    def _moveTo(self, pt):
        self.contours.append([pt])

    def _lineTo(self, pt):
        self.contours[-1].append(pt)

    def _curveToOne(self, p1, p2, p3):
        p0 = self._getCurrentPoint()
        for i in range(1, self.steps + 1):
            t = i / self.steps
            u = 1 - t
            self.contours[-1].append((
                u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
            ))

    def _qCurveToOne(self, p1, p2):
        p0 = self._getCurrentPoint()
        for i in range(1, self.steps + 1):
            t = i / self.steps
            u = 1 - t
            self.contours[-1].append((
                u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
                u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
            ))


def signed_area(pts):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) / 2


def convex_hull(points):
    pts = sorted(set((round(x), round(y)) for x, y in points))

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]  # counter-clockwise


def unslash_zero(font):
    glyph_set = font.getGlyphSet()
    sampler = SamplingPen(glyph_set)
    glyph_set['zero'].draw(sampler)
    if len(sampler.contours) != 3:
        raise SystemExit(f'expected a 3-contour slashed zero, found {len(sampler.contours)} contours')

    # The outer contour is the one with the largest area; the other two are
    # the counter split by the slash.
    order = sorted(range(3), key=lambda i: -abs(signed_area(sampler.contours[i])))
    outer_index, counter_pieces = order[0], order[1:]
    counter_ccw = signed_area(sampler.contours[counter_pieces[0]]) > 0
    # The slash cuts a gap into the top-left and bottom-right of the counter's
    # outline. The counter is mirror-symmetric, so its mirror image has its gaps on the other diagonal and real
    # outline where the original has gaps. The hull of both is the full counter.
    pts = [p for i in counter_pieces for p in sampler.contours[i]]
    xs = [x for x, _ in pts]
    mid = (min(xs) + max(xs)) / 2
    mirrored = [(2 * mid - x, y) for x, y in pts]
    hull = convex_hull(pts + mirrored)
    if not counter_ccw:
        hull.reverse()

    # Replay the original outer contour exactly, then add the joined counter.
    recording = RecordingPen()
    glyph_set['zero'].draw(recording)
    contours, current = [], []
    for op, args in recording.value:
        current.append((op, args))
        if op in ('closePath', 'endPath'):
            contours.append(current)
            current = []

    pen = TTGlyphPen(glyph_set)
    for op, args in contours[outer_index]:
        getattr(pen, op)(*args)
    pen.moveTo(hull[0])
    for p in hull[1:]:
        pen.lineTo(p)
    pen.closePath()

    glyph = pen.glyph()
    glyph.program = ttProgram.Program()
    glyph.program.fromBytecode(b'')
    font['glyf']['zero'] = glyph
    glyph.recalcBounds(font['glyf'])


def slant_from_upright(font, upright):
    """Italic counters aren't symmetric enough to rebuild, so the italic
    0 becomes the unslashed upright 0 sheared to the italic angle and centred
    where the original italic 0 sat. The advance width is unchanged."""
    angle = -font['post'].italicAngle
    slant = math.tan(math.radians(angle))
    old = font['glyf']['zero']
    old_mid = (old.xMin + old.xMax) / 2
    src = upright['glyf']['zero']
    coords = src.getCoordinates(upright['glyf'])[0]
    sheared = [(x + y * slant, y) for x, y in coords]
    xs = [x for x, _ in sheared]
    shift = old_mid - (min(xs) + max(xs)) / 2
    pen = TTGlyphPen(None)
    upright.getGlyphSet()['zero'].draw(
        TransformPen(pen, (1, 0, slant, 1, shift, 0)))
    glyph = pen.glyph()
    glyph.program = ttProgram.Program()
    glyph.program.fromBytecode(b'')
    font['glyf']['zero'] = glyph
    glyph.recalcBounds(font['glyf'])


def rename(font, style):
    ps_family = FAMILY.replace(' ', '')
    ps_style = style.replace(' ', '')
    full = f'{FAMILY} {style}'
    names = font['name']
    for rec in list(names.names):
        if rec.nameID in (1, 3, 4, 6, 16, 17, 21, 22, 25):
            names.removeNames(nameID=rec.nameID)
    for pid, eid, lid in ((3, 1, 0x409), (1, 0, 0)):
        names.setName(FAMILY, 1, pid, eid, lid)
        names.setName(style, 2, pid, eid, lid)
        names.setName(f'{ps_family}-{ps_style}; modified from Atkinson Hyperlegible Next', 3, pid, eid, lid)
        names.setName(full, 4, pid, eid, lid)
        names.setName(f'{ps_family}-{ps_style}', 6, pid, eid, lid)


def main(src_dir, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    uprights = {}
    for key, style in STYLES:
        src = os.path.join(src_dir, f'atkinson-hyperlegible-next-latin-{key}.woff2')
        font = TTFont(src)
        weight, posture = key.split('-')
        if posture == 'normal':
            unslash_zero(font)
            uprights[weight] = font
        else:
            slant_from_upright(font, uprights[weight])
        rename(font, style)
        font.flavor = 'woff2'
        out = os.path.join(out_dir, f'worksheet-sans-{key}.woff2')
        font.save(out)
        print('wrote', out)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
