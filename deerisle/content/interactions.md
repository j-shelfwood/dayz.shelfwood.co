---
title: Interactions, locks and keys
description: Every custom action Deer Isle 6.1 adds (buttons, levers, card readers, altars, ticket readers, staff powers) and every locked place with the key that opens it.
group: World
order: 86
---

# Interactions, locks and keys

<p class="lede">Everything in the world you can use with the "F" key that the Deer Isle mod adds, and every door or gate that needs something to open.</p>

<!-- map deerisle
pin: 7050, 11620 | KMUC security door (Purple keycard) | P
pin: 7037, 11620 | KMUC flood panel | F
pin: 13219, 15527 | Carrier door (Green keycard) | G
pin: 15623, 14857 | Crypt ice (Mjolnir) | M
pin: 15640, 14744 | Crypt door (random lever) | L
pin: 15590, 14828 | Crypt ice fire bowl (catch flame) | C
pin: 14461, 15676 | Radar 1 (Blue key) | 1
pin: 13470, 14776 | Radar 2 (Orange key) | 2
pin: 13435, 13034 | Radar 3 (Yellow key) | 3
pin: 14714, 13799 | Radar 4 (Red key) | 4
pin: 2698, 3461 | PCM machines (punched cards) | $
pin: 8302, 13369 | Ticket readers | T
pin: 3880, 9838 | Outer temple altar | A
-->

## Locks and what opens them

| place | where | opened by | where the key comes from |
|---|---|---|---|
| KMUC security door | 7050, 11620 | Purple keycard (2 uses) | prison card tables at 15735, 4848; endgame reward |
| Reactor security door | 78, 1939 (reactor complex) | Purple keycard | same; blocked while the endgame runs |
| Carrier S.T.A.G. Invictus | 13219, 15527 | Green keycard (used up) | crypt patient table 15640, 14811 |
| Arctic Crypt entrance | 15623, 14857 | Mjolnir (used up; ice regrows after 15 min) | head: temple columns; handle: Smokey, endgame reward |
| Arctic Crypt door | 15640, 14744 | "Pull Lever", no item | the lever sits at one of 8 random spots in the crypt each restart |
| Reactor gate | 123, 1919 | a punched card | temple (982, 330); PCM machines; a portable PCM 0 device (event loot, likely heli crashes) |
| Arctica radar 1-4 | Arctic island | Blue / Orange / Yellow / Red key (kept) | Orange: Dr. Cooper; Yellow: Normal endgame win; Blue, Red: **no source** |
| Scientific briefcase | Arctic (frozen scientist) | Scientific briefcase keys | S.T.A.G. soldiers 2 %, temple soldiers about 0.5 % |
| Any vanilla door | anywhere | Lockpick | players lock and unlock doors with a lockpick |

Keys that open nothing in 6.1: `Jmc_Keycard3` (no item exists), the vanilla shipping-container keys (no locked containers on the map), the HELL punched card (the gate refuses it).

## Actions by place

| action | needs | where | does |
|---|---|---|---|
| Generate Level-0 / 2 / 3 card | Level 0 and 2: a plain punched card; Level 3: a Level 2 card. Level 2 needs a Normal win, Level 3 a Hard win | PCM machines 2698, 3461 | turns the card into an Easy, Hard or Nightmare card |
| Open (card reader) | punched card | reactor gate 123, 1919 | opens the reactor gate, sets the difficulty |
| Ignite bowl | staff burning 30 min | reactor fire bowl 129, 1707 | starts the endgame |
| Push button | nothing | 11 reactor rooms and the center (129, 1669) | clears interlocks, resets heat and freeze |
| Call lift / Escape | nothing | reactor lift 247, 1839 | ends the run; pick KMUC, Mine or Portland |
| Push button | nothing | KMUC flood panel 7037, 11620 | floods or drains KMUC |
| Activate station | the matching coloured key | radar buttons, Arctic | see [The four Arctica keys](/deerisle/quests/arctica-keys/) |
| Catch flame | staff at least 60 min old | crypt ice fire bowl 15590, 14828 | lights the staff |
| Ignite | burning staff | temple fireplace (cow statue, 378, 778) | drains the temple water, opens the center altar |
| Collect Soul / Teleport to Last Soul / Break it | skull staff | anywhere | see [Side content](/deerisle/quests/side-content/#the-skull-staffs-other-powers) |
| Pull Lever | nothing | crypt | opens the crypt door |
| Open (ice) | Mjolnir | crypt entrance 15623, 14857 | breaks the ice |
| Insert Ticket / Insert Divingtank rental Ticket | boat or diving-tank ticket | harbour readers 8302, 13369 | spawns a S.T.A.G. boat or a diving tank |
| Ignite (Molotov) | Molotov plus matches or lighter | anywhere | lights it; craft from disinfectant plus rag, paper or burlap |
| Read | any lore book | anywhere | opens the [book](/deerisle/lore/) |

## Never reachable

- A second keycard action on the security doors, a "close door" action and a punched-card "Insert" gate action are coded but never offered to players.
- A "Push button" panel (`Land_jmc_eg_panel01`) has an action but is never placed in the world.
- The generator keycard reader is never spawned (commented out). The airlock reader (`jmc_schleusse_keycardreader`) is spawned on the same spot as the gate's card reader (123, 1919) but has no action of its own.

## Not confirmed

- The staff's fire actions check only a named part of the model. Other copies of the same statue and fire bowl elsewhere on the map (68 more of the bowl model) may also work; untested.
