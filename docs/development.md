# How it works

```
Metro's API  <-  one Durable Object  ->  /api/live  ->  every browser
              about every 10 s, shared     one WebSocket per visit
```

Metro's API returns the next three trains for every platform in one call. The Worker makes that call at most about once every 10 seconds, only while someone is watching, and sends the answer to everyone. The last answer lives only in memory.

Each visit opens one WebSocket, so it costs one request however long it lasts. Page files are free on Cloudflare. A hidden tab disconnects. A browser that can't open a WebSocket asks `/api/live` with a normal request instead, at most every 30 seconds or so. One address can hold 200 connections, and only this site's own pages can open them.

If you move the site to another domain, change the `wss://` address in `public/_headers`, because older Safari versions need it spelled out.

The browser gets a list of upcoming stops per train and works out where each train should be right now. If the data is more than 2 minutes old, it uses the timetable in `public/data.js`. Each line decides for itself: one that Metro stops listing, without a notice, follows the timetable while the others stay live.

## Files

- `src/worker.js`: serves `/api/live` and talks to Metro.
- `src/feed.js`: turns Metro's arrival boards into upcoming stops per train. Tested by `test/feed.test.mjs`.
- `public/app.js`: map, train positions, ride camera, panels and all the text in both languages.
- `public/trains.js`: the 3D trains, drawn on the GPU as one MapLibre custom layer. It needs WebGL 2. Without it (iOS 14 and older) the map shows train pins only.
- `public/data.js`: tracks, stations and timetable, built by `tools/build.py`.
- `public/llms.txt`, `public/robots.txt` and `public/sitemap.xml`: what AI tools and search engines read.
- `public/pt.html`: the Portuguese page at `/pt`, made from `index.html`. After changing `index.html`, run `node tools/pt.mjs`.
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

A feed can hold more than one timetable period, and each service ID starts with its own, such as `I2_21092026`. If there are several, `build.py` lists them with their dates and stops: run it again with the one you want at the end of the command.

When the timetable has ended, the map keeps using it for lines without live data and says so next to the times. 1 January always gets the weekend timetable.
