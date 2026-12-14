// Renders the first paint of the home page into app/assets/home-first-paint.html, which HomeMap.vue puts into the page, so that the
// build needs no network (#1391). The file is the `html` of one `renderFirstView` of 2560 by 1600 CSS pixels (#3704): its style sheet,
// the SVG and the layer of the controls.
// - The SVG has both color schemes (`colorScheme: 'auto'` with `darkModeSelector: '.dark'`, #3630): the light one, and a CSS rule
//   with the dark values that applies under the class `dark`, which the color mode of the site sets on <html> in the head, before the
//   first paint. The live map follows the color mode of the site, and its style reads the global state `color-scheme`, which the
//   render sets for each scheme as the map does (#1426).
// - The renderer centers the SVG on the stage at 1:1 CSS pixels, and the stage crops it, so the first paint has the scale and the
//   center of the live map's first view at every size of the stage up to 2560 by 1600 (#1393). A larger stage scales it up.
// - The controls (and the credits) sit at the corners of the stage, as in the live map, in the light and the dark colors. The
//   credits are in both forms, and a container query shows the folded one on a stage of 640 px or less, as the map folds them (#3646).
// The SVG is coarser than the default of a first view, so that the page stays small: points on a grid of 2 px (`precision`), and a
// larger `simplify` of the fill layers. The layers of the style have their own `map-jr:first-view` values, which these replace.
// Run it when the first view of app/utils/home-scenes.ts or the renderer changes: `pnpm --dir website first-paint` (it needs
// `pnpm build` in the root of the repository, and the network). `--check` renders again and exits with 1 when the file differs.
import {readFileSync, writeFileSync} from 'node:fs';
import {renderFirstView} from '../../dist/server.js';
import {navigation, scale} from '../../dist/controls.js';

const file = new URL('../app/assets/home-first-paint.html', import.meta.url);
const styleUrl = 'https://styles.map-jr.org/1/elevation-zero.json';
const style = await (await fetch(styleUrl)).json();
// The raster layer of shaded relief is left out (#1424, #2266): its tiles would load also where the picture is hidden, and embedded
// with `inlineImages` they add about 25 KB (gzip), for a layer at opacity 0.1 at this zoom.
const overrides = {natural_earth: {hidden: true}};
// A `simplify` of 10 px for the fill layers (the style has 8) and of 8 px for the water (the style has 6). At 12 px the woods turn
// angular at 2560 px wide, and a larger `minSize` empties the north of the view of its small woods and towns (#3704).
for (const layer of style.layers) {
    const own = layer.metadata?.['map-jr:first-view'];
    if (layer.type === 'fill' && own && !own.hidden) overrides[layer.id] = {simplify: layer.id === 'water' ? 8 : 10};
}
const made = await renderFirstView({
    // The first view (`firstCamera` of app/utils/home-scenes.ts, with the first style of the demo "styles").
    style, center: [-122.33, 37.77], zoom: 10, width: 2560, height: 1600, overrides, precision: 2,
    colorScheme: 'auto', darkModeSelector: '.dark', controls: [navigation(), scale()],
    timeout: 120000, requestTimeout: 30000,
});
if (!/<div data-map-jr-ssr="" data-map-jr-scheme="[^"]+"[^>]*><svg[^>]*width="2560" height="1600"/.test(made.html)) throw new Error('[map-jr-gl site] first-paint: the render has no SVG of 2560 by 1600 with both color schemes. Check `colorScheme` and `darkModeSelector`.');
if (process.argv.includes('--check')) {
    const same = readFileSync(file, 'utf8') === made.html;
    console.log(same ? 'The first paint is current.' : 'The first paint differs from a new render. Run "pnpm --dir website first-paint".');
    process.exit(same ? 0 : 1);
}
writeFileSync(file, made.html);
console.log(`Wrote ${file.pathname}: ${Buffer.byteLength(made.html)} bytes`);
