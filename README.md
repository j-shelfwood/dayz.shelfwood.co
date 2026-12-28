# dayz.shelfwood.co

DayZ guides, maps and item data, read from the game and mod files: Deer Isle (guide and maps, and a 3D view on this Mac only), The Moon
(interactive map) and Nasdara (the Bunker Morse app). A static Astro site. Coolify builds the `Dockerfile` on every push
to `main` and nginx serves it (`deploy/nginx.conf`); the retired host `moon.shelfwood.co` 301s to `/moon/`.

```bash
bun install
bun run dev        # or: bun run build && bun run preview (http://localhost:4321)
bun run check      # formatting, and types of the site, the tests and the TypeScript tools
bun run test       # builds the site as it goes live and with the 3D view, and follows every link
bun run format
```

## Where things are

- `src/site.ts`: the maps in the switcher, the tabs and sections of Deer Isle, and the items that have a picture. The
  bar (`components/Bar.astro`) is on every page, also on the full-screen maps.
- `src/content/deerisle/**.mdx`: the guide. Frontmatter says in which section and group a page stands, and which picture
  its card shows. Components in the text: `Step` (one quest step), `Scene` (picture that opens the 3D view), `Items`,
  `WorldMap` (satellite map with pins, world x, z in metres) and `GearTable`.
- `src/data/`: what pages share. `quest.ts` holds every step: text, place, route and items. The guide, the quest strip
  and the 3D view all read it, and a step's `id` is its address in both (`#skull-staff`).
- `src/viewer/`: the 3D view (`/deerisle/3d/`). `main.ts` starts it and listens to the visitor; `viewer.ts` plays the
  steps. A step puts a stop (`stops.ts`: a runner on a `route.ts`, or a place to circle) in a `place.ts`, which is built
  from the scene files with `batch.ts`, `shapes.ts`, `plants.ts`, `terrain.ts` and `materials/`. `cameras.ts` moves the
  camera, `hud.ts` holds all text and buttons, and `recorder.ts` is the handle the checks and clips use (`window.film`).
  Its geometry goes in `public/scenes/`, which is not in this public repo because it holds decoded game models. Without
  those files the site builds without the 3D page and without links to it (`HAS_3D`), which is how it runs live
  (`WITHOUT_3D=1 bun run build` does the same here). They are written by `tools/build-scenes.ts` in
  `~/Projects/dayz/deerisle-3d`, which also describes the routes and the viewer's checks.
- `src/maps/`: the single-purpose maps, one client per map over `data/<map>.json`, which `deerisle/tools/<map>/` writes,
  and `world-map.ts` for the maps inside guide pages. `leaflet.ts` and `izurvive.ts` are the two map bases.
- `src/moon/`: The Moon. `main.ts` puts the `layers/` together; `layers.ts` knows which are on. `data.json` is written by
  `moon/tools/build-map.ts`; `guide.ts` holds the guide text.
- `src/styles/`: `site.css` lists one file per subject. Leaflet's styles are in a layer of their own, so ours always win.
- `src/assets/scenes/`: pictures. The places are photographs of the 3D view, `map-*` are screenshots of the maps.
- `public/assets/items/<class>.webp`: renders of items with their mod textures (`deerisle/tools/items/`).

Pages move into each other with the browser's own view transitions between documents, so every page loads fresh and the
maps need no clean-up code. A card's picture grows into the page it opens when both carry the same `morph` name.

## Data tools

- `tools/`: what every world uses: unpacking (`unpbo.py`), configs (`derap.ts`, `dayz-config.ts`), textures (`paa.py`),
  placed objects (`parse-wrp.ts`) and tiles (`make-tiles.py`).
- `deerisle/tools/`, `deerisle/data/`: Deer Isle 6.1 Experimental. The generators read the mod and mission files from the
  datamine workdirs under `~/Projects/dayz/` (`deerisle/tools/workdirs.ts`), which stay out of the repo.
  `deerisle/tools/gear/extract.ts` writes the gear stats.
- `moon/`: The Moon (BATTLESQUATCH, Steam Workshop 3853328683). `moon/tools/` holds the extractors; run them from `moon/`
  (`cd moon && bun tools/build-map.ts`). The @Moon PBOs unpacked into `moon/raw/`, `moon/unpacked/` and `moon/cfg/` stay
  out of the repo. Building footprints: `python3 -I tools/p3d-bbox.py objects.tsv raw bbox.tsv` then
  `bun tools/build-buildings.ts`. Moonrooms floor plan: `python3 -I ../tools/unpbo.py raw/moonrooms.pbo <dir>` then
  `uv run --with pillow python3 -I tools/complex-plan.py <dir> ../public/moon/complex.png ../public/moon/complex.json`.
- Satellite tiles in `public/tiles/<world>/`: `deerisle/tools/map/stitch.py <data.pbo layers dir> <full.png>` then
  `tools/make-tiles.py <full.png> public/tiles/deerisle 80`. `public/tiles/deerisle-structures/` draws the current 6.1
  objects over the older satellite (`deerisle/tools/overlay/README.md`).

The interface is black and white talos-ui; colour comes from the pictures and from game semantics (keycards, loot tiers,
the amber of a route).
