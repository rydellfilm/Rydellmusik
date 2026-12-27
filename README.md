# Pulse 16

A drum machine with a backing band that plays recorded instruments in the browser.

- **Band:** bass, rhythm guitar, keys and a lead instrument play chord progressions (12-bar blues, pop, jazz, soul, reggae and more) in six styles. Each instrument has a choice of recorded sounds, an amp model with drive, tone and reverb, and on/off and volume controls.
- **Drums:** 14 tracks, 16 steps with accents, 25 genre grooves, eight loops (A–H) that can be chained into a song, swing, humanize and a tape stage for analog warmth.
- **Kits:** Studio drums (a multi-sampled acoustic kit with close and room mics), a small acoustic kit, recordings of classic drum machines (TR-808, TR-909, TR-707, TR-606, LinnDrum, Oberheim DMX, SP-12) Studio drums II (SM Drums), Rock kit (DRSKit), Studio kit (Naked Drums) and Tattoo drums.

Every sound is a recording. If a sample set can't be loaded, that instrument stays silent and says so; it never falls back to a synthesized or General MIDI sound (`node tools/no-synth-check.mjs` guards this). One exception of its own: a WAV song made into notes in Song can play its parts with the song's own sounds, rebuilt from measurements of that song (`src/ownsound.js`); no genre, preset or band part uses them. The full per-instrument status is in [docs/sound-audit.md](docs/sound-audit.md).

## Run it

```sh
npm install
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173). `npm run build` writes a static site to `dist/`.

The workflow in `.github/workflows/pages.yml` publishes the site to GitHub Pages on every push to `main`. Turn Pages on under Settings → Pages → Source: GitHub Actions. On a free GitHub plan, Pages needs a public repository.

## Ask AI (optional)

The **Ask AI** panel turns plain words into settings: "kall post-punk i moll, 140 bpm, fill inför refrängen" gives a drum beat, tempo, key, chords, band and an AI fill; "basen hörs inte" gives small mixer changes. Every answer is tried first: **Use this** keeps it, **Back to mine** undoes it, and Ctrl+Z works too.

- It is **off** until you press **AI off → AI on**. Nothing is sent while it is off.
- It uses the Claude API with your own key (create one at console.anthropic.com and set a monthly spending limit there). Type the key under **API key** in the panel. It is saved only on this computer, in `pulse16-ai/key.txt` in your user folder, and never goes back to the browser.
- Model: **Auto** uses Claude Opus 5.5 for beats (about 30–50 öre a question) and Claude Haiku 5.5 for the mix (about 1 öre). You can pick one model for both.
- It needs the app started with `npm run dev` (or "Starta Pulse 16.bat"): the helper lives in the local server (`tools/ai/ai-plugin.js`) and only answers this computer. `P16AI_FAKE=1 npm run dev` gives fixed test answers with no key and no cost.

## Where the sounds come from

- Band instruments and drum machines are streamed at runtime by [smplr](https://github.com/danigb/smplr) (MIT):
  - Grand piano from [Splendid Grand Piano](https://github.com/sfzinstruments/SplendidGrandPiano)
  - Electric pianos from [Greg Sullivan's E-Pianos](https://github.com/sfzinstruments/GregSullivan.E-Pianos), CC BY 3.0
  - Upright bass from [Smolken's double bass](https://github.com/sfzinstruments/dsmolken.double-bass)
  - Drum machines from the Synthabuse collection, hosted by smplr
- Guitars: Karoryfer [Black And Green Guitars](https://github.com/sfzinstruments/karoryfer.black-and-green-guitars), [Emilyguitar](https://github.com/sfzinstruments/karoryfer.emilyguitar) and [Shinyguitar](https://github.com/sfzinstruments/karoryfer.shinyguitar) (all CC0). Bass: Karoryfer [Growlybass](https://github.com/sfzinstruments/karoryfer.growlybass) and [Black And Blue Basses](https://github.com/sfzinstruments/karoryfer.black-and-blue-basses) (CC0; finger and pick basses in `public/samples/bass*`, made by `tools/bass-samples.py`; `bassround`, `bassflat` and `bassflat6` by `tools/bass-round.py`, the last two from Karoryfer [Swagbass](https://github.com/sfzinstruments/karoryfer.swagbass) and [Pastabass](https://github.com/sfzinstruments/karoryfer.pastabass), CC0). The driven basses run through a Neural Amp Modeler capture of a Tech21 dUg pedal by Jason Z ([pelennor2170/NAM_models](https://github.com/pelennor2170/NAM_models)), pre-rendered. Hammond: built from the tonewheels in Chris Beckstrom's [Hammond M100 organ drones](https://archive.org/details/beckstrom_hammond_organ_drones) (CC BY 4.0; edited: cut out, looped and combined per drawbar).
- Rhodes-style piano: [jRhodes3c](https://github.com/sfzinstruments/jlearman.jRhodes3c) (CC BY 4.0, credit jRhodes3d).
- Orchestral and other leads: [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) and [VCSL](https://github.com/sgossner/VCSL) (CC0).
- Film orchestra (Film music tab): VSCO 2 CE and VCSL (both CC0), prepared by tools/film-samples.py into `public/samples/film`. Its guitars, bass and drum kit (tools/film-band.py): Karoryfer guitars, bass and Big Rusty Drums (CC0). Its solo cello (tools/film-solocello.py): [Karoryfer x bigcat cello](https://github.com/sfzinstruments/karoryfer-bigcat.cello) (CC0).
  Its instruments from around the world (tools/film-world.py): [ohmpacks](https://github.com/singpentinkhappy/ohmpacks) (qanun, oud, bağlama, koto, gayageum, sitar, tabla, bamboo flute, bagpipe: CC0), VCSL (folk harp, balafon, mbira, frame drums, darbuka, bells: CC0), Karoryfer Gogodze Phu vol. I, Cithara Barbarica and Big Rusty Drums (CC0), FreePats [Button Accordion HN](https://github.com/freepats/button-accordion-HN), [Spanish Classical Guitar](https://github.com/freepats/spanish-classical-guitar) and [World Percussion](https://github.com/freepats/world-percussion) (CC0), [kora](https://github.com/NeoSoundFonts/SP-Kora) and [whistling](https://github.com/NeoSoundFonts/SP-whistle) recorded by Simone Piervergili (CC0). CC BY 4.0, name them in a film that uses them (the tab says when): ney by [xserra](https://freesound.org/people/xserra/sounds/115398/), shakuhachi by tarane468 ([1](https://freesound.org/people/tarane468/sounds/444654/), [2](https://freesound.org/people/tarane468/sounds/473843/)), singing bowls by [juskiddink](https://freesound.org/people/juskiddink/sounds/122650/) and [sonocrea](https://freesound.org/people/sonocrea/sounds/848194/). The singing electric guitar (Agents style, tools/film-strat.py): [Witch's Strat](https://github.com/NeoSoundFonts/witch-strat) (CC0), played through a TONE3000 capture of a 1964 Vox AC30 by amalgamaudio (the capture itself is not included). The singing man (Sápmi, tools/film-voice.py): [VocalSet](https://zenodo.org/records/1442513) by Wilkins, Seetharaman, Wahl and Pardo (CC BY 4.0; singer male6, cut into single notes). Medieval, Renaissance and Silent film: recorders, Renaissance organ, Italian harpsichord, psaltery, strumstick and the Knight upright piano from VCSL (CC0). Warm trumpet: [TinySOL](https://zenodo.org/records/3685367) by Cella, Ghisi, Lostanlen, Lévy, Fineberg and Maresz. Mandolin: Philharmonia Orchestra samples, played from their public backup, not included here.
- Upright piano: VCSL "Upright Piano, Knight", sampled by Simon Dalzell of Ivy Audio (CC0), cut by tools/knight-piano.py.
- Rock kit: [DrumGizmo DRSKit](https://drumgizmo.org) (CC BY 4.0), premixed to stereo in `public/samples/drs`. Studio kit: Wilkinson [Naked Drums](https://github.com/sfzinstruments) (CC BY 4.0), premixed in `public/samples/naked`. Big Rusty rock kit: Karoryfer [Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums) (CC0), premixed in `public/samples/rusty`. Studio drums II: [SM Drums](https://github.com/sfzinstruments/SMDrums) (public domain). Vintage kit (Unruly): Karoryfer [Unruly Drums](https://github.com/sfzinstruments/karoryfer.unruly-drums) (CC0), premixed in `public/samples/unruly`.
- Real drummers' grooves (Feel > Drummer): [Magenta Groove MIDI Dataset](https://magenta.tensorflow.org/datasets/groove) by Google (CC BY 4.0), selected per genre by `tools/gmd-grooves.py` into `src/grooves.json`.
- Which instrument is on a separated track (`tools/stems/instrument_id.npz`): [YAMNet](https://github.com/tensorflow/models/tree/master/research/audioset/yamnet) by Google (Apache 2.0), taught with [OpenMIC-2018](https://zenodo.org/records/1432913) (CC BY 4.0) and [NSynth](https://magenta.tensorflow.org/datasets/nsynth) by Google (CC BY 4.0).
- Guitar amps marked with a make and model (Marshall JCM2000 and JVM, Fender Twin Reverb) are measured from captures of real amps in [NAM_models](https://github.com/pelennor2170/NAM_models) (GPL-3; captures by Phillipe P and Tim R), including a real 4x12 cabinet: filters and tube curves in `src/realamps.json`, made by `tools/realamps-*.py`. The other amps, the bass and organ cabinets and the microphone positions are models.
- Drum microphones (`public/samples/mics`): the close, overhead and room recordings of Naked Drums and DRSKit (CC BY 4.0), Big Rusty, Unruly and Virtuosity Drums (CC0), cut per hit by `tools/mic-stems.py`.
- Studio drums are streamed from [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) (CC0), recorded at Virtuosity Musical Instruments in Boston.
- The small acoustic kit in `public/samples/acoustic/` was taken from [GeneralUser GS](https://www.schristiancollins.com/generaluser) by S. Christian Collins (via the `@dsebastien/music-notation-sounds` package). See `public/samples/acoustic/LICENSE-GeneralUser-GS.txt`.

- Tattoo drums (marching snare, tenor drums, bass drum) are streamed from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (CC0).
- The Highland bagpipe lead is streamed from the [Harmonic Frontier Audio Scottish Highland Bagpipes preview](https://huggingface.co/datasets/Harmonic-Frontier-Audio/Bagpipes_Scottish_Highland_Bagpipes_Preview), performed by Blake Pullen, licensed [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): non-commercial use only.

Check each source's license before you use the app commercially.

## Starting and stopping on Windows

- **Pulse 16** (desktop and Start menu shortcut, runs `Starta Pulse 16.bat`): updates to the latest `origin/main`, runs the no-synth check, starts the server and helpers hidden, and opens the app in its own window (Chrome `--app`, falling back to Edge), with no tabs or address bar.
- **Stoppa Pulse 16** (`Stoppa Pulse 16.vbs`): stops the server (5173), stem helper (5199) and voice helper (5200) and closes the app window. Other browser windows stay open.
- Both shortcuts are recreated on every start by `tools/win/make-shortcuts.ps1`.
