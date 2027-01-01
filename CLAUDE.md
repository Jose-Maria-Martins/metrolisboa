# metrolisboa (Metropolitano)

A live 3D map of every Lisbon metro train. Plain JavaScript and MapLibre in `public/`, one Cloudflare Worker with one Durable Object in `src/`. No framework, no build step, no `package.json`.

Live: https://metropolitano.pt

Read before changing something:

- [docs/development.md](docs/development.md): how the data flows, what each file does, how to refresh the timetable
- [CONTRIBUTING.md](CONTRIBUTING.md): the code rules
- `local/roadmap.md`: what is broken and what comes next. It is private: this repository is public and `local/` is not in git. Update it when something on it is done.

## Commands

```bash
node --test                                        # tests for src/feed.js and the Docker server
node --check public/app.js                         # there is no build to catch a syntax error
python -m http.server 8765 --directory public      # the map on the timetable
npx wrangler dev                                   # with live trains, needs .dev.vars
```

The `map` and `live` previews in `.claude/launch.json` run the last two.

## Rules

- **A push to `main` goes live.** Work on a branch, and merge or push to `main` only when the owner says so.
- **Commits are the owner's alone.** No co-author line and no "Generated with" line in commits or pull requests.
- **Never read, print or commit the Metro keys.** They are Cloudflare secrets, and `.dev.vars` on a computer.
- **Only the Worker talks to Metro**, at most once every 10 seconds or so for everyone, and only while someone is watching.
- **All text on the page is in both languages**, in `TXT` at the top of `public/app.js`. Portuguese is from Portugal.
- **Check every visible change** at 375 px and 1280 px wide, and look for errors in the console.
- subwaze.io is the reference for how things should flow.

## Gotchas

- `public/boot.js` runs before everything and reports where start-up stopped. Keep it in old-style JavaScript so it works where `app.js` doesn't, and keep the `boot('...')` calls in `app.js`.
- `public/app.js` is wrapped in a function, `(() => { ... })()`. Don't turn it into a bare block `{ ... }`: iPhones before iOS 17.4 then stop at once.
- The panel and the bar stay hidden until `applyStatic()` adds the class `ready` to `<html>`. If the script stops before that, the page is plain grey.
- MapLibre is 4.7.1 and we use its internals (`map.style.sourceCaches`, `_tiles`, `_reloadTile`, the custom layer `render(gl, matrix)`). An upgrade needs testing, and version 6 drops older iPhones.
- `connect-src` in `public/_headers` spells out the `wss://` address. Change it if the domain changes.
- On phones the panel can't scroll until it is fully open. Until then a swipe on it opens it.
- After a deploy, Cloudflare can serve the old files for a minute or two. Check again before looking for a bug.
- `public/pt.html` is made from `public/index.html`. After changing `index.html`, run `node tools/pt.mjs`.
- Metro strikes: add the date and its open station ids to `STRIKES` in `public/app.js`, and write the date, hours and number of stations in `strike`, `strikeOpen` and `strikeClosed` in `TXT`. Timetable trains don't show that day, the warning shows from 14:00 the day before until 3:00 the night after, and closed stations fade from 3:00 on the day. Removing the date switches all of it off. If Metro shuts early the night before, add that to `EARLY`.
- The timetable in `public/data.js` ends on 31 July 2027.
