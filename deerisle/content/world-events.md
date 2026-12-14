---
title: World events
description: Every custom world event on Deer Isle 6.1: heli crashes, airdrops, Smokey, the frozen scientist, sunken cargo, midnight soldiers, convoys, trains, gas zones and more, with timers and spawn points.
group: World
order: 85
---

# World events

<p class="lede">What spawns on its own while you play: the mission's dynamic events and the events the Deer Isle scripts run on timers. Counts are "how many at once" on a default server.</p>

<!-- map deerisle
area: 13021, 15352, 13421, 15752 | Arctica gas zone (permanent, r 200 m)
area: 13599, 1757, 14399, 2557 | Barringer Crater gas zone (permanent, r 400 m)
pin: 3880, 9838 | Temple altar (00:00-06:00) | T
pin: 8302, 13369 | Ticket readers | $
pin: 7049, 9661 | Skeleton set piece | S
pin: 1663, 12709 | Oilrig 1 smoke | O
pin: 4133, 15465 | Oilrig 3 smoke | O
pin: 3538, 12435 | Oilrig 4 smoke | O
-->

## Scripted events

| event | when | where | what you get |
|---|---|---|---|
| **Airdrop** | one at a time: a 20 min timer starts a drop only when none is active, so with the 30 min warning drops come about every 40 min or more; announced ("Airdrop incoming ... around &lt;place&gt;") | 40 named drop points (Rockenheim, Waldoboro, Airfield, Portland, Paris Island, Crater Island, Alcatraz, Lighthouse Island and more) | a plane drops a crate on a flare with one of 13 loot sets (NVG, S.T.A.G. plate carrier, kitted M4 or AKM, FAL/SVD/M14 with 2 mags, ADM diving set, S.T.A.G. NBC set, bear ghillie, crossbow, spheres B97+W45+Z42 with a S.T.A.G. vest, meds), plus mags, boat/diving-tank tickets, the GPS beacon tracker, a gold Deagle, Molotovs |
| **Smokey** | in-game 22:00-03:59; an 11 % roll once per real hour; at most one per 10 h of server uptime; lives 5 min | about 200 m from a random player who is outside (140-150 m off on both axes) | may teleport you to one of 24 coastal points (with a cassette tape) or to the temple; drops the Mjolnir handle at 398, 1578 |
| **Midnight soldiers** | in-game 00:00, removed at 06:00 | 15 of 54 points (19 of them on the temple island), the rest around Stonington, the Airfield, Waldoboro, Portland, Swanville | 15 heavy temple soldiers (`InfectedSoldierHardJMC2`) |
| **Temple** | active in-game 00:00-06:00 | altar at 3880, 9838 | see [Road to the endgame](/deerisle/quests/road-to-the-endgame/#4-the-temple) |
| **Sunken cargo** | at server start | 4 of 73 underwater points (most off Area 42 and Rogue Wave) | 30 items each plus one elite S.T.A.G. PT piece; see [Side content](/deerisle/quests/side-content/#sunken-cargo) |
| **Oil rig smoke** | when a player comes within 180 m | Oilrig 1, 3 and 4 | a smoking heli wreck marker |
| **Ambush triggers** | per trigger, 30-60 min cooldown | temple, Arctic Crypt, KMUC, escape route | infected or wolves when you walk in |
| **Random temple path** | once per restart | around 685, 285 in the temple | a randomly laid path of markers and signal torches |

## Dynamic events (loot economy)

| event | at once | spawn points | what spawns |
|---|---|---|---|
| Heli crashes | 4 | 89, island-wide | Mi-8 or UH-1Y wreck with military loot; likely where the **PCM 0 device** (punched-card machine, event-only loot) turns up |
| [Frozen scientist](/deerisle/quests/scientific-briefcase/) | 1 | 9, all on the Arctic island | the scientific briefcase |
| Airplane crates | 9 | 178 | military supply boxes |
| Survivor camps | 7 | 30 | tents, boxes, an oven and old skeletons with loot |
| Convoys | 4 | 12 | military trucks and UAZs with loot |
| Police checkpoints | 4 | 10 | roadblocks and police wrecks |
| Wrecked trains | 4 | 9 | locomotive with military wagons |
| Police cars | 6 | 35 | abandoned police sedans |
| Ambulance van / Pinkies van | 1 each | 16 / 19 | custom van wrecks |
| Skeleton set piece | 10 | 1 (7049, 9661) | 24 skeleton variants |
| Contaminated area | 1 | 23 | a dynamic gas zone (artillery-style) |
| **Permanent gas zones** | always | Arctica (13221, 15552, r 200 m) and Barringer Crater (13999, 2157, r 400 m) | the carrier and the crater need NBC gear |
| S.T.A.G. boats | 3 | 12 | black, white or red S.T.A.G. boats |
| S.T.A.G. ATVs | 3 | 11 | white, red or black S.T.A.G. ATVs |
| RF Mosquito | 2 | Airfield (5523, 3605) | the only aircraft |
| Sunken S.T.A.G. submarine | up to 5 | 31 offshore points | a submarine wreck to dive to |

## Switched off in 6.1

- Radio transmissions (global radio messages every 3-4 h) are disabled in the scripts.
- The bonfire, Christmas tree and fridge test events are inactive; the Oilrig 2 smoke has no trigger.
- The airdrop config file is ignored; the defaults above always apply.
- **Fern plants A, B and C** sit at 356, 1625 (temple island), 15590, 14826 (the crypt fire bowl) and 7267, 11628 (KMUC). Their leaves combine into "a very strange smelling mix of leaves", which nothing in 6.1 uses yet.

## Not confirmed

- Whether the submarine and fern events actually spawn (their loot-economy limits look contradictory).
