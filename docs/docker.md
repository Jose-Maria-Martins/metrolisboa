# Run it with Docker or Coolify

One container serves the page and the live data, instead of Cloudflare. `docker/server.mjs` runs the same `src/worker.js`, so a change there works in both places. It has no packages to install and nothing to save: no volumes, no database.

## Coolify

1. New resource, from your Git repository, on the branch you want.
2. Build pack: **Docker Compose**. File: `/docker-compose.yaml`.
3. Under Environment Variables, fill in `METRO_CONSUMER_KEY` and `METRO_CONSUMER_SECRET` ([Metro API](https://api.metrolisboa.pt/store/)). Without them the trains follow the timetable.
4. Under Domains, type the address with the port of the container at the end: `https://map.example.com:8080`. Visitors still use the normal address.
5. Deploy.

Things to know:

- **Run one copy only.** Each copy would ask Metro for itself, and so does a Cloudflare deployment with the same keys.
- If Cloudflare's proxy is in front of Coolify, set `IP_HEADER` to `cf-connecting-ip`. Otherwise many visitors seem to share one address, and an address can hold only 200 connections. Leave it alone if Cloudflare isn't there, or visitors could make their address up.
- The address in `Content-Security-Policy` is changed to yours by itself, so there is no need to edit `public/_headers`.
- The visit counter in the pages belongs to metropolitano.pt, so the container leaves it out.
- The links search engines read (`canonical`, `og:url`, `sitemap.xml`) still point to metropolitano.pt. Change them in `public/` if yours is a site of its own.

## On your computer

```
docker build -t metrolisboa .
docker run --rm -p 8080:8080 metrolisboa
```

Then open http://localhost:8080. For live trains add `--env-file .dev.vars`.
