---
title: The endgame
description: The Deer Isle reactor endgame phase by phase: core charging, the freeze, Smokey, Dr. Cooper, the self-destruct escape and the lift defense, with timers per difficulty.
group: Quests
order: 20
---

# The endgame

<p class="lede">The reactor run, from lighting the fire bowl to riding the lift out. Read <a href="/deerisle/quests/road-to-the-endgame/">Road to the endgame</a> first for the staff, the temple and the punched cards.</p>

## Rules of the arena

- **Only explosive bolts count.** Vents, Smokey and Dr. Cooper ignore bullets. Fire `Ammo_HuntingBoltExplosive` from the crossbow that spawns at the gate. Bolts drop from frost infected, crawlers, runners and Cooper's guards (base 20 %). The drop rate falls to a tenth while 8 or more bolts are already held or lying in the arena.
- **The center reset button** (129, 1669) fixes overheating and the ultra freeze in every phase.
- **Stay in the main hall.** Leaving it sends heavy soldiers after you, and at several moments anyone caught in the outer sectors is knocked out, teleported or killed.
- **No base building.** A tent or base part within 50 m of the core triggers a "glitch meltdown": heat, 1 HP lost per second, and the reset button stops working. Fires in the area are put out.
- The run resets when no participant is alive inside the complex (checked every minute). The vents respawn and the difficulty goes back to Normal.

| difficulty | card | Smokey | Dr. Cooper | lift defense | self-destruct timer |
|---|---|---|---|---|---|
| Easy | Level 0 | skipped | no | no | 450 s |
| Normal | plain | yes | no | no | 390 s |
| Hard | Level 2 | yes | no | yes | 330 s |
| Nightmare | Level 3 | yes | yes | yes | 320 s |

## Intro

After the bowl is lit: music and generators, a voiceline at 25 s, sirens at 55 s, the lights come on at 70 s. Then charging starts.

## Phase 1: core charging

The core is at 129, 1664. Do not stand in the 7.5 m fire zone around it.

- The charge climbs to 100 % in about 10 minutes.
- At **15 %, 55 % and 71 %** the power routing is interrupted: 1, 2 or 3 of the 11 outer button rooms light up red, each with 3 infected.
- Run to every lit room and press its panel. When all are off you get **"INTERLOCK CLEARED"**. Then press the center reset button to resume charging.
- If you wait more than 100 s, the core starts overheating. Each resume makes the waves at the 8 inner pillars bigger.
- At 101 % the core waits for the center button and auto-fires after 60 s. It overcharges and explodes 10 s later:
  - **anyone higher than 25 m within 100 m of the core dies**: stay on the ground floor;
  - everyone within 200 m is knocked out, and all infected die.

## Phase 2: the freeze

- 55 s in, the **8 vents** around the core switch on and your heat drops to zero.
- Every 110 s a warning, then 20 s of **ultra freeze** (heat drains 1 per second). The center button stops it.
- Leaving the 50 m around the core triggers the warning at once.
- **Destroy all 8 vents with explosive bolts** (any bolt within 5 m of a vent). Each vent spawns wolves; the 7th also spawns a bear. On Nightmare each vent adds a "flash" soldier.
- After the music ends (about 16.5 min), each reset on Normal or higher adds polar bears: one more per reset.
- When the last vent breaks, the reactor shuts down and every infected explodes.

## Phase 3: Smokey (Normal and up)

- Fuses run, then 8 chargers appear at the pillars. Smokey arrives at about 95 s.
- Three waves: **1, then 2, then 3 Smokeys**. Hit each one with an explosive bolt within 2 m. Each hit spawns defenders. When every Smokey in a wave has been hit and has returned to the center, it explodes and the next wave comes.
- A 160 s heat timer runs. The center button resets it.
- At the end, anyone in the outer sectors is set to 1 HP, knocked out and dumped at the temple: "CRITICAL ERROR: EXPLOSION SHOCKWAVE BREACHED OUTER SECTORS!"

## Phase 3.1: Dr. Cooper (Nightmare)

- Cooper spawns 16 s in and becomes active after a 134 s intro.
- Bolt hits on his skeleton (bone hits) make him counter-attack and summon punishing infected.
- **Three body hits during the Fallen One nightmare kill him.**
- He drops the **Orange key** (`JMC_Key_Orange`) at 317, 1907: one of the four [Arctica keys](/deerisle/quests/arctica-keys/).

## Phase 4: escape

- "Countdown initialized." Loot containers spawn. Infected pour from 19 escape lights and 18 teleporter platforms.
- The shutter (205, 1810) and the green door (180, 1922) open. Blockers close other routes.
- Self-destruct: **390 s**, plus 60 on Easy, minus 60 on Hard, minus 70 on Nightmare. At zero everyone outside the safe zone dies.
- The lift is at **247, 1839**. On Easy and Normal, calling it opens the door.

## Phase 5: lift defense (Hard and Nightmare)

Calling the lift stops the self-destruct: "WARNING: ELEVATOR REQUESTED / Defend the sector till its arrival."

- Four wave phases: from the front, from one random side, from the front and both sides, then from random directions.
- Each phase lasts 60 s plus 10 s per player (Nightmare: 150 s base), with a 90 s pause between phases. Fire guardians join 20 s into each phase.
- The in-game announcements name the wrong direction for phases 2 to 4. Ignore the "LEFT/RIGHT/BACK" text.
- After phase 4: "CRITICAL: ELEVATOR ARRIVED! SECTOR OVERRUN! BOARD NOW!"

## Leaving and rewards

Inside the lift pick your exit: **KMUC** (7294, 11775), **the Mine** (11215, 2357) or **Portland** (6261, 14344). Living participants in the lift are teleported there; anyone still outside dies.

A reward container waits at the exit. These are the default rewards (a server can change them). "PT" is the upgraded S.T.A.G. set: PT boots, tactical gloves, M65 jacket, cargo pants and plate carrier, plus the glowing L12 sphere.

| difficulty | each player | once per run |
|---|---|---|
| Easy | S.T.A.G. boots, gloves, M65, cargo pants, plate carrier, shirt 0 | |
| Normal | shirt 1, PT set, 2 epi pens, cleaning kit; **SnowOwl or red Prototype** with optic and 2 mags | PCM 2 device **+ Yellow key**; one of Mjolnir head, Mjolnir handle, Purple keycard |
| Hard | shirt 2, PT set, spheres T73, B97, W45, S34, ballistic helmet, 5 epi pens, 2 cleaning kits, repair kit; **black SnowOwl or black Prototype** with optic and a 20-round mag; 5 SnowOwl ammo boxes; 10 boxes of 7.62x39 or 5.56 | Mjolnir head, handle and Purple keycard; a PCM 3 device |
| Nightmare | shirt 3, PT set, 3 x T73, B97, W45, S34, ballistic helmet; black SnowOwl or black Prototype with 2 x 20-round mags; 5 SnowOwl ammo boxes | Mjolnir head, handle and Purple keycard |

The PCM 3 device from a Hard win makes a proper Nightmare card. You lose the crossbow and all explosive bolts on the way out.
- The server announces your rank: "You beat Deerisle: Rank #R with an Endgame-Time of T and a world discover rate of D% [Difficulty: X]." The hall of fame keeps your best difficulty, then fastest time.
- A shirt matching your best difficulty (`JMC_EG_Shirt_0` to `_3`).
- There is no cooldown between runs.

## Not confirmed

- Whether the escape route needs explosive bolts to open (only a code comment says so).
- The exact per-player reward lists and the Hard and Nightmare punishment wave sizes.
