// The catalog of Make with MapLibre (https://makewithmaplibre.com/catalog.json, CC BY 4.0, by Birk Skyum), which gives
// the lists of ecosystem.mjs, plugins.mjs and styles.mjs. The catalog is downloaded at run time into .cache/catalog
// and kept for a day; nothing of it is committed. When the download fails, the copy in .cache is used.
// `node test/conformance/plugins.mjs --uncovered` lists the entries for MapLibre GL JS that no tool covers.
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import path from 'node:path';

export const CATALOG_URL = 'https://makewithmaplibre.com/catalog.json';
/** The line that the license of the catalog asks for, in Markdown. */
export const CREDIT = 'The lists of packages and styles come from the catalog of [Make with MapLibre (makewithmaplibre.com), by Birk Skyum](https://makewithmaplibre.com/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with a few entries of this project that the catalog does not have.';
const root = path.resolve(import.meta.dirname, '../..'), file = path.join(root, '.cache/catalog/catalog.json');
const DAY = 24 * 3600e3, MAX_BYTES = 20e6;

/** The catalog as JSON: from .cache when it is less than a day old, else downloaded (or the old copy on failure). */
export async function loadCatalog() {
    const fresh = existsSync(file) && Date.now() - statSync(file).mtimeMs < DAY;
    if (!fresh) {
        try {
            const res = await fetch(CATALOG_URL, {signal: AbortSignal.timeout(30000)});
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const text = await res.text();
            if (text.length > MAX_BYTES) throw new Error(`the file has ${text.length} bytes`);
            const json = JSON.parse(text);
            if (!Array.isArray(json.libraries) || !Array.isArray(json.basemaps)) throw new Error('the file has no "libraries" or "basemaps"');
            mkdirSync(path.dirname(file), {recursive: true});
            writeFileSync(file, text);
            return json;
        } catch (e) {
            if (!existsSync(file)) throw new Error(`catalog.mjs: ${CATALOG_URL} could not be downloaded (${e.message}), and .cache/catalog/catalog.json does not exist. Check the network and run again.`);
            console.warn(`catalog.mjs: ${CATALOG_URL} could not be downloaded (${e.message}); the copy in .cache/catalog of ${new Date(statSync(file).mtimeMs).toISOString().slice(0, 10)} is used.`);
        }
    }
    return JSON.parse(readFileSync(file, 'utf8'));
}

const npmName = url => /^https:\/\/www\.npmjs\.com\/package\/((?:@[\w.-]+\/)?[\w.-]+)\/?$/.exec(url ?? '')?.[1];
/** The libraries for MapLibre GL JS without an npm package, which no tool can read. */
export const glJsWithoutNpm = catalog => catalog.libraries.filter(l => l.renderers?.includes('MapLibre GL JS') && !npmName(l.npm)).map(l => l.slug);
/** The libraries for MapLibre GL JS that are on npm, as `{name, slug, kind, group, frameworks, repository}`. */
export function glJsLibraries(catalog) {
    return catalog.libraries.filter(l => l.renderers?.includes('MapLibre GL JS') && npmName(l.npm))
        .map(l => ({name: npmName(l.npm), slug: l.slug, kind: l.kind, group: l.group, frameworks: l.frameworks ?? [], repository: l.repository}));
}
/** The plugins among them (the kind "plugin"). */
export const glJsPlugins = catalog => glJsLibraries(catalog).filter(l => l.kind === 'plugin');
/**
 * The free basemaps, as `{slug, name, type, style}`. `style` is the URL of the style, or for an entry that has only
 * tiles (`tileUrl`, of the type "raster" or "terrain") a small style that draws them.
 */
export function freeBasemaps(catalog) {
    return catalog.basemaps.filter(b => b.free && (b.styleUrl || b.tileUrl)).map(b => ({slug: b.slug, name: b.name, type: b.type,
        style: b.styleUrl ?? tileStyle(b)}));
}
function tileStyle(b) {
    const source = {type: b.type === 'terrain' ? 'raster-dem' : 'raster', tiles: [b.tileUrl], tileSize: b.tileSize ?? 256, maxzoom: 14, ...(b.encoding ? {encoding: b.encoding} : {})};
    const layer = b.type === 'terrain' ? {id: 'tiles', type: 'hillshade', source: 'tiles'} : {id: 'tiles', type: 'raster', source: 'tiles'};
    return {version: 8, sources: {tiles: source}, layers: [{id: 'background', type: 'background', paint: {'background-color': '#fff'}}, layer]};
}
