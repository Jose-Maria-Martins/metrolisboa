# How it works

```
Metro's API  <-  one Durable Object  ->  /api/live  ->  every browser
              about every 10 s, shared     one WebSocket per visit
```

Metro's API returns the next three trains for every platform in one call. The Worker makes that call at most about once every 10 seconds, only while someone is watching, and sends the answer to everyone. The last answer lives only in memory. While someone waits for notifications it also asks once a minute during service hours, with nobody on the page.

Each visit opens one WebSocket, so it costs one request however long it lasts. Page files are free on Cloudflare. A hidden tab disconnects. A browser that can't open a WebSocket asks `/api/live` with a normal request instead, at most every 30 seconds or so. One address can hold 200 connections, and only this site's own pages can open them.

If you move the site to another domain, change the `wss://` address in `public/_headers`, because older Safari versions need it spelled out.

The browser gets a list of upcoming stops per train and works out where each train should be right now. If the data is more than 2 minutes old, it uses the timetable in `public/data.js`. Each line decides for itself: one that Metro stops listing, without a notice, follows the timetable while the others stay live.

## Carris, Carris Metropolitana and Gira

They are all on, with everything they show, until a visitor takes something off in Map and settings, under Transport. That choice is kept in the browser (`around` and `around-off`), and nothing is downloaded for one that is off, except the list of Gira stations when a metro station is opened.

A second Durable Object, `Around`, asks for the positions of the vehicles about every 15 seconds for everyone, and only for the sources somebody has on. It sends each visitor only the ones around the metro, with six fields each, through a WebSocket of its own (`/api/around?on=carris,cm`). If a source fails, the last answer stays for a minute and then the page says there is no data. The metro never waits for any of this.

At a metro station:

- **Carris** publishes no live arrivals, so its rows are only ever the timetable, and say so.
- **Carris Metropolitana** has an estimate for some buses (`/api/around/stops?at=CG`, kept 25 seconds for everyone). Those rows have the live dot, and the others say timetable.
- **Gira** shows the nearest station and how far it is in a straight line. Where the free bikes are known (below), it also says how many are there.

Up close (zoom 15.6) the vehicles are 3D models with their number above, and tapping one opens its page: the next stops, and a button to follow it.

- A bus is drawn along its line, from where it was drawn to where it was last seen, for as long as passed between the two reports (15 to 30 seconds). It is always a little behind, never ahead of what is known. Away from its line it goes straight from one point to the other.
- It never jumps (`aim()` and `spot()` in `public/around.js`). One that has fallen behind goes faster, up to 126 km/h, and only one more than 1.5 km away fades in at the new place. From afar the dots move in the same way.
- Lines often pass twice in the same street. The stop a bus says it is going to, and where it was before, tell which time it is (`place()` in `public/around.js`).
- The minutes to each stop are our estimate: from the last position, at the speed of the timetable. The page says so.
- The lines are in `public/around/ways-carris.json` and `ways-cm.json`, asked for only up close or when a bus is opened. The distances in the timetable of Carris Metropolitana drift by up to 350 m, so `tools/around.mjs` puts each stop at the nearest point of the line.

### Notices

Alerts has a part for each one that is on. Carris Metropolitana publishes its own (`/alerts`): `/api/around/notices` asks for them at most every 5 minutes for everyone, and gives those of the lines near the metro, for now and the next two days. Carris has them on its site only, and its terms don't allow copying them, so there is a link. Gira has none; where its live data is on, the page lists the stations out of service.

### Free bikes

Everyone gets the stations of EMEL's open data, in `public/around/gira.json`: where they are, their hours and how many docks they have. Nobody is asked for more, and the page says nothing about free bikes.

The free bikes are not open data. A site that sets the secret `GIRA_KEY` reads them from the database of the Gira app (Firestore, run by VAIMOO). It is off by default. It may stop working, or EMEL may ask for it to stop.

With the key, `Around` asks once a minute for everyone, only while somebody has Gira on, and only for the stations: never bikes, trips or people. A visitor gets `{ now, of: 'gira', v: { station: [bikes, free docks, electric bikes or null, unix seconds, out of use, name, lon, lat, docks] } }`. Stations missing from EMEL's list show too, without opening hours.

Neither Carris nor Carris Metropolitana says under which licence its data may be used, or how often it may be asked for.

Positions, stops and timetables come from:

- https://gateway.carris.pt/gateway/gtfs/api/v2.8/GTFS and `/realtime/vehiclepositions` (GTFS Realtime, seconds, no direction to point at)
- https://api.carrismetropolitana.pt/v2 (`/vehicles`, in milliseconds, `/arrivals/by_stop/:id`, `/alerts`, `/stops` and `/gtfs`). Its timetable writes some stops as 360363 and the rest of the API as 060363.
- https://dados.emel.pt (Gira stations, CC BY-SA 4.0)
- the city's [cycle network](https://geodados-cml.hub.arcgis.com) (CC0): only what is built and only inside Lisbon. The map shows it with Gira, solid where bikes have their own way and dashed on quiet streets shared with cars. Trails through the woods stay out. The same service says how many docks each Gira station has.

### Refresh their timetable

```
node tools/around.mjs
```

The weekly task does this by itself (below). It downloads about 200 MB, takes under a minute and writes `public/around/` and `src/stops.js`, to commit together. Carris only covers about two weeks at a time, so run it every week or so: it prints the last day. After that day the page hides Carris's times and says why, instead of showing wrong ones.

`node tools/around-check.mjs` compares what was just written with what is committed, and fails if a metro station, many stops or lines, or any of the next 10 days is missing.

### The weekly task

`.github/workflows/timetables.yml` runs on GitHub every Monday, before the metro opens:

- **Carris, Carris Metropolitana and Gira**: it runs `tools/around.mjs`, the check above and the tests, then commits `public/around/` and `src/stops.js` to `main`, which puts them live. If anything fails, none of it is committed and GitHub sends an email. There is about a week left to run it again or by hand. The metro doesn't wait for it, nor the other way round.
- **Metro**: `tools/metro.mjs` compares this week of Metro's file with `public/data.js`. If the trips, the last day or the public holidays have changed, it writes them there and, after the tests, commits that file too. A new period goes live on the Monday of its first week. The tracks and the stations never change.
- **What needs a hand**: a new station or line, a day with trips of its own, a period that starts in the middle of a week, far fewer trips, or Metro's file ending within 30 days. It looks 8 weeks ahead, leaves the timetable as it is and opens an issue.

It only publishes from `main` of the original repository. On a branch that changes one of its files it does everything else, and what it made can be downloaded from the run. In Actions, "Run workflow" starts it on any other day.

## Notifications

`public/notify.js` asks for the permission, registers `public/sw.js` and tells `/api/push` which lines and trips the visitor wants, and in which hours. The Durable Object keeps that and a VAPID key it makes the first time it is needed, so there is nothing to set up. An alarm looks once a minute at what changed on each line and which trips are due, and `src/push.js` encrypts and sends the messages itself, with no packages. An address the browser has given up is removed. iPhones only allow this for a page added to the home screen, which needs `public/manifest.webmanifest`.

On Cloudflare's free plan one run can make 50 requests to other sites, so many people at once need the paid plan.

## Files

- `src/around.js`: Carris and Carris Metropolitana for everyone (`/api/around`), and `src/transit.js`: reads what they answer. Tested by `test/around.test.mjs` and `test/transit.test.mjs`.
- `src/stops.js` and `public/around/`: stops, lines and timetables, made by `tools/around.mjs`.
- `public/around.js` and `public/around.css`: those buses, trams and bike stations on the map, at each metro station and in the panel.
- `public/buses.js`: draws the buses and trams in 3D, with their numbers. It knows nothing about where they are.
- `src/worker.js`: serves `/api/live`, `/api/push` and `/api/hype`, and talks to Metro.
- `src/config.js`: what a site can choose (`/api/config.js`), and `public/wordmark.js`: its name, drawn letter by letter. Tested by `test/config.test.mjs`.
- `src/hype.js` and `public/hype.js`: the logo in a corner of the map, where people say they like the project, once a day each. Off unless `HYPE` is on. Only the number is stored. Tested by `test/hype.test.mjs`.
- `src/feed.js`: turns Metro's arrival boards into upcoming stops per train. Tested by `test/feed.test.mjs`.
- `src/push.js`: notifications: what is news on a line, at a Gira station or among the notices of the buses, which trips and buses are due, and the encryption (RFC 8291 and 8292). Tested by `test/push.test.mjs`.
- `public/notify.js` and `public/sw.js`: notifications in the browser, and what is wanted: metro lines, favourite trips, buses, notices of the buses, Gira stations and how one is at a set time, and the hours for each kind.
- `public/install.js`: installing the site as an app, from Notifications: the browser's own offer where there is one, and the steps for each device. Gone once it is open as an app.
- `public/docks.js`: the 3D pieces of a Gira station, drawn by `public/buses.js`. Tested by `test/docks.test.mjs`.
- `public/news.js`, `public/news.css` and `public/news/`: the window with what is new in this version. Tested by `test/news.test.mjs`.
- `public/me.js`: the blue dot of where you are, and the circle of how sure the browser is.
- `public/routes.js`: the way from one station to another. Used by the page and by `src/push.js`.
- `public/app.js`: map, train positions, ride camera, panels, the card of the train being followed and all the text in both languages.
- `public/app.css`: the look of the page, light and dark.
- `public/sheet.js`: the bottom sheet on phones: its four stops, dragging and flicks.
- `public/alerts.js`: turns Metro's notices (`lines` in the live data) into the kind of problem, its cause and the closed stretch. The phrases come from [disturbancesmlx](https://github.com/underlx/disturbancesmlx). Tested in `test/alerts.test.mjs`.
- `public/symbols.js`: the symbols of the four lines (gull, sunflower, caravel, compass rose) as vectors, used with `<use href="#sym-A">`. They belong to Metropolitano de Lisboa.
- `public/mapstyle.js`: the colours of the map, light and dark, and the terrain map. Heights come from the [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS, and load only when someone picks Terrain.
- `public/scene.js`: sunset, night, snow and rain: lit windows, the sky and what falls. "By the hour" works out where the sun is over Lisbon. Tested by `test/scene.test.mjs`.
- `public/tour.js`: Explore, the shots the map shows by itself.
- `public/music.js`: off unless `MUSIC` is on: three quiet tunes, made in the browser as they play. No recordings.
- `public/feel.js`: the light buzz of a tap on phones and the small movements of the icons.
- `public/spans.js`: Ponte 25 de Abril and Ponte Vasco da Gama in 3D. `WAYS` has the line of each road, where the towers stand and how high the road is. The map's own road and towers are taken away there (`clear`), and buses are lifted to the road (`lift`). Tested by `test/spans.test.mjs`.
- `public/bridges.js`: the viaducts where two lines cross, so trains never run through each other. `OVER` says which line is on top. Tested by `test/bridges.test.mjs`.
- `public/trains.js`: the 3D trains, drawn on the GPU as one MapLibre custom layer. It needs WebGL 2. Without it (iOS 14 and older) the map shows train pins only.
- `public/data.js`: tracks, stations and timetable, built by `tools/build.py`.
- `public/llms.txt`, `public/robots.txt` and `public/sitemap.xml`: what AI tools and search engines read.
- `public/pt.html`: the Portuguese page at `/pt`, made from `index.html`. After changing `index.html`, run `node tools/pt.mjs`.
- `docs/readme/`: the pictures of `README.md`. The charts at its end come from the history in Git: run `node tools/readme.mjs` after a round of commits.
- `public/style.json`: a trimmed OpenFreeMap style. To rebuild it, download https://tiles.openfreemap.org/styles/positron and run `node tools/style.js positron.json public/style.json`.
- `public/vendor/`: MapLibre and the Inter font, served from the site itself.

## Run it

Timetable only:

```
python -m http.server 8765 --directory public
```

With live trains, using your own [Metro API](https://api.metrolisboa.pt/store/) keys in `.dev.vars`: `npx wrangler dev`. [CONTRIBUTING.md](../CONTRIBUTING.md) shows the file. Tests: `node --test`.

## Deploy

Every push to `main` deploys to Cloudflare. The Worker needs two secrets, set with `npx wrangler secret put <name>` and never committed: `METRO_CONSUMER_KEY` and `METRO_CONSUMER_SECRET`. A third one is optional: `CALENDAS_API_KEY`, a free key from https://calendas.pt, tells the site about public holidays, which run on the weekend timetable. So is `GIRA_KEY` (below).

### What a site can choose

Variables, under `vars` in `wrangler.jsonc`. The page reads them from `/api/config.js` (`src/config.js`) before it starts; browsers keep that for 5 minutes. Without them it is as below.

| Variable | Without it | What it does |
| :-- | :-- | :-- |
| `SITE_NAME` | `Metropolitano` | The name on the page and in the tab. Link previews, the installed app and search engines read theirs from `index.html`, `manifest.webmanifest` and `llms.txt`, which don’t change. |
| `HYPE` | off | `true` shows the logo where people say they like the project, and turns `/api/hype` on. |
| `MUSIC` | off | `true` adds the music to the settings, the corner of the map and Explore. |
| `GIRA_KEY` | open data | A secret, see [free bikes](#free-bikes). |

## Refresh the timetable

The weekly task keeps the trips up to date by itself (above), and `node tools/metro.mjs` does the same by hand. The rest of `public/data.js`, the tracks and the stations, only changes when the network does. To make it all again:

1. Download the latest Metro de Lisboa GTFS from https://www.metrolisboa.pt/google_transit/googleTransit.zip (or https://mobilitydatabase.org/feeds/gtfs/tld-716) and unzip it.
2. Get the track geometry from Overpass:
   `[out:json];rel["route"="subway"](38.65,-9.30,38.80,-9.05);out body;>;out skel qt;`
3. Run `python tools/build.py <gtfs_dir> <osm.json> public/data.js`.

`build.py` keeps only service IDs starting with `I2_21092026`. A new timetable period will use a new prefix, so update that filter. Add the coming public holidays to `HOLIDAYS` in the same file: Metro's file lists them only shortly before, and they run on weekend service. They are what the site falls back on when it can't ask calendas.pt (`src/holidays.js`).
