---
title: Scientific briefcase
description: Where the Deer Isle scientific briefcase spawns (Dr. Foster's frozen body on the Arctic island), which infected carry its key, the drop chances and what is inside.
group: Quests
order: 40
---

# Scientific briefcase

<p class="lede">An Arctic side quest, separate from the endgame. Only one case is in the world at a time, and its key is a rare drop, which is why most players never see it.</p>

## The story

The book **"Lost briefcase"** is a S.T.A.G. incident report. Dr. Adrian Foster was carrying a locked case of experimental quantum spheres to the aircraft carrier S.T.A.G. Invictus. He disappeared at "a remote research outpost on the southern ice shelf". His armed S.T.A.G. escort, "protecting the key", is believed to have turned. The companion book **"Quantum Isolation Spheres"** says about 47 spheres exist and that they travel in the "S.T.A.G. Secure Transport Case".

## The case

The case only spawns through the `StaticScientist` event: a **frozen scientist** with the case lying 0.7 m beside him. One event is active at a time. It sits at one of 9 fixed spots, all on the Arctic island:

| x | z | note |
|---|---|---|
| 14073 | 15716 | |
| 14468 | 15681 | 9 m from the Blue key station |
| 13512 | 14745 | 52 m from the Orange key station |
| 13422 | 13035 | 13 m from the Yellow key station |
| 14723 | 13778 | 23 m from the Red key station |
| 14942 | 13603 | |
| 15569 | 13837 | |
| 13856 | 12654 | shoreline |
| 12835 | 12917 | shoreline |

<!-- map deerisle
pin: 14073, 15716 | Frozen scientist
pin: 14468, 15681 | Frozen scientist (by the Blue station)
pin: 13512, 14745 | Frozen scientist (by the Orange station)
pin: 13422, 13035 | Frozen scientist (by the Yellow station)
pin: 14723, 13778 | Frozen scientist (by the Red station)
pin: 14942, 13603 | Frozen scientist
pin: 15569, 13837 | Frozen scientist
pin: 13856, 12654 | Frozen scientist (shoreline)
pin: 12835, 12917 | Frozen scientist (shoreline)
-->


A spawned case lasts 30 minutes untouched and is not restocked by the loot economy. It only comes back through the event.

## The key

`ScientificBriefcaseKeys` never spawns as floor loot. It drops only from infected S.T.A.G. soldiers:

| infected | chance per body | where they roam |
|---|---|---|
| S.T.A.G. soldier (`InfectedSoldierHardJMC`) | 2 % | 9 zones in the north |
| winter S.T.A.G. soldier (`InfectedSoldierHardJMCWinter`) | 2 % | 61 zones on the Arctic island |
| temple soldiers (three types) | about 0.5 % | the temple |

So expect to kill around 50 Arctic S.T.A.G. soldiers per key. Soldiers spawned by the endgame scripts probably do not carry it.

## Opening it

Combine the case with the keys. With the stock Deer Isle files the keys are used up. Some servers (DayZERO) run a mod that ruins both the keys and the case after opening. Take everything out right away.

## What is inside

| item | chance |
|---|---|
| Quantum sphere S34, W45, B97, Z42 | 60 % each |
| Quantum sphere T73 | 1 % |
| S.T.A.G. canteen, petrol lighter, combat knife, balaclava | 30 % each |
| S.T.A.G. boots, tactical gloves, M65 jacket, cargo pants, ballistic helmet, vest | 30 % each |
| S.T.A.G. plate carrier | 10 % |
| SnowOwl ammo box, SnowOwl optic, SnowOwl magazine, Prototype magazine | 20 % each |
| SVD 10, FAL 10, STANAG 60 and AKM drum magazines | 20 % each |
| M67 grenade, AK and M4 suppressors, Starlight optic, NVG, S.T.A.G. tactical bacon | 20 % each |
| Prototype (red) rifle | 5 % |

Outside the endgame rewards, the case is the **only source** of spheres S34 and T73 (the teleport sphere) and of the red Prototype. W45 and B97 also come in one airdrop set. See [Quantum spheres](/deerisle/items/quantum-spheres/) for what they do.
