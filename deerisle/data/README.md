# Deer Isle S.T.A.G. gear data

`gear.json` holds one record per spawnable (`scope = 2`) class whose name starts with `STAG_` or `jmc_`, for the wiki. `baseline.json` holds the same fields for the vanilla classes the S.T.A.G. items are compared with.

## Regenerate

The unpacked configs stand in `~/Projects/dayz/deerisle-gear` (`deerisle/tools/workdirs.ts`), out of the repo. From the root of this repo:

```sh
W=~/Projects/dayz/deerisle-gear
# 1. copy PBOs from tesseract (scp only), into $W/raw/ and $W/raw/vanilla/
# 2. unpack config, stringtable and script entries, then derapify
python3 -I deerisle/tools/gear/unpbo_cfg.py $W/raw/STAG_Industries.pbo $W/unpacked/mod/STAG_Industries.pbo
find $W/unpacked -name config.bin | while read -r f; do bun tools/derap.ts "$f" "${f%.bin}.cpp"; done
# 3. extract
bun deerisle/tools/gear/extract.ts [missionDir]
```

`unpbo_cfg.py` reads PBO entries by seek and keeps only `config.bin/cpp`, `*.hpp`, `*.c` and `stringtable.csv`. `tools/dayz-config.ts` parses the configs, `gear/spawn.ts` reads the mission and script loot tables, and `gear/extract.ts` writes both files here.

## How values are resolved

- Every `config.cpp` under `unpacked/vanilla` and `unpacked/mod` is loaded in `CfgPatches.requiredAddons` order, with vanilla first.
- A property comes from the last patch that sets it with `=`. `+=` appends. When no patch of the class sets it, the value comes from the base class, recursively.
- Nested classes (`DamageSystem`, `OpticsInfo`, fire modes, `MeleeModes`) follow engine rules. A class that does not define the nested class inherits it from its base. A nested class with an explicit base (`class OpticsInfo: OpticsInfoRifle`) is looked up through the base class chain and then the enclosing scopes.
- The baseline is resolved with the Deer Isle mods loaded. Three vanilla classes in it are patched by Deer Isle mods: `Boat_01_ColorBase` (JMC_Boats.pbo), `Crossbow_Base` (JMC_EG.pbo) and `BandageDressing` (STAG_Industries.pbo).
- `sources` in each record gives `file:line` of the config line that supplied `weight`, `heatIsolation`, `hitpoints` and each armor value.

## Record fields

| field | meaning |
|---|---|
| `class`, `section` | class name and config section (`CfgVehicles` items and clothing, `CfgWeapons`, `CfgMagazines` mags and ammo piles, `CfgAmmo` projectiles) |
| `parent`, `chain` | declared base class; full ancestor chain, nearest first |
| `vanillaParent` | nearest ancestor defined in a vanilla PBO; that class is in `baseline.json` |
| `missingBase` | declared base that is not in the parsed configs (the chain stops there); null when fully resolved |
| `definedIn` | config files that define or patch the class |
| `displayName`, `descriptionShort` | `$STR_` keys resolved from the STAG and vanilla `stringtable.csv` (English column, else `original`) |
| `category` | `clothing:<slot>` (Headgear, Mask, Eyewear, Body, Vest, Legs, Feet, Gloves, Back, Hips, Armband), `attachment:<slot>` (has an `inventorySlot` that is not a clothing slot), `weapon`, `mag`, `ammo` (pile, inherits `Ammunition_Base`), `projectile` (`CfgAmmo`), `optic`, `food` (`Edible_Base`), `vehicle`, `item` |
| `weight` | grams |
| `itemSize` | inventory footprint `[w, h]` |
| `cargoSize`, `cargoSlots` | `itemsCargoSize[]` and its product |
| `inventorySlot`, `attachments` | slots the item occupies; slots it offers |
| `heatIsolation` | clothing insulation, 0 to 1 |
| `absorbency` | 0 = waterproof, 1 = soaks fully |
| `varWetMax` | maximum wetness the item can hold |
| `quickBarBonus` | extra quick bar slots while worn |
| `ragQuantity` | rags gained when cut up |
| `visibilityModifier` | visibility multiplier of the wearer |
| `varQuantityMax` | liquid or fuel capacity (canteen ml, lighter) |
| `repairableWithKits` | repair kit type ids |
| `durability` | `DamageSystem.GlobalHealth.Health.hitpoints` |
| `armor` | `DamageSystem.GlobalArmor.<Projectile, Melee, Infected, FragGrenade>.<Health, Blood, Shock>.damage`. These are multipliers on incoming damage (0.25 = 75 % blocked); a missing type means the item gives no protection against it |
| `weapon` | `chamberSize`, `magazines[]`, `chamberableFrom[]`, `initSpeedMultiplier`, `recoilModifier[]`, `swayModifier[]`, `dispersionModifier`, `barrelArmor`; `modes[]` with `reloadTime` (seconds between shots), `dispersion` (rad), `recoil` (the recoil class name); `optic` from `OpticsInfo` (FOV values in radians, `discreteDistance[]` zeroing); `ammo` = stats of the projectile in the first magazine |
| `magazine` | `count`, `ammo` (CfgAmmo class), `ammoItems`, `stats` |
| `projectile`, `*.stats`, `*.ammo` | CfgAmmo `hit`, `initSpeed` (m/s), `typicalSpeed`, `caliber` (penetration), `DamageApplied` `health` / `armorDamage` / `blood` / `shock` |
| `melee` | `MeleeModes` Default / Heavy / Sprint ammo and range. Left out when the item only does fist damage |
| `spawn` | loot sources, see below |

### `spawn`

- `inTypesXml`, `nominal`, `min`, `category`, `usage[]`, `tiers[]` (`value` tiers), `tags[]`: from `db/types.xml`. Most STAG items have nominal 0, so they never spawn from the Central Economy.
- `presets[]`: membership in a `cfgrandompresets.xml` preset. `presetChance` is the preset block's chance, `itemChance` the item's chance in it, and `usedBy` lists the `cfgspawnabletypes.xml` types that pull the preset in (for example `InfectedSoldierHardJMC` for `STAG_Clothing`, `STAG_Vests`, `STAG_Hats` and `STAG_Bags`; `InfectedSoldierHardJMCTemp1-3` for `STAG_Temple`).
- `containers[]`, one entry per source and list:
  - `source: "cfgspawnabletypes.xml"`: direct item in a type's cargo or attachments block (for example `ScientificBriefcase`). Has `chance` (block) and `itemChance`.
  - `source: "db/events.xml"`: dynamic event child (vehicles). `count` is the event nominal.
  - Script loot tables: `count` is how often the class appears in that list, `listEntries` is the total number of entries in the list, and `code` is the source line.
    - `Carrier S.T.A.G. Invictus loot room`: `guaranteed_loot` (all spawn), `semi_guaranteed_options` (4 drawn), `carrier_loot_options` (50 draws, `random_loot_count`).
    - `Carrier loot room (hotfix defaults ...)`: the same lists as written by the hotfix when an old `SecurityDoorConfig.json` lacks them.
    - `Endgame rewards`: `<Difficulty>.PerPlayer` / `.PerRun` reward groups. Each `.Add("...")` is one option bundle, and `Create(pick, unique)` in `code` gives how many bundles are drawn.
    - `Airdrop`: `sets` (one set drawn), `class2` (3 draws), `class3` (4 draws), `class4` (6 draws).
    - `Diving loot`: `divingLootListNormal` / `divingLootListElite`.
    - `Endgame soldier (InfectedSoldierHardJMC2) loadout`: scripted backpack and loadout.
    - `Endgame gate (ActionOpenEGGate)`: `STAG_Crossbow` spawned when the endgame gate opens.
  - The script tables are the mod defaults. A server's profile JSON (`$profile:Deerisle/SecurityDoorConfig.json`, `EG_Rewards.json`, airdrop settings) can replace them.

## Sources

PBOs were copied by scp from tesseract on 2026-12-14. Dates are the file modification times there.

| PBO | workshop id | date | bytes |
|---|---|---|---|
| STAG_Industries.pbo | 1750506510 | 2026-12-02 19:19 | 134700630 |
| Weapons.pbo | 1750506510 | 2026-12-02 19:19 | 98431943 |
| Survivalists_Weapons_JMC.pbo | 1750506510 | 2026-12-02 19:19 | 731985727 |
| stagsupplycrates.pbo | 1750506510 | 2026-12-02 19:19 | 12264034 |
| jmc_atv.pbo, JMC_Boats.pbo (vehicle bases) | 1750506510 | 2026-12-02 19:19 | 53512272, 3635 |
| JMC_EG.pbo, DeerIsle_FinderOuter.pbo, Deerisle_Security_System.pbo, CELootObjects.pbo | 1750506510 | 2026-12-02 19:19 (copied to `deerisle-quest/raw` on 2026-12-14; sizes match tesseract) | 468485249, 1453524, 40695514, 2141339 |
| DeerIsleHotfixPack.pbo | 3719762803 | 2026-12-06 15:04 | 266098 |
| DayZ `Addons/*.pbo` (characters, gear, weapons, vehicles_water, vehicles_wheeled, dz) and `dta/languagecore.pbo` | vanilla | 2026-11-30 17:59 | |
| DayZ `dta/bin.pbo` (engine base classes RifleCore, DefaultMagazine, BulletCore) | vanilla | 2026-12-09 18:15 | 294513 |

Mission: `deerisle-mission/Deerisle-6.0-Experimental/empty.deerisle` at commit `7b06cca` ("Deerisle Exp 6.1 August Update 2", 2026-08-18), files `db/types.xml`, `db/events.xml`, `cfgspawnabletypes.xml`, `cfgrandompresets.xml`.

## Scope and known gaps

- Records come from STAG_Industries, Weapons, Survivalists_Weapons_JMC, stagsupplycrates and the hotfix pack, plus `STAG_` classes defined in any other unpacked Deer Isle PBO (`STAG_Crossbow` and `STAG_PunchedCard*` from JMC_EG.pbo). Survivalists_Weapons_JMC.pbo and stagsupplycrates.pbo define no spawnable `STAG_`/`jmc_` class. The hotfix pack defines no item classes.
- `meta.prefixedClassesOutsideRecordPbos` lists the `jmc_` classes in other PBOs (endgame items in JMC_EG.pbo, plain `jmc_atv_*` colours) that are not records.
- `meta.unresolved` lists stringtable keys and classes that could not be resolved.
- `meta.unknownLootRefs` lists `STAG_`/`jmc_` names in loot tables that match no parsed class. The `jmc_` ones (spheres, Mjolnir parts, mountain boots, bear pelt ghillie, diary) live in PBOs not unpacked here. Four `STAG_` names in `DivingLootConfig.c:187-192` match no class in any Deer Isle PBO: `STAG_Clothing_Canteen_PT`, `STAG_Clothing_SmershBag_PT`, `STAG_Clothing_SmershVest_PT`, `STAG_Clothing_TacticalCloves_PT` (the classes are `STAG_Canteen_PT`, `STAG_SmershBag_PT`, `STAG_SmershVest_PT`, `STAG_Clothing_TacticalGloves_PT`).
- DayZERO's server override `DZ_Override_Deer` (workshop 3540302527, older copy in `deerisle-weapons/unpacked`) adds the `Armband` slot to `STAG_SmershVest` and `STAG_SmershVest_PT`. It is server specific and not applied here.
- `STAG_Saiga_Drum60Rnd` sets `count = 20` in its config despite the name.
