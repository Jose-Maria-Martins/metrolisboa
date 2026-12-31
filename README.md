<h1 align="center">Metropolitano</h1>

<p align="center"><a href="https://metropolitano.pt"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.webp"><img src="docs/readme/banner-light.webp" width="100%" alt="Lisbon by the river on a 3D map, with a metro train, trams, buses and Gira bike stations, and the words: Watch Lisbon move, live"></picture></a></p>

<p align="center">
  <b>Lisbon’s metro, buses, trams and bikes, live on a 3D map.</b><br>
  Tap one and ride along. Nothing to install, no account.
</p>

<p align="center">
  <b><a href="https://metropolitano.pt">Open the map</a></b> &nbsp;·&nbsp;
  <a href="https://metropolitano.pt/pt">Em português</a> &nbsp;·&nbsp;
  <a href="docs/development.md">How it works</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<br>

<table>
  <tr>
    <td width="33%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="public/news/metro-dark.webp"><img src="public/news/metro-light.webp" width="100%" alt="A red line metro train in 3D on its way to Moscavide"></picture><br><br><b>Metro</b><br>Every train on the four lines, with its next stops and minutes.</td>
    <td width="33%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="public/news/bus-dark.webp"><img src="public/news/bus-light.webp" width="100%" alt="Tram 28E in 3D on its street"></picture><br><br><b>Buses and trams</b><br>Carris and Carris Metropolitana, each with its number and its stops.</td>
    <td width="33%" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="public/news/gira-dark.webp"><img src="public/news/gira-light.webp" width="100%" alt="A Gira station in 3D with six bikes in its docks"></picture><br><br><b>Gira</b><br>Every station, with its docks and its hours, and the cycle lanes.</td>
  </tr>
</table>

## What you can do

- **Ride along.** Tap a train, a bus or a tram and the camera follows it.
- **Check a station.** See the next trains in each direction, and the buses and bikes nearby.
- **Know when something is wrong.** Problems reported by Metro show up next to the line.
- **Get notified.** About your lines, your usual trips, your buses or your Gira station, on sites that turn it on.
- **Make it yours.** Light or dark, night, snow or rain, and only the transport you use.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="public/news/ui-en-dark.webp"><img src="public/news/ui-en-light.webp" width="720" alt="Two screens of the app: the start page with all the transport, and a Gira station with 6 bikes and 3 free docks"></picture></p>

It speaks Portuguese and English, and picks one from your browser.

## Is it really live?

Mostly, and the map says so when it isn’t.

| | On the map | Next arrivals |
| :-- | :-- | :-- |
| **Metro** | Estimated from Metro’s live times | Live, about every 10 seconds |
| **Carris** | Live positions, about every 15 seconds | Timetable |
| **Carris Metropolitana** | Live positions, about every 15 seconds | Live for some buses, timetable for the rest |
| **Gira** | Stations from EMEL’s open data, not live | Not applicable |

Metro trains have no public GPS, so between two stations their place is an estimate. If the live data stops, the metro follows the official timetable.

## Your privacy

Your location stays on your device. There are no cookies and no accounts. Cloudflare Web Analytics counts visits: country, browser and the site people came from.

## Why I built it

I saw [subwaze](https://subwaze.io) do this for New York and wanted the same for Lisbon. Anyone who takes the metro here knows the timetable only tells you part of the story, so I built it on Metro’s live times.

Made and maintained by [José Maria Martins](https://portfolio.jose-maria-martins.workers.dev/). Say hi on [X](https://x.com/JoseMartiiins) or [LinkedIn](https://www.linkedin.com/in/josemsfmartins/).

With contributions from [João Chung](https://github.com/Rodaviva29), who maintains [a fork](https://github.com/Rodaviva29/Transportes) and helps to keep this version up to date. Say hi on [chung.pt](https://chung.pt).

## Help out

Saw something in the wrong place? [Open an issue](https://github.com/Jose-Maria-Martins/metrolisboa/issues) with the station and the time. To change the code, start with [CONTRIBUTING.md](CONTRIBUTING.md). [How it works](docs/development.md) explains each file, the live data and how to refresh the timetable.

## Credits

- **Inspiration:** [subwaze](https://subwaze.io), the live map of the New York subway.
- **Metro:** arrival times and timetable from [Metropolitano de Lisboa](https://www.metrolisboa.pt) (live data under CC BY 4.0).
- **Carris:** live positions and timetable from the [Carris API](https://gateway.carris.pt/gateway/gtfs/api/v2.8/GTFS/realtime/vehiclepositions).
- **Carris Metropolitana:** live positions, arrivals and notices from the [Carris Metropolitana API](https://api.carrismetropolitana.pt/v2), by Transportes Metropolitanos de Lisboa.
- **Gira:** stations from [EMEL](https://dados.emel.pt), shortened, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and so is `public/around/gira.json`.
- **Cycle lanes:** [Câmara Municipal de Lisboa](https://geodados-cml.hub.arcgis.com) (CC0).
- **Map:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org/), drawn with [MapLibre](https://maplibre.org).

This is a personal project, not affiliated with Metropolitano de Lisboa, Carris, Carris Metropolitana, Gira, EMEL or subwaze.

## License

[GNU Affero General Public License v3.0](LICENSE). You can use, change and share this code. If you share a changed version, or run one as a site for others, you have to offer them its source under the same license. The data, the map and the names above keep their own terms.

## Repo activity

<p align="center"><a href="https://github.com/Jose-Maria-Martins/metrolisboa/commits"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/activity-dark.svg"><img src="docs/readme/activity-light.svg" width="100%" alt="Commits per day"></picture></a></p>

## Top contributors

<p align="center">
  <a href="https://github.com/Jose-Maria-Martins"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/person-1-dark.svg"><img src="docs/readme/person-1-light.svg" width="49%" alt="1. José Maria Martins"></picture></a>
  <a href="https://github.com/Rodaviva29"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/person-2-dark.svg"><img src="docs/readme/person-2-light.svg" width="49%" alt="2. João Chung"></picture></a>
</p>

## Star History

<p align="center"><a href="https://www.star-history.com/#Jose-Maria-Martins/metrolisboa&amp;Date"><picture><source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=Jose-Maria-Martins/metrolisboa&amp;type=Date&amp;theme=dark"><img src="https://api.star-history.com/svg?repos=Jose-Maria-Martins/metrolisboa&amp;type=Date" width="720" alt="Stars over time"></picture></a></p>
