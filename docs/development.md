# How it works

```
Metro's API  <-  one Durable Object  <-  /api/live  <-  every browser
              about every 10 s, shared          every 12 s
```

Metro's API returns the next three trains for every platform in one call. The Worker makes that call at most about once every 10 seconds, only while someone is watching, and shares the answer with everyone. Nothing is stored: the last answer lives in memory.

The browser gets a list of upcoming stops per train and works out where each train should be right now. If the data is more than 2 minutes old, it uses the timetable in `public/data.js`.

## Files

- `src/worker.js`: serves `/api/live` and talks to Metro.
- `src/feed.js`: turns Metro's arrival boards into upcoming stops per train. Tested by `test/feed.test.mjs`.
- `public/app.js`: map, train positions, ride camera, panels and all the text in both languages.
- `public/trains.js`: the 3D trains, drawn on the GPU as one MapLibre custom layer. It needs WebGL 2. Without it (iOS 14 and older) the map shows train pins only.
- `public/data.js`: tracks, stations and timetable, built by `tools/build.py`.
- `public/style.json`: a trimmed OpenFreeMap style. To rebuild it, download https://tiles.openfreemap.org/styles/positron and run `node tools/style.js positron.json public/style.json`.
- `public/vendor/`: MapLibre and the Inter font, served from the site itself.

## Run it

Timetable only:

```
python -m http.server 8765 --directory public
```

With live trains, using your own [Metro API](https://api.metrolisboa.pt/store/) keys in `.dev.vars`: `npx wrangler dev`. [CONTRIBUTING.md](../CONTRIBUTING.md) shows the file. Tests: `node --test`.

## Deploy

Every push to `main` deploys to Cloudflare. The Worker needs two secrets, set with `npx wrangler secret put <name>` and never committed: `METRO_CONSUMER_KEY` and `METRO_CONSUMER_SECRET`.

## Refresh the timetable

The timetable in `public/data.js` is valid to 31 Dec 2026. To rebuild it:

1. Download the latest Metro de Lisboa GTFS from https://mobilitydatabase.org/feeds/gtfs/tld-716 and unzip it.
2. Get the track geometry from Overpass:
   `[out:json];rel["route"="subway"](38.65,-9.30,38.80,-9.05);out body;>;out skel qt;`
3. Run `python tools/build.py <gtfs_dir> <osm.json> public/data.js`.

`build.py` keeps only service IDs starting with `I2_21092026`. A new timetable period will use a new prefix, so update that filter.
