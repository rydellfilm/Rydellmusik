# Pulse 16

A drum machine with a backing band that plays recorded instruments in the browser.

- **Band:** bass, rhythm guitar, keys and a lead instrument play chord progressions (12-bar blues, pop, jazz, soul, reggae and more) in six styles. Each instrument has a choice of recorded sounds, an amp model with drive, tone and reverb, and on/off and volume controls.
- **Drums:** 14 tracks, 16 steps with accents, 25 genre grooves, eight loops (A–H) that can be chained into a song, swing, humanize and a tape stage for analog warmth.
- **Kits:** Studio drums (a multi-sampled acoustic kit with close and room mics), a small acoustic kit, recordings of classic drum machines (TR-808, TR-909, TR-707, TR-606, LinnDrum, Oberheim DMX, SP-12) and three synthesized kits.

If a sample set can't be loaded, that instrument falls back to a synthesized sound.

## Run it

```sh
npm install
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173). `npm run build` writes a static site to `dist/`.

The workflow in `.github/workflows/pages.yml` publishes the site to GitHub Pages on every push to `main`. Turn Pages on under Settings → Pages → Source: GitHub Actions. On a free GitHub plan, Pages needs a public repository.

## Where the sounds come from

- Band instruments and drum machines are streamed at runtime by [smplr](https://github.com/danigb/smplr) (MIT):
  - General MIDI instruments from [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) (MusyngKite, CC BY-SA 3.0)
  - Grand piano from [Splendid Grand Piano](https://github.com/sfzinstruments/SplendidGrandPiano)
  - Electric pianos from [Greg Sullivan's E-Pianos](https://github.com/sfzinstruments/GregSullivan.E-Pianos)
  - Upright bass from [Smolken's double bass](https://github.com/sfzinstruments/dsmolken.double-bass)
  - Drum machines from the Synthabuse collection, hosted by smplr
- Studio drums are streamed from [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) (CC0), recorded at Virtuosity Musical Instruments in Boston.
- The small acoustic kit in `public/samples/acoustic/` was taken from [GeneralUser GS](https://www.schristiancollins.com/generaluser) by S. Christian Collins (via the `@dsebastien/music-notation-sounds` package). See `public/samples/acoustic/LICENSE-GeneralUser-GS.txt`.

- Tattoo drums (marching snare, tenor drums, bass drum) are streamed from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (CC0).
- The Highland bagpipe lead is streamed from the [Harmonic Frontier Audio Scottish Highland Bagpipes preview](https://huggingface.co/datasets/Harmonic-Frontier-Audio/Bagpipes_Scottish_Highland_Bagpipes_Preview), performed by Blake Pullen, licensed [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): non-commercial use only.

Check each source's license before you use the app commercially.
