/**
 * The guide popover, rendered at build time so its text is in the page for readers and search engines alike.
 * Every "show" button carries the layers to switch on and the points to fly to: data-show="k1,k2" data-pts="x,z;x,z".
 * Facts come from the mod's client scripts and configs (build of 2026-12-09), read again on 2026-12-13; numbers are
 * the mod defaults, which a server can change. Each stage opens with what to bring, because the mod never tells you.
 */
import { gps, type MoonData } from "./data";

type Pt = [x: number, z: number];

function show(label: string, layers: string[], pts: Pt[] = []) {
  return `<button class="go talos-button talos-button--xs talos-button--secondary" data-show="${layers.join(",")}" data-pts="${pts.map(([x, z]) => `${Math.round(x)},${Math.round(z)}`).join(";")}">${label}</button>`;
}

const sw = (c: string) => `<span class="sw" style="background:${c}"></span>`;
const steps = (items: string[]) => `<ol class="steps">${items.map((s) => `<li>${s}</li>`).join("")}</ol>`;
const bullets = (items: string[]) => `<ul class="steps">${items.map((s) => `<li>${s}</li>`).join("")}</ul>`;
const table = (head: string[], rows: string[][]) =>
  `<table class="k talos-table talos-table--dense"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const bring = (items: string[]) => `<p class="bring"><span class="talos-eyebrow">Bring</span> ${items.join(" · ")}</p>`;
const stage = (n: number | string, title: string, why: string, body: string) =>
  `<section class="stage"><h3><span class="n">${n}</span>${title}</h3><p class="why">${why}</p>${body}</section>`;

export function renderGuide(D: MoonData) {
  const pts = (k: string): Pt[] => D.cats[k].pts.map(([x, z]) => [x, z]);
  const n = (k: string) => D.cats[k].pts.length;
  const doors = (lvl: number): Pt[] => D.complex.filter((o) => o.c === `keycard_door${lvl}`).map((o) => [o.x, o.z]);
  const gateName = (i: number) => D.gateNames[i];
  const nearest = (x: number, z: number) =>
    D.names.map((t) => [t.n, Math.hypot(t.x - x, t.z - z)] as [string, number]).sort((a, b) => a[1] - b[1])[0];
  const blue = D.cards.find((c) => c.lvl === 4)!;
  const sealed = pts("sealed"),
    sealedNear = nearest(sealed[0][0], sealed[0][1]);
  const exits = D.plumes.map((p, i) => {
    const x = p.targets.reduce((s: number, t: number[]) => s + t[0], 0) / p.targets.length,
      z = p.targets.reduce((s: number, t: number[]) => s + t[1], 0) / p.targets.length;
    const g = D.gates[i];
    return {
      room: p.n,
      gate: gateName(i),
      near: nearest(x, z)[0],
      fromGate: Math.round(Math.hypot(x - g.x, z - g.z)),
      pts: p.targets as Pt[],
    };
  });
  const gateOrder = [...D.gates.keys()].sort((a, b) => D.gates[b].x - D.gates[a].x).map(gateName);

  // ---------- Progression ----------
  let quest = `<p class="lede">The end goal is the <b>LTV1 "Selene"</b>, a flying transport parked in the underground moonrooms. Getting there takes a keycard, a dust storm, a portal gate, and three things you carry in yourself. Nothing in the mod tells you this; nothing enforces the order either.</p>
    <section class="stage plan"><h3>The whole run at a glance</h3>${steps([
      "Survive the surface: sealed suit, oxygen, food you can take with the helmet on.",
      "Build an air base: an electrolyzer in a hab gives air, heat and the medical actions that only work indoors.",
      "Collect the end-game kit (below) while you wait for the restart's dust storm.",
      "Find a keycard in a dark zone. For the LTV1 you need the blue <b>Vaporum (L4)</b> card.",
      "When the storm crosses a portal gate, walk into its beam: you land in the moonrooms.",
      "Open the blue door into the LTV1 hall, load the craft and fly out through the vertical tunnel.",
    ])}
    <h3>End-game kit: carry it in with you</h3>${table(
      ["Item (in-game name)", "Where"],
      [
        [
          `${sw(blue.col)}<b>Vaporum keycard</b> (L4, blue)`,
          `${blue.pts.length} spawners outside the dark zones ${show("Show", [blue.k], blue.pts)}`,
        ],
        [
          "<b>Sealed Power Cell</b> (8 kg)",
          `${sealed.length} spawners about ${Math.round(sealedNear[1] / 10) * 10} m from ${sealedNear[0]} ${show("Show", ["sealed"], sealed)}`,
        ],
        ["<b>Consolidated Regolith</b> × 3 to 12 (0.5 kg each)", "Dig it anywhere: <i>Collect regolith</i> with a shovel"],
        ["A full pack and a spare canister", "There is no oxygen station underground"],
        ["A light", "Arrival rooms are dark; flashlights run at 30%"],
      ],
    )}<p class="note">The LTV1 spawns with nothing in it. Without the cell and the regolith it will not start: you hear the engine spool and fail. The Rover Power Cell does not fit.</p></section>`;

  quest += stage(
    1,
    "Survive the surface",
    "Outside a pressurized hab or LTV1 cabin your suit is all that keeps you alive.",
    bring(["helmet", "EVA suit", "life-support pack", "EVA boots", "EVA gloves", "oxygen canister"]) +
      steps([
        `Wear all five pieces, none ruined: a sealed helmet, a Pathfinder or Polaris suit, a life-support pack with oxygen in it, EVA boots and EVA gloves. The <b>Kit</b> tab lists which items count. Missing one, you lose 3 health and 7 shock per second after 2 s (8 s after you repair a piece).`,
        `A pack holds 1200 O2 and drains 1 per second: <b>20 minutes</b>, 10 with a leak. Fill a canister at an <b>oxygen station</b> (${n("oxygen")}; <i>Refill Oxygen Canister</i>, 10 s, within 2.5 m), then away from the station top up your pack from the canister in your hands (<i>Refill Oxygen Tank</i>). ${show("Show", ["oxygen"], pts("oxygen"))}`,
        `A leak shows <b>SLOW LEAK</b> by the stamina bar. Every bleed while suited punctures the suit: crouch and use <i>Seal Suit Breach</i> with a Breach Dressing or Beta Cloth Tape. A leak from a badly damaged piece cannot be taped; repair or replace the piece.`,
        `Stay inside the <b>map boundary</b> (300 to 9700 m). Outside it the HUD reads RADIATION GRADIENT RISING and you lose 1.5 health per second. ${show(
          "Show",
          ["bound"],
          [
            [300, 300],
            [9700, 9700],
          ],
        )}`,
        `Gravity is 1.62 m/s²: falls up to about 2 m cost nothing.`,
        `<b>Moonfall</b> micrometeorite showers: 2 to 3¾ h after a restart, then every 4 h, 10 min each. Get under anything solid within 30 m above you. In the open you take about 3 health, heavy pain and damage to every worn item every 15 to 25 s, and worn-down suit pieces start leaking.`,
      ]),
  );

  quest += stage(
    2,
    "Eat and drink with the helmet on",
    "Sealed helmets (Pathfinder L1 EVA, Sentinel EVA) block eating and drinking. Food goes in like an IV.",
    bring(["Hydration and Nutrient Gel sachets", "EVA Packet Processor", "9V Cell", "capsules"]) +
      steps([
        `Use <i>Administer Nutrient Gel</i> on a sachet or pack, on yourself or a teammate. Loot sachets: Hydration Sachet (300 water), Nutrient Gel Sachet (250 energy), Parenteral Top-Up Pack (415 energy, 322 water).`,
        `Make your own in the <b>EVA Packet Processor</b>: attach a 9V Cell and an Electrolyte Capsule and/or a Nutrient Capsule, then <i>Process EVA Packet</i> (30 s, 5 battery energy). Electrolyte only gives a Hydration Pack (500 water), Nutrient only a Nutrient Gel Pack (700 energy), both a Total Parenteral Pack (1000 energy, 300 water).`,
        `Water tanks (${n("water")}) and Fluid Reservoir canteens only help with the helmet off, so inside a pressurized hab. You cannot drink from a tank directly; fill a container. ${show("Show", ["water"], pts("water"))}`,
      ]),
  );

  quest += stage(
    3,
    "Gear up",
    "Loot spawners are fixed props. What they drop is set by the server and not in the client files.",
    bullets([
      `Weapons (${n("loot_weapons")}) ${show("Show", ["loot_weapons"], pts("loot_weapons"))}, clothes (${n("loot_clothes")}) ${show("Show", ["loot_clothes"], pts("loot_clothes"))}, tools, pinchbars and containers (${n("loot_tools")}) ${show("Show", ["loot_tools"], pts("loot_tools"))}, loot crates (${n("crate")}) ${show("Show", ["crate"], pts("crate"))}.`,
      "Look for a <b>Thermal Lining</b>, an <b>Electrode Lattice</b> and a <b>Plasma Spark Initiator</b> early: they make your first air base.",
    ]),
  );

  quest += stage(
    4,
    "Build an air base",
    "A burning electrolyzer pressurizes one hab: free air, 20 °C, eating and drinking with the helmet off, and the medical actions that only work indoors.",
    bring(["Thermal Lining", "Electrode Lattice", "Consolidated Regolith", "an igniter", "a shovel"]) +
      steps([
        "Combine Thermal Lining and Electrode Lattice: <i>Assemble Electrolysis Cradle</i>.",
        "Dig <b>Consolidated Regolith</b>: <i>Collect regolith</i> with any digging tool, on any ground. Each dig drops pieces at your feet and wears the tool a little. It is the only regolith there is.",
        `Go to a <b>pressurizable hab</b> (${n("hab")}; the only habs that hold air). Its <b>fire point</b> (${n("firepoint")}) is the only place an electrolyzer can stand: with the cradle in your hands, place it there. ${show("Show", ["hab", "firepoint"], pts("hab"))}`,
        "Put regolith in the <b>Chamber</b> and light it with a Plasma Spark Initiator, a lighter, matches or a blowtorch. Blowing on it does not work; the Plasma Spark Initiator lights nothing else.",
        "The hab holds air while it burns. To go in, shut the outer door behind you, then open the inner door to refill the airlock. Opening one pair of doors closes the other.",
        "Indoors only: pills, saline, blood, splints, sewing, disinfecting, washing. Bandages, morphine, epinephrine and the injectors work anywhere. Plain habs and med habs never hold air.",
      ]),
  );

  quest += stage(
    5,
    "Grow food",
    "Plants need a burning electrolyzer within 15 m. If it goes out, the plants die.",
    bring(["Packaged Cultivation Module", "seed capsules", "water", "screwdriver to pack it up again"]) +
      steps([
        `Deploy the <b>Packaged Cultivation Module</b> inside your hab's main room (12 plant slots). ${show("Show habs", ["hab"], pts("hab"))}`,
        "Empty a seed capsule (tomato, pepper, pumpkin, zucchini, cannabis) for seeds and plant them; the module sprays each plant for you.",
        "To move it, empty it and use a screwdriver: <i>Pack Cultivation Module</i>.",
      ]),
  );

  quest += stage(
    6,
    "Drive the rover (optional)",
    "The moon buggy runs on electricity: its fuel gauge is the charge of its cell.",
    bring(["Rover Power Cell", "Drive Contact Plug", "4 wheels"]) +
      bullets([
        "Fit the Rover Power Cell in the battery slot and the Drive Contact Plug in the plug slot. A cell spawns full; a full cell lasts as long as a full 35 L tank.",
        "Driving never recharges it and pouring fuel in does nothing. When the cell is flat, swap it.",
        "Where rovers spawn is set by the server.",
      ]),
  );

  quest += stage(
    7,
    "Find a keycard",
    `Cards L1 to L3 spawn only inside their dark zone; the L4 card spawns at ${blue.pts.length} spots outside them.`,
    bring(["a light", "spare oxygen"]) +
      bullets([
        ...D.cards.map(
          (c) =>
            `${sw(c.col)}<b>${c.name}</b> (L${c.lvl}, ${c.colour}): ${c.zone ? `${c.pts.length} spawners in dark zone ${c.zone.n.replace("zone_0", "")}` : `${c.pts.length} spawners near ${c.near}`}. ${show("Show", [c.k, "dark"], c.pts)}`,
        ),
        "Dark zones are dark and nothing more: they do no harm. Flashlights and head torches run at 30% everywhere on the moon.",
        "Cards are never used up. A ruined card cannot swipe.",
      ]),
  );

  quest += stage(
    8,
    "Ride the dust storm through a gate",
    "One dust storm per restart, 2 to 3 h after start, 15 min long. It is harmless but turns the screen grey. If a Moonfall is running it waits 10 min.",
    bring(["your keycard", "the end-game kit", "full oxygen"]) +
      steps([
        `Wait at a <b>portal gate</b> (${D.gates.length}). The storm crosses from east to west along the middle of the map, so the gates open in this order: ${gateOrder.join(", ")}. Storm music starts when the edge is 3 km away. ${show(
          "Show",
          ["gates"],
          D.gates.map((g) => [g.x, g.z]),
        )}`,
        "When the front reaches a gate it spins up for 1 min, then teleports for 2 min, once per storm.",
        "Walk into the beam from the <b>front</b> of the ring. Not in a vehicle and not unconscious. Standing in the beam before it opens works too.",
        `You land in that gate's own dark <b>arrival room</b> at the east end of the moonrooms. ${show(
          "Show plan",
          ["u_arrival"],
          D.gates.map((g) => [g.tx, g.tz]),
        )}`,
      ]),
  );

  quest += stage(
    9,
    "The moonrooms and the LTV1",
    "Keycard doors lead off the corridors into locked rooms; the two blue doors lead to the LTV1 hall.",
    bullets([
      "Leave the arrival room with <i>Press button</i> on one of its two button doors (it only works from inside).",
      "Swipe your card at the reader of a door in its colour. The <b>Moonrooms</b> tab has the floor plan and every door.",
      "The <b>LTV1</b> tab has the pre-flight checklist, the controls and the fuel table.",
      "On foot, out is a <b>plume beam</b> at the east end of your arrival room. It does not drop you at your gate: see the Moonrooms tab.",
    ]),
  );

  // ---------- Kit ----------
  const kit = `<p class="lede">Life support counts only these items. Anything else in the slot, or anything ruined, and the suit is open.</p>
    ${table(
      ["Slot", "Counts as sealed"],
      [
        ["Helmet", "Pathfinder L1 EVA Helmet, Sentinel EVA Helmet, Destroyed Helmet (does not seal the face, so you can eat in it)"],
        ["Suit", "Pathfinder L1 EVA Suit, Polaris EVA Suit (any colour). The default spacesuit does <b>not</b> count."],
        ["Pack", "EMSP Life Support, EMSP Field Pack, EMSP Standard Pack, EMSP Advanced Pack, Field Transceiver Pack: all 1200 O2"],
        ["Boots", "Pathfinder L1 EVA Boots, Lunar Overboots, Excursion Boots, Marshal Boots, Nightside Boots, black wellies"],
        ["Gloves", "EVA Work, Armoured EVA, Sealed EVA Gauntlets, EVA Utility, Insulated EVA, Nightside EVA, black working gloves"],
      ],
    )}
    <h3>Packs</h3>${table(
      ["Pack", "Cargo", "Notes"],
      [
        ["EMSP Life Support", "6×4", ""],
        ["EMSP Field Pack", "6×6", ""],
        ["EMSP Standard Pack", "6×7", ""],
        ["EMSP Advanced Pack", "7×8", "carries a spare oxygen canister"],
        ["Field Transceiver Pack", "5×4", "fragile (100 hp)"],
      ],
    )}
    <h3>Oxygen</h3>${table(
      ["Container", "O2", "Lasts"],
      [
        ["Oxygen Canister", "600", "10 min"],
        ["Extended Oxygen Canister", "1200", "20 min"],
        ["Expedition Oxygen Tank", "1800", "30 min"],
        ["Any life-support pack", "1200", "20 min"],
      ],
    )}<p class="note">HUD oxygen icon: amber at half, red at a quarter, blinking under 10%. A leak doubles the drain.</p>
    <h3>Food and water</h3>${table(
      ["Item", "Energy", "Water"],
      [
        ["Hydration Sachet", "0", "300"],
        ["Nutrient Gel Sachet", "250", "0"],
        ["Parenteral Top-Up Pack", "415", "322"],
        ["Hydration Pack (processed)", "0", "500"],
        ["Nutrient Gel Pack (processed)", "700", "0"],
        ["Total Parenteral Pack (processed)", "1000", "300"],
      ],
    )}
    <h3>Repair and warmth</h3>${bullets([
      "Breach Dressing or Beta Cloth Tape: <i>Seal Suit Breach</i>, crouched.",
      "ThermoPack-LX: 20 min of heat. Inside a pressurized hab or LTV1 cabin it is at least 20 °C.",
      "Injectors (Bone Polymer, Antibiotic, Immune Booster, Analgesic, Detox) work through the suit, anywhere.",
    ])}`;

  // ---------- Moonrooms ----------
  let cards = `<section class="stage"><h3>The floor plan</h3><p class="why">The moonrooms lie under the south-east corner (${gps(9520, 770)}). Three corridors run east to west: north, middle and south wing, joined by a west and an east connector. The arrival rooms are at the east end of each wing, the LTV1 hall south of the south wing.</p>
    <p>${show(
      "Open the floor plan",
      ["moonrooms"],
      [
        [9440, 690],
        [9615, 845],
      ],
    )}</p>
    <p>The corridors are open from every arrival room. Each keycard door leads into one locked room: ${D.cards.map((c) => `${sw(c.col)}${c.rooms} ${c.name}`).join(", ")}${D.cards[3].rooms === 1 ? " (the LTV1 hall)" : ""}. The plan tints each room in the colour of the card that opens it.</p></section>`;
  for (const c of D.cards) {
    const g = c.zone && D.gates[c.gate];
    const where = c.zone
      ? `${c.pts.length} spawners inside dark zone ${c.zone.n.replace("zone_0", "")} (${gps(c.zone.x, c.zone.z)})`
      : `${c.pts.length} spawners outside the dark zones, near ${c.near}`;
    cards += `<section class="stage keycard" style="--c:${c.col}"><h3>${sw(c.col)}L${c.lvl} ${c.name} <span class="note">${c.colour}</span></h3><dl class="talos-dl">
      <dt>Cards</dt><dd>${where}</dd>
      <dt>Gate</dt><dd>${c.zone && g ? `${gateName(c.gate)}, ${Math.round(c.dist)} m from the zone (${gps(g.x, g.z)})` : "the one nearest the spawner you loot"}</dd>
      <dt>Doors</dt><dd>${c.doors.length} in the moonrooms${c.lvl === 4 ? ", both into the <b>LTV1 hall</b>" : ""}${c.high ? `; ${c.high} of them sit above the corridor ceiling and look unreachable` : ""}</dd></dl>
      <p>${show("Spawners", [c.k, "dark"], c.pts)} ${
        c.zone && g
          ? show(
              "Gate",
              ["gates", "dark"],
              [
                [c.zone.x, c.zone.z],
                [g.x, g.z],
              ],
            )
          : ""
      } ${show("Rooms and doors", [`u_l${c.lvl}`], c.doors)}</p></section>`;
  }
  cards += `<section class="stage"><h3>Door rules</h3>${bullets([
    "Each arrival room has two button doors; <i>Press button</i> only works from inside the room.",
    "A card opens only doors of its own colour, within reach of the reader; a higher card does not open lower doors. Cards are not used up, a ruined card cannot swipe, lockpicks do not fit.",
    "A swiped door stays unlocked for everyone, also across restarts; anyone can close it again.",
    "Every keycard and button door relocks once the storm is over, no gate is active and nobody is inside. Whoever was inside before that reset and logs back in is moved up to a plume exit.",
    "Taking the LTV1 off its pad relocks both blue doors.",
  ])}</section>`;
  cards += `<section class="stage"><h3>Getting out on foot</h3><p class="why">Walk into the plume beam at the east end of your arrival room (always on). It puts you at one of ${exits[0].pts.length} surface points, not at your gate.</p>${table(
    ["Arrival room", "From gate", "Comes up near", "From the gate"],
    exits.map((e) => [`Room ${e.room}`, e.gate, `${e.near} ${show("Show", ["plumes"], e.pts)}`, `${(e.fromGate / 1000).toFixed(1)} km`]),
  )}<p class="note">A server can change the exit points.</p></section>`;

  // ---------- LTV1 ----------
  const ltv1 = `<p class="lede">The LTV1 "Selene" is a flying transport for a pilot and four passengers. One waits on the pad in the moonrooms' LTV1 hall, behind the two blue Vaporum doors. ${show("Show pad", ["u_l4", "u_ltv1"], [[D.ltv1.x, D.ltv1.z], ...doors(4)])}</p>
    <section class="stage"><h3>Before you go down</h3><p class="why">The craft spawns empty. Everything it needs comes in your pockets, through the portal.</p>${table(
      ["Need", "Why", "Get it"],
      [
        [`${sw(blue.col)}Vaporum keycard (L4)`, "opens the LTV1 hall", `${blue.pts.length} spawners ${show("Show", [blue.k], blue.pts)}`],
        [
          "Sealed Power Cell",
          "no cell, no start; it has no charge to run down",
          `${sealed.length} spawners near ${sealedNear[0]} ${show("Show", ["sealed"], sealed)}`,
        ],
        ["Consolidated Regolith × 3 to 12", "the fuel: no regolith, no start", "<i>Collect regolith</i> with a shovel, anywhere"],
      ],
    )}<p class="note">Only the Sealed Power Cell fits. The Rover Power Cell is a different item.</p></section>
    <section class="stage"><h3>Load and start</h3>${steps([
      "Open the LTV1's inventory: fit the <b>Sealed Power Cell</b> in the <b>Power Cell</b> slot and up to 3 regolith in each of the four <b>Regolith Hopper</b> slots.",
      "Take the pilot seat and start the engine. A spool that dies means a missing or ruined cell, no regolith, or a ruined engine.",
      "The cockpit panel lights up with the engine: altitude, speed, doors, cabin pressure, regolith left, grid position and hull integrity.",
    ])}</section>
    <section class="stage"><h3>Fly</h3><p class="why">Fly-by-wire: let go of the keys and it holds its height and position.</p>${table(
      ["Key", "Does"],
      [
        ["W / S", "forward / back (cruise 20 m/s)"],
        ["A / D", "turn"],
        ["Q / E", "strafe left / right"],
        ["Space / C", "climb / descend (8 m/s)"],
        ["Left Shift", "boost: 45 m/s, climb 14 m/s"],
      ],
    )}<p class="note">Keys can be rebound in the game's controls. Get out below 3 m/s.</p></section>
    <section class="stage"><h3>Fuel</h3><p class="why">One piece of regolith lasts 150 s at a burn rate of 1. Speeding up, climbing and boosting raise the rate; holding a steady speed costs about as much as hovering.</p>${table(
      ["Doing", "One piece", "Full load (12)"],
      [
        ["engine on, on the ground", "12½ min", "2½ h"],
        ["hover or steady cruise", "4 min", "50 min"],
        ["accelerating", "2½ min", "29 min"],
        ["boosting while accelerating", "2 min", "23 min"],
      ],
    )}${bullets([
      "<b>When the last piece burns out the engine stops and the craft falls.</b> Watch the regolith bar and land first.",
      "Removing the cell is blocked while the engine runs; losing it stops the engine.",
      "The piece being burned is lost on a server restart; the pieces in the hoppers are kept.",
    ])}</section>
    <section class="stage"><h3>Cabin</h3>${bullets([
      "With both side doors shut and the engine running, the cabin is pressurized: breathe without your tank, 20 °C.",
      "Infected cannot get in through shut doors. The cargo bay is reached from inside or through an open door.",
    ])}</section>
    <section class="stage"><h3>Leaving the hall</h3>${bullets([
      "Fly straight up through the vertical tunnel above the pad.",
      `Once it has left, both blue doors relock and a new LTV1 spawns when the pad is clear, nobody is within 38 m and fewer than ${D.ltv1.max} exist.`,
      "A wrecked LTV1 on the pad is removed. One left elsewhere lasts 24 h by default.",
    ])}</section>`;

  // ---------- Crash sites ----------
  let term = `<p class="lede">Lander wrecks (USSR, USSR crashed, NASA) spawn as server events, mostly at ${D.sites.length} listed sites. A terminal tells you whether one is live near it. Each listed site has its own fixed screen: type the two large numbers under <b>CONTACT</b>.</p>
    <form id="decode" class="row"><input id="fa" class="talos-input talos-input--sm" inputmode="decimal" placeholder="0.27" aria-label="First number"><input id="fb" class="talos-input talos-input--sm" inputmode="decimal" placeholder="0.66" aria-label="Second number"><button class="talos-button talos-button--sm">Find</button></form><div id="decr" class="note"></div>
    ${bullets([
      `Visit a <b>crash-locator terminal</b> (${n("terminal")}). Within 300 m it shows the nearest live wreck up to 1500 m away, refreshed every 2 s. ${show("Show", ["terminal"], pts("terminal"))}`,
      "Dashes (POSITION UNRESOLVED) mean a wreck more than 75 m from every listed site; NO PERSISTENT RETURN means nothing within 1500 m.",
    ])}
    <h3>Site screens</h3><div class="thumbs">`;
  for (const s of D.sites)
    term += `<figure data-x="${s.x}" data-z="${s.z}"><img src="${s.img}" alt="Terminal screen for crash ${s.n}: ${s.screen.join(" ")}" loading="lazy" width="256" height="512"><figcaption>${s.n}: <b>${s.screen.map((v: number) => v.toFixed(2)).join(" ")}</b></figcaption></figure>`;
  term += `</div><h3>Terminals</h3><table class="k talos-table talos-table--dense">`;
  D.terms.forEach(
    (t, i) =>
      (term += `<tr data-x="${t.x}" data-z="${t.z}"><td>T${i + 1} · ${gps(t.x, t.z)}</td><td>${t.sites.length ? t.sites.join(", ") : '<span class="note">no listed site in range</span>'}</td></tr>`),
  );
  term += `</table><p class="note">The screen numbers are roughly x/10240 and (10240 − z)/10240, but the second reads up to 0.02 high.</p>`;

  // ---------- About ----------
  const about = `<h3>What this is</h3><p>An interactive map and guide for <b>The Moon</b>, a DayZ terrain mod by BATTLESQUATCH (Steam Workshop 3853328683). Everything is read from the mod's client files, build of 2026-12-09: moon.wrp (objects, elevation), the world and item configs, the moonrooms segment models (floor plan) and the scripts for life support, habs and the electrolyzer, food, regolith, the dust storm, Moonfall, portal gates, keycard doors, room resets, plume exits, crash terminals, the rover and the LTV1.</p>
    <h3>Not in the client</h3><p>Loot tables (what spawners drop), player and vehicle spawns, spawn rates and live wreck positions. Those live in the server mission. Timings and amounts quoted here are the mod's defaults; a server can change gravity, Moonfall, the dust storm and the plume exits.</p>
    <h3>Coordinates</h3><p>Positions read like the in-game GPS: <b>XXX ZZZ</b> in 100 m cells, first number from the west, second from the north. Type a reading in the search box to jump to its cell. Click the map for the reading (copied to the clipboard), altitude and what is nearby.</p>
    <h3>Keys</h3><p><kbd class="talos-kbd">G</kbd> guide · <kbd class="talos-kbd">L</kbd> layers · <kbd class="talos-kbd">U</kbd> underground · <kbd class="talos-kbd">C</kbd> colour · <kbd class="talos-kbd">/</kbd> search · <kbd class="talos-kbd">Esc</kbd> close</p>`;

  return { quest, kit, cards, ltv1, term, about };
}

/** Questions and answers for the FAQ structured data; each answer is text the guide shows. */
export function faq(D: MoonData) {
  return [
    [
      "What do I need to fly the LTV1 Selene on The Moon?",
      "The LTV1 spawns empty. Bring a Vaporum (L4, blue) keycard to open the LTV1 hall, a Sealed Power Cell for the Power Cell slot, and 3 to 12 pieces of Consolidated Regolith for the four Regolith Hoppers. Without the cell or the regolith the engine spools and fails.",
    ],
    [
      "How do I get regolith on The Moon?",
      "Use Collect regolith with any digging tool, such as a shovel, on any ground. It drops Consolidated Regolith, the only regolith item: fuel for the electrolyzer and the LTV1.",
    ],
    [
      "How long does the LTV1 fuel last?",
      "One piece of Consolidated Regolith lasts about 4 minutes of hover or steady cruise, so a full load of 12 lasts about 50 minutes. Accelerating and boosting burn it up to twice as fast. When it runs out in the air the engine stops and the craft falls.",
    ],
    [
      "How do I get into the underground complex (moonrooms) on The Moon?",
      "Wait at a portal gate for the dust storm, which comes once per restart 2 to 3 hours after start. When the storm front passes over the gate it spins up for 1 minute and then teleports for 2 minutes: walk into the beam from the front and you land in that gate's arrival room.",
    ],
    [
      "Where are the keycards on The Moon DayZ map?",
      D.cards
        .map(
          (c) =>
            `${c.name} (L${c.lvl}, ${c.colour}): ${c.zone ? `dark zone ${c.zone.n.replace("zone_0", "")} at ${gps(c.zone.x, c.zone.z)}` : `outside the dark zones, near ${c.near}`}.`,
        )
        .join(" "),
    ],
    [
      "How do I refill oxygen on The Moon?",
      `Fill an oxygen canister at one of the ${D.cats.oxygen.pts.length} oxygen stations, then use it to refill the pack on your back. A pack holds 1200 O2 and drains 1 per second, about 20 minutes. A burning electrolyzer in a pressurizable hab gives you air without the tank.`,
    ],
    [
      "What do the crash terminal numbers mean?",
      "Each listed crash site has a fixed terminal screen with two numbers under CONTACT. Enter them on the map to find the site. Dashes mean the wreck is more than 75 m from every listed site, NO PERSISTENT RETURN means nothing within 1500 m.",
    ],
  ];
}
