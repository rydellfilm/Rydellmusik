#!/usr/bin/env python3
# The straight shuffle for Blues (Dary, 21 Dec: the first one was "synkoperat och med dålig tajming"). Magenta Groove MIDI, CC BY 4.0:
# drummer1/session1/51_rock-shuffle_125, bars 17-24, the same drummer as the approved Rock. Kick on every beat, snare on 2 and 4, a shuffled ride.
# Kept: his strengths and half of his time offsets. Left out: snare and kick hits between the beats. The soft kick is lifted (he plays it at 20-50 of 127).
# Usage: blues-groove.py <unzipped groove dir> <src/grooves.json>
import json, re, sys, mido
SRC, OUT = sys.argv[1:3]
M = {36: 0, 38: 1, 40: 1, 48: 6, 50: 6, 45: 6, 47: 6, 43: 5, 58: 5, 46: 4, 26: 4, 42: 3, 22: 3, 44: 3, 49: 11, 55: 11, 57: 11, 52: 11, 51: 10, 59: 10, 53: 10}
m = mido.MidiFile(f'{SRC}/drummer1/session1/51_rock-shuffle_125_beat_4-4.mid'); t = 0; bars = {}
for x in mido.merge_tracks(m.tracks):
    t += x.time
    if x.type == 'note_on' and x.velocity > 0 and x.note in M:
        b = t / m.ticks_per_beat; k = int((b + .15) // 4); bars.setdefault(k, []).append((b - 4 * k, M[x.note], x.velocity, x.note))
def bar(k, fill=False):
    o = []
    for p, i, v, n in bars[k]:
        g = min((q + f for q in range(4) for f in (0, 2 / 3)), key=lambda a: abs(a - p))  # the triplet grid
        on = g == int(g)
        if i == 0 and not on or i == 1 and not fill and not (on and int(g) % 2): continue
        if n == 44: v = v * .55
        if i == 0: v = min(84, 38 + v * 1.1)
        q = p if fill and i in (1, 5, 6) else g + (p - g) * .5
        o.append([round(q * 100), i, round(v)])
    return sorted(o)
order = [17, 18, 19, 21, 22, 18, 19, 23, 17, 21, 22, 24]  # 12 bars, as the 12-bar blues: his own fill closes it
G = [g for g in json.load(open(OUT)) if not g.get('auto')]
B = [bar(k, k == 24) for k in order]; B[0].append([0, 11, 78]); B[0].sort()
G.append({'g': 'Blues shuffle', 'n': 'Drummer 1, straight shuffle 125 BPM', 'bpm': 125, 'auto': 1, 'bars': B})
json.dump(G, open(OUT, 'w'), separators=(',', ':'))
print([len(b) for b in B]); print(B[1]); print(B[11])
