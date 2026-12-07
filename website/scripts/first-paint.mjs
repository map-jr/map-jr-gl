// Renders the first paint of the home page and writes three files, so that the build needs no network (#1391):
// - app/assets/home-first-paint.html: an SVG of 1000 by 1000 CSS pixels, and the controls of the map, which HomeMap.vue puts
//   into the page. The SVG has both color schemes (`colorScheme: 'auto'` with `darkModeSelector: '.dark'`, #3630): the light one, and
//   a CSS rule with the dark values that applies under the class `dark`, which the color mode of the site sets on <html> in the head,
//   before the first paint. The live map follows the color mode of the site, and its style reads the global state `color-scheme`,
//   which the render sets for each scheme as the map does (#1426).
//   The controls (and the credits) are not part of the picture: they sit at the corners of the stage, as in the live map,
//   so the file has them as a layer of their own, in two forms (the credits are folded up to 640 px wide, as the map folds them), each in the light and in the dark colors
//   (a few hundred bytes more after gzip). It covers a window up to 1000 px wide and 1060 px high (phones and tablets), whose stage is at most 1000 by 1000.
// - public/home-first-paint-wide.svg and public/home-first-paint-wide-dark.svg: an SVG of 2560 by 1600 in each scheme, for wider or
//   higher windows. The page loads one of them only there (a preload and a background image, both with the media queries of
//   HomeMap.vue). They are two files because an SVG that is a background image does not see the class `dark` of the page.
// All have the center and the zoom of the live map's first view, and the page sets them at 1:1 CSS pixels, centered on the
// stage, which crops them, so the first paint has the scale and the center of the live map at every size (#1393).
// Run it when the first view of app/utils/home-scenes.ts or the renderer changes: `pnpm --dir website first-paint` (it needs
// `pnpm build` in the root of the repository, and the network). `--check` renders again and exits with 1 when a file differs.
import {readFileSync, writeFileSync} from 'node:fs';
import {renderFirstView} from '../../dist/server.js';
import {navigation, scale} from '../../dist/controls.js';

const small = {file: new URL('../app/assets/home-first-paint.html', import.meta.url), width: 1000, height: 1000};
const wide = {file: new URL('../public/home-first-paint-wide.svg', import.meta.url), width: 2560, height: 1600};
const wideDark = {file: new URL('../public/home-first-paint-wide-dark.svg', import.meta.url), width: 2560, height: 1600};
const styleUrl = 'https://styles.map-jr.org/1/elevation-zero.json';
// The raster layer of shaded relief is left out (#1424, #2266). Linked, its tile never loads in an SVG of a CSS background, and the inline
// picture requests it also where it is hidden. Embedded with `inlineImages`, it adds about 25 KB (gzip) to each file, for a layer at
// opacity 0.1 at this zoom.
const overrides = {natural_earth: {hidden: true}};
// (A render gives `markup`, the picture and the layer of controls, and `css`, the style sheet of the controls and the rule of the dark scheme.)
const render = async ({width, height}, controls, colorScheme = 'light') => renderFirstView({
    // The first view (`firstCamera` of app/utils/home-scenes.ts, with the first style of the demo "styles").
    style: styleUrl, center: [8.33, 47.03], zoom: 10.6, width, height, overrides,
    colorScheme, ...(colorScheme === 'auto' && {darkModeSelector: '.dark'}),
    timeout: 120000, requestTimeout: 30000, ...(controls && {controls: [navigation(), scale()]}),
});
// The SVG and the credits that come after it. The SVG is taken out of the box that the renderer puts around it, and its root gets the
// style `place` in place of the placement of the renderer (#1427); the lines below replace `place` with their own. The box of a picture
// with both schemes has the attribute `data-map-jr-scheme`, which the rule of the dark scheme selects: `scheme` is its value.
const place = 'position:absolute;inset:0;width:100%;height:100%';
const box = /^<div data-map-jr-ssr=""(?: data-map-jr-scheme="([^"]+)")? style="position:absolute;inset:0;overflow:hidden">/;
const split = html => {
    const end = html.indexOf('</svg></div>') + '</svg>'.length, open = box.exec(html);
    if (!open || !/^<svg[^>]*data-map-jr-ssr/.test(html.slice(open[0].length)) || end < 6) throw new Error('[map-jr-gl site] first-paint: the render has no SVG.');
    const own = /^(<svg[^>]*?) preserveAspectRatio="xMidYMid slice" style="[^"]*"/, inner = html.slice(open[0].length, end);
    if (!own.test(inner)) throw new Error('[map-jr-gl site] first-paint: the SVG of the render does not have the placement that this script replaces. Update the pattern `own` to the root of the SVG.');
    const svg = inner.replace(own, (_, start) => `${start} style="${place}"`);
    return {svg, scheme: open[1], credits: html.slice(end + '</div>'.length)};
};

const [a, narrow, b, aDark, narrowDark, bDark, both] = await Promise.all([
    render(small, true), render({width: 390, height: small.height}, true), render(wide),
    render(small, true, 'dark'), render({width: 390, height: small.height}, true, 'dark'), render(wide, false, 'dark'), render(small, false, 'auto'),
]);
const inline = split(both.markup);
if (!inline.svg.includes(`style="${place}"`)) throw new Error('[map-jr-gl site] first-paint: the style of the SVG root is not the one that this script replaces.');
// The rule of the dark scheme of the picture. (The other rules of its `css` are for the plain credits of a render without controls, which the
// file does not use.)
const darkRule = inline.scheme && both.css.match(new RegExp(`[^{}]*\\[data-map-jr-scheme="${inline.scheme}"\\]\\{[^{}]*\\}`))?.[0];
if (!darkRule) throw new Error('[map-jr-gl site] first-paint: the render of both schemes has no rule for the dark scheme. Check `darkModeSelector` and the pattern of `darkRule`.');
// The controls markup of a render: its style sheet and its layer. The compact form has a few more rules (the width of the credits).
const layer = made => ({css: made.css ? made.css.split('\n') : [], html: split(made.markup).credits});
const regular = layer(a), compact = layer(narrow), regularDark = layer(aDark), compactDark = layer(narrowDark);
// The renderer scopes each rule to the layer of its color scheme (a class `map-jr-k…` that differs between light and dark, #3231),
// so the file has the rules of both schemes, each line once.
const css = [...new Set([darkRule, ...[regular, compact, regularDark, compactDark].flatMap(one => one.css)])].join('\n');
// A picture without the root style and without the marker of the server renderer, for a background image.
const file = made => split(made.markup).svg.replace(`style="${place}"`, '').replace(' data-map-jr-ssr=""', '');
const centred = `position:absolute;left:50%;top:50%;width:${small.width}px;height:${small.height}px;margin:-${small.height / 2}px 0 0 -${small.width / 2}px;max-width:none`;
const files = new Map([
    [small.file, `<div class="home-first-small" data-map-jr-scheme="${inline.scheme}">${inline.svg.replace(`style="${place}"`, `style="${centred}"`)}</div><style>${css}</style>`
        + `<div class="home-first-compact home-first-light">${compact.html}</div><div class="home-first-compact home-first-dark">${compactDark.html}</div>`
        + `<div class="home-first-regular home-first-light">${regular.html}</div><div class="home-first-regular home-first-dark">${regularDark.html}</div>`],
    [wide.file, file(b)],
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
