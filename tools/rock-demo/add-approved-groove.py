#!/usr/bin/env python3
# Put the drummer take Dary approved for Rock (20 Dec demo v5-v7) first in src/grooves.json:
# Magenta GMD drummer1/session3/18_rock_128, bars 37-52 (8 bars hi-hat groove + fill, 8 bars ride + fill). Usage: add-approved-groove.py <groove dir>
import sys, json, mido
SRC = sys.argv[1]
MAP = {36: 0, 38: 1, 40: 1, 37: 8, 48: 6, 50: 6, 45: 6, 47: 6, 43: 5, 58: 5, 46: 4, 26: 4, 42: 3, 22: 3, 44: 3,
       49: 11, 55: 11, 57: 11, 52: 11, 51: 10, 59: 10, 53: 10}
m = mido.MidiFile(f'{SRC}/drummer1/session3/18_rock_128_beat_4-4.mid')
t, notes = 0, []
for msg in mido.merge_tracks(m.tracks):
    t += msg.time
    if msg.type == 'note_on' and msg.velocity > 0 and msg.note in MAP:
        notes.append((t / m.ticks_per_beat, MAP[msg.note], msg.velocity, msg.note))
bars = [[] for _ in range(16)]
for b, tr, v, note in notes:
    k = int((b + .15) // 4) - 37
    if 0 <= k < 16:
        if note == 44: v = int(v * .55)
        bars[k].append([round((b - 4 * (k + 37)) * 100), tr, v])
bars = [sorted(x) for x in bars]
G = json.load(open('src/grooves.json'))
G = [g for g in G if not g['n'].endswith('(approved demo)')]
i = next(i for i, g in enumerate(G) if g['g'] == 'Rock')
G.insert(i, {'g': 'Rock', 'n': 'Drummer 1, rock 128 BPM (approved demo)', 'bpm': 128, 'bars': bars})
json.dump(G, open('src/grooves.json', 'w'), separators=(',', ':'))
print('bars', [len(b) for b in bars])
