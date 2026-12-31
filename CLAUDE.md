# metrolisboa (Metropolitano)

A live 3D map of every Lisbon metro train. Plain JavaScript and MapLibre in `public/`, one Cloudflare Worker with two Durable Objects in `src/`. No framework, no build step, no `package.json`.

Live: https://metropolitano.pt

Read before changing something:

- [docs/development.md](docs/development.md): how the data flows, what each file does, how to refresh the timetable
- [CONTRIBUTING.md](CONTRIBUTING.md): the code rules
- `local/roadmap.md`: what is broken and what comes next. It is private: this repository is public and `local/` is not in git. Update it when something on it is done.

## Commands

```bash
node --test                                        # tests for src/, public/alerts.js, public/routes.js
node --check public/app.js                         # there is no build to catch a syntax error
python -m http.server 8765 --directory public      # the map on the timetable
npx wrangler dev                                   # with live trains, needs .dev.vars
```

The `map` and `live` previews in `.claude/launch.json` run the last two.

## Rules

- **A push to `main` goes live.** Work on a branch, and merge or push to `main` only when the owner says so.
- **Commits are the owner's alone.** No co-author line and no "Generated with" line in commits or pull requests.
- **Never read, print or commit the Metro keys, the calendas.pt key or `GIRA_KEY`.** They are Cloudflare secrets, and `.dev.vars` on a computer.
- **Only the Worker talks to Metro**, at most once every 10 seconds or so for everyone, and only while someone is watching. While someone has notifications on, also once a minute during service hours.
- **Carris, Carris Metropolitana and Gira never hold the metro up.** Only `src/around.js` talks to them, every 15 seconds or so for everyone and only for what somebody has on. A timetable is never shown as live.
- **All text on the page is in both languages**, in `TXT` at the top of `public/app.js`. Portuguese is from Portugal.
- **Check every visible change** at 375 px and 1280 px wide, in light and dark, and look for errors in the console.
- subwaze.io is the reference for how things should flow.

## Gotchas

- `public/boot.js` runs before everything and reports where start-up stopped. Keep it in old-style JavaScript so it works where `app.js` doesn't, and keep the `boot('...')` calls in `app.js`.
- Write the value of `backdrop-filter` out, never through a variable: Safari 18 on macOS 14 then draws no blur at all. Phones have none, so it only shows on a Mac.
- `public/app.js` is wrapped in a function, `(() => { ... })()`. Don't turn it into a bare block `{ ... }`: iPhones before iOS 17.4 then stop at once.
- The panel and the bar stay hidden until `applyStatic()` adds the class `ready` to `<html>`. If the script stops before that, the page is plain grey.
- MapLibre is 4.7.1 and we use its internals (`map.style.sourceCaches`, `_tiles`, `_reloadTile`, `map.terrain`, a marker's `_updateOpacity`, `map._hash`, `dragPan._mousePan`, `doubleClickZoom._clickZoom`, the custom layer `render(gl, matrix)`). An upgrade needs testing, and version 6 drops older iPhones.
- `connect-src` in `public/_headers` spells out the `wss://` address. Change it if the domain changes. A new tile server has to be added there too, or the browser blocks it.
- On phones the panel is a sheet with four stops (`public/sheet.js`): `low` shows only the title, `peek` what is marked with `data-peek`. A finger moves the sheet until it is fully open, and only then scrolls its content. Every view marks the end of `peek` with `data-peek`, and what drags the sheet at any time with `data-grip`. Put away (`low`), a short pull opens it, even one the phone cuts short, and it takes touches 20 px above its edge: so `.panel` can't have `overflow-x:clip`, which stops them there. Over an iPhone's bar at the bottom (`under` in `layout()`) it shows more. Nothing in it may change size or layer with the stop, or iPhones draw it a pixel off and it jumps when the sheet rests: `.body` always has its full height and `will-change`, and the fade at the bottom belongs to the screen (`body::after`).
- Colours: the page's are variables at the top of `public/app.css`, the map's are in `public/mapstyle.js`. Each needs a light and a dark value. The colours in `public/style.json` are replaced and never seen.
- The cards follow subwaze's sizes: text, small text, symbol and row are `--t`, `--t2`, `--sym` and `--tap` in `public/app.css`, with one set for computers and one for phones. `--train` is the row of an arrival or a stop, and `--in` lines things up under a title. Use those, not a number of pixels. `--glass` with the blur is the glass, and `--card` is about the colour it ends up, for things that must look cut out of it.
- Scenes (night, snow, rain...) are `public/scene.js`: windows, sky and what falls. Their colours are `SCENES` in `public/mapstyle.js`. `scenePick` is what the visitor chose and `scene` what shows; sunset and night make the whole page dark, whatever the theme. Lit walls are opaque, so while you ride `Scene.lower()` makes the houses short: tracks are drawn over buildings and would seem to cross them.
- Explore is `public/tour.js`; `app.js` gives it the trains and the captions. While `tour.on` it owns the camera, and the panel, the bar and the map are `inert`.
- The music (`public/music.js`) is made in the browser and never starts without a click. Listen to it after changing a tune: the tests can't.
- Icons move and phones buzz through `public/feel.js`, which listens to every click on the page. An icon is found by `data-i` (its key in `ICON`, or written in `index.html`) and its movement is in `MOVES`; it uses `translate`, `rotate` and `scale`, never `transform`, which the page needs. iPhones have no vibration for pages: a hidden switch gives the tick, so try it on a real one.
- `public/boot.js` sets `data-theme` on `<html>` before the first paint; `dress()` in `app.js` changes it afterwards.
- Station markers have `subpixelPositioning`, and `sharpen()` in `app.js` puts them on whole pixels once the map has stopped. Without it they shake on every ride, because `jumpTo` ends a movement on each frame.
- Where lines cross, the one in `OVER` (`public/bridges.js`) is lifted: anything placed on a track adds `rise(line, m)` to the height of the ground.
- On the terrain map everything drawn by `public/trains.js` needs the height of the ground (`ground()` in `app.js`), or it sinks into the hills.
- Start the tracks and trains on MapLibre's `style.load`, never on `load`: that one waits for every tile, so one slow tile left the map without them.
- Opening the search on phones is a view of its own, with everything listed until something is typed. The box gets its focus above the screen (`touchend` on `.search`) while a copy, `.stand`, goes up with the sheet, and `body` clips what the sheet has below the screen: otherwise the phone scrolls the page to make room for the keyboard. The keyboard must lie over the page (no `interactive-widget`), and the sheet hangs from `top` and `bottom`, never `dvh`: Safari updates that one late and the sheet fell to half way.
- Nothing in the sheet may run an endless animation of `transform` or `opacity`, not even a small dot: phones then draw it and the symbols near it on layers of their own, and they shake when the sheet moves. Animate a shadow or a colour.
- `layout()` measures inside `#body`, whose own movement must not count.
- Changing view goes through `leave()` in `app.js`: the old content moves into a `.ghost` that fades out. Look for things in `#body`, not in the whole panel, or you may find the view that is leaving.
- On computers a followed train has its own card (`#ride`, `renderRide()`), and stays followed when the panel goes Back: `S.train` can be set while another view is open. Phones have no such card: there the train's own view is the sheet, and leaving it stops the ride.
- What the map says depends on the zoom (`MID`, `FAR`, `NAMES` and `LIGHTS` in `app.js`, the classes `mid`, `far` and `lights` on `#map`): every station's name up close, then only interchanges and the chosen line, then no dots for the rest, and at last only the trains, as lights. `FADES` says where each thing fades. The track's colour on the light map changes with the zoom too, so names can cross it.
- The sky (`heaven` in `public/scene.js`) is a layer of ours at the very bottom, drawn when the map is tilted. Each set of colours in `mapstyle.js` needs `sky`, `horizon` and `cloud`.
- On the terrain map the tracks sit under the names, on the flat one right under the trains (`MapStyle.apply`). After the names they'd show the sides of the terrain tiles. The 3D buildings come before them, and the `forget` layer in `scene.js` clears the depth in between, or the buildings would hide the tracks.
- A new scene, theme or map type goes through `soften()`: a picture of the old map melts away once the new one has loaded, and the page's colours turn through `@property` in `app.css`. A new colour variable needs its `@property` and a place in that `transition`.
- The switches in Map and settings fade each thing by itself: tracks through feature state (`fadeTracks()`), trains through `sight`. Don't use `soften()` there, it fades the whole page.
- Map and settings has two tabs (`setTab`): the map itself, and Transport (`viewWays()`) with the metro, Carris, Carris Metropolitana and Gira.
- What a site can choose is in `src/config.js`, from variables, and reaches the page as `CONFIG` (`/api/config`, a script before all others): the name, Hype and the music. They are off by default, also on `python -m http.server`, which has no Worker. Try a change with them on and off.
- What visitors take off the map in Map and settings is in `off`, where `metro` is all of the metro (`lineOn()`, `trainOn()`, `stationOn()` in `app.js`). What they open shows all the same. Anything new drawn on the map should respect it. `CITY` is what isn't transport: the 3D buildings and the names of areas and streets (`WORDS`, by layer).
- A train's tag only shows for the one under the mouse (`hov`) or the open one, and is filled by `tagOf()`. Preview windows under 768 px pretend to be a phone, so nothing reacts to the mouse there.
- The name at the top is a drawing in `index.html`, not text in a font. `public/wordmark.js` has its letters, for another `SITE_NAME`. It opens About, and on phones it is the only way there from home.
- Notifications are off unless `NOTIFICATIONS` is on (`CONFIG.push` on the page), and those of Gira also need `GIRA_KEY`. Anything new about them has to disappear with it.
- Nothing sends a notification directly: `tellLines()` and the others put messages on a list (`keep()` in `src/push.js`), together with what marks them as told, and `flush()` sends 40 at most in each run. `hurry()` in `src/worker.js` brings the next run forward while some are waiting.
- Notifications are signed with a key the Durable Object makes once and keeps (`vapid` in its storage). If it is lost, everyone has to open the page again before they get any more. Never log it, nor anyone's address in `push:`.
- `public/alerts.js` and `public/routes.js` run on the server too: nothing of the browser in them.
- `public/sw.js` must show something for every message, or iPhones take the permission away. It keeps no files on purpose.
- A list to pick from is `openMenu()` in `app.js`, never a `<select>`. It sits outside the panel, which would cut it, and closes when anything scrolls. Its symbols sit exactly under those of the button. The hour is still a time field, because phones have their own wheel for it.
- The pictures of the contributors are kept in `public/people/`, so nobody's visit reaches GitHub. `PEOPLE` in `app.js` lists them.
- Notifications has a tab for each kind (`pushTab`: metro, buses, Gira), each with its own hours (`viewHours()`, `openDay()` in `src/push.js`). What is wrong when somebody's hours begin is told once, and bus notices from other hours wait for them.
- The pictures of the map types and scenes (`public/thumbs/`) are photos of the map itself, at noon with the clock stopped. Take them again when the map or a scene changes its look.
- The lists of trips, buses and Gira stations in Notifications change through `reslot()` in `app.js`, which animates each `.slot` and knows it by its `data-k` (`trip:0`, `dock:-1` for the button that adds). `patch()` goes by position, so nothing above a list may come and go: give it a place that is always there.
- `render()` runs every second, so a form must keep what was typed in a variable (`draft` in `app.js`), not only in its fields.
- `public/share.jpg` and `share-pt.jpg` are the link preview: 1200x630, made from the page itself. Make them again when the look changes.
- `README.md` has its own banner and charts in `docs/readme/`, in light and dark. `node tools/readme.mjs` draws the charts again.
- Shortcuts are listed in `KEYS` in `app.js`, with their labels in `TXT` in the same order. The keys that move the map (`MOVES`, `glide`) work for as long as they are held: moving stops a ride, turning and zooming don't.
- Stopping a ride goes through `stopRide()`, which also takes the camera back to a flat map with north up.
- At night Metro answers "Circulação encerrada" where a list should be. That is not a failure: `isClosed()` in `src/feed.js` turns it into no trains and closed lines.
- A notice with wording `public/alerts.js` doesn't know shows as a plain "Notice" with Metro's own text. Add the phrase there, with a test.
- On phones the bar is a column of round buttons at the top right, with no clock: notices, north while the map is turned, and location. Map and settings opens with the gear at home. The dot on the notices says whether the trains are live, or takes the colour of a notice (`paintSrc()`).
- Installed on an iPhone or an iPad, the map goes up under the time and the battery (`black-translucent` in `index.html`), and `.mist` in `app.css` blurs it there. iOS reads that tag when the icon is added, so after changing it the icon has to be removed and added again. Whatever sits at the top needs `env(safe-area-inset-top)`, and there `<html>` can say it is shorter than the screen: measure `<body>`.
- After a deploy, Cloudflare can serve the old files for a minute or two. Check again before looking for a bug.
- `public/pt.html` is made from `public/index.html`. After changing `index.html`, run `node tools/pt.mjs`.
- Metro strikes: add the date and the ids of the stations that open to `STRIKES` in `public/app.js`, and write the date, the hours and the number of stations in `strikeDay`, `strike`, `openThen`, `strikeOpen` and `strikeClosed` in `TXT`. Timetable trains don't show that day. The notice shows from 14:00 the day before until 3:00 the night after, and the stations that stay closed fade while it is in force, or while the notice is open. If Metro shuts early the night before, add that to `EARLY`.
- The timetable in `public/data.js` ends on 31 July 2027. Carris's lasts about two weeks: run `node tools/around.mjs` every week or so, and commit `public/around/` with `src/stops.js`.
- The buses are `public/around.js`, with their colours at the top of `public/around.css` (the map reads them, so no `@property` there: it would read them half way). Their layers start with `ar-`, exist only while switched on, and go on the street, under the 3D buildings, but for the numbers, the 3D vehicles (`ar-solid`, `public/buses.js`) and the line of the open one, which go right under the trains. Cycle lanes come with Gira.
- Buses and trams go right on their line, in both directions, without keeping to the right: the owner's choice.
- A followed bus uses the train's ride: `S.train` is then `B:carris:2766` (`isBus()`), and `findTrain()` gives what `around.ride()` says, with a `pose()` for the camera. Anything new that reads `S.train` must expect it. Its line on the street is laid once, and `way()` moves only the gradient, on every frame: cutting the line again took it away in pieces.
- Arrivals show as minutes left or as the time of day (`byClock` in `app.js`, the clock button `whenBtn()`), the same everywhere: write them with `minsTxt()`, `mins()` or `trainInfo()`, never by hand.
- The buttons at home (`around.tiles()`) and the page behind each (`viewNet()`, `S.view === 'net'`) are there only while that one is on. With the metro off, its lines, notices and count leave the home screen too.
- The metro runs on the left, on all four lines (measured on the two tracks of OpenStreetMap). `OFF` in `app.js` is negative for that, and the marks in the line's diagram (`.mk`, `.strip i`) follow it.
- Notices: Carris Metropolitana publishes them (`/api/around/notices`, asked every 5 minutes at most, only the lines near the metro). Carris has them on its site only, and its terms forbid copying them, so we link there. Gira has none: we list the stations out of service.
- The search finds the metro in `viewSearch()` and the rest through `search()` in `around.js`, which asks `public/find.js`. It looks in everything, even what was taken off the map: opening it switches it on for that visit (`wake()`), without changing what the visitor chose. The words timetables cut short (Pç., Av., Hosp.) are in `LONG`.
- A route has a page (`S.view === 'route'`, `S.route` is `carris:750`). While it is open only its own buses are on the map (`other()`), with their numbers from any distance (`signsFrom()`).
- Up close (`RACKS` in `around.js`) a Gira station is drawn in 3D by `public/buses.js` with the pieces of `public/docks.js`, in the same layer as the buses. Which way it faces comes from the nearest street on the map (`face()`), and which dock holds each bike is made up: Gira only gives the count. Opening one brings the camera so close that the ring around it fills the view (`approachDock()` in `app.js`), whatever its size, and Back takes it away again.
- Notifications about the buses and Gira go through `nearby()` in `src/worker.js`, which asks `src/around.js` and never holds the metro up. When it last asked is kept in storage, because Cloudflare forgets the rest between alarms. Carris can't be there: it has no open notices or arrivals.
- What each of the three shows can be taken off by itself (`PARTS` in `around.js`, kept in `around-off`), and drawing asks `shows(k, part)`.
- The free bikes of Gira aren't open data. By default Gira is only EMEL's open list of stations (`giraLive` in `around.js` is false) and nobody is asked. A site that sets `GIRA_KEY` (a secret, never committed) reads them: only the stations, only from `src/around.js`, once a minute while someone has Gira on, and for notifications every two minutes at most, in the hours chosen by those who follow a station and at the times somebody asked for one. Nothing more from that database without the owner's say.
- The location button (`#near`) shows where you are, or opens the nearest station: `nearPick` in `app.js`, chosen in Map and settings. The blue dot and its circle are `public/me.js`, two markers, so Explore hides them with a class. The dot is a pile of slices in CSS 3D (`SLICES`): an `opacity`, `filter` or `overflow` on `.me` would flatten it. Where permission was given before, the dot is there from the start; it never asks without a click. The place never leaves the device.
- Hype is the logo in a corner of the map, at the bottom left on computers and at the top left on phones (`public/hype.js`, `src/hype.js`): one a day for each browser, and `PER_IP` a day for each address, which is only kept in memory. Only the number is stored (`hype` in the Durable Object, `/data` on Docker). The panel ends above the logo through `--foot`. The logo is the card itself, cut to its size, and it grows when opened: `paint()` measures the height it grows to (`--h`).
- What's new (`public/news.js`, `news.css`, the texts in `news` in `TXT`) opens by itself once for each version, and only for who has been here before and didn't follow a link; About and Map and settings open it again. For a new version change `V` and `DAY` (the date it shows, the day it goes live), the drawing, the texts and the pictures in `public/news/`, which are of the map itself, in light and dark.
