# dayz.shelfwood.co

DayZ guides, maps and item data, read from the mod files: a hub, the Deer Isle wiki and The Moon interactive map.
The site is static: `public/` is committed as built, and the `Dockerfile` serves it with nginx (Coolify, deploys on
push to `main`). The retired host `moon.shelfwood.co` 301s to `/moon/` (`deploy/nginx.conf`).

## Layout

- `site/`: the shared build. `bun site/build.ts` writes the hub (`site/content/index.md`), every section's wiki pages
  (`<section>/content/**.md`), every section's standalone maps (`<section>/maps/*.html`, copied to
  `/<section>/maps/<name>/`) and `public/sitemap.xml`. `site/layout.ts` is the page shell and `site/style.css` the site
  layer over talos-ui. A page is markdown with frontmatter (`title`, `description`, `group`, `order`); a line
  `<!-- generate:name -->` is replaced by the HTML from `<section>/generate/name.ts` (data-driven tables).
- `deerisle/`: Deer Isle 6.1 Experimental. `content/` holds the wiki pages. `maps/` holds the built map pages.
  `tools/<map>/` holds each map's generator and template; the generators read the mod and mission files from the local
  datamine workdirs under `~/Projects/dayz/`, which stay out of the repo.
- `moon/`: The Moon (BATTLESQUATCH, Steam Workshop 3853328683). `moon/tools/` holds the extractors and the map build;
  run them from `moon/` (`cd moon && bun tools/build-map.ts` writes `public/moon/index.html`). The @Moon PBOs unpacked
  into `moon/raw/`, `moon/unpacked/` and `moon/cfg/` stay out of the repo. Building footprints:
  `python3 -I tools/p3d-bbox.py objects.tsv raw bbox.tsv` then `bun tools/build-buildings.ts`. Moonrooms floor plan:
  `python3 -I tools/unpbo.py raw/moonrooms.pbo <dir>` then
  `uv run --with pillow python3 -I tools/complex-plan.py <dir> ../public/moon/complex.png ../public/moon/complex.json`.
- Embedded maps: a `<!-- map deerisle ... -->` block in a page (syntax in `site/map.ts`: `view`, `pin`, `area`,
  `route`, `height`) becomes an interactive Leaflet map on the world's own satellite tiles in `public/tiles/<world>/`
  (client `public/assets/embed-map.js`). Deer Isle tiles: `deerisle/tools/map/stitch.py <data.pbo layers dir> <full.png>`
  then `tools/make-tiles.py <full.png> public/tiles/deerisle 80`. `tools/` holds what both maps share (`paa.py`, `make-tiles.py`).
- Map layer `public/tiles/deerisle-structures/`: footprints of the current 6.1 terrain objects over the older satellite
  (built by `deerisle/tools/overlay/`, see its README). Item thumbnails `public/assets/items/<class>.webp`: renders of
  each item's 3D model with its mod textures (`deerisle/tools/items/`); the gear tables pick them up by class name.
- `public/vendor/talos-ui/<version>/`: talos-ui (`@j_shelfwood/talos-ui`) vendored at a pinned version (the CSS
  modules plus the Oxanium fonts, copied from the npm tarball), shared by every page.

## Build and preview

```bash
bun install
bun site/build.ts                    # hub + Deer Isle
(cd moon && bun tools/build-map.ts)  # The Moon, only after re-mining
```

Locally the repo is served by Valet at http://dayz.shelfwood.co.test.

The UI is monochrome talos-ui; hue is reserved for game semantics (keycard levels, loot tiers). Map pages hotlink
satellite tiles from iZurvive (Deer Isle) or ship their own (The Moon).
