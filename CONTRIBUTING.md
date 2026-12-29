# Contributing

Help is welcome, in Portuguese or English. If you ride the metro and a train on the map is in the wrong place, telling me is already useful.

## Report a problem

Open an [issue](https://github.com/Jose-Maria-Martins/metrolisboa/issues) with:

- the line, the station and the time you saw it
- what the map showed and what really happened
- your phone or browser, and a screenshot if you have one

Between stations, train positions are estimates from Metro's arrival times. There is no GPS, so a train can be a little off.

## Run it on your computer

There is nothing to install or build for the map itself:

```
python -m http.server 8765 --directory public
```

Open http://localhost:8765. This version uses the timetable, which is enough for most changes to the map, the trains and the panels.

For live trains you need Node 22 and your own free keys from the [Metro API store](https://api.metrolisboa.pt/store/). Put them in a file called `.dev.vars` in the main folder:

```
METRO_CONSUMER_KEY=your key
METRO_CONSUMER_SECRET=your secret
```

Then run `npx wrangler dev` and open the address it prints. Git ignores `.dev.vars`. Never put keys in a commit, an issue or a screenshot.

## Make a change

1. For anything bigger than a small fix, open an issue first so we agree on the idea before you spend time on it.
2. Fork the repo and make a branch.
3. Keep the pull request to one change.
4. Run `node --test`. If you change `src/feed.js`, add a test for it in `test/feed.test.mjs`.
5. Check the map on a narrow phone screen and on a wide one.
6. Open the pull request against `main`. Say what changed, and add a screenshot if it is something people can see.

Every merge to `main` goes live, so I look at each pull request before merging.

## A few rules for the code

- Plain JavaScript, with no framework and no build step.
- Text that people read goes in `TXT` at the top of `public/app.js`, in English and in Portuguese from Portugal.
- Only the Worker talks to Metro's API, about once every 10 seconds for everyone. Please keep it that way, because Metro limits how many requests we can make.
- Keep the map light. It has to run well on an ordinary phone.
- Keep the credits for OpenStreetMap, Metropolitano de Lisboa, Carris, Carris Metropolitana and EMEL (Gira). Their licences ask for them.

[How it works](docs/development.md) explains what each file does and how to refresh the timetable.
