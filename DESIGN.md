# Burn What You Learn — design notes

## The one inverted convention
Space exploration games make you **spend fuel to find things**. Here **finding things is the fuel**.
The ship *Tallyhand* has no refuelling stations. Its Cognition Reactor burns survey DATA into FUEL.
Every scan pays DATA; a body class you have never seen pays triple (first-of-kind), repeats pay less
and less. So the cheap, safe, near systems run dry of novelty and the map pays you to go further.
DATA is also what upgrades the ship, so every scan is a choice: burn it to move, or bank it to grow.

## Judge checklist (RULES, ranked) and how each shot answers it
1. Complete game in screenshots: ship on a map, places worth reaching, resource figure, discovery log.
   -> every screen draws the same status rail (FUEL, DATA, HULL, PROBES, DAY, CODEX) and a log.
2. Depth: fuel + days make routes a decision; discoveries change the next move; further = better.
   -> chart shows per-jump FUEL/DAY cost, region yield multipliers, chart fragments reveal systems.
3. Feel: visible thrust/drift (plume, trail, velocity vector), scan that answers (arc + readout),
   discovery that lands (card + chime + log line).
4. Look: procedural shaded planets (bands, continents, craters, ice cracks, lava, rings, atmospheres),
   a ship silhouette of its own (split-prong survey hull with a scanner dish), diegetic amber UI.
5. Structure: one job per file under game/src (sim/, data/, art/, views/).

## Four shots
1. cover — flight, mid-voyage (day ~90, region 3): ship mid-burn beside a ringed giant, scan arc
   locked, a discovery card for a first-of-kind body, full log, contracts, minimap, mechanic banner.
2. chart — 64 systems in 5 regions, voyage route drawn, jump plotted with its FUEL/DAY cost.
3. hangar — ship schematic, 12 modules x 3 tiers, stats, contracts board.
4. codex — 36 body classes + 20 anomaly kinds as rendered thumbnails, found vs unknown, yield chart.
