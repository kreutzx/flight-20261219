# Thread the rings, drop the mail and land her gently across 36 missions, 8 biomes and 12 aircraft

![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)
![rank](https://make.fun/badge/best-flight-game-20261219-1200/kreutzx/flight-20261219/rank.svg)
![reward](https://make.fun/badge/best-flight-game-20261219-1200/kreutzx/flight-20261219/reward.svg)

**Wingline Courier** — a complete flight game for the
[make.fun best flight game bounty](https://make.fun/c/best-flight-game-20261219-1200),
played with keyboard and mouse in desktop Chrome. No build step, no network,
no image or audio assets: terrain, aircraft, instruments and sound are all
procedural.

## What's inside

- **36 missions** in 6 chapters, **214 targets** in total
- **8 biomes**: Emerald Valley, Ember Canyon, Snowpeak Range, Coral Islands,
  Ashfall Volcano, Mistwood Lakes, Neon Night City, Storm Highlands
- **12 aircraft** with distinct handling (trainer, ring racer, cargo hauler,
  night courier, canyon dart, seaplane, rescue, freighter, glider, surveyor,
  medivac, prototype)
- **6 sortie types**: ring runs, cargo drops, canyon dashes, strip landings,
  rescue sweeps, photo surveys
- **9 weather systems** with wind, gusts, rain, snow, ashfall and lightning
- **14 instruments**: compass ribbon, speed/altitude tapes, airspeed,
  artificial horizon, altimeter, VSI, fuel, gear/flap lamps, minimap with
  course line, objective marker, stall and sink-rate warnings
- Flight model with throttle discipline, stall, flaps, gear, fuel burn,
  airframe damage, crosswind drift, three cameras (chase / cockpit / tower),
  medals, campaign progression saved locally, procedural engine/wind audio

## Controls

Arrows/WASD fly · Shift/Ctrl throttle · mouse drag steers · wheel throttles ·
Space drops a crate / takes a photo · F flaps · G gear · C camera ·
P pause · H help · M sound · R restart · Enter start · Esc hangar.

## Run it

Serve `game/` with any static HTTP server and open `index.html`.
`main.ts` (Node 22, standard library only) hands the entry in: it copies
`game/` and `screenshots/` to `/output` and writes `dossier.json` with the
kit's `vendor/makefun-game.ts`.

Source is split one system per file under `game/src/`: `registry.js` (every
countable thing), `validate.js`, `world.js` (procedural terrain), `physics.js`
(the aeroplane), `input.js`, `render.js` (software 3D), `hud.js`
(instruments), `screens.js`, `audio.js`, `main.js` (sortie logic).

MIT licensed.
