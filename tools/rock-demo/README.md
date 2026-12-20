# Rock demo renderer (offline, studio-style)

Renders a ~40 s rock demo outside the app, to agree on the target sound before the app changes.

- `drums.py`: a real drummer's take from the Magenta Groove MIDI Dataset (CC BY 4.0, drummer1/session3/9_rock_135, bars 47-67)
  played through all 13 mics of DrumGizmo DRSKit (CC BY 4.0): kick in/out, snare top/bottom, hi-hat, 3 toms, ride, overheads, room.
- `band.py`: DI guitars (Karoryfer Emily + Black, CC0) down-strummed power chords, palm mutes in the verse; DI bass (Karoryfer Growlybass, CC0).
- `mix.py`: guitars through Neural Amp Modeler captures (pelennor2170/NAM_models, GPL-3: Marshall JVM OD2 + Bugera 333 crunch, both with cab),
  bass DI + Tech21 dUg drive blend; drum close-mic EQ/compression, hit-gated toms, crushed room, bus glue; master glue + true-peak limiter, -10.7 LUFS.
- NAM renderer: NeuralAmpModelerCore `tools/render` (build with cmake).

Usage: `python3 drums.py <gmd midi> 135 47 67.1 out && python3 band.py out && python3 mix.py out`
