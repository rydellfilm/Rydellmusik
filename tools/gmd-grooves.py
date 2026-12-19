#!/usr/bin/env python3
# Real drummers' grooves for Pulse 16 from the Magenta Groove MIDI Dataset (Google, CC BY 4.0):
# https://magenta.tensorflow.org/datasets/groove  (storage.googleapis.com/magentadata/datasets/groove/groove-v1.0.0-midionly.zip)
# Each app genre gets up to 3 performances by different drummers, 16 bars each (natural fills and variation kept),
# with their own timing and dynamics. Usage: gmd-grooves.py <unzipped groove dir> <out json>
import csv, sys, json, mido

SRC, OUT = sys.argv[1], sys.argv[2]
# Roland TD-11 notes in the dataset -> app drum tracks (kick0 snare1 clap2 ch3 oh4 lt5 ht6 cb7 rim8 sh9 ride10 crash11 conga12)
MAP = {36: 0, 38: 1, 40: 1, 37: 8, 48: 6, 50: 6, 45: 6, 47: 6, 43: 5, 58: 5, 46: 4, 26: 4, 42: 3, 22: 3, 44: 3,
       49: 11, 55: 11, 57: 11, 52: 11, 51: 10, 59: 10, 53: 10}
# app genre: (dataset styles, tempo the genre usually plays)
G = {
 'Rock': (['rock'], 110), 'Pop': (['pop'], 100), 'Funk': (['funk', 'neworleans/funk'], 100), 'Disco': (['dance/disco'], 120),
 'Punk': (['punk'], 176), 'Post-punk': (['punk', 'rock'], 140), 'Shuffle': (['blues/shuffle', 'neworleans/shuffle'], 110),
 'Blues shuffle': (['blues/shuffle', 'neworleans/shuffle'], 96), 'Slow blues': (['blues/shuffle', 'soul'], 62),
 'Minor blues': (['blues/shuffle', 'soul'], 66), 'Chicago shuffle': (['blues/shuffle', 'neworleans/shuffle'], 120),
 'Texas shuffle': (['blues/shuffle', 'neworleans/shuffle'], 132), 'Boogie': (['neworleans/shuffle', 'blues/shuffle', 'country'], 150),
 'Boom bap': (['hiphop'], 90), 'R&B': (['soul', 'hiphop'], 88), 'Lo-fi': (['hiphop'], 78), 'Breakbeat': (['dance/breakbeat', 'funk'], 130),
 'Drum & bass': (['dance/breakbeat'], 174), 'Reggaeton': (['latin/reggaeton'], 95), 'Afrobeats': (['afrobeat', 'highlife'], 104),
 'Reggae': (['reggae'], 76), 'Bossa nova': (['latin/brazilian-bossa'], 110),
}
rows = [r for r in csv.DictReader(open(f'{SRC}/info.csv')) if r['beat_type'] == 'beat' and r['time_signature'] == '4-4' and float(r['duration']) >= 20]


def bars_of(r, n=16):
    m = mido.MidiFile(f'{SRC}/{r["midi_filename"]}')
    t, notes = 0, []
    for msg in mido.merge_tracks(m.tracks):
        t += msg.time
        if msg.type == 'note_on' and msg.velocity > 0 and msg.note in MAP:
            notes.append((t / m.ticks_per_beat, MAP[msg.note], msg.velocity, msg.note))
    if not notes:
        return None
    nb = int(notes[-1][0] // 4)
    bars = [[] for _ in range(nb + 1)]
    for b, tr, v, note in notes:
        k = int((b + .15) // 4)  # notes played a little early still belong to the next bar
        if 0 <= k <= nb:
            pos = b - 4 * k
            if note == 44:
                v = int(v * .55)  # hi-hat foot: softer than a stick hit
            bars[k].append([round(pos * 100), tr, v])
    # skip the count-in/intro bar(s); take 16 bars where the kick and snare (or rim) play
    good = [i for i, x in enumerate(bars) if len(x) >= 4 and any(e[1] == 0 for e in x) and any(e[1] in (1, 8) for e in x)]
    if len(good) < n:
        return None
    start = next((i for i in good if i >= 1 and all(j in good for j in range(i, i + n))), None)
    if start is None:
        return None
    return [sorted(bars[i]) for i in range(start, start + n)]


def score(b):
    # a groove a band can play over: a timekeeper (hi-hat or ride), kick and a clear backbeat, few crashes and tom grooves
    from collections import Counter
    c = Counter(e[1] for x in b for e in x)
    sv = sorted(e[2] for x in b for e in x if e[1] in (1, 8))[-max(1, len(b) * 2):]  # the backbeat: the loudest snare or rim hits
    bad = 0
    bad += max(0, c[11] - 10) * 2           # crash as timekeeper (washy)
    bad += max(0, c[5] + c[6] - 16)          # tom grooves
    bad += 40 if c[3] + c[4] + c[10] < 32 else 0   # no hats/ride
    bad += 30 if (sum(sv) / max(1, len(sv))) < 70 else 0  # backbeat too soft (ghost-note only takes)
    return bad


out = []
for g, (styles, bpm) in G.items():
    cand = [r for r in rows if any(r['style'] == s or r['style'].startswith(s + '/') or r['style'].split('/')[0] == s and '/' not in s for s in styles)]
    cand.sort(key=lambda r: (min(i for i, s in enumerate(styles) if r['style'] == s or r['style'].startswith(s + '/') or (r['style'].split('/')[0] == s and '/' not in s)),
                             abs(int(r['bpm']) - bpm), -float(r['duration'])))
    pool = []
    for k, r in enumerate(cand[:40]):
        b = bars_of(r)
        if b:
            pool.append((score(b) + k * .5, r, b))
    pool.sort(key=lambda x: x[0])
    got, who = [], set()
    for sc, r, b in pool:
        if r['drummer'] in who or len(got) >= 3 or sc >= 30:
            continue
        got.append({'g': g, 'n': f'{r["drummer"].replace("drummer", "Drummer ")}, {r["style"]} {r["bpm"]} BPM', 'bpm': int(r['bpm']), 'bars': b})
        who.add(r['drummer'])
    # a second take by the same drummer when fewer than 3 drummers played the style
    for sc, r, b in pool:
        if len(got) >= 3:
            break
        if sc >= 30 or any(x['bars'] is b for x in got):
            continue
        if True:
            got.append({'g': g, 'n': f'{r["drummer"].replace("drummer", "Drummer ")}, {r["style"]} {r["bpm"]} BPM', 'bpm': int(r['bpm']), 'bars': b})
    print(g, len(got), [x['n'] for x in got])
    out += got
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
print('wrote', OUT, len(out), 'grooves')
