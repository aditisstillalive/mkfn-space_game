# Burn What You Learn

[![bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/aditisstillalive/mkfn-space_game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/aditisstillalive/mkfn-space_game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**A space survey where discoveries are the fuel.** Space games make you spend fuel to find things;
here finding things *is* the fuel. The survey ship *Tallyhand* has no depots past its home port: its
Cognition Reactor burns survey DATA into FUEL. A kind of world you have never seen pays triple, so
the near stars run dry of novelty and the deep ones pay. Reach the Lantern before life support runs out.

![cover](screenshots/1-cover.jpg)

- 64 generated systems in 5 regions, ~300 worlds, 36 body classes, 20 surface-site kinds
- Newtonian thrust and drift, gravity wells, asteroid belts, radiation
- Hold-to-scan survey, probes for surface sites (fuel caches, chart fragments that reveal hidden systems, blueprints)
- 12 ship modules x 3 tiers, 30 survey contracts, a codex, a captain's log, save/continue

## Play

`node serve.ts`, then open http://localhost:8080 (desktop Chrome, keyboard and mouse).
W/A/D thrust and turn, S retro, SPACE scan, P probe, R burn DATA into FUEL, M chart and jump,
H hangar, C codex, mouse wheel zoom.

## Layout

- `game/src/sim/` the rules: galaxy generation, flight, scanner and probes, reactor, jump drive, contracts, voyage
- `game/src/data/` the content tables: body classes, anomalies, modules, regions and stars
- `game/src/art/` procedural planets, stars, backdrops, the ship, particles
- `game/src/ui/` console widgets: status rail, log, contracts, discovery card
- `game/src/views/` the screens: flight, chart, hangar, codex, title, end
- `main.ts` hands the entry in and writes the dossier; `tools/take-shots.sh` renders the screenshots

MIT licensed.
