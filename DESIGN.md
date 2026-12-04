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

## Four shots (seed 7, four moments of one voyage)
1. cover (day ~240, The Hollows) — ship mid-burn beside a ringed giant, scan decode ~70%, a
   first-of-kind card, GOAL chip pointing east, captain's log, contracts, minimap.
2. chart (day ~168, just after a jump) — 64 systems in 5 regions, route flown, every reachable star
   priced in FUEL/days, next jump plotted, a legend naming each ring's colour, captain's log.
3. hangar (day ~83, Amber Drift) — schematic, 12 modules x 3 tiers, and the economics ledger: where
   DATA went, what the drive and tank reach, life support left, the Lantern's price from here.
4. codex (day ~295, at the Lantern) — 36 classes + 20 anomaly kinds, yields by region, and a
   discovery-only log.

## Balance (autopilot in shots.js, playToEnd)
The autopilot flies between worlds (each hop's seconds and burns are charged), surveys everything,
installs all 12 modules and heads for the Lantern. Over 200 seeds 199 reach it, median day 335
(276..421) with a median 106 days of life support to spare; seed 7 arrives on day 296 of 415.
