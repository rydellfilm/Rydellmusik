# Promises Dec 10–13 2026: what Claude said it would fix or build

Built Dec 13 03:30 (Stockholm) from the project chat, all 14 threads and project memory.
Deadline from Dary: everything done by 13:00 Dec 13. Status is updated as work lands. Final update Dec 13 12:15: 16 of 26 done, 4 wait on the PC, 6 sound items still open or partial; the rest is listed below with the reason.

Status: OPEN = not done yet, WIP = being worked on, DONE = merged (PR/commit), WAIT = needs Dary,
NO = not possible (reason given). Owner = thread doing it ("audit" = the "Finish every promised fix" thread).

## Open or partial

| # | Item | Source | Owner | Status |
|---|---|---|---|---|
| 1 | Humbucker / Distorted lead guitar rebuilt on real guitars + amp ("broken toy") | Dary Dec 13 02:15 | instruments | DONE (PR 86) |
| 2 | Go through every instrument, kit, preset, song and starter; fix or hide bad ones; status table for Dary | Dary Dec 13 02:17–02:20 | instruments | DONE (PR 94: 98 sounds + 14 kits checked, 37 levels fixed, kit picker fixed) |
| 3 | docs/sound-audit.md: every sound review saved (source, licence, fault, fix, date, Dary's view) | Dary Dec 13 02:18 | instruments | DONE (PR 94: docs/sound-audit.md) |
| 4 | Real-drummer grooves (Magenta Groove MIDI, CC BY 4.0) and better drum loops | promised Dec 13 01:12 | instruments | OPEN (put on hold at 10:37 to remove the last synth paths first, PR 95) |
| 5 | Hi-hat/ride soft strokes on weak beats | checklist Dec 13 01:24 | instruments | OPEN (same as #4) |
| 6 | Free sample packs from MusicRadar SampleRadar: download, test, report | coordinator Dec 13 01:57 | instruments | OPEN |
| 7 | Salamander grand (and VSCO) from the local library on the PC; full SM Drums layers | Dec 10 23:58 | instruments | PARTIAL |
| 8 | Real recorded Hammond organ (keep looking) | Dec 12 00:36 | instruments | DONE 23 Dec (six Hammond M100 sounds from a real recording, src/organ.js; the old Tonewheel organ names still play the Mellotron tape) |
| 9 | Presets that sound professional (Dary: "tyvärr ett skämt") | Dec 12 09:07 | instruments (part of #2) | PARTIAL (levels re-measured in PR 94) |
| 10 | Two guitar parts in an imported song share one amp | Dec 13 02:10 | audit | DONE (PR 93: 2nd guitar part on Rhythm guitar 2, 2nd lead part on Second lead) |
| 11 | Voice tab (PR 10) never merged despite the merge rule | Dec 12 09:48 | audit | DONE (PR 87) |
| 12 | Ask AI panel (PR 11) never merged despite the merge rule | Dec 12 09:57 | audit | DONE (PR 87) |
| 13 | Remix: only the vocal stem plays with the band by default; other stems stay unloaded until picked | Dary Dec 12 22:05 | audit | DONE (PR 88) |
| 14 | Remix: lighter stems (mono vocal split, untouched stems out of the audio graph) | Dary Dec 12 22:04 | audit | DONE (PR 62 + PR 88: muted tracks get no player, mono middle vocal) |
| 15 | More Rhythm and Lead modules playing at the same time (own sound, volume, FX) | Dary Dec 12 00:09 | audit | DONE (PR 89: Rhythm guitar 2 and Second lead) |
| 16 | Lead guitar playing styles (post-punk arpeggio, blues licks, rock solo, surf, funk) | Dec 10 22:30 | audit | DONE (PR 90: Post-punk arpeggio, Rock solo, Surf, Funk riff in Lead > Plays) |
| 17 | Record in time with the beat (count-in, start on bar) | Dec 11 00:07 | audit | DONE (PR 90: Record audio > In time with the band) |
| 18 | Regression test so the record meter never reacts to silence | Dec 11 23:12 | audit | DONE (PR 91: tools/meter-check.cjs, found and fixed one flaw) |
| 19 | no-synth check and ui-guard run automatically (npm run check) | Dec 13 01:29 | audit | DONE (PR 91: npm run check + GitHub check on every PR) |
| 20 | Dary's PC on latest main, desktop shortcut to the windowless .vbs, "Stoppa Pulse 16" shortcut | Dec 13 01:13–02:18 | audit via PC session | WAIT (PC offline all morning; since PR 95 the starter always updates on start) |
| 21 | Report of the Dec 11 PC check (registry, Chrome policies, audio devices) | Dec 11 22:59 | audit via PC session | WAIT (PC offline) |
| 22 | Real Demucs run on the PC: Separate shows % and time; first 6-stem run | Dec 12 21:29 | audit via PC session | WAIT (PC offline) |
| 23 | Output picker / Bluetooth tested on the PC | Dec 10 14:51 | audit via PC session | WAIT (PC offline) |
| 24 | Strathspey and jig pipe band grooves (in the first checklist) | Dec 12 21:20 | audit | DONE (PR 92: Strathspey and Jig 6/8, snare and full corps) |
| 25 | Karaoke: transcribe lyrics locally (Whisper) as well as paste | Dec 11 00:49 | audit | DONE (PR 92: Karaoke > Transcribe, local faster-whisper; needs the installer run once on the PC) |
| 26 | Chord on the keyboard sounds as long as the key is held: done in code, never reported | Dec 12 09:24 | audit | DONE (told Dary Dec 13) |

## Waiting on Dary (nothing owed until he answers or acts)

- Netlify phone version: Dary signs up and sends the .netlify.app address (the app also uses local helpers that won't run there).
- Loopmasters free packs: Dary logs in and unzips to C:\Users\PC\pulse16-samples\loopmasters-free\.
- Paid libraries (Drumdrops Mapex, Karoryfer Dubious Electrics, Loopmasters Pro Drums): only if bought.
- Guitar/keys instruments from own recordings: needs a clean single-instrument take.
- Offers Claude made (lower Tattoo drums, one drum on/off switch, airier snare, release drum limiter, which instrument to sample first): only on Dary's word.
- Linux PC installer: Dary sends the USB sound card model.

## Not possible (said honestly at the time)

- Spotify import or recording (DRM and Spotify's terms).
- Free licensed Zildjian samples, pick-scrape samples, free nylon/slap recordings: none exist; own recordings work.
- Choir singing real lyrics, symphony-grade orchestra from free libraries.

## Done Dec 10–13 (short)

PRs 1–85 merged: band, genres, recorded instruments and kits, mixer v1/v2, skins, remix desk and pre-rendered band, pedals, amps, Ideas, starters, 46 songs, pipe band, no-synth guard (PR 81/84), windowless start (PR 79/83), Effects button from every tab (PR 85). Details in each thread and git log.
