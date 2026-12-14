---
title: Side content
description: Deer Isle side content outside the endgame: the S.T.A.G. Invictus carrier loot room, sunken cargo containers, Mjolnir, the skull staff's soul powers, world Smokey, ticket readers and ambush zones.
group: Quests
order: 50
---

# Side content

<p class="lede">Quest-like content that is not needed for the endgame but rewards you for finding it.</p>

## The carrier: S.T.A.G. Invictus loot room

- **Key:** the Green keycard (`Jmc_Keycard2`). It spawns on the patient table inside the Arctic Crypt (15640, 14811), one in the world at a time.
- **Gas:** the carrier sits inside a permanent contaminated zone (200 m around 13221, 15552). Bring a gas mask and NBC gear.
- **Door:** 13219, 15527. Use either door wing with the card. **The card is used up.**
- **Loot** (spawns at about 13220, 15518):
  - always: a SnowOwl with optic and 2 mags, a white Prototype with optic and 2 mags, 4 SnowOwl ammo;
  - 4 of: M4A1, AKM, SVD, FAL, VSS, AS VAL, Saiga, M14;
  - about 50 random magazines, ammo, grenades (including Z42 spheres) and S.T.A.G. clothing.

## Sunken cargo

The "Incident Report: Critical Cargo Displacement" book explains it: S.T.A.G. crates were lost at sea in a storm. "GPS tracking equipment is provided on the Oilrigs or at Area 42. Diving equipment can be obtained within the Archipelago."

- At every server start **4 containers** (`JMC_tcontainer`) are placed at random from about 70 points.
- Each one holds 1 elite S.T.A.G. "PT" clothing piece plus 30 items from the diving loot list (Prototype mags and optics, SnowOwl ammo, Z42 spheres and more).
- The **Underwater Beacon Tracker** (`jmc_GPSReceiver`, loot limit 10, military loot) tells you the distance to the nearest container in chat, within 5000 m.
- See the [diving beacon loot map](/deerisle/maps/diving-beacon-loot/) for the container points and where the diving gear spawns.

## Mjolnir

- Craft from the **head** (temple ruin columns around 366, 883) and the **handle** (placed by a script at the column at 398, 1578, deeper in the temple). Both are also endgame rewards.
- Breaks the ice blocking the Arctic Crypt (15623, 14857), and is used up doing so. The ice grows back after 15 minutes.
- It hurts players and infected it touches in melee.

## The skull staff's other powers

Besides lighting the reactor (see [Road to the endgame](/deerisle/quests/road-to-the-endgame/)):

- **Collect Soul:** use the staff on a dead player (not within 500 m of the reactor). The body is consumed and the staff's eyes light up.
- **Teleport to Last Soul:** with lit eyes, teleport to where that player died. It halves your health, water and energy (blood drops but stays above 2500).
- **Break it:** a burning staff shocks every player within 200 m; an unlit one breaks into 2 long sticks, a bone and rope. A burning staff that gets ruined shocks players within 100 m.
- It cannot ride in a backpack that is itself in cargo.

## World Smokey

At night (**22:00 to 03:59** in game), an 11 % roll once per real hour can spawn Smokey about 200 m from a random player who is not under a roof (at most once per 10 h of server uptime). Its config can teleport players. The **X65 sphere** (`jmc_grenade_smokey`) summons one for 60 s; one spawns at a time on the lab table at 13999, 2156.

## Boat and diving-tank tickets

Two ticket readers stand at the harbour at **8302, 13369**.

- **Boat ticket** (`jmc_boatticket`, loot limit 30: coasts, towns, villages; also airdrops): "Insert Ticket" spawns a black S.T.A.G. boat at 8341, 13432. Blocked if a boat is already there.
- **Diving-tank ticket** (`jmc_tankticket`, "Divingtank ticket", limit 40: towns, offices, schools, the amusement park; also airdrops): spawns an `ADM_Divingtank` at 8298, 13423. It is a diving tank for the [sunken cargo](#sunken-cargo), not a vehicle.

<!-- map deerisle
view: 8320, 13400, 120
pin: 8302, 13369 | Ticket readers | T
pin: 8341, 13432 | Boat spawns here | B
pin: 8298, 13423 | Diving tank spawns here | D
height: 340
-->

## Ambush zones

Walking into these areas spawns infected (no reward, no message): the temple garden (more at night), the temple fire hall, the great hallway, the Arctic Crypt (three triggers), KMUC main and bottom, the temple bridge jump, the temple "hammer" trigger (30 soldiers), the temple wolf trap, inside the temple, and the reactor escape route.

## Not confirmed

- The 5x5 floor-plate maze at 333 to 341, 1662 to 1670 in the reactor complex: wrong plates drop you, and one of 12 safe paths is chosen per restart. Its purpose is not clear from the scripts.
