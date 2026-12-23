"""the site's ink-stamp drawings. python scripts/ink/draw.py [name ...]  -> img/ink/<name>.webp and <name>-sm.webp

one file serves every ink colour: wherever the accent would print, the image is transparent,
and css puts background: var(--accent) behind it (img.ink in css/ink.css).
needs numpy, fonttools and imagemagick, plus the ink-stamp-collage skill in ~/.claude/skills."""
import sys, os, math, subprocess
from concurrent.futures import ProcessPoolExecutor
import numpy as np
sys.path.insert(0, os.path.expanduser('~/.claude/skills/ink-stamp-collage/scripts'))
from inkstamp import *
OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'ink'))
PAPER = ('#111214', '#E8E7E3', '#FF00FF')   # sheet, light ink, and a stand-in for the accent (cut out at the end)
pi = math.pi
HERE_FONT = os.path.expanduser('~/.claude/skills/ink-stamp-collage/assets')
fl = lambda p: np.array(p, float)*[-1, 1]

def bar(p, q, w, w2=None):
    p, q = np.array(p, float), np.array(q, float); n = np.array([-(q-p)[1], (q-p)[0]])/np.hypot(*(q-p))/2; w2 = w2 or w
    return poly([p+n*w, q+n*w2, q-n*w2, p-n*w], step=9)
def band(pts, w0, w1=None):
    c = np.array(pts, float); w = np.linspace(w0, w0 if w1 is None else w1, len(c))
    d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]+1e-9; n = np.c_[-d[:, 1], d[:, 0]]*w[:, None]/2
    return np.vstack([c+n, (c-n)[::-1]])
def curve(*pts, **kw): return spline(pts, close=False, **kw)
def inv(k, pts, under, wobble=.6): return k.counterchange(pts, under, wobble, on=k.accent, off=k.bg)
def gear(x, y, r, teeth, m, phase=0):
    """trapezoid teeth around pitch radius r; m = module"""
    pts = []; step = 2*pi/teeth
    for i in range(teeth):
        a = phase + i*step
        for f, rr in ((-.31, r-1.2*m), (-.17, r+m), (.17, r+m), (.31, r-1.2*m)): pts.append((x+rr*math.cos(a+f*step), y+rr*math.sin(a+f*step)))
    return poly(pts, step=5)

WREN = spline([(-92, -44), (-62, -56), (-46, -76), (-18, -80), (4, -62), (34, -44), (64, -42), (106, -92), (118, -84), (92, -16), (58, 14), (12, 26), (-30, 14), (-54, -14), (-60, -36)], sharp=(0, 7, 8))
def wren(k, x, y, s=1., flip=False, color=None):
    B = lambda p: place(fl(p) if flip else p, x, y, s); c = color or k.light; d = k.bg if c != k.bg else k.light
    for q in (2, 20): k.stamp(B(bar((q, 20), (q-4, 48), 4.5)), c, .2)
    k.stamp(B(WREN), c, 1); k.stamp(B(circle(-42, -56, 4.5, 40)), d, .3); k.cut([B(curve((-14, -26), (24, -6), (66, -18))), B(curve((-8, -10), (22, 6), (54, 0)))], 4*s, .6, d)
def moth(k, x, y, s=1.2, rot=.16):
    M = lambda p: place(p, x, y, s, rot)
    fore = spline([(12, -62), (70, -118), (170, -172), (268, -178), (262, -120), (214, -38), (120, 8), (14, 10)], sharp=(0, 3, 7)); hind = spline([(14, -8), (110, 6), (188, 40), (196, 104), (140, 158), (76, 132), (30, 70)], sharp=(0,))
    for f, g in ((lambda p: np.array(p, float), 1), (fl, -1)):
        h = k.stamp(M(f(hind))); k.grain(h, side=1.3, amount=int(430*s), depth=12*s); k.cut([M(f(curve((26, 26), (26+(x-26)*.5, 30+(y-26)*.42), (x, y)))) for x, y in ((168, 60), (168, 102), (132, 134), (88, 118))], 3*s, .6, within=h)
        w = k.stamp(M(f(fore))); k.stroke(np.vstack([w, w[:1]]), 3.4*s, k.bg); k.grain(w, side=(-1.2 if g > 0 else -1.94), amount=int(700*s), depth=12*s)
        k.cut([M(f(curve((22, -34), (22+(x-22)*.5, -40+(y+34)*.62), (x, y)))) for x, y in ((236, -168), (252, -142), (240, -98), (214, -54), (160, -14))], 3.4*s, .6, within=w)
        k.stamp(M(f(circle(150, -98, 23, 80))), k.bg, .7); k.stamp(M(f(circle(150, -98, 12, 50))), k.light, .5); k.stroke(M(f(curve((6, -88), (34, -138), (52, -196)))), 2.6*s)
    b = k.stamp(M(spline([(0, -96), (19, -76), (24, -34), (22, 30), (13, 110), (0, 150), (-13, 110), (-22, 30), (-24, -34), (-19, -76)], sharp=(5,))), k.light, 1); k.cut([M([(-22, y), (0, y+7), (22, y)]) for y in range(0, 128, 17)], 2.6*s, 2.6*s, within=b)

# ---------------------------------------------------------------- hero: one figure, three crops
def person(k, disc, s, ox, oy):
    T = lambda p: np.array(p, float)*s+[ox, oy]; low = (k.h-oy)/s+40
    body = spline([(592, 600), (588, 690), (505, 738), (385, 790), (328, 900), (296, max(low, 1230)), (985, max(low, 1230)), (958, 900), (902, 792), (790, 738), (712, 690), (712, 600)], sharp=(0, 5, 6, 11))
    k.counterchange(T(body), disc, 1.6)
    for c in (curve((560, 712), (650, 772), (752, 716)), curve((420, 930), (432, 1050), (425, 1200)), curve((868, 930), (858, 1050), (866, 1200))): inv(k, T(band(c, 6, 2.5)), disc)
    k.counterchange(T(poly([(486, 334), (574, 292), (846, 306), (834, 606), (752, 650), (496, 634)], step=8)), disc, 1.4)
    for a, b, w in (((486, 334), (764, 350), 5), ((764, 350), (846, 306), 5), ((764, 350), (752, 650), 6)): inv(k, T(bar(a, b, w)), disc)
    inv(k, T(poly([(600, 342), (650, 345), (648, 420), (636, 412), (624, 424), (612, 414), (600, 422)])), disc)
    for x in (566, 662): inv(k, T(bar((x, 582), (x, 520), 11)), disc); inv(k, T(poly([(x-24, 526), (x, 488), (x+24, 526)])), disc)
    inv(k, T(bar((538, 600), (692, 607), 7)), disc)
    B = lambda p: T(place(p, 668, 258))
    for x in (2, 20): k.stamp(T(bar((668+x, 278), (664+x, 304), 4.5)), k.light, .2)
    k.stamp(B(spline([(-92, -44), (-62, -56), (-46, -76), (-18, -80), (4, -62), (34, -44), (64, -42), (106, -92), (118, -84), (92, -16), (58, 14), (12, 26), (-30, 14), (-54, -14), (-60, -36)], sharp=(0, 7, 8))), k.light, 1)
    k.stamp(B(circle(-42, -56, 4.5, 40)), k.bg, .3); k.cut([B(curve((-14, -26), (24, -6), (66, -18))), B(curve((-8, -10), (22, 6), (54, 0)))], 4*s, .6)
def gears(k, c1, M, deg, T1=24, T2=14):
    """one gear as ink, its partner as a construction drawing; both share a module, so they really mesh"""
    r1, r2 = M*T1/2, M*T2/2; th = math.radians(deg); u = np.array([math.cos(th), math.sin(th)]); c1 = np.array(c1, float); c2 = c1+u*(r1+r2)
    g = k.stamp(gear(*c1, r1, T1, M, th), wobble=.9); k.grain(g, side=-.7, amount=1000, depth=M*1.4); k.fill(path(k.rough(circle(*c1, r1*.67), 1)), k.bg)
    for i in range(5): a = .3+i*2*pi/5; k.stamp(bar(c1, c1+r1*.72*np.array([math.cos(a), math.sin(a)]), M*2.2, M*1.5), wobble=.6)
    k.stamp(circle(*c1, M*2.9), wobble=.8); k.stamp(circle(*c1, M, 60), k.bg, .4)
    k.stroke(gear(*c2, r2, T2, M, th+pi+pi/T2), 2.8, close=True); k.arc(*c2, r2, 0, 2*pi, 1.9, dash='dash'); k.arc(*c2, M*1.3, 0, 2*pi, 2.5); k.dot(*c2, 4.5)
    k.line(c2-[r2*1.5, 0], c2+[r2*1.5, 0], 1.7, dash='axis'); k.line(c1, c2+u*r2*1.5, 1.7, dash='axis')
    R = r2*1.42; k.arc(*c2, R, .35, 1.15, 2.6); k.arrow(c2+R*np.array([math.cos(.35), math.sin(.35)]), .35-pi/2, 20)
    k.label('ω', c2[0]+R*.86, c2[1]+R*.98, 34)
ALT = 'a figure with a cardboard box for a head and a wren on top, beside two meshing gears'
def split():
    k = Ink(1400, 1250, PAPER, seed=21); disc = k.stamp(circle(478, 640, 440), wobble=2.6); k.grain(disc, side=2.5, amount=2400, depth=26, spread=.9)
    person(k, disc, 1.2, -110, -60); gears(k, (1225, 215), 15, 100); k.dust(170); return k, ALT
def wide():
    k = Ink(2400, 1000, PAPER, seed=22); disc = k.stamp(circle(1500, 540, 392), wobble=2.4); k.grain(disc, side=2.5, amount=2100, depth=24, spread=.9)
    person(k, disc, 1.02, 1030, -70); gears(k, (2200, 235), 16, 104); k.dust(210); k.fill(path(rect(-10, -10, 1010, 1020)), k.bg); return k, ALT
def badge():
    k = Ink(1000, 1000, PAPER, seed=23); disc = k.stamp(circle(376, 540, 366), wobble=2.6); k.grain(disc, side=2.5, amount=1500, depth=24, spread=.9)
    person(k, disc, 1.12, -210, -60); k.dust(90); return k, ALT

# ---------------------------------------------------------------- d's labs
def labs():
    k = Ink(1500, 1000, PAPER, seed=7); R = 92
    hexa = lambda x, y, r: poly([(x+r*math.cos(pi/6+i*pi/3), y+r*math.sin(pi/6+i*pi/3)) for i in range(6)], step=6)
    slab = k.stamp(poly([(-40, -40), (700, -40), (735, 120), (668, 300), (742, 470), (660, 690), (560, 800), (470, 1040), (-40, 1040)], step=10), wobble=5); k.grain(slab, side=.4, amount=2200, depth=24)
    st = set(); rnd = np.random.default_rng(3)
    for row in range(-1, 8):
        for col in range(-1, 6):
            x = col*R*math.sqrt(3)+(row % 2)*R*math.sqrt(3)/2+10; y = row*R*1.5+20
            if not all(inside(q, slab) or q[0] < 0 or q[1] < 0 or q[1] > 1000 for q in hexa(x, y, R*1.02)[::9]): continue
            h = k.rough(hexa(x, y, R*.86), 1.6, 40); z = rnd.random()
            if z < .3: k.fill(path(h), k.bg); k.stamp(hexa(x, y, R*.52), wobble=1.2)
            elif z < .58: k.fill(path(h), k.bg); k.stamp(circle(x, y, 17, 60), k.light, 1)
            else: k.stroke(h, 7, k.bg, close=True); k.hatch(hexa(x, y, R*.7), -.5, 13, 3, k.bg)
    B = lambda p: place(p, 655, 520, 1.38, .5)
    wings = [spline([(26, -44), (110, -112), (214, -128), (262, -84), (232, -36), (130, -14)], sharp=(0,)), spline([(30, -14), (120, 4), (186, 36), (190, 78), (140, 84), (70, 40)], sharp=(0,))]
    body = mirror(spline([(0, -148), (34, -142), (47, -112), (32, -86), (56, -66), (66, -30), (52, 4), (28, 18), (60, 44), (72, 96), (56, 156), (22, 200), (0, 226)], close=False))
    halo = lambda p: k.stroke(B(p), 13, k.bg, close=True)
    k.fill(path(B(spline([(-70, -160), (70, -160), (96, -60), (92, 120), (40, 240), (-40, 240), (-92, 120), (-96, -60)]))), k.accent, k.clip(slab))
    for f in (lambda p: np.array(p, float), fl):
        for leg in (((50, -50), (104, -96), (112, -152)), ((56, -20), (120, 40), (132, 120)), ((50, 0), (92, 90), (88, 190))): k.counterchange(B(f(band(curve(*leg), 9, 4))), slab, .5)
    for f in (lambda p: np.array(p, float), fl):
        for i, w in enumerate(wings[::-1]):
            q = B(f(w)); k.stamp(q, k.light, 1.2); k.stroke(q, 5, k.bg, close=True)
            tips = ((178, 44), (170, 72), (120, 72)) if i == 0 else ((250, -92), (236, -54), (180, -34), (214, -118))
            s = (36, -8) if i == 0 else (32, -42)
            k.cut([B(f(curve(s, ((s[0]+x)/2, (s[1]+y)/2-6), (x, y)))) for x, y in tips], 4, 1.2, within=q)
        k.counterchange(B(f(band(curve((14, -140), (40, -178), (78, -196)), 7, 4))), slab, .4)
    halo(body); b = k.counterchange(B(body), slab, 1.3)
    for y, w in ((56, 64), (92, 72), (128, 66), (162, 52)): inv(k, B(band(curve((-w, y-4), (0, y+9), (w, y-4)), 15)), slab)
    for s in (-1, 1): inv(k, B(circle(s*30, -118, 9, 50, 15)), slab)
    k.grain(b, side=2.6, amount=240, depth=9)
    # flask: a lab you can throw away
    F = lambda p: place(p, 1262, 420, 1.08)
    k.stroke(F(curve((-34, -190), (-34, -70))), 3.2); k.stroke(F(curve((34, -190), (34, -70))), 3.2)
    k.stroke(F(curve((-34, -70), (-150, 150), (-128, 182), (128, 182), (150, 150), (34, -70), n=14)), 3.2); k.stroke(F([(-46, -190), (46, -190)]), 5)
    k.line(F([(-104, 62)])[0], F([(104, 62)])[0], 2.6); liq = F([(-102, 66), (102, 66), (146, 150), (126, 178), (-126, 178), (-146, 150)]); k.hatch(liq, 0, 12, 1.6)
    for x, y, r in ((-10, 10, 9), (22, -30, 6), (6, -84, 5), (-6, -130, 7)): k.arc(*F([(x, y)])[0], r, 0, 2*pi, 2.2)
    k.line(F([(0, -240)])[0], F([(0, 230)])[0], 1.6, dash='axis'); k.label("A", 1408, 486, 34); k.label("n", 1318, 262, 32)
    for i in range(7): (k.stamp if i < 4 else lambda p, *a: k.stroke(p, 2.4, close=True))(hexa(1010+i*62, 836+14*math.sin(i*.9), 21), k.light, .6)
    k.dust(150); return k, 'a honeybee on a wall of honeycomb cells, with a laboratory flask'

# ---------------------------------------------------------------- india api
def api():
    k = Ink(1500, 1000, PAPER, seed=17); cx, cy = 750, 735; rows = ((33, 600), (28, 478), (20, 352))   # 81 eyes
    n0, n1 = pi*1.0, pi*2.0
    a = np.linspace(n0-.05, n1+.05, 1400); sc = 640+16*np.abs(np.sin((a-n0)*33/2)); fan = np.vstack([np.c_[cx+sc*np.cos(a), cy+sc*np.sin(a)], [(cx, cy+60)]])
    fan = k.stamp(fan, wobble=1.6); k.grain(fan, side=-2.5, amount=2000, depth=22)
    for n, r in rows:
        s = r*pi/n
        for i in range(n):
            g = .24 if n == 20 else 0; t = n0+(i+.5)*(n1-n0-2*g)/n+(2*g if i >= n/2 else 0); T = lambda p: place(p, cx+r*math.cos(t), cy+r*math.sin(t), s/62, t+pi/2)
            k.stamp(T(spline([(0, 40), (24, 8), (19, -22), (0, -32), (-19, -22), (-24, 8)], sharp=(0,), n=8)), k.bg, .5); k.stamp(T(circle(0, -6, 11.5, 26)), k.light, .4); k.stamp(T(circle(0, -2, 5, 16)), k.bg, .2)
            k.cut([T(curve((sg*3, 46), (sg*8, 74), (sg*5, 104))) for sg in (-1, 1)], 2.4, .5)
    P = lambda p: place(p, cx, cy-34, 1.13)
    halo = P(spline([(-92, -236), (-20, -300), (54, -262), (48, -110), (124, 40), (100, 170), (0, 220), (-112, 150), (-116, 10), (-48, -120)])); k.fill(path(halo), k.accent, k.clip(fan))
    for x in (-26, 26):
        k.counterchange(P(bar((x, 160), (x+6, 238), 9)), fan, .6)
        for d in (-26, 0, 24): k.counterchange(P(bar((x+6, 234), (x+6+d, 252), 7, 4)), fan, .4)
    b = k.counterchange(P(spline([(-66, -232), (-22, -266), (14, -260), (30, -230), (24, -176), (32, -106), (70, -30), (96, 50), (78, 136), (18, 186), (-48, 170), (-88, 100), (-88, 18), (-56, -62), (-26, -130), (-18, -188), (-28, -220)], sharp=(0,))), fan, 1.2)
    for i in range(5):
        a = -pi/2+(i-1.6)*.27; e = (4+52*math.cos(a), -258+52*math.sin(a)); k.counterchange(P(band([(4+4*i-8, -258), ((4+e[0])/2, (-258+e[1])/2), e], 4)), fan, .2); k.counterchange(P(circle(*e, 7, 30)), fan, .3)
    k.stamp(P(circle(-14, -240, 6, 30)), k.light, .3)
    for r in range(6):
        for c in range(-3, 4):
            x, y = c*24+(r % 2)*12, -20+r*27
            if abs(x) < 64-abs(r-3)*7: inv(k, P(band(curve((x-9, y), (x, y+9), (x+9, y), n=6), 3.6)), fan, .2)
    # protractor: one shape for every answer
    ox, oy = 1330, 800; k.line((cx+30, oy+62), (1450, oy+62), 2.4) if False else None
    A = [n0+(i)*(n1-n0)/81 for i in range(0, 82)]
    for i, t in enumerate(A):
        if t < pi*1.5 and False: continue
        L = 30 if i % 9 == 0 else 14; c, s_ = math.cos(t), math.sin(t); k.stroke([(cx+684*c, cy+684*s_), (cx+(684+L)*c, cy+(684+L)*s_)], 2.4 if i % 9 == 0 else 1.7)
    k.arc(cx, cy, 684, n0, n1, 2.4)
    k.line((cx+684, cy+92), (cx+130, cy+92), 2.4, arrow=True); k.line((cx-684, cy+92), (cx-130, cy+92), 2.4, arrow=True)
    k.label('r', cx+420, cy+76, 34); k.label('r', cx-400, cy+76, 34)
    k.dust(130); return k, 'a peacock with eighty-one eyes in its fan, inside a protractor arc'

# ---------------------------------------------------------------- home server
def home():
    k = Ink(1500, 1000, PAPER, seed=31)
    disc = k.stamp(circle(600, 500, 352), wobble=2.4); k.grain(disc, side=.8, amount=1900, depth=22)
    cx = 400; hw = lambda y: 58+(y-330)/560*56
    # beam (stays outside the disc as line work)
    lamp = (cx, 262)
    tower = poly([(cx-hw(330), 330), (cx+hw(330), 330), (cx+hw(900), 900), (cx-hw(900), 900)], step=8); k.counterchange(tower, disc, 1.4)
    for y in (410, 555, 700): inv(k, poly([(cx-hw(y)-4, y), (cx+hw(y)+4, y+14), (cx+hw(y+64)+4, y+78), (cx-hw(y+64)-4, y+64)], step=8), disc, 1)
    for p in (rect(cx-88, 308, 176, 24), rect(cx-50, 220, 100, 14), rect(cx-50, 292, 100, 18), bar((cx-46, 226), (cx-46, 300), 8), bar((cx+46, 226), (cx+46, 300), 8), bar((cx-82, 270), (cx-82, 310), 6), bar((cx+82, 270), (cx+82, 310), 6), bar((cx-88, 270), (cx-46, 270), 5), bar((cx+46, 270), (cx+88, 270), 5)): k.counterchange(p, disc, .7)
    k.counterchange(spline([(cx-60, 222), (cx-40, 180), (cx, 156), (cx+40, 180), (cx+60, 222)], sharp=(0, 4)), disc, .8); k.counterchange(bar((cx, 162), (cx, 120), 7), disc, .4); k.counterchange(circle(cx, 118, 9, 40), disc, .3)
    k.stamp(circle(cx, 263, 19, 60), k.light, .8)
    for y0, y1 in ((250, 120), (263, 218), (276, 330)): k.line((cx-104, y0), (30, y1), 2.6, dash='dot' if y0 == 263 else None)
    rock = k.stamp(poly([(-30, 1030), (-30, 930), (120, 890), (250, 868), (330, 880), (480, 876), (600, 902), (760, 938), (900, 1030)], step=12), k.light, 5); k.grain(rock, side=1.2, amount=900, depth=26); k.cut([curve((180, 905), (230, 950), (220, 1000)), curve((420, 900), (470, 950), (480, 1000)), curve((620, 930), (650, 960), (700, 1000))], 6, 1, within=rock)
    # snail: carries its own house
    S = lambda p: place(p, 1165, 690, 1.16)
    foot = k.stamp(S(spline([(-190, 172), (-120, 128), (0, 120), (110, 118), (170, 70), (188, 10), (218, -14), (248, 6), (250, 60), (232, 120), (196, 168), (120, 186), (-60, 186)], sharp=(0,))), k.light, 1.4); k.grain(foot, side=1.6, amount=420, depth=10)
    for t in ((262, -92), (212, -104)): k.stroke(S(curve((226, -4), ((226+t[0])/2+4, -50), t)), 5); k.dot(*S([t])[0], 9)
    sh = S(circle(-10, 0, 146, 500)); k.fill(path(S(circle(-10, 0, 156))), k.bg); sh = k.stamp(sh, wobble=1.8); k.grain(sh, side=2.4, amount=1000, depth=18)
    th = np.linspace(0, 2*pi*3.1, 260); sp = np.c_[-10+146*np.exp(-.17*th)*np.cos(-th+.7), 146*np.exp(-.17*th)*np.sin(-th+.7)]; sp[:, 1] += 6*np.sin(th/6); k.cut([S(sp)], 13, 3, within=sh)
    ribs = []
    for t in np.arange(.25, 12, .3):
        r0, r1 = 146*math.exp(-.17*t), 146*math.exp(-.17*(t+2*pi)); c = lambda r, d: (-10+r*math.cos(-t+.7+d), r*math.sin(-t+.7+d)); ribs.append(S(curve(c(r0*.97, 0), c((r0+r1)/2, .07), c(r0*.62+r1*.38, .1))))
    k.cut(ribs, 4.5, .6, within=sh)
    # mains: on, gone, back
    y, x0, x1, x2, x3 = 236, 985, 1150, 1290, 1440; w = lambda a, b: [(x, y-62*math.sin((x-a)/ (b-a)*2*pi*2)) for x in np.linspace(a, b, 70)]
    k.stroke(w(x0, x1), 3.4); k.stroke([(x1, y), (x2, y)], 3, dash='dot'); k.stroke(w(x2, x3), 3.4)
    k.line((960, y), (1470, y), 1.5, dash='axis')
    for x, l in ((x1, 't'), (x2, 't′')): k.line((x, y-96), (x, y+104), 1.7, dash='dash'); k.label(l, x, y-112, 32, anchor='middle')
    k.line((x1+62, y+84), (x1+6, y+84), 2, arrow=True); k.line((x2-62, y+84), (x2-6, y+84), 2, arrow=True); k.label('s', (x1+x2)/2, y+94, 30, anchor='middle')
    for i in range(12): (k.dot(1010+i*36, 940, 7) if i not in (5,) else k.arc(1010+i*36, 940, 7, 0, 2*pi, 2))
    k.dust(150); return k, 'a lighthouse against a stamped sun, a snail, and a mains wave that drops out and returns'

# ---------------------------------------------------------------- logsutra
def logs():
    k = Ink(1500, 1000, PAPER, seed=41); cx, cy = 470, 520; R = 400; rg = np.random.default_rng(5)
    a = np.linspace(0, 2*pi, 900, endpoint=False); sh = sum(rg.normal()/f**1.3*np.sin(f*a+rg.uniform(0, 6)) for f in range(2, 9))*.035
    ring = lambda r, z=1.: np.c_[cx-34*(1-r/R)+r*(1+sh*z)*np.cos(a), cy+20*(1-r/R)+r*(1+sh*z)*np.sin(a)]
    log = k.stamp(ring(R), wobble=5); k.grain(log, side=2.3, amount=2200, depth=24)
    r = R-30; first = True
    while r > 14:
        k.stroke(k.rough(ring(r), 1.6, 60), 11 if first else rg.uniform(2.5, 7.5), k.bg, close=True); r -= 26 if first else rg.uniform(13, 34); first = False
    k.cut([[(cx-34+(t*R*1.0)*math.cos(q+.05*math.sin(t*9)), cy+20+(t*R)*math.sin(q+.05*math.sin(t*9))) for t in np.linspace(.98, e, 30)] for q, e in ((2.2, .3), (3.7, .55), (5.2, .5), (.9, .62))], 13, 1, within=log)
    AX = lambda p: place(p, 800, 300, 1.34, .62)
    hd = spline([(-96, -58), (-96, 52), (-20, 40), (44, 56), (96, 98), (152, 150), (184, 30), (164, -104), (92, -62), (34, -46), (-20, -50)], sharp=(0, 1, 5, 7))
    hn = band(curve((2, -74), (4, 120), (-6, 330), (10, 470), (34, 540)), 40, 52); clear = lambda p, w: k.stroke(AX(p), w, k.accent, close=True)
    k.out.append(f'<g clip-path="url(#{k.clip(log)})">'); clear(hn, 26); clear(hd, 26); k.out.append('</g>')
    k.counterchange(AX(hn), log, 1.4); h = k.counterchange(AX(hd), log, 1.4)
    inv(k, AX(band(curve((-30, -48), (-26, 0), (-30, 40)), 5)), log); inv(k, AX(band(curve((34, -44), (30, 0), (36, 50)), 5)), log); inv(k, AX(band(curve((132, -80), (150, 24), (122, 118)), 6)), log)
    k.grain(h, side=0, amount=300, depth=12)
    # template tree
    root = (1230, 420); L1 = [(1110, 560), (1230, 560), (1350, 560)]; L2 = [(1062, 710), (1146, 710), (1230, 710), (1314, 710), (1398, 710)]
    for p in L1: k.line(root, p, 2.6)
    for i, j in ((0, 0), (0, 1), (1, 2), (2, 3), (2, 4)): k.line(L1[i], L2[j], 2.6, dash='dot' if j in (1, 3) else None)
    k.dot(*root, 13)
    for p in L1: k.fill(path(circle(*p, 13)), k.bg); k.arc(*p, 13, 0, 2*pi, 2.8)
    for j, p in enumerate(L2): (k.stamp(circle(*p, 14, 60), k.accent if j in (1, 3) else k.light, .6))
    k.line((1010, 635), (1450, 635), 1.5, dash='axis'); k.label('d', 1440, 618, 32); k.label('a', 1180, 408, 32, anchor='end')
    # raw lines falling in
    for i, y in enumerate((90, 132, 174, 216, 258)):
        x = 1130
        for _ in range(rg.integers(3, 6)):
            w = rg.uniform(18, 78)
            if x+w < 1420: k.stamp(rect(x, y, w, 13), k.light if rg.random() > .25 else k.accent, .7)
            x += w+15
    k.line((1230, 300), (1230, 392), 2.4, arrow=True)
    for i in range(5): k.stroke([(1062+i*84-22, 790), (1062+i*84+22, 790)], 11)
    k.dust(150); return k, 'a sawn log with its growth rings, an axe, and a small tree diagram'

# ---------------------------------------------------------------- clearing engine
def scale():
    k = Ink(1500, 1000, PAPER, seed=51)
    a = np.linspace(pi, 2*pi, 160); arch = k.stamp(np.vstack([np.c_[520+300*np.cos(a), 420+300*np.sin(a)], poly([(820, 420), (820, 1040), (220, 1040), (220, 420)], close=False)[1:]]), wobble=2.4); k.grain(arch, side=2.7, amount=2000, depth=22)
    px, py = 520, 262; tilt = 0; L = 372
    k.counterchange(mirror(np.array([(0, 212), (13, 226), (11, 262), (19, 300), (12, 340), (14, 600), (24, 760), (30, 800), (66, 826), (150, 846), (156, 878), (0, 878)]), 0)+[px, 0], arch, 1.2)
    beam = np.vstack([band(curve((px-L, py-2), (px-190, py-26), (px, py+2), (px+190, py-26), (px+L, py-2)), 17)]); k.counterchange(beam, arch, .9); k.counterchange(circle(px, py, 27, 100), arch, .8); inv(k, circle(px, py, 9, 50), arch, .4)
    for s in (-1, 1):
        x = px+s*L; k.counterchange(circle(x, py, 13, 60), arch, .5)
        for d in (-118, 118): k.counterchange(bar((x, py+6), (x+d, 640), 5), arch, .3)
        k.counterchange(spline([(x-146, 636), (x+146, 636), (x+104, 690), (x, 712), (x-104, 690)], sharp=(0, 1)), arch, 1)
    # left pan: fern. right pan: weights
    stem = curve((px-L+6, 634), (px-L-14, 560), (px-L+2, 460), (px-L+50, 392), (px-L+66, 420), (px-L+46, 432))
    k.stroke(stem, 6)
    for i in range(6, 72, 5):
        q, d = stem[i], stem[i+1]-stem[i]; d = d/np.hypot(*d); n = np.array([-d[1], d[0]]); l = 74*(1-i/84)**.8
        for m in (-1, 1): k.stamp(spline([q, q+d*l*.32+n*m*l*.42, q+d*l*.5+n*m*l, q+d*l*.05+n*m*l*.55], sharp=(0, 2), n=9), k.light, .5)
    x = px+L; w1 = k.stamp(poly([(x-62, 632), (x-52, 548), (x+24, 548), (x+34, 632)]), wobble=1.1); k.stamp(rect(x-31, 524, 34, 28), wobble=.8); k.stamp(circle(x-14, 514, 21, 60), wobble=.7); k.grain(w1, side=0, amount=320, depth=12)
    w2 = k.stamp(poly([(x+42, 632), (x+48, 582), (x+100, 582), (x+106, 632)]), wobble=.9); k.stamp(circle(x+74, 570, 15, 50), wobble=.6)
    # netting: every pair on the left collapses to one hub
    C, r = (1255, 320), 152; P = [(C[0]+r*math.cos(-pi/2+i*2*pi/5), C[1]+r*math.sin(-pi/2+i*2*pi/5)) for i in range(5)]
    for i in range(5):
        for j in range(i+1, 5): k.line(P[i], P[j], 1.8, dash='dot')
    for p in P: v = np.array(C)-p; k.line(np.array(p)+v*.12, np.array(C)-v*.2, 3, arrow=True)
    k.fill(path(circle(*C, 25)), k.bg); k.stamp(circle(*C, 23, 90), wobble=.8)
    for p, l in zip(P, 'ABCDE'):
        k.fill(path(circle(*p, 12)), k.bg); k.dot(*p, 9); v = (np.array(p)-C)/r; q = np.array(C)+v*(r+34); k.label(l, q[0], q[1]+11, 32, anchor='middle')
    # ledger row
    for i in range(9):
        x, y = 1075+i*46, 850; rr = 17
        if i in (0, 3, 4, 7): k.stamp(circle(x, y, rr, 60), k.light, .6)
        else: k.arc(x, y, rr, 0, 2*pi, 2.4)
    k.line((1050, 890), (1470, 890), 2.2); k.line((1050, 899), (1470, 899), 2.2)
    k.dust(150); return k, 'a balance scale with a fern on one side and brass weights on the other, beside a netting diagram'

# ---------------------------------------------------------------- ham radio
def radio():
    k = Ink(1500, 1000, PAPER, seed=5)
    a = np.linspace(pi, 2*pi, 160); arch = k.stamp(np.vstack([np.c_[400+330*np.cos(a), 560+330*np.sin(a)], poly([(730, 560), (730, 1040), (70, 1040), (70, 560)], close=False)[1:]]), wobble=2.4); k.grain(arch, side=.6, amount=1900, depth=20, spread=1)
    cx, top, bot = 430, 190, 1040; hw = lambda y: 9+(y-top)/(bot-top)*108
    parts = [bar((cx-hw(top), top), (cx-hw(bot), bot), 13), bar((cx+hw(top), top), (cx+hw(bot), bot), 13), bar((cx, 104), (cx, top+30), 9)]; ys = [top]
    while ys[-1] < bot-30: ys.append(ys[-1]+34+hw(ys[-1])*1.05)
    for y0, y1 in zip(ys[:-1], ys[1:]): parts += [bar((cx-hw(y0), y0), (cx+hw(y1), y1), 7), bar((cx+hw(y0), y0), (cx-hw(y1), y1), 7), bar((cx-hw(y1), y1), (cx+hw(y1), y1), 8)]
    for y, w in ((232, 104), (284, 132)): parts.append(bar((cx-w, y), (cx+w, y), 9)); parts += [bar((cx+s*w, y-17), (cx+s*w, y+17), 8) for s in (-1, 1)]
    for p in parts: k.counterchange(p, arch, .8)
    for i, r in enumerate((44, 76, 110)):
        for m in (0, pi): k.arc(cx, 110, r, m-.55, m+.55, 5-i)
    M = lambda p: place(p, 1060, 300, 1.2, .16)
    fore = spline([(12, -62), (70, -118), (170, -172), (268, -178), (262, -120), (214, -38), (120, 8), (14, 10)], sharp=(0, 3, 7)); hind = spline([(14, -8), (110, 6), (188, 40), (196, 104), (140, 158), (76, 132), (30, 70)], sharp=(0,))
    body = spline([(0, -96), (19, -76), (24, -34), (22, 30), (13, 110), (0, 150), (-13, 110), (-22, 30), (-24, -34), (-19, -76)], sharp=(5,))
    for f, s in ((lambda p: np.array(p, float), 1), (fl, -1)):
        h = k.stamp(M(f(hind))); k.grain(h, side=1.3, amount=520, depth=15); k.cut([M(f(curve((26, 26), (26+(x-26)*.5, 30+(y-26)*.42), (x, y)))) for x, y in ((168, 60), (168, 102), (132, 134), (88, 118))], 3.4, .6, within=h)
        w = k.stamp(M(f(fore))); k.stroke(np.vstack([w, w[:1]]), 4, k.bg); k.grain(w, side=(-1.2 if s > 0 else -1.94), amount=850, depth=15)
        k.cut([M(f(curve((22, -34), (22+(x-22)*.5, -40+(y+34)*.62), (x, y)))) for x, y in ((236, -168), (252, -142), (240, -98), (214, -54), (160, -14))], 4, .6, within=w)
        k.stamp(M(f(circle(150, -98, 23, 80))), k.bg, .9); k.stamp(M(f(circle(150, -98, 12, 50))), k.light, .7)
        q = M(f(curve((6, -88), (34, -138), (52, -196)))); k.stroke(q, 3)
        for i in range(12, len(q)-1, 4):
            d = q[i+1]-q[i]; d /= np.hypot(*d); n = np.array([-d[1], d[0]]); L = 17*math.sin(pi*(i-6)/(len(q)-4))+3
            for m in (-1, 1): k.stroke([q[i], q[i]+d*L*.7+n*m*L], 1.6)
    b = k.stamp(M(body), k.light, 1.2); k.cut([M([(-22, y), (0, y+7), (22, y)]) for y in range(0, 128, 17)], 3, 3, within=b)
    C, R = (1110, 1790), 950; G = lambda t, r=R: (C[0]+r*math.sin(t), C[1]-r*math.cos(t)); T = np.linspace(-.3, .3, 60)
    k.stroke([G(t) for t in T], 3); k.hatch(np.array([G(t, R+3) for t in T]+[G(t, R-20) for t in T[::-1]]), -.9, 9); k.stroke([G(t, R+230) for t in T*.92], 2.6, dash='dash')
    A, X, Y = G(-.22), G(0, R+230), G(.22); k.line(A, X, arrow=True); k.line(X, Y, arrow=True)
    for p in (A, X, Y): k.dot(*p, 6)
    k.label('T', A[0]-6, A[1]+60, 32, anchor='middle'); k.label('R', Y[0]+6, Y[1]+60, 32, anchor='middle'); k.label('F', X[0]+16, X[1]-16, 32); k.line(G(0, R), X, 1.6, dash='axis')
    # vu36da in morse, along the bottom
    x = 800; y = 968
    for c in ('...-', '..-', '...--', '-....', '-..', '.-'):
        for s in c: L = 26 if s == '-' else 1; k.stroke([(x, y), (x+L, y)], 9); x += L+15
        x += 20
    k.dust(140); return k, 'a radio mast, a moth and a sky-wave diagram, with a callsign in morse'

# ---------------------------------------------------------------- tunnel explainer
def tunnel():
    k = Ink(1500, 1000, PAPER, seed=61); gy = 520
    top = curve((-40, gy+6), (200, gy-10), (430, gy), (760, gy+22), (1080, gy+2), (1300, gy-14), (1540, gy+4)); ground = k.stamp(np.vstack([top, poly([(1540, gy+4), (1540, 1040), (-40, 1040), (-40, gy+6)], close=False)[1:]]), wobble=3); k.grain(ground, side=-pi/2, amount=2600, depth=26)
    tun = curve((372, gy+90), (380, 720), (520, 820), (720, 780), (900, 830), (1080, 760), (1172, 640), (1176, gy-30)); k.fill(path(k.rough(band(tun, 74, 92), 5)), k.bg, k.clip(ground))
    for x, y, r in ((560, 700, 62), (860, 690, 54)): k.fill(path(k.rough(circle(x, y, r, 200, r*.78), 4)), k.bg); 
    k.fill(path(k.rough(band(curve((560, 720), (575, 800)), 40), 2)), k.bg); k.fill(path(k.rough(band(curve((860, 700), (850, 800)), 36), 2)), k.bg)
    for i in range(3):
        for j in range(3-i): k.stamp(circle(532+j*28+i*14, 730-i*24, 12, 40), k.light, .8)
    for j in range(3): k.stamp(rect(828, 700-j*20, 64, 13), k.light, .8)
    for i in range(12, len(tun)-24, 15): k.dot(*tun[i], 5.5)
    # house, half in the ground
    H = poly([(232, 330), (372, 214), (512, 330), (492, 330), (492, gy+92), (252, gy+92), (252, 330)], step=8); h = k.counterchange(H, ground, 1.5); k.counterchange(poly([(436, 200), (470, 200), (470, 292), (436, 262)]), ground, .8)
    for x in (292, 404): inv(k, rect(x, 372, 52, 56), ground, .8); k.stamp(bar((x+26, 372), (x+26, 428), 5), k.light, .3); k.stamp(bar((x, 400), (x+52, 400), 5), k.light, .3)
    for y in (gy+36, gy+62): inv(k, bar((270, y), (474, y), 5), ground, .5)
    # hare at the far exit
    E = lambda p: place(p, 1176, gy-54, 1.5)
    ear = spline([(12, -44), (8, -110), (24, -172), (44, -186), (56, -150), (48, -90), (38, -40)], sharp=(3,))
    for f in (lambda p: np.array(p, float), fl):
        k.counterchange(E(f(ear)), ground, 1); inv(k, E(f(spline([(22, -56), (22, -110), (34, -158), (42, -112), (34, -58)], sharp=(2,)))), ground, .5)
    k.counterchange(E(spline([(0, -62), (38, -48), (54, -8), (46, 34), (20, 60), (0, 66), (-20, 60), (-46, 34), (-54, -8), (-38, -48)])), ground, 1.2)
    k.counterchange(E(spline([(-40, 52), (40, 52), (56, 130), (-56, 130)])), ground, .8)
    for s in (-1, 1): k.stamp(E(circle(s*30, -8, 7.5, 40, 10)), k.bg, .4); [k.stroke(E([(s*16, 32+d*.4), (s*78, 26+d)]), 2) for d in (-8, 4, 16)]
    k.stamp(E(spline([(-9, 22), (9, 22), (0, 33)], sharp=(0, 1, 2))), k.bg, .3)
    # what comes in bounces: equal angles
    hit = (790, gy+18); th = math.radians(38); L = 330
    I = (hit[0]-L*math.sin(th), hit[1]-L*math.cos(th)); O = (hit[0]+L*math.sin(th), hit[1]-L*math.cos(th))
    k.line(I, hit, 3, arrow=True); k.line(hit, O, 2.6, dash='dash', arrow=True); k.line((hit[0], hit[1]-6), (hit[0], hit[1]-330), 1.7, dash='axis')
    k.arc(hit[0], hit[1], 120, -pi/2-th, -pi/2, 2.2); k.arc(hit[0], hit[1], 120, -pi/2, -pi/2+th, 2.2); k.label('θ', hit[0]-54, hit[1]-138, 32, anchor='middle'); k.label('θ′', hit[0]+58, hit[1]-138, 32, anchor='middle'); k.label('N', hit[0]+14, hit[1]-312, 32)
    for i in range(9): x = 1010+i*52; (k.stamp(rect(x, 92, 26, 26), k.light, .7) if i == 6 else k.stroke(rect(x, 92, 26, 26), 2.3, close=True))
    k.dust(120); return k, 'a house with a burrow under it, a rabbit at the far exit, and rays bouncing off the ground'


# ================================================================ the rest of the site
def sheet(seed, w=1500, h=1000): return Ink(w, h, PAPER, seed)
def sun(k, x, y, r, side=2.5, amount=1900): d = k.stamp(circle(x, y, r), wobble=2.4); k.grain(d, side=side, amount=amount, depth=22); return d
def archway(k, x, y, w, bottom=1040, side=.6):
    a = np.linspace(pi, 2*pi, 160); q = k.stamp(np.vstack([np.c_[x+w*np.cos(a), y+w*np.sin(a)], poly([(x+w, y), (x+w, bottom), (x-w, bottom), (x-w, y)], close=False)[1:]]), wobble=2.4); k.grain(q, side=side, amount=1900, depth=22); return q
def node(k, x, y, r=15, on=False):
    k.fill(path(circle(x, y, r)), k.bg); (k.stamp(circle(x, y, r, 60), k.light, .5) if on is True else k.stamp(circle(x, y, r, 60), k.accent, .5) if on else None); k.arc(x, y, r, 0, 2*pi, 2.8)

def dolls():
    k = sheet(71); b = archway(k, 430, 470, 350)
    half = [(0, -200), (56, -192), (86, -146), (82, -96), (62, -64), (106, 6), (126, 90), (116, 168), (84, 204), (0, 210)]
    for x, s in ((420, 1.72), (800, 1.22), (1060, .8)):
        y = 930-208*s; D = lambda p: place(p, x, y, s); g = k.counterchange(D(mirror(spline(half, close=False))), b, 1.3)
        inv(k, D(circle(0, -130, 50, 160)), b); k.counterchange(D(spline([(-50, -132), (-34, -172), (0, -156), (34, -172), (50, -132), (30, -150), (0, -138), (-30, -150)], sharp=(0, 4))), b, .4)
        for e in (-18, 18): k.counterchange(D(circle(e, -124, 5.5, 30)), b, .2)
        k.counterchange(D(band(curve((-12, -104), (0, -98), (12, -104)), 4)), b, .2)
        inv(k, D(band(curve((-104, 2), (0, 18), (104, 2)), 9)), b)
        for i in range(5): t = -pi/2+i*2*pi/5; inv(k, D(circle(30*math.cos(t), 104+30*math.sin(t), 21, 60)), b, .5)
        k.counterchange(D(circle(0, 104, 13, 50)), b, .3); k.grain(g, side=0, amount=int(240*s), depth=10)
    P = [(1010, 190), (1210, 120), (1390, 220), (1210, 330)]
    for i, j in ((0, 1), (1, 2), (2, 1), (1, 3), (3, 0)):
        a, c = np.array(P[i], float), np.array(P[j], float); u = (c-a)/np.hypot(*(c-a)); n = np.array([-u[1], u[0]])*(9 if (i, j) in ((1, 2), (2, 1)) else 0); k.line(a+u*30+n, c-u*30+n, 2.6, arrow=True, dash='dash' if j == 0 else None)
    for i, p in enumerate(P): node(k, *p, 20, True if i == 1 else 'a' if i == 3 else False)
    for i in range(8): x = 1190+i*34; k.stamp(rect(x, 900, 20, 20), k.light, .6) if i % 3 else k.stroke(rect(x, 900, 20, 20), 2.2, close=True)
    k.dust(150); return k, 'nesting dolls in three sizes beside a small state diagram'

def mountain():
    k = sheet(72); b = sun(k, 890, 400, 300, side=-.6)
    r = poly([(-40, 830), (120, 700), (250, 590), (330, 480), (430, 470), (540, 620), (640, 560), (760, 360), (850, 210), (900, 250), (1010, 430), (1100, 480), (1210, 640), (1330, 700), (1540, 850), (1540, 1040), (-40, 1040)], step=14); m = k.counterchange(r, b, 4)
    k.grain(m, side=.4, amount=1300, depth=26); z = curve((560, 1010), (900, 930), (620, 850), (960, 770), (700, 690), (960, 610), (770, 540), (920, 470), (810, 400), (868, 330), (846, 262)); inv(k, band(z, 26, 5), b, 1)
    k.cut([curve((1010, 440), (1040, 600), (1140, 760)), curve((330, 500), (300, 640), (190, 800)), curve((1200, 650), (1210, 780), (1290, 900)), curve((440, 490), (470, 640), (420, 780))], 8, 1, within=m)
    G = lambda p: place(p, 385, 424, 1.02); k.stamp(G(spline([(-74, -48), (-20, -58), (26, -56), (42, -84), (26, -128), (54, -98), (64, -98), (92, -78), (86, -68), (66, -62), (60, -32), (52, -8), (54, 52), (40, 52), (36, 0), (-34, -4), (-40, 54), (-54, 54), (-56, 0), (-72, -20), (-88, -40)], sharp=(4, 7, 12, 13, 16, 17, 20))), k.light, .8); k.cut([G([(78, -68), (74, -50)])], 4, 1)
    A = (70, 330); B = (330, 330); Q = (330, 150); k.line(A, B); k.line(B, Q); k.line(A, Q, dash='dash'); k.arc(*A, 74, -math.atan2(180, 260), 0, 2.2); k.stroke([(312, 330), (312, 312), (330, 312)], 2.2); k.label('θ', 158, 320, 32); k.label('h', 344, 250, 32); k.label('l', 180, 226, 32)
    for i in range(9): k.stamp(circle(1140+i*36, 120-26*math.sin(i*.8), 5+3*(i % 3), 30), k.light, .4)
    k.dust(150); return k, 'a mountain with a long winding path to the top, and a goat already up there'

def strata():
    k = sheet(73); w = lambda y, a=16, f=.006, p=0: [(x, y+a*math.sin(x*f+p)+a*.4*math.sin(x*f*2.7+p*2)) for x in np.linspace(-40, 1540, 90)]
    b = k.stamp(np.vstack([w(520), poly([(1540, 520), (1540, 1040), (-40, 1040), (-40, 520)], close=False)[1:]]), wobble=2.5); k.grain(b, side=-pi/2, amount=2300, depth=24)
    for y, h, p in ((640, 11, .6), (668, 5, .6), (770, 30, 1.4), (884, 9, 2.2)): k.fill(path(k.rough(band(np.array(w(y, 16, .006, p)), h), 1.6)), k.bg, k.clip(b))
    for i in range(46): x = 20+i*33; k.dot(x, 714+16*math.sin(x*.006+1), 3.6, k.bg)
    for i in range(26): x = 10+i*60; k.cut([[(x, 936), (x+24, 930)], [(x+30, 962), (x+54, 956)]], 6, 2)
    for x, y, r, c in ((1130, 846, 64, k.light), (860, 706, 40, k.light), (205, 846, 46, k.light)):
        s = k.stamp(circle(x, y, r, 200), c, 1.6); th = np.linspace(0, 2*pi*3, 160); k.cut([np.c_[x+r*np.exp(-.17*th)*np.cos(th+1), y+r*np.exp(-.17*th)*np.sin(th+1)]], r*.11, 2, within=s); k.cut([[(x+r*np.exp(-.17*t)*math.cos(t+1), y+r*np.exp(-.17*t)*math.sin(t+1)), (x+r*.62*np.exp(-.17*t)*math.cos(t+1.1), y+r*.62*np.exp(-.17*t)*math.sin(t+1.1))] for t in np.arange(.2, 9, .42)], 3, .6, within=s)
    H = lambda p: place(p, 500, 460, 1.18, .06); k.counterchange(H(mirror(np.vstack([poly([(0, -318), (140, -318), (140, -284), (112, -284)], close=False), spline([(112, -284), (106, -190), (62, -78), (13, -10), (13, 10), (62, 78), (106, 190), (112, 284)], close=False), poly([(112, 284), (140, 284), (140, 318), (0, 318)], close=False)]))), b, 1.4)
    inv(k, H(mirror(spline([(0, -190), (86, -186), (52, -92), (5, -14), (3, 40), (0, 40)], close=False))), b, 1); inv(k, H(mirror(spline([(0, 130), (30, 150), (74, 214), (92, 268), (0, 268)], close=False, sharp=(3,)))), b, 1)
    k.line((830, 380), (1440, 380), arrow=True); k.stroke(curve((850, 340), (960, 310), (1040, 330), (1130, 230), (1220, 200)), 3.2); k.stroke(curve((1220, 200), (1300, 210), (1400, 120)), 2.8, dash='dot'); k.line((1220, 130), (1220, 412), 1.7, dash='dash'); k.dot(1220, 200, 7)
    for i in range(12): k.line((850+i*46, 380), (850+i*46, 394), 2)
    k.label('t', 1212, 446, 34); k.label('?', 1318, 164, 34)
    k.dust(130); return k, 'an hourglass standing in layers of rock with fossils, beside a line that is only known up to today'

def cans():
    k = sheet(74); b = sun(k, 380, 560, 300)
    A, B = (478, 548), (1090, 452)
    k.counterchange(band(np.array([A, B], float), 5), b, .4)
    def can(x, y, r, on):
        T = lambda p: place(p, x, y, 1, r); f = (lambda p, w=1: k.counterchange(T(p), b, w)); g = lambda p, w=.6: inv(k, T(p), b, w); f(poly([(-92, -104), (92, -104), (92, 104), (-92, 104)])); f(circle(on*92, 0, 34, 200, 104)); f(circle(-on*92, 0, 34, 200, 104)); g(circle(-on*92, 0, 24, 200, 88))
        for q in (-40, -14, 14, 40): g(band(curve((q-on*4, -100), (q+on*18, 0), (q-on*4, 100)), 6))
    can(370, 565, -.16, 1); can(1200, 435, -.16, -1)
    for i, r in enumerate((60, 96, 134)): k.arc(1316, 416, r, -.75, .45, 6-i)
    wren(k, 740, 459, .9); wren(k, 960, 432, .74, True, k.accent)
    for i in range(23):
        for j in range(17):
            u, v = (i-11)/10.4, (j-8)/7.8; d = math.hypot(u, v); dark = math.hypot((abs(u)-.36)/.15, (v+.24)/.22) < 1 or (abs(math.hypot(u, v+.02)-.56) < .1 and v > .2)
            if d < 1: k.stamp(circle(1000+i*18, 640+j*18, 2.2 if dark else 7.6-2.4*d, 12), k.accent if dark else k.light, .2)
    k.stroke([(560+i*2.2, 210-46*math.sin(i*.12)*math.exp(-((i-85)/52)**2)) for i in range(170)], 3); k.line((540, 210), (960, 210), 1.6, dash='axis'); k.label('f', 972, 220, 32)
    for i in range(6): k.stamp(rect(70+i*44, 90, 28, 12), k.light if i != 3 else k.accent, .6)
    k.dust(150); return k, 'two tin-can telephones on one string, two wrens sitting on it, and a face made of dots'

def bucket():
    k = sheet(75); b = archway(k, 480, 500, 330, side=2.6); X = lambda p: place(p, 640, 690, 1.2)
    k.counterchange(X(band(curve((-170, -120), (-120, -270), (0, -330), (120, -270), (170, -120)), 11)), b, .7)
    k.counterchange(X(np.vstack([poly([(-182, -130), (182, -130), (150, 200)], close=False), spline([(150, 200), (0, 226), (-150, 200)], close=False)])), b, 1.4); k.counterchange(X(circle(0, -130, 184, 300, 44)), b, 1); inv(k, X(circle(0, -130, 160, 300, 31)), b, .8)
    for y, w in ((-30, 172), (110, 158)): inv(k, X(band(curve((-w, y-8), (0, y+34), (w, y-8)), 9)), b)
    F = [(-128, 0), (-70, -44), (10, -50), (74, -20), (108, 0), (160, -46), (150, 0), (166, 44), (108, 6), (70, 30), (0, 46), (-76, 34)]
    def fish(x, y, s, r, c):
        q = k.stamp(place(spline(F, sharp=(0, 5, 7)), x, y, s, r), c, 1); d = k.bg; k.stamp(place(circle(-82, -10, 8, 40), x, y, s, r), d, .3); k.cut([place(curve((-44, -34), (-32, 0), (-48, 30)), x, y, s, r)]+[place(curve((a, -26), (a+14, 0), (a, 24)), x, y, s, r) for a in (-10, 22, 54)], 5*s, 1.5, d, within=q); k.grain(q, side=1.5, amount=int(300*s), depth=9)
    fish(700, 200, 1.02, 1.0, k.light); fish(905, 330, .72, .75, k.accent)
    for i in range(4): k.stroke(circle(640, 555, 40+i*30, 80, 7+i*5.4)[:], 2, k.light if i == 9 else k.bg) if False else None
    for i, d in enumerate('4821'):
        x = 1010+i*104; k.stroke(k.rough(poly([(x, 470), (x+86, 470), (x+86, 600), (x, 600)]), .8, 24), 3, close=True); k.label(d, x+43, 562, 84, k.accent if i == 2 else k.light, anchor='middle'); k.label(str((int(d)+9) % 10), x+43, 448, 34, anchor='middle'); k.label(str((int(d)+1) % 10), x+43, 640, 34, anchor='middle')
    k.line((990, 535), (1436, 535), 1.5, dash='axis')
    for i in range(10): (k.stamp(rect(1010+i*41, 850, 26, 18), k.light, .5) if i < 1 else k.stroke(rect(1010+i*41, 850, 26, 18), 2.1, close=True))
    k.dust(150); return k, 'a fish diving into a bucket, beside a four-digit dial'

def maze():
    k = sheet(76); n, m, c = 9, 11, 78; x0, y0 = 76, 70; b = k.stamp(rect(x0-24, y0-24, m*c+48, n*c+48), wobble=4); k.grain(b, side=2.4, amount=2300, depth=26)
    rg = np.random.default_rng(8); seen = {(0, 0)}; stk = [(0, 0)]; op = set(); par = {}
    while stk:
        x, y = stk[-1]; nb = [(x+dx, y+dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x+dx < m and 0 <= y+dy < n and (x+dx, y+dy) not in seen]
        if not nb: stk.pop(); continue
        q = nb[rg.integers(len(nb))]; seen.add(q); op.add(((x, y), q)); op.add((q, (x, y))); par[q] = (x, y); stk.append(q)
    end = (m-1, 3); P = lambda x, y: (x0+x*c, y0+y*c); W = []
    for x in range(m):
        for y in range(n):
            if y == 0: W.append((P(x, 0), P(x+1, 0)))
            if x == 0: W.append((P(0, y), P(0, y+1)))
            if ((x, y), (x+1, y)) not in op and (x, y) != end: W.append((P(x+1, y), P(x+1, y+1)))
            if ((x, y), (x, y+1)) not in op: W.append((P(x, y+1), P(x+1, y+1)))
    for p, q in W: d = np.sign(np.array(q)-p)*6; k.stamp(bar(np.array(p)-d, np.array(q)+d, 12), k.bg, .7)
    t = end; way = [(x0+(m+.4)*c, y0+(end[1]+.5)*c)]
    while True:
        way.append((P(*t)[0]+c/2, P(*t)[1]+c/2))
        if t == (0, 0): break
        t = par[t]
    way = np.array(way); d = np.r_[0, np.cumsum(np.hypot(*np.diff(way, axis=0).T))]
    for q in np.arange(26, d[-1], 26): k.dot(np.interp(q, d, way[:, 0]), np.interp(q, d, way[:, 1]), 5.2, k.bg if False else k.light)
    M = lambda p: place(p, 1088, y0+(end[1]+.5)*c-2, 1.05); k.stroke(M(curve((-84, 20), (-150, 34), (-180, 4), (-232, 14))), 7); k.stamp(M(spline([(-104, 22), (-92, -28), (-30, -62), (34, -50), (76, -18), (116, 12), (98, 26), (40, 36), (-50, 38)], sharp=(5,))), k.light, 1); k.stamp(M(circle(36, -50, 23, 70)), k.light, .6); k.stamp(M(circle(38, -50, 13, 50)), k.accent, .4); k.stamp(M(circle(78, -6, 5, 30)), k.bg, .2)
    for a in (-6, 6): k.stroke(M([(104, 14), (150, 12+a*2)]), 1.8)
    y = 700; v = [0, 34, 10, 58, 40, 88, 66, 112]
    for i in range(len(v)):
        x = 1030+i*56; o = y-v[i]; u = o-(38 if i % 2 else -28); k.line((x, min(o, u)-26), (x, max(o, u)+24), 2.6); (k.stamp(rect(x-13, min(o, u), 26, abs(o-u)), k.accent if i % 2 else k.light, .8))
    k.line((1000, 860), (1460, 860), 2.4, arrow=True); k.line((1000, 860), (1000, 500), 2.4, arrow=True); k.label('t', 1444, 900, 32); k.label('Q', 962, 520, 32)
    for i in range(6): k.stamp(rect(1040+i*62, 110, 40, 12), k.light if i % 4 else k.accent, .6)
    k.dust(140); return k, 'a mouse that has found its way out of a maze, above a row of candlesticks'

def owl():
    k = sheet(77); b = sun(k, 440, 500, 345, side=2.8); O = lambda p: place(p, 610, 520, 1.42)
    o = k.counterchange(O(mirror(spline([(0, -226), (62, -222), (128, -284), (136, -190), (156, -60), (154, 90), (112, 222), (56, 286), (0, 300)], close=False, sharp=(2,)))), b, 1.5)
    for s in (-1, 1):
        f = lambda p: O(np.array(p, float)*[s, 1]); inv(k, f(circle(62, -134, 62, 200)), b, .8); k.counterchange(f(circle(62, -134, 44, 160)), b, .6); inv(k, f(circle(62, -134, 30, 100)), b, .5); k.counterchange(f(circle(62, -134, 17, 60)), b, .3)
        inv(k, f(band(curve((150, -40), (118, 70), (122, 190), (92, 240)), 6, 2)), b)
        for q in (24, 44): k.counterchange(f(bar((q, 286), (q+4, 326), 11)), b, .5)
    inv(k, O(spline([(-17, -100), (17, -100), (0, -54)], sharp=(0, 1, 2))), b, .4)
    for r in range(6):
        for c in range(-3, 4):
            x, y = c*30+(r % 2)*15, -20+r*36
            if abs(x) < 104-r*9: inv(k, O(band(curve((x-11, y), (x, y+13), (x+11, y), n=7), 5)), b, .2)
    k.counterchange(bar((180, 992), (1010, 984), 16), b, 1)
    g = O([(62, -134)])[0]; k.arc(*g, 112, 0, 2*pi, 13); k.stamp(bar(g+[84, 78], g+[232, 214], 26, 34), k.light, 1); k.arc(g[0], g[1], 98, 3.5, 4.3, 3)
    v = [(0, 60, 1), (1, 96, 0), (2, 70, 1), (3, 128, 1), (4, 104, 0), (5, 176, 1), (6, 150, 0), (7, 214, 1)]
    for i, h, u in v: x = 1040+i*54; y = 480-h; k.line((x, y-48), (x, y+54), 2.4); k.stamp(rect(x-14, y-26, 28, 54), k.accent if u else k.light, .8)
    k.stroke(curve(*[(1040+i*54, 500-h*.9+30) for i, h, _ in v]), 2.4, dash='dash'); k.line((1000, 560), (1460, 560), 2.4)
    for i in range(16): k.line((1010+i*28, 560), (1010+i*28, 574 if i % 5 else 588), 2)
    for i in range(7): k.dot(1040+i*56, 860+14*math.sin(i), 4+(i % 3)*3)
    k.dust(150); return k, 'an owl looking through a magnifying glass at a candlestick chart'

def sprout():
    k = sheet(78); b = sun(k, 660, 390, 320, side=-.5); P = lambda p: place(p, 560, 690, 1, -.1)
    st = curve((566, 470), (560, 380), (600, 290), (580, 190), (610, 110)); k.counterchange(band(st, 13, 5), b, .7)
    for t, s, L in ((14, 1, 180), (28, -1, 190), (44, 1, 165), (58, -1, 140), (74, 1, 110), (86, -1, 62)):
        q = st[t]; a = -.42 if s > 0 else pi+.42; lf = place(spline([(0, 0), (L*.3, -L*.21), (L*.72, -L*.17), (L, 0), (L*.66, L*.14), (L*.28, L*.12)], sharp=(0, 3)), *q, 1, a); k.counterchange(lf, b, 1); inv(k, place(band(curve((L*.06, 0), (L*.5, -L*.02), (L*.9, 0)), 5, 1), *q, 1, a), b, .2)
    r = 34; box = np.vstack([np.c_[x+r*np.cos(a), y+r*np.sin(a)] for x, y, a in ((116-0, -196, np.linspace(-pi/2, 0, 20)), (116, 196, np.linspace(0, pi/2, 20)), (-116, 196, np.linspace(pi/2, pi, 20)), (-116, -196, np.linspace(pi, 1.5*pi, 20)))])
    k.counterchange(P(poly(box, step=8)), b, 1.2); inv(k, P(rect(-128, -168, 256, 330)), b, 1); k.counterchange(P(rect(-26, -206, 52, 9)), b, .3); inv(k, P(circle(0, 196, 13, 60)), b, .3)
    for i, (w, o) in enumerate(((150, -1), (110, 1), (170, -1), (90, 1))): y = -140+i*74; k.counterchange(P(rect(-108 if o < 0 else 108-w, y, w, 46)), b, .8)
    rg = np.random.default_rng(4); N = [(960, 700), (1060, 610), (1060, 790), (1180, 560), (1190, 690), (1180, 850), (1310, 620), (1320, 770), (1420, 700)]
    for i, j in ((0, 1), (0, 2), (1, 3), (1, 4), (2, 4), (2, 5), (3, 6), (4, 6), (4, 7), (5, 7), (6, 8), (7, 8)): k.line(N[i], N[j], 2.4, dash='dot' if (i+j) % 4 == 0 else None)
    for i, p in enumerate(N): node(k, *p, 14 if i % 3 else 19, True if i in (0, 6) else 'a' if i in (4, 5, 8) else False)
    k.stroke(curve((708, 760), (800, 780), (860, 720), (938, 702)), 2.6, dash='dash'); k.label('m', 1120, 520, 32); k.label('s', 1400, 660, 32)
    for i in range(7): k.arc(1120+i*46, 160, 13, 0, 2*pi, 2.3) if i % 3 else k.stamp(circle(1120+i*46, 160, 13, 50), k.light, .5)
    k.dust(150); return k, 'a plant growing out of a phone, its roots drawn as a small network'

def books():
    k = sheet(79); b = k.stamp(poly([(-40, -40), (560, -40), (610, 250), (560, 520), (640, 780), (590, 1040), (-40, 1040)], step=12), wobble=5); k.grain(b, side=.2, amount=2100, depth=24)
    y = 920
    for i, (x, w, h, r) in enumerate(((190, 700, 104, 0), (250, 640, 84, .01), (170, 690, 120, -.012), (300, 560, 78, .02), (230, 600, 98, -.02))):
        y -= h+3; T = lambda p: place(p, x, y, 1, r); k.counterchange(T(poly([(0, 0), (w, 0), (w-14, h/2), (w, h), (0, h), (-16, h/2)])), b, 1.4); [inv(k, T(rect(q, 4, 13, h-8)), b, .6) for q in (52, 82, w-110)]; inv(k, T(rect(w*.32, h*.34, w*.3, h*.32)), b, .6) if i % 2 == 0 else [inv(k, T(circle(w*.36+j*48, h/2, 11, 40)), b, .4) for j in range(4)]
    w = curve((640, 330), (690, 250), (770, 290), (820, 210), (900, 196)); wm = k.stamp(band(w, 62, 54), k.light, 1.2); k.stamp(circle(*w[-1], 36, 90), k.light, .8); k.cut([[w[i]+n*40, w[i]-n*40] for i in range(8, len(w)-4, 9) for n in [np.array([-(w[i+1]-w[i])[1], (w[i+1]-w[i])[0]])/np.hypot(*(w[i+1]-w[i]))]], 5, 5, within=wm); k.stamp(circle(912, 188, 6, 30), k.bg, .2); k.stroke(curve((892, 214), (908, 220), (922, 208)), 3.4, k.bg)
    g = [(912, 188)]; [k.arc(912+d, 188, 17, 0, 2*pi, 3.4, k.bg) for d in (0,)]
    R = (1230, 420); L1 = [(1130, 530), (1330, 530)]; L2 = [(1080, 640), (1180, 640), (1280, 640), (1380, 640)]
    for p in L1: k.line(R, p)
    for i, p in enumerate(L2): k.line(L1[i//2], p, dash='dot' if i == 2 else None)
    for p in (R, *L1): node(k, *p, 17)
    for i, p in enumerate(L2): node(k, *p, 15, 'a' if i in (0, 2) else True)
    k.line((1050, 585), (1440, 585), 1.5, dash='axis'); k.label('k', 1262, 412, 32)
    for i in range(20): k.stamp(rect(1060+(i % 10)*38, 850+(i//10)*36, 24, 18), k.accent if i in (3, 14) else k.light, .5)
    k.dust(150); return k, 'a bookworm coming out of a stack of old books, beside a search tree'

def suitcase():
    k = sheet(80); a = np.linspace(pi, 2*pi, 80); b = k.stamp(poly([(120, 1040), (120, 330), (150, 330), (150, 250), (210, 250), (228, 190), (246, 250), (330, 250), (360, 180), (500, 140), (640, 180), (670, 250), (754, 250), (772, 190), (790, 250), (850, 250), (850, 330), (880, 330), (880, 1040)], step=9), wobble=2.4); k.grain(b, side=2.6, amount=2100, depth=22)
    k.fill(path(k.rough(np.vstack([np.c_[500+126*np.cos(a), 560+150*np.sin(a)], [(626, 1040), (374, 1040)]]), 2, 40)), k.bg); [k.fill(path(k.rough(np.vstack([np.c_[x+48*np.cos(a), 620+58*np.sin(a)], [(x+48, 800), (x-48, 800)]]), 1.4, 40)), k.bg) for x in (238, 762)]
    k.cut([[(120, 340), (880, 340)], [(120, 366), (880, 366)]], 6, 6); k.cut([[(x, 290), (x, 326)] for x in range(170, 850, 34)], 7, 7)
    T = lambda p: place(p, 800, 760, 1.08, .03); k.counterchange(T(poly([(-80, -168), (-80, -218), (80, -218), (80, -168), (52, -168), (52, -192), (-52, -192), (-52, -168)])), b, 1); c = k.counterchange(T(poly([(-236, -168), (236, -168), (250, -150), (250, 158), (236, 176), (-236, 176), (-250, 158), (-250, -150)])), b, 1.6)
    for x in (-150, 150): inv(k, T(rect(x-19, -166, 38, 340)), b, .8); k.counterchange(T(rect(x-13, -20, 26, 34)), b, .5)
    inv(k, T(circle(0, 40, 62, 200)), b, .9); k.counterchange(T(circle(0, 40, 46, 160)), b, .7); inv(k, T(spline([(-30, 48), (0, 8), (30, 48), (0, 38)], sharp=(0, 1, 2, 3))), b, .4); k.grain(c, side=0, amount=300, depth=12)
    p0, p1 = (980, 420), (1430, 300); t = np.linspace(0, 1, 60); ar = np.c_[p0[0]+(p1[0]-p0[0])*t, p0[1]+(p1[1]-p0[1])*t-230*np.sin(pi*t)]; k.stroke(ar, 2.8, dash='dash'); node(k, *p0, 13, True); node(k, *p1, 13, 'a'); k.line((960, 420), (1450, 420), 1.6, dash='axis'); k.label('A', 962, 474, 32); k.label('B', 1440, 350, 32)
    G = lambda p: place(p, 1185, 128, 1, -.05); k.stamp(G(spline([(-120, -34), (-66, -40), (-14, 0), (0, 6), (14, 0), (66, -40), (120, -34), (62, -18), (22, 22), (0, 30), (-22, 22), (-62, -18)], sharp=(0, 6))), k.light, .8)
    for i in range(18): k.stamp(rect(1130+(i % 9)*34, 880+(i//9)*34, 16, 16), k.light, .5) if (i*7) % 5 else k.dot(1138+(i % 9)*34, 888+(i//9)*34, 2.4)
    k.dust(150); return k, 'a suitcase in front of a stone gateway, a gull, and a dashed flight path'

def apples():
    k = sheet(81); b = sun(k, 380, 560, 310, side=2.3)
    whole = [(0, -72), (42, -100), (98, -90), (126, -30), (112, 52), (66, 114), (26, 124), (0, 112)]; core = [(0, -72), (42, -100), (88, -92), (56, -58), (30, -14), (28, 30), (58, 78), (70, 108), (26, 124), (0, 112)]
    def apple(x, y, s, pts, seeds=0):
        A = lambda p: place(p, x, y, s); q = k.counterchange(A(mirror(spline(pts, close=False, sharp=(0,)))), b, 1.3); k.counterchange(A(band(curve((0, -70), (6, -110), (24, -140)), 11, 8)), b, .4); k.counterchange(A(spline([(12, -112), (52, -150), (104, -146), (72, -112)], sharp=(0, 2))), b, .6); return A, q
    A, q = apple(470, 570, 1.75, whole); inv(k, A(band(curve((-88, -40), (-96, 10), (-74, 60)), 13, 3)), b, .4); k.grain(q, side=0, amount=500, depth=14)
    A, q = apple(860, 640, 1.25, whole); [k.fill(path(k.rough(A(circle(cx, cy, r, 80)), 1.2)), k.bg) for cx, cy, r in ((-122, -46, 40), (-128, 4, 38), (-96, 88, 46), (116, 66, 44))]; [k.stamp(A(spline([(e, 6), (e*1.5, 24), (e, 42), (e*.3, 24)], sharp=(0,))), k.bg, .2) for e in (-12, 12)]
    A, q = apple(1130, 696, .92, core); [k.stamp(A(spline([(e, -8), (e*1.6+3, 10), (e, 26), (e*.4-2, 10)], sharp=(0,))), k.bg, .2) for e in (-9, 9)]
    k.counterchange(bar((60, 802), (1440, 806), 9), b, 1)
    k.line((960, 420), (1450, 420), 2.4, arrow=True); k.line((960, 420), (960, 90), 2.4, arrow=True); x = np.linspace(960, 1420, 50); k.stroke(np.c_[x, 400-(x-960)*.58+13*np.sin(x*.05)], 3.2, dash='dash'); k.stroke(np.c_[x, 400-(x-960)*.1+13*np.sin(x*.05)], 3.4); k.line((1420, 150), (1420, 336), 1.8, arrow=True); k.label('c', 1436, 250, 32); k.label('g', 1300, 172, 32); k.label('n', 1300, 346, 32)
    for i in range(9): k.stamp(rect(1010+i*48, 900, 28-i*2.4, 11), k.light, .5)
    k.dust(150); return k, 'an apple, then a bitten apple, then a core, beside two curves that drift apart'

def greenhouse():
    k = sheet(82); b = sun(k, 420, 440, 300, side=-2.4); x0, x1, y0, y1, top = 210, 1010, 420, 900, 170; f = lambda p, q, w=9: k.counterchange(bar(p, q, w), b, .6); cx = (x0+x1)/2
    f((x0-40, y1), (x1+40, y1), 18)
    for x in np.linspace(x0, x1, 7): t = abs(x-cx)/(cx-x0); f((x, top+(y0-top)*t), (x, y1), 7)
    for p in ((x0-22, y0+13), (x1+22, y0+13)): f(p, (cx, top), 14)
    f((x0, y0+8), (x1, y0+8), 9); f((x0, 660), (x1, 660), 6); f((cx-200, (y0+top)/2+2), (cx+200, (y0+top)/2+2), 6)
    def pot(x, s): k.counterchange(place(poly([(-46, -66), (46, -66), (46, -48), (36, -48), (28, 0), (-28, 0), (-36, -48), (-46, -48)]), x, y1-8, s), b, .9)
    def leaf(q, L, a, c=None): p = place(spline([(0, 0), (L*.4, -L*.24), (L, 0), (L*.4, L*.16)], sharp=(0, 2)), *q, 1, a); (k.stamp(p, c, .8) if c else k.counterchange(p, b, .8))
    pot(310, 1.05); s = curve((310, 826), (306, 780), (312, 746)); k.counterchange(band(s, 7, 4), b, .3); leaf(s[-1], 46, -.5); leaf(s[-1], 46, pi+.5)
    pot(545, 1.45); s = curve((545, 800), (540, 680), (556, 560), (540, 450)); k.counterchange(band(s, 12, 5), b, .5); [leaf(s[i], L, a) for i, L, a in ((14, 120, -.3), (22, 126, pi+.3), (32, 112, -.4), (42, 108, pi+.4), (52, 86, -.5), (60, 70, pi+.6), (65, 60, -1.5))]
    pot(860, 1.15); s = curve((860, 826), (866, 740), (900, 690), (950, 700), (958, 740)); k.stroke(s, 7); [leaf(s[i], 44, a, k.light) for i, a in ((40, 1.4), (60, 1.8), (84, 1.6))]; [k.stamp(circle(x, y1-22, 8, 20), k.light, .8) for x in (918, 952, 976)]
    for i, h in enumerate((30, 74, 140, 214, 232)): x = 1130+i*70; k.line((x, 560), (x, 560-h), 5); k.dot(x, 560-h, 9, k.accent if i == 3 else k.light)
    k.line((1090, 560), (1460, 560), 2.4); k.stroke(curve((1130, 530), (1200, 486), (1270, 420), (1340, 346), (1410, 328)), 2.2, dash='dot'); k.label('h', 1100, 380, 32)
    for i in range(7): k.stroke(rect(1120+i*48, 800, 28, 28), 2.3, close=True) if i > 3 else k.stamp(rect(1120+i*48, 800, 28, 28), k.light if i != 2 else k.accent, .6)
    k.dust(150); return k, 'a greenhouse with a seedling, a full-grown plant and a wilted one, all on show'

def tortoise():
    k = sheet(83); a = np.linspace(pi, 2*pi, 260); cx, cy = 560, 740
    B = lambda p: place(p, cx, cy); bd = k.stamp(B(spline([(-430, 26), (-300, 0), (300, -10), (380, -70), (450, -150), (540, -170), (600, -130), (604, -86), (552, -52), (500, -20), (450, 60), (300, 96), (-280, 90), (-360, 60)], sharp=(0,))), k.light, 1.6); k.stamp(B(circle(552, -122, 9, 40)), k.bg, .3); k.stroke(B(curve((602, -92), (570, -82), (546, -88))), 4, k.bg)
    for x, r in ((-280, .1), (-150, -.05), (190, .08), (330, -.12)): k.grain(k.stamp(place(poly([(-52, -20), (52, -20), (60, 130), (74, 156), (-56, 156)]), cx+x, cy+60, 1, r), k.light, 1.5), side=pi/2, amount=240, depth=10)
    sh = k.stamp(np.vstack([np.c_[cx-20+390*np.cos(a), cy+20+390*np.sin(a)], spline([(cx+370, cy+20), (cx+330, cy+58), (cx-20, cy+72), (cx-370, cy+58), (cx-410, cy+20)], close=False)]), wobble=2.4); k.grain(sh, side=2.7, amount=1900, depth=24)
    cs = [(-20, -330, 86), (-190, -238, 92), (150, -238, 92), (-20, -160, 100), (-318, -84, 74), (278, -84, 74), (-20, 0, 0)]
    for x, y, r in cs:
        if r: h = poly([(cx+x+r*math.cos(i*pi/3), cy+y+r*.86*math.sin(i*pi/3)) for i in range(6)], step=8); k.stroke(k.rough(h, 1.6, 40), 8, k.bg, close=True); k.stroke(k.rough(place(h-[cx+x, cy+y], cx+x, cy+y, .55), 1, 30), 4, k.bg, close=True)
    k.cut([curve((cx-400, cy+18), (cx-20, cy+34), (cx+360, cy+18))], 9, 9, within=sh)
    X, Y, R = 850, 300, 128; k.counterchange(circle(X, Y, R+20), sh, 1.2); inv(k, circle(X, Y, R), sh, 1); k.counterchange(rect(X-15, Y-R-52, 30, 36), sh, .6); k.counterchange(rect(X-34, Y-R-68, 68, 22), sh, .6)
    for i in range(12): t = i*pi/6; k.counterchange(bar((X+108*math.cos(t), Y+108*math.sin(t)), (X+(88 if i % 3 else 78)*math.cos(t), Y+(88 if i % 3 else 78)*math.sin(t)), 7), sh, .3)
    k.counterchange(bar((X, Y+16), (X+46, Y-78), 9, 4), sh, .3); k.counterchange(circle(X, Y, 11, 40), sh, .3)
    k.line((1130, 500), (1450, 500), 2.4, arrow=True); k.line((1130, 500), (1130, 180), 2.4, arrow=True); k.stroke(curve((1130, 500), (1180, 320), (1260, 262), (1420, 250)), 3.2); k.stroke(curve((1130, 500), (1300, 470), (1370, 380), (1420, 204)), 2.8, dash='dash'); k.label('t', 1430, 540, 32); k.label('n', 1092, 200, 32)
    for i in range(9): k.stamp(place(circle(0, 0, 11, 30, 7), 1090+i*42, 930+(i % 2)*18, 1, .3), k.light, .4)
    k.dust(150); return k, 'a tortoise with a stopwatch on its shell, beside two learning curves'

def quill():
    k = sheet(84); b = sun(k, 760, 430, 330, side=-.5); Q = lambda p: place(p, 520, 640, 1.2, .62)
    rt = [(0, -480), (44, -430), (76, -330), (84, -210), (66, -90), (30, 0), (8, 40), (0, 40)]; lf = [(0, 40), (-20, 10), (-70, -70), (-96, -190), (-88, -320), (-46, -430), (0, -480)]; o = np.vstack([spline(rt, close=False), spline(lf, close=False)]); f = k.counterchange(Q(o), b, 1.4)
    cu = [curve((0, y), (s*w*.6, y-34), (s*w, y-76)) for y in range(-400, 20, 24) for s, w in ((1, 92), (-1, 104))]
    for c in cu: inv(k, Q(band(c, 4.5, 1.2)), b, .2)
    for y, s in ((-150, 1), (-270, -1), (-60, -1)): inv(k, Q(spline([(s*10, y), (s*116, y-92), (s*116, y-66)], sharp=(0, 1, 2))), b, .5)
    k.counterchange(Q(band(curve((0, -470), (4, -200), (0, 60), (-6, 190)), 5, 13)), b, .4)
    k.stamp(Q(spline([(-14, 180), (6, 180), (4, 214), (-8, 246)], sharp=(0, 1, 3))), k.light, .4)
    I = lambda p: place(p, 330, 842, 1.1); w = k.stamp(I(poly([(-116, 100), (-116, -10), (-70, -40), (-44, -40), (-44, -76), (44, -76), (44, -40), (70, -40), (116, -10), (116, 100)])), wobble=1.6); k.grain(w, side=0, amount=500, depth=14); k.fill(path(k.rough(I(circle(0, -76, 44, 80, 10)), .8)), k.bg); k.cut([I([(-104, 34), (104, 34)]), I([(-104, 50), (104, 50)])], 5, 5); k.stamp(I(rect(-54, -90, 108, 16)), k.light, .6) if False else None
    x = np.linspace(0, 1, 160); k.stroke(np.c_[640+x*430, 880-46*np.sin(x*26)*np.exp(-2*x)-x*10], 5); k.line((620, 926), (1120, 926), 1.8, dash='axis')
    N = lambda p: place(p, 1300, 420, 1); k.stroke(N(spline([(-54, -170), (54, -170), (46, 20), (0, 190), (-46, 20)], sharp=(0, 1, 3))), 3, close=True); k.arc(1300, 420, 15, 0, 2*pi, 2.6); k.line((1300, 435), (1300, 606), 2.6); k.line((1300, 210), (1300, 650), 1.6, dash='axis'); k.line((1180, 440), (1420, 440), 1.6, dash='axis'); k.arc(1300, 610, 76, -pi/2-.27, -pi/2+.27, 2.2); k.label('α', 1330, 530, 30); k.label('a', 1378, 262, 32)
    for i in range(13): k.line((1130+i*26, 850), (1130+i*26, 850-(34 if i % 4 == 0 else 18)), 2.4)
    k.line((1130, 850), (1442, 850), 2.4); k.dust(150); return k, 'a feather quill, an inkwell and a signature, beside a drawing of a nib'

def led():
    k = sheet(85); b = sun(k, 470, 370, 310, side=-2.2); L = lambda p: place(p, 560, 400, 1.42)
    for s in (-1, 1): k.counterchange(L(bar((s*42, 90), (s*42, 190 if s < 0 else 250), 13)), b, .5)
    k.counterchange(L(mirror(np.vstack([spline([(0, -190), (66, -174), (108, -110), (112, 40)], close=False), poly([(112, 58), (136, 58), (136, 98), (0, 98)], close=False)]))), b, 1.3); inv(k, L(poly([(-60, 58), (-60, -20), (-22, -20), (-34, 6), (-30, 58)])), b, .7); inv(k, L(poly([(-8, 58), (-8, -66), (66, -66), (66, -36), (34, -20), (30, 58)])), b, .7); inv(k, L(band(curve((-74, -60), (-66, -110), (-32, -146)), 11, 3)), b, .4); k.stroke(L(curve((-40, -20), (-14, -92), (20, -66))), 3, k.light)
    y = 755; T = [[(620, 750), (620, 830), (680, 890), (930, 890), (980, 840), (1130, 840)], [(620, 800), (700, 800), (740, 760), (1010, 760)], [(500, 665), (500, 820), (430, 890), (250, 890)], [(500, 740), (400, 740), (360, 780), (180, 780)], [(500, 860), (500, 940), (720, 940), (760, 950), (900, 950)]]
    for p in T: k.stroke(p, 9); node(k, *p[-1], 17, False)
    moth(k, 960, 330, .7, -.5); k.stroke(curve((1010, 470), (1100, 560), (1210, 500), (1180, 400)), 2.4, dash='dot')
    X, Y = 1240, 640; k.stroke([(X, Y), (X, Y-90)], 2.8); k.stroke([(X, Y-90), (X+30, Y-90), (X+38, Y-108), (X+54, Y-72), (X+70, Y-108), (X+86, Y-72), (X+102, Y-108), (X+110, Y-90), (X+190, Y-90), (X+190, Y+90), (X+116, Y+90)], 2.8); k.stroke([(X+74, Y+90), (X, Y+90), (X, Y)], 2.8); k.line((X+116, Y+56), (X+116, Y+124), 3); k.line((X+92, Y+72), (X+92, Y+108), 6); k.line((X+74, Y+90), (X+90, Y+90), 2.8); k.label('R', X+58, Y-124, 32); k.label('V', X+92, Y+164, 32)
    for i in range(10): k.stamp(rect(1120+i*34, 140, 18, 18), k.light if i % 2 else k.accent, .5)
    k.dust(150); return k, 'a glowing led whose legs become circuit traces, and a moth flying towards it'

def swift(k, x, y, s, rot, under):
    h = np.vstack([spline(q, close=False) for q in ([(250, 0), (228, -18), (186, -27), (150, -36), (132, -52)], [(132, -52), (112, -136), (40, -228), (-128, -330)], [(-128, -330), (-46, -240), (8, -150), (34, -58)], [(34, -58), (12, -36), (-62, -22)], [(-62, -22), (-150, -34), (-268, -78)], [(-268, -78), (-196, -32), (-150, 0)])]); B = lambda p: place(p, x, y, s, rot)
    k.counterchange(B(np.vstack([h, h[::-1]*[1, -.93]])), under); k.stamp(B(circle(206, -8, 6, 30)), k.accent, .3); return B
def post():
    k = sheet(86); b = sun(k, 560, 520, 330); B = swift(k, 640, 400, 1.12, math.radians(-22), b); t = B([(248, 0)])[0]
    E = lambda p: place(p, t[0]+70, t[1]+140, 1, .12); k.stroke(curve(t, t+[26, 34], E([(0, -84)])[0]), 3); e = k.stamp(E(rect(-140, -84, 280, 178)), k.light, 1.6); k.stroke(E([(-138, -82), (0, 26), (138, -82)]), 7, k.bg); k.stroke(E([(-138, 92), (-34, 0)]), 5, k.bg); k.stroke(E([(138, 92), (34, 0)]), 5, k.bg); s = k.stamp(E(circle(0, 26, 24, 80)), wobble=1.4)
    k.stroke(curve((60, 900), (240, 840), (330, 930), (470, 880), (500, 780)), 3, dash='dash')
    x0, y0, w, h = 1130, 610, 230, 280; q = []
    for (ax, ay), (bx, by), n in (((x0, y0), (x0+w, y0), 11), ((x0+w, y0), (x0+w, y0+h), 13), ((x0+w, y0+h), (x0, y0+h), 11), ((x0, y0+h), (x0, y0), 13)):
        for i in range(n):
            for u in np.linspace(0, 1, 9)[:-1]: z = (i+u)/n; d = np.array([bx-ax, by-ay])/np.hypot(bx-ax, by-ay); r = 8*max(0, math.sin(2*pi*u))+0; q.append((ax+(bx-ax)*z+d[1]*-r, ay+(by-ay)*z+d[0]*r))
    st = k.stamp(np.array(q), k.light, .3); k.stamp(rect(x0+22, y0+22, w-44, h-44), wobble=1); k.stamp(circle(x0+w/2, y0+130, 58, 160), k.bg, 1); wren(k, x0+w/2-6, y0+158, .62); k.label('5', x0+44, y0+h-38, 46, k.bg)
    for i in range(4): k.stroke([(x, 700+i*34+9*math.sin(x*.05)) for x in range(1010, 1210, 6)], 4) if i < 3 else None
    k.arc(1110, 640, 74, 0, 2*pi, 3.4); k.arc(1110, 640, 56, 0, 2*pi, 2.4)
    for i in range(3): k.stamp(rect(120, 110+i*34, 230-i*52, 11), k.light, .5)
    k.dust(150); return k, 'a swift carrying a letter, and a postage stamp with a wren on it'

def graft():
    k = sheet(87); b = archway(k, 450, 450, 320, side=2.6); tr = curve((470, 1040), (460, 860), (480, 700), (462, 540), (480, 380), (470, 210)); k.counterchange(band(tr, 92, 26), b, 1.6)
    brs = [((470, 780), (580, 700), (720, 660), (840, 540), (850, 380)), ((474, 640), (360, 560), (250, 540), (190, 420)), ((470, 500), (580, 430), (640, 320), (660, 180)), ((474, 400), (390, 330), (330, 240))]
    for i, p in enumerate(brs): k.counterchange(band(curve(*p), 40-i*5, 12), b, 1)
    pts = [(190, 420), (250, 540), (660, 180), (640, 320), (850, 380), (840, 540), (470, 210), (330, 240), (720, 660)]
    for x, y in pts: k.counterchange(circle(x, y, 27, 90), b, .8); inv(k, circle(x, y, 13, 50), b, .4)
    for x, y, a, L in ((860, 350, -1.1, 92), (872, 400, -.2, 84), (840, 350, -2.2, 80), (676, 150, -.9, 80), (640, 150, -2.1, 82), (470, 176, -1.5, 88), (170, 396, -2.5, 76), (196, 384, -1.4, 80), (310, 214, -2.2, 74), (890, 540, .2, 78)): k.counterchange(place(spline([(0, 0), (L*.4, -L*.26), (L, 0), (L*.4, L*.2)], sharp=(0, 2)), x, y, 1, a), b, .7)
    for i in range(5): inv(k, bar((426+i*3, 730+i*22), (522-i*2, 716+i*22), 9), b, .6)
    for x in range(3): k.stroke([(1080+x*110, 160), (1080+x*110, 720)], 2.6, dash=None if x == 0 else 'dash' if x == 1 else 'dot')
    k.stroke(curve((1080, 260), (1120, 300), (1190, 330)), 2.8); k.stroke(curve((1190, 560), (1150, 600), (1080, 640)), 2.8); k.stroke(curve((1190, 380), (1230, 420), (1300, 440)), 2.8)
    for x, y, o in ((1080, 200, True), (1080, 260, 0), (1190, 330, 'a'), (1190, 460, 'a'), (1300, 440, True), (1300, 580, 0), (1190, 560, 'a'), (1080, 640, True)): node(k, x, y, 17, o)
    k.label('m', 1068, 770, 32); k.label('b', 1180, 770, 32); wren(k, 1330, 880, 1.0, True); k.line((1180, 929), (1470, 929), 5); k.dust(150); return k, 'a tree with a branch grafted onto it, drawn next to the same thing as a git graph'

def tower():
    k = sheet(88); b = archway(k, 470, 440, 330, side=.6); x, y, w, h = 470, 420, 330, 520
    t = k.counterchange(poly([(x, y), (x+w, y), (x+w, y+h), (x, y+h)]), b, 1.6); k.counterchange(rect(x+18, y+h, 60, 24), b, .7); k.counterchange(rect(x+w-78, y+h, 60, 24), b, .7)
    for i in range(3): inv(k, rect(x+34, y+40+i*62, w-68, 40), b, .8); k.counterchange(rect(x+48, y+56+i*62, 90, 8), b, .3); k.counterchange(circle(x+w-60, y+60+i*62, 7, 30), b, .3)
    X, Y = x+w/2, y+356; inv(k, circle(X, Y, 118), b, 1); k.counterchange(circle(X, Y, 104), b, .8)
    for i in range(7): a = i*2*pi/7; inv(k, place(spline([(18, -6), (60, -40), (96, -22), (74, 8), (30, 14)], sharp=(0,)), X, Y, 1, a), b, .6)
    inv(k, circle(X, Y, 19, 60), b, .5)
    C = lambda p: place(p, x+w*.56, y-92, 1.28); k.counterchange(C(mirror(spline([(0, -136), (20, -140), (54, -186), (62, -132), (62, -98), (46, -64), (74, -8), (84, 48), (72, 72), (0, 74)], close=False, sharp=(2,)))), b, 1.3); k.counterchange(C(band(curve((60, 58), (120, 74), (142, 140), (124, 220), (154, 262)), 22, 13)), b, .8)
    inv(k, C(band(curve((-6, -60), (-2, -10), (-6, 40)), 4, 1)), b, .2)
    k.line((960, 590), (1450, 590), 2.4, arrow=True); k.line((960, 590), (960, 200), 2.4, arrow=True); q = np.linspace(0, 1, 90); k.stroke(np.c_[970+q*450, 560-250*(1-np.exp(-q*7))+7*np.sin(q*60)], 3.2); k.line((960, 236), (1440, 236), 1.8, dash='dash'); k.label('T', 916, 222, 32); k.label('t', 1428, 630, 32)
    for i in range(22): (k.stamp(circle(1000+(i % 11)*42, 800+(i//11)*46, 12, 40), k.light if i % 5 else k.accent, .5) if i < 19 else k.arc(1000+(i % 11)*42, 800+(i//11)*46, 12, 0, 2*pi, 2.3))
    k.dust(150); return k, 'a cat sitting on a warm server, beside a temperature curve that levels off'

def sunflower():
    k = sheet(89); cx, cy = 560, 480; n = 34
    st = curve((560, 760), (590, 880), (570, 1040)); k.stamp(band(st, 34, 40), k.light, 1.4); lf = k.stamp(place(spline([(0, 0), (90, -86), (220, -70), (290, 0), (170, 60), (60, 50)], sharp=(0, 3)), 590, 900, 1, -.12), k.light, 1.4); k.cut([place(curve((6, 0), (140, -14), (276, -2)), 590, 900, 1, -.12)], 7, 1, within=lf)
    for r, L, off in ((0, 210, 0), (1, 170, pi/n)):
        for i in range(n): a = i*2*pi/n+off; p = k.stamp(place(spline([(0, -20), (L*.55, -30), (L, 0), (L*.55, 30), (0, 20)], sharp=(2,)), cx+190*math.cos(a), cy+190*math.sin(a), 1, a), wobble=1); k.stroke(p, 5, k.bg, close=True); k.cut([[(cx+(205+L*.02)*math.cos(a), cy+205*math.sin(a)), (cx+(190+L*.7)*math.cos(a), cy+(190+L*.7)*math.sin(a))]], 4, .6)
    h = k.stamp(circle(cx, cy, 214), k.bg, 2); g = pi*(3-math.sqrt(5))
    for i in range(1, 330): r = 11.2*math.sqrt(i); k.stamp(circle(cx+r*math.cos(i*g), cy+r*math.sin(i*g), 2.6+r*.018, 9), k.light if i > 90 else k.accent, .2)
    for a, L, w in ((-pi/2+.0, 330, 15), (-pi/2+pi/3, 190, 20)):
        k.stroke([(cx-40*math.cos(a), cy-40*math.sin(a)), (cx+L*math.cos(a), cy+L*math.sin(a))], w+11, k.bg); k.stamp(bar((cx-40*math.cos(a), cy-40*math.sin(a)), (cx+L*math.cos(a), cy+L*math.sin(a)), w, w*.5), k.light, .7)
    k.stamp(circle(cx, cy, 27, 80), k.bg, .5); k.stamp(circle(cx, cy, 18, 60), k.light, .5)
    X, Y, R = 1230, 330, 165; k.arc(X, Y, R, 0, 2*pi, 2.6); k.arc(X, Y, R-46, 0, g, 2.6); k.line((X, Y), (X+R, Y)); k.line((X, Y), (X+R*math.cos(g), Y+R*math.sin(g))); k.dot(X, Y, 6); k.label('φ', X+18, Y+84, 34); k.arc(X, Y, R+24, g, 2*pi, 2, dash='dot')
    for i in range(31): c = i+1; x, y = 1080+(c % 7)*50, 640+(c//7)*48; k.stamp(circle(x, y, 13, 40), k.accent, .5) if i == 0 else k.arc(x, y, 13, 0, 2*pi, 2.2) if i % 7 > 4 else k.stamp(circle(x, y, 13, 40), k.light, .5)
    k.dust(150); return k, 'a sunflower as a clock face, beside a month of days drawn as dots'

def tools():
    k = sheet(90); b = k.stamp(poly([(90, 80), (930, 60), (960, 900), (70, 930)], step=12), wobble=4); k.grain(b, side=2.4, amount=2200, depth=24)
    for i in range(12):
        for j in range(11): k.dot(140+i*70, 130+j*76, 5, k.bg)
    W = lambda p: place(p, 250, 480, 1.1, -.1); a = np.linspace(-pi/2+.5, 1.5*pi-.5, 60); k.stamp(W(np.vstack([poly([(-26, 250), (-26, -160)], close=False), np.c_[78*np.cos(a+pi), -230+78*np.sin(a+pi)][::1]*[1, 1], poly([(26, -160), (26, 250)], close=False), np.c_[26*np.cos(np.linspace(0, pi, 20)), 250+26*np.sin(np.linspace(0, pi, 20))]])), k.bg, 1.2); k.fill(path(k.rough(W(poly([(-28, -330), (28, -330), (28, -236), (0, -216), (-28, -236)])), 1)), k.accent, k.clip(b)); k.stamp(W(circle(0, 246, 11, 40)), k.accent, .3)
    D = lambda p: place(p, 480, 470, 1.1, .06); k.stamp(D(np.vstack([poly([(-9, 40), (-9, 290), (-20, 320), (-20, 350), (20, 350), (20, 320), (9, 290), (9, 40)], close=False), spline([(16, 40), (44, 0), (40, -120), (48, -210), (0, -262), (-48, -210), (-40, -120), (-44, 0), (-16, 40)], close=False)])), k.bg, 1.2); k.cut([D([(q, -190), (q, 0)]) for q in (-20, 0, 20)], 7, 7, k.accent)
    P = lambda p: place(p, 960, 470, 1.18, .2); k.counterchange(P(poly([(-26, -250), (26, -250), (26, 170), (0, 250), (-26, 170)])), b, 1); inv(k, P(rect(-26, -208, 52, 12)), b, .4); inv(k, P(poly([(-26, 170), (-9, 182), (9, 170), (26, 182), (26, 170), (6, 160), (-9, 172)])), b, .4); inv(k, P(bar((9, -190), (9, 160), 5)), b, .3)
    K = lambda p: place(p, 690, 470, 1.05); [k.stamp(K(poly([(x, y), (x+64, y), (x+64, y+60), (x, y+60)])), k.bg, 1) for x, y in ((-76, -250), (0, -250), (-76, -180), (0, -180), (-76, -110), (0, -110))]; [k.label(c, *K([(x+32, y+44)])[0], 44, k.accent, anchor='middle') for c, x, y in (('r', -76, -250), ('g', 0, -250), ('c', -76, -180), ('t', 0, -180), ('s', -76, -110), ('k', 0, -110))]
    Z = lambda p: place(p, 690, 730, 1.05, .5); bt = k.stamp(Z(mirror(spline([(0, -128), (26, -120), (40, -92), (30, -72), (58, -56), (76, 0), (70, 74), (36, 126), (0, 136)], close=False))), k.bg, 1); k.cut([Z([(0, -56), (0, 132)]), Z(curve((-54, -54), (0, -44), (54, -54)))]+[Z(curve((s*34, -30), (s*44, 40), (s*26, 104))) for s in (-1, 1)], 6, 3, k.accent, within=bt); [k.stroke(Z([(s*50, y), (s*104, y-22*q), (s*126, y+22*q)]), 7, k.bg) for s in (-1, 1) for y, q in ((-36, 1), (14, .2), (60, -1))]; [k.stroke(Z(curve((s*16, -120), (s*46, -160), (s*34, -196))), 5, k.bg) for s in (-1, 1)]
    X, Y = 1290, 330; k.stroke(poly([(X-130, Y-90), (X+130, Y-90), (X+130, Y+80), (X-130, Y+80)]), 3, close=True); k.stroke([(X-130, Y+80), (X-172, Y+140), (X+172, Y+140), (X+130, Y+80)], 3); k.hatch(rect(X-112, Y-72, 224, 134), -.6, 15, 1.4); k.line((X-172, Y+176), (X+172, Y+176), 2, arrow=True); k.line((X+172, Y+176), (X-172, Y+176), 2, arrow=True); k.label('l', X-4, Y+216, 32)
    for i in range(8): k.stroke([(1130+i*42, 780), (1130+i*42, 780+(18+(i*37) % 70))], 9)
    k.line((1110, 780), (1450, 780), 2.4); k.dust(140); return k, 'a pegboard with a wrench, a screwdriver, keycaps, a beetle and a pencil'

def letter():
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    k = sheet(91); b = sun(k, 620, 520, 340, side=2.6); f = TTFont(os.path.join(HERE_FONT, 'label.ttf')); gs = f.getGlyphSet(); pen = DecomposingRecordingPen(gs); gs[f.getBestCmap()[ord('a')]].draw(pen); sc = 1.62*1000/f['head'].unitsPerEm; T = lambda p: np.array([250+p[0]*sc, 850-p[1]*sc]); cs = []; cur = []
    for op, ar in pen.value:
        if op == 'moveTo': cur = [T(ar[0])]
        elif op == 'lineTo': cur += list(np.linspace(cur[-1], T(ar[0]), 12)[1:])
        elif op == 'qCurveTo':
            q = [T(z) for z in ar]
            for i in range(len(q)-1): c, e = q[i], q[i+1] if i == len(q)-2 else (q[i]+q[i+1])/2; s0 = cur[-1]; cur += [(1-t)**2*s0+2*t*(1-t)*c+t*t*e for t in np.linspace(0, 1, 14)[1:]]
        elif op == 'curveTo': s0 = cur[-1]; c1, c2, e = map(T, ar); cur += [(1-t)**3*s0+3*t*(1-t)**2*c1+3*t*t*(1-t)*c2+t**3*e for t in np.linspace(0, 1, 24)[1:]]
        elif op in ('closePath', 'endPath'): cs.append(np.array(cur))
    k.counterchange(circle(-200, -200, 4, 20), b, 0); o, i, _ = k._cc[id(b)]; d = ''.join(path(k.rough(c, 1.3, 60)) for c in cs); k.fill(d, k.light, o); k.fill(d, k.bg, i)
    xs = np.vstack(cs); y0, y1 = xs[:, 1].min(), 850
    for y, l in ((y0+8, 'x'), (y1, 'b')): k.line((90, y), (1180, y), 1.9, dash='axis'); k.label(l, 1196, y+10, 32)
    k.line((1120, y0+14), (1120, y1-6), 2.2, arrow=True); k.line((1120, y1-6), (1120, y0+14), 2.2, arrow=True); k.arc(xs[:, 0].min()+190, (y0+y1)/2, 250, 1.9, 4.4, 2, dash='dot')
    A = lambda p: place(p, 1330, 330, 1.2, -.3); [k.stamp(A(circle(x, y, r, 80, q)), k.light, .7) for x, y, r, q in ((-52, 0, 40, 27), (6, -6, 24, 18), (48, -10, 25, 22))]; [k.stroke(A([(x, 8), (x+d, 44), (x+d*1.8, 74)]), 4) for x, d in ((-6, -26), (8, 4), (20, 26))]; [k.stroke(A(curve((60, -28), (84, -56), (108, -52+e))), 3.4) for e in (0, 20)]; k.stamp(A(circle(74, -96, 46, 90)), wobble=1.2)
    for i in range(7): k.stamp(circle(1090+i*56, 930, 17, 50), k.accent if i == 3 else k.light, .5) if i % 2 else k.arc(1090+i*56, 930, 17, 0, 2*pi, 2.4)
    k.dust(150); return k, 'a large italic letter a between its guide lines, and an ant carrying a drop of ink'

def moult():
    k = sheet(92); b = archway(k, 700, 470, 270, side=.4); br = curve((-40, 300), (260, 250), (560, 210), (860, 220), (1180, 160), (1540, 180)); k.counterchange(band(br, 40, 24), b, 1.4); [k.counterchange(band(curve(*p), 16, 5), b, .6) for p in (((260, 250), (330, 180), (420, 150)), ((1060, 178), (1130, 90), (1220, 70)))]
    [k.counterchange(place(spline([(0, 0), (50, -34), (120, 0), (50, 26)], sharp=(0, 2)), x, y, 1, a), b, .7) for x, y, a in ((420, 150, -.4), (1220, 70, -.2), (330, 184, -1.9))]
    for i in range(9): x = 120+i*46; y = 236-i*7-34*math.sin(i*pi/4)**2; q = k.stamp(circle(x, y-26, 35 if i < 8 else 41, 90), k.accent if i % 2 else k.light, 1.2); k.stroke([(x-8, y+4), (x-10, y+26)], 5)
    k.stamp(circle(498, 126, 5, 30), k.bg, .2); [k.stroke(curve((492+e, 94), (500+e*2, 66), (516+e*2, 58)), 3.4) for e in (0, 12)]
    C = lambda p: place(p, 700, 236, 1.5); k.counterchange(C(bar((0, -10), (0, 30), 7)), b, .3); c = k.counterchange(C(mirror(spline([(0, 22), (26, 34), (62, 90), (70, 160), (52, 250), (20, 330), (0, 352)], close=False, sharp=(6,)))), b, 1.4); [inv(k, C(band(curve((-66+i*7, 110+i*44), (0, 132+i*46), (66-i*7, 110+i*44)), 7)), b, .3) for i in range(5)]; inv(k, C(band(curve((-40, 58), (-10, 88), (-30, 110)), 5, 1)), b, .2)
    moth(k, 1200, 520, 1.12, .2)
    for i in range(24): x = 100+i*56; k.line((x, 930), (x, 930-(40 if i % 6 == 0 else 20)), 2.4)
    k.line((80, 930), (1430, 930), 2.4, arrow=True); [k.label(l, x, 860, 34, anchor='middle') for l, x in (('a', 300), ('b', 480) if False else ('b', 330+0*1), ('c', 1220))] if False else None
    k.dust(150); return k, 'a caterpillar, a chrysalis and a moth along one branch'

def jars():
    k = sheet(93); b = k.stamp(poly([(-40, 560), (1540, 530), (1540, 1040), (-40, 1040)], step=14), wobble=4); k.grain(b, side=-pi/2, amount=2400, depth=24)
    def jar(x, w, h, base=850):
        o = [(x-w*.7, base-h), (x-w*.7, base-h+40), (x-w, base-h+90), (x-w, base-24), (x-w+24, base), (x+w-24, base), (x+w, base-24), (x+w, base-h+90), (x+w*.7, base-h+40), (x+w*.7, base-h)]; k.counterchange(poly(o, step=8), b, 1.2); m = 13; i = [(x-w*.7+m, base-h+4), (x-w*.7+m, base-h+44), (x-w+m, base-h+96), (x-w+m, base-30), (x-w+30, base-m), (x+w-30, base-m), (x+w-m, base-30), (x+w-m, base-h+96), (x+w*.7-m, base-h+44), (x+w*.7-m, base-h+4)]; k.fill(path(k.rough(poly(i, step=8), 1)), k.bg); k.counterchange(rect(x-w*.8, base-h-54, w*1.6, 56), b, 1); [inv(k, bar((x-w*.8+q, base-h-46), (x-w*.8+q, base-h-8), 5), b, .3) for q in range(16, int(w*1.6)-8, 22)]
    jar(270, 170, 560); jar(700, 200, 480); jar(1160, 170, 610)
    S = k.stamp(band(curve((250, 800), (300, 700), (230, 620), (300, 540), (250, 460), (290, 400)), 40, 20), k.light, 1.2); [k.stamp(place(spline([(0, 0), (40, -30), (86, -6), (40, 14)], sharp=(0, 2)), x, y, 1, a), k.accent, .7) for x, y, a in ((288, 700, .1), (244, 610, 2.9), (292, 530, -.2), (256, 455, 3.2), (290, 400, -1.4))]
    F = [(-128, 0), (-70, -44), (10, -50), (74, -20), (108, 0), (160, -46), (150, 0), (166, 44), (108, 6), (70, 30), (0, 46), (-76, 34)]; q = k.stamp(place(spline(F, sharp=(0, 5, 7)), 690, 660, .98, .08), k.accent, 1.1); k.stamp(place(circle(-82, -10, 8, 40), 690, 660, .98, .08), k.bg, .3); k.cut([place(curve((a, -30), (a+14, 0), (a, 26)), 690, 660, .98, .08) for a in (-44, -10, 22, 54)], 6, 2, within=q); [k.arc(x, y, r, 0, 2*pi, 2.6) for x, y, r in ((560, 560, 9), (580, 520, 6), (566, 490, 4))]
    for a, h, w, c in ((-.5, 200, 34, k.light), (0, 300, 44, k.accent), (.42, 230, 36, k.light), (-.18, 150, 26, k.accent)): z = k.stamp(place(poly([(-w, 0), (-w, -h*.76), (0, -h), (w, -h*.76), (w, 0)]), 1160, 826, 1, a), c, 1); k.stroke(z, 5, k.bg, close=True); k.cut([place([(-w*.2, 0), (-w*.2, -h*.9)], 1160, 826, 1, a)], 5, 3, within=z)
    [k.label(l, x, 955, 44, k.bg, anchor='middle') for l, x in (('a', 270), ('b', 700), ('c', 1160))]
    k.arc(700, 190, 108, pi*1.1, pi*1.9, 2.6); k.stroke(curve((470, 180), (560, 90), (700, 60), (840, 90), (930, 180)), 2.2, dash='dot'); [k.dot(470+i*46, 250-90*math.sin(i/10*pi), 5) for i in range(11)]
    k.dust(140); return k, 'three specimen jars on a shelf: a plant, a fish and some crystals'

def keyhole():
    k = sheet(94); b = k.stamp(poly([(-40, -40), (800, -40), (790, 1040), (-40, 1040)], step=14), wobble=3.4); k.grain(b, side=0, amount=2200, depth=26); k.cut([[(70, 70), (700, 70)], [(700, 70), (700, 930)], [(700, 930), (70, 930)], [(70, 930), (70, 70)]], 9, 9); [k.stamp(circle(x, y, 13, 40), k.bg, .5) for x in (112, 658) for y in (112, 888)]
    a = np.linspace(.72*pi, 2.28*pi, 120); k.stamp(np.vstack([np.c_[385+176*np.cos(a), 400+176*np.sin(a)], poly([(490, 540), (560, 800), (210, 800), (280, 540)], close=False)]), k.bg, 1.8); k.stamp(spline([(268, 400), (330, 340), (400, 330), (462, 352), (512, 402), (450, 448), (385, 462), (320, 446)], sharp=(0, 4)), k.light, 1.2); k.stamp(circle(390, 396, 54, 160), wobble=1.2); k.stamp(circle(390, 396, 27, 90), k.bg, .7); k.stamp(circle(402, 382, 9, 40), k.light, .3)
    K = lambda p: place(p, 830, 660, 1.1, -.3); k.counterchange(K(poly([(-160, -17), (300, -17), (300, 17), (-160, 17)])), b, 1); k.counterchange(K(circle(-222, 0, 92)), b, 1.2); inv(k, K(circle(-222, 0, 55)), b, .9); [k.counterchange(K(poly(p)), b, .7) for p in ([(196, 10), (230, 10), (230, 78), (196, 78)], [(246, 10), (300, 10), (300, 96), (272, 96), (272, 64), (246, 64)])]; [k.counterchange(K(rect(x, -27, 14, 54)), b, .5) for x in (-126, -98)]
    for i, h in enumerate((60, 110, 40, 90, 70)): x = 1010+i*84; k.stroke(rect(x, 150, 46, 200), 2.6, close=True); k.stamp(rect(x+6, 200, 34, h), k.accent if i == 2 else k.light, .7); k.stroke([(x+23+(8 if j % 2 else -8), 156+j*7) for j in range(7)], 2); k.stamp(rect(x+6, 206+h, 34, 144-h-6), k.light if i == 2 else k.bg, .5) if i == 2 else k.stroke(rect(x+6, 206+h, 34, 138-h), 2, close=True)
    k.line((990, 290), (1440, 290), 1.8, dash='axis'); k.label('s', 1452, 300, 32); [k.dot(1020+i*50, 900, 9 if i % 3 else 5) for i in range(9)]
    k.dust(140); return k, 'an eye looking through a keyhole, a key, and the pins inside a lock'

def signpost():
    k = sheet(95); b = sun(k, 780, 400, 310, side=-2.3); f = lambda p, w=1: k.counterchange(p, b, w); f(bar((720, 200), (726, 1040), 30), 1.2); f(poly([(690, 214), (720, 160), (752, 214)]), .6)
    for y, d, L, r, n in ((270, 1, 330, -.07, 4), (400, -1, 380, .05, 5), (540, 1, 250, .16, 3)):
        T = lambda p: place(np.array(p, float)*[d, 1], 722, y, 1, r); f(T(poly([(-70, -46), (L, -46), (L+58, 0), (L, 46), (-70, 46)])), 1.3); [inv(k, T(rect(-20+j*66, -9, 40, 15)), b, .5) for j in range(n) if j != 1]; inv(k, T(circle(-48, 0, 6, 30)), b, .2)
    C = lambda p: place(p, 730, 96, 1.15); f(C(spline([(-122, -26), (-74, -38), (-58, -58), (-24, -60), (0, -40), (50, -14), (150, 34), (140, 46), (60, 34), (16, 40), (-30, 24), (-52, -10), (-60, -28)], sharp=(0, 6, 7))), 1); [f(C(bar((x, 30), (x-4, 62), 6)), .3) for x in (-8, 12)]; k.stamp(C(circle(-46, -42, 5, 30)), k.accent, .2)
    for p in (((726, 960), (540, 900), (380, 930), (240, 830), (60, 850)), ((726, 960), (900, 930), (1040, 860), (1000, 760), (1130, 700), (1240, 740)), ((726, 960), (860, 1000), (1100, 980), (1500, 1010))): k.stroke(curve(*p), 3, dash='dash')
    k.label('?', 1262, 760, 60); k.label('x', 30, 838, 50) if False else None; X, Y = 1290, 270; k.arc(X, Y, 118, 0, 2*pi, 2.8); k.arc(X, Y, 134, 0, 2*pi, 1.8); [k.line((X+118*math.cos(i*pi/12), Y+118*math.sin(i*pi/12)), (X+(96 if i % 6 == 0 else 106)*math.cos(i*pi/12), Y+(96 if i % 6 == 0 else 106)*math.sin(i*pi/12)), 2) for i in range(24)]; [k.stamp(place(poly([(-13, 0), (0, -84), (13, 0)]), X, Y, 1, .7+q), c, .5) for q, c in ((0, k.accent), (pi, k.light))]; k.label('n', X-9, Y-146, 32)
    k.stamp(poly([(-40, 1040), (-40, 1000), (400, 985), (800, 996), (1200, 1010), (1540, 992), (1540, 1040)]), k.light, 3) if False else None
    k.dust(190); return k, 'a crow on a signpost whose boards point in every direction, and a compass'

def web():
    k = sheet(96); cx, cy = 520, 480; n = 12; rg = np.random.default_rng(6); val = [.5, .82, .64, .9, .55, .74, .98, .6, .8, .5, .92, .7]; A = [i*2*pi/n-pi/2 for i in range(n)]; P = lambda i, r: (cx+r*math.cos(A[i % n]), cy+r*math.sin(A[i % n]))
    b = k.stamp(poly([P(i, 420*v) for i, v in enumerate(val)], step=9), wobble=2.4); k.grain(b, side=2.4, amount=1900, depth=24)
    for i in range(n): k.counterchange(bar(P(i, 6), P(i, 500 if i % 2 else 460), 4.5), b, .3)
    for r in range(1, 8):
        for i in range(n): a, c = np.array(P(i, r*60)), np.array(P(i+1, r*60)); m = (a+c)/2; m += (np.array([cx, cy])-m)*.09; k.counterchange(band(curve(a, m, c, n=8), 3.6), b, .2)
    for i, v in enumerate(val): q = P(i, 420*v); k.fill(path(circle(*q, 15)), k.bg); k.stamp(circle(*q, 11, 40), k.light, .4)
    X, Y = 1010, 600; k.line((1010, -20), (1010, Y-100), 2.4); Z = lambda p: place(p, X, Y, 1.25); bd = k.stamp(Z(circle(0, 10, 58, 160, 70)), k.light, 1.4); k.stamp(Z(circle(0, 92, 30, 90)), k.light, 1); k.cut([Z(curve((-34, -14+i*22), (0, -2+i*22), (34, -14+i*22))) for i in range(3)], 7, 3, within=bd); k.stamp(Z(spline([(0, -36), (17, -14), (0, 8), (-17, -14)], sharp=(0, 2))), wobble=.6)
    for s in (-1, 1):
        for a, bb, c in (((24, 78), (92, 30), (120, -60)), ((30, 88), (120, 74), (170, 10)), ((30, 98), (112, 120), (156, 200)), ((22, 108), (70, 160), (84, 250))): k.stroke(Z([(s*x, y) for x, y in (a, bb, c)]), 6.5)
    for e in (-9, 9): k.stamp(Z(circle(e, 106, 4.5, 20)), k.bg, .2)
    for i, h in enumerate((40, 90, 66, 130, 104, 170)): x = 1210+i*42; k.stamp(rect(x, 330-h, 24, h), k.accent if i == 5 else k.light, .8)
    k.line((1190, 332), (1470, 332), 2.6); k.label('n', 1196, 380, 32); [k.dot(1230+i*40, 900, 4+i) for i in range(6)]
    k.dust(150); return k, 'a spider beside its web, where the web is also a radar chart'

def crane():
    k = sheet(97); b = sun(k, 470, 520, 330); T = lambda p: place(p, 560, 560, 1.28, -.04); f = lambda p, w=1: k.counterchange(T(poly(p, step=7)), b, w); g = lambda a, c, w=5: inv(k, T(bar(a, c, w)), b, .3)
    f([(-86, 24), (-300, -190), (-34, -26)]); f([(60, 24), (226, -196), (320, -146), (250, -150), (104, 60)]); f([(-70, 20), (-96, -286), (70, 10)]); f([(-86, 20), (96, 20), (128, 60), (0, 128), (-120, 60)]); f([(-46, 30), (100, -330), (112, 34)])
    for a, c in (((-46, 30), (112, 34)), ((100, -330), (40, 32)), ((-46, 30), (100, -330)), ((0, 128), (20, 32)), ((-86, 24), (-300, -190)), ((226, -196), (250, -150)), ((-120, 60), (0, 40)), ((128, 60), (0, 40)), ((-96, -286), (-30, 10)), ((90, 30), (232, -170))): g(a, c)
    H = [(1180, 250), (1286, 311), (1286, 433)]; c = (1160, 280); hx = [(c[0]+122*math.cos(pi/6+i*pi/3), c[1]+122*math.sin(pi/6+i*pi/3)) for i in range(6)]; k.stroke(hx, 3, close=True); [k.stroke([(c[0]+100*math.cos(pi/6+(i+t)*pi/3), c[1]+100*math.sin(pi/6+(i+t)*pi/3)) for t in (.08, .92)], 2.4) for i in (0, 2, 4)]
    ch = [hx[5], (hx[5][0]+88, hx[5][1]-52), (hx[5][0]+172, hx[5][1])]; k.stroke(ch, 3); node(k, *ch[1], 20, 'a'); node(k, *ch[2], 14, True); node(k, *hx[1], 17, True); k.label('a', 1150, 290, 32)
    t = np.linspace(0, 6*pi, 200); k.stroke(np.c_[1000+t*21, 700+58*np.sin(t)], 13); k.stroke(np.c_[1000+t*21, 700+58*np.sin(t+pi*.62)], 5, k.accent)
    th = np.linspace(0, 1, 90)
    for a0 in (0, pi):
        for q in th: r = 14+q*118; a = a0+q*4.6; z = rg0.normal(0, 7, 2); k.dot(1260+r*math.cos(a)+z[0], 890+(r*math.sin(a))*.42+z[1], 2+3*(1-q))
    k.dust(180); return k, 'a paper crane against a stamped sun, with a molecule, a helix and a small galaxy'
rg0 = np.random.default_rng(12)

# ---------------------------------------------------------------- charts for the ham radio post (real numbers, from the tables on the page)
def ham_days():
    k = sheet(101, 1500, 560); X = lambda d: 110+d*128; k.stamp(poly([(60, 330), (1440, 324), (1446, 420), (56, 426)], step=12), wobble=2.6)
    for d in range(11):
        k.cut([[(X(d), 326), (X(d), 384)]], 7, 5); [k.cut([[(X(d)+32*j, 326), (X(d)+32*j, 352)]], 4, 3) for j in (1, 2, 3) if d < 10]; k.label(str(24+d) if d < 8 else str(d-7), X(d), 482, 40, anchor='middle')
    for d, h, c in ((0, 120, k.light), (2, 170, k.light), (5, 100, k.light), (10, 210, k.accent)): k.line((X(d), 326), (X(d), 326-h), 4); k.stamp(circle(X(d), 326-h, 22, 80), c, 1)
    k.line((X(6), 326), (X(6), 96), 5); k.stamp(poly([(X(6), 96), (X(6)+130, 130), (X(6), 172)]), wobble=1.2); k.line((X(2)+14, 230), (X(4)+40, 230), 2.4, dash='dash', arrow=True); k.dust(70); return k, 'a ruler from 24 october to 3 november: pins on the days that mattered, a flag on exam day'
def ham_scores():
    k = sheet(102, 1500, 640); v = [(85, 0), (50, 88), (50, 100), (92, 0), (100, 0), (81, 0), (80, 0), (85, 0), (87, 0), (100, 0), (75, 0), (92, 0), (87, 100), (60, 0), (74, 0), (64, 0), (80, 0)]; Y = lambda p: 560-p*4.5
    for p in (40, 100): k.line((70, Y(p)), (1440, Y(p)), 2, dash='dash'); k.label(str(p), 52, Y(p)+12, 32, anchor='end') if p < 100 else k.label('100', 60, Y(p)-12, 32)
    for i, (p, r) in enumerate(v):
        x = 92+i*76
        if r: k.stroke(rect(x, Y(r), 50, (r-p)*4.5), 2.4, dash='dash', close=True)
        q = k.stamp(rect(x, Y(p), 50, p*4.5), k.accent if p < 70 else k.light, 1.2); k.grain(q, side=0, amount=130, depth=8)
    k.line((60, 562), (1450, 562), 4); k.line((1408, 560), (1408, 130), 5); k.stamp(poly([(1408, 130), (1478, 154), (1408, 184)]), wobble=1); k.dust(70); return k, 'one bar for each practice score in order, the low ones in colour, dashed tops where a redo went higher, and a flag for the exam'
def ham_station():
    k = sheet(103, 1500, 700); b = sun(k, 330, 330, 230); k.counterchange(poly([(200, 560), (200, 360), (170, 360), (330, 230), (490, 360), (460, 360), (460, 560)]), b, 1.3); inv(k, rect(240, 400, 70, 60), b, .7); inv(k, rect(360, 430, 60, 130), b, .7); k.counterchange(bar((560, 560), (560, 130), 9), b, .5); k.line((560, 140), (345, 236), 3, dash=None); k.stamp(rect(500, 500, 40, 60), k.light, .6) if False else None
    k.stamp(rect(1130, 240, 240, 320), k.light, 1.6); [k.stamp(rect(1156+i*52, 270+j*66, 30, 38), k.accent if (i, j) == (2, 1) else k.bg, .6) for i in range(4) for j in range(4)]
    k.stamp(poly([(1040, 560), (1040, 430), (1090, 430), (1090, 560)]), wobble=1); k.line((1080, 430), (1080, 340), 5); k.fill(path(rect(1050, 446, 30, 24)), k.bg); k.line((60, 562), (1450, 562), 4)
    k.stroke(curve((580, 180), (760, 90), (940, 110), (1070, 330)), 3, dash='dash'); [k.arc(560, 130, r, -.9, .7, 4) for r in (34, 60, 88)]; [k.arc(1080, 340, r, pi-.6, pi+.7, 3.4) for r in (28, 50)]; k.label('hf', 610, 330, 40); k.label('vhf', 950, 400, 40); k.label('pi', 620, 540, 40); k.stamp(rect(610, 480, 60, 20), wobble=.6); k.dust(80); return k, 'a house with a wire antenna and a raspberry pi, a hostel far away with a handheld radio, and a dashed link between them'

# ---------------------------------------------------------------- galley: one small stamp per experiment
def mini(name, seed):
    k = sheet(seed, 360, 360); c = 180; r = np.random.default_rng(seed); L, A, B = k.light, k.accent, k.bg; s = k.stamp; R = lambda n: r.random(n)
    if name == 'vivarium': [s(circle(60+x*240, 60+y*240, 5+z*17, 40), A if z > .5 else L, 1) for x, y, z in R((26, 3))]; k.stroke(rect(34, 34, 292, 292), 5, close=True)
    elif name == 'starlit-void': [s(place(spline([(0, -1), (.18, -.18), (1, 0), (.18, .18), (0, 1), (-.18, .18), (-1, 0), (-.18, -.18)], sharp=(0, 2, 4, 6))*z, x, y), q, .4) for x, y, z, q in ((130, 150, 96, A), (258, 92, 40, L), (262, 256, 60, L), (90, 286, 26, L))]
    elif name == 'self-critiquing-page': s(rect(70, 46, 220, 268), L, 1.6); [k.cut([[(94, y), (94+w, y)]], 8, 8) for y, w in ((90, 160), (120, 130), (180, 170), (210, 110), (240, 150))]; k.stroke(curve((84, 126), (150, 112), (240, 130)), 9, A); k.stroke(circle(180, 212, 106, 60, 24), 6, A, close=True)
    elif name == 'city-from-a-seed': [s(rect(40+i*28, 300-h, 24, h), A if i % 4 == 1 else L, .8) for i, h in enumerate((60, 110, 90, 180, 230, 150, 200, 120, 70, 50))]; k.line((30, 302), (330, 302), 5); s(circle(c, 326, 8, 30), A)
    elif name == 'liquid-menu': [s(spline([(50, y), (120, y-24-q), (240, y-14), (310, y), (230, y+18+q), (110, y+20)]), A if q else L, 1) for y, q in ((90, 0), (180, 22), (270, 0))]
    elif name == 'poster-generator': s(poly([(80, 40), (280, 54), (270, 320), (70, 306)]), A, 2); s(circle(170, 140, 62), B, 1.4); [k.cut([[(100, y), (100+w, y+6)]], 16, 16) for y, w in ((236, 140), (268, 90))]; s(poly([(180, 90), (250, 200), (150, 190)]), L, 1)
    elif name == 'iridescent-tarot': [(s(place(rect(-54, -88, 108, 176), 180+x, 190, 1, a), q, 1.2), k.stroke(place(rect(-54, -88, 108, 176), 180+x, 190, 1, a), 5, B, close=True)) for x, a, q in ((-70, -.3, L), (70, .3, L), (0, 0, A))]; s(circle(180, 190, 30, 90), B, 1); s(circle(192, 184, 25, 90), A, .8)
    elif name == 'installer': s(rect(44, 70, 272, 200), L, 1.6); s(rect(62, 90, 236, 130), B, 1); s(rect(62, 236, 150, 16), A, .6); s(circle(c, 154, 34, 90), A, 1); k.stroke([(164, 154), (176, 168), (200, 138)], 8, B)
    elif name == 'shader-wallpapers': [k.stroke([(x, 60+i*30+22*math.sin(x*.03+i*.6)) for x in range(36, 330, 6)], 4+i*1.6, A if i % 3 == 1 else L) for i in range(9)]
    elif name == 'organic-loaders': [s(circle(c+92*math.cos(i*pi/5), c+92*math.sin(i*pi/5), 9+i*2.6, 50), A if i > 6 else L, 1) for i in range(10)]
    elif name == 'satisfying-buttons': s(circle(c, 210, 120, 260, 66), L, 1.6); s(circle(c, 172, 92, 220, 50), B, 1); s(np.vstack([circle(c, 130, 84, 100, 44)[50:], circle(c, 170, 84, 100, 44)[:50]]), A, 1)
    elif name == 'progress-bar-zoo': [k.stroke(rect(44, y, 272, 30), 4, close=True) or s(rect(50, y+6, w, 18), A if i % 2 else L, .7) for i, (y, w) in enumerate(((66, 70), (122, 150), (178, 226), (234, 110), (290-10, 260)))]
    elif name == 'cursor-effects': [(s(place(poly([(0, 0), (0, 120), (30, 94), (52, 140), (74, 130), (54, 86), (92, 84)]), 70+i*50, 60+i*44, 1), q, .9), k.stroke(place(poly([(0, 0), (0, 120), (30, 94), (52, 140), (74, 130), (54, 86), (92, 84)]), 70+i*50, 60+i*44), 5, B, close=True)) for i, q in enumerate((A, A, L))]
    elif name == 'split-flap-ticker': [(s(rect(40+i*96, 90, 86, 180), L if i != 1 else A, 1.2), k.label(d, 83+i*96, 226, 130, B, anchor='middle'), k.fill(path(rect(36+i*96, 177, 94, 6)), B)) for i, d in enumerate('4:2')]
    elif name == 'constellation-maker': P = [(60, 240), (120, 150), (190, 190), (236, 90), (304, 130), (270, 270)]; [k.line(P[i], P[j], 3) for i, j in ((0, 1), (1, 2), (2, 3), (3, 4), (2, 5))]; [s(circle(*p, 9+4*(i % 3), 40), A if i == 3 else L, .8) for i, p in enumerate(P)]
    elif name == 'noise-gallery': [s(circle(56+i*31, 56+j*31, max(1.5, 7+7*math.sin(i*.9+j*.4)*math.cos(j*.8-i*.2)), 18), A if math.sin(i*.5+j*.7) > .35 else L, .5) for i in range(9) for j in range(9)]
    elif name == 'glyph-evolution': k.label('A', 180, 280, 270, A, anchor='middle'); k.stroke([(60, 120), (150, 60), (150, 190)], 0.1); [k.line((40, y), (320, y), 2.6, dash='axis') for y in (98, 282)]
    elif name == 'typing-playground': [s(rect(40+i*58+j*14, 110+j*58, 48, 48), A if (i, j) in ((1, 1), (3, 0)) else L, 1) for j in range(3) for i in range(5-(j == 2))]
    elif name == 'year-in-pixels': [s(rect(44+i*24, 44+j*24, 17, 17), A if q > .66 else L, .5) if q > .2 else k.dot(52+i*24, 52+j*24, 2) for (i, j), q in zip([(i, j) for i in range(12) for j in range(12)], R(144))]
    elif name == 'password-manager-onboarding': s(rect(84, 160, 192, 150), A, 1.6); k.arc(c, 162, 62, pi, 2*pi, 24); s(circle(c, 220, 20, 60), B, .8); s(poly([(172, 230), (188, 230), (194, 274), (166, 274)]), B, .8)
    elif name == 'boot-sequence': s(rect(44, 56, 272, 216), L, 1.8); s(rect(62, 74, 236, 180), B, 1); [k.stroke([(80, y), (80+w, y)], 9, A if i == 4 else L) for i, (y, w) in enumerate(((100, 90), (128, 150), (156, 60), (184, 120), (218, 24)))]; s(rect(130, 276, 100, 22), L, 1)
    elif name == 'homelab-status': [(s(rect(70, 60+i*62, 220, 50), L, 1.2), [s(circle(q, 85+i*62, 8, 30), A if (i+j) % 2 else B, .5) for j, q in enumerate((92, 119, 146))], k.cut([[(180, 85+i*62), (270, 85+i*62)]], 10, 10)) for i in range(4)]
    elif name == 'htop-widget': [k.stroke([(60, y), (60+w, y)], 15, A if i % 3 == 0 else L) for i, (y, w) in enumerate(((70, 210), (106, 90), (142, 170), (178, 130), (214, 240), (250, 60), (286, 150)))]
    else: s(rect(90, 90, 180, 180), L, 1.6); s(rect(128, 128, 104, 104), A, 1); [k.stroke([(x, y0), (x, y0+34)], 9) or k.stroke([(y0, x), (y0+34, x)], 9) for x in (116, 159, 202, 245) for y0 in (52, 274)]
    k.dust(24); return k, name
GALLEY = 'vivarium starlit-void self-critiquing-page city-from-a-seed liquid-menu poster-generator iridescent-tarot installer shader-wallpapers organic-loaders satisfying-buttons progress-bar-zoo cursor-effects split-flap-ticker constellation-maker noise-gallery glyph-evolution typing-playground year-in-pixels password-manager-onboarding boot-sequence homelab-status htop-widget cpu-architecture-explorer'.split()

NAMES = 'split wide labs api home logs scale radio tunnel dolls mountain strata cans bucket maze owl sprout books suitcase apples greenhouse tortoise quill led post graft tower sunflower tools letter moult jars keyhole signpost web crane ham_days ham_scores ham_station'.split()
def raster(svg):
    out = subprocess.run(['magick', svg, '-depth', '8', 'rgb:-'], check=True, capture_output=True).stdout; return np.frombuffer(out, np.uint8).astype(np.float32)
def run(n):
    """draw, then cut the accent out: render it once in black and once in white; where the two differ is accent."""
    k, alt = mini(n, 200+GALLEY.index(n)) if n in GALLEY else globals()[n](); os.makedirs(f'{OUT}/galley', exist_ok=True); tmp = f'{OUT}/_{n}'; k.save(tmp+'.svg', alt); t = open(tmp+'.svg', encoding='utf-8').read(); r = []
    for c in ('#000000', '#FFFFFF'):
        with open(tmp+'x.svg', 'w', encoding='utf-8') as f: f.write(t.replace(PAPER[2], c))
        r.append(raster(tmp+'x.svg').reshape(k.h, k.w, 3))
    a = np.clip(1-(r[1]-r[0]).mean(2)/255, 0, 1); bg = np.array([int(PAPER[0][i:i+2], 16) for i in (1, 3, 5)], np.float32); rgb = np.where(a[..., None] > .02, r[0]/np.maximum(a[..., None], .02), bg); px = np.dstack([np.clip(rgb, 0, 255), a*255]).round().astype(np.uint8).tobytes()
    src = ['magick', '-size', f'{k.w}x{k.h}', '-depth', '8', 'rgba:-', '-define', 'webp:alpha-quality=90', '-define', 'webp:method=6']; name = n.replace('_', '-')
    if n in GALLEY: subprocess.run([*src, '-quality', '80', f'{OUT}/galley/{n}.webp'], input=px, check=True)
    else: subprocess.run([*src, '-quality', '80', f'{OUT}/{name}.webp'], input=px, check=True); subprocess.run([*src, '-resize', '520', '-quality', '82', f'{OUT}/{name}-sm.webp'], input=px, check=True)
    os.remove(tmp+'x.svg'); os.remove(tmp+'.svg'); return name, alt
if __name__ == '__main__':
    todo = [a.replace('-', '_') if a not in GALLEY else a for a in sys.argv[1:]] or NAMES+GALLEY
    with ProcessPoolExecutor(6) as ex:
        for n, alt in ex.map(run, todo): print(f'{n}: {alt}')
