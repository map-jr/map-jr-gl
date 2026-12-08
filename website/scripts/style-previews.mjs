// Renders the pictures of the styles on the home page (components/home/HomeStyles.vue) into public/home/: each style of
// `styles` in the light and the dark scheme, as an SVG of the server renderer of the same view. They are files of the
// repository, so the build needs no network, and the page loads them as images when the section comes into view.
// The view is downtown Los Angeles, where the freeways meet, so that each picture has road shields. `overrides: false` leaves out
// the changes of the styles for a small first view, so the pictures have their labels and shields.
// Run it when the styles or the renderer change: `pnpm --dir website style-previews` (it needs `pnpm build` in the root of the
// repository, and the network). `--check` renders again and exits with 1 when a file differs.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {renderToSVG} from '../../dist/server.js';

// A style with a raster layer (elevation, elevation-radar) embeds its tiles and is about 100 KB with gzip, so the pictures
// show elevation-zero, which has none (about 24 KB each).
export const styles = ['elevation-zero'];
const folder = new URL('../public/home/', import.meta.url);
const view = {center: [-118.25, 34.06], zoom: 11.6, width: 360, height: 240};
mkdirSync(folder, {recursive: true});
let differs = 0;
for (const name of styles) {
    const style = await (await fetch(`https://styles.map-jr.org/1/${name}.json`)).json();
    for (const scheme of ['light', 'dark']) {
        const {svg} = await renderToSVG({
            style, ...view, colorScheme: scheme, globalState: {'color-scheme': scheme},
            // The pictures are images, which load no other file: the raster tiles are embedded.
            inlineImages: true, precision: 0.5, overrides: false, label: `The style ${name}, ${scheme}`,
            timeout: 120000, requestTimeout: 30000,
        });
        const file = new URL(`style-${name}-${scheme}.svg`, folder);
        if (process.argv.includes('--check')) {
            if (!existsSync(file) || readFileSync(file, 'utf8') !== svg) { differs++; console.log(`${file.pathname} differs from a new render.`); }
            continue;
        }
        writeFileSync(file, svg);
        console.log(`Wrote ${file.pathname}: ${Buffer.byteLength(svg)} bytes`);
    }
}
if (process.argv.includes('--check')) {
    console.log(differs ? 'Run "pnpm --dir website style-previews".' : 'The pictures of the styles are current.');
    process.exit(differs ? 1 : 0);
}
