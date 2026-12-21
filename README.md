# Subterrâneo

Every Lisbon metro train on a 3D map. Trains are placed by the official timetable (GTFS), not live tracking.

## Run

Serve the `public/` folder:

```
python -m http.server 8765 --directory public
```

The map needs internet access (tiles from OpenFreeMap). MapLibre is self-hosted in `public/vendor/`. Deploys as static assets via `wrangler.jsonc` (Cloudflare Workers).

## Files

- `public/app.js`: map, timetable positions, ride camera and panels.
- `public/trains.js`: the 3D trains, drawn on the GPU as one MapLibre custom layer.
- `public/style.json`: a trimmed OpenFreeMap style. To rebuild it, download https://tiles.openfreemap.org/styles/positron and run `node tools/style.js positron.json public/style.json`.

Every push to `main` deploys to Cloudflare.

## Refresh the data

The timetable in `public/data.js` is valid to 31 Dec 2026. To rebuild it:

1. Download the latest Metro de Lisboa GTFS from https://mobilitydatabase.org/feeds/gtfs/tld-716 and unzip it.
2. Get the track geometry from Overpass:
   `[out:json];rel["route"="subway"](38.65,-9.30,38.80,-9.05);out body;>;out skel qt;`
3. Run `python tools/build.py <gtfs_dir> <osm.json> public/data.js`.

`build.py` keeps only service IDs starting with `I2_21092026`. A new timetable period will use a new prefix, so update that filter.
