# TAILWIND LEDGER: bank the jet stream, drop the mail, grease the landing — 144 sorties, 24 strips, 48 fronts, 96 contracts, 40 refits, 60 feats

[![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/kreutzx/flight-20261219/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/kreutzx/flight-20261219/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

**Tailwind Ledger** — a complete flight game for the
[make.fun best flight game bounty](https://make.fun/c/best-flight-game-20261219-1200),
played with keyboard and mouse in desktop Chrome. No build step, no network,
no image or audio assets: terrain, towns, aircraft, instruments and sound are
all procedural. Every headline count below is a registry in `game/src/ledger.js`
validated at boot — if a count drifts, the hangar board says so.

## What's inside

- **144 sorties**: 36 missions in 6 chapters flown across **4 seasons**
  (Spring Thaw, Summer Thermals, Autumn Gales, Winter Whiteout) — key **T**
  re-deals every card with that season's front, seed and contract; **214 targets**
- **24 strips**: three named airfields per biome with surfaces (grass, gravel,
  tarmac, ice, sand, rooftop) and lengths, drawn in the world and on the minimap
- **48 weather fronts**: 12 named systems (jet-stream ribbon, squall line,
  ridge rotor, katabatic drain…) rolling through 4 seasons, setting the wind,
  gust, rain and fog you actually fly in
- **96 contracts**: four jobs posted at every strip (mail, medicine, survey
  film, seed & tools), each paying its bonus into your score on completion
- **40 refits**: 10 systems × 4 tiers (engine, propeller, wing kit, tanks,
  flaps, turbocharger…), cycled with key **B** and bolted onto the aeroplane
  before takeoff — top speed, agility, climb, fuel and stall speed all move
- **60 feats**: 12 flying virtues × 5 grades, judged from the sortie's own
  numbers at the graded landing debrief (A+ card, sink rate, centreline)
- **8 biomes**: Emerald Valley, Ember Canyon, Snowpeak Range, Coral Islands,
  Ashfall Volcano, Mistwood Lakes, Neon Night City, Storm Highlands — each with
  a river, roads, a town of houses/hangars/spire/water tower, crop-row fields,
  hedgerows, cloud shadows, traffic airliners and bird flocks
- **12 aircraft** with distinct handling, roundels and registrations
- **6 sortie types**: ring runs, cargo drops, canyon dashes, strip landings,
  rescue sweeps, photo surveys
- **14 instruments**: compass ribbon, speed/altitude tapes, airspeed,
  artificial horizon, altimeter, VSI, fuel, gear/flap lamps, minimap with
  course line and strip markers, ledger strip (season/front/contract/refit),
  stall, sink-rate and wind-shear warnings
- Flight model with throttle discipline, stall, flaps, gear, fuel burn,
  airframe damage, crosswind drift, three cameras (chase / cockpit / tower),
  medals, campaign progression saved locally, procedural engine/wind audio

## Controls

Arrows/WASD fly · Shift/Ctrl throttle · mouse drag steers · wheel throttles ·
Space drops a crate / takes a photo · F flaps · G gear · C camera ·
T season · B refit · P pause · H help · M sound · R restart · Enter start ·
Esc hangar.

## Run it

Serve `game/` with any static HTTP server and open `index.html`.
`main.ts` (Node 22, standard library only) hands the entry in: it copies
`game/` and `screenshots/` to `/output` and writes `dossier.json` with the
kit's `vendor/makefun-game.ts`.

Source is split one system per file under `game/src/`: `registry.js` (biomes,
aircraft, missions), `ledger.js` (144/24/48/96/40/60 registries),
`validate.js`, `world.js` (procedural terrain and towns), `physics.js`
(the aeroplane), `input.js`, `render.js` (software 3D), `hud.js`
(instruments), `screens.js` (hangar board and debrief), `audio.js`,
`main.js` (sortie logic).

MIT licensed.
