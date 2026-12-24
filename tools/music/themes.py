# Batch 18: three new takes on the menu theme, built to sit with the driving music and the finish tune Michael liked
# (same key, same instruments, the drive tune's motif and the finish's rising D-F#-A-D). Run: python3 tools/music/themes.py audio/music
import sys, importlib.util, os
spec = importlib.util.spec_from_file_location('c', os.path.join(os.path.dirname(__file__), 'compose.py')); c = importlib.util.module_from_spec(spec); spec.loader.exec_module(c)
m, CH, Track, guitar, flute, accordion, pandero, bass, strum = c.mid, c.CH, c.Track, c.guitar, c.flute, c.accordion, c.pandero, c.bass, c.strum
OUT = sys.argv[1] if len(sys.argv) > 1 else 'audio/music'; c.OUT = OUT

def mel(T, notes, t, beat, inst='flute', pan=.25, vel=.8):
    for n, d in notes:
        if n != 'r':
            if inst == 'flute': T.add(flute(m(n), d * beat * .92, vel), t, pan=pan)
            else: T.add(accordion([m(n)], d * beat * .9, vel), t, pan=pan)
        t += d * beat
    return t

# A. "Open road": a steady western gallop, the guitar strumming straight eighths, the txistu stating the drive tune's motif slowly and proudly
def open_road():
    Q = 60 / 104; E = Q / 2
    prog = ['D', 'D', 'G', 'D', 'Bm', 'G', 'A', 'A'] * 2 + ['G', 'D', 'G', 'A', 'G', 'D', 'A', 'D'] * 2
    T = Track(len(prog) * 4 * Q)
    for b, ch in enumerate(prog):
        t0 = b * 4 * Q
        for k in range(8): strum(T, ch, t0 + k * E, up=k % 2 == 1, vel=.42 if k % 2 else .55, mute=k % 4 not in (0, 3), spread=.007)
        for k in (0, 2): T.add(bass(m(CH[ch][0]) - (12 if m(CH[ch][0]) > 45 else 0), Q * 1.5, .75), t0 + k * Q)
        T.add(pandero('hit', .45), t0 + Q, pan=.35); T.add(pandero('hit', .45), t0 + 3 * Q, pan=.35)
    motif = [('D5', 1.5), ('C#5', .5), ('D5', 1), ('A4', 1), ('B4', 1.5), ('A4', .5), ('F#4', 2), ('G4', 1), ('A4', 1), ('B4', 1), ('G4', 1), ('A4', 4),
             ('D5', 1.5), ('C#5', .5), ('D5', 1), ('E5', 1), ('F#5', 1.5), ('E5', .5), ('D5', 2), ('C5', 1), ('B4', 1), ('A4', 1), ('C#5', 1), ('D5', 4)]
    mel(T, motif, 8 * 4 * Q, Q); mel(T, motif, 24 * 4 * Q, Q)
    for b in range(16, 24, 2): T.add(accordion([m(n) for n in CH[prog[b]][2:5]], 2 * 4 * Q * .95, .45), b * 4 * Q, pan=-.2)
    return T.render(loop=True, verb=.22)

# B. "Trikitixa waltz": a lilting 3/4 led by the button accordion, guitar on the oom-pah-pah, the txistu answering
def waltz():
    Q = 60 / 152
    prog = ['D', 'D', 'A', 'A', 'A', 'A', 'D', 'D', 'D', 'D', 'G', 'G', 'D', 'A', 'D', 'D'] * 2
    T = Track(len(prog) * 3 * Q)
    for b, ch in enumerate(prog):
        t0 = b * 3 * Q
        T.add(bass(m(CH[ch][0]) - (12 if m(CH[ch][0]) > 45 else 0), Q * 1.2, .7), t0)
        for k in (1, 2): T.add(guitar(m(CH[ch][2]), Q * .6, .5, .5, True), t0 + k * Q, pan=-.3); T.add(guitar(m(CH[ch][3]), Q * .6, .45, .5, True), t0 + k * Q + .008, pan=-.2)
        if b % 4 == 0: T.add(pandero('jing', .3), t0, pan=.4)
    tune = [('F#4', 1), ('A4', 1), ('D5', 1), ('C#5', 2), ('B4', 1), ('A4', 3), ('E4', 3), ('G4', 1), ('B4', 1), ('E5', 1), ('D5', 2), ('C#5', 1), ('A4', 6),
            ('F#4', 1), ('A4', 1), ('D5', 1), ('E5', 2), ('F#5', 1), ('E5', 2), ('D5', 1), ('B4', 3), ('G4', 1), ('B4', 1), ('D5', 1), ('C#5', 2), ('E5', 1), ('D5', 6)]
    end = mel(T, tune, 0, Q, inst='acc', pan=-.1, vel=.55)
    ans = [('r', 3), ('A5', 1), ('F#5', 1), ('D5', 1), ('E5', 3), ('r', 3), ('C#5', 1), ('E5', 1), ('A5', 1), ('G5', 3), ('F#5', 3), ('r', 6)]
    mel(T, tune, end, Q, inst='flute', vel=.75); mel(T, ans, 0, Q, vel=.45, pan=.4)
    return T.render(loop=True, verb=.3)

# C. "Sunrise over the playa": starts quiet with a lone guitar and the finish's rising D-F#-A-D, then the band comes in
def sunrise():
    Q = 60 / 92
    prog = ['D', 'G', 'D', 'A'] * 2 + ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'A', 'D'] + ['D', 'G', 'D', 'A', 'G', 'D', 'A', 'D']
    T = Track(len(prog) * 4 * Q)
    for b, ch in enumerate(prog):
        t0 = b * 4 * Q; full = b >= 8
        if not full:
            for k, idx in enumerate([0, 3, 4, 5, 4, 3, 2, 3]): T.add(guitar(m(CH[ch][idx]), Q, .55, .4), t0 + k * Q / 2, pan=-.25)
        else:
            strum(T, ch, t0, vel=.6, spread=.014); strum(T, ch, t0 + 1.5 * Q, up=True, vel=.45); strum(T, ch, t0 + 2 * Q, vel=.55, spread=.012); strum(T, ch, t0 + 3 * Q, up=True, vel=.45)
            T.add(bass(m(CH[ch][0]) - (12 if m(CH[ch][0]) > 45 else 0), Q * 3.6, .8), t0)
            T.add(accordion([m(n) for n in CH[ch][2:5]], 4 * Q * .95, .35), t0, pan=-.15)
            T.add(pandero('hit', .5), t0, pan=.35); T.add(pandero('jing', .35), t0 + 2 * Q, pan=.35)
            if b == len(prog) - 1: T.add(pandero('roll', .4), t0 + 2 * Q, pan=.35)
    intro = [('D4', 1), ('F#4', 1), ('A4', 1), ('D5', 5), ('C#5', 1), ('B4', 1), ('A4', 6),
             ('D4', 1), ('F#4', 1), ('A4', 1), ('D5', 3), ('E5', 2), ('C#5', 8)]
    mel(T, intro, 0, Q, vel=.6)
    big = [('F#5', 2), ('E5', 1), ('D5', 1), ('E5', 2), ('A4', 2), ('D5', 2), ('C#5', 1), ('B4', 1), ('A4', 4), ('B4', 2), ('C#5', 1), ('D5', 1), ('E5', 2), ('A5', 2), ('G5', 2), ('F#5', 1), ('E5', 1), ('E5', 4),
           ('F#5', 2), ('E5', 1), ('D5', 1), ('E5', 2), ('A4', 2), ('B4', 2), ('D5', 1), ('E5', 1), ('F#5', 4), ('G5', 2), ('F#5', 1), ('E5', 1), ('D5', 2), ('C#5', 2), ('D5', 6)]
    mel(T, big, 8 * 4 * Q, Q, vel=.85)
    return T.render(loop=True, verb=.32)

if __name__ == '__main__':
    c.save(open_road(), 'theme-a', .74); c.save(waltz(), 'theme-b', .72); c.save(sunrise(), 'theme-c', .74)
