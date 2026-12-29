# Run it with Docker or Coolify

One container serves the page and the live data, instead of Cloudflare. `docker/server.mjs` runs the same `src/worker.js`, so a change there works in both places. It has no packages to install and no database. The only thing it saves is a small file in the volume `/data`: who wants notifications, and the key that signs them.

## Coolify

1. New resource, from your Git repository, on the branch you want.
2. Build pack: **Docker Compose**. File: `/docker-compose.yaml`.
3. Under Environment Variables, fill in `METRO_CONSUMER_KEY` and `METRO_CONSUMER_SECRET` ([Metro API](https://api.metrolisboa.pt/store/)). Without them the trains follow the timetable. `CALENDAS_API_KEY` is optional: a free key from https://calendas.pt, so public holidays get the weekend timetable by themselves. So is `GIRA_KEY`: without it Gira stations show no free bikes ([why](development.md#free-bikes)).
4. Under Domains, type the address with the port of the container at the end: `https://map.example.com:8080`. Visitors still use the normal address.
5. Deploy.

Things to know:

- **Run one copy only.** Each copy would ask Metro for itself, and so does a Cloudflare deployment with the same keys.
- If Cloudflare's proxy is in front of Coolify, set `IP_HEADER` to `cf-connecting-ip`. Otherwise many visitors seem to share one address, and an address can hold only 200 connections. Leave it alone if Cloudflare isn't there, or visitors could make their address up.
- The address in `Content-Security-Policy` is changed to yours by itself, so there is no need to edit `public/_headers`.
- The visit counter in the pages belongs to metropolitano.pt, so the container leaves it out.
- The links search engines and link previews read (`canonical`, `og:image`, `sitemap.xml`) are changed to your address too.
- **Keep the volume `/data`** (`docker-compose.yaml` makes it). Without it everyone's notifications stop at the next deploy, until they open the page again.
- Notifications need `https`. While anyone has them on, Metro is asked for notices about once a minute during service hours, even with nobody on the page.

## On your computer

```
docker build -t metrolisboa .
docker run --rm -p 8080:8080 metrolisboa
```

Then open http://localhost:8080. For live trains add `--env-file .dev.vars`.
