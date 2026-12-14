---
title: Tisy launch control (Arctic west coast)
description: The Tisy launch control bunker on Deer Isle's Arctic west coast: what it is, whether it needs a key, what loot it holds and what is next to it.
group: Places
order: 75
---

# Tisy launch control

<p class="lede">The concrete bunker at the Arctic's west coast is a vanilla building from DayZ's Sakhal map, placed on Deer Isle. It has no key, keycard or quest attached.</p>

<!-- map deerisle
view: 12080, 15220, 260
pin: 12101, 15238 | Tisy launch control | L
pin: 11997, 15180 | S.T.A.G. boat spawn point | B
height: 380
-->

## What it is

- **Building:** `Land_Tisy_LaunchControl` (model `dz\structures_sakhal\military\tisy\tisy_launchcontrol.p3d`), one instance on the map, at **12101, 15238**.
- **Doors:** 10 doors: two large twin blast doors and eight small metal doors. The vanilla config gives each door a chance to start open (30 % for the blast doors) and no lock or key of its own.
- **No Deer Isle script, event or underground zone** touches it. The endgame, the Arctica keys and the security doors never refer to it.

## Getting in

If a door rattles shut, it is locked the vanilla way. Any **Lockpick** has both "Unlock door" and "Lock door" actions on building doors (vanilla `Lockpick.c`). So a locked door was locked by a player, and a lockpick opens it again (the lockpick takes damage).

## Loot

The building uses the normal **military** loot group: about 46 loot points on the floor and shelves, for clothing and weapons. It is a good military loot stop on the way into the Arctic, not a vault.

## Next to it

- A **S.T.A.G. supply crate** (`Land_jmc_stag_supplycrate_r`) holding medical loot.
- One of the 12 spawn points of the **S.T.A.G. boat** event (black, white or red S.T.A.G. boats, up to 3 on the map) at 11997, 15180, on the shore below.
- The Arctic contaminated zone starts about 0.9 km to the east (200 m around 13221, 15552, at the carrier).

## Not to be confused with

- **Area 42** (13400, 9800) has two small vanilla `Bunker2` loot bunkers by the runway. They also have no lock or script.
- The three **lever bunkers** (Livonia-style underground entrances) are the endgame exit lifts at KMUC, the Mine and Portland.
