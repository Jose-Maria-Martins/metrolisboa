# How it works

```
Metro's API  <-  one Durable Object  ->  /api/live  ->  every browser
              about every 10 s, shared     one WebSocket per visit
```

Metro's API returns the next three trains for every platform in one call. The Worker makes that call at most about once every 10 seconds, only while someone is watching, and sends the answer to everyone. The last answer lives only in memory. While someone waits for notifications it also asks once a minute during service hours, with nobody on the page.

Each visit opens one WebSocket, so it costs one request however long it lasts. Page files are free on Cloudflare. A hidden tab disconnects. A browser that can't open a WebSocket asks `/api/live` with a normal request instead, at most every 30 seconds or so. One address can hold 200 connections, and only this site's own pages can open them.

If you move the site to another domain, change the `wss://` address in `public/_headers`, because older Safari versions need it spelled out.

The browser gets a list of upcoming stops per train and works out where each train should be right now. If the data is more than 2 minutes old, it uses the timetable in `public/data.js`. Each line decides for itself: one that Metro stops listing, without a notice, follows the timetable while the others stay live.

## Notifications

`public/notify.js` asks for the permission, registers `public/sw.js` and tells `/api/push` which lines and trips the visitor wants. The Durable Object keeps that and a VAPID key it makes the first time it is needed, so there is nothing to set up. An alarm looks once a minute at what changed on each line and which trips are due, and `src/push.js` encrypts and sends the messages itself, with no packages. An address the browser has given up is removed. iPhones only allow this for a page added to the home screen, which needs `public/manifest.webmanifest`.

On Cloudflare's free plan one run can make 50 requests to other sites, so many people at once need the paid plan.

## Files

- `src/worker.js`: serves `/api/live` and `/api/push`, and talks to Metro.
- `src/feed.js`: turns Metro's arrival boards into upcoming stops per train. Tested by `test/feed.test.mjs`.
- `src/push.js`: notifications: what is news on a line, which trips are due, and the encryption (RFC 8291 and 8292). Tested by `test/push.test.mjs`.
- `public/notify.js` and `public/sw.js`: notifications in the browser, and the favourite trips.
- `public/routes.js`: the way from one station to another. Used by the page and by `src/push.js`.
- `public/app.js`: map, train positions, ride camera, panels, the card of the train being followed and all the text in both languages.
- `public/app.css`: the look of the page, light and dark.
- `public/sheet.js`: the bottom sheet on phones: its four stops, dragging and flicks.
- `public/alerts.js`: turns Metro's notices (`lines` in the live data) into the kind of problem, its cause and the closed stretch. The phrases come from [disturbancesmlx](https://github.com/underlx/disturbancesmlx). Tested in `test/alerts.test.mjs`.
- `public/symbols.js`: the symbols of the four lines (gull, sunflower, caravel, compass rose) as vectors, used with `<use href="#sym-A">`. They belong to Metropolitano de Lisboa.
- `public/mapstyle.js`: the colours of the map, light and dark, and the terrain map. Heights come from the [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS, and load only when someone picks Terrain.
- `public/scene.js`: sunset, night, snow and rain: lit windows, the sky and what falls. "By the hour" works out where the sun is over Lisbon. Tested by `test/scene.test.mjs`.
- `public/tour.js`: Explore, the shots the map shows by itself.
- `public/music.js`: three quiet tunes, made in the browser as they play. No recordings.
- `public/feel.js`: the light buzz of a tap on phones and the small movements of the icons.
- `public/bridges.js`: the viaducts where two lines cross, so trains never run through each other. `OVER` says which line is on top. Tested by `test/bridges.test.mjs`.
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

Every push to `main` deploys to Cloudflare. The Worker needs two secrets, set with `npx wrangler secret put <name>` and never committed: `METRO_CONSUMER_KEY` and `METRO_CONSUMER_SECRET`. A third one is optional: `CALENDAS_API_KEY`, a free key from https://calendas.pt, tells the site about public holidays, which run on the weekend timetable.

To run it on your own server, with Docker or Coolify, see [docker.md](docker.md).

## Refresh the timetable

The timetable in `public/data.js` is valid to 31 July 2027. To rebuild it:

1. Download the latest Metro de Lisboa GTFS from https://www.metrolisboa.pt/google_transit/googleTransit.zip (or https://mobilitydatabase.org/feeds/gtfs/tld-716) and unzip it.
2. Get the track geometry from Overpass:
   `[out:json];rel["route"="subway"](38.65,-9.30,38.80,-9.05);out body;>;out skel qt;`
3. Run `python tools/build.py <gtfs_dir> <osm.json> public/data.js`.

`build.py` keeps only service IDs starting with `I2_21092026`. A new timetable period will use a new prefix, so update that filter. Add the coming public holidays to `HOLIDAYS` in the same file: Metro's file lists them only shortly before, and they run on weekend service. They are what the site falls back on when it can't ask calendas.pt (`src/holidays.js`).
