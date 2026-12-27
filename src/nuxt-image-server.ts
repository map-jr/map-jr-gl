/**
 * The Nitro plugin of `<MapJrImage>` (#3395). The module for Nuxt (src/nuxt.ts) adds it to the server. It gives each request
 * `event.context.mapJrImage`, through which the component registers its options in a server render, and it has what the
 * route `/_map-jr/<hash>` (src/nuxt-image-route.ts) does.
 *
 * The registry is the storage `map-jr-image` of Nitro: under the hash, the options of the image and its attribution, and
 * under `<hash>:<ratio>`, the bytes of each image that the route rendered.
 */
import {imageKey, imagePath, stable, type ImageEntry} from './nuxt-image-key.ts';
import type {ImageFontFace} from './nuxt-fonts.ts';
import {cleanCredits} from './server/credits.ts';
// @ts-ignore: the virtual module `#imports` of Nitro, in the server of the application
import {appendResponseHeader, createError, getRequestHeader, setResponseHeader, useStorage} from '#imports';

interface Saved extends ImageEntry { credits?: string[] }
const STORAGE = 'map-jr-image';
// (The fields of `firstViewOptions` that `renderToImage` does not read.)
const NOT_IMAGE = ['attribution', 'controls', 'locale', 'nonce', 'minZoom', 'maxZoom', 'attributionOptions', 'darkModeSelector'];

// One image render at a time in a process, because each render that runs beside another adds about 60 MB (the section
// "Memory" of docs/guide/server-rendering.md). The queue holds no state of a map.
let queue: Promise<unknown> = Promise.resolve();
const oneAtATime = <T>(render: () => Promise<T>): Promise<T> => {
    const run = queue.then(render, render);
    queue = run.catch(() => {});
    return run;
};

// The bounds of the registry in a process (#4071), for a page whose props depend on the request: the new hashes that it writes, the
// length of the JSON of an entry, and the pixel ratios of an entry (each one image in the storage).
const MAX_NEW = 1000, MAX_JSON = 100_000, MAX_RATIOS = 4;
const added = new Set<string>();
let warned = false;

/** The options of `renderToImage` for the description of an entry, without the rasterizer and the pixel ratio. `firstView` is the prop `first-view` (#4577). */
async function imageOptions(entry: Saved) {
    // @ts-ignore: the package refers to itself, which the type check of this project does not resolve
    const server = await import('@map-jr/map-jr-gl/server') as typeof import('./server.ts');
    const o = server.firstViewOptions(entry.description as unknown as import('./page/host.ts').MapDescription, {width: entry.width, height: entry.height, firstView: entry.firstView ?? false}) as unknown as Record<string, unknown>;
    for (const key of NOT_IMAGE) delete o[key];
    return {server, options: o as unknown as import('./server.ts').RenderOptions};
}

/**
 * Registers the fonts of `image.fonts` of the module (src/nuxt-fonts.ts) once with each rasterizer, because Takumi draws a label only
 * in a font that is registered with it (#3396). A font that fails is left out, and the labels in it use the fallback font.
 */
const withFonts = new WeakMap<object, Promise<void>>();
function registerFonts(rasteriser: {registerFont(font: Omit<ImageFontFace, 'file'> & {data: Uint8Array}): Promise<unknown>}): Promise<void> {
    let done = withFonts.get(rasteriser);
    if (!done) withFonts.set(rasteriser, done = (async () => {
        // @ts-ignore: the virtual module of src/nuxt-fonts.ts, which lists the faces and their files in the server assets
        const {fonts} = await import('#map-jr-gl/image-fonts') as {fonts: ImageFontFace[]};
        const assets = useStorage('assets:map-jr-gl-fonts');
        for (const {file, ...face} of fonts) {
            const family = face.name;
            try {
                const data = await assets.getItemRaw(file) as Uint8Array | ArrayBuffer | null;
                if (!data) throw new Error(`the server assets have no file ${file}`);
                await rasteriser.registerFont({...face, data: data instanceof ArrayBuffer ? new Uint8Array(data) : data});
            } catch (cause) {
                // E43396: The image route of `<MapJrImage>` could not register a font of `image.fonts` of the module for Nuxt with Takumi,
                // for example because the file is not a font in a format that Takumi reads (Takumi 2.20 reads WOFF2 and WOFF). The images
                // draw the labels of that font in the fallback font. The cause says what failed.
                console.error(`[map-jr-gl] E43396 <MapJrImage>: Takumi did not take the font "${family}" of mapJr.image.fonts, so the images draw its labels in the fallback font. The cause: ${(cause as Error)?.message ?? cause}`);
            }
        }
    })());
    return done;
}

/** The credits for a page: those of the sources, cleaned, then `customAttribution`. `attribution: false` has none. */
function pageCredits(entry: Saved, sources: string[]) {
    const a = entry.description.attribution as false | AttributionOptions | undefined;
    if (a === false) return [];
    return [...new Set([...sources, ...[a?.customAttribution ?? []].flat()].map(c => cleanCredits(c.trim())).filter(Boolean))];
}
type AttributionOptions = import('./page/host.ts').AttributionOptions;

/** The credits of an entry. A server render of the SVG finds those of the sources once, and the storage keeps them. */
async function credits(key: string, entry: Saved): Promise<string[]> {
    if (entry.credits) return entry.credits;
    if (entry.description.attribution === false) return [];
    try {
        // (Through the queue of the images, and another request may have found them while this one waited.)
        return await oneAtATime(async () => {
            const saved = await useStorage(STORAGE).getItem(key) as Saved | null;
            if (saved?.credits && stable({...saved, credits: undefined}, 'entry') === stable({...entry, credits: undefined}, 'entry')) return entry.credits = saved.credits;
            const {server, options} = await imageOptions(entry);
            // (`renderToSVG` has no option `projection`, which does not change the credits, and warns about it: #5373.)
            delete (options as {projection?: unknown}).projection;
            entry.credits = pageCredits(entry, (await server.renderToSVG(options)).attribution);
            await useStorage(STORAGE).setItem(key, entry);
            return entry.credits;
        });
    } catch (cause) {
        // E23395: The server renders the SVG of a `<MapJrImage>` once to find the credits of its sources, and that render failed, for
        // example because the style did not load. The page shows the image without the credits, and the next server render of the page
        // tries again. The cause says what failed.
        console.error(`[map-jr-gl] E23395 <MapJrImage>: the server render of the attribution failed, so the page shows the image without it. The cause: ${(cause as Error)?.message ?? cause}`);
        return [];
    }
}

/** The entry without the values that are inside themselves, for example in the `metadata` of a layer, because the storage keeps JSON (#5642). */
function withoutCycles(entry: ImageEntry): ImageEntry {
    const path: unknown[] = [];
    // (`this` has the value, so the values of `path` after `this` are not around it.)
    return JSON.parse(JSON.stringify(entry, function (this: unknown, _, v: unknown) {
        if (!v || typeof v !== 'object') return v;
        path.length = path.indexOf(this) + 1;
        if (path.includes(v)) return;
        path.push(v);
        return v;
    }));
}

/**
 * Writes the options of an image into the registry under the key that this function computes from them (#4082), and returns the key
 * and the attribution as HTML. In `nuxt generate`, the image files are prerendered too.
 */
async function register(event: any, entry: ImageEntry): Promise<{key: string; credits: string[]}> {
    const storage = useStorage(STORAGE), key = await imageKey(entry);
    entry = withoutCycles(entry);
    let saved = await storage.getItem(key) as Saved | null;
    const json = stable({...entry, credits: undefined}, 'entry');
    if (!saved || stable({...saved, credits: undefined}, 'entry') !== json) {
        if (!added.has(key) && (added.size >= MAX_NEW || json.length > MAX_JSON || entry.pixelRatios.length > MAX_RATIOS)) {
            // E4071: The registry of `<MapJrImage>` in this server process is full (1000 new images), or the options of an image are
            // larger than 100 000 characters of JSON or have more than 4 pixel ratios. The image is not registered: the route answers 404
            // for it, and the browser draws the map instead. Props that depend on the request make a new image for each request.
            if (!warned) { warned = true; console.warn('[map-jr-gl] E4071 <MapJrImage>: the server does not register this image, because the registry has 1000 new images in this process, or the options have more than 100 000 characters of JSON or more than 4 pixelRatios. The browser draws the map instead. Do not make the props depend on the request.'); }
            return {key, credits: []};
        }
        // (Another entry under the same key, which only a collision of SHA-256 makes: the entry of this render replaces it and its images.)
        if (saved) await Promise.all(saved.pixelRatios.map(r => storage.removeItem(`${key}:${r}`)));
        added.add(key);
        await storage.setItem(key, saved = entry);
    }
    // (The prerenderer of Nitro sends this header with each request, and it reads the same header of the response for more routes,
    // as `prerenderRoutes()` of Nuxt writes it.)
    if (getRequestHeader(event, 'x-nitro-prerender')) {
        const paths = [...saved.pixelRatios.map(r => imagePath(key, saved!.format, r)), `/_map-jr/${key}.json`];
        appendResponseHeader(event, 'x-nitro-prerender', paths.map(encodeURIComponent).join(', '));
    }
    return {key, credits: await credits(key, saved)};
}

/** The route `/_map-jr/<hash>.<ext>`, `/_map-jr/<hash>-<ratio>x.<ext>` and `/_map-jr/<hash>.json`: only a hash that a page registered. */
async function serve(event: any) {
    const m = /^([0-9a-f]{32})(?:-(\d+(?:\.\d+)?)x)?\.(jpg|png|webp|json)$/.exec(String(event.path).split('?')[0].split('/').pop()!);
    const storage = useStorage(STORAGE), key = m?.[1], entry = key && await storage.getItem(key) as Saved | null;
    const ratio = Number(m?.[2] ?? 1), json = m?.[3] === 'json';
    if (!entry || !json && (imagePath(key!, entry.format, ratio) !== `/_map-jr/${m![0]}` || !entry.pixelRatios.includes(ratio))) {
        throw createError({statusCode: 404, statusMessage: 'Not Found'});
    }
    if (json) return {attribution: await credits(key!, entry)};
    const id = `${key}:${ratio}`;
    let image = await storage.getItemRaw(id) as Uint8Array | ArrayBuffer | null;
    if (!image) image = await oneAtATime(async () => {
        // (Another request rendered it while this one waited.)
        const done = await storage.getItemRaw(id) as Uint8Array | null;
        if (done) return done;
        const {server, options} = await imageOptions(entry);
        // @ts-ignore: the virtual module of src/nuxt.ts, which rejects with E3392 when the build of Takumi is not installed
        const {getRasteriser} = await import('#map-jr-gl/image-rasteriser');
        const rasteriser = await getRasteriser();
        await registerFonts(rasteriser);
        const made = await server.renderToImage({...options, format: entry.format, quality: entry.quality, pixelRatio: ratio, rasteriser});
        await storage.setItemRaw(id, made.image);
        if (!entry.credits) await storage.setItem(key!, {...entry, credits: pageCredits(entry, made.attribution)});
        return made.image;
    });
    setResponseHeader(event, 'content-type', 'image/' + entry.format);
    setResponseHeader(event, 'cache-control', 'public, max-age=86400');
    return image instanceof ArrayBuffer ? new Uint8Array(image) : image;
}

/**
 * The plugin: each request gets the function that registers an image, for the component, and the function of the route.
 * (The route reaches this file through the request, so that the server code is one file and the route has no chunk to share.)
 */
export default function mapJrImagePlugin(nitroApp: any) {
    nitroApp.hooks.hook('request', (event: any) => {
        event.context.mapJrImage = {register: (entry: ImageEntry) => register(event, entry), serve: () => serve(event)};
    });
}
