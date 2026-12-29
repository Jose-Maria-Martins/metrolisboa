# How it works

```
Metro's API  <-  one Durable Object  ->  /api/live  ->  every browser
              about every 10 s, shared     one WebSocket per visit
```

Metro's API returns the next three trains for every platform in one call. The Worker makes that call at most about once every 10 seconds, only while someone is watching, and sends the answer to everyone. The last answer lives only in memory.

Each visit opens one WebSocket, so it costs one request however long it lasts. Page files are free on Cloudflare. A hidden tab disconnects. A browser that can't open a WebSocket asks `/api/live` with a normal request instead, at most every 30 seconds or so. One address can hold 200 connections, and only this site's own pages can open them.

If you move the site to another domain, change the `wss://` address in `public/_headers`, because older Safari versions need it spelled out.

The browser gets a list of upcoming stops per train and works out where each train should be right now. If the data is more than 2 minutes old, it uses the timetable in `public/data.js`. Each line decides for itself: one that Metro stops listing, without a notice, follows the timetable while the others stay live.

Carris buses and trams come through the same Durable Object and the same WebSocket. A page sends `carris` when it can show them (zoomed in, Layers open or a vehicle selected) and `metro` when it no longer can. While anyone wants them, the Worker reads Carris's vehicle positions, at most about once every 10 seconds for everyone, and sends them only to those pages. The metro never waits for Carris. Only vehicles that report a position are drawn, where they last reported: there are no timetable buses.

## Files

- `src/worker.js`: serves `/api/live` and talks to Metro.
- `src/feed.js`: turns Metro's arrival boards into upcoming stops per train. Tested by `test/feed.test.mjs`.
- `src/carris.js`: reads Carris's vehicle positions (GTFS-realtime). Tested by `test/carris.test.mjs`.
- `public/carris.json`: stop names and where each Carris route goes, built by `tools/carris.mjs`.
- `public/app.js`: map, train positions, ride camera, panels and all the text in both languages.
- `public/trains.js`: the 3D trains, drawn on the GPU as one MapLibre custom layer. It needs WebGL 2. Without it (iOS 14 and older) the map shows train pins only. Buses and trams are drawn by the same layer.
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

`npx wrangler preview` makes a copy of the site with its own address. It has no Metro keys, so there the metro follows the timetable.

## Refresh the timetable

The timetable in `public/data.js` is valid to 31 July 2027. To rebuild it:

1. Download the latest Metro de Lisboa GTFS from https://mobilitydatabase.org/feeds/gtfs/tld-716 and unzip it.
2. Get the track geometry from Overpass:
   `[out:json];rel["route"="subway"](38.65,-9.30,38.80,-9.05);out body;>;out skel qt;`
3. Run `python tools/build.py <gtfs_dir> <osm.json> public/data.js`.

`build.py` keeps only service IDs starting with `I2_21092026`. A new timetable period will use a new prefix, so update that filter. Add the coming public holidays to `HOLIDAYS` in the same file: Metro's file lists them only shortly before, and they run on weekend service.

## Refresh the Carris names

Download https://gateway.carris.pt/gateway/gtfs/api/v2.8/GTFS, unzip it and run `node tools/carris.mjs <gtfs_dir> public/carris.json`.
