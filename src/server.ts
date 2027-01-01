import type {LngLatBoundsInput} from './geo/lnglat.ts';
import {EXTENT, MAX_PITCH, TILE_SIZE, projectionOf, type TileID, demLevel, fitBox, flatName, typeOf, globeStops, globenessAt, groundHeight, heightsChanged, sides, toLngLat, type HeightGrid, type LngLatLike, type PaddingInput} from './geo/geo.ts';
import {EngineTransform as Transform} from './geo/engine-transform.ts';
import {FIRST_VIEW_KEY, applySSROverrides, type FirstViewOverrides, compileLayer, loadSprite, promoteIds, geometrySeeds, mltSources, resolveStyle, tileURL, type CompiledLayer, type Sprite} from './style/style.ts';
import {TileBuilder, type ElevationTile} from './tiles/tiles.ts';
import {encodePNG, reliefTile, shadeTile, tileImage} from './server/hillshade.ts';
import {type Shaded, warpParts, warpView} from './server/warp.ts';
import {filterForm} from './server/filter-form.ts';
import {camera as flatCamera} from './geo/reproject.ts';
import {withRaised} from './geo/raised-tiles.ts';
import {covering, fit as globeFit, frame, globePath, glyphSecond, hidden, points, side, sphere, toLngLat as globeLngLat, toMerc, toScreen} from './geo/globe.ts';
import type {TileImage, TileIR} from './tiles/tile.ts';
import {CollisionGrid, LineLists, moveLabel, placeLabels, renderItems, seenOf, type RenderItem} from './labels/placement.ts';
import {CANVAS_SCALE, codeRanges, DEFAULT_FONT, EM, EstimateShaper, loadColumns, readGlyphs, UPRIGHT} from './labels/text.ts';
import {dataTypeError, extended, withData} from './style/described.ts';
import {badSelector, escapeXML, isStylePair, styleFor, fillTemplate, svgSize, templateSlots, VARIANT} from './style/markers.ts';
import {styleClasses} from './server/clean-svg.ts';
import {type SVGParts, type SVGScene, HILLSHADE, svgParts, joinSVG, cleanCredits, scopeIds} from './server/svg.ts';
import type {DemEncoding} from './tiles/elevation.ts';
import {type Shared, mergeSchemes, sharedFetch} from './server/schemes.ts';
import {fontFaceRules} from './server/font-face.ts';
import {cssFamilies, derefLayers, fontFaces, splitFontKey, startsGeneric, type FontFaces, type FontSource} from './style/resolve.ts';
import {imageCredits} from './server/image-credits.ts';
import {controlsParts, darkScope, textKey} from './server/server-controls.ts';
import {ATTRIBUTES, VIEW_FIELDS, attributeOf, readAttribute} from './page/element-attributes.ts';
import type {AttributionOptions, ColorScheme, ControlSpec, MapDescription, SpriteInput} from './page/host.ts';
import {unset, type Given} from './page/unset.ts';
import {sizeSheet} from './page/visible.ts';
import {compileFor, pickImage, useColorNames, IMAGE_IN_TEXT, IMAGE_OR} from './style/expr.ts';
import {NAMED} from './style/color-names.ts';
import {styleImages, STYLE_IMAGES} from './style/style-images.ts';
import type {ImageDecoder} from './tiles/exact-pixels.ts';
import {httpError, requestError} from './tiles/requests.ts';
import {notJSON} from './tiles/bounds.ts';
import {PM_PREFIX, fetchTile} from './tiles/tile-fetch.ts';
import {decodeImage, decodePNG, imageSize, decodeWebPLossless, pngTranslucent} from './server/webp.ts';
export {decodePNG, decodeWebPLossless, type ImageDecoder};
// The server has no canvas to ask for the value of a color name: it takes the table (#72).
useColorNames(NAMED);

/**
 * The view of `renderToSVG`, `renderFirstView` and `renderToImage`: `center` and `zoom`, or `bounds` to fit. With
 * `bounds`, `center` and `zoom` can be left out, and they have no effect.
 */
export type RenderView = {center: LngLatLike; zoom: number} | {bounds: LngLatBoundsInput};

/**
 * The options of `renderToSVG`: the members of `RenderOptionsBase` and a view (`RenderView`), which is `center` and
 * `zoom`, or `bounds`.
 */
export type RenderOptions = RenderOptionsBase & RenderView;

/** The settings of `firstView` of the render options, for all layers: the keys of `metadata["map-jr:first-view"]` at the root of the style. */
export interface FirstViewSettings {
    /** The grid in pixels to which the points of fills and lines are rounded, from 0.01 to 10. */
    precision?: number;
    /** How much of the shape of fills and lines to drop, in pixels, for each layer that sets no `simplify`. */
    simplify?: number;
    /** The size in pixels under which a fill or a line is left out, for each layer that sets no `minSize`. */
    minSize?: number;
    /** How many zoom levels lower than usual the vector tiles are, as a whole number of 0 or more. */
    tileZoomOffset?: number;
}

/** The members of `RenderOptions`, with `center` and `zoom` optional. `RenderOptions` adds that a view is required. */
export interface RenderOptionsBase {
    /**
     * The style: a style object, the URL of a style, or `{light, dark}` with one of them for each color scheme.
     * Of `{light, dark}`, the server renders `dark` when `colorScheme` is `'dark'`, and `light` otherwise.
     * With `colorScheme: 'auto'`, `renderFirstView` and `renderElement` render both.
     */
    style: unknown;
    /** The color scheme to draw: `'light'`, `'dark'` or `'auto'`. With `'auto'`, `renderFirstView` and `renderElement` draw both schemes, and the other functions draw `'light'`. */
    colorScheme?: ColorScheme;
    /**
     * Values for the `global-state` expressions of the style, by name. A value here
     * overrides the default in `state` of the style; a name that is left out or set to `null` uses the default. Unless
     * `globalState` sets it, the global state `color-scheme` is the scheme, as in the map. The server has no browser, so
     * `'auto'` and no value are `'light'` here, while the map follows `prefers-color-scheme` for `'auto'`. `renderFirstView`
     * and `renderElement` render `'auto'` with `'light'` and with `'dark'`, and the browser shows one of the two.
     */
    globalState?: Record<string, unknown> | null;
    /** The center of the view, `[lng, lat]`. Required without `bounds`; `bounds` overrides it. */
    center?: LngLatLike;
    /** The zoom level of the view. Required without `bounds`; `bounds` overrides it. */
    zoom?: number;
    /**
     * The bearing of the view in degrees.
     * @default 0
     */
    bearing?: number;
    /**
     * The pitch of the view in degrees, from 0 to `maxPitch`. A larger value is drawn at `maxPitch`.
     * @default 0
     */
    pitch?: number;
    /**
     * The largest pitch in degrees. A `pitch` above it is drawn at it, and the limit is at most 180.
     * @default 60
     */
    maxPitch?: number | null;
    /**
     * How many times larger text and icons are drawn. A value that is not a number above 0 counts as 1.
     * @default 1
     */
    scaleFactor?: number | null;
    /**
     * The roll of the view in degrees.
     * @default 0
     */
    roll?: number;
    /** A box `[west, south, east, north]` to fit into the view. It overrides `center` and `zoom`. */
    bounds?: LngLatBoundsInput;
    /**
     * The space in CSS pixels between `bounds` and the sides of the image: one number, or `{top, right, bottom, left}`.
     * @default 0
     */
    padding?: PaddingInput;
    /**
     * The highest zoom level for a view of `bounds`.
     * In `renderFirstView`, `maxZoom` is the default.
     * @default 22
     */
    fitMaxZoom?: number | null;
    /**
     * The space in CSS pixels that the map keeps free at its sides, which is `padding` in the description. The center of the view is in the middle of what is left, and a fit to `bounds` fits into it.
     * @default 0
     */
    viewPadding?: PaddingInput | null;
    /**
     * Whether copies of the world are drawn beside it. With `false`, the view stays inside -180 to 180 degrees of longitude.
     * @default true
     */
    renderWorldCopies?: boolean | null;
    /** The box that the view cannot leave. */
    maxBounds?: LngLatBoundsInput | null;
    /**
     * The height in meters above sea level of the point at the center, from -11000 to 100000. The camera keeps its distance and its pitch from that point.
     * @default 0
     */
    centerElevation?: number | null;
    /** The width in CSS pixels, at most 16384. */
    width: number;
    /** The height in CSS pixels, at most 16384. */
    height: number;
    /**
     * Images for the layers, by name: an SVG document as a string, or `{image, width, height}`.
     * An SVG with slots (`{{name}}`) is a template. An image that is not an SVG document is not rendered.
     */
    images?: Record<string, string | {image: string; width?: number; height?: number}>;
    /**
     * The CSS font family of labels.
     * @default the `@default` of {@link MapSetup.fontFamily} in the main API
     */
    fontFamily?: string;
    /**
     * Web fonts for labels, by their name in `text-font`. `renderFirstView`
     * writes an `@font-face` rule for each font of these and of the style, so that the first view shows the labels in them. The
     * server does not load a font. An URL that is not `http:`, `https:` or `data:`, or whose host is not in `allowHosts`, is left out with a warning.
     */
    fonts?: FontFaces;
    /**
     * What the map shows, for screen readers. Say what the map shows, for example "Map of the hotels in Bern".
     * The image of `renderToImage` has no label.
     * @default 'Map'
     */
    label?: string;
    /** A function that returns `false` for the id of each layer to leave out. */
    layerFilter?: (layerId: string) => boolean;
    /**
     * Whether the SVG contains the raster tiles and the icons, instead of links to them.
     * A rasterized SVG needs it. `renderToSVG` always embeds the raster tiles of a PMTiles archive, because a browser cannot load a
     * `pmtiles://` URL. `renderFirstView` and `renderElement` leave a raster layer of an archive out with the warning E2434 unless
     * `inlineImages` is set, and the map draws it when it takes over.
     * `renderToImage` always embeds them and does not take this option.
     * @default false
     */
    inlineImages?: boolean;
    /**
     * Whether icons and raster tiles are loaded in high density (@2x). In `renderToImage`, the
     * default is `true` when `pixelRatio` is above 1.
     * @default false
     */
    highDensity?: boolean;
    /**
     * A function that returns an SVG icon for an image name that the sprite does not have. It returns `undefined` for a name that
     * it does not handle. It is the server counterpart of `map.setMissingStyleImageResolver`.
     */
    resolveImage?: (name: string) => {svg: string; width: number; height: number} | undefined;
    /**
     * Changes of layers for the server render, by the id of the layer. The values are the same as `map-jr:first-view` in the metadata of a
     * layer, for example `{building: {hidden: true}, 'road-minor': {minzoom: 15}}`. A value here overrides the value in
     * the style, and `false` ignores every `map-jr:first-view` of the style.
     */
    overrides?: false | Record<string, FirstViewOverrides>;
    /**
     * Whether the image shows less detail, by the settings of the style for a first view. These are `metadata["map-jr:first-view"]` of its layers
     * and of its root, and the larger defaults of `simplify` and `minSize`. An object applies them too, and its values
     * come before those of the root of the style. `false` draws the style as the map draws it.
     * @default `false`, and `true` in `renderFirstView` and `renderElement`
     */
    firstView?: boolean | FirstViewSettings;
    /** Sources to add to the style, by id. */
    sources?: Record<string, object>;
    /** Layers to add to the style. */
    layers?: ({id: string; before?: string} & Record<string, unknown>)[];
    /**
     * Sprites to add to the style, for example
     * `[{id: 'pins', url: 'https://example.com/sprites/pins'}]`. An `icon-image` names an image of such a sprite as `id:name`.
     * A relative URL is relative to the URL of the style.
     */
    sprite?: SpriteInput[];
    /** 3D terrain, which replaces the `terrain` of the style, or `null` for none. */
    terrain?: object | null;
    /** The sky, which replaces the `sky` of the style, or `null` for none. */
    sky?: object | null;
    /** The light, which replaces the `light` of the style, or `null` for the default light. */
    light?: object | null;
    /** GeoJSON data, by the id of the source. */
    data?: Record<string, unknown>;
    /**
     * The function that loads each file.
     * @default globalThis.fetch
     */
    fetch?: typeof fetch;
    /**
     * The most time in milliseconds for all requests of one render. The render rejects when the time is over, and `0` sets no limit.
     * @default 30000
     */
    timeout?: number;
    /**
     * The most time in milliseconds for one request. The render rejects when a request takes longer, and `0` sets no limit.
     * @default 10000
     */
    requestTimeout?: number;
    /**
     * The largest response in bytes, after decompression, or `0` for no limit. The render rejects for a larger body, and `0` sets no limit.
     * @default 0
     */
    maxBytes?: number;
    /**
     * The most tiles from one source. The render rejects when a source needs more, and `0` sets no limit.
     * A view needs many tiles when it is large, or when its `pitch` is high with a low `zoom`.
     * @default 1000
     */
    maxTiles?: number;
    /**
     * The host names that the render can request, for example `['tiles.openfreemap.org']`. The render rejects for a request or a redirect to another host, and for a URL with no host
     * name, such as a `file:` or `blob:` URL. A `data:` URL reaches no host and passes. Without it, all hosts are allowed.
     */
    allowHosts?: string[];
    /**
     * A function that decodes images other than PNG and lossless WebP. The render calls it for elevation tiles, for raster tiles with alpha in a warped view,
     * and for an `image` source that lacks a `width` or a `height`, which the render then reads from the decoded image.
     * It returns `{width, height, data}` with RGBA bytes.
     */
    decodeImage?: ImageDecoder;
    /**
     * How many zoom levels lower than usual the vector tiles are, as a whole number.
     * With 2, a render at zoom 12 uses tiles of zoom 10, which makes the SVG smaller and coarser; a negative value loads more detailed tiles.
     * @default 0
     */
    tileZoomOffset?: number;
    /**
     * The grid in pixels to which the points of fills and lines are rounded, from 0.01 to 10. A larger step writes
     * fewer bytes, and a point moves by up to half of it. A page that shows a first view larger than `width` by `height` (an
     * element that is larger, or `bounds`) shows the step larger by the same factor. It overrides `precision` in `map-jr:first-view` of a layer
     * and of the style, and `overrides` of a layer overrides it.
     * The default is 1 in `renderFirstView` and `renderElement`.
     * @default `0.25`, and `0.5` with pitch, 3D terrain or the globe
     */
    precision?: number;
}
/** The result of `renderToSVG`. */
export interface RenderResult {
    /** The SVG document. */
    svg: string;
    /** The URLs of the tiles in view. The tiles of a PMTiles archive are not in the list. Write them as `<link rel="preload" as="fetch" crossorigin>` so that the browser loads them early. */
    tiles: string[];
    /** The attribution of the sources in view, as HTML. Show it with the image. */
    attribution: string[];
}

/**
 * A `fetch` that keeps the limits of the options: the time for all requests and for one request, the size of a body,
 * and the allowed hosts. (The style, its sources and its tiles can come from another party.) It reads each body
 * itself, so that a body that does not end, or that is too large, stops the request.
 */
/** Shortens a URL for a message: a `data:` URL shows its media type and length, any URL is cut at 200 characters, and control characters are escaped (#3220). */
function show(url: string): string {
    const esc = (t: string) => t.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
    if (/^data:/i.test(url)) return esc(`${url.slice(0, Math.min(url.search(/[,;]/) < 0 ? 5 : url.search(/[,;]/), 60))}…`) + ` (${url.length} characters)`;
    return url.length > 200 ? `${esc(url.slice(0, 200))}… (${url.length} characters)` : esc(url);
}

/** Throws when "allowHosts" (`hosts`, in lower case) refuses `url`. */
function checkHost(hosts: string[] | undefined, url: string) {
    let u: URL | undefined;
    try { u = new URL(url); } catch { /* not a complete URL: no host */ }
    // A `data:` URL reaches no host, so it passes; "maxBytes" still counts its body (#3204). A `blob:` URL does not pass:
    // it reads a blob that the process of the server made, which a style must not reach.
    if (!hosts || u?.protocol === 'data:') return;
    if (u?.protocol !== 'http:' && u?.protocol !== 'https:') throw new Error(`[map-jr-gl] E3204 server render: "allowHosts" refuses ${show(url)}, because only an http: or https: URL of a listed host, or a data: URL, passes. Write an http: or https: URL of a host in "allowHosts", or a data: URL.`);
    if (!hosts.includes(u.hostname)) throw new Error(`[map-jr-gl] E20025 server render: the host of ${show(url)} is not in "allowHosts". Add "${u.hostname}" to "allowHosts" if the render can request it.`);
}

/** A `fetch` with a third argument: a limit of the bytes of the body (decoded) for this request, below "maxBytes" (#3689). */
type CappedFetch = (input: Parameters<typeof fetch>[0], init?: RequestInit, cap?: number) => Promise<Response>;

function limitedFetch(o: RenderOptionsBase, fetchFn: typeof fetch): CappedFetch {
    const total = o.timeout ?? 30000, each = o.requestTimeout ?? 10000, max = o.maxBytes ?? 0;
    for (const [name, v] of [['timeout', total], ['requestTimeout', each], ['maxBytes', max]] as const)
        if (!(v >= 0)) throw new Error(`[map-jr-gl] E25 server render: "${name}" is ${v}. Pass a number that is 0 (no limit) or more.`);
    if (o.allowHosts && !(Array.isArray(o.allowHosts) && o.allowHosts.every(h => typeof h === 'string' && /^[^/:@\s]+$/.test(h))))
        throw new Error(`[map-jr-gl] E10025 server render: "allowHosts" is ${JSON.stringify(o.allowHosts)}. Pass a list of host names without a scheme, a port or a path, for example ["tiles.example.com"].`);
    const hosts = o.allowHosts?.map(h => h.toLowerCase());
    const end = total ? Date.now() + total : Infinity, check = (url: string) => checkHost(hosts, url);
    return async (input, init, cap) => {
        // The smaller of "maxBytes" and the limit of the request.
        const limit = cap && (!max || cap < max) ? cap : max;
        if (!total && !each && !limit && !hosts) return fetchFn(input, init);
        let url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        const first = url, ac = new AbortController(), left = end - Date.now(), whole = left < (each || Infinity);
        let timer: ReturnType<typeof setTimeout> | undefined;
        const late = new Promise<never>((_, reject) => {
            if (!whole && !each) return;
            timer = setTimeout(() => {
                reject(new Error(whole
                    ? `[map-jr-gl] E30025 server render: the requests took longer than the "timeout" of ${total} ms; the request to ${show(first)} was not complete. Pass a larger "timeout", or 0 for no limit.`
                    : `[map-jr-gl] E40025 server render: the request to ${show(first)} took longer than the "requestTimeout" of ${each} ms. Pass a larger "requestTimeout", or 0 for no limit.`));
                ac.abort();
            }, Math.max(0, whole ? left : each));
        });
        init?.signal?.addEventListener('abort', () => ac.abort());
        const load = async () => {
            let res: Response;
            for (let hop = 0; ; hop++) {
                check(url);
                res = await fetchFn(url, {...init, signal: ac.signal, ...(hosts && {redirect: 'manual' as const})});
                // A `fetch` that followed a redirect itself says where the response came from.
                if (res.url) check(res.url);
                const to = hosts && res.status > 300 && res.status < 400 && res.headers.get('location');
                if (!to) break;
                if (hop > 4) throw new Error(`[map-jr-gl] E50025 server render: the request to ${show(first)} was redirected more than 5 times.`);
                void res.body?.cancel();
                url = new URL(to, url).href;
            }
            if (!res.body) return res;
            // (The limit of a request stops the reading as "maxBytes" does, and the request is aborted.)
            // E13689: A glyph file of the style is larger than 1 MB after decompression, or its `Content-Length` header is larger, so the
            // server stops reading it. When "maxBytes" is smaller than 1 MB, a larger file gives E60025 instead. The render does not reject:
            // the warning E3689 gives this text as its reason, and the labels of the file have estimated widths.
            const large = () => (ac.abort(), new Error(limit === max ? `[map-jr-gl] E60025 server render: the response of ${show(first)} is larger than "maxBytes" (${max} bytes). Pass a larger "maxBytes", or leave the source out of the style.` : `[map-jr-gl] E13689 server render: the glyph file ${show(first)} is larger than ${limit} bytes, the most that the render reads of a glyph file.`));
            if (limit && +(res.headers.get('content-length') ?? 0) > limit) { void res.body.cancel(); throw large(); }
            const reader = res.body.getReader(), parts: Uint8Array[] = [];
            for (let size = 0; ;) {
                const {done, value} = await reader.read();
                if (done) break;
                if (limit && (size += value.length) > limit) { void reader.cancel(); throw large(); }
                parts.push(value);
            }
            return new Response(new Blob(parts as BlobPart[]), {status: res.status, statusText: res.statusText, headers: res.headers});
        };
        try { return await Promise.race([late, load()]); } finally { clearTimeout(timer); }
    };
}

/**
 * Renders the first frame of a map as SVG without a browser, for server-side rendering, a static export or a social image.
 * @returns A promise of the SVG, the URLs of the tiles and the credits. It rejects when the style or a limit of the options fails.
 */
export async function renderToSVG(o: RenderOptions): Promise<RenderResult> {
    checkOptions('renderToSVG', o, RENDER_OPTIONS);
    const {view: _view, parts: _parts, resources: _resources, ...result} = await renderView(o);
    // Inkscape 1.2 reads the reference of `<use>` and `<image>` from `xlink:href` only (#5515). Browsers read both names. `escapeXML`
    // escapes each quote in a value and in a text, so ` href="` is always an attribute.
    const svg = result.svg.replace(/ href="/g, ' xlink:href="');
    return {...result, svg: svg === result.svg ? svg : svg.replace('>', ' xmlns:xlink="http://www.w3.org/1999/xlink">')};
}

/** A box of `LngLatBoundsInput` as `[west, south, east, north]`. */
function box(bounds: LngLatBoundsInput) {
    const b = (bounds as {toArray?(): unknown[]}).toArray?.() ?? bounds as unknown[];
    return b.length > 2 ? b as number[] : [...toLngLat(b[0] as LngLatLike), ...toLngLat(b[1] as LngLatLike)];
}

/**
 * The center and the zoom that fit `bounds`, with `padding` around it, into a view of `width` by `height` CSS pixels, up to `maxZoom`.
 * `own` is the padding of the view (`padding` of the description), which moves the center already: the box fits into the part that
 * it leaves free, as `cameraForBounds` of the map does.
 */
function fitBounds(bounds: LngLatBoundsInput, padding: PaddingInput | undefined, width: number, height: number, maxZoom = 22, own?: PaddingInput | null, bearing = 0, proj?: Transform['proj']) {
    const p = sides(padding), o = sides(own ?? 0);
    return fitBox(box(bounds), width, height, p.map((v, i) => v + o[i]), p, maxZoom, bearing, undefined, proj);
}

const BASE64 = new TextEncoder().encode('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/');
/**
 * The bytes as a `data:` URL of the type `type`. The URL is written as bytes and made a string once: `btoa` of a binary string took
 * 17 times as long and left three copies of each tile for the garbage collector (#3354).
 */
function base64(bytes: Uint8Array, type: string) {
    const head = new TextEncoder().encode(`data:${type};base64,`), n = bytes.length, out = new Uint8Array(head.length + Math.ceil(n / 3) * 4);
    out.set(head);
    let j = head.length, i = 0;
    for (; i + 2 < n; i += 3) {
        const v = bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2];
        out[j++] = BASE64[v >> 18]; out[j++] = BASE64[v >> 12 & 63]; out[j++] = BASE64[v >> 6 & 63]; out[j++] = BASE64[v & 63];
    }
    if (i < n) {
        const v = bytes[i] << 16 | (i + 1 < n ? bytes[i + 1] << 8 : 0);
        out[j++] = BASE64[v >> 18]; out[j++] = BASE64[v >> 12 & 63]; out[j++] = i + 1 < n ? BASE64[v >> 6 & 63] : 61; out[j] = 61;
    }
    return new TextDecoder().decode(out);
}

/** The width and height in the header of a PNG (the first 24 bytes), or `undefined` for bytes that are not a PNG header. */
function pngSize(b: Uint8Array): [number, number] | undefined {
    if (b.length < 24 || b[0] !== 0x89 || b[1] !== 0x50 || b[2] !== 0x4e || b[3] !== 0x47) return;
    const v = new DataView(b.buffer, b.byteOffset), w = v.getUint32(16), h = v.getUint32(20);
    return w && h ? [w, h] : undefined;
}

/** The type of an image by its first bytes: JPEG, WebP, AVIF, or else PNG (the types of the raster tiles of a PMTiles archive). */
const imageType = (b: Uint8Array) => b[0] === 0xff ? 'image/jpeg' : b[0] === 0x52 ? 'image/webp' : b[4] === 0x66 ? 'image/avif' : 'image/png';

/** Whether the header of a raster tile (PNG or WebP) allows pixels with alpha (#3633). */
function alphaOf(b: Uint8Array) {
    const tag = (o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
    if (tag(0) === 'RIFF' && tag(8) === 'WEBP') return tag(12) === 'VP8X' ? !!(b[20] & 0x10) : tag(12) === 'VP8L' && !!(b[24] & 0x10);
    if (!pngSize(b)) return false;
    if (b[25] === 4 || b[25] === 6) return true;
    // (A palette or a gray image has alpha in a chunk tRNS before its pixels.)
    for (let o = 8; o + 8 <= b.length && tag(o + 4) !== 'IDAT'; o += 12 + new DataView(b.buffer, b.byteOffset + o, 4).getUint32(0)) if (tag(o + 4) === 'tRNS') return true;
    return false;
}

// The warning about a `pitch` that is not a number is shown once per process; it holds no state of a map.
let warnedPitch = false;
// The warnings about a projection and a layer that the server render does not draw are shown once per process (#3208).
let warnedProjection = false, warnedExtrusion = false, warnedRoofs = false;
// The limits of the glyph files of a render (#3689): at most GLYPH_FILES_RENDER files of GLYPH_BYTES each. The library keeps no
// cache of them (the owner's decision in #3689): a caller caches them with its "fetch".
const GLYPH_FILES_RENDER = 32, GLYPH_BYTES = 1 << 20;
// The kana and the ideographs (#3674), and the median middle of their ink in the glyph files of Noto Sans CJK, in pixels at 24 px
// (`top` minus half the height: -19 in each file of "NotoCJK" of the render tests of MapLibre GL JS, from 3000-30FF to 8F00-8FFF).
const KANA_IDEOGRAPH = /[\u3041-\u30FA\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/, NOTO_MIDDLE = -19,
    // A horizontal CJK glyph of the browser sits on the baseline of the SVG text, and its ink is where that of a glyph file with the
    // middle -18 is (#3762, measured in the render tests: the files of "NotoCJK" (-19) are 1 px too high at 24 px, and those of
    // "Arial Unicode MS" (-17) 1 px too low; -18 scores better than -19 and -17 in each fixture of horizontal CJK that moves).
    LINE_MIDDLE = -18;
// The hosts of glyph files that warned E3689, each once per process (at most 100), and no state of a map.
const warnedGlyphs = new Set<string>();
// The options that warned E3184, each once per process (no state of a map).
const warnedOptions = new Set<string>();

// The options that each render function reads (#3303). Each list is kept equal to the members of its interface by
// the unit test "server-unknown-options": add a member to both.
const RENDER_OPTIONS = ['style', 'colorScheme', 'globalState', 'center', 'zoom', 'bearing', 'pitch', 'maxPitch', 'scaleFactor', 'roll', 'bounds', 'padding', 'fitMaxZoom', 'viewPadding', 'renderWorldCopies', 'maxBounds', 'centerElevation',
    'width', 'height', 'images', 'fontFamily', 'fonts', 'label', 'layerFilter', 'inlineImages', 'highDensity', 'resolveImage', 'overrides', 'firstView', 'sources', 'layers', 'sprite', 'terrain', 'sky', 'light', 'data', 'fetch', 'timeout', 'requestTimeout',
    'maxBytes', 'maxTiles', 'allowHosts', 'decodeImage', 'tileZoomOffset', 'precision'];
const FIRST_VIEW_OPTIONS = [...RENDER_OPTIONS, 'attribution', 'controls', 'locale', 'nonce', 'minZoom', 'maxZoom', 'projection', 'attributionOptions', 'darkModeSelector', 'controlsOnly'];
// ("inlineImages" is not an option of `renderToImage`, but it has its own warning, E1582.)
const IMAGE_OPTIONS = [...RENDER_OPTIONS, 'rasteriser', 'format', 'quality', 'pixelRatio', 'projection', 'attribution'];
const ELEMENT_OPTIONS = ['maxPitch', 'label', 'layerFilter', 'inlineImages', 'highDensity', 'resolveImage', 'overrides', 'firstView', 'fetch', 'timeout', 'requestTimeout', 'maxBytes', 'maxTiles', 'allowHosts', 'decodeImage', 'tileZoomOffset', 'precision',
    'width', 'height', 'attribution', 'terrain', 'attributes', 'controlsOnly'];
// Objects that a render function made from options that were already checked, so that the inner call does not warn again.
const checkedOptions = new WeakSet<object>();

/** The number of single-character edits that turn `a` into `b`. */
function editDistance(a: string, b: string) {
    let row = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const next = [i];
        for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        row = next;
    }
    return row[b.length];
}

/** Warns once for each field of `o` that `fn` does not read: it names the documented option for a near miss, and says where a browser-only feature goes. */
function checkOptions(fn: string, o: unknown, known: string[]) {
    if (!o || typeof o !== 'object' || checkedOptions.has(o)) return;
    checkedOptions.add(o);
    for (const field of Object.keys(o)) {
        if (known.includes(field)) continue;
        const near = known.find(k => k.toLowerCase() === field.toLowerCase()) ?? known.map(k => [k, editDistance(field, k)] as const).filter(([, d]) => d <= 2).sort((a, b) => a[1] - b[1])[0]?.[0];
        const browser = /^(overlays?|markers?|popups?|controls?|cursor|interactive|hash|events?)$/i.test(field);
        if (browser) { console.warn(`[map-jr-gl] E13303 ${fn}(): the server render has no option "${field}", so it has no effect. The map adds overlays, markers, popups and controls in the browser, after the first view. Remove "${field}" from the options.`); continue; }
        const hint = near ? ` Did you mean "${near}"?` : '';
        console.warn(`[map-jr-gl] E3303 ${fn}(): the option "${field}" is not known and has no effect.${hint} Remove it or write one of the documented options.`);
    }
}
// The keys of `map-jr:first-view` of a layer and of `overrides`, and those of `map-jr:first-view` at the root of the style (#3711), and for each
// key that is a number, the lowest and the highest value and an example.
const LAYER_SSR = ['hidden', 'filter', 'minzoom', 'maxzoom', 'paint', 'layout', 'simplify', 'minSize', 'precision'], STYLE_SSR = ['precision', 'simplify', 'minSize', 'tileZoomOffset'];
const SSR_NUMBERS: Record<string, [number, number, string]> = {precision: [0.01, 10, 'a step in pixels from 0.01 to 10, for example "precision": 0.5'], simplify: [-Infinity, Infinity, 'a number of pixels, for example "simplify": 2'], minSize: [-Infinity, Infinity, 'a number of pixels, for example "minSize": 4'],
    // (At the root only, and 0 or more: a style can lower the number of tile requests and never raise it.)
    tileZoomOffset: [0, Infinity, 'a whole number of zoom levels of 0 or more, for example "tileZoomOffset": 1']};

/**
 * The keys of a `map-jr:first-view` object (`where` names it) that the render reads, without a value of the wrong type (#3711). It warns
 * for each other key and each such value, in the same words for a layer, for `overrides` and for the root of the style. `seen`
 * belongs to one render: it warns once for each kind of place (`where` without the id of a layer) and key, and at most 20 times.
 */
function ssrKeys(v: unknown, where: string, known: string[], warn: (message: string) => void, seen: Set<string>): Record<string, unknown> | undefined {
    const once = (k: string) => {
        const id = where.replace(/"[^"]*"]?$/, '') + '\0' + k, first = seen.size < 20 && !seen.has(id);
        seen.add(id);
        return first;
    };
    if (v === undefined) return undefined;
    if (!v || typeof v != 'object' || Array.isArray(v)) {
        const wrongValue = v === null ? 'null' : given(v);
        if (once('')) warn(where == 'the option "firstView"'
            ? `[map-jr-gl] E33711 server render: ${where} is ${wrongValue}, so the render ignores it. Write true, or an object such as {"precision": 2}.`
            : `[map-jr-gl] E23711 server render: ${where} is ${wrongValue}, so the render ignores it. Write an object, for example {"precision": 2}.`);
        return undefined;
    }
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) {
        const range = SSR_NUMBERS[k], key = JSON.stringify(k.slice(0, 40)), keys = known.map(n => `"${n}"`).join(', ');
        if (!known.includes(k)) {
            if (!once(k.slice(0, 40))) continue;
            // (A key more than two letters longer than the longest known key is no near miss, and its distance is not computed.)
            const near = k.length < 17 && known.find(n => editDistance(k.toLowerCase(), n.toLowerCase()) <= 2), nearKey = near ? ` Did you mean "${near}"?` : '';
            warn(`[map-jr-gl] E3711 server render: ${where} has the key ${key}, which the server render does not read, so it has no effect.${nearKey} Write one of ${keys}.`);
        } else if (range && x !== undefined && !(Number.isFinite(x) && (x as number) >= range[0] && (x as number) <= range[1] && (k != 'tileZoomOffset' || Number.isInteger(x)))) {
            const [, , example] = range;
            if (once('=' + k)) warn(`[map-jr-gl] E13711 server render: "${k}" in ${where} is ${given(x)}, so the render ignores it. Write ${example}.`);
        } else out[k] = x;
    }
    return out;
}
const meters = (v: unknown) => typeof v == 'number' && v >= 0 && v < Infinity;

/** A short text for a value in a message: the type that was given, and the value when it is short. */
function given(v: unknown) {
    const t = typeof v;
    return t == 'string' ? `the string ${JSON.stringify((v as string).slice(0, 20))}${(v as string).length > 20 ? '…' : ''}` : t == 'number' || t == 'boolean' ? String(v)
        : Array.isArray(v) ? `an array of ${v.length} values` : t == 'object' ? 'an object' : 'a ' + t;
}

/** `v` when `ok(v)` is true, else undefined: the render leaves the option out and warns once, with what was given and what to write. */
function usable<T>(v: T, option: string, ok: (v: NonNullable<T>) => unknown, expected: string, warn: (message: string) => void) {
    try { if (v == null || ok(v!)) return v ?? undefined; } catch { /* not of the type */ }
    // E3184: The server render reads `viewPadding`, `renderWorldCopies`, `maxBounds` and `centerElevation` (the fields `padding`,
    // `renderWorldCopies`, `maxBounds` and `centerElevation` of the description, which `firstViewOptions` and `renderElement`
    // pass) only when they have the type and the range that the message names. A height of the center outside -11000 to
    // 100000 meters can make the render draw so much of the ground that the process runs out of memory. The render goes on without the option, and the
    // message is shown once for each option while the process runs.
    if (!warnedOptions.has(option)) { warnedOptions.add(option); const wrongValue = given(v); warn(`[map-jr-gl] E3184 server render: ${option} is ${wrongValue}, which cannot be used. The view is drawn without it. Pass ${expected}.`); }
}

/** The padding, the copies of the world, the box of `maxBounds` and the height of the center that the render can use, from `o`. */
function viewFields(o: RenderOptions, warn: (message: string) => void = message => console.warn(message)) {
    return {
        padding: usable(o.viewPadding, '"viewPadding" ("padding" of the description)', p => meters(p) || typeof p == 'object' && !Array.isArray(p) && (['top', 'right', 'bottom', 'left'] as const).every(k => p[k] === undefined || meters(p[k])),
            'a number of CSS pixels of 0 or more, or an object such as {top: 0, right: 0, bottom: 0, left: 300}', warn),
        copies: usable(o.renderWorldCopies, '"renderWorldCopies"', v => typeof v == 'boolean', 'true or false', warn),
        maxBounds: usable(o.maxBounds, '"maxBounds"', b => box(b).length == 4 && box(b).every(Number.isFinite), '[[west, south], [east, north]] in degrees, for example [[-10, -10], [10, 10]]', warn),
        elevation: usable(o.centerElevation, '"centerElevation"', v => typeof v == 'number' && v >= -11000 && v <= 1e5, 'a number of meters from -11000 to 100000, for example 2000', warn),
    };
}

/** The prefix of the ids of the SVG of a first view: `m` and two characters made from its content (see `renderFirstView`). */
const idPrefix = (svg: string) => 'm' + (1296 + parseInt(textKey(svg), 36) % 1296).toString(36).slice(1);

/** The box of `initialView.bounds` of `renderElement`, and the camera of its fit on the globe or in a flat projection, which the render writes. */
const ELEMENT_FIT = Symbol();
type ElementFitOptions = {[ELEMENT_FIT]?: {bounds: LngLatBoundsInput; camera?: {center: {lng: number; lat: number}; zoom: number}}};

/** `renderToSVG`, with the view that the SVG shows (`renderFirstView` needs it for the scale and the compass). */
/** The largest width or height of a render in pixels: the largest texture that most GPUs draw, which also bounds the canvas of a map. */
const MAX_SIZE = 16384;
// The most bytes of an SVG image that a URL gives, as the map reads an SVG file (`MAX_SVG` of `src/page/map.ts`).
const MAX_SVG_BYTES = 200_000;
/** The most pixels that the decoded images of one render hold together: 67 108 864, 256 MB of RGBA, which is 256 tiles of 512 pixels (#4079). */
const PIXEL_BUDGET = 1 << 26;
async function renderView(o: RenderOptions, rootAttrs = 'data-map-jr-ssr="" style="position:absolute;inset:0;width:100%;height:100%"', warn: (message: string) => void = message => console.warn(message), shared?: Shared, firstView?: boolean): Promise<RenderResult & {fonts: FontSource[]; parts: SVGParts; view: {lat: number; zoom: number; minZoom: number; bearing: number; pitch: number; roll: number}; resources: FirstViewResource[]}> {
    // Wrapped, not passed by reference: Cloudflare Workers reject calls to a detached global `fetch`.
    // Without a view, the render would be at an undefined center and zoom, with no message (#1640).
    if (!o.bounds && (o.center == null || o.zoom == null)) throw new Error(`[map-jr-gl] ${o.center == null && o.zoom == null ? 'E1640 server render: the options have no "center" and no "zoom"' : o.center == null ? 'E11640 server render: the options have "zoom" but no "center"' : 'E21640 server render: the options have "center" but no "zoom"'}, and no "bounds". Pass "center" and "zoom", for example center: [-74.0065, 40.7085], zoom: 14, or pass "bounds".`);
    // A center, a zoom or a box that is not finite gives a view that has no tiles, or one that the cover never ends (#3557).
    const bad = (name: string, given: string, example: string) => new Error(`[map-jr-gl] E3557 server render: "${name}" is ${given}, which is not a finite number. Pass ${example}.`);
    if (!o.bounds) {
        const c = o.center!, [lng, lat] = Array.isArray(c) ? c : [(c as {lng?: number; lon?: number}).lng ?? (c as {lon?: number}).lon, (c as {lat?: number}).lat];
        if (!Number.isFinite(lng) || !Number.isFinite(lat)) throw bad('center', JSON.stringify(c), 'a longitude and a latitude in degrees, for example center: [-74.0065, 40.7085]');
        if (!Number.isFinite(o.zoom)) throw bad('zoom', String(o.zoom), 'a zoom level as a number, for example zoom: 14');
    } else if (!box(o.bounds).every(Number.isFinite)) throw bad('bounds', JSON.stringify(box(o.bounds)), 'four numbers in degrees, [west, south, east, north], for example bounds: [-74.3, 40.5, -73.7, 40.9]');
    // A bearing or a roll that is not finite gives a view of NaN (#3571). A pitch of NaN has its own warning (E395).
    for (const name of ['bearing', 'roll'] as const) if (o[name] != null && !Number.isFinite(o[name])) throw bad(name, String(o[name]), `an angle in degrees, for example ${name}: 30`);
    // The size is written into the markup as it is: a string could add attributes, and NaN gives a size of NaN (#1668).
    for (const name of ['width', 'height'] as const) {
        const size: unknown = o[name];
        if (typeof size === 'number' && size > 0 && size <= MAX_SIZE) continue;
        if (typeof size === 'number' && size > MAX_SIZE && size < Infinity) throw new Error(`[map-jr-gl] E3500 server render: "${name}" is ${size}, which is above the limit of ${MAX_SIZE} pixels. Pass a ${name} of at most ${MAX_SIZE}.`);
        throw new Error(`[map-jr-gl] E1670 server render: "${name}" is ${typeof size === 'string' ? JSON.stringify(size) : String(size)}. Pass the ${name} in CSS pixels as a number greater than 0, for example ${name}: ${name === 'width' ? 800 : 500}.`);
    }
    if (o.precision !== undefined && !(typeof o.precision == 'number' && o.precision >= 0.01 && o.precision <= 10)) throw new Error(`[map-jr-gl] E3668 server render: "precision" is ${typeof o.precision == 'string' ? JSON.stringify(o.precision) : String(o.precision)}. Pass a step in pixels from 0.01 to 10, for example precision: 0.5.`);
    if (o.tileZoomOffset !== undefined && !Number.isInteger(o.tileZoomOffset)) throw new Error(`[map-jr-gl] E985 tileZoomOffset: ${o.tileZoomOffset} is not a whole number. Write for example tileZoomOffset: 2 (tiles 2 zooms lower) or -1 (tiles 1 zoom higher), or leave it out for 0.`);
    const limited = limitedFetch(o, o.fetch ?? ((...a) => fetch(...a))), fetchFn = shared ? sharedFetch(limited, shared) : limited;
    // The one rule of the server render for a request that fails, for each kind of request (#3218, the table of "Errors" in
    // docs/reference/server.md). A limit of the options rejects with its own code. A network failure (or a scheme that `fetch`
    // does not load) rejects with E1163, which names the kind and the URL and no more of the error of `fetch`. A request of the
    // PMTiles reader (a Range header) is a request of the archive. With `empty` (tiles, the image of an image source), the caller
    // takes 404 and 204 as an empty result. Without it, a status that is not successful rejects with E1163, and so does 204,
    // because the render needs the body.
    const request = (kind: string, empty?: boolean): CappedFetch => async (url, init, cap) => {
        const at = String(url), what = (init?.headers as Record<string, string> | undefined)?.Range ? 'PMTiles archive' : kind;
        let res: Response;
        try { res = await fetchFn(url, init, cap); } catch (e) { throw String((e as Error)?.message).startsWith('[map-jr-gl]') ? e : requestError(what, show(at), 'no response, because the network failed or "fetch" does not load the URL', e, 0); }
        if (!empty && (!res.ok || res.status === 204)) throw httpError(what, show(at), res.status);
        // A body that is not JSON rejects with a message of its own, not with the SyntaxError, which quotes its first bytes (#4073).
        const json = res.json.bind(res);
        res.json = () => json().catch((cause: unknown) => { throw notJSON(what, show(at), cause); });
        return res;
    };
    // (`sources`, `layers` and `data` are added to the style. A style from a URL is fetched here, to add them to it and to read its images.)
    let given = styleFor(o.style, o.colorScheme === 'dark'), base: string | undefined;
    const adds = !!(o.sources || o.layers || o.terrain !== undefined || o.sprite?.length);
    if (typeof given === 'string') {
        given = await (await request('style')(base = given)).json();
    }
    // The same check and text as the map (E654, as E539 of the map); without it a style with no list "layers" fails with a TypeError.
    if (!Array.isArray((given as any)?.layers)) throw new Error('[map-jr-gl] E654 The style has no list "layers". Give a style object with "version", "sources" and "layers", or its URL.');
    let full: any = withData(adds ? extended({...given as any, layers: derefLayers((given as any).layers)}, o) : given, o.data, true, (id, type) => { throw dataTypeError(id, type); });
    // The projection of the description (`renderFirstView`) takes the place of that of the style, for the cut of the GeoJSON too, as in the map.
    const overProjection = (o as FirstViewOptionsBase).projection;
    if (overProjection?.type != null) full = {...full, projection: overProjection};
    // The `sky` and the `light` of the options take the place of those of the style, and `null` removes them, as in the map (#4136).
    for (const k of ['sky', 'light'] as const) if (o[k] !== undefined) { full = {...full}; if (o[k]) full[k] = o[k]; else delete full[k]; }
    // Without the image (`controlsOnly: true`, #4753), the render needs the credits of the sources and the view: the data of a GeoJSON
    // source, which has no credits, is not fetched, and no tile is requested (see below).
    const noPicture = firstView && (o as FirstViewOptionsBase).controlsOnly === true;
    if (noPicture) full = {...full, sources: Object.fromEntries(Object.entries<any>(full.sources ?? {}).map(([id, s]) => [id, s?.type === 'geojson' && typeof s.data === 'string' ? {...s, data: {type: 'FeatureCollection', features: []}} : s]))};
    // A cache of its own: the data of a GeoJSON source is fetched again for each render, within the limits of that render (#3219).
    const style = await resolveStyle(full, request('source'), base, undefined, undefined, undefined, undefined, new WeakMap());
    // A custom encoding with a factor that is not finite is read as `mapbox`, as in the map (E590 there), with one warning for each source.
    for (const [source, src] of Object.entries(style.sources)) {
        const bad = (e?: string | number[]) => typeof e == 'object' && !e.every(Number.isFinite);
        if (src.contour && bad(src.contour.encoding)) src.contour.encoding = 'mapbox';
        if (!bad(src.encoding)) continue;
        src.encoding = 'mapbox';
        warn(`[map-jr-gl] E10654 server render: the source "${source}": "redFactor", "greenFactor", "blueFactor" and "baseShift" of the encoding "custom" must be finite numbers. The source is read with the encoding "mapbox". Write a number for each one, or leave it out for its default (1, 1, 1 and 0).`);
    }
    const over = o.overrides, fv = o.firstView, seen = new Set<string>();
    // `firstView` of the options (#4577): a boolean, or an object of the keys of the root of `map-jr:first-view`, which applies
    // the key too. Without it, only a first view (`renderFirstView`, `renderElement`) applies the key and the coarser defaults.
    const fvSet = fv === undefined || typeof fv == 'boolean' ? undefined : ssrKeys(fv, 'the option "firstView"', STYLE_SSR, warn, seen);
    const coarse = typeof fv == 'boolean' ? fv : fv === undefined ? !!firstView : !!fvSet, useKey = coarse && over !== false;
    // The values of `map-jr:first-view` of each layer, in the order of server.md (#3711): the layer in `overrides`, `precision` of the
    // options, `map-jr:first-view` of the layer, `firstView` of the options, and `map-jr:first-view` at the root of the style, whose
    // values are defaults for the layers.
    const styleRoot = useKey ? ssrKeys(full.metadata?.[FIRST_VIEW_KEY], 'metadata["map-jr:first-view"] of the style', STYLE_SSR, warn, seen) : undefined;
    const root = coarse && (styleRoot || fvSet) ? {...styleRoot, ...fvSet} : undefined;
    // (A `tileZoomOffset` of the root is of 0 or more, so it lowers the zoom of the tiles at most to the `minzoom` of each source.)
    const dz = o.tileZoomOffset ?? (root?.tileZoomOffset as number | undefined) ?? 0;
    // (Without `useKey`, the key of each layer is removed, because `compileLayer` reads `simplify` and `minSize` from it (#723).)
    style.layers = applySSROverrides(style.layers.map(l => {
        const id = String(l.id).slice(0, 40), own = useKey ? ssrKeys(l.metadata?.[FIRST_VIEW_KEY], `metadata["map-jr:first-view"] of the layer "${id}"`, LAYER_SSR, warn, seen) : undefined, set = over && ssrKeys(over[l.id], `overrides["${id}"]`, LAYER_SSR, warn, seen);
        // (`simplify` of the root is for fills and lines: on a `hillshade` or `color-relief` layer it would be the size of a computed pixel.)
        return own || set || root ? {...l, metadata: {...l.metadata, [FIRST_VIEW_KEY]: {...root, ...((l.type == 'hillshade' || l.type == 'color-relief') && {simplify: undefined}), ...own, ...(o.precision && {precision: o.precision}), ...set}}}
            : l.metadata?.[FIRST_VIEW_KEY] ? {...l, metadata: {...l.metadata, [FIRST_VIEW_KEY]: undefined}} : l;
    }));
    if (o.layerFilter) style.layers = style.layers.filter(l => o.layerFilter!(l.id));
    // The description's global state over the style's defaults, and the color scheme as `color-scheme`, as the map sets them (#1426).
    const state: Record<string, unknown> = {...style.state};
    state['color-scheme'] = o.colorScheme === 'dark' ? 'dark' : 'light';
    for (const [k, v] of Object.entries(o.globalState ?? {})) if (v != null) state[k] = v;
    const states = {g: state, f: {}};
    compileFor(states);
    const layers = style.layers.map(compileLayer).filter((l): l is CompiledLayer => !!l);
    const tr = new Transform();
    tr.width = o.width; tr.height = o.height;
    // (The limits of the first view let the image have a zoom outside -2 to 22, as the map that starts from it does; `fitStart` of map.ts.)
    tr.minZoom = Math.min(-2, (o as FirstViewOptionsBase).minZoom || 0); tr.maxZoom = Math.max(22, (o as FirstViewOptionsBase).maxZoom || 0);
    tr.maxPitch = Math.min(MAX_PITCH, o.maxPitch ?? 60);
    tr.symbolScale = usable(o.scaleFactor, '"scaleFactor"', v => v > 0 && v < Infinity, 'a number above 0, for example 1.5', message => console.warn(message)) ?? 1;
    if (o.maxTiles !== 0) tr.maxTiles = o.maxTiles ?? 1000;
    // The projection `identity` is drawn as the map draws it, and the tile workers cut the GeoJSON for it (#3195). The globe
    // (`globe`, `vertical-perspective` and an `interpolate` of them with `mercator`) goes through the globe of the map, which
    // turns into Mercator at the zoom of its stops (#3216). The flat projections are Mercator (E13208).
    // A projection of the options (`renderFirstView`) takes the place of that of the style, as in the map.
    tr.proj = projectionOf(full.projection?.type === 'identity' ? 'identity' : undefined);
    const type = full.projection?.type, text = JSON.stringify(type) ?? '';
    // (Only the parts of globe.ts that the view, the tiles and the placement call: the rest draws with WebGL.)
    if (!flatName(type) && (tr.globeStops = globeStops(type))) tr.globe = {covering, fit: globeFit, frame, globePath, glyphSecond, hidden, points, side, sphere, toLngLat: globeLngLat, toMerc, toScreen} as unknown as Transform['globe'];
    // A pitch that is not a number would leave the view with a pitch of NaN and draw nothing.
    let pitch = o.pitch;
    if (pitch != null && Number.isNaN(+pitch)) { pitch = 0; if (!warnedPitch) { warnedPitch = true; warn(`[map-jr-gl] E395 server render: "pitch" is ${String(o.pitch)}, which is not a number. The view is drawn with a pitch of 0. Pass a number in degrees, for example pitch: 45.`); } }
    // The copies of the world, the box of `maxBounds` and the height of the center of the description, as the map has them at its first frame (#3184).
    const f = viewFields(o, warn);
    tr.worldCopies = f.copies ?? true;
    if (f.maxBounds) tr.maxBounds = box(f.maxBounds) as Transform['maxBounds'];
    tr.elevation = f.elevation ?? 0;
    const max = o.fitMaxZoom ?? (o as FirstViewOptionsBase).maxZoom ?? 22, element = (o as ElementFitOptions)[ELEMENT_FIT], bounds = o.bounds ?? element?.bounds;
    const fit = bounds ? fitBounds(bounds, o.padding, o.width, o.height, max, f.padding, o.bearing ?? 0, tr.proj) : {center: o.center!, zoom: o.zoom!};
    // (The world of `identity` is not that of Mercator, in which `renderElement` fitted the box.)
    if (element && tr.proj.name === 'identity') element.camera = fit as {center: {lng: number; lat: number}; zoom: number};
    tr.set(fit.center, fit.zoom, o.bearing ?? 0, pitch, o.roll ?? 0);
    // On the globe the fit goes on there, as `cameraForBounds` of the map does (`fit` of globe.ts). `renderElement` gives
    // the fit in Mercator as the center and the zoom, with its box beside them, and gets the camera of the map back (#5993).
    // In a flat projection (`fit` of reproject.ts) only that element does (#5997): an image with `bounds` stays the Mercator
    // map that holds the box (E13208).
    const name = typeOf(full.projection), flat = element && flatName(name);
    if (bounds && (tr.globe || flat)) {
        const pad = sides(o.padding), own = sides(f.padding ?? 0), [lng, lat] = toLngLat(fit.center), merc = {center: {lng, lat}, zoom: fit.zoom};
        const t = Object.assign(new Transform(), tr, {padding: own});
        if (flat) Object.assign(t, {flat, globeStops: globeStops(name), globe: flatCamera(flat) as unknown as Transform['globe']});
        const g = t.globe!.fit(t, box(bounds), merc, pad.map((v, i) => v + own[i]), pad, max, o.bearing ?? 0);
        // (A flat projection keeps the center on its world, as the map does when it takes the camera of the fit.)
        if (flat) { t.set(g.center, g.zoom, o.bearing ?? 0); g.center = {lng: t.lng, lat: t.lat}; g.zoom = t.zoom; }
        tr.set(g.center, g.zoom, o.bearing ?? 0, pitch, o.roll ?? 0);
        if (element && g !== merc) element.camera ??= g;
    }
    // The map keeps its first camera inside `maxBounds` as if it had no padding, and then again with the padding, which
    // comes later (MapLibre GL JS does the same with a padding that `jumpTo` sets after the start).
    if (f.padding) { tr.padding = sides(f.padding) as Transform['padding']; tr.constrain(); }
    if (noPicture) return {svg: '', parts: undefined as unknown as SVGParts, fonts: [], tiles: [], resources: spriteFiles(style.sprite), attribution: credited(style, layers, tr.zoom), view: {lat: tr.lat, zoom: tr.zoom, minZoom: tr.low((o as FirstViewOptionsBase).minZoom ?? -2), bearing: tr.bearing, pitch: tr.pitch, roll: tr.roll}};
    // The server render draws the flat projections in Mercator (#3208): it warns once per process, as E395 does.
    // (The name in the warning is one of these, never text of the style. Another name is a projection of `addProjection`, flat as `equal-earth` is.)
    const known = ['equal-earth', 'equirectangular', 'albers', 'lambert-conformal-conic'].find(n => text.includes(`"${n}"`));
    if (!warnedProjection && !tr.globe && globenessAt(typeof type == 'string' && type !== 'mercator' && type !== 'identity' ? [4, 1, 8, 0] : globeStops(type), tr.zoom) > 0) {
        warnedProjection = true;
        const projectionName = known ? `the projection "${known}"` : 'a projection of addProjection';
        warn(`[map-jr-gl] E13208 server render: the server render draws ${projectionName} as a flat Mercator map, and the map draws it in the browser. This warning is written once. With the projection {type: "mercator"}, the render writes no warning.`);
    }

    // The server render draws a `fill-extrusion` layer as its flat footprint (#3194). A visible layer at this zoom with a height other than 0 warns once per process.
    if (!warnedExtrusion && style.layers.some(l => l.type === 'fill-extrusion' && l.layout?.visibility !== 'none' && tr.zoom >= (l.minzoom || -Infinity) && tr.zoom < (l.maxzoom || Infinity) && (l.paint as any)?.['fill-extrusion-height'] !== undefined && (l.paint as any)['fill-extrusion-height'] !== 0)) {
        warnedExtrusion = true;
        warn('[map-jr-gl] E3194 server render: the server render draws a fill-extrusion layer as its flat footprint, without walls and a roof, and the map draws them in the browser. This warning is written once. Give the layer a "fill-extrusion-height" of 0 or hide it to write no warning.');
    }

    // A roof shape other than "flat" is drawn in the browser only: the footprint has no roof. One warning per process (#3814).
    if (!warnedRoofs) {
        const roofedLayer = style.layers.find(l => l.type === 'fill-extrusion' && l.layout?.visibility !== 'none' && tr.zoom >= (l.minzoom || -Infinity) && tr.zoom < (l.maxzoom || Infinity) && ((l.layout as any)?.['fill-extrusion-roof-shape'] ?? 'flat') !== 'flat');
        if (roofedLayer) {
            warnedRoofs = true;
            const layerId = String(roofedLayer.id).slice(0, 80);
            warn(`[map-jr-gl] E23814 server render: the layer "${layerId}" sets "fill-extrusion-roof-shape", and the server render draws only the flat footprint of a fill-extrusion layer, so it has no roof shape. The map draws the roof shapes in the browser. This warning is written once.`);
        }
    }

    const builder = new TileBuilder(request('tile', true));
    builder.setStyle(style.layers, state);
    // The images of `images` that are SVG documents: the SVG and the size, and for a template its slots.
    // (The images of the style come first, and an image of `images` with the same name takes the place of one (#495).)
    const defined = Object.entries({...styleImages(given, warn, undefined, base), ...o.images}).map(([name, v]) => [name, typeof v === 'string' ? {image: v} : v] as const);
    const documents = new Map(defined.filter(([, v]) => typeof v.image === 'string' && v.image.trimStart().startsWith('<')));
    // Every name that the style or `images` defines hides the sprite image of that name, also an image that is a URL or that is left
    // out, as in the map (#1300). An image that is a URL is drawn when a feature of the view names it
    // and its size is known or it decodes.
    const owned = new Set([...defined.map(([name]) => name), ...(typeof (given as any)?.metadata?.[STYLE_IMAGES] === 'object' ? Object.keys((given as any).metadata[STYLE_IMAGES] ?? {}) : [])]);
    const linked = defined.filter(([name, v]) => typeof v.image === 'string' && !documents.has(name));
    const reads = (v: (typeof linked)[number][1]) => !Number(v.width) || !Number(v.height) || o.inlineImages || /\.svgz?([?#]|$)|^data:image\/svg/i.test(v.image);
    // An image that the server reads can be a template, and then the tiles are built again (below). That sends no request: each
    // answer to the builder is kept for this render, since the builder itself keeps only the bytes of the tiles that it built last.
    // (Without the signal of the caller: an answer that one build gave up on is still the answer for the next one.)
    if (linked.some(([, v]) => reads(v))) {
        const tile = request('tile', true), answers = new Map<string, Promise<Response>>();
        builder.setFetch(async (url, init) => {
            const key = String(url) + ((init?.headers as Record<string, string> | undefined)?.Range ?? '');
            let one = answers.get(key);
            if (!one) answers.set(key, one = tile(url, {...init, signal: undefined}));
            return (await one).clone();
        });
    }
    const templates = () => Object.fromEntries([...documents].map(([name, v]) => [name, templateSlots(v.image)] as const).filter(([, slots]) => slots.length));
    builder.setTemplates(templates());
    // The decoded images of one render (tiles, elevation tiles, image sources) hold at most `PIXEL_BUDGET` pixels together, which a
    // view of real tiles does not reach: `maxBytes` counts the compressed bytes, and a small PNG can declare many pixels (#4079).
    // A size that the header declares is counted before the image is decoded; the size of another image (from `decodeImage` of the
    // caller) when it is decoded. An image past the budget fails alone, as an image that does not decode.
    let pixels = 0;
    const decodeOne = o.decodeImage ?? decodeImage, spend = (n: number) => {
        if ((pixels += n) > PIXEL_BUDGET) throw new Error(`[map-jr-gl] E14079 server render: the decoded images of the render would hold more than ${PIXEL_BUDGET} pixels (256 MB of RGBA), so the image of ${n} pixels is not decoded. Use tiles of 512 pixels or fewer, or a smaller view.`);
    };
    builder.decodeImage = async bytes => {
        const size = imageSize(bytes);
        // (A size above the limit of one image is left to the decoder, whose message names it.)
        if (size && size[0] * size[1] <= 1 << 24) spend(size[0] * size[1]);
        const px = await decodeOne(bytes);
        if (!(size && size[0] * size[1] <= 1 << 24)) spend(px.width * px.height);
        return px;
    };
    builder.setContours(Object.fromEntries(Object.entries(style.sources).filter(([, s]) => s.contour).map(([name, s]) => [name, s.contour!])), promoteIds(style), mltSources(style), geometrySeeds(style));
    // Data that the tile builder cannot read (a Polygon with a null ring, `coordinates: null`) fails here, and not in the tile that asks for it.
    // The source then has no features, the other layers are drawn, and the render warns once for the source (#4282).
    await Promise.all(Object.entries(style.sources).filter(([, src]) => src.type === 'geojson').map(async ([source, src]) => {
        try { await builder.setGeoJSON(source, src.data, src.options, src.maxzoom); }
        catch (e) { const reason = (e as Error)?.message ?? e; warn(`[map-jr-gl] E4282 server render: the data of the GeoJSON source "${source}" could not be read, so the source draws nothing. Check its "data". The error: ${reason}`); }
    }));
    const items = new Map<string, RenderItem<TileIR | TileImage>[]>(), all: RenderItem<TileIR>[] = [], urls: string[] = [];
    // With `missing`, an image that the server does not have (404) or that is empty (204) gives '', as a vector tile of 404 or
    // 204 is an empty tile: a raster tile draws nothing, and an image source is left out with a warning (#3203).
    // (`seen` gets the bytes of the image.)
    // (`empty`: the URLs that answered 204. An empty raster tile draws nothing and keeps its ancestor from showing, as in the map (#4336).)
    const empty = new Set<string>();
    const dataURI = async (kind: string, url: string, missing?: boolean, seen?: (b: Uint8Array) => void) => {
        const res = await request(kind, missing)(url);
        if (res.status === 204) empty.add(url);
        if (res.status === 404 || res.status === 204) return '';
        if (!res.ok) throw httpError(kind, show(url), res.status);
        const b = new Uint8Array(await res.arrayBuffer());
        seen?.(b);
        return base64(b, res.headers.get('content-type') ?? 'image/png');
    };
    let req = 0, sprite: Sprite | null = null;
    const pictures: SVGScene['pictures'] = new Map(), views: SVGScene['views'] = new Map();
    const tooMany = (source: string) => new Error(`[map-jr-gl] E3243 server render: the view needs more than the "maxTiles" of ${tr.maxTiles} tiles from the source "${source}". Pass a smaller "width", "height" or "pitch", a higher "zoom", or a larger "maxTiles" (0 sets no limit).`);
    const symbols = (source: string) => layers.filter(l => l.type === 'symbol' && l.source === source && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom);
    // The tiles out of view whose symbols `symbol-height-offset` raises into view, as in the map (#6025, #6032), after the tiles `view`
    // of a source. `high` is the highest offset of the data that the built tiles had (#6033). Their number has no limit here: the
    // caller leaves out those past "maxTiles", because a height in a tile of another party must not fail the render.
    const raised = (source: string, view: TileID[], high: number, minzoom: number, maxzoom: number, tileSize: number) => {
        if (tr.flat && tr.globeness) return [];
        const most = tr.maxTiles;
        tr.maxTiles = Infinity;
        try { return withRaised(tr, view, Math.max(high, ...symbols(source).map(l => !l.p.lift.dd && +l.p.lift.eval(tr.zoom) || 0)), minzoom, maxzoom, tileSize).slice(view.length); } finally { tr.maxTiles = most; }
    };
    const cover = (source: string, minzoom: number, maxzoom: number, tileSize: number, round?: boolean) => { try { return tr.tileCover(minzoom, maxzoom, tileSize, round); } catch (e) { if (e instanceof RangeError && e.message === 'tiles') throw tooMany(source); throw e; } };
    // A tile outside the `bounds` of its source is empty and is not requested, as in the map (`request` of the engine; #3679).
    const outside = ({bounds: b}: {bounds?: number[]}, z: number, x: number, y: number, n = 2 ** z, P = tr.proj) => !!b && (x + 1 <= P.x(b[0], b[3]) * n || x >= P.x(b[2], b[1]) * n || y + 1 <= P.y(b[0], b[3]) * n || y >= P.y(b[2], b[1]) * n);
    // 3D terrain (#3212): the heights of the elevation tiles of the view, as the map has them at rest. The tiles are those that
    // the mesh of each ground tile of the map reads (`demLevel`, as `demFirst` of the engine requests them), and the center is on
    // the ground at the level that the camera of the map reads (`demZoom` of the engine; #3586) unless `centerElevation` gives
    // it a height. The tiles are chosen again once the center has its height, as the map does in
    // its next frame. The tiles of both passes count against one "maxTiles". A tile that fails draws its ground at sea
    // level, as in the map, with one warning for each render.
    const terrain = style.terrain, dem = terrain && terrain.exaggeration > 0 && style.sources[terrain.source];
    // The elevation tiles by URL, each loaded once for 3D terrain and the hillshade and color-relief layers.
    const dems = new Map<string, Promise<ElevationTile | null>>();
    const demTile = (url: string, encoding: DemEncoding) => { let t = dems.get(url); if (!t) dems.set(url, t = builder.loadElevation({id: req++, url, encoding})); return t; };
    if (dem) {
        const grids = new Map<string, HeightGrid>(), k = terrain.exaggeration, tried = new Set<string>();
        let lo = Infinity, hi = -Infinity, failed = false;
        for (let pass = 0; pass < 2; pass++) {
            // (The elevation tile of the center is added, at the level that the camera reads, which is that of the cover at the center and not that of its ground tile.)
            const zc = Math.max(0, Math.floor(tr.zoom)), n = 2 ** zc, cx = tr.mx - Math.floor(tr.mx);
            const top = demLevel({z: tr.coverLevel(cx, tr.my, dem.tileSize * 2)}, dem);
            // (The ground tiles, nearest first, are capped at 96 as in `terrainTiles` of the engine. "maxTiles" counts the elevation
            // tiles that are requested, below, and not the ground tiles.)
            const most = tr.maxTiles;
            tr.maxTiles = Infinity;
            let tiles: {z: number; x: number; y: number}[];
            try { tiles = tr.tileCover(0, 22, TILE_SIZE).slice(0, 96); } finally { tr.maxTiles = most; }
            const fresh = [...tiles.map(g => ({g, z: demLevel({z: tr.terrainLevel(g, dem.tileSize)}, dem)})), {g: {z: zc, x: Math.floor(cx * n), y: Math.floor(tr.my * n)}, z: top}].flatMap(({g, z}) => {
                const x = g.x >> g.z - z, y = g.y >> g.z - z;
                return z < dem.minzoom || z > g.z || tried.has(`${z}/${x}/${y}`) || outside(dem, z, x, y) ? [] : [{z, x, y}];
            });
            // Where a tile fails or is empty, the level above stands in, down to the "minzoom" of the source, as in the map.
            await Promise.all(fresh.map(async ({z, x, y}) => {
                for (; z >= dem.minzoom; z--, x >>= 1, y >>= 1) {
                    const key = `${z}/${x}/${y}`, url = tileURL(dem, z, x, y, 1);
                    // (A tile that would pass "maxTiles" is not added to `tried`, so that no other ground tile requests it.)
                    if (!tried.has(key) && tried.size >= tr.maxTiles) throw tooMany(terrain.source);
                    tried.add(key);
                    try {
                        const t = await demTile(url, dem.encoding!);
                        if (t) { grids.set(key, t.grid); lo = Math.min(lo, t.lo); hi = Math.max(hi, t.hi); return; }
                    } catch (e) {
                        // E3212: An elevation tile of 3D terrain failed (an HTTP error, a refusal of `allowHosts`, a limit of the
                        // render, an image that does not decode). The render goes on and draws the ground of that tile from the level
                        // above, or at sea level, as the map does where it has no heights. The message is shown once for each render
                        // and names the first tile.
                        if (!failed) { failed = true; const reason = (e as Error)?.message ?? e; warn(`[map-jr-gl] E3212 server render: the elevation tile ${show(url)} of the source "${terrain.source}" was not loaded, so the render draws its ground from the level above or at sea level, and the map loads it in the browser. Check the "tiles" or "url" of the source and "allowHosts". The error: ${reason}`); }
                    }
                }
            }));
            heightsChanged(grids);
            tr.heightAt = (mx, my) => groundHeight(grids, mx, my, dem.maxzoom, dem.minzoom) * k;
            tr.elevation = f.elevation ?? groundHeight(grids, cx, tr.my, top, dem.minzoom) * k;
            tr.groundRange = [Math.min(lo * k, tr.elevation), Math.max(hi * k, tr.elevation)];
        }
    }
    // Only the images that a feature of the tiles of the view or a pattern names are requested (#5112), each when the first tile
    // that names it is built. An image that is a URL and that the server must read (its size is missing, `inlineImages` embeds it,
    // or the URL names an SVG file) is fetched, and an answer that is an SVG by its `content-type` or by its first characters, as
    // the map reads it, is drawn as an SVG given as text (#3566).
    const images = new Map<string, {svg: string; width: number; height: number}>();
    const load = async (imageName: string, v: (typeof linked)[number][1]) => {
        let got = false;
        try {
            let href = v.image, width = Number(v.width) || undefined, height = Number(v.height) || undefined;
            if (reads(v)) {
                const res = await request('image')(v.image);
                const bytes = new Uint8Array(await res.arrayBuffer());
                const type = res.headers.get('content-type') ?? '';
                const text = bytes.length <= MAX_SVG_BYTES && !/^image\/(?!svg)/i.test(type) ? new TextDecoder().decode(bytes) : '';
                const svg = text.replace(/^\uFEFF/, '').trimStart();
                if (/^image\/svg/i.test(type) || /^<(svg\b|\?xml)/i.test(svg)) {
                    if (bytes.length > MAX_SVG_BYTES) throw Object.assign(new Error(`the SVG is larger than ${MAX_SVG_BYTES} bytes`), {status: 413});
                    const at = svg.search(/<svg\b/i);
                    if (at < 0) throw Object.assign(new Error('the answer has no <svg> element'), {status: 415});
                    documents.set(imageName, {image: svg.slice(at), width, height});
                    return;
                }
                if (!width || !height || o.inlineImages) {
                    href = base64(bytes, type || 'image/png');
                    got = true;
                    if (!width || !height) {
                        const px = await builder.decodeImage!(bytes);
                        width ??= px.width; height ??= px.height;
                    }
                    if (!o.inlineImages) href = v.image;
                }
            }
            images.set(imageName, {svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><image href="${escapeXML(href)}" width="${width}" height="${height}" preserveAspectRatio="none"/></svg>`, width: width!, height: height!});
        } catch (cause) {
            // An HTTP status that is not successful, or an image that does not decode, leaves the image out. A network failure
            // (E1163 with the status 0) and a limit of the options (no status) reject, as for the other requests (#3217).
            if (!got && !(cause as {status?: number})?.status) throw cause;
            warn(`[map-jr-gl] E1300 the server render draws no image "${imageName}", because ${(cause as Error)?.message ?? cause}. The map loads it in the browser.`);
        }
    };
    const byName = new Map(linked), loads = new Map<string, Promise<void>>();
    // (`names` is one name, or the names of a `coalesce`, each with the slots of a template.)
    const use = (names: string) => {
        for (const part of names.split(IMAGE_OR)) {
            const name = part.split(VARIANT)[0], v = byName.get(name);
            if (!v || loads.has(name)) continue;
            const one = load(name, v);
            one.catch(() => {}); // (Awaited after the tiles.)
            loads.set(name, one);
        }
    };
    // (Without the line layers, whose patterns the server does not draw.)
    const drawn = layers.filter(l => l.type !== 'line' && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom), ids = new Set(drawn.map(l => l.id));
    const useTile = (ir: TileIR) => {
        for (const [id, labels] of Object.entries(ir.labels)) if (ids.has(id)) for (const l of labels) {
            if (l.icon) use(l.icon.name);
            for (const m of l.text.matchAll(IMAGE_IN_TEXT)) use(m[1]);
        }
        for (const [id, b] of Object.entries(ir.layers)) if (ids.has(id.split('\0')[0])) b.pats?.forEach(use);
    };
    // Builds each vector tile again, from the same bytes, when an image that is a URL turns out to be a template: the names of its
    // variants need the slots.
    const rebuilds: (() => Promise<void>)[] = [];
    const patterned = drawn.filter(l => l.type !== 'symbol' && l.p.pattern && (l.p.pattern.dd || l.p.pattern.eval(tr.zoom) != null));
    for (const L of patterned) { const v = L.p.pattern!.dd ? '' : L.p.pattern!.eval(tr.zoom); if (v) use(String(v)); }
    const jobs = Object.entries(style.sources).map(async ([source, src]) => {
        if (!layers.some(l => l.source === source && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom)) return;
        // A `raster-dem` source is loaded for its `hillshade` layers (#3210) and its `color-relief` layers (#647).
        const shades = layers.filter(l => l.source === source && (l.type === 'hillshade' || l.type === 'color-relief') && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom);
        if (src.type === 'raster-dem' && !shades.length) return;
        if (src.coordinates) {
            // An image source is drawn when its corners ([top left, top right, bottom right, bottom left]) are a parallelogram in Mercator: the
            // third corner is within a pixel of where the map of the other three puts it. Otherwise the layer is left out with the warning E2434,
            // as are video and canvas sources, whose frames only the page has. A flat view without pitch draws the image with the map of its
            // first, second and fourth corners on the screen. On the globe, on 3D terrain and with pitch the image is drawn in cells, as a
            // raster tile is (#3365, #3608): `g` is the Mercator point of the first corner and the steps from it to the second and the fourth,
            // and `tiles` the tiles of the view that a raster source of 512 px has (with pitch, less detailed tiles far from the camera).
            // (The copies of the world are those that the map draws, see `pictureItems` of the engine: `ws`, the offsets of the world.)
            const lngs = src.coordinates.map(c => c[0]), reach = 360 * Math.max(tr.width, tr.height) / tr.worldSize, w = Math.floor(tr.mx), at = tr.lng - 360 * w;
            const ws = (tr.copies ? [-1, 0, 1] : [0]).filter(k => Math.max(...lngs) + k * 360 > at - reach && Math.min(...lngs) + k * 360 < at + reach).map(k => w + k);
            const [a, b, c, d] = src.coordinates.map(([lng, lat]) => [tr.proj.x(lng, lat), tr.proj.y(lng, lat)]), globe = tr.globeness > 0, cells = globe || !!tr.heightAt || tr.pitch > 0;
            const skew = Math.hypot(b[0] + d[0] - a[0] - c[0], b[1] + d[1] - a[1] - c[1]) * tr.worldSize > 1;
            const href = src.type !== 'image' || skew || !o.inlineImages || !globe && !ws.length ? src.url! : await dataURI('image', src.url!, true);
            if (href === '') return warn(`[map-jr-gl] E3203 server render: the image source "${source}" is not drawn, because the request for ${show(src.url!)} found no image (HTTP 404 or 204). Check the "url" of the source.`);
            pictures.set(source, src.type !== 'image' ? src.type + ' sources' : skew ? 'image sources whose corners are not a parallelogram in Mercator' : cells ? {href, m: [], g: [a[0], a[1], b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1]], ws: globe ? [0] : ws, tiles: globe ? undefined : cover(source, 0, 22, TILE_SIZE, true)}
                : {href, m: ws.map(k => { const [p, q, , r] = src.coordinates!.map(([lng, lat]) => tr.projectTile({z: 0, x: 0, y: 0, w: k} as TileID, tr.proj.x(lng, lat) * EXTENT, tr.proj.y(lng, lat) * EXTENT)); return [q[0] - p[0], q[1] - p[1], r[0] - p[0], r[1] - p[1], p[0], p[1]]; })});
            return;
        }
        // A first view leaves out a raster layer of a PMTiles archive with the warning E2434, and requests nothing of the archive for it,
        // unless `inlineImages` embeds its tiles: the embedded tiles make the HTML hundreds of times larger, and the map draws the layer.
        if (firstView && !o.inlineImages && src.type === 'raster' && src.tiles[0]?.startsWith(PM_PREFIX)) return void pictures.set(source, 'the raster tiles of a PMTiles archive in a first view, unless "inlineImages" is set to embed them');
        // (`tileZoomOffset` of vector sources: a positive value lowers the zoom through `maxzoom`, a negative one raises it through a smaller tile size.)
        // (The source of 3D terrain has the tiles of the ground, one level less detailed than the map, as in the map.)
        const v = src.type === 'vector', maxzoom = v ? Math.max(src.minzoom, Math.min(src.maxzoom, Math.floor(tr.zoom) - dz)) : src.maxzoom, ground = dem && terrain.source === source;
        const pixels = src.type === 'raster' || src.type === 'raster-dem';
        const tileSize = v && dz < 0 ? src.tileSize * 2 ** dz : ground ? src.tileSize * 2 : src.tileSize;
        const view = cover(source, src.minzoom, maxzoom, tileSize, pixels && !ground), loaded = new Map<string, TileIR | TileImage>(), asked = new Set<string>();
        // (`ideal`: the tiles that are drawn, those of the view and then those that only `symbol-height-offset` needs.)
        let ideal = view;
        // (`tiles` of the result are those that the live map requests, at the zoom of the render, whatever `tileZoomOffset` is.)
        // (Not the tiles of a PMTiles archive: a page cannot request a `pmtiles://` URL.)
        const listUrls = (ids: TileID[], once?: boolean) => { for (const id of ids) if (!outside(src, id.z, id.x, id.y)) { const url = tileURL(src, id.z, id.x, id.y, o.highDensity ? 2 : 1); if (!url.startsWith(PM_PREFIX) && !(once && urls.includes(url))) urls.push(url); } };
        const live = v && dz ? cover(source, src.minzoom, src.maxzoom, src.tileSize) : undefined;
        if (v || pixels) listUrls(live ?? view);
        const urlOf = new Map<string, string>();
        const rasters = new Map<string, Promise<TileImage | ElevationTile | string | 0 | false | null | undefined>>();
        const ancestors = new Map<string, Promise<TileIR | null>>();
        let extra = 0;
        // (The bytes of the raster tiles whose header allows alpha, for the image of the view below.)
        const tileBytes = new Map<TileImage, Uint8Array>();
        // An elevation tile of the source of 3D terrain that fails has its warning E3212 and is missing here.
        const rasterTile = async (url: string) => {
            if (src.type === 'raster-dem') return ground ? demTile(url, src.encoding!).catch(() => null) : demTile(url, src.encoding!);
            const pm = url.startsWith(PM_PREFIX) && await fetchTile(url, request('tile', true), undefined, undefined, undefined, undefined, builder.pm);
            let bytes: Uint8Array | undefined;
            const href = pm === false ? o.inlineImages ? await dataURI('tile', url, true, b => bytes = b) : url : pm?.length && base64(bytes = pm, imageType(pm));
            if (!href || !bytes || !alphaOf(bytes)) return href;
            const t: TileImage = {href, alpha: true};
            tileBytes.set(t, bytes);
            return t;
        };
        // (`added`: a tile that only `symbol-height-offset` needs. Such a tile can be left out: the render then lacks its symbols.)
        const most = tr.maxTiles ?? Infinity;
        let lost = false, more = 0;
        const leaveOut = (reason: string) => {
            // E6033: A tile that only `symbol-height-offset` needs does not fit into "maxTiles", or its request fails. The render goes on without it. The message is shown once for each source of a render.
            if (!lost) warn(`[map-jr-gl] E6033 server render: a tile of the source "${source}" that only "symbol-height-offset" needs is left out, so the render can lack a raised symbol: ${reason}. Pass a larger "maxTiles" (0 sets no limit), or check the "tiles" or "url" of the source and "allowHosts".`);
            lost = true;
        };
        const past = () => `the view needs more than the "maxTiles" of ${most} tiles`;
        const load = async (id: TileID, added?: boolean) => {
            asked.add(id.key);
            const url = tileURL(src, id.z, id.x, id.y, o.highDensity ? 2 : 1);
            // A raster tile of a PMTiles archive is read from the archive and always embedded, because a browser cannot load a
            // `pmtiles://` URL. A tile that the archive or the server does not have, or that is empty, gets no image.
            // The map draws the part of a loaded ancestor in its place (`renderItems`), so the render asks for the ancestors of
            // a missing tile, up to `minzoom` and at most 10 levels above, as in the map (#4340), within `maxTiles`, each once for all
            // of its children. An ancestor that fails leaves the hole (#3309).
            if (pixels) {
                for (let dz = 0; dz <= Math.min(10, id.z - src.minzoom); dz++) {
                    const key = `${id.z - dz}/${id.x >> dz}/${id.y >> dz}`;
                    let one = rasters.get(key);
                    if (!one) {
                        if (dz && ++extra + ideal.length > tr.maxTiles) throw tooMany(source);
                        const tile = tileURL(src, id.z - dz, id.x >> dz, id.y >> dz, o.highDensity ? 2 : 1), get = rasterTile(tile);
                        rasters.set(key, one = dz ? get.catch(() => undefined) : get);
                        urlOf.set(key, tile);
                    }
                    const got = await one;
                    if (got) { loaded.set(key, typeof got === 'string' ? {href: got} : got as TileImage); return; }
                    if (empty.has(urlOf.get(key)!)) return;
                }
                return;
            }
            const ask = (url: string, cut?: [number, number, number], again?: boolean) => builder.loadIR({id: req++, source, url, at: [id.z, id.x, id.y], cut, again, z: id.z, overscaled: (id.z >= maxzoom || dz < 0) && Math.floor(tr.zoom), maxZoom: v ? tr.maxZoom : undefined});
            const built = await ask(url).catch(e => {
                if (!added) throw e;
                const message = (e as Error)?.message ?? e;
                leaveOut(`the tile ${show(url)} was not loaded (${message})`);
            });
            if (!built) return;
            let ir = built, redo = () => ask(url, undefined, true);
            // A vector tile of a `sparse` source that the server does not have (404, or none in a PMTiles archive) is built from
            // its nearest ancestor that the server has, cut to the tile and laid out at the zoom of the tile, as the map does
            // (`standIn` in engine.ts). Each ancestor is requested once for all of its children, within `maxTiles`. An ancestor
            // that fails ends the search and leaves the tile empty (#4325).
            if (ir.empty && src.sparse) for (let up = 1; up <= id.z - src.minzoom; up++) {
                const cut: [number, number, number] = [id.z - up, id.x >> up, id.y >> up], key = cut.join('/');
                let has = ancestors.get(key), first = false;
                if (!has) {
                    // (The tiles of the view are loaded before those of a raised symbol, so that these take nothing from their limit.)
                    if (extra + view.length + (added ? more : 0) >= most) {
                        if (!added) throw tooMany(source);
                        leaveOut(past());
                        break;
                    }
                    extra++;
                    first = true;
                    ancestors.set(key, has = ask(tileURL(src, ...cut, o.highDensity ? 2 : 1), cut).catch(() => null));
                }
                const got = await has;
                if (got === null) break;
                if (got.empty) continue;
                // (The first child got its cut from the request of the ancestor. Another one is cut from the bytes that the builder keeps.)
                const from = () => ask(tileURL(src, ...cut, o.highDensity ? 2 : 1), cut, true);
                const next = first ? got : await from().catch(() => ir);
                if (next !== ir) { ir = next; redo = from; }
                break;
            }
            loaded.set(id.key, ir);
            useTile(ir);
            rebuilds.push(async () => { Object.assign(ir, await redo()); });
        };
        const loadAll = (ids: TileID[], added?: boolean) => Promise.all(ids.filter((id, i) => !asked.has(id.key) && ids.findIndex(o => o.key === id.key) === i && !outside(src, id.z, id.x, id.y)).map(id => load(id, added)));
        // (A `sparse` source has all of the view first: its ancestors count for "maxTiles" too.)
        const first = loadAll(view);
        if (src.sparse) await first;
        const raise = (high: number) => {
            const fit = raised(source, view, high, src.minzoom, maxzoom, tileSize).filter(id => !outside(src, id.z, id.x, id.y)).filter(id => {
                if (asked.has(id.key)) return true;
                if (extra + view.length + more >= most) return leaveOut(past()), false;
                more++;
                return true;
            });
            ideal = view.concat(fit);
            if (v && !dz) listUrls(fit, true);
            return loadAll(fit, true);
        };
        // The fixed offsets first, with the tiles of the view. A height from the data is known once a tile is built (`coverRaised`
        // of the engine): the render reads the highest one and loads the tiles that it needs, at most twice, the second time for a
        // higher one in a tile of the first. It stops before that when no built tile has a higher one (#6033).
        await Promise.all([first, raise(0)]);
        const data = pixels ? [] : symbols(source).filter(l => l.p.lift.dd || l.p.lift.zoom);
        let high = 0;
        for (let pass = 0; pass < 2 && data.length; pass++) {
            const before = high;
            for (const t of loaded.values()) for (const L of data) for (const l of (t as TileIR).labels[L.id] ?? []) if (l.lift! > high) high = l.lift!;
            if (high === before) break;
            await raise(high);
        }
        if (live) listUrls(raised(source, live, high, src.minzoom, src.maxzoom, src.tileSize).slice(0, Math.max(0, most - live.length)), true);
        const list = renderItems(tr, ideal, k => loaded.get(k));
        // A raster tile reaches a pixel under its neighbors, and in a turned or tilted view, on 3D terrain and on the globe its
        // cells are triangles whose clips overlap: a tile with alpha drew those parts twice, as dark lines (#3633, #3578). Its
        // tiles meet edge to edge in a flat view (svg.ts). Elsewhere the server draws the tiles into one image of the view, as
        // for a hillshade (#3637), when each tile decodes; a tile that does not leaves the layer to the SVG.
        const warp = src.type === 'raster' && (tr.pitch || tr.heightAt || tr.globeness || list.some(it => it.matrix[1] || it.matrix[2]));
        // (Most PNG tiles are RGBA without a pixel of alpha: the tiles whose header allows alpha are decoded one after the other until one
        // has a pixel of alpha, and when none has, the layer is drawn as opaque. Decoding each tile took twice the time of the render, #3727.
        // A tile that does not decode leaves the layer to the SVG, with the lines of #3731 where its tiles overlap: `decodeImage` reads it.)
        const decode = async (t: TileImage) => builder.decodeImage!(tileBytes.get(t) ?? Uint8Array.from(atob(t.href.slice(t.href.indexOf(',') + 1)), c => c.charCodeAt(0)));
        const decoded = new Map<TileImage, Awaited<ReturnType<typeof decode>>>();
        const candidates = warp ? [...new Set(list.map(it => it.tile as TileImage).filter(t => t.alpha))] : [];
        // (An RGBA PNG is scanned for its alpha channel only, which is a quarter of the work of a decode, and the scans run together.
        // One that gives no answer (another kind of image, or a `decodeImage` of the caller) is decoded below.)
        const scans = await Promise.all(candidates.map(t => !o.decodeImage && tileBytes.has(t) ? pngTranslucent(tileBytes.get(t)!).catch(() => undefined) : undefined));
        let translucent = scans.includes(true), unread = false;
        for (const [n, t] of candidates.entries()) {
            if (translucent || scans[n] === false) continue;
            const px = await Promise.resolve(decode(t)).catch(() => undefined);
            if (!px) { unread = true; break; }
            decoded.set(t, px);
            translucent = px.data.some((v, i) => (i & 3) === 3 && v < 255);
        }
        // (A tile that did not decode may have alpha, so the tiles keep their flag and the SVG draws them as tiles with alpha, #3765.)
        if (warp && !translucent) { if (!unread) for (const it of list) delete (it.tile as TileImage).alpha; }
        else if (warp) {
            const k = o.highDensity ? 2 : 1, w = Math.round(tr.width * k), h = Math.round(tr.height * k), seen = warpParts(tr, list, w, h), [x0, y0, x1, y1] = seen.rect;
            const all = await Promise.all(list.map(it => decoded.get(it.tile as TileImage) ?? decode(it.tile as TileImage))).catch(() => undefined);
            if (all) for (const nearest of [false, true]) {
                const on = layers.filter(l => l.source === source && l.type === 'raster' && ((l.p.resampling?.eval(tr.zoom) ?? l.p.rasterResampling?.eval(tr.zoom)) === 'nearest') === nearest);
                if (!on.length || x1 <= x0) continue;
                const px = warpView(tr, list.map((it, n) => ({...it, tile: {...all[n], data: all[n].data as Uint8Array, cover: [0, 0, 1, 1] as [number, number, number, number]}})), list, w, seen.rect, nearest);
                const view = {href: base64(await encodePNG(x1 - x0, y1 - y0, px), 'image/png'), rect: [x0 / k, y0 / k, (x1 - x0) / k, (y1 - y0) / k]};
                for (const L of on) views.set(L.id, view);
            }
        }
        // Each `hillshade` or `color-relief` layer has its own images, computed with its paint properties: its tiles are under its id.
        // (A color-relief layer takes the path of a hillshade, with the colors of `reliefTile` in place of the shading.)
        for (const L of src.type === 'raster-dem' ? shades : []) {
            const parts = new Map<object, number[]>(), shown: typeof list = [];
            // `simplify` of the layer (`overrides` or `map-jr:first-view`) is the size of a shaded (or colored) pixel in pixels of the view. Its
            // default is 1, and 3 in a first view, whose bytes are in the page (the owner's decision in #3210): a tile of 256
            // pixels on 256 pixels of the view then gives an image of 86 pixels.
            const step = (it: RenderItem<TileIR | TileImage>) => Math.max(1, Math.round((L.ssr?.simplify ?? (coarse ? 3 : 1)) * (it.tile as unknown as ElevationTile).width / (TILE_SIZE * 2 ** (tr.zoom - it.id.z))));
            // The image has only the part of the tile that the view shows (#3568, #3573): an overzoomed tile spans many screens.
            // In a flat view without bearing the corners of the view go through the inverse of the matrix of the tile. In a view
            // with a bearing, in a tilted view, on 3D terrain and on the globe the part is what the image of the view samples
            // (`warpParts`), so that no pixel of it samples past the image (#3637). The part is cut at whole pixels of the image,
            // with one more on each side. The items of one tile (a copy of the world, the parts of an ancestor) share one image,
            // of the union of their parts. An item that the view does not show gets no image (#3574).
            // There the image of the view has 1.5 pixels for each shaded pixel and at most one for each pixel of the view, and
            // only the rows and columns that the tiles draw. In a flat view a shaded pixel has one size on the screen, which can be
            // more than `simplify` (a tile of 64 pixels on 256 pixels of the view), and the image has one pixel for each (the
            // owner's decision in #3671: 1.5 made the SVG of rough terrain about twice as large as the images of the tiles).
            const flat = !(tr.pitch || tr.heightAt || tr.globeness), warp = !flat || tr.bearing;
            const k = Math.min(1, (flat ? 1 : 1.5) / Math.max(L.ssr?.simplify ?? (coarse ? 3 : 1), flat ? Math.min(...list.map(it => step(it) * TILE_SIZE * 2 ** (tr.zoom - it.id.z) / (it.tile as unknown as ElevationTile).width)) : 0));
            const w = Math.max(1, Math.round(tr.width * k)), h = Math.max(1, Math.round(tr.height * k)), seen = warp && warpParts(tr, list, w, h);
            list.forEach((it, n) => {
                const t = it.tile as unknown as ElevationTile, f = step(it), [cx0, cy0, cx1, cy1] = it.clip;
                let b = seen ? seen.parts[n]?.map(v => v * EXTENT) : undefined;
                if (!seen) {
                    // The box of the tile that the view shows: the parallelogram of the tile on the screen, cut by the view.
                    const [ma, mb, mc, md, mx, my] = it.matrix, ux = ma * (cx1 - cx0), uy = mb * (cx1 - cx0), vx = mc * (cy1 - cy0), vy = md * (cy1 - cy0), det = ux * vy - uy * vx;
                    const ox = ma * cx0 + mc * cy0 + mx, oy = mb * cx0 + md * cy0 + my;
                    let s0 = 0, s1 = 1, t0 = 0, t1 = 1;
                    if (det) {
                        const S = [0, 1, 2, 3].map(k => (((k & 1) * tr.width - ox) * vy - ((k >> 1) * tr.height - oy) * vx) / det), T = [0, 1, 2, 3].map(k => (((k >> 1) * tr.height - oy) * ux - ((k & 1) * tr.width - ox) * uy) / det);
                        s0 = Math.max(0, Math.min(...S)); s1 = Math.min(1, Math.max(...S)); t0 = Math.max(0, Math.min(...T)); t1 = Math.min(1, Math.max(...T));
                    }
                    if (s0 <= s1 && t0 <= t1) b = [cx0 + s0 * (cx1 - cx0), cy0 + t0 * (cy1 - cy0), cx0 + s1 * (cx1 - cx0), cy0 + t1 * (cy1 - cy0)];
                }
                if (!b || !(b[0] < b[2] && b[1] < b[3]) && !seen) return;
                const lo = (c: number, size: number) => Math.min(size, Math.max(0, Math.floor(c / EXTENT * size / f - 1) * f)), hi = (c: number, size: number) => Math.min(size, Math.ceil(c / EXTENT * size / f + 1) * f);
                const i0 = lo(b[0], t.width), j0 = lo(b[1], t.height), i1 = Math.max(i0, hi(b[2], t.width)), j1 = Math.max(j0, hi(b[3], t.height));
                const was = parts.get(t);
                parts.set(t, was ? [Math.min(was[0], i0), Math.min(was[1], j0), Math.max(was[2], i1), Math.max(was[3], j1)] : [i0, j0, i1, j1]);
                shown.push(it);
            });
            const shaded = new Map<object, Shaded>();
            const shade = (it: RenderItem<TileIR | TileImage>) => {
                const t = it.tile as unknown as ElevationTile;
                let one = shaded.get(t);
                if (!one) {
                    const f = step(it), n = 2 ** it.id.z, [i0, j0, i1, j1] = parts.get(t)!;
                    const around = (dx: number, dy: number) => { const o = loaded.get(`${it.id.z}/${(it.id.x + dx + n) % n}/${it.id.y + dy}`) as unknown as ElevationTile | undefined; return o?.width === t.width && o.height === t.height ? o.pixels : undefined; };
                    // Each pixel of the image covers f by f pixels of the tile, and the image has one more pixel on each side, shaded from
                    // the neighbor tile. The SVG draws it at that size, from one pixel before the tile, and clips it to the tile: the
                    // smoothing of the viewer then goes on across the edge, where an image that ends at the edge showed a step of a
                    // whole pixel of the image, and an image that f does not divide is not stretched against its neighbors.
                    const cw = i1 - i0, ch = j1 - j0, img = tileImage(L.relief ? reliefTile(L, tr.zoom, t.width, t.height, t.pixels, src.encoding!, around, f, [i0, j0, cw, ch]) : shadeTile(L, tr.zoom, tr.bearing, tr.proj, it.id.z, it.id.y, t.width, t.height, t.pixels, src.encoding!, around, f, [i0, j0, cw, ch]), cw + 2 * f, ch + 2 * f, f);
                    shaded.set(t, one = {...img, cover: [(i0 - f) / t.width, (j0 - f) / t.height, img.width * f / t.width, img.height * f / t.height]});
                }
                return one;
            };
            // In a view with a bearing, in a tilted view, on 3D terrain and on the globe the server draws the tiles through their
            // cells into one image of the view (#3637). (A rasterizer smoothed the whole image of a tile again for each triangle
            // of a cell, and two triangles drew their edge twice. In a flat view with a bearing the clip of each tile, at a slant,
            // let the background show through a light line along the edges of the tiles; #3671.)
            if (seen) {
                const [x0, y0, x1, y1] = seen.rect, px = warpView(tr, shown.map(it => ({...it, tile: shade(it)})), list, w, seen.rect, L.p.resampling.eval(tr.zoom) === 'nearest');
                if (x1 > x0) views.set(L.id, {href: base64(await encodePNG(x1 - x0, y1 - y0, px), 'image/png'), rect: [x0 * tr.width / w, y0 * tr.height / h, (x1 - x0) * tr.width / w, (y1 - y0) * tr.height / h]});
                items.set(HILLSHADE + L.id, []);
                continue;
            }
            const pngs = new Map<Shaded, Promise<TileImage>>(), png = (it: RenderItem<TileIR | TileImage>) => {
                const img = shade(it);
                let one = pngs.get(img);
                if (!one) pngs.set(img, one = encodePNG(img.width, img.height, img.data).then(b => ({href: base64(b, 'image/png'), cover: img.cover})));
                return one;
            };
            items.set(HILLSHADE + L.id, await Promise.all(shown.map(async it => ({...it, tile: await png(it)}))));
        }
        if (!shades.length) items.set(source, list);
        if (!pixels) all.push(...list as RenderItem<TileIR>[]);
    });
    if (style.sprite && (patterned.length || layers.some(l => l.type === 'symbol'))) {
        jobs.push((async () => {
            // (A sprite of several sheets keeps each image: the icons of a sheet with an id other than `default` have the names `id:name`.)
            const sheets: {id: string; url: string}[] = style.sprite![0] === '[' ? JSON.parse(style.sprite!) : [{id: 'default', url: style.sprite!}];
            const loaded = await Promise.all(sheets.map(async ({id, url}) => {
                const one = await loadSprite(url, !!o.highDensity, request('sprite'));
                if (o.inlineImages) {
                    one.image = await dataURI('sprite image', one.image);
                    // The sheet has the size of its PNG, which can reach beyond the icons of the JSON file (#3338). Only the header is read.
                    const head = /^data:image\/png;base64,([A-Za-z0-9+/]{32})/.exec(one.image)?.[1];
                    const size = head ? pngSize(Uint8Array.from(atob(head), c => c.charCodeAt(0))) : undefined;
                    if (size) [one.width, one.height] = size;
                }
                return {id, one};
            }));
            // (No prototype: a name such as `constructor` is a missing image, as in the map, #4073.)
            const icons: Sprite['icons'] = Object.create(null);
            loaded.forEach(({id, one}, sheet) => { for (const name in one.icons) icons[id === 'default' ? name : `${id}:${name}`] = {...one.icons[name], sheet}; });
            sprite = {...loaded[0].one, icons, sheets: loaded.map(({one}) => one)};
        })());
    }
    await Promise.all(jobs);
    await Promise.all(loads.values());
    const slotted = templates();
    if ([...loads.keys()].some(name => Object.hasOwn(slotted, name))) {
        builder.setTemplates(slotted);
        await Promise.all(rebuilds.map(f => f()));
    }

    const find = (name: string) => {
        // (An image of `images` or of the style takes the place of an image of the sprite with the same name.)
        const fromSprite = (sprite as Sprite | null)?.icons[name];
        if (fromSprite && !owned.has(name)) return fromSprite;
        if (!images.has(name)) {
            // An image of `images`: for a template, the name has the value of each slot (see `buildTile`).
            const [image, ...values] = name.split(VARIANT), own = documents.get(image);
            // (`resolveImage` is asked for a name that `images` does not have, and never for the name of a variant.)
            let img = own || values.length ? undefined : o.resolveImage?.(name);
            if (own) {
                const slots = templateSlots(own.image), [w, h] = svgSize(own.image);
                img = {svg: fillTemplate(own.image, Object.fromEntries(slots.map((s, i) => [s, values[i]]))), width: own.width ?? w, height: own.height ?? h};
            }
            if (img) images.set(name, img); else return undefined;
        }
        const img = images.get(name)!;
        return {x: 0, y: 0, width: img.width, height: img.height, pixelRatio: 1, custom: true};
    };
    // `coalesce` with images gives several names (see `pickImage`). The SVG gets the name of the image that is drawn.
    const picked = new Map<string, string>();
    // (Images inside `format` text are sized by `find`, and the SVG draws them as it draws icons.)
    // (Vertical text is a part that loads on demand: the server waits for it when a layer can write vertically, or can put a
    // line label in a column, which takes the vertical form of its punctuation (#4732).)
    const shaper = new NotingShaper(style.glyphs, [...(style.fonts ?? []), ...fontFaces(o.fonts)], o.fontFamily ?? DEFAULT_FONT);
    // The map requests the file 0-255 of the font of each symbol layer of the view at its start (`GlyphAtlas.warm`), also when no text needs it (#3730).
    for (const l of layers) if (l.type === 'symbol' && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom && !l.p.font.dd && (l.p.field.dd || l.p.field.eval(tr.zoom) !== '')) shaper.note(l.p.font.eval(tr.zoom));
    if (style.layers.some(l => l.type === 'symbol' && (JSON.stringify((l.layout as Record<string, unknown> | undefined)?.['text-writing-mode'] ?? '').includes('vertical') || JSON.stringify((l.layout as Record<string, unknown> | undefined)?.['symbol-placement'] ?? '').includes('line')))) await loadColumns().catch((err: Error) => { shaper.noColumns = true; warn(err.message); });
    shaper.images = find;
    const place = () => placeLabels(tr, all, layers, shaper, new CollisionGrid(), name => {
        const one = pickImage(name, find);
        if (one !== name) picked.set(name, one);
        return find(one);
    });
    let labels = place();
    // The labels are placed with the advances of the glyph files that the map draws with (#3689). The first placement notes the files
    // of the text, which are requested, at most GLYPH_FILES_RENDER, and the labels are placed again. A file that fails keeps the
    // estimate for its characters, and the render goes on.
    const got = await Promise.all([...shaper.files.values()].filter(f => f[3]).map(async (f, i) => {
        const url = f[3]!;
        try {
            if (i >= GLYPH_FILES_RENDER) throw Error(`the render requests at most ${GLYPH_FILES_RENDER} glyph files`);
            // (A glyph file is read up to 1 MB of its decoded bytes, and a smaller "maxBytes" holds; the files of the usual fonts are below
            // 100 KB. The reading stops at the limit.)
            const bytes = new Uint8Array(await (await request('glyphs')(url, undefined, GLYPH_BYTES)).arrayBuffer()), advances: number[] = [], middles: number[] = [];
            // (Only the glyphs of the range of the file: the map reads no other. An advance above 255 px at 24 px makes the file a failure:
            // no font has one, and a label of such widths would take the placement seconds or more.)
            // A glyph of another range keeps the estimate of its character, as a file with no glyph does.)
            for (const [code, g] of readGlyphs(bytes, true)) if (code >> 8 === f[1]) {
                if (!((advances[code & 255] = g[7] ?? 0) < 256)) throw Error(`the advance of a glyph is ${g[7]}, more than 255`);
                // The middle of the ink of each kana and ideograph, by `top` and the height, as the map places the glyph (#3674).
                // (A middle more than one em from that of Noto Sans CJK is no font's: the glyph is left out of the median.)
                const middle = (g[6] ?? 0) - (g[4] ?? 0) / 2;
                if (KANA_IDEOGRAPH.test(String.fromCharCode(code)) && Math.abs(middle - NOTO_MIDDLE) <= 24) middles.push(middle);
            }
            f[2] = advances;
            shaper.inks.set(f[0], [...shaper.inks.get(f[0]) ?? [], ...middles]);
            return 1;
        } catch (e) {
            // E3689: A glyph file of the style failed: a request that failed or was refused, a limit of the render, or a file that is no
            // glyph file or has an advance above 255. The render goes on, and the labels of its characters have estimated widths. The
            // message is shown once for each host, for the first 100 hosts of the process, so that a server whose `allowHosts` leaves out
            // the host of the glyph files does not warn at each render.
            const host = url.split('/')[2], reason = (e as Error)?.message ?? e;
            if (!warnedGlyphs.has(host) && warnedGlyphs.size < 100) { warnedGlyphs.add(host); warn(`[map-jr-gl] E3689 server render: the glyph file ${show(url)} was not loaded, so its labels have estimated widths. Check "glyphs" and "allowHosts". The error: ${reason}`); }
        }
    }));
    // (The median over all the files of a font stack, with at least 16 kana and ideographs: their middle is a property of the font.)
    for (const [stack, m] of shaper.inks) if (m.length > 15) shaper.middles.set(stack, m.sort((a, b) => a - b)[m.length >> 1]);
    if (got.some(Boolean)) { shaper.reset(); picked.clear(); labels = place(); }
    // With 3D terrain, a label behind a ridge keeps its room and is drawn faint, or left out when the ground hides it, as the
    // map draws it in its frame (#4588).
    labels = labels.filter(l => {
        const v = seenOf(tr, l, l.depth);
        if (v < 1) { l.alpha = (l.alpha ?? 1) * v; if (l.icon) l.icon.opacity *= v; }
        return v >= 0.1;
    });
    // A label along a line that stands in a column draws the text of the column (the vertical form of its punctuation), which the
    // map takes in its frame (`moveLabel`); the placement keeps the horizontal text (#4732).
    const F = new LineLists();
    for (const l of labels) {
        if (l.icon) l.icon.name = picked.get(l.icon.name) ?? l.icon.name;
        if (l.follow && l.shaped?.column) { const d = {...l, curve: undefined, ground: undefined}; moveLabel(tr, l, d, l.ax, l.ay, l.depth, 0, false, [], F); if (d.shaped) l.shaped = d.shaped; }
    }
    // The images of the patterns of fill, fill-extrusion and background layers, of the layer and of each batch (`Batch.pats`):
    // `find` puts an image of `images` or of `resolveImage` into `images`, where the SVG takes it (#3191). `pickImage` does not
    // call it for one name, so the loop does (#5167).
    for (const L of patterned) for (const v of new Set([L.p.pattern.dd ? '' : L.p.pattern.eval(tr.zoom), ...all.flatMap(it => Object.entries(it.tile.layers).flatMap(([k, b]) => k.split('\0')[0] === L.id ? b.pats ?? [] : []))])) if (v) find(pickImage(String(v), find));
    // The cosine of the sharpest turn at which each line layer joins the pieces of its lines (#3660). Round caps with round
    // joins draw the same at any turn, and other caps and joins where the outline moves by at most half a pixel: a butt or
    // square cap leaves a notch `w * sin(turn / 2)` wide, and another join on round caps moves the outline by
    // `w / 2 * (1 / cos(turn / 2) - 1)`. `w` is the width of the line, and 16 pixels where it depends on the feature. A turn
    // of more than 90° is not joined (`joinLines` has that rule), because `simplify` drops the tip where a line turns back,
    // and a dashed line is not joined. The line layers of one source, source layer and filter draw the same lines, and two
    // of them share one path where their lines look the same, so each joins as the strictest of them. Filters that differ
    // only in form are one filter here (`filterForm`, #3680). Two layers that draw with another step of `precision` share no path,
    // so each joins as it allows (#3711). The step of the scene is that of `svgParts`.
    const step = o.precision ?? (root?.precision as number | undefined) ?? (firstView ? 1 : tr.pitch > 0 || tr.heightAt || tr.globeness > 0 ? 0.5 : 0.25);
    const lineGroup = new Map(style.layers.filter(l => l.type === 'line').map(l => [l.id, JSON.stringify([l.source, l['source-layer'], filterForm(l.filter), filterForm(l.metadata?.['map-jr:and-filter']), (l.metadata?.[FIRST_VIEW_KEY] as FirstViewOverrides | undefined)?.precision ?? step])])), strictest = new Map<string, number>();
    for (const {id, p, visible, minzoom, maxzoom} of layers) {
        const k = lineGroup.get(id), z = tr.zoom;
        // (Only the layers that this render draws: a dashed layer that is hidden or out of its zooms stops no joins.)
        if (k === undefined || !visible || z < minzoom || z >= maxzoom) continue;
        const gap = p.gap.dd ? 0 : p.gap.eval(z) as number, w = p.width.dd || p.gap.dd ? 16 : (gap > 0 ? gap + 2 * (p.width.eval(z) as number) : p.width.eval(z) as number);
        const cos = p.dash.dd || p.dash.eval(z) ? 2 : p.cap.eval(z) !== 'round' ? 1 - 1 / (2 * w * w) : p.join.dd || p.join.eval(z) !== 'round' ? 2 * (w / (w + 1)) ** 2 - 1 : -1;
        strictest.set(k, Math.max(strictest.get(k) ?? -1, cos));
    }
    // (svgParts compiles the sky and the light, after the awaits of the requests, while another render that runs at the
    // same time can have set its global state for the expressions: #4376.)
    compileFor(states);
    const parts = svgParts({
        tr, layers, items, pictures, views, labels, sky: style.sky as Record<string, unknown> | undefined, light: style.light, sprite, density: o.highDensity ? 2 : 1, images, fontFamily: o.fontFamily ?? DEFAULT_FONT, label: o.label,
        rootAttrs, firstView, coarse, precision: step,
        joins: new Map([...lineGroup].map(([id, k]) => [id, strictest.get(k) ?? 2])),
        // Once for each layer and render: a server renders other styles in other calls, so no list of layers is kept between calls (#2434).
        skipped: (layerId, kind) => warn(`[map-jr-gl] E2434 server render: the layer "${layerId}" is not drawn, because the server render does not draw ${kind}. The map draws it in the browser. To leave it out of the server render without this warning, set overrides: {"${layerId}": {hidden: true}}.`),
    });
    // The files other than tiles that the map in the browser loads late for this view (#3394): the glyph files of the text of the view,
    // and the sprite at both pixel ratios. (Preload links for the style and the TileJSON files did not make the map idle sooner.)
    const resources: FirstViewResource[] = [];
    for (const f of shaper.files.values()) if (f[3]) resources.push({url: f[3], type: 'Glyphs'});
    resources.push(...spriteFiles(style.sprite));
    return {svg: joinSVG(parts), parts, fonts: [...(style.fonts ?? []), ...fontFaces(o.fonts)], tiles: [...new Set(urls)], resources, attribution: credited(style, layers, tr.zoom), view: {lat: tr.lat, zoom: tr.zoom, minZoom: tr.low((o as FirstViewOptionsBase).minZoom ?? -2), bearing: tr.bearing, pitch: tr.pitch, roll: tr.roll}};
}

/** The sprite files at both pixel ratios, for `resources` of a first view. */
function spriteFiles(sprite: string | undefined): FirstViewResource[] {
    const files: FirstViewResource[] = [];
    if (sprite) for (const {url} of sprite[0] === '[' ? JSON.parse(sprite) as {url: string}[] : [{url: sprite}]) for (const pixelRatio of [1, 2] as const) {
        for (const [ext, type] of [['.json', 'SpriteJSON'], ['.png', 'SpriteImage']] as const) files.push({url: url + (pixelRatio > 1 ? '@2x' : '') + ext, type, pixelRatio});
    }
    return files;
}

/**
 * The credits of a render. They are those of `getAttributions` of the map: only the sources that a visible layer uses at this zoom,
 * so that they do not change when the map takes over.
 */
function credited(style: Awaited<ReturnType<typeof resolveStyle>>, layers: CompiledLayer[], zoom: number): string[] {
    return [...new Set(Object.entries(style.sources).filter(([id]) => layers.some(l => l.source === id && l.visible && zoom >= l.minzoom && zoom < l.maxzoom)).map(([, s]) => s.attribution?.trim()).filter((a): a is string => !!a).map(cleanCredits).filter(Boolean))];
}

/**
 * The shaper of the server render, which also notes the glyph file (the font stack, the range of 256 characters, the advances of the
 * file once it loaded, and the URL) of each character of the text, as the map in the browser requests them when the style has `glyphs` (#3394). An
 * image in the text has none (`EstimateShaper` does not ask for it). A character of a glyph file that the render has takes the
 * advance of the file (#3689).
 */
class NotingShaper extends EstimateShaper {
    files = new Map<string, [stack: string, range: number, advances: number[] | undefined, url: string | undefined]>();
    private faces: {name?: string; ranges: number[][]}[];
    constructor(private glyphs?: string, faces: FontSource[] = [], private family = DEFAULT_FONT) { super(); this.local = !glyphs; this.withGlyphs = !!glyphs; this.faces = faces.map(f => ({name: f.name, ranges: codeRanges(f.unicodeRange)})); }
    /** Whether a face of `font-faces` or `fonts` for a name of the stack covers the code points, so that the map draws them with the face and requests no glyph file (#4204). */
    private face(stack: string, code: number, last = code) {
        return stack.split(',').some(name => this.faces.some(f => f.name === name.trim() && f.ranges.some(([a, b]) => code >= a && last <= b)));
    }
    /**
     * By font stack: the median middle of the ink of the kana and ideographs of its glyph files, in pixels at 24 px above the
     * baseline of the files (`top` minus half the height; #3674).
     */
    middles = new Map<string, number>();
    /** By font stack: the middles of the ink of the kana and ideographs of its glyph files that loaded. */
    inks = new Map<string, number[]>();
    /**
     * An upright CJK character of a glyph file is drawn by the font of the browser, which places its ink as Noto Sans CJK does
     * (VERTICAL_ORIGIN of svg.ts). The map draws it where its glyph file puts it: lower by the distance from the middle of the
     * ideographs of Noto Sans CJK (NOTO_MIDDLE) to that of the file's font. This holds for every upright character of the
     * file, punctuation included: the map places each glyph by its own `top`, and the font places its punctuation with its
     * ideographs ("。" of "Arial Unicode MS" sits 2 px higher than in Noto Sans CJK at 24 px, as its kana do).
     * A CJK character of a horizontal line moves by the distance from LINE_MIDDLE instead (#3762).
     */
    drop(ch: string, font: string) {
        const middle = UPRIGHT.test(ch) ? this.middles.get(splitFontKey(font)[2]!) : undefined;
        return middle === undefined ? 0 : (this.upright ? NOTO_MIDDLE : LINE_MIDDLE) - middle;
    }
    exact(ch: string, font: string) {
        const code = ch.codePointAt(0)!, stack = splitFontKey(font)[2], key = stack + '|' + (code >> 8);
        if (!stack || this.face(stack, code) || startsGeneric(stack)) return;
        let f = this.files.get(key);
        if (!f) {
            const url = this.glyphs?.replace('{fontstack}', encodeURIComponent(stack)).replace('{range}', `${code >> 8 << 8}-${(code >> 8 << 8) + 255}`);
            this.files.set(key, f = [stack, code >> 8, undefined, url]);
        }
        return f[2]?.[code & 255];
    }
    /** The context of a canvas when the render runs in a browser, or null. */
    private canvas?: OffscreenCanvasRenderingContext2D | null;
    private widths = new Map<string, number>();
    /**
     * In a browser, the map measures a character that no glyph file gives on a canvas, and the render measures it in the same way
     * (`GlyphAtlas.glyph`), so that both break a label at the same places. A web font of the style keeps the estimate: the page may not have loaded it.
     */
    measured(ch: string, font: string) {
        const [variant, family, stack] = splitFontKey(font);
        if (this.canvas === undefined) {
            // (A runtime other than a browser can have an `OffscreenCanvas` with no 2D context.)
            try { const c = typeof OffscreenCanvas === 'undefined' ? null : new OffscreenCanvas(1, 1).getContext('2d'); this.canvas = c && 'measureText' in c ? c : null; } catch { this.canvas = null; }
        }
        const c = this.canvas;
        if (!c || this.face(stack ?? family, ch.codePointAt(0)!)) return;
        const key = font + '|' + ch;
        let w = this.widths.get(key);
        if (w === undefined) {
            const list = cssFamilies(stack ?? family);
            c.font = `${variant} ${EM * CANVAS_SCALE}px ${list ? list + ', ' : ''}${this.family}`;
            c.textRendering = 'geometricPrecision';
            this.widths.set(key, w = c.measureText(ch).width / CANVAS_SCALE);
        }
        return w;
    }
    /** Notes the file 0-255 of a font stack, which the map requests at its start (`GlyphAtlas.warm`). */
    note(names: unknown) {
        const stack = Array.isArray(names) ? names.join(',') : String(names);
        if (this.face(stack, 0, 255) || startsGeneric(stack)) return;
        if (!this.files.has(stack + '|0')) this.files.set(stack + '|0', [stack, 0, undefined, this.glyphs?.replace('{fontstack}', encodeURIComponent(stack)).replace('{range}', '0-255')]);
    }
}

/** The options of `renderFirstView`: those of `renderToSVG`, and the credits and the controls of the first view. */
export type FirstViewOptions = FirstViewOptionsBase & RenderView;

/** The members of `FirstViewOptions`, with `center` and `zoom` optional. `FirstViewOptions` adds that a view is required. */
export interface FirstViewOptionsBase extends RenderOptionsBase {
    /** The attribution as HTML, instead of that of the sources, or `false` for none. */
    attribution?: string | string[] | false;
    /**
     * The controls of the map, for example `[navigation(), scale()]`. With this option (also `[]`), the first view has the
     * attribution and these controls as static markup, with the style sheet of the controls, as the map has them at its first frame.
     * A control from `custom()` is left out. Without the option, the first view has a plain element for the credits and no controls.
     */
    controls?: ControlSpec[];
    /**
     * Whether the HTML has only the controls and the attribution, and no image. Without
     * `controls`, it has the attribution only. With `true`, the render reads the style and the TileJSON of its sources for the
     * attribution, and requests no tile and no GeoJSON file. `tiles` of the result is then empty.
     * @default false
     */
    controlsOnly?: boolean;
    /** The texts of the controls. It has an effect with `controls`. */
    locale?: Record<string, string> | null;
    /** The nonce of a Content Security Policy with `style-src 'nonce-…'`. Without it, the first view has `style` attributes. */
    nonce?: string | null;
    /** The lowest zoom level of the map, at which the button to zoom out is disabled. */
    minZoom?: number | null;
    /** The highest zoom level of the map, at which the button to zoom in is disabled. Without `fitMaxZoom`, it is also the highest zoom of the fit to `bounds`. */
    maxZoom?: number | null;
    /** The projection, which replaces that of the style. With `{type: 'globe'}`, the render draws the globe and the globe control is on. */
    projection?: {type?: unknown} | null;
    /** The options of the attribution control, such as `{compact: true}`. They have an effect with `controls`. */
    attributionOptions?: AttributionOptions | null;
    /**
     * The CSS selector of the element that your site marks in dark mode, for example `'.dark'` for
     * `<html class="dark">`. With `colorScheme: 'auto'`, the first view then shows its dark scheme inside such an element,
     * and no longer follows the media query `prefers-color-scheme`. The image, the attribution and the controls follow it,
     * as the map does with `darkModeSelector` of the description.
     */
    darkModeSelector?: string | null;
}

/** The result of `renderFirstView`. */
export interface FirstViewResult {
    /** The HTML for the element of the map. It is a `<style>` element with `css`, when there is any, and then `markup`. */
    html: string;
    /**
     * The CSS of `html`, for a page that writes its styles somewhere else. It has the rule of the dark scheme with `colorScheme: 'auto'`, the style sheet of the controls with
     * `controls`, and the positions with a `nonce`. It is `''` when the first view has no rule.
     */
    css: string;
    /** The HTML without its `<style>` element, for a page that uses `css`. */
    markup: string;
    /** The URLs of the tiles in view. Write them as `<link rel="preload" as="fetch" crossorigin>` so that the browser loads them early. */
    tiles: string[];
    /**
     * The font and icon files that the map loads for this view. Write them as `<link rel="preload" as="fetch" crossorigin>`,
     * with a `media` query for each `pixelRatio`.
     */
    resources: FirstViewResource[];
}

/** A file of `resources` of `FirstViewResult`. */
export interface FirstViewResource {
    /** The URL of the file. */
    url: string;
    /** The kind of the file: a font file, or the list or the image of the icons. */
    type: 'Glyphs' | 'SpriteJSON' | 'SpriteImage';
    /** For an icon file, `2` for screens with a pixel ratio above 1, and `1` for other screens. */
    pixelRatio?: 1 | 2;
}

/**
 * Renders the first view of a map as HTML for a page from a server: the SVG, with the credits over it. Put the HTML into
 * the element of the map; the map removes it when it has loaded the tiles of its first view, just before `load`.
 * With `controls`, the HTML also has the attribution and the controls of the map as static markup, with their style
 * sheet, in the positions and the look that the map gives them, so that the map takes over with no visible change.
 * @param o The options of `renderToSVG`. `attribution` sets the credits instead of those of the sources, and `false` shows none.
 * `colorScheme` sets the colors of the credits and the controls; `'auto'` follows the browser. With `'auto'`, the image
 * has the light and the dark scheme of the style in one SVG, and a CSS rule shows the dark one in a dark browser.
 * @returns A promise of the HTML and the URLs of the tiles. It rejects as `renderToSVG` does.
 */
export async function renderFirstView(o: FirstViewOptions): Promise<FirstViewResult> {
    checkOptions('renderFirstView', o, FIRST_VIEW_OPTIONS);
    // With `center` and `zoom`, the image is drawn at 1:1, centered and cropped by a box of the element's size. An element that
    // is wider or higher than the render is covered: the image is scaled up as little as covers it, and is not letterboxed
    // (#1427). With `bounds` the image is scaled to cover the element. The map starts at the view that the image shows (#4744, #5105).
    // With a `nonce` the sizes and positions are rules of a style sheet that carries it, and the markup has no `style` attribute, which
    // a Content Security Policy with `style-src 'nonce-…'` blocks (#466). Without a `nonce` they stay `style` attributes. A rule is named
    // by its content, so that two maps with different sizes on one page do not share a class.
    const sheet: string[] = [];
    const st = (key: string, css: string) => {
        if (!o.nonce) return `style="${css}"`;
        sheet.push(`.map-jr-ssr-${key}{${css}}`);
        return `class="map-jr-ssr-${key}"`;
    };
    const wh = `${o.width}x${o.height}`.replace(/\W/g, '_');
    // (The selector is written into a style sheet many times: it has at most 200 characters, no character that ends a rule or the
    // element, no comment, and its quotes and brackets are closed. Another value becomes a selector that matches nothing, as the
    // map in the browser reads it, so the first view is light, and the control colorScheme() still shows 'auto': #3232.)
    if (o.darkModeSelector != null && badSelector(o.darkModeSelector)) {
        const selector = String(JSON.stringify(o.darkModeSelector)).slice(0, 80);
        console.warn(`[map-jr-gl] E1425 server render: "darkModeSelector" is ${selector}, which is not a CSS selector of at most 200 characters without <, >, {, }, ;, @, \\ or a comment, so it matches nothing and the first view is light, as the map is. Pass a CSS selector that matches an ancestor of the map while the page is dark, for example darkModeSelector: ".dark".`);
        o = {...o, darkModeSelector: ':not(*)'};
    }
    const auto = o.colorScheme === 'auto', selector = o.darkModeSelector;
    // With 'auto', the light and the dark scheme are rendered and written as one SVG (#1425). The two renders share their
    // requests, so the second one fetches only what the first did not; each has the whole of `timeout`. A warning that both give is written once.
    const told = new Set<string>(), warn = (message: string) => { if (!told.has(message)) { told.add(message); console.warn(message); } };
    const shared: Shared | undefined = auto ? new Map() : undefined;
    // Without the image (`controlsOnly: true`, #4753), the first view has the controls and the credits only, and no rule of the image.
    // (A value that is not true or false, `null` included, is read as false, with the message E14753 once for the process.)
    if (o.controlsOnly !== undefined && typeof o.controlsOnly != 'boolean' && !warnedOptions.has('"controlsOnly"')) { warnedOptions.add('"controlsOnly"'); const wrongValue = o.controlsOnly === null ? 'null' : given(o.controlsOnly); warn(`[map-jr-gl] E14753 server render: "controlsOnly" is ${wrongValue}, which cannot be used. The view is drawn with its picture. Pass true or false.`); }
    const picture = o.controlsOnly !== true;
    const rootAttrs = !picture ? '' : `data-map-jr-ssr="" preserveAspectRatio="xMidYMid slice" ${st(o.bounds ? 'p' : 'p' + wh, `position:absolute;${o.bounds ? 'inset:0;width:100%;height:100%' : `left:50%;top:50%;width:max(100%,${o.width}px);height:max(100%,${o.height}px);transform:translate(-50%,-50%)`};max-width:none;max-height:none`)}`;
    const made = await renderView(o, rootAttrs, warn, shared, true);
    let scope = '', rule = '';
    // (A global state `color-scheme` of the options sets both schemes of one style, so the second render would be the first.)
    // (Without the image, the second render gives its credits and its files only.)
    if (auto && (o.globalState?.['color-scheme'] == null || isStylePair(o.style))) {
        const dark = await renderView({...o, colorScheme: 'dark'}, rootAttrs, warn, shared, true), merged = picture ? mergeSchemes(made.parts, dark.parts) : {svg: '', dark: ''};
        made.svg = merged.svg;
        made.tiles = [...new Set([...made.tiles, ...dark.tiles])];
        made.resources = [...made.resources, ...dark.resources.filter(r => !made.resources.some(m => m.url === r.url))];
        made.attribution = [...new Set([...made.attribution, ...dark.attribution])];
        if (merged.dark) {
            // (A dark value that refers to a definition, such as the gradient of the atmosphere, gets the prefix of the ids below.)
            merged.dark = merged.dark.replace(/url\(#/g, 'url(#' + idPrefix(made.svg));
            // The rule is named by its content and its selector, as the rules of the sheet are: two maps on one page with other colors
            // or another `darkModeSelector` do not share it.
            const at = `[data-map-jr-scheme="${textKey(merged.dark + (selector?.trim() ?? ''))}"]`;
            scope = ` ${at.slice(1, -1)}`;
            rule = selector ? `:is(${selector.trim()}) ${at}{${merged.dark}}` : `@media (prefers-color-scheme:dark){${at}{${merged.dark}}}`;
        }
    }
    // The ids of the SVG start with `m` and two characters made from its content (1,296 values), so that two maps on one page do not
    // refer to each other's definitions (#3188). A longer name adds a few kilobytes to a large SVG (the decision in #3188).
    if (picture) {
        made.svg = scopeIds(made.svg, idPrefix(made.svg));
        made.svg = `<div data-map-jr-ssr=""${scope} ${st('box', 'position:absolute;inset:0;overflow:hidden')}>${made.svg}</div>`;
    }
    // The blends and the pixelated images of the SVG become classes too (#5101). A rule is written once.
    if (o.nonce) made.svg = made.svg.replace(/ style="(mix-blend-mode|isolation|image-rendering):([a-z-]+)"/g, (_, name, value) => ' ' + st(value, `${name}:${value}`));
    // And so do the `style` attributes of the images of the style and of `images` (#5242).
    if (o.nonce) made.svg = styleClasses(made.svg, css => st(textKey(css), css));
    // `html` is one `<style>` element with every rule, and then the markup. (Without a `nonce` the sheet is empty, and the positions are `style` attributes.)
    const result = (markup: string, more = ''): FirstViewResult => {
        const css = [...new Set(sheet)].join('') + rule + more;
        return {tiles, resources: made.resources, css, markup, html: (css ? `<style data-map-jr-ssr=""${o.nonce ? ` nonce="${escapeXML(o.nonce)}"` : ''}>${css}</style>` : '') + markup};
    };
    // The fonts of the style and of the options, as `@font-face` rules: the labels name their family, and the page loads the file.
    const faces = fontFaceRules(made.fonts, o.allowHosts?.map(h => h.toLowerCase()));
    sheet.push(...faces.rules);
    if (faces.left.length) {
        const urls = faces.left.slice(0, 3).map(u => JSON.stringify(u.slice(0, 80))).join(', ');
        warn(`[map-jr-gl] E3206 server render: the font URLs ${urls} has no @font-face in the first view. Give an absolute http:, https: or data: URL whose host is in "allowHosts", and at most 64 fonts. The labels use the fallback font until the map loads it.`);
    }
    const raw = o.attribution === false ? false : [o.attribution ?? made.attribution].flat();
    const {tiles} = made;
    if (o.controls) {
        const parts = controlsParts({controls: o.controls, ...made.view, colorScheme: o.colorScheme ?? 'light', locale: o.locale, nonce: o.nonce, maxZoom: o.maxZoom,
            projection: o.projection, terrain: !!o.terrain, credits: raw, attribution: o.attributionOptions, darkModeSelector: selector});
        return result(made.svg + parts.markup, parts.css);
    }
    const credits = raw === false ? [] : raw.map(cleanCredits).filter(Boolean);
    const light = 'background:rgba(255,255,255,.75);color:#333', dark = 'background:rgba(30,30,30,.75);color:#ccc';
    // With 'auto' the box has `light-dark()`, which follows the scheme of the browser. With `darkModeSelector` the colors are two rules,
    // inside and outside an element that matches the selector, and the `style` attribute has none, because it would win over a rule.
    // (WebKit resolves `light-dark()` by the scheme of the browser even under `color-scheme: light`, so a rule of `color-scheme` does not do.)
    const page = auto && selector ? darkScope(selector) : undefined;
    const colors = o.colorScheme === 'dark' ? dark : page ? '' : auto ? light + ';color-scheme:light dark;background:light-dark(rgba(255,255,255,.75),rgba(30,30,30,.75));color:light-dark(#333,#ccc)' : light;
    const box = credits.length ? `<div data-map-jr-ssr=""${page?.attr ?? ''} ${st(o.colorScheme === 'dark' ? 'cdark' : page ? 'csel' : auto ? 'cauto' : 'clight', `position:absolute;right:0;bottom:0;${colors && colors + ';'}font:11px/1.4 ${DEFAULT_FONT};padding:2px 6px`)}>${credits.join(' ')}</div>` : '';
    return result(made.svg + box, box && page ? `${page.out}{${light}}${page.at}{${dark}}` : '');
}

/** The options of `renderElement`: those of `renderToSVG` that the description does not give, and the attributes of the element. */
export interface ElementRenderOptions extends Omit<RenderOptionsBase, 'style' | 'colorScheme' | 'globalState' | 'center' | 'zoom' | 'bearing' | 'pitch' | 'roll' | 'bounds' | 'padding' | 'fitMaxZoom' | 'viewPadding' | 'renderWorldCopies' | 'maxBounds' | 'centerElevation' | 'scaleFactor' | 'width' | 'height' | 'images' | 'fontFamily' | 'sources' | 'layers' | 'sprite' | 'terrain' | 'sky' | 'light' | 'data' | 'fonts'> {
    /**
     * The width in CSS pixels that the map has on most screens.
     * @default 800
     */
    width?: number;
    /**
     * The height in CSS pixels that the map has on most screens.
     * @default 500
     */
    height?: number;
    /** The attribution as HTML, instead of that of the sources. */
    attribution?: string | string[];
    /** Whether the HTML has only the controls and the attribution, and no image. @default false */
    controlsOnly?: boolean;
    /**
     * 3D terrain of the image, or `null` for a flat image, while the map keeps the terrain of the
     * description. When it is absent, the first view takes the `terrain` of the description.
     */
    terrain?: object | null;
    /**
     * More attributes of the element, for example `{id: 'map', style: 'height: 400px'}`. The text of
     * `style` is appended to `display:block;position:relative;overflow:hidden`. A name that starts with `on` throws.
     * An entry whose name the element already has, from the description or from an earlier entry, is left out. Names are compared without letter case.
     */
    attributes?: Record<string, string>;
}

// The names that `renderElement` warned about, once per process; it holds no state of a map.
const warnedAttributes = new Set<string>();

/**
 * Turns a description into the options of `renderFirstView`, so that a page passes its description once:
 * `renderFirstView(firstViewOptions(description))`. The view, the style, the images, the sources, the layers, the data,
 * the controls and the other fields that the first view reads come from the description. The result is a plain object, so
 * a page can add or replace an option: `{...firstViewOptions(description), timeout: 3000}`.
 * @param description The description of the map, as for `createMap`. A field that is `null` counts as not set.
 * @param options What the description does not give: the size of the element (800 by 500 pixels when not set), the credits
 * to show, and the options of the render, such as `timeout` or `overrides`.
 */
export function firstViewOptions(description: MapDescription, options: DescriptionRenderOptions = {}): FirstViewOptions {
    if (!description || typeof description !== 'object' || Array.isArray(description)) throw new Error(`[map-jr-gl] E2358 firstViewOptions(): the description is missing or is not an object. Pass the description of the map, an object with a "style", for example firstViewOptions({style, initialView: {center: [0, 0], zoom: 2}}).`);
    const d = unset(description) as Given & Record<string, unknown>, view: Record<string, unknown> = {...d.initialView, ...d.view};
    const {width = 800, height = 500, attribution, ...rest} = options;
    // Like the map, a `view` takes the place of the `initialView`, bounds included.
    const fit = !d.view && d.initialView?.bounds;
    return {...rest, style: d.style as FirstViewOptions['style'], center: (view.center as LngLatLike) ?? [0, 0], zoom: (view.zoom as number) ?? 0, bearing: view.bearing as number, pitch: view.pitch as number, roll: view.roll as number,
        bounds: fit ? fit as LngLatBoundsInput : undefined, padding: d.initialView?.fitPadding, fitMaxZoom: d.initialView?.fitMaxZoom, width, height,
        images: d.images as RenderOptionsBase['images'], sources: d.sources, layers: d.layers as RenderOptionsBase['layers'], terrain: rest.terrain === undefined ? d.terrain : rest.terrain, sky: d.sky, light: d.light, sprite: d.sprite, data: d.data, fontFamily: d.fontFamily, fonts: d.fonts as FontFaces | undefined,
        attribution: d.attribution === false ? false : attribution, colorScheme: d.colorScheme ?? 'light', darkModeSelector: d.darkModeSelector, globalState: d.globalState as Record<string, unknown> | null | undefined,
        controls: (d.controls ?? []) as ControlSpec[], locale: d.locale, label: rest.label ?? d.locale?.['Map.Title'], nonce: d.nonce, minZoom: d.minZoom, maxZoom: d.maxZoom, maxPitch: d.maxPitch, projection: d.projection as {type?: unknown} | null | undefined,
        viewPadding: d.padding, renderWorldCopies: d.renderWorldCopies, maxBounds: d.maxBounds as LngLatBoundsInput | undefined, centerElevation: d.centerElevation, scaleFactor: d.scaleFactor,
        attributionOptions: d.attribution === false ? undefined : d.attribution as AttributionOptions | undefined};
}

/** The options of `firstViewOptions`: those of `renderFirstView` that the description does not give. */
export type DescriptionRenderOptions = Omit<ElementRenderOptions, 'attributes'>;

/**
 * Renders the element `<map-jr>` of `@map-jr/map-jr-gl/element` for a description, with the first view as its content.
 * A field that has an attribute of `<map-jr>` and a value that is not an object, such as `zoom` or the URL of a style,
 * becomes that attribute. Set the other fields, such as `layers`, `data` or a style object, as properties of the element in the page, with the same values.
 * @returns A promise of the HTML. When the render fails, the element has no first view and the error is written to the console.
 */
export async function renderElement(description: MapDescription, options: ElementRenderOptions = {}): Promise<string> {
    checkOptions('renderElement', options, ELEMENT_OPTIONS);
    const d = unset(description) as Given & Record<string, unknown>, quote = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const view: Record<string, unknown> = {...d.initialView, ...d.view}, attrs: string[] = [];
    const {attributes = {}, width = 800, height = 500, attribution, ...rest} = options;
    // The element has no attribute for `bounds`: it gets the center and the zoom of the fit, and the first view shows them (#1669).
    // (The map fits up to `fitMaxZoom`, else up to `maxZoom`. Bounds that cannot be read go to the render, which reports them.)
    let fit: unknown = !d.view && d.initialView?.bounds;
    // (On the globe and in a flat projection the fit goes on in the render, which has the style and its projection.)
    let element: ElementFitOptions[typeof ELEMENT_FIT];
    if (fit) try { const {center, zoom} = fitBounds(fit as LngLatBoundsInput, d.initialView?.fitPadding, width, height, d.initialView?.fitMaxZoom ?? d.maxZoom ?? 22, viewFields({viewPadding: d.padding} as RenderOptions).padding, Number(view.bearing) || 0); Object.assign(view, {center: [center.lng, center.lat], zoom}); element = {bounds: fit as LngLatBoundsInput}; fit = undefined; } catch { /* see above */ }
    let first = '';
    try {
        // (The options come from the description; the center, the zoom and the bounds are those that this function worked out above.)
        const inner = {...firstViewOptions(d, {...rest, width, height, attribution}), center: (view.center as LngLatLike) ?? [0, 0], zoom: (view.zoom as number) ?? 0, bounds: fit ? fit as LngLatBoundsInput : undefined, [ELEMENT_FIT]: element};
        checkedOptions.add(inner);
        // (In a paragraph, the parser of HTML ends the paragraph at a `<div>`, and the first view would leave the element and cover the
        // page. A `<span>` stays. The rule gives it the display of a `<div>`, with no specificity,
        // and the rules of the controls, whose root is `div:where(…)`, get the root `span:where(…)`, #5321.)
        first = (await renderFirstView(inner)).html.replace(/<style[^]*?<\/style>|<(\/?)div(?=[\s>])/g, (all, end) => end === undefined ? all.replace(/\bdiv:where\(/g, 'span:where(') : end ? '</span' : '<span data-map-jr-block=""');
        first = `<style data-map-jr-ssr=""${d.nonce ? ` nonce="${quote(d.nonce)}"` : ''}>:where([data-map-jr-block]){display:block}map-jr-marker:not(:defined),map-jr-popup:not(:defined){display:none}</style>${first}`;
    } catch (cause) {
        console.error(`[map-jr-gl] E40826 renderElement(): the server render failed, and the element has no first view. The map draws in the browser. The cause: ${(cause as Error)?.message ?? cause}`);
    }
    if (element?.camera) Object.assign(view, {center: [element.camera.center.lng, element.camera.center.lat], zoom: element.camera.zoom});
    // (A wrong `darkModeSelector` of any type, which the first view reports and draws light, becomes a selector that matches
    // nothing, so that the map is light too: #3232.)
    for (const [field, kind] of Object.entries(ATTRIBUTES)) {
        const v = VIEW_FIELDS.includes(field) ? view[field] : field === 'projection' ? (d.projection as {type?: string} | null)?.type
            : field === 'attributionCompact' ? (d.attribution as {compact?: boolean} | undefined)?.compact
            : field === 'darkModeSelector' && d[field] != null && badSelector(d[field]) ? ':not(*)' : d[field];
        const text = kind === 'o' ? (v === false ? '' : undefined) : v === undefined || v === null || v === false || typeof v === 'object' && !Array.isArray(v) ? undefined
            : kind === 'b' || v === true ? '' : Array.isArray(v) ? (kind === 'l' ? v.map(l => typeof l === 'object' ? l?.layer + (l?.draggable ? ':draggable' : '') : l).join(' ') : v.join(',')) : String(v);
        if (text !== undefined && readAttribute(kind, text) !== undefined) attrs.push(text ? `${attributeOf(field)}="${quote(text)}"` : attributeOf(field));
    }
    if (d.nonce) attrs.push(`nonce="${quote(d.nonce)}"`);
    let extra = '';
    for (const name in attributes) {
        if (!/^[a-z_:][\w:.-]*$/i.test(name) || /^on/i.test(name)) throw new Error(/^on/i.test(name) ? `[map-jr-gl] E50826 renderElement(): "${name}" is not the name of an attribute that the element can have: an event handler attribute runs script. Give names such as "id", "class" or "style".` : `[map-jr-gl] E30826 renderElement(): "${name}" is not the name of an attribute. Give names such as "id", "class" or "style".`);
        // (Names of attributes are not case sensitive: `Style` and `style` are one attribute, and a browser ignores the second.)
        // (An attribute that the description already writes, or that an earlier entry wrote, keeps its first value: a browser ignores the second one (#2404).)
        const lower = name.toLowerCase(), attribute = name;
        if (lower === 'style') extra += ';' + attributes[name]; else if (!attrs.some(a => a.split(/[=\s]/, 1)[0].toLowerCase() === lower)) attrs.push(`${name}="${quote(attributes[name])}"`);
        else if (!warnedAttributes.has(lower)) { warnedAttributes.add(lower); console.warn(`[map-jr-gl] E2404 renderElement(): attributes.${attribute} is dropped, because the element already has the attribute "${lower}" from the description or from an earlier entry. Remove it from attributes or change the description.`); }
    }
    // (A policy with the nonce blocks a `style` attribute: only one that the caller gives is written then, #5365.)
    const box = 'display:block;position:relative;overflow:hidden', css = d.nonce ? extra.slice(1) : box + extra;
    if (css) attrs.push(`style="${quote(css)}"`);
    return `<map-jr ${attrs.join(' ')}>${d.nonce ? sizeSheet(d.nonce, `map-jr{${box}}`) : ''}${first}</map-jr>`;
}

/**
 * The part of the `Renderer` of takumi that `renderToImage` uses: an instance from `@takumi-rs/core` (Node.js, Bun) or
 * `@takumi-rs/wasm` (Cloudflare Workers and other edge runtimes).
 */
export interface Rasteriser {
    /** Renders HTML to an image. */
    render(source: string, options: Record<string, unknown>): Promise<Uint8Array>;
}
/**
 * The options of `renderToImage`: those of `renderToSVG` except `inlineImages`, and the options of the image.
 * `renderToImage` always embeds images, because the rasterizer cannot load linked ones.
 */
export type ImageOptions = ImageOptionsBase & RenderView;

/** The members of `ImageOptions`, with `center` and `zoom` optional. `ImageOptions` adds that a view is required. */
export interface ImageOptionsBase extends Omit<RenderOptionsBase, 'inlineImages'> {
    /** The `Renderer` of Takumi, which creates the image. */
    rasteriser: Rasteriser;
    /**
     * The format of the image. Lossy `'webp'` works only with `@takumi-rs/core`.
     * @default 'jpeg'
     */
    format?: 'jpeg' | 'webp' | 'png';
    /**
     * The quality of a `'jpeg'` or `'webp'` image, from 0 to 100. It is rounded to a whole number.
     * @default 75
     */
    quality?: number;
    /**
     * The number of image pixels for one CSS pixel. The width and the height times `pixelRatio` are at most 16384 (E23500). Above 1, the render uses `highDensity` unless the options set it to `false`.
     * @default 1
     */
    pixelRatio?: number;
    /** The projection, which replaces that of the style. With `{type: 'globe'}`, the image draws the globe. */
    projection?: {type?: unknown} | null;
    /**
     * The attribution to draw in the bottom right corner of the image: `true` for the attribution of the sources in view,
     * or your own text.
     * @default false
     */
    attribution?: boolean | string | string[];
}
/** The result of `renderToImage`: the bytes of the image, its MIME type (`image/jpeg` and others), the URLs of the tiles and the credits. */
export interface ImageResult {
    /** The bytes of the image. */
    image: Uint8Array;
    /** The value for the `Content-Type` header, for example `image/jpeg`. */
    contentType: string;
    /** The URLs of the tiles in view. */
    tiles: string[];
    /** The attribution of the sources in view, as HTML. Show it with the image, or draw it into the image with the option `attribution`. */
    attribution: string[];
}

// The warning about `inlineImages` in `renderToImage` is shown once per process; it holds no state of a map.
let warnedInline = false;
/**
 * Renders the first frame of a map as a raster image, whose size does not depend on how dense the data is.
 * @returns A promise of the image. It rejects as `renderToSVG` does.
 */
export async function renderToImage(o: ImageOptions): Promise<ImageResult> {
    checkOptions('renderToImage', o, [...IMAGE_OPTIONS, 'inlineImages']);
    if ('inlineImages' in o && !warnedInline) {
        warnedInline = true;
        console.warn('[map-jr-gl] E1582 renderToImage(): "inlineImages" has no effect, because the image always embeds raster tiles and icons. Remove "inlineImages".');
    }
    // The rasteriser gets the size in device pixels, so the limit applies to the size times `pixelRatio`.
    if (o.pixelRatio !== undefined && !(typeof o.pixelRatio == 'number' && o.pixelRatio > 0 && o.pixelRatio < Infinity)) throw new Error(`[map-jr-gl] E13500 renderToImage(): "pixelRatio" is ${typeof o.pixelRatio == 'string' ? JSON.stringify(o.pixelRatio) : String(o.pixelRatio)}. Pass a number greater than 0, for example pixelRatio: 2.`);
    if (o.quality !== undefined && !(typeof o.quality == 'number' && o.quality >= 0 && o.quality <= 100)) throw new Error(`[map-jr-gl] E4261 renderToImage(): "quality" is ${typeof o.quality == 'string' ? JSON.stringify(o.quality) : String(o.quality)}. Pass a number from 0 to 100, for example quality: 75.`);
    const own = o.attribution ?? false;
    if (typeof own != 'boolean' && ![own].flat().every(a => typeof a == 'string')) throw new Error(`[map-jr-gl] E5040 renderToImage(): "attribution" is ${given(own)}. Pass true for the attribution of the sources, or a string or a list of strings with your own.`);
    for (const option of ['width', 'height'] as const) {
        const side = o[option], pixels = side * (o.pixelRatio ?? 1), ratio = o.pixelRatio;
        if (pixels > MAX_SIZE && side <= MAX_SIZE) throw new Error(`[map-jr-gl] E23500 renderToImage(): "${option}" ${side} times "pixelRatio" ${ratio} is ${pixels} pixels, which is above the limit of ${MAX_SIZE}. Pass a smaller "${option}" or "pixelRatio".`);
    }
    const inner = {highDensity: (o.pixelRatio ?? 1) > 1, ...o, inlineImages: true};
    // (The rasteriser gets the SVG as part of an HTML document, so the references keep the name `href`, not `xlink:href` as in `renderToSVG`.)
    const {svg, tiles, attribution} = await renderView(inner);
    const format = o.format ?? 'jpeg', ratio = o.pixelRatio ?? 1;
    // (Takumi 2.20 cannot take the images of an inline SVG by key: its option `images` serves `<img>` elements only, so the raster
    // tiles stay `data:` URLs (#3354).)
    const plain = svg.replace(/ data-map-jr-ssr="" style="[^"]*"/, '');
    const credits = own ? imageCredits(own === true ? attribution : [own].flat(), {height: o.height, dark: o.colorScheme === 'dark', fontFamily: o.fontFamily ?? DEFAULT_FONT}) : '';
    const image = await o.rasteriser.render(`<div style="display:flex;width:${o.width}px;height:${o.height}px${credits && ';position:relative;overflow:hidden'}">${plain}${credits}</div>`, {
        width: Math.max(1, Math.round(o.width * ratio)), height: Math.max(1, Math.round(o.height * ratio)), format, devicePixelRatio: ratio, // output size is in device pixels
        ...(format === 'png' ? {} : {quality: Math.round(o.quality ?? 75)}),
    });
    return {image, contentType: 'image/' + format, tiles, attribution};
}

