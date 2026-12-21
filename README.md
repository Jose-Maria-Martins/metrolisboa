# Metropolitano

Every Lisbon metro train on a 3D map. Trains are placed from Metro de Lisboa's live arrival times. If those are missing, the map falls back to the official timetable (GTFS).

## Run

Serve the `public/` folder:

```
python -m http.server 8765 --directory public
```

The map needs internet access (tiles from OpenFreeMap). MapLibre is self-hosted in `public/vendor/`. A plain file server has no live data, so the map runs on the timetable.

## Files

- `src/worker.js`: serves `/api/live`. One Durable Object calls Metro about every 10 seconds while someone is watching, however many people that is.
- `src/feed.js`: turns Metro's arrival boards into upcoming stops per train. Test it with `node --test`.
- `public/app.js`: map, train positions, ride camera and panels.
- `public/trains.js`: the 3D trains, drawn on the GPU as one MapLibre custom layer.
- `public/style.json`: a trimmed OpenFreeMap style. To rebuild it, download https://tiles.openfreemap.org/styles/positron and run `node tools/style.js positron.json public/style.json`.

Every push to `main` deploys to Cloudflare.

## Live data

Uses the [EstadoServicoML API](https://api.metrolisboa.pt/store/) (CC BY 4.0). The Worker needs two secrets, set with `npx wrangler secret put <name>` and never committed: `METRO_CONSUMER_KEY` and `METRO_CONSUMER_SECRET`.

## Refresh the data

The timetable in `public/data.js` is valid to 31 Dec 2026. To rebuild it:

1. Download the latest Metro de Lisboa GTFS from https://mobilitydatabase.org/feeds/gtfs/tld-716 and unzip it.
2. Get the track geometry from Overpass:
   `[out:json];rel["route"="subway"](38.65,-9.30,38.80,-9.05);out body;>;out skel qt;`
3. Run `python tools/build.py <gtfs_dir> <osm.json> public/data.js`.

`build.py` keeps only service IDs starting with `I2_21092026`. A new timetable period will use a new prefix, so update that filter.
