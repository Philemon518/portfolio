"""Render the original gesture diagrams as looping GIFs and reduced-motion stills."""
from math import hypot, sin, pi
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

W, H, FPS = 192, 96, 20
OUT = Path(__file__).resolve().parents[1] / 'public' / 'hand-instructions'
BG, GRID, PALM, BONE, JOINT, ACCENT = (
    (14, 24, 36), (30, 48, 66), (36, 68, 94), (125, 211, 252),
    (219, 239, 255), (88, 174, 255),
)
OPEN = [
    (72, 79), (62, 68), (52, 61), (47, 53), (46, 46),
    (58, 55), (57, 40), (57, 29), (57, 20),
    (70, 52), (70, 35), (70, 23), (70, 14),
    (81, 54), (82, 39), (82, 28), (82, 21),
    (91, 59), (94, 48), (96, 40), (97, 33),
]
CHAINS = [[0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]
PINCH = {3: (48, 49), 4: (52, 42), 6: (58, 37), 7: (51, 34), 8: (52, 42)}
FIST = {
    3: (57, 54), 4: (66, 55), 6: (57, 44), 7: (64, 47), 8: (64, 55),
    10: (70, 41), 11: (76, 46), 12: (75, 54), 14: (81, 44),
    15: (87, 49), 16: (85, 56), 18: (92, 50), 19: (97, 55), 20: (92, 61),
}
PEACE = {key: value for key, value in FIST.items() if key >= 14 or key in (3, 4)}

def ease(x):
    x = max(0, min(1, x))
    return x * x * (3 - 2 * x)

def draw(kind, t):
    pixels = bytearray(BG * (W * H))

    def put(x, y, color):
        if 0 <= x < W and 0 <= y < H:
            offset = (y * W + x) * 3
            pixels[offset:offset + 3] = bytes(color)

    def disk(x, y, r, color, edge=False):
        x, y = round(x), round(y)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                d = dx * dx + dy * dy
                if d <= r*r and (not edge or d >= (r-1.4)**2):
                    put(x + dx, y + dy, color)

    def line(a, b, r, color):
        steps = max(1, round(hypot(a[0]-b[0], a[1]-b[1])))
        for n in range(steps + 1):
            f = n / steps
            disk(a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f, r, color)

    for x in range(4, W, 8):
        for y in range(4, H, 8):
            put(x, y, GRID)

    contact = ease((t - .29) / .08) * (1 - ease((t - .415) / .10))
    pulse = max(0, 1 - abs(t - .42) / .07)
    dx = sin(t * 2*pi) * 15 if kind == 'aim' else 0
    dy = sin(t * 2*pi) * 9 if kind == 'scroll' else 0
    pose = {'click': PINCH, 'back': FIST, 'scroll': PEACE}.get(kind, {})
    amount = 1 if kind == 'scroll' else contact
    joints = []
    for i, (x, y) in enumerate(OPEN):
        ex, ey = pose.get(i, (x, y))
        joints.append((x + (ex-x)*amount + dx, y + (ey-y)*amount + dy))
    for j in (5, 9, 13, 17):
        line(joints[0], joints[j], 8, PALM)
    for a, b in [(5, 9), (9, 13), (13, 17)]:
        line(joints[a], joints[b], 5, PALM)
    for chain in CHAINS:
        for a, b in zip(chain, chain[1:]):
            highlight = kind == 'click' and b in (4, 8)
            line(joints[a], joints[b], 3 if highlight else 2, ACCENT if highlight else BONE)
    for i, pos in enumerate(joints):
        disk(*pos, 3 if i in (4, 8) else 2, ACCENT if kind == 'click' and i in (4, 8) else JOINT)

    x, y = 147 + dx, 49 + dy
    for a, b in [((133, 34), (158, 34)), ((158, 34), (158, 63)), ((158, 63), (133, 63)), ((133, 63), (133, 34))]:
        line(a, b, 0, BONE)
    if kind == 'back':
        line((138, 48), (153, 48), 1, ACCENT)
        line((138, 48), (144, 42), 1, ACCENT)
        line((138, 48), (144, 54), 1, ACCENT)
    elif kind == 'scroll':
        line((146, 40), (146, 57), 1, ACCENT)
        for a, b in [((146, 40), (141, 45)), ((146, 40), (151, 45)), ((146, 57), (141, 52)), ((146, 57), (151, 52))]:
            line(a, b, 0, ACCENT)
    else:
        disk(x, y, 5, ACCENT, True)
        disk(x, y, 1, ACCENT)
    if kind in ('click', 'back') and pulse:
        disk(x, y, 9 + round(6 * (1-pulse)), ACCENT, True)
    return f'P6\n{W} {H}\n255\n'.encode() + pixels

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for kind in ('aim', 'click', 'back', 'scroll'):
        with TemporaryDirectory() as directory:
            frames = Path(directory)
            for i in range(48):
                (frames / f'{i:02}.ppm').write_bytes(draw(kind, i / 48))
            common = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y']
            run([*common, '-framerate', str(FPS), '-i', str(frames / '%02d.ppm'),
                 '-filter_complex', '[0:v]split[a][b];[a]palettegen=max_colors=24[p];[b][p]paletteuse=dither=none',
                 '-loop', '0', str(OUT / f'gesture-{kind}-v2.gif')], check=True)
            still = '19.ppm' if kind in ('click', 'back') else '00.ppm'
            run([*common, '-i', str(frames / still), '-frames:v', '1', str(OUT / f'gesture-{kind}-v2.png')], check=True)
