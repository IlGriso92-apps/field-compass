# Field compass

A phone web app that shows compass heading, GPS coordinates and altitude, with a hand-drawn treasure map. The compass works offline after the first visit.

Host it with GitHub Pages: Settings > Pages > Deploy from a branch > `main`, `/ (root)`.
Then open the page in Chrome on the phone and choose **Add to Home screen**.

The dial shows magnetic north. The map and the marked X are corrected to true north with the World Magnetic Model in `north.js`, which is valid until 2030. GPS altitude can differ from height above sea level by tens of metres, so the app has a correction field.

## Map

The map needs a connection for new areas; areas already viewed stay available offline. It loads map data for the area on screen from [OpenFreeMap](https://openfreemap.org) (data © OpenStreetMap contributors). Searches go to [Photon](https://photon.komoot.io), with your position rounded to about 1 km so nearby places come first. The path to the X comes from [Valhalla](https://valhalla.openstreetmap.de) on the FOSSGIS server, which receives your position, or the start you chose, and the X. The start and the X are kept on the phone. Where you have been is not recorded. A shared link holds the start, the X and the way of travel after the `#`, which browsers do not send to the website.

| File | What it holds |
| --- | --- |
| `ship.js`, `ship.css` | Drawings, wording, colours and type |
| `quest.js`, `geo.js` | The start and the marked X, and distances between points |
| `map.js`, `map.css`, `chart.js` | The map view, and what shows at each zoom |
| `path.js` | The best path to the X |
| `link.js` | A voyage packed into a link, and `preview.jpg`, the picture chat apps show for it |
| `share.js` | The picture of the map to share |
| `seek.js` | Search for landmarks and addresses |
| `ink.js`, `life.js` | The pen that draws everything, and where creatures live |

When any file changes, raise the version number in `sw.js`.

Fonts: IM Fell English, Pirata One, Libre Caslon Text and Fondamento. Map engine: MapLibre GL JS. Licences are in `licenses/`.
