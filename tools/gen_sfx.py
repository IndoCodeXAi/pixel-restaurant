#!/usr/bin/env python3
"""Generate chiptune SFX Game Boy (square/triangle/noise) -> assets/www/sfx/*.wav"""
import wave, struct, random, os
SR = 22050
OUT = os.path.join(os.path.dirname(__file__), '..', 'app', 'src', 'main', 'assets', 'www', 'sfx')
os.makedirs(OUT, exist_ok=True)
random.seed(1989)

def square(ph, duty=0.5): return 1.0 if (ph % 1.0) < duty else -1.0
def tri(ph):
    t = ph % 1.0
    return 4*t-1 if t < 0.5 else 3-4*t

def render(name, dur, gen, vol=0.5):
    n = int(SR*dur); frames = bytearray()
    for i in range(n):
        t = i/SR
        v = max(-1.0, min(1.0, gen(t, i)*vol))
        frames += struct.pack('<h', int(v*32767))
    w = wave.open(os.path.join(OUT, name+'.wav'), 'wb')
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(bytes(frames)); w.close()
    print(name, n*2, 'bytes')

def note(f, t0, t1, duty=0.5):
    def g(t, i):
        if not (t0 <= t < t1): return 0.0
        env = max(0.0, 1.0 - (t-t0)/(t1-t0))
        return square(i*f/SR, duty)*env
    return g

render('blip', .1, note(880, 0, .08))
g1 = note(988, 0, .07); g2 = note(1319, .07, .18)
render('coin', .2, lambda t, i: g1(t, i)+g2(t, i))
render('angry', .35, lambda t, i: square(i*(660*(1-t*.8))/SR, .25)*max(0, 1-t*.9))
render('sizzle', 1.0, lambda t, i: random.uniform(-1, 1)*min(1, t*8)*(1 if t < .6 else max(0, 1-(t-.6)*2.5))*.8)
g1 = note(523, 0, .06); g2 = note(659, .06, .12); g3 = note(784, .12, .2)
render('buy', .22, lambda t, i: g1(t, i)+g2(t, i)+g3(t, i))
seq = [(523, 0, .15), (659, .15, .3), (784, .3, .45), (1047, .45, .7)]
render('dayend', .8, lambda t, i: sum(square(i*f/SR, .5)*max(0, 1-(t-a)/(b-a)*.7) for f, a, b in seq if a <= t < b))
mel = [(659,.5),(659,.5),(784,.5),(880,.5),(784,.5),(659,.5),(587,.5),(523,.5),
       (587,.5),(659,.5),(784,1.0),(659,.5),(523,.5),(587,1.0),(0,.5),(0,.5)]
bass = [(165,.5),(165,.5),(196,.5),(196,.5),(220,.5),(220,.5),(196,.5),(196,.5)]*2
def bgm(t, i):
    v = 0.0; bt = 0
    for f, d in mel:
        if bt <= t < bt+d and f > 0: v += square(i*f/SR, .5)*.45
        bt += d
    bt = 0
    for f, d in bass:
        if bt <= t < bt+d: v += tri(i*f/SR)*.30
        bt += d
    return v
render('bgm', 8.0, bgm)
print('SFX-GENERATED')
