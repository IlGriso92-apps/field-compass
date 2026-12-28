# Field compass

A phone web app that shows compass heading, GPS coordinates and altitude. It works offline after the first visit, and sends your location nowhere.

Host it with GitHub Pages: Settings > Pages > Deploy from a branch > `main`, `/ (root)`.
Then open the page in Chrome on the phone and choose **Add to Home screen**.

Heading is relative to magnetic north. GPS altitude can differ from height above sea level by tens of metres, so the app has a correction field.

## Themes

Pick a theme from the menu at the top left. To add one, add an entry to `themes.js` and a matching `[data-skin=name]` block to `themes.css`.
When any file changes, raise the version number in `sw.js`.

The Ship theme uses the fonts IM Fell English, Pirata One and Libre Caslon Text, under the licences in `licenses/`.
