---
title: Road to the endgame
description: Everything you need before the Deer Isle reactor endgame: purple keycard, KMUC security door, the skull staff, the Arctic Crypt flame, the temple and the punched cards.
group: Quests
order: 10
---

# Road to the endgame

<p class="lede">The reactor endgame is started by lighting a fire bowl with a burning skull staff. Getting a staff that burns, and getting yourself to the reactor, is most of the quest.</p>

## The chain at a glance

| step | you need | where | you get |
|---|---|---|---|
| 1 | nothing | prison card tables, 15735, 4848 and 15732, 4844 | Purple keycard |
| 2 | Purple keycard | KMUC security door, 7050, 11620 | KMUC opens, skull staff spawns in the shaft |
| 3 | skull staff (at least 60 min old) + Mjolnir | Arctic Crypt, 15623, 14857 | a burning staff |
| 4 | burning staff, in-game night 00:00-06:00 | temple | the center altar sends you to the reactor |
| 5 | a punched card | temple, 982, 330 (or a PCM machine) | sets the difficulty at the reactor gate |
| 6 | staff burning at least 30 min | reactor fire bowl, 129, 1707 | the endgame starts |

<!-- map deerisle
pin: 15734, 4846 | Purple keycard: prison card tables | 1
pin: 7050, 11620 | KMUC security door | 2
pin: 7268, 11614 | Skull staff spawn (KMUC shaft) | 2
pin: 15623, 14857 | Arctic Crypt entrance (ice, Mjolnir) | 3
pin: 3880, 9838 | Outer temple altar (night, bleeding) | 4
pin: 2698, 3461 | PCM machines (punched cards) | 5
area: 0, 0, 1625, 1950 | Hidden zone: temple and reactor (teleport only)
-->


The temple and the reactor complex are not on the normal island. They sit in a hidden area in the far south-west corner of the terrain (x 0 to 1625, z 0 to 1950). You get there by teleport, not on foot.

## 1. Purple keycard

`Jmc_Keycard`, "Gains access to restricted areas". One card is in the world at a time (loot limit 1). It spawns on the card tables in the prison at about **15735, 4848** and **15732, 4844**. The endgame also hands one out: a Normal win gives one of Mjolnir head, Mjolnir handle or Purple keycard; Hard and Nightmare give all three.

## 2. KMUC security door

The door is at **7050, 11620** (there is a second security door inside the reactor complex). Hold the Purple card and use the door:

- Each use costs the card 50 health, so a fresh card lasts about two openings.
- Sirens start. The door opens **5 minutes** later, and 20 to 30 infected spawn around KMUC.
- It stays open for **90 minutes**. A warning siren sounds 5 minutes before it closes.
- Opening it starts draining the KMUC flood panel; the area floods again after 120 minutes.
- **The skull staff** (`SRP_Staff_Skull_Basic`) spawns at the skeleton in the KMUC vertical shaft at **7268, 11614** (305 m up). It only spawns if none is lying there already. The "Diary II" book is the lore for it: the S.T.A.G. heli STAG-755 crashed into that shaft and lost the relic.

The staff is the only way into the endgame. A staff on the ground despawns after 4 hours.

## 3. The Arctic Crypt: lighting the staff

The crypt is on the Arctic island. Its entrance at **15623, 14857** is sealed by a block of ice.

- **Mjolnir breaks the ice.** Hold Mjolnir and use the ice blocker for 15 seconds. The hammer is used up, and the ice grows back after 15 minutes.
  - Mjolnir is crafted from a head and a handle. The **head** spawns on the ruin columns in the temple (around 366, 883). The **handle** is placed by a script at the column at 398, 1578 in the temple's second part. Both also come as endgame rewards (see [the endgame](/deerisle/quests/endgame/#leaving-and-rewards)).
- A lever opens the crypt door at 15640, 14744. The lever spawns at one of 8 random spots each restart.
- The **Green keycard** (`Jmc_Keycard2`) spawns on the patient table inside the crypt (15640, 14811). It opens the carrier (see [Side content](/deerisle/quests/side-content/)).
- **Catch fire:** use the staff on the ice fire bowl in the crypt. The staff must be at least **60 minutes old**: server time since it spawned, saved across restarts. If it is younger, the staff is destroyed and you are thrown out to 15550, 13824.
- The lore book "The Arctic" warns that winter hunting gear is not enough down there: bring the Bear-Fur Survival Suit.

## 4. The temple

The temple only works at in-game night, **00:00 to 06:00**.

- **Getting in:** stand within 3 m of the outer altar at **3880, 9838** while you are **bleeding**. You are teleported to one of 10 entrances of the temple.
- **Temple sickness:** inside the temple area a toxin builds up (1 per minute, decays half as fast outside). You get whispers, fake chat messages about sacrificed souls, a forced suicide pose and accidental fires. At the top level the temple Smokey spawns and chases you. Its speed doubles for each poisoned player. If it catches you, you wake up at 9657, 1212 with half the toxin. The "Field Log: The Frequency" book describes this ("perhaps a kilometer out, the fog in my head lifted").
- **The fireplace:** use the burning staff on it. This drains the water panel at 367, 779 and activates the center temple for 10 minutes.
- **The center altar** at 366, 779: stand within 3 m while the center temple is active. After 2 s you are teleported to the reactor complex (378, 1480), and the game marks you as having used the last teleporter. A shockwave knocks out anyone camping the arrival.
- The temple exit at 365, 1275 drops you near the outer altar again. The KMUC altar (237, 1942, inside the reactor complex) sends you to a random temple entrance.

## 5. Punched cards and difficulty

The reactor gate reads a punched card. The card decides the difficulty:

| card | difficulty | how to get it |
|---|---|---|
| `STAG_PunchedCard_Level0` | Easy | PCM 0 machine: swaps a plain punched card (`STAG_PunchedCard`) |
| `STAG_PunchedCard` | Normal | spawns in the temple at 982, 330 (one at a time) |
| `STAG_PunchedCard_Level2` | Hard | PCM 2 machine; you must have beaten Normal |
| `STAG_PunchedCard_Level3` | Nightmare | PCM 3 machine with a Level 2 card in hand; you must have beaten Hard |

The PCM machines stand at about **2698, 3461** (Paris Island). "Beaten" means your best result in the server's hall of fame. A Nightmare card that was spawned in by other means turns on "hitmode": every bone hit on Dr. Cooper resets your body-hit count.

## 6. The reactor gate and the fire bowl

- The card reader at **123, 1919** opens the reactor gate and announces the difficulty server-wide. A **crossbow** (`STAG_Crossbow`) and the book "My last words" spawn at 120.6, 1705.3 if no crossbow is lying there. Read the book: it tells you the sensors are blind in the exact center of the chamber.
- Light the fire bowl at **129, 1707** with the staff. Two checks:
  - you must have come through the temple's center altar (the last teleporter);
  - the staff must have been burning for at least **30 minutes** of server time.
- If either fails, the staff is destroyed and you are thrown out to the Arctic.

On to [the endgame](/deerisle/quests/endgame/).

## Not confirmed

- The crypt lever's exact behaviour, and which fire bowl in the crypt is the right one. The crypt fire bowl at about 15590, 14828 is the likely one.
- The prison card tables are named from their position. The nearest named place in the map config is Sheep Island, but the config has few names on that coast.
