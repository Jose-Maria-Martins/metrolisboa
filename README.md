<h1 align="center">Metropolitano</h1>

<p align="center">
  <b>Every Lisbon metro train, live on a 3D map.</b><br>
  Tap one and ride along.
</p>

<p align="center"><a href="https://metropolitano.pt"><img src="public/share.jpg" width="720" alt="A pink metro train leaving Encarnação on a 3D map of Lisbon, with the name metropolitano"></a></p>

<p align="center"><b><a href="https://metropolitano.pt">Open the map</a></b>, on your phone or your computer. Nothing to install, no account.</p>

## What you can do

<img align="right" src="docs/ride.gif" width="240" alt="Riding a Vermelha train from Olivais towards Aeroporto while the stops slide by below">

- **Ride a train.** Tap it and the camera follows it, with the next stops and minutes below.
- **Check a station.** See the next trains in each direction.
- **Open a line.** All its stations, with each train moving between them.
- **See when something is wrong.** If Metro reports a problem on a line, it shows up next to that line.

It speaks Portuguese and English, and picks one from your browser.

<br clear="right">

## Is it really live?

Yes, with one limit. Metro de Lisboa publishes when the next three trains reach each platform, and the map turns those times into moving trains. New times come in about every 10 seconds.

There is no GPS. Between two stations, a train's position is an estimate. If the live data stops, the map switches to the official timetable and says so.

## Your privacy

Your location stays on your device. There are no cookies and no accounts. Cloudflare Web Analytics counts visits: country, browser and the site people came from.

## Why I built it

I saw [subwaze](https://subwaze.io) do this for New York and wanted the same for Lisbon. Anyone who takes the metro here knows the timetable only tells you part of the story, so I built it on Metro's live times.

Made by [José Maria Martins](https://josemariamartins.com/). Say hi on [X](https://x.com/JoseMartiiins) or [LinkedIn](https://www.linkedin.com/in/josemsfmartins/).

## Help out

Saw a train in the wrong place? [Open an issue](https://github.com/Jose-Maria-Martins/metrolisboa/issues) with the station and the time. To change the code, start with [CONTRIBUTING.md](CONTRIBUTING.md). [How it works](docs/development.md) explains each file, the live data and how to refresh the timetable. To run it on your own server, there is [Docker](docs/docker.md).

## Credits

Arrival times and timetable: [Metropolitano de Lisboa](https://www.metrolisboa.pt) (live data under CC BY 4.0). Map: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org/), drawn with [MapLibre](https://maplibre.org).

This is a personal project, not affiliated with Metropolitano de Lisboa.

## License

[GNU Affero General Public License v3.0](LICENSE). You can use, change and share this code. If you share a changed version, or run one as a site for others, you have to offer them its source under the same license. The data, the map and the names above keep their own terms.
