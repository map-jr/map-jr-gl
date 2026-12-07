// Renders the first paint of the home page and writes four files, so that the build needs no network (#1391):
// - app/assets/home-first-paint.html: an SVG of 1000 by 1000 CSS pixels, and the controls of the map, which HomeMap.vue puts
//   into the page. The controls (and the credits) are not part of the picture: they sit at the corners of the stage, as in the live map,
//   so the file has them as a layer of their own, in two forms (the credits are folded up to 640 px wide, as the map folds them), each in the light and in the dark colors
//   (a few hundred bytes more after gzip, because the two layers differ in one class). It covers a window up to 1000 px wide and 1060 px high (phones and tablets), whose stage is at most 1000 by 1000.
// - public/home-first-paint-wide.svg: an SVG of 2560 by 1600, for wider or higher windows. The page loads it only there
//   (a preload and a background image, both with the media query of HomeMap.vue).
// - public/home-first-paint-dark.svg and public/home-first-paint-wide-dark.svg: the same two pictures in the dark colors. The live map
//   follows the color mode of the site, and its style reads the global state `color-scheme`, which `colorScheme: 'dark'` sets on the
//   server as in the map (#1426). Only a page with the class `dark` on <html> (the color mode of the
//   site sets it in the head, before the first paint) shows and fetches them (HomeMap.vue).
// Both have the center and the zoom of the live map's first view, and the page sets them at 1:1 CSS pixels, centered on the
// stage, which crops them, so the first paint has the scale and the center of the live map at every size (#1393).
// Run it when the first view of app/utils/home-scenes.ts or the renderer changes: `pnpm --dir website first-paint` (it needs
// `pnpm build` in the root of the repository, and the network). `--check` renders again and exits with 1 when a file differs.
import {readFileSync, writeFileSync} from 'node:fs';
import {renderFirstView} from '../../dist/server.js';
import {navigation, scale} from '../../dist/controls.js';

const small = {file: new URL('../app/assets/home-first-paint.html', import.meta.url), width: 1000, height: 1000};
const wide = {file: new URL('../public/home-first-paint-wide.svg', import.meta.url), width: 2560, height: 1600};
const smallDark = {file: new URL('../public/home-first-paint-dark.svg', import.meta.url), width: 1000, height: 1000};
const wideDark = {file: new URL('../public/home-first-paint-wide-dark.svg', import.meta.url), width: 2560, height: 1600};
const styleUrl = 'https://styles.map-jr.org/1/elevation-zero.json';
// The raster layer of shaded relief is left out (#1424, #2266). Linked, its tile never loads in an SVG of a CSS background, and the inline
// picture requests it also where it is hidden. Embedded with `inlineImages`, it adds about 25 KB (gzip) to each file, for a layer at
// opacity 0.1 at this zoom.
const overrides = {natural_earth: {hidden: true}};
// (A render gives `markup`, the picture and the layer of controls, and `css`, the style sheet of the controls.)
const render = async ({width, height}, controls, colorScheme = 'light') => renderFirstView({
    // The first view (`firstCamera` of app/utils/home-scenes.ts, with the first style of the demo "styles").
    style: styleUrl, center: [8.33, 47.03], zoom: 10.6, width, height, overrides,
    colorScheme, timeout: 120000, requestTimeout: 30000, ...(controls && {controls: [navigation(), scale()]}),
});
// The SVG and the credits that come after it. The SVG is taken out of the box that the renderer puts around it, and its root gets the
// style `place` in place of the placement of the renderer (#1427); the lines below replace `place` with their own.
const place = 'position:absolute;inset:0;width:100%;height:100%';
const box = '<div data-map-jr-ssr="" style="position:absolute;inset:0;overflow:hidden">';
const split = html => {
    const end = html.indexOf('</svg></div>') + '</svg>'.length;
    if (!html.startsWith(box) || !/^<svg[^>]*data-map-jr-ssr/.test(html.slice(box.length)) || end < 6) throw new Error('[map-jr-gl site] first-paint: the render has no SVG.');
    const own = /^(<svg[^>]*?) preserveAspectRatio="xMidYMid slice" style="[^"]*"/, inner = html.slice(box.length, end);
    if (!own.test(inner)) throw new Error('[map-jr-gl site] first-paint: the SVG of the render does not have the placement that this script replaces. Update the pattern `own` to the root of the SVG.');
    const svg = inner.replace(own, (_, open) => `${open} style="${place}"`);
    return {svg, credits: html.slice(end + '</div>'.length)};
};

const [a, narrow, b, aDark, narrowDark, bDark, smallPictureDark] = await Promise.all([
    render(small, true), render({width: 390, height: small.height}, true), render(wide),
    render(small, true, 'dark'), render({width: 390, height: small.height}, true, 'dark'), render(wide, false, 'dark'), render(smallDark, false, 'dark'),
]);
const inline = split(a.markup);
if (!inline.svg.includes(`style="${place}"`)) throw new Error('[map-jr-gl site] first-paint: the style of the SVG root is not the one that this script replaces.');
// The controls markup of a render: its style sheet and its layer. The compact form has a few more rules (the width of the credits).
const layer = made => ({css: made.css ? made.css.split('\n') : [], html: split(made.markup).credits});
const regular = layer(a), compact = layer(narrow), regularDark = layer(aDark), compactDark = layer(narrowDark);
// The renderer scopes each rule to the layer of its color scheme (a class `map-jr-k…` that differs between light and dark, #3231),
// so the file has the rules of both schemes, each line once.
const css = [...new Set([regular, compact, regularDark, compactDark].flatMap(one => one.css))].join('\n');
// A picture without the root style and without the marker of the server renderer, for a background image.
const file = made => split(made.markup).svg.replace(`style="${place}"`, '').replace(' data-map-jr-ssr=""', '');
const centred = `position:absolute;left:50%;top:50%;width:${small.width}px;height:${small.height}px;margin:-${small.height / 2}px 0 0 -${small.width / 2}px;max-width:none`;
const files = new Map([
    [small.file, `<div class="home-first-small">${inline.svg.replace(`style="${place}"`, `style="${centred}"`)}</div><style>${css}</style><div class="home-first-small-dark" role="img" aria-label="Map"></div>`
        + `<div class="home-first-compact home-first-light">${compact.html}</div><div class="home-first-compact home-first-dark">${compactDark.html}</div>`
        + `<div class="home-first-regular home-first-light">${regular.html}</div><div class="home-first-regular home-first-dark">${regularDark.html}</div>`],
    [wide.file, file(b)],
    [smallDark.file, file(smallPictureDark)],
    [wideDark.file, file(bDark)],
]);
if (process.argv.includes('--check')) {
    const same = [...files].every(([file, text]) => readFileSync(file, 'utf8') === text);
    console.log(same ? 'The first paint is current.' : 'The first paint differs from a new render. Run "pnpm --dir website first-paint".');
    process.exit(same ? 0 : 1);
}
for (const [file, text] of files) {
    writeFileSync(file, text);
    console.log(`Wrote ${file.pathname}: ${Buffer.byteLength(text)} bytes`);
}
