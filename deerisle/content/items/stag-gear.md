---
title: S.T.A.G. gear
description: Stats of every Deer Isle S.T.A.G. and JMC item: armor, durability, insulation, capacity and weight against the vanilla item it is built on, plus where each piece comes from.
group: Items
order: 70
---

# S.T.A.G. gear

<p class="lede">Every spawnable S.T.A.G. and JMC item in Deer Isle 6.1 Experimental, read from the mod configs (2 December 2026 build, Hotfix Pack 1.4.10), next to the vanilla item it is built on.</p>

## How to read the tables

- **Bullet / Melee / Infected:** how much damage still gets through to you. Lower is better: 25 % means the piece stops three quarters of the hit. An empty cell means the piece gives no protection against that damage type.
- **HP:** the piece's own durability. **Insulation** is heat isolation (higher is warmer). **Slots** is cargo capacity.
- **Where from:** loot chances on infected are per body (S.T.A.G. soldiers roam the north and the Arctic, temple soldiers the temple). "PT" pieces are the elite variants from the endgame rewards and the sunken cargo.
- Nearly all S.T.A.G. items have a world loot limit of 0. They never lie on shelves; they come from infected, containers and scripts.

## Clothing

<!-- generate:gear clothing -->

## Weapons, magazines and optics

<!-- generate:gear weapons -->

## Everything else

<!-- generate:gear items -->

## Oddities in the files

- The **S.T.A.G. Saiga "Drum-Mag 60Rnd"** holds 20 shells, like the vanilla drum it is based on.
- The sunken-cargo loot list asks for four items that do not exist (`STAG_Clothing_Canteen_PT`, `STAG_Clothing_SmershBag_PT`, `STAG_Clothing_SmershVest_PT`, `STAG_Clothing_TacticalCloves_PT`), so those rolls give nothing.
- 18 items have no loot source at all, including the PT ballistic helmet, the S.T.A.G. bandanas, epinephrine and fishing rod, the PT canteen, Smersh vest and bag, and the blue Prototype. Some are craft-only.
- Script loot tables (carrier room, rewards, airdrops, sunken cargo) are the mod's defaults; a server can replace them.
