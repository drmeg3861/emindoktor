#!/usr/bin/env python3
"""Ana sayfanın giriş manzarası (Karadeniz vadisi, yayla evi) — tamamı kodla çizilir, fotoğraf değildir.
Kullanım: python3 tools/manzara.py CIKTI_KLASORU   (numpy, scipy, Pillow ister)
Üretir: manzara.webp (2400), manzara-m.webp (dikey, telefon), manzara-gece.webp (alt bant)"""
import sys, os
import numpy as np
from scipy.ndimage import zoom, gaussian_filter, gaussian_filter1d
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1] if len(sys.argv) > 1 else '.'
W, H = 2560, 1600
R = np.random.default_rng(61)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = xx / W, yy / H

def hexc(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32) / 255
def lerp(a, b, t): return a + (b - a) * t
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def fbm2(sx, sy, octv=5, seed=0, gain=.5):
    r = np.random.default_rng(seed); o = np.zeros((H, W), np.float32); amp, tot = 1., 0.
    for k in range(octv):
        nx, ny = int(sx * 2**k) + 3, int(sy * 2**k) + 3
        g = r.random((ny, nx)).astype(np.float32)
        z = zoom(g, (H / (ny - 2) , W / (nx - 2)), order=3)[:H, :W]
        o += amp * z; tot += amp; amp *= gain
    return o / tot

def fbm1(n, octv=7, seed=0, gain=.5):
    r = np.random.default_rng(seed); o = np.zeros(W); amp, tot = 1., 0.
    for k in range(octv):
        m = int(n * 2**k) + 4
        g = r.random(m); o += amp * np.interp(np.linspace(1, m - 2, W), np.arange(m), g); tot += amp; amp *= gain
    return gaussian_filter1d(o / tot, 2) - .5

# ---------- gökyüzü ----------
top, mid, low, sun = hexc('#33475a'), hexc('#6f8796'), hexc('#c3a58f'), hexc('#ffd08a')
t = v / .56
img = np.where((t < .55)[..., None], lerp(top, mid, smooth(0, .55, t)[..., None]), lerp(mid, low, smooth(.55, 1.05, t)[..., None]))
SX, SY = .47, .515
d = np.hypot((u - SX) * 1.35, (v - SY) * 1.5)
img = lerp(img, sun, (np.exp(-(d / .20)**2) * .85)[..., None])
img = lerp(img, hexc('#e8a978'), (np.exp(-(d / .42)**2) * .38)[..., None])
# bulutlar: yatay uzamış, alttan ışıklı
c1 = fbm2(3.2, 7, 6, 11, .55); c2 = fbm2(5, 16, 6, 12, .55)
cl = smooth(.50, .72, c1 * .62 + c2 * .38 + .06 * (1 - v))
lit = np.exp(-(d / .5)**2)
ccol = lerp(hexc('#46586a'), hexc('#f3bf94'), (lit * .95)[..., None])
img = lerp(img, ccol, (cl * .62 * smooth(.62, .30, v))[..., None])
c3 = smooth(.55, .75, fbm2(4, 26, 5, 13, .5))
img = lerp(img, hexc('#ffdcae'), (c3 * lit * .5 * smooth(.2, .45, v))[..., None])

# ---------- deniz ufku ----------
HOR = .535
sea = smooth(HOR - .0008, HOR + .0008, v)
gl = np.exp(-((u - SX) / .10)**2)
rip = fbm2(30, 260, 3, 21, .6)
seac = lerp(hexc('#8b97a0'), hexc('#ffdba6'), np.clip(gl * (.35 + rip * .9), 0, 1)[..., None])
img = lerp(img, seac, sea[..., None])

# ---------- ladin damgaları ----------
def spruce(h, seed):
    r = np.random.default_rng(seed); S = 4; w = int(h * .46) | 1
    im = Image.new('L', (w * S, h * S), 0); dr = ImageDraw.Draw(im); cx = w * S / 2
    n = max(5, int(h / 5)); H4 = h * S
    dr.line([(cx, 0), (cx, H4)], fill=255, width=max(2, S // 2 + h // 40))
    for i in range(n):
        y = H4 * (.05 + .93 * (i / n)**.92); half = (w * S / 2) * (.10 + .90 * (i / n)**.95) * (.72 + .36 * r.random())
        dp = H4 / n * (1.1 + .7 * r.random())
        l = half * (.8 + .3 * r.random()); rr = half * (.8 + .3 * r.random())
        dr.polygon([(cx, y - dp * .55), (cx + rr, y + dp), (cx + rr * .45, y + dp * .72), (cx, y + dp * .9), (cx - l * .45, y + dp * .72), (cx - l, y + dp)], fill=255)
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
    lx = np.linspace(-1, 1, w)[None, :]; ly = np.linspace(0, 1, h)[:, None]
    tex = r.random((h, w)) * .35
    return a, lx, ly, tex

SPR = {}
def sprite(h):
    h = max(5, int(h)); k = (h, int(R.integers(0, 6)))
    if k not in SPR: SPR[k] = spruce(h, h * 31 + k[1])
    return SPR[k]

def stamp(x, y, h, cd, cl_, sx):
    """taban (x,y); cd koyu, cl_ ışıklı renk; sx güneşin yönü (-1..1)"""
    a, lx, ly, tex = sprite(h); hh, ww = a.shape
    x0, y0 = int(x - ww / 2), int(y - hh)
    xa, ya, xb, yb = max(0, x0), max(0, y0), min(W, x0 + ww), min(H, y0 + hh)
    if xa >= xb or ya >= yb: return
    s = np.s_[ya - y0:yb - y0, xa - x0:xb - x0]
    li = np.clip(.30 + .42 * lx * sx + .30 * (1 - ly) + tex - .15, 0, 1)[s][..., None]
    A = a[s][..., None]
    img[ya:yb, xa:xb] = img[ya:yb, xa:xb] * (1 - A) + (cd + (cl_ - cd) * li) * A

def ridge(base, amp, vamp, p, seed, n, cx=SX):
    x = np.linspace(0, 1, W); return base - vamp * np.abs(x - cx)**p - amp * fbm1(n, 8, seed, .5)

fogn = fbm2(3.5, 9, 6, 31, .55); fogn2 = fbm2(6, 14, 6, 32, .55)

def layer(y0, dark, light, fog, fogtop, fogk, seed, tree=0, count=0, slope=None, fn=fogn):
    global img
    ry = y0 * H; m = smooth(-1.2, 1.2, yy - ry[None, :])
    dep = np.clip((yy - ry[None, :]) / (H * .30), 0, 1)
    tx = fbm2(26, 34, 5, seed + 100, .62)
    big = fbm2(7, 9, 4, seed + 200, .5)
    sd = np.sign(SX - u) * np.clip(np.abs(SX - u) * 2.2, 0, 1)
    li = np.clip((big - .42) * 1.5 + (tx - .5) * .9 + .25 * np.exp(-dep * 5) + .22 * (1 - np.abs(sd)), 0, 1)
    col = lerp(dark, light, li[..., None])
    img = lerp(img, col, m[..., None])
    if tree:
        xs = R.random(count) * W; dy = R.random(count)**1.35 * H * .34
        ys = ry[np.clip(xs.astype(int), 0, W - 1)] + dy
        # sırt hattı ağaçları
        xs2 = np.arange(0, W, tree * .20) + R.normal(0, tree * .12, len(np.arange(0, W, tree * .20)))
        xs2 = xs2[(xs2 > 0) & (xs2 < W - 1)]; ys2 = ry[xs2.astype(int)] + tree * .30
        keep = R.random(len(xs2)) < .86; xs2, ys2 = xs2[keep], ys2[keep]
        X = np.r_[xs, xs2]; Y = np.r_[ys, ys2]; o = np.argsort(Y)
        gap = fbm2(9, 12, 4, seed + 300, .5)
        for i in o:
            x, y = X[i], Y[i]; yi = min(H - 1, int(y)); xi = min(W - 1, int(x))
            if y > H + tree * 1.5: continue
            if gap[yi, xi] > .60 and i < count: continue
            g = np.clip((big[yi, xi] - .40) * 1.8, 0, 1)
            h = tree * (.62 + .62 * R.random())
            sx = np.clip((SX - x / W) * 3, -1, 1)
            cd = lerp(dark * .72, dark, g); cc = lerp(dark, light, .35 + .65 * g) * (.86 + .28 * R.random())
            stamp(x, y, h, cd, cc, sx)
    # vadi sisi: katmanın tabanına doğru
    f = smooth(fogtop, fogtop + .17, v) * np.clip(.35 + (fn - .42) * 2.4, 0, 1)
    f = np.maximum(f, smooth(fogtop + .06, fogtop + .26, v) * .75) * fogk
    warm = np.exp(-((u - SX) / .30)**2)
    fc = lerp(fog, hexc('#f0c49a'), (warm * .55)[..., None])
    mm = smooth(-H * .03, H * .05, yy - ry[None, :])
    img = lerp(img, fc, (f * mm)[..., None])

F = hexc
layer(ridge(.548, .040, .22, 1.25, 41, 5), F('#8291a0'), F('#a9a7a5'), F('#b9b3ae'), .50, .75, 41)
layer(ridge(.572, .060, .42, 1.30, 42, 6), F('#64788a'), F('#93959a'), F('#aeb0b1'), .52, .75, 42)
layer(ridge(.610, .080, .62, 1.30, 43, 6), F('#47606e'), F('#7d8a8a'), F('#a3adb1'), .56, .72, 43, 10, 9000, fn=fogn2)
layer(ridge(.670, .095, .80, 1.35, 44, 5, .45), F('#2c4651'), F('#66776f'), F('#93a2a8'), .62, .66, 44, 20, 9000)
layer(ridge(.752, .100, 1.02, 1.42, 47, 4, .50), F('#16303a'), F('#4d6256'), F('#7d9097'), .70, .60, 45, 40, 5200, fn=fogn2)

# uzak yamaçlarda köy ışıkları
Lt = np.zeros((H, W), np.float32)
for x, y, s in [(.245, .600, 1.5), (.262, .612, 1.1), (.232, .618, 1.0), (.285, .634, 1.3), (.205, .588, .9), (.715, .612, 1.2), (.735, .600, 1.4), (.748, .622, 1.0), (.70, .632, .9), (.785, .596, 1.0), (.318, .655, 1.0), (.655, .652, 1.1)]:
    Lt[int(y * H), int(x * W)] = s
glow = gaussian_filter(Lt, 1.6) * 24 + gaussian_filter(Lt, 7) * 90
img = np.clip(img + glow[..., None] * F('#ffc56a') * .85, 0, 1)

# ---------- yakın çayır ----------
x1 = np.linspace(0, 1, W)
fg = (.845 - .055 * np.exp(-((x1 - .64) / .22)**2) + .035 * np.exp(-((x1 - .30) / .16)**2) - .16 * np.clip(x1 - .82, 0, 1) - .10 * np.clip(.10 - x1, 0, 1)) + .010 * fbm1(8, 7, 71)
fy = fg * H
m = smooth(-1.5, 1.5, yy - fy[None, :]); dep = np.clip((yy - fy[None, :]) / (H * .22), 0, 1)
gt = fbm2(18, 26, 6, 72, .6); gb = fbm2(5, 8, 4, 73, .5)
li = np.clip(.62 * np.exp(-dep * 4.2) * np.exp(-((u - .55) / .42)**2) + (gb - .45) * .8 + (gt - .5) * .5, 0, 1)
gcol = lerp(F('#11252a'), F('#8a9355'), li[..., None])
img = lerp(img, gcol, m[..., None])

# patika
py = np.linspace(0, 1, H); PX = lambda q: .612 - .16 * q + .045 * np.sin(q * 5.2)
q = np.clip((v - .800) / .20, 0, 1); wd = .0028 + .030 * q**1.5
pd = np.abs(u - PX(q)); pa = smooth(1.0, .45, pd / wd) * smooth(.800, .815, v) * (.55 + .5 * gt)
img = lerp(img, lerp(F('#c9ab80'), F('#4d5348'), smooth(0, .8, q)[..., None]), np.clip(pa * .75, 0, 1)[..., None])

# ---------- yayla evi ----------
S = 3; bw, bh = 460, 330
hx, hy = int(.632 * W), int((.845 - .052) * H)
hi = Image.new('RGBA', (bw * S, bh * S), (0, 0, 0, 0)); dr = ImageDraw.Draw(hi)
def P(pts, c): dr.polygon([(x * S, y * S) for x, y in pts], fill=c)
# taş zemin kat, ahşap üst kat, geniş saçaklı çatı
P([(110, 236), (290, 236), (290, 292), (110, 292)], (74, 78, 78, 255)); P([(290, 236), (372, 226), (372, 280), (290, 292)], (47, 54, 58, 255))
r2 = np.random.default_rng(5)
for i in range(70):
    x = 112 + r2.random() * 172; y = 239 + r2.random() * 47; w_ = 9 + r2.random() * 14; k = int(r2.integers(-16, 22))
    dr.rounded_rectangle([x * S, y * S, min(289, x + w_) * S, min(291, y + 7) * S], 2 * S, fill=(82 + k, 84 + k, 82 + k, 255))
P([(110, 158), (290, 158), (290, 238), (110, 238)], (122, 84, 54, 255)); P([(290, 158), (372, 152), (372, 228), (290, 238)], (66, 50, 42, 255))
for i in range(11):
    y = 160 + i * 7.2; dr.line([(110 * S, y * S), (290 * S, y * S)], fill=(84, 57, 38, 255), width=S)
    dr.line([(290 * S, y * S), (372 * S, (y * .955 + 5) * S)], fill=(48, 37, 33, 255), width=S)
P([(200, 86), (290, 158), (110, 158)], (104, 71, 47, 255))
for i in range(9):
    x = 128 + i * 18; dr.line([(x * S, 158 * S), (x * S, (158 - max(0, 72 * (1 - abs(x - 200) / 90)) + 4) * S)], fill=(78, 53, 37, 255), width=S)
P([(200, 74), (300, 74), (392, 156), (298, 168)], (60, 66, 72, 255)); P([(200, 74), (92, 168), (104, 170), (201, 86), (298, 170), (302, 164)], (88, 80, 74, 255))
for i in range(1, 9):
    f = i / 9; dr.line([((200 + 100 * f) * S, 74 * S), ((298 + 94 * f) * S, (168 - 12 * f) * S)], fill=(48, 47, 50, 255), width=S)
P([(306, 56), (326, 56), (326, 100), (306, 84)], (84, 82, 80, 255))
def win(x, y, w_, h_):
    dr.rectangle([(x - 3) * S, (y - 3) * S, (x + w_ + 3) * S, (y + h_ + 3) * S], fill=(232, 222, 200, 255))
    dr.rectangle([x * S, y * S, (x + w_) * S, (y + h_) * S], fill=(255, 201, 104, 255))
    dr.line([((x + w_ / 2) * S, y * S), ((x + w_ / 2) * S, (y + h_) * S)], fill=(150, 104, 58, 255), width=2 * S)
    dr.line([(x * S, (y + h_ / 2) * S), ((x + w_) * S, (y + h_ / 2) * S)], fill=(150, 104, 58, 255), width=2 * S)
win(132, 180, 30, 34); win(236, 180, 30, 34); win(189, 122, 22, 22)
dr.rectangle([184 * S, 176 * S, 216 * S, 238 * S], fill=(58, 40, 30, 255)); dr.rectangle([188 * S, 181 * S, 212 * S, 200 * S], fill=(255, 196, 96, 255))
P([(180, 238), (220, 238), (226, 292), (174, 292)], (96, 92, 84, 255))
for i in range(6): dr.line([((180 - i) * S, (240 + i * 9) * S), ((220 + i) * S, (240 + i * 9) * S)], fill=(60, 60, 58, 255), width=2 * S)
k = .56; hi = hi.resize((int(bw * k * 1.0), int(bh * k)), Image.LANCZOS)
ha = np.asarray(hi, np.float32) / 255; hh, ww = ha.shape[:2]
x0, y0 = hx - ww // 2, hy - int(286 * k)
A = ha[..., 3:]; amb = lerp(F('#8fa0a4'), F('#ffe2bd'), .55)
lum = (ha[..., :3].max(-1, keepdims=True) > .92)
hc = np.where(lum, ha[..., :3], ha[..., :3] * amb * .92 + .02)
img[y0:y0 + hh, x0:x0 + ww] = img[y0:y0 + hh, x0:x0 + ww] * (1 - A) + hc * A
wl = np.zeros((H, W), np.float32); wl[y0:y0 + hh, x0:x0 + ww] = (lum[..., 0] * A[..., 0])
bl = gaussian_filter(wl, 9) * .55 + gaussian_filter(wl, 34) * 1.1 + gaussian_filter(wl, 90) * .9
img = np.clip(img + bl[..., None] * F('#ffb85c') * .75, 0, 1)
# baca dumanı
sm = np.zeros((H, W), np.float32); cx, cy = x0 + 316 * k, y0 + 54 * k
for i in range(150):
    f = i / 150; x = cx + 26 * np.sin(f * 5) * f + 70 * f**1.6; y = cy - 210 * f
    xi, yi = int(x), int(y)
    if 0 <= xi < W and 0 <= yi < H: sm[yi, xi] += (1 - f)**1.2
sm = gaussian_filter(sm, 6) * 26 + gaussian_filter(sm, 16) * 60
img = lerp(img, F('#d9d3cb'), np.clip(sm * .16, 0, .34)[..., None])

# ---------- yakın ladinler (kenarlar) ----------
near = [(.012, 1.02, 640), (.066, 1.04, 520), (.112, 1.03, 390), (.150, .985, 270), (.182, .955, 190), (.965, 1.02, 700), (.915, 1.05, 560), (.868, 1.02, 420), (.830, .97, 280), (.800, .945, 190), (.778, .915, 130), (.206, .93, 140), (.560, .853, 74), (.545, .850, 56), (.727, .815, 92), (.742, .822, 116)]
for x, y, h in sorted(near, key=lambda a: a[1]):
    stamp(x * W, y * H, h, F('#0a1a20'), F('#3c5148') if h < 300 else F('#22383a'), np.clip((SX - x) * 3, -1, 1))

# ---------- otlar ----------
gi = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)); gd = ImageDraw.Draw(gi)
n = 52000; gx = R.random(n); gq = R.random(n)**.75; o = np.argsort(gq)
for i in o:
    x = gx[i] * W; xi = int(x); b = fy[xi] + gq[i] * (H - fy[xi]) * 1.04; yv = b / H
    qq = np.clip((yv - .800) / .20, 0, 1)
    if abs(gx[i] - PX(qq)) < (.0028 + .030 * qq**1.5) * .62: continue
    if abs(x - hx + 10) < 70 and b < hy + 6: continue
    L = 5 + 44 * gq[i]**1.5 * (.6 + .8 * R.random()); ln = R.normal(0, .28) * L + 5 * gq[i]
    warm_ = np.exp(-gq[i] * 3.2) * np.exp(-((gx[i] - .55) / .36)**2); rn = R.random()
    c = lerp(F('#142a2c'), F('#b7ab62'), np.clip(warm_ * .9 * (.45 + .7 * rn) + .16 * rn, 0, 1))
    cc = tuple(int(q_ * 255) for q_ in c); wd_ = 1 if gq[i] < .55 else 2
    gd.line([(x, b), (x + ln * .35, b - L * .6), (x + ln, b - L)], fill=cc, width=wd_)
    if rn > .9955 and gq[i] > .12:
        fc_ = lerp(c, F('#dcd9c8') if rn > .9978 else F('#e8b13a'), .82 - .30 * gq[i]); rr_ = 1.1 + 1.3 * gq[i]
        gd.ellipse([x + ln - rr_, b - L - rr_, x + ln + rr_, b - L + rr_], fill=tuple(int(q_ * 255) for q_ in fc_))
img = np.asarray(gi, np.float32) / 255

# ---------- son dokunuş ----------
img = np.clip(img + gaussian_filter(np.clip(img - .74, 0, 1), (24, 24, 0)) * .8, 0, 1)
vg = 1 - .34 * smooth(.34, .82, np.hypot((u - .5) * 1.05, (v - .52) * .95))
img = img * vg[..., None]
img = np.clip((img - .5) * 1.05 + .5, 0, 1)
img = np.clip(img + R.normal(0, .011, (H, W, 1)).astype(np.float32), 0, 1)
im = Image.fromarray((img * 255).astype(np.uint8))
os.makedirs(out, exist_ok=True)
im.save(os.path.join(out, 'manzara-tam.png'))
im.resize((2400, 1500), Image.LANCZOS).save(os.path.join(out, 'manzara.webp'), quality=80, method=6)
# alt bant: aynı vadi, gece
ng = np.asarray(im, np.float32) / 255; lum_ = ng.mean(-1, keepdims=True)
nb = lerp(ng, lum_ * F('#5c93b8') * 1.45, .80) * lerp(.72, .46, smooth(.2, .9, v))[..., None]
keep_ = np.clip((bl + glow * .8)[..., None] * .9, 0, 1) + wl[..., None]
nb = np.clip(lerp(nb, ng, np.clip(keep_, 0, 1)), 0, 1)
rs = np.random.default_rng(9); st = np.zeros((H, W), np.float32)
for _ in range(420): st[int(rs.random()**1.4 * .46 * H), int(rs.random() * W)] = .35 + .65 * rs.random()
nb = np.clip(nb + (gaussian_filter(st, .9) * 5.5 * smooth(.46, .2, v))[..., None], 0, 1)
Image.fromarray((nb * 255).astype(np.uint8)).crop((0, 300, W, 1500)).resize((2000, 938), Image.LANCZOS).save(os.path.join(out, 'manzara-gece.webp'), quality=78, method=6)
cw = int(H * .60); cx0 = int(.60 * W - cw / 2)
im.crop((cx0, 0, cx0 + cw, H)).resize((960, 1600), Image.LANCZOS).save(os.path.join(out, 'manzara-m.webp'), quality=78, method=6)
