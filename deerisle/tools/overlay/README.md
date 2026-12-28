# Deer Isle 6.1 structures overlay

Transparent Leaflet tiles that draw every placed structure of the current Deer Isle terrain (deerisle.wrp, 6.1) as a
rotated footprint (fill rgb 245,245,240 at alpha 90/255, 1 px outline at alpha 220/255), to lay over the satellite
tiles of dayz.shelfwood.co, whose satellite layer is older than the placed objects.

Tile scheme: identical to `tools/make-tiles.py` (L.CRS.Simple, lat = z, lng = x, zoomOffset 6),
but PNG: `tiles/{z}/{x}/{y}.png`, file zoom 3..6 (Leaflet zoom -3..0). Every tile exists, empty ones included.

```js
L.tileLayer('/tiles/deerisle-structures/{z}/{x}/{y}.png', { zoomOffset: 6, minZoom: -3, maxNativeZoom: 0, tileSize: 256 })
```

After a rebuild, copy `tiles/` to `public/tiles/deerisle-structures/`.

## Inputs

- `../deerisle-map/world/deerisle.wrp` (world.pbo of mod 1750506510)
- Model bounding boxes, read over SFTP from the PBOs on tesseract (vanilla `DayZ/Addons/structures_*.pbo`,
  `DayZ/sakhal/Addons/structures_sakhal.pbo`, the mod's `Addons/*.pbo`), ranged reads only, nothing copied whole
- `../deerisle-map/satellite_full.png` for the checks

## Commands (from `~/Projects/dayz/deerisle-overlay`, which holds `work/` and `tiles/`)

```sh
R=~/Projects/dayz.shelfwood.co; T=$R/deerisle/tools/overlay
bun $R/tools/parse-wrp.ts ../deerisle-map/world/deerisle.wrp 16384 work/objects-rot.tsv
# structure models: dz\structures* (no furniture, signs), deerisle\objects\* (no vegetation, rocks, water, props), tk\buildings, tk\misc, arma2_props, jmc_eg
awk -F'\t' 'NR>1{m=tolower($2); if (m ~ /^dz\\structures/ && m !~ /\\furniture\\|\\signs\\/) c[m]++; else if (m ~ /^deerisle\\objects\\/ && m !~ /\\(snowvegetation|rocks|fiberplant|water|skeleton|militarycases|stagsupplycrates)\\/) c[m]++; else if (m ~ /^(tk\\buildings|tk\\misc|tk\\cave|arma2_props|jmc_eg)/) c[m]++} END{for(k in c)print c[k]"\t"k}' work/objects-rot.tsv | sort -rn > work/models.tsv
uv run --with paramiko python3 -I $T/p3d-bbox-remote.py work/models.tsv work/bbox.tsv
python3 -I $T/footprints.py work/objects-rot.tsv work/models.tsv work/bbox.tsv work/footprints.tsv
uv run --with pillow python3 -I $T/make-overlay-tiles.py work/footprints.tsv tiles 3 6
```

Checks:

```sh
uv run --with pillow python3 -I $T/check-crops.py ../deerisle-map/satellite_full.png tiles checks/1-tisy-launchcontrol.jpg 12100.7 15238 200
uv run --with pillow --with numpy python3 -I $T/find-new.py work/footprints.tsv ../deerisle-map/satellite_full.png 40
uv run --with pillow python3 -I $T/new-spots-sheet.py ../deerisle-map/satellite_full.png tiles checks/4-new-spots.jpg 4800,7104 6080,14656
```

## What is left out

`footprints.py` skips road decals, footprints under 2 m², the interior sets of underground locations
(subway, sewer, basement, dungeons, caves, science lab, iceland facility, Livonia underground), rock and ice terrain
pieces, and any other object whose top lies more than 3 m below the lowest ground clutter within 30 m.
