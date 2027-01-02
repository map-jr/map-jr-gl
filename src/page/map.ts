import {fetchWith, httpError, withCode, withTimeout, type RequestAnswer} from '../tiles/requests.ts';
import {checkImage, imageSize, MAX_GEOJSON_BYTES, MAX_IMAGE_PIXELS, MAX_JSON_BYTES, MAX_TILE_BYTES, readBody, readJSON} from '../tiles/bounds.ts';
import {protocolListeners, protocols, toBytes} from './protocols.ts';
import {LngLat, LngLatBounds, lngLat, boundsOf, type LngLatBoundsInput} from '../geo/lnglat.ts';
import type {FilterSpecification} from '../compat/compat-types.ts';
import {projectionWait} from './projection-stubs.ts';
import {MAX_PITCH, aboveSeaLevel, MERCATOR, Transform, bezier, fitBox, addTurnSample, turnInertia, flatName, flats, globeStops, typeOf, groundHeight, inertiaSpan, pinchInertia, heightsChanged, clamp, mercX, mercY, projectionOf, sides, toLngLat, type HeightGrid, type LngLatLike} from '../geo/geo.ts';
import {DEFAULT_FONT, absolute, asked, baseOf, before, fromApp, fromPage, derefLayers, failed, fontFaces, kept, share, resolveStyle, type FontFaces, type ResolvedStyle} from '../style/resolve.ts';
import {layerRules} from '../engine/rules.ts';
import {canvasDistorted} from '../tiles/distorted.ts';
import type {CameraOptions, Command, EngineEvent, FontSource} from '../engine/engine.ts';
import type {EasingName, LayerAnimation} from '../style/style.ts';
import type {Moving} from '../engine/animate.ts';
import type {FoundFeature, QueriedFeature, QuerySet} from '../tiles/query.ts';
import type {ProjectionSpecification, ResourceType} from '../compat/compat-types.ts';
import type {TileBackend} from '../tiles/tiles.ts';
import type {AttributionOptions, GeoJSONGeometry, Renderer} from './host.ts';
import {acquireTileWorkers, defaults as loadDefaults, drawsRare, pageReferrer, partUrls, partsComing, poolStarts, prefetchParts, startWorker, workerStalled, type LoadOptions} from './loader.ts';
import {fullTexts} from '../tiles/worker-texts.ts';
import {fillTemplate, sizedSVG, svgSize, templateSlots, VARIANT} from '../style/markers.ts';
import {AttributionControl, CONTROL_CSS, LAST_CSS, adoptClasses, cls, ui, maplibreNames, type Control, type ControlPosition} from '../controls/controls.ts';
// The warnings of the engine workers, each once on the page, as each thread warns once (expr.ts, #1141).
// The layers with `ref` of a style take the keys of the layer that they name, after `transformStyle` as in MapLibre GL JS,
// and not only when the style is resolved: a later `setLayoutProperty` of such a layer changes its own layout (#1814).
// (The sources of the style are found by their id, which can be "constructor" or "__proto__": their object has no prototype, #3577.)
const deref = (style: any) => {
    if (Array.isArray(style?.layers)) style.layers = derefLayers(style.layers);
    if (Object.getPrototypeOf(style?.sources ?? 0) === Object.prototype) style.sources = Object.assign(Object.create(null), style.sources);
    return style;
};
const pageWarned = new Set<string>();
const pageWarn = (msg: string) => {
    if (pageWarned.size > 200 || pageWarned.has(msg)) return;
    pageWarned.add(msg);
    console.warn('[map-jr-gl] ' + (pageWarned.size > 200 ? 'E1634 The workers sent 200 different warnings. Later ones are not shown.' : msg));
};

/** True in the development build (`dist/*.dev.js`). Code behind it is not in the production build. */
declare const __DEV__: boolean;


/** Logs an error with the prefix `[map-jr-gl]`, unless its message already starts with it. */
export const logError = (error: unknown) => /^\[map-jr-gl\]/.test((error as Error)?.message) ? console.error(error) : console.error('[map-jr-gl]', error);

export interface MapOptions extends CameraOptions, LoadOptions {
    container: HTMLElement | string;
    /** The style: an object or a URL. Leave it out to give the style later with `setStyle`. */
    style?: unknown;
    /** The area that the map shows at the start (it comes before `center` and `zoom`), and options for the fit, such as `padding`. */
    bounds?: LngLatBoundsInput;
    /** The padding of the map at the start, in place for the first fit of `bounds`. Only the main API sets it. */
    startPadding?: PaddingInput;
    /** @internal The main API: the camera is the `view` of the application, so a first view from the server does not change it (#5328). */
    exactView?: boolean;
    /** A second style sheet after that of the controls: the look of the main API (src/controls/glass-css.ts). Only the main API sets it. */
    css?: string;
    fitBoundsOptions?: {padding?: number | Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>; maxZoom?: number};
    /** Keeps the camera in the fragment of the URL (`#zoom/lat/lng`), so that a link shows the same view. A string gives the camera a name in the fragment. */
    hash?: boolean | string;
    /** The number of canvas pixels for each CSS pixel, as in MapLibre GL JS. By default the map follows `devicePixelRatio`, up to 3. */
    pixelRatio?: number;
    /**
     * Where the engine (camera, placement, drawing) runs. 'worker' keeps the map smooth while the page is busy;
     * 'main' renders on the page's own thread. 'auto' picks 'worker' when the browser supports it, and 'main' for a map
     * with a `Marker` or `Popup`, which then moves in the same frame as the map.
     */
    renderer?: Renderer;
    /** Fallback CSS font-family for labels, used when the family a style names is not available. */
    fontFamily?: string;
    /**
     * Web fonts to load for labels, by `text-font` name, e.g. `{'Open Sans': '/fonts/open-sans.woff2'}`: the shape of
     * `font-faces` of the style and of `fonts` of the description. A style's `text-font` of "Open Sans Semibold" then
     * renders in that family at weight 600. Fonts are loaded on
     * the rendering thread, so they work with worker rendering, which cannot see fonts loaded by the page's CSS.
     * A relative URL is read against the page.
     */
    fonts?: FontFaces;
    interactive?: boolean;
    /** Changes a request before the library makes it, as in MapLibre: a new URL, headers, credentials or a referrer policy. */
    transformRequest?: RequestTransform | null;
    /** Each kind of interaction can be off from the start, as in MapLibre. */
    dragPan?: boolean; scrollZoom?: boolean; doubleClickZoom?: boolean; dragRotate?: boolean; touchZoomRotate?: boolean; touchPitch?: boolean; keyboard?: boolean; boxZoom?: boolean;
    minZoom?: number;
    maxZoom?: number;
    /** Largest camera tilt allowed, in degrees. The default is 60, and the limit is 180. Above 90 the camera looks up, and it sees the sky only when the map center has a height (`setCenterElevation`) that puts the camera above the ground. */
    maxPitch?: number;
    /** Whether copies of the world are drawn beside it, as in MapLibre GL JS (see `setRenderWorldCopies`). The default is `true`. */
    renderWorldCopies?: boolean;
    /** Data credits are shown by default; pass false to add your own, or options for the built-in control. */
    attributionControl?: false | AttributionOptions;
    /** Multisample antialiasing for the whole canvas. Smoother polygon edges, at a real cost in fill rate. */
    antialias?: boolean;
    /**
     * Only in this library: a faint grid where the map has no tile to draw yet (a tile of a source that only `hillshade`
     * or `color-relief` layers use does not count), so that a movement shows before the tiles arrive. `true` takes the color from the background of the style, and a CSS color sets it.
     * The default is `false`; the main API turns it on (`loadingGrid` of the description).
     */
    loadingGrid?: boolean | string;
    /**
     * Only in this library, after the option of Mapbox GL JS: text and icons of every symbol layer are drawn this many
     * times larger, and the labels are placed again at that size. A value that is not a number above 0 counts as 1.
     * The default is 1. `setScaleFactor` changes it.
     */
    scaleFactor?: number;
    /**
     * The nonce of a Content Security Policy with `style-src 'nonce-…'`. The map sets it on the `<style>` element of
     * its style sheet, which it uses where the browser cannot adopt a constructed style sheet.
     */
    nonce?: string;
}

/** `pixelRatio`: a number above 0, or none with a warning. */
function ratioOf(ratio: number | null | undefined) {
    if (typeof ratio == 'number' && ratio > 0 && ratio < Infinity) return ratio;
    if (__DEV__ && ratio != null) console.warn(`[map-jr-gl] E1621 The option pixelRatio is ${ratio}. Give a number above 0, or leave it out to follow devicePixelRatio.`);
}
/** The largest area of a canvas in Safari on iOS is 8192 × 8192 pixels (`maxCanvasArea` of WebKit). A bit less, because each side is rounded. */
const MAX_AREA = 8190 ** 2;
let side = 0;
/** The longest side of a canvas on this device, from a context that exists only for this question. */
function maxSide() {
    if (!side) {
        const gl = document.createElement('canvas').getContext('webgl2');
        side = gl ? Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)) : Infinity;
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }
    return side;
}

/** `scaleFactor` (#4105): a number above 0, or 1 with a warning. */
function scaleOf(scale: number | undefined) {
    if (scale === undefined || scale > 0 && scale < Infinity) return scale ?? 1;
    if (__DEV__) console.warn(`[map-jr-gl] E4105 scaleFactor ${scale}: the factor must be a number above 0, so the map uses 1. Pass a number such as 1.5.`);
    return 1;
}

/**
 * One kind of interaction with the map, as in MapLibre: `map.dragPan.disable()`, `map.scrollZoom.isEnabled()`.
 * A plugin that draws or edits on the map uses these to stop the map from moving.
 */
export class InteractionHandler {
    constructor(private on = true) {}
    /** @internal Called by `enable()` and `disable()`: the map takes only the touch gestures from the page that it has a handler for. */
    changed?: () => void;
    enable(_options?: unknown) { this.on = true; this.changed?.(); }
    disable() { this.on = this.active = false; this.off?.(); this.changed?.(); }
    /** @internal Called by `disable()`: `dragPan` ends the drag that runs. */
    off?: () => void;
    isEnabled() { return this.on; }
    /** @internal Set by the map while the gesture of this handler is in progress. */
    active = false;
    /**
     * Whether the gesture of this handler is in progress, as in MapLibre: a drag (`dragPan`, from the press of the mouse
     * button or the first movement of a finger), a rotate drag (`dragRotate`),
     * a pinch (`touchZoomRotate`), a tilt with two fingers (`touchPitch`) or the box of a box zoom (`boxZoom`). The other
     * handlers always return false.
     */
    isActive() { return this.active; }
}
/** Pinch gestures. The rotation part can be turned off alone. */
export class TouchZoomRotateHandler extends InteractionHandler {
    rotation = true;
    /** @internal The zoom levels for each doubling of the distance of the fingers, and those that they must make before the zoom starts. The compat entry sets them. */
    rate = 1;
    /** @internal */
    threshold = .1;
    disableRotation() { this.rotation = false; }
    enableRotation() { this.rotation = true; }
}

/** The `transformRequest` function of MapLibre. `resourceType` is `Tile`, `Style`, `Source`, `SpriteJSON`, `SpriteImage`, `Image`, `Glyphs` or `Font`. */
export type RequestTransform = (url: string, resourceType?: ResourceType) => {url: string; headers?: Record<string, string>; credentials?: RequestCredentials; referrerPolicy?: ReferrerPolicy} | undefined;

/** The changes that `updateData` of a GeoJSON source takes, as in MapLibre. */
export interface GeoJSONDiff {
    removeAll?: boolean; remove?: (string | number)[]; add?: unknown[];
    update?: {id: string | number; newGeometry?: unknown; removeAllProperties?: boolean; removeProperties?: string[]; addOrUpdateProperties?: {key: string; value: unknown}[]}[];
}
type StyleChange = (previous: any, next: any) => any;
export type PointLike = {x: number; y: number} | [number, number];
/** Where `queryFeatures` looks: a point of the screen, a position (`[lng, lat]`), or the two corners of a rectangle of the screen. */
export type FeaturePlace = {x: number; y: number} | readonly number[] | readonly {x: number; y: number}[];
/** The options of `queryFeatures`. */
export interface FeatureOptions {
    /** The ids of the style layers to look in (default: all). */
    layers?: string[];
    /** A filter expression of the MapLibre style specification: the query returns only the features that pass it. */
    filter?: FilterSpecification;
    /**
     * At a point or a position, the distance in CSS pixels around the place within which a feature is found. It has no effect for a box or the whole map.
     * Each layer adds how far it draws from its geometry: half the width of a line, and the radius and the stroke of a circle.
     * With the default 0, a fill is found when the place is inside it, and a line or a circle when the place is on what it draws.
     * @default 0
     */
    radius?: number;
}
/** The options of `querySource`. */
export interface SourceOptions {
    /** The layers of a vector source to look in (default: all). */
    sourceLayers?: string[];
    /** A filter expression of the MapLibre style specification: the query returns only the features that pass it. */
    filter?: FilterSpecification;
    /**
     * At a point or a position, the distance in CSS pixels around the place within which a feature is found.
     * @default 3
     */
    radius?: number;
    /**
     * Whether each feature has `geometry`, at a point, at a position and in a query of the view.
     * @default false
     */
    geometry?: boolean;
    /**
     * At a point or a position, the zoom level of the tiles to read, rounded down and kept between `minzoom` and `maxzoom` of the source.
     * @default the zoom of the map
     */
    zoom?: number;
}
/** True for the options of a query given in the place of `at`: an object that is not a point, a position or a list. */
export const isOptions = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v) && !['x', 'y', 'lng', 'lat', 'lon'].some(k => k in v);
export interface RenderedQueryOptions { layers?: string[]; filter?: unknown; validate?: boolean }
/** A feature from `queryRenderedFeatures` or `querySourceFeatures`: GeoJSON, with its source, its style layer and its state. */
export interface RenderedFeature {
    /** Always `'Feature'`. */
    type: 'Feature';
    /** The id of the feature in its source, if it has one. */
    id?: number | string;
    /** The geometry as GeoJSON, in longitude and latitude. Narrow it by `type` before you read `coordinates`. It is never a `GeometryCollection`. */
    geometry: Exclude<GeoJSONGeometry, {type: 'GeometryCollection'}>;
    /** The properties of the feature. */
    properties: Record<string, any>;
    /** The id of the source. */
    source: string;
    /** The layer of the vector tile, for a vector source. */
    sourceLayer?: string;
    /** The style layer that draws the feature. */
    layer: StyleLayer;
    /** The feature state, as `setFeatureState` set it. */
    state: Record<string, unknown>;
}
/** A layer of the style, as the style has it (the MapLibre style specification). */
export interface StyleLayer {
    /** The id of the layer. */
    id: string;
    /** The type of the layer, such as `'fill'` or `'symbol'`. */
    type: string;
    /** The id of the layer's source. */
    source?: string;
    /** The layer of the vector tile that the layer draws. */
    'source-layer'?: string;
    /** The smallest zoom level at which the layer is drawn. */
    minzoom?: number;
    /** The zoom level from which the layer is no longer drawn. */
    maxzoom?: number;
    /** The filter of the layer. */
    filter?: unknown;
    /** The layout properties of the layer. */
    layout?: Record<string, unknown>;
    /** The paint properties of the layer. */
    paint?: Record<string, unknown>;
    /** The `metadata` of the layer. */
    metadata?: unknown;
}

export interface MapEvent { type: string; target: Map; point?: {x: number; y: number}; lngLat?: {lng: number; lat: number}; [key: string]: unknown }
type Listener = ((e: MapEvent) => void) & {/** The function that the caller gave to `once`, whose wrapper this is. */ of?: unknown};

/** The name of this file, and of the files that the chunk of the engine imports: build.mjs puts them here (`engineFiles`). Each is loaded once for the page. */
const engineFiles: string[] = ['ENGINE_FILES'].filter(f => f.endsWith('.js'));

/**
 * The code that starts an engine on this thread, and that gives a map another engine (a lost context, a worker that cannot
 * draw, a move to this thread). It loads with the engine of this thread, and in every map after its first frame, so that it is there
 * when the browser takes the context away.
 */
const engineChange = () => import('./engine-change.ts');
const loadMainEngine = () => { for (const load of [import('../engine/engine-entry.ts'), engineChange()]) load.catch(() => {}); };

/** Why a query gets no answer when the browser has taken the WebGL context away (see `drop`). */
const LOST = 'lost its WebGL context. Ask again';
/** The commands that change neither the view nor what is loaded. */
const QUIET = /^(query|elevation|queryRendered|frames|beforeFrames|snapshot|tileReport|tileLoads|live|animations|pause|online)$/;
/** A command with data that a page can send in each frame, and that MapLibre GL JS draws with no wait: before `load`, `dataLate` decides whether a picture without the newest is enough (#5698, #5740). */
const isLive = (c: Command): c is Extract<Command, {type: 'geojson' | 'featureState' | 'frame' | 'image'}> => /^(geojson|featureState|frame)$/.test(c.type) || c.type === 'image' && !!c.update;

export class Map {
    protected container: HTMLElement;
    private canvas: HTMLCanvasElement;
    protected tr = new Transform();
    protected listeners: Record<string, Listener[]> = {};
    private send: (c: Command, transfer?: Transferable[]) => void = () => {};
    private queue: [Command, Transferable[]?][] = [];
    /** The commands that go to the engine in one message: those of one pointer event of a pinch (#3942), or an ease and those of the listeners of its start events (#5747). See `hold`. */
    private batched?: Command[];
    private workers: Worker[] = [];
    protected resolved!: ResolvedStyle;
    protected rawStyle: any;
    /** @internal (Development build) The sources, the layers and the projection of the style for the checks of src/page/mistakes.ts, which only read them: no copy, because `getStyle()` also copies the data of the sources (#5382). */
    declare styleNow?: () => {sources: Record<string, any>; layers: any[]; projection?: any} | undefined;
    /**
     * The fade of the raster tiles of each source, as MapLibre GL JS 6.20 keeps it on the tile manager of the source (#3535).
     * A style that loads gives each source the `raster-fade-duration` of its last raster layer (`rasterFade()` when the
     * layer gives none), and `setPaintProperty` of `raster-fade-duration` gives the source of the layer the new value. A
     * source that `addSource` or the diff of `setStyle` adds has none: the tiles of a raster layer added after the style
     * loaded show at once until its `raster-fade-duration` is set again. A source whose fade is not above 0 is in `noFade`.
     */
    private sourceFade?: Record<string, unknown>;
    protected dpr = 1;
    private isLoaded = false;
    protected moving = false;
    protected ready = false;
    /** The URL that the relative URLs of the style are joined to: the URL of the style, or of the page (read by `host.ts`).
     * @internal
     */
    styleBase = '';
    /** The last style request failed and no newer one has started (read by `host.ts`, which asks for the same URL again).
     * @internal
     */
    styleFailed = false;
    /** How long the next `easeTo` or `flyTo` waits at its start for the tiles of its end view (and the coarse tiles of the path
     * of a flight), in milliseconds: `preload` of a move, set by `host.ts` and the compat entry, and cleared by `easeTo` (#4114).
     * @internal
     */
    preloadMs?: number;
    /** Whether a point of the screen, in CSS pixels, is in the view or at most `margin` pixels outside it (read by a marker, which
     * tests only those for 3D terrain; #4104).
     * @internal
     */
    inView(x: number, y: number, margin: number) { const {width, height} = this.tr; return x >= -margin && y >= -margin && x <= width + margin && y <= height + margin; }
    /** A drag with the mouse, one finger or two fingers moves the map. */
    readonly dragPan = new InteractionHandler();
    /** The scroll wheel and the trackpad zoom the map. */
    readonly scrollZoom = new InteractionHandler();
    /** A double click or a double tap zooms in by one level. */
    readonly doubleClickZoom = new InteractionHandler();
    /** A drag with the right mouse button, or with Ctrl and the left one, turns and tilts the map. */
    readonly dragRotate = new InteractionHandler();
    /** A pinch with two fingers zooms and turns the map. `disableRotation()` keeps only the zoom. */
    readonly touchZoomRotate = new TouchZoomRotateHandler();
    /** A drag up or down with two fingers tilts the map. */
    readonly touchPitch = new InteractionHandler();
    /** The arrow keys, `+` and `-` move, turn and zoom the map while it has the focus. */
    readonly keyboard = new InteractionHandler();
    /** Shift and drag draws a box, and the map zooms to it. */
    readonly boxZoom = new InteractionHandler();
    private observer?: ResizeObserver;
    private cleanup: (() => void)[] = [];
    private inputCleanup: (() => void)[] = [];
    /** The last `easeTo` (or `flyTo`) and when it was sent, for a fall back from the worker before it drew (#777). */
    private eased?: {c: Command; at: number; view?: () => {center?: LngLatLike; zoom?: number}};
    private tilePool?: {connect(): MessagePort[]; wake(): void; parts(): void; release(): void};
    protected removed = false;
    private beforeStyle: (() => void)[] = [];
    protected imageNames = new Set<string>();
    /** The icons of the sprites of the style (`hasImage` and `listImages` count them, as MapLibre GL JS does; #2381). */
    protected spriteNames: string[] = [];
    /** A count for each image name. It goes up when the image is added or removed, so that an image that was still loading knows that it is too late. */
    private imageTurns = new globalThis.Map<string, number>();
    /** The images that are SVG templates, by name. `count` is the number of variants that the engine asked for. */
    protected templates = new globalThis.Map<string, {svg: string; options: ImageOptions; slots: string[]; count: number; failed?: boolean}>();
    private sendTemplates(changed: string, rebuild: boolean) {
        this.post({type: 'templates', slots: Object.fromEntries([...this.templates].map(([name, t]) => [name, t.slots])), changed: [changed], rebuild});
    }
    /** Draws one variant of a template: the SVG with the value of each slot, made safe for XML. */
    private async addVariant(name: string, image: string, template: {svg: string; options: ImageOptions; slots: string[]; count: number; failed?: boolean}, values: string[]) {
        if (++template.count > MAX_VARIANTS) {
            if (template.count === MAX_VARIANTS + 1) this.fire('error', {error: new Error(`[map-jr-gl] E30121 The image "${image}" has more than ${MAX_VARIANTS} different sets of values for its slots, and the others are not drawn. Give its slots values from a small set.`)});
            return;
        }
        // (A picture that the SVG names is put into it first, as for a marker template.)
        const svg = await this.embedImages(fillTemplate(template.svg, Object.fromEntries(template.slots.map((s, i) => [s, values[i]]))));
        if (this.removed) return;
        // (A template given again with the same SVG, as after a fall back to the main thread, still gets the variant
        // that the engine asked for: the engine asks for each name once; #882.)
        const now = this.templates.get(image);
        if (now !== template) { if (now?.svg === template.svg && String(now.slots) === String(template.slots)) this.addVariant(name, image, now, values); return; }
        // (A template that cannot be drawn gives one error with its name, not one for each of its variants.)
        // (While the variant waits to be drawn, its template can be replaced: a new SVG draws no old variant.)
        this.putImage(name, svg, template.options, () => { const t = this.templates.get(image); return t === template || t?.svg === template.svg && String(t.slots) === String(template.slots); }).catch(error => {
            if (!template.failed) this.fire('error', {error: new Error(`[map-jr-gl] E40121 The image "${image}" cannot be drawn with the values of its slots (${(error as Error).message}). Check that the SVG is well-formed, also with a value in each slot.`)});
            template.failed = true;
        });
    }
    /** The drawings of loaded images that wait for a later frame, in order (#4541). */
    private drawQueue: (() => void)[] = [];
    /** The time in ms that the drawings of images have taken since the last frame, and whether the next frame is awaited (`drawPlanned`). */
    private drawnMs = 0;
    private drawPlanned = false;
    /** The images given as SVG text (also the variants of templates) whose first drawing for this engine has not ended, and changed images (`_redraw`), with their `imageTurns` then. */
    private firstDrawings = new globalThis.Map<string, {turn: number; source: unknown}>();
    /** The names of the images that the engine that runs now was given. */
    private engineImages = new Set<string>();
    /** The `idle` of the engine that waits for them, and the end of that wait, 10 s after the first `idle` that it held (`null`: that time is over, and no `idle` has fired since). */
    private idleLater?: EngineEvent;
    private imageDeadline?: ReturnType<typeof setTimeout> | null;
    /** The questions for a missing image that the resolver of the page has not answered (`asksPage`). */
    private questions = new Set<object>();
    /**
     * Whether `load` and `idle` wait for the answer of the resolver, at most the 10 s of `holdsForImages`. MapLibre GL JS waits too, and without a
     * limit (#5790). It is so only for a resolver of the page: the map does not wait for the file of an image of the style that has a URL.
     */
    protected asksPage() { return false; }
    /** Whether a question of `questions` or an image of `firstDrawings` still counts: no other image has its name, and the 10 s of `holdsForImages` are not over. */
    private awaitsImages() { return this.imageDeadline !== null && (!!this.questions.size || [...this.firstDrawings].some(([name, {turn}]) => this.imageTurns.get(name) === turn)); }
    /**
     * Whether the report `e` waits for the first drawing of an image; it is then run again by `idleAgain` (#4980). A new
     * engine (a restart, a fall back) draws each image for the first time again. A later change of the image does not count
     * (another turn: also a removal), so that an image that changes all the time does not keep the map from `load` and
     * `idle`. The deadline is for all images together: a browser can fail to finish one, and new variants of a template can
     * keep coming. After it, no image holds a report until an `idle` has fired (`endImageWait`): the engine can need more
     * reports, when commands follow each other.
     */
    private holdsForImages(e: EngineEvent) {
        if (this.awaitsImages()) {
            this.idleLater = e;
            this.imageDeadline ??= setTimeout(() => { this.imageDeadline = null; this.firstDrawings.clear(); this.questions.clear(); this.idleAgain(); }, 10000);
            return true;
        }
        this.idleLater = undefined;
        return false;
    }
    /**
     * The next `addImage` of `name` counts as its first drawing: `idle` waits for it, at most 10 s (a changed image of the description, #5520).
     * (Not while an older one is still drawn: an image that changes all the time does not hold `idle`, #4980.)
     */
    _redraw(name: string) { if (!this.firstDrawings.has(name)) this.engineImages.delete(name); }
    private endImageWait() {
        // (An image that the map does not have at `idle` is a new one when it comes back.)
        for (const name of this.engineImages) if (!this.imageNames.has(name.split(VARIANT)[0])) this.engineImages.delete(name);
        clearTimeout(this.imageDeadline!);
        this.imageDeadline = this.idleLater = undefined;
    }
    /** (An image that was drawn is a new command: the engine reports `idle` after it, and the report that waited is then old.) */
    private idleAgain() { if (this.idleLater) this.onEngineEvent(this.idleLater); }
    /**
     * Runs `draw` now if the drawings of images since the last frame have taken less than DRAW_BUDGET ms, or else in
     * a later frame. The drawings keep their order. (A zoom loads many images at once: one task drew up to 22 of them,
     * and tasks that followed each other drew 30 ms and more between two frames, on a slow CPU; #4541.)
     */
    private budgeted<T>(draw: () => T): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            const run = () => { const start = performance.now(); try { resolve(draw()); } catch (error) { reject(error); } this.drawnMs += performance.now() - start; };
            if (this.drawQueue.length || this.drawnMs >= DRAW_BUDGET) this.drawQueue.push(run); else run();
            this.planDrawing();
        });
    }
    /**
     * At the next frame, the budget starts again and the images that wait are drawn within it. A hidden page has no
     * frames: a timer draws there, and it draws all that wait, because no frame is shown.
     */
    private planDrawing() {
        if (this.drawPlanned) return;
        this.drawPlanned = true;
        let done = false;
        const next = () => {
            if (done) return;
            done = true; this.drawPlanned = false; this.drawnMs = 0;
            if (this.removed) return;
            while (this.drawQueue.length && (document.hidden || this.drawnMs < DRAW_BUDGET)) this.drawQueue.shift()!();
            if (this.drawQueue.length || this.drawnMs) this.planDrawing();
        };
        requestAnimationFrame(next); setTimeout(next, 200);
    }
    private imageTurn(name: string) { const turn = (this.imageTurns.get(name) ?? 0) + 1; this.imageTurns.set(name, turn); return turn; }
    private imageResolver: ((id: string, later?: boolean) => void | Promise<void>) | null = null;
    protected tilesLoaded = false;
    /** Only jumps and new data of GeoJSON sources have been sent since the last `idle`: the camera reports then say whether tiles are missing (#4431). */
    private onlyJumps = false;
    /** From a jump to the next frame of the page, as in MapLibre GL JS, where `_update` marks the sources dirty until the next render (#4431). The timer ends it in a hidden page. */
    private jumpDirty = false;
    /**
     * Whether the next frame of the page has come: the flag then ends with the next report of the engine, or in that frame. It does not wait for the
     * report of the jump itself: the report of a worker takes more than a frame, and a page that jumps in each frame would see a map that is not loaded in about 4 of 10 frames (#5298).
     */
    private jumpFrame = false;
    /** The number of that jump. The `render` of its own frame ends the flag first, so that a page that waits for `loaded()` on `render` goes on (#4431, #6094). */
    private jumpSeq = 0;
    private jumpEnd(force?: boolean) {
        if (!this.jumpDirty || !force && !this.jumpFrame) return;
        this.jumpDirty = false;
    }
    /** The `seq` of the last new data in that case: the report of an older camera does not tell that its tiles have loaded. */
    private dataSeq = 0;
    /** The number of the last command to the engine that can change what is loaded. */
    protected seq = 0;
    /** The last report of `idle` that the page took. */
    private lastIdle?: {seq: number};
    /** @internal That report, if it is of the map as it is now. After a newer command, such as a jump, the engine sends another one (#5278). */
    protected idleNow() { return this.lastIdle?.seq === this.seq ? this.lastIdle : undefined; }
    /** @internal Whether the engine has reported `idle` since the last command and no change of the style is on its way. With `fit`, the map first takes a new size of its container, which the observer of the container reports later. */
    _still(fit?: boolean) { if (fit) this.observed(true); return !!this.idleNow() && this.restyled === this.restyles && !this.geoPending.size; }
    /** @internal Live data or animations went to the engine after its last `idle`. They do not end `state.idle` (#1870), but `once('idle')` waits for the frame that shows them. */
    _shows = true;
    /** The number of the last command that is not a camera jump, a repaint or live data (`isLive`). Until the first `load`, a report of this number or later counts as current: MapLibre GL JS fires `load` while the page jumps in each frame (#4477). */
    private nonJumpSeq = 0;
    /** The number of the last live data (`isLive`). */
    private geoSeq = 0;
    /**
     * The new data of each GeoJSON source before `load`: the number of the last data that went to the engine (`seq`), the last 15 frames of the page with
     * new data (`frames`), and the first data that went to the engine since the source streams (`from`; `Infinity` until then).
     * The state of each feature, each image of `updateImage` and the frames of each video or canvas are such data too, under a key of their own (#5740).
     */
    private geoSets?: globalThis.Map<string, {seq: number; from?: number; frames: number[]}>;
    /** The number of frames of the page since the first new data. */
    private geoFrame = 0;
    /**
     * Whether a source streams: it had new data in 15 of the last 17 frames of the page or fewer, and has it now. The map then may never draw the newest
     * data. The count is of frames and not of time, because on a slow device the frames are far apart.
     */
    private streams(frames: number[]) { return frames.length === 15 && this.geoFrame - frames[0] < 17 && this.geoFrame - frames[14] < 2; }
    /** New data of a GeoJSON source before `load`, or with `seq`, other live data that goes to the engine with that number. */
    private geoSet(id: string, seq?: number) {
        if (this.isLoaded) return undefined;
        if (!this.geoSets) {
            this.geoSets = new globalThis.Map();
            const count = () => { this.geoFrame++; if (!this.isLoaded && !this.removed) requestAnimationFrame(count); };
            requestAnimationFrame(count);
        }
        let g = this.geoSets.get(id);
        if (!g) this.geoSets.set(id, g = {seq: 0, frames: []});
        if (g.frames.at(-1) !== this.geoFrame && g.frames.push(this.geoFrame) > 15) g.frames.shift();
        g.from = this.streams(g.frames) ? g.from ?? seq ?? Infinity : undefined;
        if (seq) g.seq = seq;
        return g;
    }
    /**
     * Whether `load` waits for newer data than that of a report. It waits for all the data that the page has set, except that of a source that streams:
     * there an update of the stream is enough, as MapLibre GL JS fires `load` between two updates (#5698).
     */
    private dataLate(seq: number) {
        for (const [id, g] of this.geoSets ?? []) if (g.from !== undefined && this.streams(g.frames) ? seq < g.from : seq < g.seq || this.geoPending.has(id)) return true;
        return false;
    }
    /** The `seq` of the last jumpTo, which wrote `this.tr` in advance: an older camera report does not overwrite it (#548). */
    protected jumped = 0;
    /** Whether a report of the camera fires the events of a move. The compat entry fires those of its jumps during the call instead (#2340). */
    protected loud(e: Extract<EngineEvent, {type: 'camera'}>) {
        if (this.awaitingRest && !e.moving) { this.awaitingRest = false; return false; }
        // (A frame that only follows a live point moves the camera after the release of a pinch that kept the follow, with no newer command, #4697.)
        return (e.seq ?? Infinity) > this.silenced || !!e.follow;
    }
    /** The reports of the engine up to this command fire no events: the release of a pinch ended the ease that they belong to (#2605). */
    private silenced = 0;
    /**
     * True from that release until the engine reports that it is at rest. The report can come after a later `stop` (a
     * pointer that goes down stops the map), with the `seq` of that one, and it is not a movement either.
     */
    private awaitingRest = false;
    /** The sources whose tiles for the view are all loaded, as the engine tells it. */
    protected loadedSources = new Set<string>();
    /** @internal Set by the host: called when what `_sourcesLoaded()` returns can have changed, before the events of the sources. */
    _sourcesChanged?: () => void;
    /** @internal The host reads the camera when the start has set it again for the projection of the style, which fires no event (#5332). */
    _cameraSet?: () => void;
    /** @internal The compat entry sets it once something has set the camera: a style then gives none (#5551, #5552). */
    protected declare cameraChanged?: boolean;
    /** @internal Whether each source of the style has loaded its tiles for the view, or its data. */
    _sourcesLoaded(): Record<string, boolean> { return Object.fromEntries(Object.keys(this.rawStyle?.sources ?? {}).map(id => [id, this.loadedSources.has(id)])); }
    private sourceRules = new globalThis.Map<string, {text: string; data: unknown; v: number}>();
    private sourceVersion = 0;
    /** Global state values set at runtime, on top of the style's defaults. (No prototype: "__proto__" is a name like any other, #3577.) */
    private globalState: Record<string, unknown> = Object.create(null);
    protected zooming = false; protected rotating = false; protected pitching = false; protected rolling = false;
    /** Whether a drag with Ctrl and the right button rolls the map (the compat option `rollEnabled`). */
    protected rollEnabled = false;
    /** Height grids of loaded elevation tiles (3D terrain), mirrored from the engine. */
    private heights = new globalThis.Map<string, HeightGrid>();
    private pending = new globalThis.Map<number, {resolve(v: any): void; reject(e: Error): void; result?: Promise<unknown>; sent?: Command}>();
    private nextQuery = 1;
    /** Only in this library: the thread that draws the map, `'worker'` or `'main'`, or `undefined` until the map has chosen it. */
    renderer: 'worker' | 'main' | undefined;
    /** The page asked for `renderer: 'worker'` by name. Only then does a fall back to the main thread warn (#792). */
    private askedWorker: boolean;

    constructor(protected options: MapOptions) {
        if (__DEV__) this.styleNow = () => this.rawStyle && {sources: this.rawStyle.sources, layers: this.rawStyle.layers.filter((l: any) => l && l.type !== 'custom'), projection: this.rawStyle.projection};
        this.askedWorker = (options.renderer ?? loadDefaults.renderer) === 'worker';
        const c = typeof options.container === 'string' ? document.getElementById(options.container) : options.container;
        if (!c) throw new Error('Map container not found');
        // Two maps in one element leave two canvases. Hot module replacement and an effect without a clean-up do this.
        if (c.querySelector(':scope > .map-jr-canvas')) console.warn('[map-jr-gl] E97 The container already has a map. Remove that map first: remove(), or destroy() in the main API.');
        this.container = c;
        (this as any).__v_skip = true; // (Vue does not make the map reactive: its proxies cannot be posted, #242)
        // As in MapLibre GL JS, a class gives the container `position: relative` and `overflow: hidden` (a frame from before
        // a shrink must not spill out). A style rule applies also to a container that is attached to the page later (#201).
        const mapClass = cls(this, 'map').split(' ');
        c.classList.add(...mapClass);
        this.canvas = document.createElement('canvas');
        this.canvas.className = 'map-jr-canvas';
        // `object-fit: none` shows the canvas's current frame unscaled and centered, whatever size that frame is. With
        // worker rendering a new frame arrives a moment after the container resizes; until it does, the old frame simply
        // stays centered instead of being stretched to the new shape. The box is sized in device pixels and scaled back
        // down so one frame pixel is one screen pixel.
        this.canvas.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;object-fit:none;object-position:center;outline:none;max-width:none';
        // A first view from the server is under the canvas until `load`: the canvas stays hidden while it draws, so it never shows half a map over the picture. (A first view with `controlsOnly` has no picture, and the canvas shows as it draws, #4927.)
        if (c.querySelector('svg[data-map-jr-ssr]')) this.canvas.style.visibility = 'hidden';
        this.canvas.tabIndex = options.interactive === false ? -1 : 0;
        // (As in MapLibre GL JS: assistive technology says that this is a map.)
        this.canvas.setAttribute('role', 'region');
        this.canvas.setAttribute('aria-label', 'Map');
        // Server-rendered markup stays visible on top until the canvas has drawn the same view.
        c.insertBefore(this.canvas, c.firstChild);
        this.tr.minZoom = options.minZoom ?? -2;
        this.tr.maxZoom = options.maxZoom ?? 22;
        this.tr.worldCopies = !!(options.renderWorldCopies ?? true);
        this.pixelRatio = ratioOf(options.pixelRatio);
        this.measure();
        this.canvas.width = Math.round(this.tr.width * this.dpr);
        this.canvas.height = Math.round(this.tr.height * this.dpr);
        this.tr.maxPitch = this.pitchCap(options.maxPitch);
        const key = options.hash;
        if (key) {
            // The camera is in the fragment of the URL, as in MapLibre (see hash.ts, which is loaded only for this option).
            // The fragment gives the camera at the start and overrides `center`, `zoom` and `bounds`, as in MapLibre; the options are for a URL without one.
            const all = location.hash.slice(1), p = (key === true ? all : new URLSearchParams(all).get(key) ?? '').split('/').map(Number);
            if (p.length > 2 && p.every(Number.isFinite)) this.options = options = {...options, zoom: p[0], center: [p[2], p[1]], bounds: undefined, bearing: p[3] ?? 0, pitch: p[4] ?? 0}, this.fromHash = true;
            // (A movement can end before the file has loaded: it is written then.)
            let early = false;
            this.once('moveend', () => { early = true; });
            import('./hash.ts').then(m => this.removed || this.cleanup.push(m.watchHash(this, key, early)));
        }
        this.tr.set(options.center ?? [0, 0], options.zoom ?? 0, options.bearing ?? 0, options.pitch ?? 0, options.roll ?? 0);
        // As in MapLibre, `bounds` comes before `center` and `zoom`: the map starts with that area in view.
        // (The padding of the map is in place for the first fit, so that the box fits into the free part; the main API passes it, #1162.)
        if (options.startPadding !== undefined) this.tr.padding = paddingOf(options.startPadding);
        this.fitStart(options);
        // As in MapLibre, `interactive: false` turns every handler off, and `enable()` on one turns it on later (#196).
        // The map still fires its mouse events (#253), and a touch scrolls the page until a handler is enabled.
        const still = options.interactive === false;
        // As in MapLibre's CSS, an interactive map shows `grab`, and `grabbing` while the button is down; setCursor() overrides it.
        if (!still) this.canvas.classList.add(...cls(this, 'interactive').split(' '));
        for (const k of ['dragPan', 'scrollZoom', 'doubleClickZoom', 'dragRotate', 'touchZoomRotate', 'touchPitch', 'keyboard', 'boxZoom'] as const) {
            if (options[k] === false || still) this[k].disable();
        }
        for (const k of ['dragPan', 'touchZoomRotate', 'touchPitch'] as const) this[k].changed = this.touchable;
        this.touchable();
        this.transformRequest = options.transformRequest ?? null;
        protocolListeners.add(this.sendRequestRules);
        this.sendRequestRules(); // before the style, so that the first requests follow the rules
        // (The answer has the size of the drawing buffer, see `fitBuffer`. A canvas of up to 4096 pixels fits: see `fitRatio`.)
        if (this.pixelRatio! * Math.max(this.tr.width, this.tr.height) > 4096) this.post({type: 'resize', width: this.tr.width, height: this.tr.height, dpr: this.dpr});
        this.cleanup.push(() => protocolListeners.delete(this.sendRequestRules));
        this.cleanup.push(() => c.classList.remove(...mapClass));
        document.addEventListener('visibilitychange', this.visibility);
        this.cleanup.push(() => document.removeEventListener('visibilitychange', this.visibility));
        const online = () => this.post({type: 'online'});
        window.addEventListener('online', online);
        this.cleanup.push(() => window.removeEventListener('online', online));
        // As in MapLibre GL JS, the four corners of the controls exist from the start: apps query them before they add a control.
        this._styles();
        for (const pos of ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const) {
            const corner = this.corners[pos] = document.createElement('div');
            corner.className = cls(this, 'ctrl-' + pos);
            c.appendChild(corner);
            // (Compat entry: an element that the app puts into a corner itself gets the styles too, before it is painted; #5447.)
            if (maplibreNames(this)) new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) adoptClasses(n as Element); }).observe(corner, {childList: true});
            this.cleanup.push(() => corner.remove());
        }
        // (The input listens from the start, so that a press before the first frame starts a drag: its commands wait in the queue; #4912.)
        this.bindInput();
        this.start().catch(this.sourceFailed);
    }

    private pixelRatio?: number;
    /** Sets the number of canvas pixels for each CSS pixel. Without a value, the map follows the screen again. */
    setPixelRatio(ratio?: number | null) {
        this.pixelRatio = ratioOf(ratio);
        this.uncoverSoon();
        this.redrawn(() => this.resize());
        return this;
    }
    /** Runs `resize`, and draws the images again when it changed the ratio. */
    private redrawn(resize: () => void) {
        const before = this.dpr;
        resize();
        // (An SVG is drawn for the ratio of the canvas, so it is drawn again: enlarged from 1 to 3 it would be blurred, #5511.)
        if (before !== this.dpr) for (const [name, input] of this.imageInputs) {
            const template = this.templates.get(name);
            if (template) { template.count = 0; this.sendTemplates(name, false); } // (the engine asks for its variants again)
            else if (isSVG(input[0]) || this.svgURLs.has(input[0])) this.putImage(name, input[0], input[1], undefined, true, input).catch(() => {}); // (its error came with the first drawing)
        }
    }
    /** The ratio whose canvas was larger than the device allows: it warns once. */
    private tooLarge?: number;
    /** The largest area of the canvas: a drawing buffer that is smaller than its canvas lowers it (see `fitBuffer`). */
    private area = MAX_AREA;
    /**
     * `ratio`, or the largest one below it whose canvas the device can draw. A browser cuts each side of a larger canvas
     * alone, so the map would be distorted, and Safari on iOS draws nothing above its area.
     */
    private fitRatio(ratio: number, width: number, height: number) {
        const long = Math.max(width, height);
        if (long * ratio <= 4096) return ratio; // (every device with WebGL 2 in use has this side; the limit needs a context)
        return Math.min(ratio, maxSide() / long, Math.sqrt(this.area / (width * height)));
    }
    /**
     * The browser can also give a drawing buffer that is smaller than the canvas (Chromium has a limit of its area), which
     * enlarges and cuts the picture. The ratio is then lowered to that area. The warning waits for a buffer that fits: it names the ratio in use.
     * Returns whether it resized the map.
     */
    private fitBuffer(e: {width: number; height: number; dpr: number; buffer: [number, number]}) {
        const ratio = this.pixelRatio, {width, height} = this.tr, dpr = this.dpr, got = e.buffer[0] * e.buffer[1];
        if (!ratio || e.dpr !== dpr || e.width !== width || e.height !== height) return;
        // (A lost context has a buffer of 0. The new area is a bit less, because each side is rounded.)
        if (got && got < Math.round(width * dpr) * Math.round(height * dpr)) {
            this.area = got * 0.999;
            this.redrawn(() => Map.prototype.resize.call(this)); // (the size of the container is the same: the compat entry fires no `resize`)
            return true;
        }
        if (dpr < ratio && this.tooLarge !== ratio) {
            this.tooLarge = ratio;
            const w = Math.round(width * ratio), h = Math.round(height * ratio), largest = Math.floor(dpr * 100) / 100;
            console.warn(`[map-jr-gl] E5511 pixelRatio ${ratio}: a canvas of ${w} × ${h} pixels is larger than this device can draw, so the map uses ${largest}. Pass a smaller pixelRatio, or make the container smaller.`);
        }
    }
    private measure() {
        // The layout size, as MapLibre reads it: a bounding box would include the CSS transforms of the ancestors.
        const r = {width: this.container.clientWidth, height: this.container.clientHeight};
        if (this.cover && (r.width !== this.tr.width || r.height !== this.tr.height)) this.uncoverSoon(); // (the old picture has the old size; in the first second the new engine can have drawn nothing yet)
        this.tr.width = r.width; this.tr.height = r.height;
        // Space for the browser's bars at the top and bottom of the screen is only for a map that fills the screen. On a
        // map in a page, that space changes while the page scrolls (Safari hides its toolbar), and the controls would move.
        this.container.classList.toggle('map-jr-fills', r.height >= globalThis.innerHeight - 1 && document.documentElement.scrollHeight <= globalThis.innerHeight + 1);
        this.dpr = this.pixelRatio ? this.fitRatio(this.pixelRatio, r.width, r.height) : Math.min(globalThis.devicePixelRatio || 1, 3);
        Object.assign(this.canvas.style, {width: this.dpr * 100 + '%', height: this.dpr * 100 + '%', transform: `scale(${1 / this.dpr})`});
    }

    /** A number for each style that the map was given. After an `await`, a style that is not the last one is dropped. */
    private styleTurn = 0;
    /** The first style is on its way (see `start`). */
    private starting = false;
    private firstChange?: StyleChange;
    /** Ends the request for the first style, when `setStyle` replaces that style or the map is removed (#5679). */
    private firstRequest?: AbortController;
    private async start() {
        const o = this.options;
        this.endImageWait(); this.questions.clear(); // (of the engine before, when this is a restart)
        if (!o.style) return; // the style comes later, with setStyle
        // (`setStyle` during this request ends it and gives another style, which loads at once.)
        // The workers start now, at the same time as the request for the style: each is a download of its own.
        // Tile workers come from a pool shared by all maps. If workers cannot be started at all (the file is missing,
        // or a security policy forbids them), everything still works on this thread, just less smoothly.
        const want = o.renderer ?? loadDefaults.renderer ?? 'auto';
        // With the main renderer, the engine chunk and its imports load now, at the same time as the style, and not
        // once the style and the workers are ready (#325). A map that cannot start the worker renderer loads the chunk as
        // soon as it knows that. (`startMainEngine` of engine-change.ts imports the same module again: the browser fetches it once.)
        // (The browser would find the files that the chunk imports only when the chunk is there, which is one more wait for the server
        // before the first tile. A bundler puts files of its own in their place, so this is only for the published files, by their exact name. A policy with a nonce refuses a link without it.)
        const preload = () => {
            if (import.meta.url.endsWith('/' + engineFiles[0])) for (const file of engineFiles.splice(0).slice(1)) document.head.append(Object.assign(document.createElement('link'), {rel: 'modulepreload', nonce: document.querySelector<HTMLElement>('script[nonce]')?.nonce ?? '', href: import.meta.url.replace(/[^/]+$/, file)}));
            loadMainEngine();
        };
        // (Set once the tile workers or the engine worker failed: the map then runs on this thread.)
        let down = false;
        const pool = acquireTileWorkers(o).catch((err: Error) => {
            down = true;
            preload();
            console.warn(`[map-jr-gl] E22148 Workers are unavailable (${err.message}); running on the main thread. ` +
                'If the worker file is not next to the library, pass `workerUrl` or `createWorker`, or use the standalone build.');
            // Vite in development serves the library from its dependency cache, which does not contain the worker file.
            if (__DEV__ && !(o.workerUrl ?? loadDefaults.workerUrl ?? o.createWorker ?? loadDefaults.createWorker) && import.meta.url.includes('/node_modules/.vite/deps/'))
                console.warn("[map-jr-gl] E10387 Vite's dependency cache does not contain the worker file. Add optimizeDeps: {exclude: ['@map-jr/map-jr-gl', 'maplibre-gl']} to vite.config and restart the dev server.");
        });
        // (A worker engine of this page that hung before means that this one would hang too: the map then draws here, #4196.)
        const hung = want !== 'main' && workerStalled(o);
        if (hung) this.fellBack('an engine worker of this page did not draw or answer within 5 seconds before');
        const engine = want !== 'main' && !hung && 'transferControlToOffscreen' in this.canvas && typeof OffscreenCanvas !== 'undefined' ? startWorker(o).catch(() => null) : null;
        if (engine) engine.then(w => w || (down = true, preload())); else preload();
        // (When the style fails, or the map is removed, the workers of this start are given back.)
        const giveBack = () => { pool.then(p => p?.release()); engine?.then(w => w?.terminate()); };
        let raw: any, turn: number;
        this.starting = true;
        do {
            turn = this.styleTurn;
            // (A restart copies its style with no wait: a change that the page makes just after the new canvas appears goes to the copy, #6126.)
            try { raw = this.restarting && this.rawStyle ? this.ownStyle(o.style) : await this.loadStyle(o.style, (this.firstRequest = new AbortController()).signal); } catch (error) { if (turn === this.styleTurn) { this.starting = false; this.styleFailed = true; giveBack(); throw error; } }
        } while (turn !== this.styleTurn && !this.removed);
        this.starting = false;
        // (The map can be removed during each `await` of this method. What this start acquired is then given back.)
        if (this.removed) { giveBack(); return; }
        const was = this.restarting && this.rawStyle?.sources;
        this.rawStyle = deref(this.transformed(this.firstChange, undefined, raw));
        // (A restart keeps a GeoJSON source that has a URL: its data, or its request with the diffs that wait for it, #5766. A source whose request failed is asked for again.
        // It also keeps an image, video or canvas source, which a handle that the page holds still edits, #6125; the copy of a canvas source has lost the `canvas` element, #6118.)
        if (was) for (const id in was) if (typeof was[id].data === 'string' && !failed(was[id]) && equal(was[id], this.rawStyle.sources?.[id]) || /^(image|video|canvas)$/.test(was[id].type) && was[id].type === this.rawStyle.sources?.[id]?.type) this.rawStyle.sources[id] = was[id];
        // (A restart of the engine starts from the style as it is then, and keeps the fades of its sources.)
        this.sourceFade ??= this.loadedFades(this.rawStyle);
        // The parts of the worker that the style needs load now, while the worker file loads (#79).
        prefetchParts(o, this.rawStyle, !!engine);
        // (With the engine on this thread, 3D terrain and the layers of `drawsRare` load their chunks now, in parallel with the chunk of the engine: #1849, #2861.)
        if (!engine && this.rawStyle?.terrain) void import('../engine/dem.ts').catch(() => {});
        if (!engine && drawsRare(this.rawStyle)) void import('../engine/layers-more.ts').catch(() => {});
        this.styleChanged();
        this.firstChange = undefined; // (a restart of the engine starts from the style as it is then)
        for (const fn of this.beforeStyle.splice(0)) fn();
        // (A restart gives the style as an object. Its relative URLs still belong to the place that the style came from.)
        if (!this.restarting) this.styleBase = typeof o.style === 'string' ? new URL(o.style, location.href).href : location.href;
        // With the engine on this thread, the files of the sprite are requested now, as in MapLibre GL JS, and not once
        // the sources are resolved and the engine chunk has loaded; the engine takes these answers (#371).
        const early = engine ? undefined : this.spriteFiles(this.rawStyle.sprite);
        // As in MapLibre, a style may carry its own starting camera. It is used only when the options give no part of
        // the camera: with a zoom in the options and no center, the center is [0, 0], not that of the style.
        const sc = this.rawStyle;
        this.tr.proj = projectionOf(sc.projection?.type);
        // (With a first view from the server, a part of the camera that no call set is that of the style, as the image shows it.)
        const free = (!this.cameraChanged || !!this.kept) && (['center', 'zoom', 'bearing', 'pitch', 'roll'] as const).every(k => o[k] === undefined);
        if (free && !o.bounds) {
            this.tr.set(sc.center, sc.zoom, sc.bearing, sc.pitch, sc.roll as number | undefined);
            if (sc.center || sc.zoom !== undefined) this.fitStart(sc as MapOptions);
        }
        // (A restart loads no new source. A source that `addSource` added before the style is one of the style here.)
        if (!this.restarting) for (const id in this.rawStyle.sources) this.sourceLoading(id);
        const restyled = this.restyled, [first] = await Promise.all([this.resolveNow(), this.globeReady()]);
        // (Values set before the style was there.)
        if (Object.keys(this.globalState).length) first.state = {...first.state, ...this.globalState};
        // A globe is not kept inside the height of the world as Mercator is, and the world of `identity` reaches the
        // poles: the camera of the options is set again now that the map knows its projection (as MapLibre waits for the
        // style before it constrains the camera).
        if ((this.tr.globe || !this.tr.proj.wraps) && !this.restarting && !o.bounds) {
            const c = free ? sc : o;
            if (c.center !== undefined || c.zoom !== undefined) {
                this.tr.set(c.center ?? [0, 0], c.zoom ?? 0, c.bearing ?? 0, c.pitch ?? 0, c.roll as number | undefined ?? 0);
                this.fitStart(c as MapOptions);
            }
        }
        // (`bounds` on a globe, in a flat projection or in a projection of `addProjection` fits again, now in the projection that the map draws: #2776.)
        if ((this.tr.globe || this.tr.proj.c) && !this.restarting && o.bounds) this.fitStart(o);
        // (A jump of the page since the start goes on top of that camera, else the old view is reported between two reports of the new one.)
        if (!this.restarting) for (const [c] of this.queue) if (c.type === 'jump') this.tr.set(c.center, c.zoom, c.bearing, c.pitch, c.roll);
        // (A marker that was added before the style has its place in Mercator: the projection of the style moves it.)
        if (this.tr.proj !== MERCATOR) for (const place of this.overlays) place();
        if (this.removed) { giveBack(); return; }
        if (!this.restarting) this._cameraSet?.();
        // (A container that was hidden can have a size now. The engine starts with it: at no size it is done at once, and the first view goes before the observer reports the size, #5179.)
        if (this.kept && !this.tr.width && this.container.clientWidth) this.resize();
        // (A change of the style during that step has its own result, which is newer. The engine gets it after its start.)
        if (restyled === this.restyled) this.resolved = first;
        this.warnUnsupported(this.resolved.unsupported);
        this.checkProjection();
        const tr = this.tr, preloaded = this.keepLayers(this.resolved);
        const engineOptions = {
            style: {...this.resolved, ...this.fades(), preload: preloaded, flat: flatSpec(this.resolved.projection?.type)}, width: tr.width, height: tr.height, dpr: this.dpr, fontFamily: o.fontFamily ?? DEFAULT_FONT, fonts: fontFaces(o.fonts, document.baseURI),
            center: [tr.lng, tr.lat] as [number, number], zoom: tr.zoom, bearing: tr.bearing, pitch: tr.pitch, roll: tr.roll,
            minZoom: tr.minZoom, maxZoom: tr.maxZoom, maxPitch: tr.maxPitch, worldCopies: tr.worldCopies, antialias: o.antialias, grid: o.loadingGrid, scale: scaleOf(o.scaleFactor),
            // (A new engine, after a fall back or a restart too, gets the rules with the style: otherwise its first tiles
            // would be fetched before `resend` sends them, without `transformRequest`; #355.)
            requests: this.rulesSent ? this.requestRules() : undefined, early, noExpiry: this.noExpiry(), bySource: this.bySource, noSkirt: this.noSkirt, centerHeight: tr.elevation,
        };

        // (An engine in a worker gets the GeoJSON data as JSON: the page encodes it while the workers start; #2891. A map
        // that already knows that it runs on this thread does not encode it: #3903.)
        const forWorker = (): import('../engine/engine.ts').EngineOptions => {
            const data: Record<string, unknown> = Object.create(null), sources = {...engineOptions.style.sources};
            for (const name in sources) if (sources[name].type === 'geojson') data[name] = sources[name].data;
            const json = geoText(data);
            for (const name in json) sources[name] = {...sources[name], data: undefined};
            return {...engineOptions, style: {...engineOptions.style, sources}, json};
        };
        const toWorker = engine && !down && !this.mainOnly() ? forWorker() : undefined;
        const tiles = await pool;
        let engineWorker = await engine;
        if (this.removed) { giveBack(); return; }
        this.tilePool = tiles || undefined;
        const ports = this.tilePool?.connect() ?? [];
        // (An engine in a worker needs the tile workers: without them the engine runs on this thread. A projection of
        // `addProjection` runs the converter, a function of this page, so its map draws on this thread too, unless it
        // reprojects Mercator tiles and has a `definition`, from which the engine worker makes the converter.)
        const own = this.mainOnly();
        if (!ports.length || own) { engineWorker?.terminate(); engineWorker = null; if (typeof own == 'string' && ports.length) this.fellBack(own); }
        let off!: OffscreenCanvas;
        if (engineWorker) try {
            off = this.canvas.transferControlToOffscreen();
            this.canvas.getContext = () => { throw new Error(`[map-jr-gl] E5392 getContext(): the map draws in a worker, so its canvas has no context for this page. Pass renderer: 'main' to the map.`); };
        } catch { engineWorker.terminate(); engineWorker = null; this.options = {...this.options, renderer: 'main'}; } // (A plugin has the context of the canvas already: the engine draws here, with that context, #5392. After a lost context the plugin asks the new canvas again, so a restart draws here too.)
        if (engineWorker) {
            const w = engineWorker;
            // (The scripts of `importScriptInWorkers` run in the engine worker too, before the style: they set the projection handler.)
            poolStarts.f?.([w], partUrls(o));
            this.workers.push(w);
            // (What the worker got before its first report, for an engine that takes over: the live data, whose positions are the trail and of which
            // `resend` has only the last (#5575), the sizes, whose answer can warn about `pixelRatio` (#5574), and a wheel zoom until a jump or a stop ends it (#5609): the engine that takes over starts with the camera of the jumps.)
            let early: typeof this.queue | undefined = [];
            w.onmessage = e => {
                if (__DEV__) fullTexts(e.data);
                if (e.data.type === 'warn') return pageWarn(e.data.msg);
                if (e.data.type !== 'fatal') { if (e.data.type !== 'context') early = undefined; return this.onEngineEvent(e.data); }
                // The worker could not create a WebGL2 context. The commands from now on wait for the engine on this thread.
                const asked = [...this.pending.values()];
                this.ready = false;
                if (early) this.queue = early;
                this.engineImages.clear(); this._held.clear();
                this.watchTurn++; // (the watch of the worker must not count while the code loads; #146)
                loadMainEngine();
                engineChange().then(m => m.leaveWorker.call(this, w, e.data.message, engineOptions, asked)).catch(error => this.fire('error', {error}));
            };
            if (__DEV__) {
                this.note('engine worker starts', {restarting: this.restarting, ports: ports.length});
                w.onerror = e => this.note('engine worker: error', `${e.message} (${e.filename}:${e.lineno})`);
                w.onmessageerror = () => this.note('engine worker: a message could not be read');
            }
            // (A style with a Vue reactive proxy in it cannot be cloned: the engine then gets a JSON copy, #242.)
            // (The engine loads the part for 3D terrain, #1849: the page sends the code that it fetches, see `partsComing`.)
            const parts = partUrls(o), coming = partsComing(o, [w]);
            const options = toWorker ?? forWorker();
            try { w.postMessage({role: 'engine', canvas: off, options, ports, parts, coming, ref: pageReferrer()}, [off, ...ports]); }
            catch { w.postMessage({role: 'engine', canvas: off, options: plain(options), ports, parts, coming, ref: pageReferrer()}, [off, ...ports]); }
            this.send = (c, transfer) => { w.postMessage(c, transfer ?? []); if (early) for (const x of c.type === 'many' ? c.list : [c]) { if (x.type === 'stop' || x.type === 'jump' && !x.on && !x.fov && x.wheel === undefined) early = early.filter(([e]) => e.type !== 'wheel'); if (x.type === 'resize' || x.type === 'wheel' || x.type === 'live' && x.ask == null) early.push([x]); } };
            this.renderer = 'worker';
        } else {
            // (Both files load at the same time; usually `preload` has asked for them.)
            preload();
            await (await engineChange()).startMainEngine.call(this, this.canvas, engineOptions, ports);
            if (this.removed) return; // (`remove` gave the tile workers back, and no engine was made)
        }
        this.ready = true;
        for (const [c, t] of this.queue) this.deliver(c, t);
        this.queue = [];
        if (this.restyled === this.restyles) this.sendGeo();
        this.send({type: 'repaint'});
        // (An engine in a worker must show for 5 seconds that it draws, at the first start too: a worker can hang with no
        // event (#119). After a restart for a lost context, an engine on this thread must show it for 15 seconds. A move
        // to this thread for a custom layer is a first start there: the code of the layer can take long for its first frame.)
        this.watch(this.renderer === 'worker' ? 5 : this.restarting && !this.movingToMain ? 15 : 0);
        // (The style of a move to this thread is not new: a `style.load` listener that adds the custom layer would add it twice.)
        if (!this.movingToMain) this.styleEvents(true);

        let seen = false; // (each observer, also that of a restart, starts with a call for the size that the map has)
        this.observer = new ResizeObserver(() => { this._styles(); this.observed(!seen); seen = true; });
        this.observer.observe(this.container);
        if (o.attributionControl !== false && !this.restarted) {
            // The attribution is the lowest control of its corner, as in MapLibre GL JS, also when the app added controls there before this point (#202).
            const a = new AttributionControl(o.attributionControl || {});
            this.addControl(a);
            const el = this.controls.get(a)!;
            el.parentElement!.prepend(el);
        }
    }

    private restarted = false;
    /** The old canvas of a move to this thread, which shows the last picture of the worker until the new engine has its tiles (see `restart`). */
    private cover?: HTMLCanvasElement;
    private uncover = () => { this.cover?.remove(); this.cover = undefined; this.off('movestart', this.uncover); };
    /** When `cover` was put there. */
    private covered = 0;
    /** A change by the page (data, style, images, feature state, the camera) shows a second after the move at most: with data in each frame the tiles are never all there, and the old picture would stay (#5380). */
    protected uncoverSoon() { this.drawnAll = false; if (this.cover) setTimeout(this.uncover, this.covered + 1000 - performance.now()); }
    /**
     * The last report of the engine says that every tile of the view is drawn, and no command that can change the view or the map came after it (see `post`). Only such a picture
     * covers the new canvas for more than a second: tiles that load must show as they arrive (#5561).
     */
    private drawnAll = false;
    /** A restart for a lost context ran: the next loss before a first frame is an error. A move for a custom layer does not count (#1993). */
    private retried = false;
    protected restarting = false;
    /** The restart moves the engine to this thread for a custom layer (see `toMainThread`). */
    private movingToMain = false;
    /** What addImage was given, by name: a restart sends the images again. */
    protected imageInputs = new globalThis.Map<string, [Parameters<Map['addImage']>[1], ImageOptions]>();
    /**
     * The images of the page that still load, which `imageInputs` gets after that (for `_now`, #5511). The third value:
     * the image replaced one that still loaded.
     */
    protected imagesComing = new globalThis.Map<string, [Parameters<Map['addImage']>[1], ImageOptions, boolean?]>();
    /** The URLs of images whose file was an SVG: such an image is drawn for the ratio of the canvas, as an SVG given as text is. */
    private svgURLs = new Set<unknown>();
    /** The images that `imagesAgain` gave, without those that failed. */
    private givenAgain = new globalThis.Map<string, Promise<unknown>>();
    /** @internal Fires `webglcontextrestored` when a restart for a lost context has ended. The compat entry resizes first, as MapLibre GL JS does (#3159). */
    protected contextRestored() { this.fire('webglcontextrestored'); }

    /** @internal Moves the engine of a map that draws in a worker to this thread (see engine-change.ts), for a custom layer or for an HTML marker (`html`). It rejects when that file does not load. */
    protected toMainThread(html?: boolean): Promise<unknown> {
        // (The restart copies the style: it waits for a task, so that the custom layer and the other changes of the
        // task of the caller are in the copy.)
        return Promise.all([engineChange(), new Promise(r => setTimeout(r, 50))]).then(([m]) => m.toMainThread.call(this, html));
    }
    /** The pointers that are down on the canvas (see `bindInput`). */
    protected pressed?: globalThis.Map<number, {x: number; y: number}>;

    /**
     * The number of the last command before which the page and the user have not moved the camera: 0 for a new map, and the `seq` at a
     * restart without an ease to run. The first report of the engine is then no movement, whatever other commands came before it (#5608), also
     * when an ease ended just before a loss (#3012). It is one after a jump, an ease or a gesture, or when it has another camera than `told`.
     */
    private atRest?: number = 0;
    /** The last report of the camera. A move while the context is lost, which no engine reports, differs from it at the first report of the next engine (#5622). */
    private told?: Extract<EngineEvent, {type: 'camera'}>;
    /** The engine of the last start has drawn a frame. */
    private drew = false;
    /** The number of the last `ping` that the engine has answered. */
    private pong = 0;
    /** The engine of the last start has answered a `ping` in the hold before its first frame (#4836). */
    private holdSeen = false;
    /** The worker of the last start waits for its WebGL context: it said `context`, and nothing after it (#4831). */
    private contextWait = false;
    private lostAt = 0;
    /** The engine reported that a part of the worker did not load (E31846): it can draw nothing, and that error is the reason (#2026). */
    private partFailed = false;
    private watchTurn = 0;
    /**
     * Watches a new engine. With `limit`, the engine must show for that many seconds that it draws: it reports its first
     * frame, and it answers the question of each second (`ping`) in an animation frame, which draws nothing when the
     * map is at rest (#2562). At the end, an engine that has no first frame counts as an engine without a WebGL context.
     * So does an engine that has answered no question that it got after its first frame. (Safari on a machine without a
     * GPU: a worker draws one frame and then takes no messages and draws nothing, and no event says so.)
     *
     * An engine that has answered such a question but not yet the question of 2 seconds before is busy, not lost: the
     * watch goes on until it answers that question, and fails when a question waits for more than `2 * limit` seconds. It
     * goes on for as long as the engine lives, with one question a second, so that an engine that stops later is found as
     * well (#4393). After `3 * limit` seconds the engine answers at once and not in an animation frame, because a browser
     * can stop the frames of a healthy worker (a page that is out of view); the answer still shows that the worker takes
     * messages. (Firefox on the macOS runner of CI waits for the link of each new shader program in the frame that needs
     * it. The frames after the first blocked its worker for 3.2 s and for more than 4 s in two runs while the questions
     * waited, and a move to this thread would compile the same programs again; #3541.)
     *
     * An engine that answers a question in the hold before its first frame (3D terrain waits up to 3 s for the height
     * at the center, a new style up to 2 s for its tiles) is working: it gets `2 * limit` seconds for its first frame and
     * an answer after it. A hold ends by itself, so an engine that then still draws nothing moves all the same (#4836).
     *
     * A second counts only while the page is visible and the map has a size, because an engine draws no frame without
     * them. Nor does a second in which a worker waits for the browser to give it its WebGL context (`context`), up to
     * `6 * limit` seconds: the browser gives it when the GPU has done the work that was queued before, which took 5 to 15 s
     * after a map with 3D terrain in software GL (#4831). A worker in a browser that does not link shader programs in the
     * background (Firefox) sends `context` too before each wait for a link, and `linked` after it: on the macOS runner of
     * CI one such wait took 4.2 to 5.3 s, before the first frame or after it, and the map moved although its worker was
     * working (#4931). The clock is a timer and not the frames of the page.
     */
    private watch(limit = 0) {
        const turn = ++this.watchTurn;
        this.drew = this.holdSeen = this.contextWait = false;
        this.pong = 0;
        // (`waited`: the seconds in which the worker waited for its context. `atFrame`: the questions that went out before the first frame was seen. The question `pong + 1` went out `n - pong` seconds ago.)
        let n = 0, atFrame = 0, waited = 0;
        if (__DEV__) this.note('watch', {limit, renderer: this.renderer});
        const tick = () => {
            if (__DEV__) this.note('tick', {drew: this.drew, holdSeen: this.holdSeen, pong: this.pong, asked: n, replaced: turn !== this.watchTurn, hidden: document.hidden, width: this.tr.width, height: this.tr.height});
            if (turn !== this.watchTurn || this.removed) return;
            if (this.contextWait && waited < 6 * limit) waited++;
            else if (!document.hidden && this.tr.width && this.tr.height) {
                if (this.drew) atFrame ||= n;
                if (n >= limit && ((!this.drew || this.pong <= atFrame) && n >= (this.holdSeen ? 2 * limit : limit) || n - this.pong > 2 * limit)) { this.contextLost(true); return; }
                this.send(++n >= 3 * limit ? {type: 'ping', n, now: true} : {type: 'ping', n});
            }
            setTimeout(tick, 1000);
        };
        if (limit) tick();
    }

    /**
     * The development build only: when the page has set `__mapJrDebug` to an array, the map writes there what it does
     * about a lost WebGL context, each entry as [milliseconds since the page started, what, data]. The array holds at
     * most 400 entries. Each call is behind `__DEV__`, so the production build has none of this.
     */
    private note(what: string, data?: unknown) {
        const record = __DEV__ && (globalThis as {__mapJrDebug?: unknown[]}).__mapJrDebug;
        if (record && record.length < 400) record.push([Math.round(performance.now()), what, data]);
    }

    /**
     * The engine has no WebGL context: the browser says so, or (`silent`) the engine did not draw in the time that
     * `watch` gave it. See engine-change.ts, which is there since the first frame. (`again`: the file did not load.)
     */
    private contextLost(silent?: boolean, again?: boolean) {
        if (this.removed) return;
        if (!again) {
            // (The new engine lost its context while `restart` still waits, for the images for example.)
            if (this.restarting) return void setTimeout(() => this.contextLost(silent), 1000);
            this.restarting = true;
            this.watchTurn++; // (one report of a loss: the watch does not add its own)
            // (Not for an engine that fails again before its first frame: that is an error.)
            if (this.drew && !silent || this.renderer === 'worker' || !this.retried) { this.fire('webglcontextlost'); this.drop(LOST); }
        }
        // (Without the file the map has no picture: it asks for the file until it is there.)
        engineChange().then(m => m.contextLost.call(this, silent), error => {
            if (!again) this.fire('error', {error});
            this.drop(LOST); // (the queries since the loss)
            setTimeout(() => this.contextLost(silent, true), 3000);
        });
    }

    /** Says that the engine goes to the main thread: a warning for `renderer: 'worker'`, and with `'auto'` only a note of the development build. */
    private fellBack(why: string) {
        const text = '[map-jr-gl] E798 Worker rendering unavailable, using the main thread: ' + why;
        if (this.askedWorker) console.warn(text);
        else if (__DEV__) console.info(text);
    }

    /** After a new engine got what the core sends again (`resend` of engine-change.ts): a class that extends this one sends its own. */
    protected resend() {}

    /** Requests the JSON and the image of each sheet of a sprite, by URL, as the engine asks for them (see `loadIcons`). */
    private spriteFiles(sprite: unknown) {
        const sheets = typeof sprite === 'string' ? [sprite] : Array.isArray(sprite) ? sprite.map(s => s?.url) : [];
        const files = new globalThis.Map<string, Promise<Response>>(), dense = this.dpr > 1 ? '@2x' : '';
        for (const sheet of sheets) {
            if (typeof sheet !== 'string') continue;
            const url = new URL(sheet, this.styleBase).href + dense;
            for (const [ext, kind] of [['.json', 'SpriteJSON'], ['.png', 'SpriteImage']]) {
                const answer = this.fetchAs(kind, this.gone.signal)(url + ext);
                answer.catch(() => {}); // (the engine reports a failure when it takes the answer)
                files.set(url + ext, answer);
            }
        }
        return files.size ? files : undefined;
    }

    /** The browser clears the drawing buffer of this thread after each frame, and can print that buffer: a frame is drawn in the task that prints. */
    private print = () => { if (this.renderer === 'main' && this.drew) this.post({type: 'repaint', now: true}); };

    private unavailable?: HTMLElement;
    /** Runs before each frame while it is set: on the main renderer inside the frame, and with a worker after it (#2128). */
    protected beforeFrame?: (images: string[]) => void;
    /** Set while the pixels of `render()` are sent: they do not repaint (#2279). */
    private fromRender = false;
    /** The turns of the wheel whose zoom has not ended, for a new engine: those that no report has, after one with the `target` of those before (#5656). */
    protected wheels: (Extract<Command, {type: 'wheel'}> & {seq?: number})[] = [];
    /** The jumps to the camera of a style: the `seq` and what the jump adds to the zoom. */
    private wheelSteps: [number, number][] = [];
    /** The engine has run the commands up to `seq`, and the zoom of the wheel among them goes on to `target`, or has ended. */
    private wheelsTo(seq: number, target?: number) {
        // (A worker can have sent the report before it had the jump to the camera of a style, which moves the end of the turn, #5624.)
        if (target !== undefined) for (const [at, by] of this.wheelSteps) if (at > seq) target += by;
        const last = this.wheels.filter(c => c.seq! <= seq).pop();
        if (last) this.wheels = [...target === undefined ? [] : [{...last, delta: 0, target}], ...this.wheels.filter(c => c.seq! > seq)];
    }
    /** The size and the pixel ratio of the last `resize` command. */
    private sentSize = '';
    /** @internal Sends a command to the engine. */

    protected post(c: Command, transfer?: Transferable[]) {
        if (c.type === 'live' || c.type === 'animations') this._shows = false;
        const live = isLive(c), passing = live || c.type === 'jump' || c.type === 'repaint';
        // (The call of `resize` and the observer of the container both send the size, and the engine draws one frame for both, with the number of the first, #6067.)
        const size = c.type === 'resize' ? [c.width, c.height, c.dpr] + '' : '', again = !!size && this.isLoaded && size === this.sentSize;
        this.sentSize = size || this.sentSize;
        if (size && !again) this.buffer = [0, 0, performance.now() + 1000]; // (the frame of the new size comes before the report of that size)
        if (passing && !this.isLoaded) (c as {first?: boolean}).first = true; // (the engine owes the first `idle`, #5690, #5698, #5740)
        // (The changes of feature state of this task go before any other command, so that a query after them sees them.)
        const states = c.type === 'featureState';
        if (!states) this.sendStates();
        if (this.asleep) this.pause();
        // (A command that changes or reads the images goes after the updates of this task. A repaint does not wait.)
        if (c.type === 'style' || c.type === 'templates' || c.type === 'removeImage' || c.type === 'snapshot' || c.type === 'image' && !c.update) this.sendUpdates();
        if (!QUIET.test(c.type)) { this.flushRelease(); this.drawnAll = false; if (c.type !== 'stop') this.awaitingRest = false; if (c.type === 'jump' && !this.jumpDirty) { this.jumpDirty = true; this.jumpFrame = false; this.jumpSeq = this.seq + 1; requestAnimationFrame(() => { this.jumpFrame = true; this.jumpEnd(); }); setTimeout(() => this.jumpEnd(true), 250); }
        if ((c.type === 'jump' || c.type === 'geojson') && (this.tilesLoaded || this.onlyJumps)) { this.onlyJumps = true; if (c.type === 'geojson') { this.tilesLoaded = false; this.dataSeq = this.seq + 1; } } else if (c.type !== 'stop' && c.type !== 'repaint' && !again) this.tilesLoaded = this.onlyJumps = false; (c as {seq?: number}).seq = ++this.seq; if (live) this.geoSeq = this.seq; else if (!passing && !again) this.nonJumpSeq = this.seq; if (/^(wheel|pan|fling|zoom|rotate)$/.test(c.type)) this.inputSeq = this.seq; }
        // (Data moves no camera, nor does a `stop` with no movement: the center that comes to the ground after such a command is no second movement, #6131.)
        if (this.silenced === this.seq - 1 && (live || /^(stop|repaint|resourceResult|image)$/.test(c.type))) this.silenced = this.seq;
        if (c.type === 'wheel') this.wheels.push(c); else if (/^(ease|zoom|stop)$/.test(c.type) || c.type === 'jump' && !c.on && !c.fov && c.wheel === undefined) this.wheels = [];
        else if (c.type === 'jump' && c.wheel !== undefined) {
            // (A copy: the queue can still have the turn itself, and the new engine adds the step to that one.)
            const by = c.wheel;
            this.wheelSteps.push([this.seq, by]);
            this.wheels = this.wheels.map(w => w.target === undefined ? w : {...w, target: w.target + by});
        }
        if (c.type === 'query' || c.type === 'queryRendered') this.tilePool?.wake(); // (#824)
        if (states) {
            if (!this.heldStates.size) queueMicrotask(() => this.sendStates());
            // (A removal of all the state of a source takes the place of its changes, and goes last, so that the numbers of the commands still rise.)
            this.heldStates.delete(c.source);
            this.heldStates.set(c.source, c);
        } else this.pass(c, transfer);
    }
    private pass(c: Command, transfer?: Transferable[]) {
        // (Each feature on its own: `load` waits for a state that is set once, also while the page sets that of another feature in each frame, #5740.)
        if (!this.isLoaded && c.type !== 'geojson' && isLive(c)) {
            const key = `${c.type}|${c.type === 'image' ? c.name : c.source}|`, {seq} = c as {seq?: number};
            // (A removal of all the state of a source changes that of each feature. It also has the states that the page set after it.)
            for (const k of c.type !== 'featureState' ? [key] : [...c.replace ? [...this.geoSets?.keys() ?? []].filter(k => k.startsWith(key)) : [], ...Object.keys(c.states).map(k => key + k)]) {
                const g = this.geoSet(k, seq)!;
                // (The features of a source that do not stream count together too: a page that sets the state of another one in each frame streams them,
                // and `load` then waits for those from before that stream, #5891.)
                if (g.from === undefined && this.geoSet(key, seq)!.from !== undefined) g.seq = 0;
            }
        }
        if (!this.ready) this.queue.push([c, transfer]); else if (this.batched) this.batched.push(c.type === 'ease' ? {...c, at: Date.now()} : c); else this.deliver(c, transfer);
    }
    /**
     * Collects the commands from now on, until the call of the function that it returns, which sends them in one message (`many`): a worker
     * draws no frame between them. Inside another `hold` it does nothing. (No command of a synchronous call has data to transfer.)
     */
    private hold() {
        if (this.batched) return () => {};
        const list: Command[] = this.batched = [];
        return () => {
            this.batched = undefined;
            if (list.length && !this.removed) this.deliver(list.length > 1 ? {type: 'many', list} : list[0]);
        };
    }
    /**
     * The changes of feature state of this task that are not sent yet, one command for each source (#5381). The command of a removal of all the
     * state of a source (`replace`) has the states of the page itself, and so what the page sets or removes after it in the task (#5877).
     */
    private heldStates = new globalThis.Map<string, Extract<Command, {type: 'featureState'}>>();
    private sendStates() {
        if (!this.heldStates.size) return;
        const held = [...this.heldStates.values()];
        this.heldStates.clear();
        if (this.removed) return;
        // (In one message: no frame has the removal from one source without the state that the page then set in another.)
        const send = this.hold();
        for (const c of held) this.pass(c);
        send();
    }
    /** The states that cannot be copied and were reported: a removal of all the state of a source sends those that remain again (#5663). */
    private uncopied = new WeakSet<object>();
    /** Sends a command. A value that structured clone refuses (a Vue reactive proxy, #242) is sent as a JSON copy. */
    private deliver(c: Command, transfer?: Transferable[]) {
        // (An ease starts at the time of this call, as on the main thread, where the engine handles it at once. A command that waited for the engine to load starts when it is delivered, #4765.)
        if (c.type === 'ease') c = {at: Date.now(), ...c};
        try { this.send(c, transfer); } catch (e) {
            try { if ((e as Error).name !== 'DataCloneError') throw e; if (c.type === 'many') for (const x of c.list) this.deliver(x); else this.send(plain(c), transfer); }
            catch (error) {
                // (One state that cannot be copied does not take the other states of its task with it.)
                const keys = c.type === 'featureState' ? Object.keys(c.states) : [];
                if (c.type === 'featureState' && keys.length > (c.replace ? 0 : 1)) {
                    if (c.replace) this.deliver({...c, states: {}});
                    for (const k of keys) this.deliver({...c, states: {[k]: c.states[k]}, replace: false});
                } else {
                    const state = c.type === 'featureState' && c.states[keys[0]];
                    if (state) { if (this.uncopied.has(state)) return; this.uncopied.add(state); }
                    this.notCopied(c, e, error);
                }
            }
        }
    }
    private notCopied(c: Command, e: unknown, cause: unknown) {
        // (Data that did not go gets no `geojsonDone`: the source must not wait for it.)
        if (c.type === 'geojson') this.geoBusy.delete(c.source);
        this.fire('error', {error: new Error(`[map-jr-gl] E242 The map could not copy data to its workers (${(e as Error).message}). Pass plain objects (toRaw() in Vue).`, {cause})});
    }

    protected seen?: {lat: number; zoom: number; bearing: number; pitch: number; roll: number};
    /**
     * The last pointer move of a drag pan whose `drag` event has not fired. As in MapLibre GL JS, `drag` fires after the
     * `move` of the frame that applies the move, once for the moves of one frame (or at the release).
     */
    private dragMove?: PointerEvent;
    /** The `seq` of the `pan` of `dragMove`: an older camera report fires `move` without it (#2157). */
    private dragSeq = 0;
    /**
     * A drag with one pointer (#38): the number of its first `pan`, the ground that the engine
     * grabbed (known from its first report), and the pointer positions that the page has placed (`x`, `y`, at the time
     * `t`), will place in the next frame (`next`) and has just received (`pend`). The page moves its own camera as the
     * engine does and places the HTML markers from it in the frame in which the worker draws the move. Placed from the
     * camera that the engine reports, they trailed the map by a frame. (The page does not grab the ground itself: its
     * camera can be behind the engine's, for example when a drag stops an `easeTo`.) With the main renderer only the number
     * and the ground are kept, for the camera of the page at the release (#3010).
     */
    private held: {from: number; at?: [number, number]; start?: [number, number]; x?: number; y?: number; t: number; pend?: [number, number]; next?: [number, number]; loop?: boolean} | null = null;
    /** @internal What places the HTML markers and popups of this map (see `held`). */
    readonly overlays = new Set<() => void>();
    private htmlMove?: Promise<unknown>;
    /**
     * @internal An HTML marker or popup was added to the map. With `renderer: 'auto'`, a map that draws in a worker moves
     * to this thread, as for a custom layer: there the elements move in the same frame as the map, and from the worker
     * they trailed it by a frame (#4960). A map that has one before its engine starts draws here from the start (see `mainOnly`).
     */
    overlaid() {
        if (this.askedWorker || this.renderer === 'main' || this.htmlMove) return;
        // (Before the engine starts, its chunk loads now, in parallel with the style, as for `renderer: 'main'`; #325.)
        if (!this.ready) loadMainEngine();
        this.htmlMove = this.toMainThread(true).catch(this.sourceFailed).finally(() => { this.htmlMove = undefined; });
    }
    /** The `idle` report of the worker that waited for the page to show its frame (see `onEngineEvent`). */
    private shown?: EngineEvent;
    /** The map has reported its first `idle`: a hidden page draws until then. */
    private settled = false;
    /** The last `pause` that the engine got. */
    private asleep = false;
    /** How many calls wait for `idle` or for an image: the map draws for them on a hidden page too. */
    private waits = 0;
    /**
     * Tells the engine whether it draws new data: not while the page is hidden and no call waits for the frame (#4915). A map
     * whose container is in another window (`window.open`, Document Picture-in-Picture) is never paused: that window can be
     * in view while this page is hidden. `post` asks again while the engine is paused, because the container can move there later.
     */
    private pause() {
        const on = document.hidden && this.settled && !this.waits && this.container.ownerDocument === document;
        if (on !== this.asleep && !this.removed) this.post({type: 'pause', on: this.asleep = on});
    }
    /** The page was hidden or shown. The loops stop on a hidden page also while a call waits for `idle`, which does not wait for them. */
    private visibility = () => { this.pause(); if (this.animations && !this.removed) this.sendAnimations(); };
    /** @internal A call that waits for `idle` starts (1) or ends (-1); see `waits`. */
    _wait(n: number) { this.waits += n; this.pause(); }
    /** The size of the drawing buffer after the last resize, as the engine reports it, and the time until which an `idle` waits for the canvas to have it (see `onEngineEvent`). */
    private buffer?: [number, number, number];
    /**
     * In WebKit the first task that reads the canvas of a worker after a frame came, with `drawImage`, `toDataURL` or
     * `createImageBitmap`, reads blank pixels, and each later task reads the frame (#965). This read is that first one.
     * The page makes it at the engine's first frame and when an `idle` report comes, in tasks before the page fires `idle`.
     */
    private firstRead() {
        if (this.renderer === 'worker' && navigator.vendor.startsWith('Apple')) try { new OffscreenCanvas(1, 1).getContext('2d')!.drawImage(this.canvas, 0, 0); } catch { /* (nothing to read yet) */ }
    }
    /** The compat entry holds `idle` while a custom layer has not started: its first frame is not drawn yet (#2134), and until a wheel zoom ends (#5064). */
    protected holdIdle(_e: EngineEvent) { return false; }
    /** Whether a style or a source is on its way to the engine, data of a URL still loads, or a part of the map has not started: the report `e` is not about the whole map. */
    private unsettled(e: EngineEvent) { return this.restyled !== this.restyles || this.resolved?.waiting || this.styleLoading || [...this.dataAborts.keys()].some(this.dataLoads) || this.holdIdle(e); }
    /** `loaded()` became true at a `render`, and the `idle` after it has not come: the camera can still move and a color can still change. */
    private unread = false;
    /** The last complete frame was reported before the canvas had its size (see `sized`). */
    private unsized = false;
    /** Whether the canvas has the size of the last `resize`. With an engine in a worker it takes that size when the frame arrives (#950). The wait ends after a second. */
    private sized() { const b = this.buffer, c = this.canvas; return this.renderer !== 'worker' || !b || c.width === b[0] && c.height === b[1] || performance.now() >= b[2]; }
    /** Whether the zoom of the report `e` is a change that fires the events of the zoom. (The compat entry leaves out the one of a drag on the globe, #6060.) */
    protected zoomed(e: {lat: number; zoom: number}, was: {lat: number; zoom: number}) { return e.zoom !== was.zoom; }
    /** @internal */
    protected onEngineEvent(e: EngineEvent) {
        if (__DEV__ && e.type !== 'camera' && e.type !== 'heights' && e.type !== 'result') this.note('engine: ' + e.type, e.type === 'pong' ? e.n : e.type === 'idle' ? {seq: e.seq, expected: this.seq} : e.type === 'frame' ? {first: !this.drew} : e.type === 'error' ? e.message : undefined);
        // (Each message after `context` comes from an engine that has its context.)
        this.contextWait = e.type === 'context';
        if (e.type === 'camera') {
            if (e.tiles) this.uncover();
            this.drawnAll = !!e.tiles && e.seq === this.seq;
            // Compared with the last camera that the engine reported, not with `this.tr`: jumpTo writes `this.tr` in advance.
            const was = this.seen ?? this.tr, late = (e.seq ?? Infinity) <= this.axesEnded;
            const axes = ([['zoom', 'zooming', 'zoom'], ['bearing', 'rotating', 'rotate'], ['pitch', 'pitching', 'pitch'], ['roll', 'rolling', 'roll']] as const).map(([of, on, type]) => [!late && (of === 'zoom' ? this.zoomed(e, was) : e[of] !== was[of]), on, type] as const);
            this.seen = {lat: e.lat, zoom: e.zoom, bearing: e.bearing, pitch: e.pitch, roll: e.roll};
            if (e.seq !== undefined) this.wheelsTo(this.reported = e.seq, e.wheel);
            this.cameraAt = e.at;
            // (The engine can have moved before its first report, to a point that the camera follows.)
            const told = this.told ?? this.tr;
            if (this.atRest !== undefined && ((['lng', 'lat', 'zoom', 'bearing', 'pitch', 'roll'] as const).some(k => Math.abs(e[k] - told[k]) > 1e-9) || e.padding + '' !== told.padding + '')) this.atRest = undefined;
            this.told = e;
            // (A report from before the last jumpTo would move the camera back for a frame: the needle of the compass and
            // getBearing() stepped back during a fast drag of the compass with the worker renderer, #548.)
            if ((e.seq ?? this.jumped) >= this.jumped) Object.assign(this.tr, {lng: e.lng, lat: e.lat, zoom: e.zoom, bearing: e.bearing, pitch: e.pitch, roll: e.roll, elevation: e.elevation, padding: e.padding});
            // (With a jump in each frame every report of the worker is older than the last jump. Its height is still nearer to the
            // ground that is drawn than the height at the first jump, which `project` would keep, #5415.)
            else if (e.exaggeration > 0 && this.centreHeld == null) this.tr.elevation = e.elevation;
            // With 3D terrain, positions on this thread follow the ground too (clicks, project/unproject, DOM markers).
            const k = e.exaggeration;
            this.tr.groundRange = e.groundRange;
            this.tr.heightAt = k > 0 ? (mx, my, u = e.elevation / k, z?: number) => groundHeight(this.heights, mx, my, z ?? e.dem, 0, u) * k : undefined;
            // (During a drag the engine's report can be older than the last pointer move that the page has already applied.)
            const h = this.held;
            if (h && e.grab && e.grab[2] >= h.from) h.at = [e.grab[0], e.grab[1]];
            if (h?.at && h.x !== undefined && !this.tr.heightAt && !this.tr.globeness && performance.now() - h.t < 100) this.tr.setLocationAt(h.at[0], h.at[1], h.x, h.y!);
            // (A move that only follows a live point keeps the map loaded and idle, #1870.)
            this._followMoving = !!e.follow;
            // (As in MapLibre GL JS, a camera that needs no new tile keeps `loaded()` true: after only jumps and new data since the last `idle`, the report of the frame says so, #4431.)
            if (!e.follow) { if (!this.onlyJumps || !e.tiles) this.tilesLoaded = false; else if ((e.seq ?? 0) >= this.dataSeq) this.tilesLoaded = true; }
            this.jumpEnd();
            // After a drag is released with inertia, the last drag frame can report "not moving" before the inertia's
            // first frame arrives. Movement has not ended until the inertia has been seen to start and then stop.
            if (e.moving) this.awaitingInertia = false;
            this.engineMoving = !!e.moving;
            const still = this.atRest !== undefined && !e.moving && !this.moving && !this.eased && Math.max(this.jumped, this.inputSeq) <= this.atRest;
            this.atRest = undefined;
            if (!still && this.loud(e)) {
                // (An ease during a drag that goes on after the release continues the movement: the release has fired the `moveend` of the drag, #2469.)
                // (The movement and its axes begin before their start events: a listener that calls `stop()` ends them, #5922.)
                const starts = !this.moving && !this.easedDuringDrag;
                this.moving = true;
                if (starts) this.fire('movestart');
                // (As in MapLibre GL JS, the start of each axis comes before the first `move`, #2601.)
                for (const [moves, on, type] of axes) if (moves && !this[on]) { this[on] = true; this.fire(type + 'start'); }
                this.fire('move');
                if (this.dragMove && (e.seq ?? this.dragSeq) >= this.dragSeq) { const ev = this.dragMove; this.dragMove = undefined; this.fire('drag', {originalEvent: ev}); }
                for (const [moves, on, type] of axes) if (moves) { this[on] = true; this.fire(type); }
            // (After a movement that ended before this report, over 3D terrain: the center has come to the ground, #6077.)
            } else if (!still && told.elevation !== e.elevation) for (const place of this.overlays) place();
            this.flushRelease();
            // (A rotate drag that pauses with the button down has not ended: MapLibre GL JS ends it once, at the release, #1873.)
            // (On the worker renderer the reports of a rotate drag can come after its release: the drag ends at the report
            // of its last turn, with one `moveend`, #2163.)
            if (this.easedDuringDrag && !e.moving && (e.seq ?? this.beganAt) >= this.beganAt) this.endEase();
            // (A report from before the animation that `easeTo` has sent, such as the one of a `jumpTo` just before it, does not end the movement: the animation has not started in the engine, #4327.)
            if (this.moving && !e.moving && (e.seq ?? this.beganAt) >= this.beganAt && (e.seq ?? Infinity) >= ((this.eased?.c as {seq?: number} | undefined)?.seq ?? 0) && !this.dragging && !this.awaitingInertia && !this.dragRotate.active && !this.turnPending()) this.rested();
        } else if (e.type === 'resource') {
            this.answer(e.url, e.kind).then(a => a, (err): RequestAnswer => ({error: String(err.message)})).then(a => this.post({type: 'resourceResult', id: e.id, ...a}, a.data ? [a.data] : undefined));
        } else if (e.type === 'wheelEnd') {
            this.wheelsTo(e.seq);
        } else if (e.type === 'contextlost') {
            this.contextLost();
        } else if (e.type === 'hidden') {
            this.hidden = new Set(e.layers);
        } else if (e.type === 'geojsonDone') {
            this.geoBusy.delete(e.source);
            if (this.geoPending.has(e.source) && this.restyled === this.restyles) this.sendGeo();
        } else if (e.type === 'pong') {
            this.pong = e.n;
            if (e.hold) this.holdSeen = true;
        } else if (e.type === 'beforeFrame') {
            // (For the images with `render()` of the compat entry, #2128. A throw goes to `error` after the frame, which must
            // not stop, #2278. The pixels are sent at once, so that the main renderer draws them in this frame.)
            if (!this.removed) {
                try { this.beforeFrame?.(e.images); } catch (error) { queueMicrotask(() => this.fire('error', {error})); }
                this.fromRender = true;
                try { this.sendUpdates(); } finally { this.fromRender = false; }
            }
        } else if (e.type === 'frame') {
            if (!this.drew) { this.firstRead(); setTimeout(() => engineChange().catch(() => {})); } // (after the picture is on the screen)
            this.drew = true; // (an engine reports its first frame also when the page did not ask for frames)
            this.jumpEnd(e.seq >= this.jumpSeq);
            // (As in MapLibre GL JS, `loaded()` is true in the `render` of a frame that has everything, and not only at `idle`: a page waits for it there, #6095.)
            if (e.whole && !this.tilesLoaded && this.isLoaded && !this.unsettled(e) && e.seq >= Math.max(this.nonJumpSeq, this.geoSeq) && !this.geoPending.size && !this.awaitsImages() && !(this.unsized = !this.sized())) this.tilesLoaded = this.unread = true;
            this.fire('render');
            // (The engine worker sends the next `frame` after this answer, #4063: see `emit` in worker.ts. The answer is the time
            // of the page, so that the worker knows how fast the page answers, #4621.)
            this.workers[0]?.postMessage(Date.now());
        } else if (e.type === 'source') {
            if (!e.loaded) { this.loadedSources.delete(e.source); this._sourcesChanged?.(); }
            else if (e.v === this.sourceRules.get(e.source)?.v && !this.dataLoads(e.source)) { // (or the report is about the data before, #6127)
                this.loadedSources.add(e.source);
                this._sourcesChanged?.();
                this.loadedEvents(e.source);
            }
        } else if (e.type === 'icons') {
            this.spriteNames = e.names;
        } else if (e.type === 'places') {
            this.onPlaces?.(e.pins);
        } else if (e.type === 'followEnd') {
            // (The event names the point whose follow ended. A follow that a newer one replaced was told by `_follow` already, #4364.)
            const f = this.followed;
            if (f && f.source === e.source && f.id === e.id) { this.followed = undefined; this.fire('_followend', {follow: f}); }
        } else if (e.type === 'idle') {
            this.uncover();
            if (e.seq === this.seq && !e.part) this.drawnAll = true;
            // (The engine has run every command up to e.seq: a turn that left the camera as it was gets no camera report.)
            if (e.seq > this.reported) this.reported = e.seq;
            this.wheelsTo(e.seq);
            // (A report from before the last command: the engine sends another after that command.)
            // (While a style of `setStyle` loads, the map is not idle: its `idle` comes after that style; #1167.)
            // (`part`: the engine has newer data than it draws. That can be enough for `load`, and is not for `idle`.)
            const part = !this.isLoaded && (e.part || e.seq < this.geoSeq);
            if ((e.part || e.seq !== this.seq) && (this.isLoaded || e.seq < this.nonJumpSeq) || this.unsettled(e)) return;
            // (Images are part of the picture. With slow frames, `idle` fired after each of them. This line holds `load` and
            // `idle`; the map does not wait for the file of an image that has a URL.)
            if (this.holdsForImages(e) || part && this.dataLate(e.seq)) return;
            // An engine in a worker sends `idle` in a task after the one that sent its frame to the page (see `frame` in
            // engine.ts; #555). The page does not wait for its own next frame: those frames can come 100 to 1,500 ms late
            // (WebGL in software on a loaded machine), and a timer of 100 ms then fired `idle` (#3901). The canvas of the page
            // takes the size of a resized frame only when that frame arrives, which can be several frames after the resize
            // (#950): `idle` waits until the canvas has the size of the drawing buffer after the last resize, until a second
            // after that resize, and checks it in each frame of the page and with a timer, as a hidden page runs no frames.
            // (The engine reports that size: the browser clamps a large canvas.)
            if (this.renderer === 'worker' && this.shown !== e) {
                if (!this.tilesLoaded || this.unread) this.firstRead();
                let done = false;
                const go = () => {
                    if (done || this.removed) { done = true; return; }
                    if (!this.sized()) return;
                    this.buffer = undefined; // (the size has arrived, or will not: later reports do not wait for it)
                    done = true; this.shown = e; this.onEngineEvent(e);
                };
                const frame = () => { go(); if (!done) requestAnimationFrame(frame); }, timer = () => { go(); if (!done) setTimeout(timer, 100); };
                go(); if (!done) { requestAnimationFrame(frame); setTimeout(timer, 100); }
                return;
            }
            // (The only frame of a new size was reported before the canvas had that size: one more frame has both, for a page that waits in `render`.
            // It comes once the size rests, and not between the steps of a page that changes the size in each frame, #4173.)
            if (this.unsized) { const at = this.seq; setTimeout(() => { if (at === this.seq && !this.removed) { this.unsized = false; this.post({type: 'repaint'}); } }, 50); return; }
            this.tilesLoaded = this._shows = true; this.unread = false; this.dataSeq = 0; if (!part) this.lastIdle = e; this.jumpEnd();
            const before = this.seq;
            // The data of each source is complete now. As in MapLibre, `sourcedata` and `data` tell listeners so, and
            // they come before the first `load`, as MapLibre fires `load` once every source has loaded (#4774).
            {
                for (const sourceId of Object.keys(this.rawStyle?.sources ?? {})) this.loadedSources.add(sourceId);
                this._sourcesChanged?.();
                for (const sourceId of Object.keys(this.rawStyle?.sources ?? {})) this.loadedEvents(sourceId);
            }
            if (this.removed) return;
            if (!this.isLoaded) {
                this.isLoaded = true; this.geoSets = undefined;
                for (const el of this.container.querySelectorAll('[data-map-jr-ssr]')) el.remove();
                this.canvas.style.visibility = '';
                this.fire('load');
                // A listener (of `sourcedata` or `load`) that changed the style or the camera made this report old: wait for the next one.
                // (Not the jumps of the page since the report came: the engine sends no second first `idle` while the camera jumps, #4543.)
                if (before !== this.seq || this.restyled !== this.restyles || this.resolved?.waiting) return;
                // (Newer data is on its way: `idle` comes once the map draws it, and `loaded()` is false until then, #5698.)
                if (part) { this.tilesLoaded = false; this.onlyJumps = true; this.dataSeq = this.geoPending.size ? Infinity : this.seq; return; }
            }
            // (As in MapLibre GL JS, a video that plays, or a canvas source that plays, keeps the map from `idle`. A pause sends a frame, and then `idle` fires.)
            if (this.queryStale.size) { this.queryStale.clear(); this.staleCleared(); }
            if (!this.videos || !this.videos.playing()) { this.endImageWait(); this.fire('idle'); }
            this.settled = true; this.pause();
        } else if (e.type === 'heights') {
            if (e.grid) this.heights.set(e.key, e.grid); else this.heights.delete(e.key);
            heightsChanged(this.heights);
            if (this.tr.heightAt && !this.moving) this.fire('move'); // overlays re-position onto the newly known ground (while moving, every frame does this anyway)
        } else if (e.type === 'tileLoaded') {
            // (A source id can hold "|" and "/"; the part after the last "|" is z/x/y.)
            const cut = e.key.lastIndexOf('|'), source = e.key.slice(0, cut), [z, x, y] = e.key.slice(cut + 1).split('/');
            if (!this.removed && this.rawStyle?.sources[source]) this.tileLoaded(source, +z, +x, +y);
        } else if (e.type === 'tile') {
            this.fire('tile', e); // (for the benchmark page, after `_tileReport`; #360)
        } else if (e.type === 'stats') {
            this.fire('stats', {fps: e.fps, frameMs: e.frameMs, labels: e.labels});
        } else if (e.type === 'resized') {
            this.buffer = [...e.buffer, performance.now() + 1000];
            if (this.fitBuffer(e)) return;
            if (!this.fireResize) this.fire('resize');
        } else if (e.type === 'result') {
            const p = this.pending.get(e.id);
            this.pending.delete(e.id);
            if (e.error) p?.reject(withCode(new Error(e.error))); else p?.resolve(e.value);
        } else if (e.type === 'imagemissing') {
            // A name that the engine asked for under an earlier style, or while a new style is on its way, is not asked for again: the new style asks for its own names (#3290).
            if (e.turn !== this.engineTurn || this.reloadPending) return;
            // A variant of an SVG template: the name has the values of the slots (see `buildTile`).
            // (Such a name is not a name of the style: the page hears nothing of it, also when the template is gone.)
            const [image, ...values] = e.name.split(VARIANT), template = this.templates.get(image), given = this.givenAgain.get(e.name);
            // (After a restart the engine has this image, or it is on its way. The resolver is asked only when it fails.)
            if (given) { given.catch(() => { if (!this.removed) this.onEngineEvent(e); }); return; }
            if (template || values.length) { if (template && values.length) this.addVariant(e.name, image, template, values); return; }
            // Give the resolver the first chance to supply the image; the event is for anything it leaves unresolved.
            // (A later name of a `coalesce` (`later`) fires no event: the resolvers of the entries give only an image of the style for it.)
            const question = {};
            if (!e.later && this.asksPage()) this.questions.add(question);
            Promise.resolve(this.imageResolver?.(e.name, e.later)).catch(error => this.fire('error', {error})).then((answer: unknown) => {
                if (!e.later && answer !== 'map-jr:asked-again' && answer !== 'map-jr:old-style' && !this.imageNames.has(e.name)) this.fire('styleimagemissing', {id: e.name});
            }).finally(() => { if (this.questions.delete(question)) this.idleAgain(); });
        }
        else if (e.type === 'error' && e.flat) { flats.delete(e.flat); this.projectionWarned.add('name'); void this.globeReady(); this.restyle(false); this.fire('error', {error: new Error(e.message)}); }
        // (The worker runs a moment longer than the map: an error that it sent before `remove` finds no listener, and is not logged.)
        else if (e.type === 'error' && !this.removed) {
            if (e.message.includes('E31846')) this.partFailed = true;
            const error = Object.assign(new Error(e.message), e.status == null ? {} : {status: e.status, url: e.url});
            if (e.glyphs) this.glyphsFailed(error); else this.fire('error', {error, ...e.source && {sourceId: e.source}});
        }
    }
    /** A glyph file did not load (once for each file): the main entry fires `error`, and the compat entry warns (#2951). */
    protected glyphsFailed(error: Error) { this.fire('error', {error}); }

    // ---- events ----
    /**
     * Adds a listener for an event; `on(type, layerId, listener)` hears `click`, `mousemove`, `mouseenter` and
     * `mouseleave` over the features of a style layer. The event then has the features as `e.features`.
     * (The type of the result is `unknown`: the compat entry returns a `Subscription` instead of the map, #675.)
     */
    on(type: string, a: string | string[] | Listener, b?: Listener): unknown {
        const layers = this.layerArg(type, a, b);
        if (layers) this.layerListeners.push({type, layers, fn: b!});
        // (A function that is added twice for a type is called once, as in MapLibre GL JS, #5484. For layers it is called twice, as there.)
        else { const list = this.listeners[type] ??= []; if (!list.includes(a as Listener)) list.push(a as Listener); }
        // The engine reports each frame only when a listener wants the `render` event: most pages do not.
        if (type === 'render' && !this.wantsFrames) { this.wantsFrames = true; this.post({type: 'frames', on: true}); }
        return this;
    }
    off(type: string, a: string | string[] | Listener, b?: Listener) {
        const layers = typeof a === 'string' ? [a] : Array.isArray(a) ? a : null;
        // As in MapLibre GL JS: the first listener with the same ids (in any order) and function goes, and only that one.
        if (layers) { const i = this.layerListeners.findIndex(l => l.type === type && (l.fn === b || l.fn.of === b) && l.layers.length === layers.length && l.layers.every(id => layers.includes(id))); if (i >= 0) this.layerListeners.splice(i, 1); }
        else this.listeners[type] = (this.listeners[type] ?? []).filter(f => f !== a && f.of !== a);
        // (Without a listener the engine stops reporting frames, and the page stops answering each one, #4617.)
        if (type === 'render' && this.wantsFrames && !this.listeners.render?.length) { this.wantsFrames = false; this.post({type: 'frames', on: false}); }
        return this;
    }
    /** The layer ids of `on(type, layerIds, listener)` (one id or an array, as in MapLibre GL JS), or null for `on(type, listener)`. */
    private layerArg(type: string, a: unknown, b: unknown): string[] | null {
        const layers = typeof a === 'string' ? [a] : Array.isArray(a) && a.every(id => typeof id === 'string') ? a.slice() : null;
        if (layers ? typeof b !== 'function' : typeof a !== 'function') throw new TypeError(layers ? `[map-jr-gl] E278 on("${type}"): the listener after the layer id is not a function.` : `[map-jr-gl] E10278 on("${type}"): the second argument is neither a layer id, an array of layer ids nor a listener.`);
        return layers;
    }
    private wantsFrames = false;

    // ---- requests ----
    protected transformRequest: RequestTransform | null = null;
    /** Sets or removes the function that changes each request (for example, to add a header). */
    setTransformRequest(fn: RequestTransform | null) { this.transformRequest = fn; this.sendRequestRules(); return this; }
    /** Tells the engine which requests need a question to this thread. */
    private sendRequestRules = () => {
        const rules = this.requestRules();
        // (Nothing is sent to a map that has never had a rule: most maps have none.)
        if (rules.transform || rules.protocols.length || this.rulesSent) { this.rulesSent = true; this.post({type: 'requests', rules}); }
    };
    private rulesSent = false;
    private requestRules = () => ({transform: !!this.transformRequest, protocols: [...protocols.keys()]});
    /** What to do with one request: the transform first, then a custom protocol if the URL has one. */
    private async answer(url: string, kind: string, signal?: AbortSignal | null): Promise<RequestAnswer> {
        // (`RasterTile` is the kind of a `raster` or `raster-dem` tile on the way to this function only.)
        const image = kind === 'RasterTile' || kind === 'Image' || kind === 'SpriteImage';
        if (kind === 'RasterTile') kind = 'Tile';
        const t = this.transformRequest?.(url, kind as ResourceType), to = t?.url ?? url, protocol = protocols.get(to.slice(0, to.indexOf(':')));
        if (!protocol) return {url: to, headers: t?.headers, credentials: t?.credentials, referrerPolicy: t?.referrerPolicy};
        // The protocol's controller is aborted when the request is no longer wanted: a request of this thread has a `signal` for that, and
        // can go on after the map, for another map with the same source object (#5746). One that the engine asks for ends with the map.
        const ac = new AbortController(), stop = () => ac.abort();
        if (signal ? signal.aborted : this.removed) stop();
        if (signal) signal.addEventListener('abort', stop); else this.protocolAborts.add(ac);
        try {
            // An image tile, an image (`loadImage`, `addImage` by URL, an image source) and a sprite image have the type
            // `image` and the `accept` header of MapLibre GL JS (#603, #651). The protocol can answer with the bytes of the
            // file or with a decoded image, which is copied as bytes are: the copy can go to another thread. A vector tile,
            // a glyph range and a font file have the type `arrayBuffer`, as in MapLibre GL JS (#1675).
            // An answer without data (`{data: null}`) is an empty file, except for JSON (#5488).
            const type = image ? 'image' : kind === 'Tile' || kind === 'Glyphs' || kind === 'Font' ? 'arrayBuffer' : 'json';
            const {data} = await protocol({url: to, type, headers: image ? {...t?.headers, accept: 'image/webp,*/*'} : t?.headers}, ac);
            const out = image && (data instanceof ImageBitmap || data instanceof HTMLImageElement) ? await createImageBitmap(data) : toBytes(type === 'json' ? data : data ?? '');
            if (ac.signal.aborted) { (out as Partial<ImageBitmap>).close?.(); throw new Error(`[map-jr-gl] E24 the request to ${to} was aborted.`); }
            return {data: out};
        } finally { this.protocolAborts.delete(ac); signal?.removeEventListener('abort', stop); }
    }
    /** The controllers of the protocol requests of the engine that run: `remove()` aborts them. */
    private protocolAborts = new Set<AbortController>();
    /** `remove()` aborts it, and the requests of the map for its style, its sources and its sprite end (#5742). */
    private gone = new AbortController();
    /** A `fetch` for requests that this thread makes itself (the style, its sources, GeoJSON data), with the timeout of `withTimeout`. The signal `gone` ends them with the map: a request whose promise the page has, as that of `loadImage`, goes on. */
    protected fetchAs = (kind: string, gone?: AbortSignal) => withTimeout(fetchWith(() => ({transform: !!this.transformRequest, protocols: [...protocols.keys()]}), (url, k, signal) => this.answer(url, k, signal), kind), undefined, gone);
    /** (For the control `styles()`, which loads the styles of its pictures as the map loads its style.) @internal */
    _fetch = (kind: string) => this.fetchAs(kind);
    protected layerListeners: {type: string; layers: string[]; fn: Listener}[] = [];
    /** The `mouseenter` and `mouseleave` listeners whose layers are under the pointer. */
    private hovered = new WeakSet<object>();
    private hoverBusy = false;
    /** The last mousemove that came while a hover query ran: it runs when that query has answered, so that the pointer's last position counts. */
    private hoverNext?: Record<string, unknown>;
    /** Counts the times that the pointer left the canvas: a hover query sent before the last time fires nothing. */
    private leftCount = 0;

    private async dispatchLayerEvents(kind: 'click' | 'mousemove', data: Record<string, unknown>) {
        const moves = kind === 'mousemove';
        const wanted = moves ? ['mousemove', 'mouseenter', 'mouseleave'] : ['click'];
        const listening = this.layerListeners.filter(l => wanted.includes(l.type)), layers = [...new Set(listening.flatMap(l => l.layers))];
        if (!layers.length) return;
        if (moves && this.hoverBusy) { this.hoverNext = data; return; }
        this.hoverBusy = moves;
        const left = this.leftCount;
        try {
            // One query for all the layers that have listeners. The features have the form of queryRenderedFeatures.
            const found = await this.queryLayers(data.point as {x: number; y: number}, {layers});
            // (The pointer left the canvas while the query ran: its layers were left, and are not entered again; #3670.)
            if (moves && left !== this.leftCount) return;
            // A listener hears the features of any of its layers (as in MapLibre GL JS, which takes an array of ids too).
            for (const l of listening) {
                if (!this.layerListeners.includes(l)) continue; // (removed by a listener before it)
                const features = found.filter(f => l.layers.includes((f.layer as {id: string}).id)), hit = features.length > 0, {type} = l;
                if (/^mouse[el]/.test(type)) { // (`mouseenter` and `mouseleave`)
                    if (hit === this.hovered.has(l)) continue;
                    if (hit) this.hovered.add(l); else this.hovered.delete(l);
                    if (hit !== (type === 'mouseenter')) continue;
                } else if (!hit) continue;
                l.fn({type, target: this, ...data, features});
            }
        } finally {
            if (moves) {
                const next = this.hoverNext;
                this.hoverBusy = false; this.hoverNext = undefined;
                if (next) await this.dispatchLayerEvents(kind, next);
            }
        }
    }
    once(type: string, fn: Listener) {
        const wrap: Listener = e => { this.off(type, wrap); fn(e); };
        wrap.of = fn;
        if (this.listeners[type]?.some(l => l.of === fn)) return this;
        // (Not `return this.on(…)`: the `on` of the compat entry returns a `Subscription`.)
        this.on(type, wrap);
        return this;
    }
    /** Only in this library: sets the CSS cursor over the map, such as `'pointer'` over something that the user can click. `''` restores the default. */
    setCursor(cursor: string) { this.canvas.style.cursor = cursor; return this; }
    /** @internal Set by the main API: the features of `interactiveLayers` under a point, or nothing when there are none to ask for. */
    pressFeatures?: (point: {x: number; y: number}) => Promise<RenderedFeature[]> | undefined;
    /** @internal Set by the main API: calls the listeners of a press (`call`) when the features under it are known (`pressed` of host-map.ts). */
    whenPressed?: (data: Record<string, unknown>, call: (extra?: object) => void) => void | PromiseLike<unknown>;
    /**
     * Calls the listeners of the event `type` with `data` as the event, as in MapLibre GL JS. Controls and plugins use it for their own events.
     * (A subclass that sends an event later returns a promise for that moment: the default action of the map waits for it.)
     */
    fire(type: string, data: Record<string, unknown> = {}): void | PromiseLike<unknown> {
        const list = this.listeners[type];
        if (type === 'error' && data.error instanceof Error) withCode(data.error);
        if (type === 'error' && !list?.length) logError(data.error);
        // The listeners of `once` come after the others, also those that one of the others has just added, as in MapLibre GL JS (#5484).
        // A listener that throws does not stop the listeners after it: its error is an `error` event.
        const call = (extra?: object) => { for (const once of [false, true]) for (const fn of [...(once ? this.listeners[type] : list) ?? []]) if (!!fn.of === once) try { fn(Object.defineProperties({type, target: this}, {...Object.getOwnPropertyDescriptors(data), ...extra && Object.getOwnPropertyDescriptors(extra)})); } catch (error) { if (type === 'error') logError(error); else this.fire('error', {error}); } };
        const press = list?.length && data.point && (type === 'mousedown' || type === 'touchstart') ? this.whenPressed : undefined;
        if (press) return press.call(this, data, call);
        call();
        // (A query that the removal of the map or the loss of the context rejects is not an error of the map.)
        if ((type === 'click' || type === 'mousemove') && data.point) this.dispatchLayerEvents(type, data).catch(error => this.removed || this.restarting || this.fire('error', {error}));
        // As in MapLibre GL JS, the pointer that leaves the canvas leaves the layers that it was over.
        if (type === 'mouseout') {
            this.leftCount++; this.hoverNext = undefined;
            // (Only the listeners of `mouseenter` and `mouseleave` are in `hovered`.)
            for (const l of [...this.layerListeners]) if (this.hovered.delete(l) && l.type === 'mouseleave') l.fn({type: 'mouseleave', target: this, ...data, features: []});
        }
    }

    // ---- camera ----
    /** Returns the map center. */
    getCenter() { return lngLat(this.tr.lng, this.tr.lat); }
    /** Returns the zoom level. */
    getZoom() { return this.tr.zoom; }
    /** Returns the bearing in degrees clockwise from north. */
    getBearing() { return this.tr.bearing; }
    /** Returns the pitch in degrees from straight down. */
    getPitch() { return this.tr.pitch; }
    /** Returns the roll in degrees: the turn of the camera about its line of sight. */
    getRoll() { return this.tr.roll; }
    /** Returns the smallest zoom level that the user can reach. */
    getMinZoom() { return this.tr.minZoom; }
    /** Returns the largest zoom level that the user can reach. */
    getMaxZoom() { return this.tr.maxZoom; }
    /** Returns the element that holds the map. */
    getContainer() { return this.container; }
    /** Returns the canvas that the map draws on. */
    getCanvas() { return this.canvas; }
    /**
     * Only in this library: returns a promise of the map as an image. It waits until the map is idle, draws one frame and gives the canvas of that frame as a Blob
     * (`type` and `quality` as in `HTMLCanvasElement.toBlob`; the default is PNG). With a size, a hidden map draws the image (shot.ts). It works with both renderers: the
     * drawing buffer of the main renderer can be cleared after each frame, so the image is taken in the same task as the frame.
     */
    toBlob(o?: MapImageOptions): Promise<Blob> {
        const {type = 'image/png', quality} = o ??= {};
        this._wait(1);
        // (Also for a string, the form of the arguments before one object: the message for it is there.)
        if (typeof o == 'string' || (o.width ?? o.height ?? o.pixelRatio) != null) {
            // (The state at the call, also when the map changes while the file loads. A map whose style is on its way has it later.)
            const view = this.rawStyle && {...this.tr}, now = this.isLoaded && !this.styleLoading && !this.newStyle && !this.removed ? this._now() : undefined;
            return import('./shot.ts').then(m => m.shoot(this, o, view, now)).finally(() => this._wait(-1));
        }
        return new Promise<Blob>((resolve, reject) => {
            const gone = () => reject(new Error('[map-jr-gl] E10044 toBlob(): the map was removed before its image was taken.'));
            const shoot = () => {
                if (this.removed) return gone();
                // (The engine in a worker takes the image itself: WebKit gives blank pixels for the canvas of the page; #965.)
                if (this.renderer === 'worker') { this.off('remove', gone); return void this.ask<Blob>(id => ({type: 'snapshot', id, mime: type, quality})).then(resolve, e => this.removed ? gone() : reject(e)); }
                this.once('render', () => {
                    this.off('remove', gone);
                    this.canvas.toBlob(b => b ? resolve(b) : reject(new Error('[map-jr-gl] E20044 toBlob(): the browser could not encode the image as ' + type + '.')), type, quality);
                });
                this.triggerRepaint();
            };
            if (this.removed) return gone();
            this.once('remove', gone);
            // (A video or canvas source that plays keeps the map from `idle`: the image then shows the frame of the moment,
            // also when the source starts to play while the image waits.)
            const playing = () => !!this.videos && this.videos.playing();
            const images = this.awaitsImages();
            if (this.loaded() && !this.unread && !images || playing()) return shoot();
            const done = () => {
                this.off('idle', done); this.off('render', check);
                // (After the other listeners of this `idle`: the repaint of `shoot` makes `loaded()` false; #1454.)
                queueMicrotask(shoot);
            }, check = () => { if (playing()) done(); };
            this.on('idle', done); this.on('render', check);
            if (images && this.loaded()) this.triggerRepaint(); // (the engine has nothing to do while the image loads: this brings the `idle` that waits for it, #5570)
        }).finally(() => this._wait(-1));
    }
    /** @internal For shot.ts: the style, and what calls have set, as copies that a later change of the map does not reach. */
    _now() {
        this.sendUpdates();
        const {layers, sources, ...style} = this.rawStyle!, shows = this._shows, own: Record<string, any> = Object.create(null);
        for (const id in sources) { own[id] = {...sources[id]}; if (fromApp.has(sources[id])) fromPage(own[id]); }
        // (The engine has the places of the live points, their trails and the times of the animations.)
        const moving = this.animations?.length || Object.keys(this.livePoints).length ? this.ask<Moving>(ask => ({type: 'live', source: '', data: 0, glide: 0, at: 0, ask})).catch(() => {}) : undefined;
        this._shows = shows;
        return {
            style: {...style, sources: own, layers: plain(layers.filter((l: any) => l && l.type !== 'custom'))}, custom: layers.some((l: any) => l?.type === 'custom'), base: this.styleBase, moving, options: this.options,
            // (A followed point in the air gives the center its height. An image that still loads comes after the one that it replaces.)
            set: [{...this.globalState}, plain(this.featureStates), {...this.livePoints}, this.animations, [...this.fontsAdded], this.centreHeld ?? (this.followed && this.tr.elevation || undefined), {...(this as any).lods}, [...this.imageInputs, ...this.imagesComing]] as const,
        };
    }
    /**
     * Returns `true` when the style and the tiles of the view are complete.
     */
    loaded() { return this.isLoaded && this.tilesLoaded && !this.jumpDirty && !this.styleLoading && this.restyled === this.restyles && !(this.videos && this.videos.playing()); }
    /** A `setStyle` whose style has not come yet. */
    private styleLoading = false;
    /** Whether the camera moves now, by the user or by a camera method. */
    isMoving() { return this.moving; }
    project(lngLat: LngLatLike) { const [x, y] = this.tr.project(...toLngLat(lngLat)); return {x, y}; }
    /** Converts a point of the screen, in CSS pixels from the top left corner of the map, to a position. */
    unproject(point: {x: number; y: number} | [number, number]) {
        const [x, y] = Array.isArray(point) ? point : [point.x, point.y];
        const [lng, lat] = this.tr.unproject(x, y, true);
        return lngLat(lng, lat);
    }
    /**
     * @internal The center after a pan by (x, y) pixels: on the plane of the center, as in MapLibre GL JS, and not on the ground behind a center in the air (#5339).
     * The old center is then (x, y) pixels from the middle of the view the other way, as there. (Above the horizon there is no such place:
     * the pan stops at the farthest ground, and MapLibre GL JS goes the wrong way.)
     */
    protected beside(x: number, y: number) {
        const tr = this.tr;
        // (On the globe, as there, the turn that puts the old center at that point, and at the edge of the map at the farthest. The place at the other side differs, #6078.)
        if (tr.globeness) { const to = Object.assign(new Transform(), tr); to.setLocationAt(tr.lng, tr.lat, clamp(tr.cx - x, 0, tr.width), clamp(tr.cy - y, 0, tr.height)); return lngLat(to.lng, to.lat); }
        const [mx, my] = tr.screenToMerc(tr.cx - x, tr.cy - y, 0), [lng, lat] = tr.toLngLat(2 * tr.mx - mx, 2 * tr.my - my);
        return lngLat(lng, lat);
    }
    /**
     * Only in this library: whether 3D terrain or the far side of the globe hides a position. It is `false` on a Mercator map without
     * 3D terrain, and for a position whose elevation tile has not arrived.
     */
    isLocationOccluded(lngLat: LngLatLike) {
        // (A position of unknown height: a marker in front of a ridge took the covered opacity while the tiles came, #4386.)
        const [lng, lat] = toLngLat(lngLat), tr = this.tr, x = tr.proj.x(lng, lat), y = tr.proj.y(lng, lat);
        return tr.globeness ? tr.globe!.hidden(tr, mercX(lng), mercY(lat)) : tr.occluded(x, y, tr.heightAt?.(x, y, NaN));
    }
    /** Returns the smallest box that contains the visible map. */
    getBounds() {
        // (On the globe: the edges of the screen and of the globe, and a pole in view; see `bounds` in globe.ts.)
        if (this.tr.globeness) return boundsOf(this.tr.globe!.bounds(this.tr));
        // With 3D terrain, as in MapLibre GL JS: the top edge moves down to the horizon, and the corners are taken on the
        // plane of the map center, so that the far ground at the top of the screen is in the box (#898).
        const tr = this.tr, {width: w, height: h} = tr, top = tr.heightAt ? Math.max(0, h / 2 - tr.horizon()) : 0;
        const pts = [[0, top], [w, top], [0, h], [w, h]].map(([x, y]) => {
            if (!tr.heightAt) return tr.unproject(x, y);
            const [mx, my] = tr.screenToMerc(x, y, tr.flatZ, true);
            return tr.toLngLat(mx, my);
        });
        return boundsOf([Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))]);
    }
    jumpTo(o: CameraInput) {
        // Applied locally as well, so reads immediately after a write are correct even when the engine is in a worker.
        const padding = o.padding === undefined ? undefined : paddingOf(o.padding);
        if (this.onward) return this.onward({padding});
        if (padding ?? this.inset) this.tr.padding = padding ?? this.inset!;
        this.inset = undefined;
        this.tr.set(o.center, o.zoom, o.bearing, o.pitch, o.roll);
        // `elevation` gives the center its height, as `setCenterElevation` does (MapLibre GL JS applies it after the jump).
        const elevation = this.heldFrom(o.elevation);
        this.eased = undefined;
        this.uncoverSoon(); // (a jump while the new engine starts is its first camera, with no `movestart`)
        this.post({type: 'jump', center: o.center && toLngLat(o.center), zoom: o.zoom, bearing: o.bearing, pitch: o.pitch, roll: o.roll, padding, elevation, tell: this._tell || undefined, ...this.dragging && {gesture: true}});
        this.jumped = this.seq;
        // (A drag goes on from the new camera, as in MapLibre GL JS: the ground that it held before does not put the camera back, #2140.)
        this.held = null;
        return this;
    }
    /** @internal True during `moveTo` of the main API: a jump to the view that the map has fires the events of a move too, as in MapLibre GL JS. */
    _tell = false;
    /** Set while the host applies a change of `padding` or `centerElevation` during a move, which goes on (`during` of host-map.ts, #5339): it sends the change. */
    protected onward?: (o: {padding?: [number, number, number, number]; elevation?: number | null}) => this;
    /** The last padding that the host sent during a move: `tr.padding` goes to it with the move. */
    private inset?: [number, number, number, number];
    /** @internal `view` gives the end of the animation that was sent last: a new padding calls it again, because the zoom of a fit depends on the padding. */
    _ends(view: () => {center?: LngLatLike; zoom?: number}) { if (this.eased) this.eased.view = view; }
    /**
     * `aroundPoint` ([x, y], CSS pixels) keeps the place under that point where it is (the compat entry turns its option `around`, a position, into it). `offset` ([x, y] or {x, y}, CSS pixels) puts `center` at that distance from the center of the view, as in
     * MapLibre GL JS. `easing` maps the time (0 to 1) to the progress (0 to 1); it is sampled into a table of 65
     * values, because a function cannot be sent to the engine's worker.
     */
    easeTo(o: CameraInput & {duration?: number; aroundPoint?: [number, number]; offset?: PointLike; easing?: EasingName | ((t: number) => number); /** @internal The zoom to add to the zoom that the engine has when the ease starts (`zoom` is then the page's estimate). */ zoomBy?: number}) {
        // (A move that ends a running move or gesture does not wait for its tiles, #4114; the engine also checks its animation.)
        const fly = this.flight, chase = this._chase, wait = this.moving || this.dragging ? 0 : this.preloadMs; this.flight = this._chase = this.preloadMs = undefined;
        const {zoom, bearing, pitch, roll} = o;
        let center = o.center, around = o.aroundPoint;
        const padding = o.padding === undefined ? undefined : paddingOf(o.padding);
        if (o.offset) {
            const [ox, oy] = Array.isArray(o.offset) ? o.offset : [o.offset.x, o.offset.y];
            // (Without a center, the place at the offset point stays there, as in MapLibre GL JS, #5492. An ease on the globe puts the old center
            // at the offset point instead, as there.)
            const at: [number, number] | undefined = center || around || !(ox || oy) || this.tr.globeness && !fly ? undefined : [this.tr.cx + ox, this.tr.cy + oy];
            if (at && !padding && !fly) around = at;
            else if (ox || oy) {
                if (at) center = this.unproject(at);
                // The view at the end, with the given center moved to the offset point (with bearing and pitch).
                const to = Object.assign(new Transform(), this.tr, padding && {padding});
                to.set(center, zoom, bearing, pitch, roll);
                to.setLocationAt(to.lng, to.lat, to.cx + ox, to.cy + oy);
                center = [to.lng, to.lat];
            }
        }
        // A user who asked the system for less motion gets the new view at once (as in MapLibre GL JS, `essential: true`
        // keeps the animation).
        const still = reduced(o);
        let duration = still ? 0 : o.duration ?? 500;
        // A move with `preload` that would jump is an ease of 1 ms, which the engine holds until the tiles arrive (#4114).
        const jump = duration <= 0 && wait! > 0;
        if (jump) duration = 1;
        // As in MapLibre GL JS, no duration is a jump, so reads right after the call see the new view.
        // (As in MapLibre GL JS, `easeTo` does not read `elevation`, also when it jumps.)
        if (duration <= 0 && around) {
            // The jump keeps the point under `around` where it is, as the engine does at the end of an animation.
            const to = Object.assign(new Transform(), this.tr, padding && {padding});
            to.set(center, zoom, bearing, pitch, roll);
            to.setLocationAt(...this.tr.hold(...around, to));
            return this.jumpTo({...o, center: [to.lng, to.lat], elevation: undefined});
        }
        // (A jump of `follow` has no center, which would end the follow: the follow puts the center on the point; #4586.)
        if (duration <= 0) return this.jumpTo({...o, center: chase ? undefined : center, elevation: undefined});
        const {easing: curve} = o, easing = typeof curve === 'function' ? Array.from({length: 65}, (_, i) => curve(i / 64)) : curve;
        // An ease that sets no center (a zoom, a turn or a tilt by a button, a key, a double click or the inertia of a pinch near
        // the point) keeps the follow of a live point, which places the center in each frame (#4697, #4698).
        const keep = !chase && !!this.followed && !center && !around || undefined;
        const c: Command = {type: 'ease', duration, zoomBy: o.zoomBy, center: center && toLngLat(center), zoom, bearing, pitch, roll, around, padding, easing, fly: jump ? undefined : fly, wait, chase, keep};
        if (padding) this.inset = undefined;
        // (A listener of the start events can replace or stop this ease. A worker gets the ease with the commands of those listeners, else it
        // moved the camera before it had them, #5747. The ease still starts at the time of this call.)
        const send = this.renderer === 'worker' && this.hold();
        try {
            this.post(c);
            this.eased = {c, at: performance.now()};
            this.easeStarted(c);
        } finally { if (send) send(); }
        return this;
    }
    /** @internal Called when `easeTo` has sent an animation (not a jump). The compat entry starts the movement here. */
    protected easeStarted(_c: Extract<Command, {type: 'ease'}>) {}
    /** @internal Starts a movement now, with `movestart`, instead of at the first report of the engine. */
    protected begin(on?: () => void) { this.easedDuringDrag = false; this.beganAt = this.seq; on?.(); if (!this.moving) { this.moving = true; this.fire('movestart'); } }
    /** @internal Ends an ease that runs during a gesture, with its end events: the gesture goes on (#2591). */
    protected endEase() {
        if (!this.easedDuringDrag) return;
        const g = this.gestureAxes, held = this.byGesture();
        this.settle();
        // (The gesture is not over: its release fires `dragend` and the `moveend` of the gesture.)
        this.moving = held && (this.dragging || !!g[4]);
        [this.zooming, this.rotating, this.pitching, this.rolling] = held ? g : [false, false, false, false];
    }
    /** @internal True while a drag, a pinch or a turn moves the map. */
    protected byGesture() { return this.dragging || this.startsDrag || this.dragRotate.active; }
    /** True while the `movestart` and the `dragstart` of a drag fire. */
    protected startsDrag = false;
    /** The zoom, rotate, pitch and roll of the gesture while an ease runs during it, and whether the gesture has moved the map. */
    protected gestureAxes = [false, false, false, false];
    protected easedDuringDrag = false;
    /** The command that began the movement: a report of the engine from before it does not end the movement. */
    protected beganAt = 0;
    /**
     * Moves the camera along a curve that zooms out and back in, with the options of `flyTo` of MapLibre GL JS 6.17.
     * The defaults are `curve` 1.42 and `speed` 1.2, and without `duration` the duration follows from the distance.
     * The engine computes the curve, also in a worker, from these options.
     */
    flyTo(o: Parameters<Map['easeTo']>[0] & FlyOptions) {
        // (The options reach easeTo, also through the override of the compat entry, in this member.)
        this.flight = [o.curve ?? 1.42, o.speed ?? 1.2, o.screenSpeed ?? 0, o.minZoom ?? -99, o.maxDuration ?? 1e12, o.duration === undefined ? 1 : 0];
        // As in MapLibre GL JS, a flight has no `aroundPoint`: only the jump for reduced motion, which is an `easeTo`, keeps it.
        const still = reduced(o);
        return this.easeTo({...o, aroundPoint: still ? o.aroundPoint : undefined, duration: o.duration ?? 1});
    }
    private flight?: number[];
    /**
     * Stops the animation of the camera, where it is. The inertia of a drag that waits or has just started ends here, as no report
     * of the engine would end it (#6089). `own`: the caller ends the movement.
     */
    stop(own?: boolean) { this.eased = undefined; this.post({type: 'stop'}); this.jumped = this.seq; if (!own && this.awaitingInertia) { this.silenced = this.seq; this.halt(); } return this; }

    /**
     * Returns the center and zoom that fit `bounds` in the view. `offset` ([x, y] or {x, y}, CSS pixels) moves the box by that much from the middle of the view.
     */
    cameraForBounds(bounds: LngLatBoundsInput, o: {padding?: PaddingInput; maxZoom?: number; bearing?: number; offset?: PointLike} = {}) {
        // The map's own padding already moves the center; padding given here is on top of it.
        const pad = sides(o.padding ?? 0), own = this.inset ?? this.tr.padding, bearing = o.bearing || 0, off = o.offset, tr = this.tr;
        const box = LngLatBounds.convert(bounds).toArray().flat(), all = pad.map((v, i) => v + own[i]), max = o.maxZoom ?? tr.maxZoom, by = off ? Array.isArray(off) ? off as [number, number] : [off.x, off.y] as [number, number] : undefined;
        const fit = fitBox(box, tr.width, tr.height, all, pad, max, bearing, by, tr.proj);
        // On the globe and in a flat projection, the part that draws it takes the fit further (`fit` of globe.ts and reproject.ts, #2776).
        return {...tr.globe && tr.globeStops ? tr.globe.fit(this.inset ? Object.assign(new Transform(), tr, {padding: own}) : tr, box, fit, all, pad, max, bearing, by) : fit, bearing};
    }
    fitBounds(bounds: Parameters<Map['cameraForBounds']>[0], o: Parameters<Map['cameraForBounds']>[1] & {duration?: number} = {}) {
        return this.easeTo({...this.cameraForBounds(bounds, o), duration: o.duration ?? 800});
    }
    /**
     * Requests the tiles of a view and keeps them until the next movement by a call, or a newer call (`preload` of the main API; #4114).
     * Resolves `true` when they have arrived, `false` after `timeout` ms, when a newer call or a movement came first, or when the map is removed.
     * @internal
     */
    preloadView(o: CameraInput, timeout: number): Promise<boolean> {
        const answer = this.ask<boolean>(id => ({type: 'preload', id, center: o.center && toLngLat(o.center), zoom: o.zoom, bearing: o.bearing, pitch: o.pitch, roll: o.roll, padding: o.padding === undefined ? undefined : paddingOf(o.padding)})).catch(() => false);
        return Promise.race([answer, new Promise<boolean>(r => setTimeout(r, timeout, false))]);
    }

    /** The part of the camera that a limit can change. */
    private at() { const t = this.tr; return [t.lng, t.lat, t.zoom, t.pitch].join(); }
    /** (`again`: `resend` gives a new engine the limits that the map has. `was`: the camera before the change.) */
    protected limits(keep?: boolean, again?: boolean, was = this.at()) {
        // (The engine keeps its camera inside the limits when it gets them. This is the same for the camera here, so that `getZoom()` and `getPitch()` are right at once, #5491.)
        if (!keep) this.tr.set(undefined, this.tr.zoom, undefined, this.tr.pitch);
        if (!again) this.uncoverSoon();
        // (When the camera here has moved, the events come with the report of the engine: that report is a movement, #5573.)
        if (!again && was !== this.at()) this.atRest = undefined;
        this.post({type: 'limits', keep, minZoom: this.tr.minZoom, maxZoom: this.tr.maxZoom, maxPitch: this.tr.maxPitch, minPitch: this.tr.minPitch, maxBounds: this.tr.maxBounds, worldCopies: this.tr.worldCopies, aniso: this.tr.aniso});
        return this;
    }
    /**
     * Sets whether copies of the world are drawn beside it, as in MapLibre GL JS. With `false`, the view stays inside
     * -180 to 180 degrees of longitude, no tiles of other copies are loaded or drawn, and markers and popups stay at the
     * longitude that they were given. As in MapLibre GL JS, the view does not move now: the next camera change keeps it inside.
     * @param copies `undefined` is `true` and `null` is `false`, as in MapLibre GL JS.
     */
    setRenderWorldCopies(copies?: boolean | null) {
        this.tr.worldCopies = copies ?? copies === undefined;
        return this.limits(true);
    }
    /**
     * Only in this library: enlarges the labels and icons of the map, as the option `scaleFactor`.
     * @param scale The factor; 1 is the size of the style. A value that is not a number above 0 counts as 1 and warns.
     */
    setScaleFactor(scale: number) {
        this.options = {...this.options, scaleFactor: scale};
        this.uncoverSoon();
        this.post({type: 'scale', scale: scaleOf(scale)});
        return this;
    }
    /**
     * Only in this library: sets the faint grid where the map has no tile to draw yet (the
     * option `loadingGrid`). `true` takes the color from the background of the style, a CSS color sets it, and `false` turns it off.
     */
    setLoadingGrid(grid: boolean | string) {
        this.options = {...this.options, loadingGrid: grid};
        this.post({type: 'grid', grid});
        return this;
    }
    /**
     * Sets the smallest zoom level that the user can reach.
     * @param z The zoom level. `undefined` or `null` restores the default, -2.
     */
    setMinZoom(z?: number | null) { this.tr.minZoom = z ?? -2; return this.limits(); }
    /**
     * Sets the largest zoom level that the user can reach.
     * @param z The zoom level. `undefined` or `null` restores the default, 22.
     */
    setMaxZoom(z?: number | null) { this.tr.maxZoom = z ?? 22; return this.limits(); }
    declare private pitchWarned?: boolean;
    /**
     * Sets the largest pitch that the user can reach, in degrees. A value above 180 is limited to 180 and warns once.
     * Above 90 the camera looks up. The camera stays at or above sea level (above the ground with 3D terrain): a pitch
     * that would put it lower is reduced, and the zoom changes with it, as in MapLibre GL JS. Give the center a height
     * with `setCenterElevation` to look up from higher.
     * @param p The pitch. `undefined` or `null` restores the default, 60.
     */
    setMaxPitch(p?: number | null) { this.tr.maxPitch = this.pitchCap(p); return this.limits(); }
    private pitchCap(p?: number | null) {
        p ??= 60;
        if (p > MAX_PITCH && __DEV__ && !this.pitchWarned && (this.pitchWarned = true)) console.warn(`[map-jr-gl] E893 maxPitch ${p}: the pitch stops at ${MAX_PITCH}. Pass ${MAX_PITCH} or less.`);
        return Math.min(MAX_PITCH, p);
    }
    /** The height that the center has of its own (`setCenterElevation`). */
    declare private centreHeld?: number | null;
    /** The height that a camera option `elevation` gives the center (see `setCenterElevation`); `undefined` keeps it. */
    private heldFrom(meters: number | null | undefined) {
        if (meters === undefined) return undefined;
        this.centreHeld = meters;
        if (this.onward && this.eased) return meters;
        if (meters !== null || !this.tr.heightAt) this.tr.elevation = meters ?? 0;
        // Without terrain a center below sea level lifts the camera now, as in the engine (#3602) and in MapLibre GL JS (#3615).
        if (meters != null && !this.tr.heightAt && !((this.rawStyle?.terrain?.exaggeration ?? (this.rawStyle?.terrain ? 1 : 0)) > 0) && !this.tr.globeness) aboveSeaLevel(this.tr);
        return meters;
    }
    /**
     * Gives the map center a height of its own, in meters above sea level, or puts it back on the ground with `null` (the
     * default). The camera keeps its distance and its pitch from the center, so with a center high above the ground a
     * pitch above 90 looks up at the sky from above the ground. While the center has a height, it does not follow 3D terrain.
     * @param meters The height in meters, or `null` for the ground (3D terrain, or sea level without it).
     */
    setCenterElevation(meters: number | null) {
        if (meters !== null && !Number.isFinite(meters)) { console.warn(`[map-jr-gl] E20897 setCenterElevation(${meters}): the height is not a number. Pass a number of meters, or null to put the center on the ground.`); return this; }
        const elevation = this.heldFrom(meters);
        if (this.onward) return this.onward({elevation});
        this.uncoverSoon();
        this.post({type: 'jump', elevation});
        this.jumped = this.seq;
        return this;
    }
    /** Returns the height of the map center in meters. */
    getCenterElevation() { return this.tr.elevation; }
    /** Returns the largest pitch that the user can reach, in degrees. */
    getMaxPitch() { return this.tr.maxPitch; }
    /** Returns the smallest pitch that the user can reach, in degrees. */
    getMinPitch() { return this.tr.minPitch; }
    /** Keeps the map center inside a box (`[[west, south], [east, north]]`), or lifts the restriction with `null`. */
    setMaxBounds(bounds?: LngLatBoundsInput | null) {
        // The corners are kept as given (as MapLibre keeps them): a west edge east of the east edge crosses the antimeridian.
        const flat = bounds && (bounds instanceof LngLatBounds ? bounds.toArray().flat()
            : bounds.length === 4 ? bounds : [...LngLat.convert(bounds[0]).toArray(), ...LngLat.convert(bounds[1]).toArray()]);
        const k = this.atStart() && this.container.querySelector('svg[data-map-jr-ssr]') && this.kept;
        const was = this.at();
        this.tr.maxBounds = flat ? [flat[0], flat[1], flat[2], flat[3]] : null;
        // The engine clamps its own camera when it gets the limits. This clamps the copy here, so that `getCenter()` is right at once.
        this.tr.constrain();
        this.limits(false, false, was);
        // (The server keeps the view of its render inside the box, and not that of the element, so the map takes the camera of the first view again, #5180.)
        if (k) this.startAgain(k);
        return this;
    }
    /** Returns the box that the map center stays in, or `null` when there is none. */
    getMaxBounds() { const b = this.tr.maxBounds; return b ? boundsOf(b) : null; }
    /** The data of a source changed: the source is not loaded until the engine says so. */
    /** `data`: new data of a GeoJSON source, which keeps what `onlyJumps` says until the data is sent (the camera reports wait for it). */
    protected unloaded(id: string, data?: boolean) { this.loadedSources.delete(id); this._sourcesChanged?.(); this.tilesLoaded = false; if (data) this.dataSeq = Infinity; else this.onlyJumps = false; }
    /** Whether the style has loaded. (A move to this thread for a custom layer keeps the style: no `style.load` follows it; #1992.) */
    isStyleLoaded() { return this.ready || this.restarting && this.movingToMain; }
    /** Whether the tiles of the current view have loaded. */
    areTilesLoaded() { return this.tilesLoaded && !this.jumpDirty; }
    zoomIn() { return this.easeTo({zoom: this.tr.zoom + 1, duration: 300}); }
    zoomOut() { return this.easeTo({zoom: this.tr.zoom - 1, duration: 300}); }
    /** @internal The zoom one step in (1) or out (-1) from the zoom now. The compat entry steps by its `zoomSnap`. */
    protected stepZoom(d: number) { return this.tr.zoom + d; }
    /** Draws the map again in the next frame. */
    triggerRepaint() { this.post({type: 'repaint'}); }

    /**
     * @internal The container observer calls this; `first` is true for the first call of each observer. That call is for the
     * size that the map has, so it does nothing unless the size or the pixel ratio has changed since the start (#5332).
     */
    protected observed(first: boolean) {
        const {width, height} = this.tr, dpr = this.dpr;
        if (first) this.measure();
        if (!first || width !== this.tr.width || height !== this.tr.height || dpr !== this.dpr) this.resize();
    }
    /** @internal Whether an animation that `easeTo` sent runs now, also before the engine reports its first frame. */
    protected easing() { return this.animating(); }
    /** @internal Whether an animation that `easeTo` sent has not ended in time (the host shows `moving` from the call, before the engine reports). */
    animating() { const e = this.eased; return !!e && ((e.c as {fly?: number[]}).fly?.[5] === 1 || performance.now() < e.at + (e.c as {duration: number}).duration); }
    /** @internal The compat entry fires `resize` in `resize()`, so the report of the engine fires nothing. */
    protected fireResize = false;
    /** Reads the size of the container again and resizes the map to it. Call it after a change of the size that the map does not see. */
    resize() {
        this.measure();
        this.post({type: 'resize', width: this.tr.width, height: this.tr.height, dpr: this.dpr});
        // A new size of a map that still has the camera of the first view from the server takes the camera of the first view
        // again while it shows. After the hand-off, `bounds` fits the element (#4744), and a map with `center` and `zoom` keeps
        // its camera (#5105). A movement of the map ends this. (A container that is hidden has no size: it waits for the next one.)
        const k = this.kept, tr = this.tr;
        if (k && tr.width && tr.height && (k[0] !== tr.width || k[1] !== tr.height)) {
            const still = this.atStart();
            this.kept = undefined;
            if (still) this.startAgain(k);
        }
        return this;
    }
    /** The map still has the camera that it took from the first view from the server. */
    protected atStart() { const k = this.kept, tr = this.tr; return !!k && k[2] === tr.lng && k[3] === tr.lat && k[4] === tr.zoom; }
    /** Takes the camera of the start again, for a map that had the camera `k`. (An engine that has not started gets the camera when it starts.) */
    private startAgain(k: number[]) {
        const tr = this.tr;
        this.fitStart(this.keptFrom!);
        const changed = this.cameraChanged; // (the map places itself here: this is no camera call)
        if (this.resolved && (k[2] !== tr.lng || k[3] !== tr.lat || k[4] !== tr.zoom)) this.jumpTo({center: [tr.lng, tr.lat], zoom: tr.zoom});
        this.cameraChanged = changed;
    }
    /** The size of the map and the camera when the map took the camera of the first view from the server (#4744). */
    private kept?: number[];
    /** The camera or the `bounds` that `kept` was made from. (A restart writes the camera of the map into the options.) */
    private keptFrom?: MapOptions;
    /** @internal With `exactView`: the zoom at which the map shows what the first view from the server shows (`state.firstViewZoom`). */
    firstViewZoom?: number;
    /** The camera at the start is that of the URL, which the first view from the server does not show. */
    private fromHash?: boolean;
    /**
     * Sets the camera of the start: the fit of `bounds`, or the camera that a first view from the server in the container
     * shows. The server draws `bounds` (#4744) or `center` and `zoom` (#5105) at the size of its render, and the picture is
     * scaled to cover the element, so the map takes the center under the middle of the picture and the zoom plus that scale.
     * The hand-off then does not move the map. The picture of `center` and `zoom` is never made smaller than its render.
     * Without `bounds` and without a first view, the camera stays as it is.
     */
    private fitStart(o: MapOptions) {
        const tr = this.tr, {width: w, height: h} = tr, bounds = o.bounds, {minZoom, maxZoom} = tr, fit = (free?: boolean) => {
            const f = bounds && this.cameraForBounds(bounds, {bearing: o.bearing, ...o.fitBoundsOptions});
            if (free) { tr.minZoom = Math.min(-2, minZoom); tr.maxZoom = Math.max(22, maxZoom); }
            tr.set(f ? [f.center.lng, f.center.lat] : o.center ?? [0, 0], f ? f.zoom : o.zoom ?? 0, o.bearing ?? 0, o.pitch ?? 0);
        };
        const svg = this.container.querySelector('svg[data-map-jr-ssr]') as SVGSVGElement | null, box = svg?.viewBox?.baseVal;
        // (The SVG of `renderToSVG` does not cover the element: 2 is `slice`, which `renderFirstView` writes.)
        if (!box?.width || !box.height || !bounds && (this.fromHash || svg!.preserveAspectRatio.baseVal.meetOrSlice !== 2)) return bounds && fit();
        this.keptFrom = o;
        // (A hidden container has no size: `resize` takes the camera of the first view when it gets one, #5179.)
        if (!w || !h) { if (bounds) fit(); this.kept = [w, h, tr.lng, tr.lat, tr.zoom]; return; }
        tr.width = box.width; tr.height = box.height;
        // (The server draws the camera without `minZoom` and `maxZoom`, so they limit only the zoom that the picture shows. The
        // middle of the element shows the middle of the picture then too.)
        fit(true);
        tr.minZoom = minZoom; tr.maxZoom = maxZoom;
        const zoom = Math.max(tr.low(), Math.min(tr.zoom + Math.log2(Math.max(w / box.width, h / box.height, bounds ? 0 : 1)), maxZoom)), s = 2 ** (zoom - tr.zoom);
        // (The middle of the picture is the middle of the element. The map center is off that middle by half of the padding.)
        const x = box.width / 2 + (tr.cx - box.width / 2) / s, y = box.height / 2 + (tr.cy - box.height / 2) / s;
        const at = x === tr.cx && y === tr.cy ? [tr.lng, tr.lat] as [number, number] : tr.unproject(x, y);
        tr.width = w; tr.height = h;
        // (The `view` of the main API is the camera that the application owns: the map starts at exactly that view, #5328.)
        if (this.options.exactView) { this.firstViewZoom = zoom; fit(); } else tr.set(at, zoom);
        this.kept = [w, h, tr.lng, tr.lat, tr.zoom];
    }

    // ---- style ----
    private restyles = 0;
    /** The last change of the style that the engine has got (`restyles`: the last that the page asked for). */
    private restyled = 0;
    private newStyle = false;
    /** The new style came from `setStyle` without `diff`: its paint values do not transition (#960). */
    private instant = false;
    /** The events after the style changed. `style.load` is only for a whole new style (the first one, or `setStyle`). */
    /** The video and canvas sources (video.ts): loaded with the first style that has one, `0` while it loads. */
    private videos?: import('./video.ts').Videos | 0;
    private syncVideos() {
        if (this.videos) return this.videos.sync();
        if (this.videos === 0 || this.removed || !Object.values<any>(this.rawStyle?.sources ?? {}).some(s => s?.type === 'video' || s?.type === 'canvas')) return;
        this.videos = 0;
        import('./video.ts').then(m => {
            if (this.removed) return;
            (this.videos = m.videosOf.call(this)).sync();
        }, error => this.fire('error', {error}));
    }
    private styleEvents(whole: boolean) {
        this.syncVideos();
        // (As in MapLibre, a whole new style puts its projection in place first, and that fires `projectiontransition`.)
        if (whole) this.fire('projectiontransition', {newProjection: projectionName(this.projectionType).split(' ')[0]});
        this.fire('styledata', {dataType: 'style'});
        this.fire('data', {dataType: 'style'});
        if (whole) this.fire('style.load');
    }
    /** After `reportTiles()`: a tile of the source has loaded (for a class that extends this one). */
    protected tileLoaded(_source: string, _z: number, _x: number, _y: number) {}
    /** @internal The bearing at which the inertia of a rotate drag ends (the compat entry snaps it north, #1834). */
    protected spinBearing(bearing: number) { return bearing; }
    protected wantsTiles = false;
    /** Called when the style has changed, before it is resolved (for a class that extends this one). */
    protected styleChanged() {}
    /** True when the engine changes the camera of each frame (`setTransformCameraUpdate` of the compat entry): the release of a drag then keeps the camera that the engine drew, #3154. */
    protected adjusted() { return false; }
    /** The buffer of a GeoJSON source that gives none, in pixels; `undefined` keeps the default of the tiles (16). */
    protected geojsonBuffer(): number | undefined { return undefined; }
    /** Whether a vector source that does not set `sparse` is sparse: true in the main entry, false in the compat entry (#4316). */
    protected sparse(): boolean { return true; }
    /** The `raster-fade-duration` of a raster layer that gives none, in ms: 0 here, so that a tile shows at once. */
    protected rasterFade() { return 0; }
    private fades() { return {rasterFade: this.rasterFade(), noFade: Object.keys(this.rawStyle?.sources ?? {}).filter(id => !(+(this.sourceFade?.[id] as number) > 0))}; }
    /**
     * The fades of the sources of a style that loads (see `sourceFade`). With the diff of `setStyle` (`was`, the style
     * before), a source that stays keeps its fade, and a layer that stays with a new `raster-fade-duration` sets it.
     */
    private loadedFades(style: any, was?: any) {
        const out: Record<string, unknown> = Object.create(null), fade = (l: any) => l?.paint?.['raster-fade-duration'];
        if (was) for (const id in style.sources) if (style.sources[id] === was.sources?.[id]) out[id] = this.sourceFade?.[id];
        for (const l of style.layers ?? []) {
            if (l?.type !== 'raster' || typeof l.source !== 'string' || !style.sources?.[l.source]) continue;
            const w = was?.layers.find((x: any) => x?.id === l.id);
            if (!was) out[l.source] = fade(l) ?? this.rasterFade();
            else if (w?.type === 'raster' && w.source === l.source && l.source in out && !equal(fade(w), fade(l))) out[l.source] = fade(l);
        }
        return out;
    }
    /** Whether tiles stay when they expire (see `refreshExpiredTiles` of the compat entry). */
    protected noExpiry() { return false; }
    /** The labels of each source collide only with labels of the same source (`crossSourceCollisions: false` of the compat entry). */
    declare protected bySource?: boolean;
    /** Terrain tiles have no skirts (`terrainSkirtLength: "none"` of the compat entry). */
    declare protected noSkirt?: boolean;
    private reloadPending = false;
    /** The change that sent the style that the engine has (a whole style, with `reload`). */
    private engineTurn?: number;
    /** The next resolve of the style uses `resolved` as it is, without requests (see `restyle`). */
    private reuse = false;
    /** The layer types of the style that were last reported as unsupported, joined, so that each new set warns one time (#1594). */
    private unsupportedTold = '';
    private warnUnsupported(types: string[]) {
        const list = types.join(', ');
        if (list && list !== this.unsupportedTold) console.warn('[map-jr-gl] E1618 Skipping unsupported layer types: ' + list);
        this.unsupportedTold = list;
    }
    /**
     * `reuse`: the style has not changed, and the engine needs it again (a new engine after a fall back). It is used only
     * when no other change waits or is being resolved. `source`: the change is a new source with this id, whose events fire
     * in place of those of the style, as in MapLibre GL JS. `again`: `restart` sends the style that the map has.
     */
    private restyle(reload: boolean, reuse = false, source?: string, again?: boolean) {
        this.reuse = reuse && this.restyled === this.restyles && (this.reuse || !this.restyleQueued);
        if (!again) this.uncoverSoon();
        // As in MapLibre, the loading events come before the data events.
        if (source) this.sourceLoading(source);
        else for (const type of ['styledataloading', 'dataloading']) this.fire(type, {dataType: 'style'});
        this.styleChanged();
        // Two changes to the style in quick succession are resolved at the same time, and the first can finish last.
        // Only the newest result is used. It reloads the sources if one of the changes that it replaces asked for that.
        ++this.restyles;
        this.reloadPending ||= reload;
        // (The engine does not have this change yet: its reports of what is loaded are old from now on. See `seq`.)
        this.tilesLoaded = this.onlyJumps = false; this.nonJumpSeq = ++this.seq;
        // The style is compared and resolved once for all the changes of one task (#8).
        if (this.restyleQueued) return;
        this.restyleQueued = true;
        queueMicrotask(() => { this.restyleQueued = false; if (this.rawStyle && !this.removed) this.resolveRestyle(); });
    }
    private restyleQueued = false;
    /** Whether the tiles build the layer `l` also while it is hidden: the page changes its visibility, or its source has `preload: true` (#4862; see `layerRules`). */
    private builtHidden(l: {id: string; source?: string}) { return this.toggled.has(l.id) || !!l.source && this.rawStyle?.sources?.[l.source]?.preload === true; }
    /**
     * Marks the layers of `style` that `builtHidden` names with `keep`, and returns the sources with `preload: true` (#4862).
     * Of the `metadata` of a layer the engine gets only `map-jr:and-filter` (`applySSROverrides`): the rest can refer to
     * itself or have functions (#5579).
     */
    private keepLayers(style: ResolvedStyle) {
        const preload = Object.keys(style.sources).filter(id => this.rawStyle?.sources?.[id]?.preload === true);
        style.layers = style.layers.map(({metadata, ...l}) => {
            const and = metadata?.['map-jr:and-filter'];
            return {...l, ...(and && {metadata: {'map-jr:and-filter': and}}), ...(this.builtHidden(l) && {keep: true})};
        });
        return preload;
    }
    private resolveRestyle() {
        const turn = this.restyles;
        // A source whose rules changed is not loaded until the engine says so. The other sources keep their state.
        const texts: Record<string, string> = Object.create(null), was = this.sourceRules, versions: Record<string, number> = Object.create(null);
        for (const l of this.rawStyle.layers ?? []) if (l.source) texts[l.source] = (texts[l.source] ?? '') + JSON.stringify(layerRules(l, this.builtHidden(l)));
        this.sourceRules = new globalThis.Map();
        for (const [id, src] of Object.entries<any>(this.rawStyle.sources ?? {})) {
            // (`preload` is left out: a change of it loads nothing again, and the layers that it keeps are in `texts`.)
            const old = was.get(id), text = JSON.stringify({...src, data: 0, preload: 0}) + texts[id], same = old?.text === text && old.data === src.data;
            this.sourceRules.set(id, {text, data: src.data, v: versions[id] = same ? old.v : ++this.sourceVersion});
            if (!same) this.loadedSources.delete(id);
        }
        this._sourcesChanged?.();
        // A change of a style that the map shows does not wait for a source that is new: the source comes later.
        const partial = this.newStyle || !this.resolved ? undefined : {late: () => { if (this.rawStyle) this.restyle(true); }, fail: this.sourceFailed};
        const reuse = this.reuse && this.resolved;
        this.reuse = false;
        Promise.all([reuse || this.resolveNow(partial), this.globeReady()]).then(([style]) => {
            if (turn !== this.restyles) return;
            this.warnUnsupported(style.unsupported);
            const reload = this.reloadPending;
            this.reloadPending = false;
            if (reload) { this.engineTurn = turn; this.questions.clear(); } // (the new style does not wait for an image of the one before)
            if (Object.keys(this.globalState).length) style.state = {...style.state, ...this.globalState};
            // The data of a GeoJSON source goes to the engine only when it, or the options of the source, changed (#8).
            const sent = this.geoSent ??= geoOf(this.resolved), data: Record<string, unknown> = Object.create(null), sources: typeof style.sources = Object.create(null);
            for (const name of [...sent.keys()]) if (style.sources[name]?.type !== 'geojson') sent.delete(name);
            for (const [name, src] of Object.entries(style.sources)) {
                if (src.type !== 'geojson') { sources[name] = src; continue; }
                const old = sent.get(name), key = JSON.stringify([src.options, src.maxzoom]);
                if (!old || old.data !== src.data || old.key !== key) {
                    data[name] = src.data; sent.set(name, {data: src.data, key});
                    // (This message carries the newest data of a `setData` that waits: it is not sent again. Data of a
                    // `setData` from before this change of the style waits behind an update in flight, and this data
                    // replaces it: sent later, it would draw over the newer data, #856.)
                    if (this.geoPending.get(name) === src.data || (this.geoTurns.get(name) ?? turn) < turn) this.geoPending.delete(name);
                }
                sources[name] = {...src, data: undefined};
            }
            this.resolved = style;
            this.restyled = turn;
            this.checkProjection();
            const preload = this.keepLayers(style);
            const json = this.renderer === 'worker' ? geoText(data) : undefined;
            this.post({type: 'style', style: {...style, sources, ...this.fades(), preload, flat: flatSpec(style.projection?.type)}, reload, versions, data, json, instant: this.newStyle && this.instant, turn});
            this.sendRetired();
            this.sendGeo();
            // (Reset first: a listener of `style.load` can set another style.)
            const whole = this.newStyle;
            this.newStyle = false;
            this.styleEvents(whole);
        }, err => { this.sendRetired(); this.fire('error', {error: err}); if (turn === this.restyles) { this.reloadPending = false; this.restyled = turn; this.sendGeo(); this.post({type: 'repaint'}); } });
    }
    /** The style resolved for the engine. A projection of `addProjection` comes first: its code loads on demand (projection-stubs.ts). */
    private resolveNow(partial?: Parameters<typeof resolveStyle>[3]) {
        const resolve = () => resolveStyle(this.rawStyle, this.fetchAs('Source'), this.styleBase, partial, this.sourceFailed, this.geojsonBuffer(), this.sparse(), undefined, this.gone.signal), wait = projectionWait(this.projectionType);
        return wait ? wait.then(resolve) : resolve();
    }
    /**
     * The globe (globe.ts) for `project`, `unproject` and the overlays on this thread, loaded with the first style that
     * draws a globe (#463). A map without a globe never loads it. (The engine has the same code built in.)
     */
    private globeReady(): Promise<unknown> {
        const type = this.projectionType, stops = globeStops(type);
        this.tr.globeStops = stops; this.tr.flat = flatName(type);
        this.setProj(type);
        // (A projection of `addProjection` waits for its code. A newer projection of the style replaces it meanwhile.)
        const wait = projectionWait(type);
        if (wait) return wait.then(() => { if (!this.removed && this.projectionType === type) return flatName(type) ? this.globeReady() : this.setProj(type, true); });
        // (A flat projection that the map draws from Mercator tiles has its own code, reproject.ts. The page calls only
        // the functions of the camera, which that code has: the renderer takes the rest from globe.ts.)
        // (Code that failed is asked for again when the projection changes, #5254.)
        const flat = this.tr.flat, code = stops ? flat ?? 'globe' : this.globeName, key = JSON.stringify(type);
        if (!stops) this.globeFailed = undefined;
        if (code === this.globeName || key === this.globeFailed) return this.globeLoad;
        this.globeName = code; this.tr.globe = undefined;
        return this.globeLoad = (flat ? import('../geo/reproject.ts').then(m => m.of(flat, flats.get(flat)) as unknown as typeof import('../geo/globe.ts')) : import('../geo/globe.ts'))
            .then(m => { if (!this.removed && this.globeName === code) this.tr.globe = m; }, error => { if (this.globeName === code) this.globeName = undefined, this.globeFailed = key; this.fire('error', {error}); });
    }
    /** The `type` of the projection of the style, with the parameters of a conic projection (`typeOf` of geo.ts). */
    private get projectionType() { return typeOf(this.rawStyle?.projection); }
    /** The code that `tr.globe` has or waits for (`globe`, or the name of a flat projection), and its load. */
    private globeName?: string;
    /** The type of the projection (JSON) whose code did not load. */
    private globeFailed?: string;
    private globeLoad: Promise<unknown> = Promise.resolve();
    /**
     * Sets the projection of the camera on this thread (and keeps the camera in its world with `fit`), and moves the
     * markers and popups when it changes.
     */
    private setProj(type: unknown, fit?: boolean) {
        const P = projectionOf(type), was = this.tr.proj;
        this.tr.proj = P;
        if (fit) this.tr.constrain();
        if (P !== was) for (const place of this.overlays) place();
    }
    private projectionWarned = new Set<string>();
    /**
     * Why the map must render on this thread for its projection: a CRS of `addProjection`, or a projection of it that
     * reprojects Mercator tiles and has no `definition` (see `flats` of geo.ts). True also for a map with HTML markers or popups (#4960).
     */
    private mainOnly() {
        const t = this.projectionType, name = flatName(t);
        // (A map with HTML markers or popups draws here unless the page asked for the worker, see `overlaid`.)
        return !!projectionOf(t).c || (name && flats.has(name) && !flats.get(name)!.d ? `the projection "${name}" has no "definition", from which a worker can make it` : !this.askedWorker && this.overlays.size > 0);
    }

    /** Warns once per map for a projection that the library does not draw (it draws Mercator). */
    private checkProjection() {
        const t = this.projectionType, said = this.projectionWarned;
        // (A map in a worker moves to this thread for a projection of `addProjection` that the engine worker cannot make, as for a custom layer.)
        const own = this.renderer === 'worker' && this.ready && !this.restarting && this.mainOnly();
        if (own) { if (typeof own == 'string') this.fellBack(own); this.toMainThread().catch(this.sourceFailed); }
        if (t === undefined || t === 'mercator' || projectionOf(t) !== MERCATOR || globeStops(t) || said.has('name')) return;
        said.add('name');
        console.warn(`[map-jr-gl] E238 The style has the projection ${JSON.stringify(t)}, which is not supported, so the map uses "mercator".`);
    }
    /**
     * Sets the projection of the style to `'mercator'`, `'globe'`, `'identity'`, `'equal-earth'`, `'equirectangular'`,
     * `'albers'`, `'lambert-conformal-conic'` or the name of a projection of `addProjection`. As in MapLibre GL JS, `null` is the default (Mercator), and the
     * call fires `projectiontransition` when the name of the projection changes. MapLibre GL JS does not have
     * `equal-earth`, `equirectangular`, `albers` and `lambert-conformal-conic`.
     */
    setProjection(projection?: ProjectionSpecification | null) {
        const name = projectionName(typeOf(projection));
        // (As in MapLibre, the same name gives no event and no new style; the object is kept for getProjection.)
        if (this.rawStyle && name === projectionName(this.projectionType)) {
            if (projection) this.rawStyle.projection = projection; else delete this.rawStyle.projection;
            return this;
        }
        return this.editStyle(s => {
            const was = projectionName(typeOf(s.projection));
            if (projection) s.projection = projection; else delete s.projection;
            // (`project` and `unproject` of Mercator and `identity` take the new projection at once, as in MapLibre GL JS.
            // The code of a globe, of a flat projection or of a projection of `addProjection` loads on demand: `move` fires
            // when it has, because `project` and `unproject` change then and a control that reads them, as the scale
            // control does, must read them again. MapLibre GL JS changes them within the call and fires no `move`, so a
            // call at `style.load` gives a `move` before `load` here only. It is on purpose, #2793 and #5632: a listener
            // that was added by then has no other event that tells it about the change.)
            const type = typeOf(s.projection), crs = projectionWait(type), load = this.globeReady(), code = this.globeName;
            if (crs || this.tr.globeStops && !this.tr.globe) load.then(() => { if (!this.removed && (crs ? this.projectionType === type : this.tr.globe && this.globeName === code)) this.fire('move'); });
            this.tr.constrain();
            if (name !== was) this.fire('projectiontransition', {newProjection: name.split(' ')[0]});
            // (The tile workers cut the tiles of the globe with the part `subdivide`: the page fetches it once for all of them, #2075.)
            if (globeStops(type) && this.tilePool) { prefetchParts(this.options, s, false); this.tilePool.parts(); }
        });
    }
    /** The projection of the style as it was given (`undefined` when the style has none), as in MapLibre GL JS. */
    getProjection(): ProjectionSpecification | undefined { return this.rawStyle?.projection; }
    /** Runs a change to the style JSON now, or as soon as the style has been fetched. */
    protected editStyle(fn: (style: any) => void, source?: string) {
        // As in MapLibre, a change that names a layer that does not exist gives an `error` event, not an exception.
        const run = () => { try { fn(this.rawStyle); return true; } catch (error) { this.fire('error', {error}); } };
        if (!this.rawStyle) this.beforeStyle.push(run); else if (run()) this.restyle(true, false, source);
        return this;
    }
    protected layerIndex(style: any, id: string) {
        const i = style.layers.findIndex((l: any) => l.id === id);
        if (i < 0) throw new Error(`Layer "${id}" does not exist`);
        return i;
    }
    getStyle() { return this.rawStyle ? plain(this.rawStyle) : undefined; }
    /** @internal The ids of the layers in their order, without a copy of the style. */
    _order(): string[] { return this.rawStyle?.layers.map((l: any) => l?.id) ?? []; }
    // ---- feature state ----
    protected featureStates: Record<string, Record<string, Record<string, unknown>>> = Object.create(null);
    private warnedTextId = false;
    /** Sends the states of the features in `keys` that changed; `null` for a feature that has no state any more. */
    private sendFeatureState(source: string, keys: string[]) {
        const states = this.featureStates[source], held = this.heldStates.get(source)?.states, diff = held ?? {};
        // (After a removal of all the state of the source in this task, the command that is held has the states themselves.)
        if (held !== states) for (const k of keys) diff[k] = states[k] ?? null;
        this.uncoverSoon();
        if (keys.length && !held) this.post({type: 'featureState', source, states: diff});
        return this;
    }
    // The animations of the main entry (#1870; `animations`, `live` and `follow` of the description in host.ts). The compat entry does not have them.
    private animations?: LayerAnimation[];
    /** The last data of each live source, with the time that the page made it (`at`, `Date.now()`): a new engine gets that time too, so a point that moves on is not placed one interval behind (#4492). */
    private livePoints: Record<string, {data: unknown; glide: number; extrapolate?: number; trail?: number; at: number}> = {};
    private followed?: {source: string; id: string | number};
    /** Whether the element of the map is out of view (an `IntersectionObserver`, made at the first animation). A hidden page stops the loops too (see `visibility`, #688). */
    private outOfView = false;
    private viewWatch?: IntersectionObserver;
    private motion?: MediaQueryList;
    /** The camera of the engine moves only because it follows a live point: the map stays idle (see `follow` of the event `camera`). */
    _followMoving = false;
    /** The time of the frame of the last camera report, in ms since 1970 (`Date.now()`, which the page and a worker share; `performance.timeOrigin` differs between threads after a step of the system clock; read by the tests, #4492).
     * @internal
     */
    cameraAt = 0;
    // (The commands `live` and `animations` load nothing: they keep the map loaded and idle, see `post`.)
    private sendAnimations() {
        const still = !!this.motion?.matches;
        this.post({type: 'animations', list: this.animations!.map(a => ({...a, still: still && !a.essential})), hidden: this.outOfView || document.hidden});
    }
    /** The GeoJSON of a source with the option `live` (#1870), or `null` when the source has tiles again. `trail`: the positions of `live.trail` (#4361). */
    _live(source: string, data: unknown, glide = 0, extrapolate?: number, trail?: number) {
        const at = Date.now();
        if (data == null) delete this.livePoints[source]; else this.livePoints[source] = {data, glide, extrapolate, trail, at};
        this.uncoverSoon();
        this.post({type: 'live', source, data, glide, extrapolate, trail, at});
    }
    /** @internal The live point that the next animation of `easeTo` aims at in each frame (`follow` with the options of `moveTo`, #4586). */
    _chase?: [string, string | number];
    /** The place `[x, y]` that a zoom by a double click or a tap keeps under the pointer, or none while the camera follows a live point: the zoom is then around the point, and keeps the follow (#4698). */
    private aroundTap(x: number, y: number): [number, number] | undefined { return this.followed ? undefined : [x, y]; }
    /** The live points of markers and popups: `pin` of host-map.ts sets these with the first one. */
    declare private pins?: Set<unknown>;
    declare private sendPins?: () => void;
    declare private onPlaces?: (places: Extract<EngineEvent, {type: 'places'}>['pins']) => void;
    /** The live point that the camera follows (`follow`, #1870), or `null`. */
    _follow(f: {source: string; id: string | number} | null, only?: {source: string; id: string | number}) {
        const was = this.followed;
        this.uncoverSoon();
        // (`only`: end the follow of this point and no other, so that the description does not end the follow of the geolocate control.)
        if (!f && only && !(was && was.source === only.source && was.id === only.id)) return;
        this.followed = f ?? undefined;
        // (A new point takes the camera from the old one, which is told with the event of the end of a follow, #4364.)
        if (was && f && (was.source !== f.source || was.id !== f.id)) this.fire('_followend', {follow: was});
        this.post({type: 'follow', source: f?.source ?? null, id: f?.id});
    }
    /**
     * Merges `state` into a feature's state, which `feature-state` expressions in paint properties read (hover and
     * selection highlights). The feature needs an `id`. Tiles showing the source are rebuilt in the background.
     */
    setFeatureState(feature: {source: string; sourceLayer?: string; id: number | string}, state: Record<string, unknown>) {
        // A string of digits gives the same key as the number, so only other text has no effect (unless `promoteId` gives the ids).
        const raw = this.rawStyle?.sources[feature.source];
        if (typeof feature.id === 'string' && !this.warnedTextId && isNaN(+feature.id) && /^(vector|raster)/.test(raw?.type) && raw?.promoteId == null) {
            this.warnedTextId = true;
            console.warn(`[map-jr-gl] E294 setFeatureState(): the source "${feature.source}" is not GeoJSON, and the id "${feature.id}" is a string. Feature state on a vector source needs the numeric id of the feature in the tile, or "promoteId" on the source.`);
        }
        const states = this.featureStates[feature.source] ??= {}, key = `${feature.sourceLayer ?? ''}|${feature.id}`;
        states[key] = {...states[key], ...state};
        return this.sendFeatureState(feature.source, [key]);
    }
    getFeatureState(feature: {source: string; sourceLayer?: string; id: number | string}): Record<string, unknown> {
        return {...this.featureStates[feature.source]?.[`${feature.sourceLayer ?? ''}|${feature.id}`]};
    }
    /** Removes one key of a feature's state, a feature's whole state (no `key`), or all state of a source (no `id`). */
    removeFeatureState(target: {source: string; sourceLayer?: string; id?: number | string}, key?: string) {
        const states = this.featureStates[target.source];
        if (!states) return this;
        const prefix = `${target.sourceLayer ?? ''}|`, changed: string[] = [];
        // (With an id, only that key is read: a loop over a large selection must not walk all the states in each call.)
        const one = prefix + target.id;
        for (const k of target.id === undefined ? Object.keys(states) : Object.hasOwn(states, one) ? [one] : []) {
            if (target.id === undefined && target.sourceLayer !== undefined && !k.startsWith(prefix)) continue;
            changed.push(k);
            if (key !== undefined && target.id !== undefined) states[k] = {...states[k]}, delete states[k][key]; else delete states[k];
        }
        // (Without an id, many features can change: the page sends the states that remain instead.)
        if (target.id === undefined) { this.post({type: 'featureState', source: target.source, states, replace: true}); return this; }
        return this.sendFeatureState(target.source, changed);
    }

    /** The values `global-state` expressions read: the style's `state` defaults with anything set since. */
    getGlobalState(): Record<string, unknown> {
        // (The defaults come from the style itself: `resolved.state` already has the values set since, until the restyle, #3995.)
        const raw: Record<string, any> | undefined = this.rawStyle ? this.rawStyle.state : this.resolved?.state;
        return {...raw && Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, this.rawStyle && v && typeof v === 'object' && 'default' in v ? v.default : v])), ...this.globalState};
    }
    /** Sets a global state value, or returns it to the style's default with `null`. */
    setGlobalStateProperty(name: string, value: unknown) {
        if (value === null || value === undefined) delete this.globalState[name]; else this.globalState[name] = value;
        return this.editStyle(() => {});
    }
    /** Turns 3D terrain on (`{source, exaggeration}`, naming a raster-dem source) or off (`null`). */
    setTerrain(terrain: {source: string; exaggeration?: number} | null) {
        // (Without terrain the positions on this thread are flat at once, before the engine answers.)
        if (!terrain) { this.tr.heightAt = this.tr.groundRange = undefined; if (this.centreHeld == null) this.tr.elevation = 0; }
        return this.editStyle(s => { if (terrain) s.terrain = terrain; else delete s.terrain; this.fire('terrain', {terrain}); });
    }
    /** Returns the `terrain` of the style, or `null` when the map has no 3D terrain. */
    getTerrain(): {source: string; exaggeration?: number} | null { return this.rawStyle?.terrain ?? null; }
    /** @internal Replaces the `sky`, `light`, `transition` or `sprite` of the style, or removes it with `null` or `undefined`: the fields of the description of the same names (#4136). */
    setStyleRoot(key: 'sky' | 'light' | 'transition' | 'sprite', value: unknown) { return this.editStyle(s => { if (value == null) delete s[key]; else s[key] = value; }); }
    /** A source or a style that cannot be used: the map reports it, and draws the rest of the style or keeps its style. */
    private sourceFailed = (error: unknown) => { if (this.removed) return; const sourceId = (error as {sourceId?: string})?.sourceId; this.fire('error', {error, ...sourceId && {sourceId}}); };
    /**
     * The JSON of a style: a copy of an object, or the answer of a URL. A style comes from another party: one without a
     * list of layers is an error here, before the map and the engine read the layers (#539).
     */
    /** A copy of a style that is not a URL. */
    private ownStyle(style: unknown) {
        const made = this.checkedStyle(plain(style));
        // (A restart gives the style as an object: the copies of its sources keep their mark.)
        for (const id in made.sources) if (fromApp.has((style as any).sources[id])) fromPage(made.sources[id]);
        // (And its layers keep their `metadata`: a copy has no functions, and one that refers to itself has none at all, #5579.)
        if (this.restarting) made.layers.forEach((l: any, i: number) => { const own = (style as any).layers[i]?.metadata; if (own) l.metadata = own; });
        return made;
    }
    protected checkedStyle(made: any) {
        if (!Array.isArray(made?.layers)) throw new Error('[map-jr-gl] E539 The style has no list "layers". Give a style object with "version", "sources" and "layers", or its URL.');
        return made;
    }
    private async loadStyle(style: unknown, signal?: AbortSignal) {
        if (typeof style !== 'string') return this.ownStyle(style);
        const res = await this.fetchAs('Style', this.gone.signal)(style, {signal});
        // E63: The map reads the style from the URL that the option `style` (or `setStyle()`) gives, and the server answered with a
        // status that is not 2xx. The error has the fields `status` and `url`. A request that gets no answer at all (for example
        // a timeout, which is E415) has another code.
        if (!res.ok) throw Object.assign(new Error(`[map-jr-gl] E63 Style ${style}: HTTP ${res.status}`), {status: res.status, url: style});
        return this.checkedStyle(await readJSON(res, MAX_JSON_BYTES, 'style', style));
    }
    /** @internal The base of the relative URLs of a source. */
    sourceBase(id: string) { return baseOf(this.rawStyle?.sources[id], this.styleBase); }
    /** The style that `transformStyle` gives, with the sources that it added marked as the application's (`fromApp`). */
    private transformed(change: StyleChange | undefined, before: any, next: any) {
        if (!change) return next;
        const own = new Set(Object.keys(next.sources ?? {}));
        const made: any = change(before, next) ?? next;
        for (const id in made.sources) if (!own.has(id) && made.sources[id] !== before?.sources[id]) fromPage(made.sources[id]);
        return made;
    }
    /**
     * `transformStyle` gets the style before and the new style, and returns the style to use (as in MapLibre). With `now`, a style
     * object is the style of the map when the call returns.
     */
    async setStyle(style: unknown, options?: {transformStyle?: StyleChange, diff?: boolean, now?: boolean}) {
        const turn = ++this.styleTurn;
        this.styleFailed = false;
        // Before the first style has come, the new style takes its place.
        if (!this.rawStyle) { this.options.style = style; this.firstChange = options?.transformStyle; this.firstRequest?.abort(); return this.starting ? undefined : this.start().catch(this.sourceFailed); }
        // (A style that cannot be loaded is an `error` event, as a failure of the first style is. The map keeps its style.)
        let next: any;
        this.styleLoading = true;
        try { next = options?.now && typeof style !== 'string' ? this.ownStyle(style) : await this.loadStyle(style); } catch (error) { if (turn === this.styleTurn) { this.styleLoading = false; this.styleFailed = true; this.sendRetired(); this.fire('error', {error}); this.post({type: 'repaint'}); } return; }
        // (A style that was asked for later has replaced this one.)
        if (turn !== this.styleTurn) return;
        // (An `idle` of the engine was dropped while the style loaded, and a style that changes nothing below sends no command: a repaint brings `idle` again.)
        this.styleLoading = false; this.post({type: 'repaint'});
        this.styleBase = typeof style === 'string' ? new URL(style, location.href).href : location.href;
        // (The style before is a copy whose `sources` is an ordinary object, as MapLibre GL JS gives a copy: the map keeps
        // its sources in an object without a prototype, see `deref`.)
        next = deref(this.transformed(options?.transformStyle, {...this.rawStyle, sources: {...this.rawStyle.sources}}, next));
        // (With `diff`, as in MapLibre GL JS 6.17: a style that differs from this one only in the camera changes nothing
        // and fires no event. Any other style fires `style.load`.)
        if (options?.diff && sameStyle(this.rawStyle, next)) return this.sendRetired();
        // (With `diff`, a source that is equal to the one before keeps its object, so that its data, or the failure of its
        // request, is not fetched again, as in MapLibre (#809).)
        if (options?.diff) for (const [id, src] of Object.entries<any>(next.sources ?? {})) { const old = this.rawStyle.sources?.[id]; if (old && equal(old, src) && fromApp.has(old) === fromApp.has(src as object)) next.sources[id] = old; }
        this.sourceFade = this.loadedFades(next, options?.diff ? this.rawStyle : undefined);
        const was = this.rawStyle.sources;
        this.rawStyle = next;
        // (The parts that the new style needs reach the tile workers before they get its sources, so that each does not fetch them itself: #1856.)
        if (this.tilePool) { prefetchParts(this.options, next, false); this.tilePool.parts(); }
        this.newStyle = true;
        this.instant = !options?.diff;
        this.restyle(true);
        // (A source that `diff` or `transformStyle` kept does not load again.)
        for (const id in next.sources) if (next.sources[id] !== was[id]) this.sourceLoading(id);
    }
    /** Returns the style layer with this id as an object of the style specification (`id`, `type`, `paint`, `layout` and the others), or `undefined`. */
    getLayer(id: string) { return this.rawStyle?.layers.find((l: any) => l.id === id); }
    /** The source's specification. GeoJSON sources also get MapLibre's `setData(data)` to replace their contents. */
    getSource(id: string) {
        const spec = this.rawStyle?.sources[id];
        // An image source can get another image or other corners, as in MapLibre.
        // (A video or canvas source has its methods once the code of these sources has loaded.)
        if ((spec?.type === 'video' || spec?.type === 'canvas') && this.videos) return this.videos.source(id, spec);
        if (spec?.type === 'image') return {...spec, id, updateImage: (o: {url?: string; coordinates?: unknown}) => this.editStyle(() => { Object.assign(spec, o, !o.coordinates && {coordinates: spec.coordinates}); if (o.url != null) fromPage(spec); }), setCoordinates: (coordinates: unknown) => this.editStyle(() => { spec.coordinates = coordinates; })};
        if (!spec || spec.type !== 'geojson') return spec;
        const clusters = async () => {
            const now = this.rawStyle.sources[id], {data} = now; // (at the call: they can change while the file loads)
            const index = (await (await import('./clusters.ts')).clusterIndex.call(this, id, now, data)).clusters;
            if (!index) throw new Error(`Source "${id}" has no clusters.`);
            return index;
        };
        return {
            ...spec, id, setData: (data: unknown) => this.setGeoJSON(id, data),
            // (A URL: the answer to the request of the map, or its error, and a request only when the map makes none. Data that is
            // set during the wait takes the place of that answer, as in MapLibre GL JS, #5851.)
            getData: async () => {
                for (;;) {
                    // (The source object of the map now: `setData` can have replaced it with a copy, #857.)
                    const source = () => this.rawStyle?.sources[id] ?? spec;
                    // (The style asks for a new source in a microtask, or after the code of its projection has loaded, as in `updateGeoJSON`.)
                    if (typeof source().data === 'string') { await null; await projectionWait(this.projectionType); }
                    const now = source(), {data} = now;
                    if (typeof data !== 'string') return data;
                    const url = absolute(data, baseOf(now, this.styleBase)), request = asked(now, url) ?? this.geoJSONOf(url);
                    try { await request; } catch { /* (the caller gets the error below) */ }
                    const next = this.rawStyle?.sources[id];
                    if (!next || next === now && next.data === data && (asked(now, url) ?? request) === request) return request;
                }
            },
            updateData: (diff: GeoJSONDiff) => this.updateGeoJSON(id, diff),
            // The cluster methods give promises, as in MapLibre. The page makes its own copy of the cluster index for them.
            getClusterExpansionZoom: async (clusterId: number) => (await clusters()).expansionZoom(clusterId),
            getClusterChildren: async (clusterId: number) => (await clusters()).children(clusterId),
            getClusterLeaves: async (clusterId: number, limit?: number, offset?: number) => (await clusters()).leaves(clusterId, limit, offset),
        };
    }
    /**
     * MapLibre's `updateData`: adds, removes and changes features of a GeoJSON source by their id (the `id` of the
     * feature, or the property that `promoteId` names). The new data replaces the old in one step.
     */
    private updateGeoJSON(id: string, diff: GeoJSONDiff): Promise<void> {
        const raw = this.rawStyle.sources[id], url = typeof raw.data === 'string' ? absolute(raw.data, baseOf(raw, this.styleBase)) : '', call = this.dataCalls.get(id) ?? 0;
        // (A URL that has answered: its data, or the data from before when it failed, with no second request, #5762.)
        const data = url ? kept(raw, url) : raw.data;
        // (Without an id, a feature cannot be told from the others: the diff would remove every feature that has no id too.)
        const key = typeof raw.promoteId === 'string' ? raw.promoteId : raw.promoteId?._geojsonTileLayer, bad = diff.add?.findIndex((f: any) => (key ? f?.properties?.[key] : f?.id) == null);
        if (bad !== undefined && bad >= 0) return Promise.reject(new Error(`[map-jr-gl] E4263 updateData("${id}"): the added feature ${bad} has no id, so nothing was changed. Give each added feature an "id", or the property that the promoteId of the source names.`));
        if (!url || data) return this.setGeoJSON(id, applyDiff(data, diff, raw.promoteId));
        // (A URL: the diffs that arrive while it loads are applied in order to the one answer. A newer `setData`, or
        // the removal of the source, drops them.)
        const queued = this.diffQueues.get(id);
        if (queued?.call === call && queued.raw === raw) { queued.diffs.push(diff); return queued.p; }
        const q = {call, raw, diffs: [diff], p: undefined as unknown as Promise<void>, drop: () => {}};
        const apply = (d?: unknown) => {
            if (this.diffQueues.get(id) === q) this.diffQueues.delete(id);
            if (this.removed || this.rawStyle?.sources[id] !== raw || (this.dataCalls.get(id) ?? 0) !== call) return;
            return this.setGeoJSON(id, q.diffs.reduce((d, f) => applyDiff(d, f, raw.promoteId), d));
        };
        // (A newer `setData` calls `drop`: the promise resolves then, also when the request of the style goes on.)
        q.p = Promise.race([new Promise<void>(done => { q.drop = done; }), (async () => {
            // (The style asks for a new source in a microtask, or after the code of its projection has loaded. These two waits come after that, also for a call from a listener of `sourcedataloading`.)
            await null;
            await projectionWait(this.projectionType);
            // (The request of `setData` or of the style: the diffs are in the data that it draws, #5766. Its owner reports
            // a failure, and the diffs then apply to a source without data. The source has no request only when the style
            // could not be resolved.)
            return asked(raw, url)?.then(apply, () => apply());
        })()]);
        this.diffQueues.set(id, q);
        return q.p;
    }
    /** The diffs of `updateData` that wait for the URL of a GeoJSON source, with the call number they started from. */
    private diffQueues = new globalThis.Map<string, {call: number, raw: object, diffs: GeoJSONDiff[], p: Promise<void>, drop: () => void}>();
    /** The number of the newest call that set the data of each GeoJSON source: an answer for an older call is dropped. */
    private dataCalls = new globalThis.Map<string, number>();
    /** The request of the newest `setData` with a URL of each GeoJSON source, while it loads. */
    private dataAborts = new globalThis.Map<string, AbortController & {failed?: boolean; raw?: object}>();
    /** Whether the URL of the newest `setData` of the source still loads. (Not for a source that the style has no more, or has anew.) */
    private dataLoads = (id: string) => { const a = this.dataAborts.get(id); return !!a && a.raw === this.rawStyle?.sources[id]; };
    /** The URL that had not answered when the newest `setData` with a URL replaced it, with the request of the style for it, of each source. */
    private geoLast = new globalThis.Map<string, {url: string; p?: Promise<unknown>}>();
    /** The source objects that the map copied from the description and may change (#857). */
    private ownSources = new WeakSet<object>();
    /** Fires `sourcedata` and `data` when a source has loaded. (The compat entry fires MapLibre's `sourceDataType` events before them.) */
    protected loadedEvents(id: string) {
        for (const type of ['sourcedata', 'data']) this.fire(type, {dataType: 'source', sourceId: id, isSourceLoaded: true, source: this.rawStyle.sources[id]});
    }
    /** The events of a source that starts to load: `addSource`, each new source of a style, and new GeoJSON data (#5408). */
    private sourceLoading(id: string) {
        for (const type of ['sourcedataloading', 'dataloading']) this.fire(type, {dataType: 'source', sourceId: id, isSourceLoaded: false, source: this.rawStyle.sources[id]});
    }
    /** The GeoJSON of a URL. (Without a signal, the page waits for the answer: `getData`.) */
    private async geoJSONOf(url: string, signal?: AbortSignal) {
        const res = await this.fetchAs('Source', signal && this.gone.signal)(url, {signal});
        if (!res.ok) throw httpError('GeoJSON', url, res.status);
        return readJSON(res, MAX_GEOJSON_BYTES, 'GeoJSON', url);
    }
    private async setGeoJSON(id: string, data: unknown) {
        this.dataCalls.set(id, (this.dataCalls.get(id) ?? 0) + 1);
        // (The diffs of `updateData` that wait for an older call are dropped. Their promise resolves without a change.)
        this.diffQueues.get(id)?.drop();
        this.diffQueues.delete(id);
        this.uncoverSoon();
        // (A copy: the source object can be the application's own, from the description, and the map does not change it (#857).)
        // (Copied once: later calls write into the map's copy, so that requests keyed by the source object stay valid.)
        let src = this.rawStyle.sources[id];
        const was = src.data, from = typeof was === 'string' ? absolute(was, baseOf(src, this.styleBase)) : '', had = from ? before(src, from) : {old: was as unknown, done: true, p: undefined};
        // (A source that the map has not copied yet is new: an unanswered URL of a source before it with this id is not its URL.)
        if (!this.ownSources.has(src)) { this.geoLast.delete(id); const copy = {...src}; if (fromApp.has(src)) fromPage(copy); this.ownSources.add(src = this.rawStyle.sources[id] = copy); }
        src.data = data;
        if (typeof data === 'string') fromPage(src);
        this.unloaded(id, true);
        this.sourceLoading(id);
        const failed = this.dataAborts.get(id)?.failed;
        // A request of an older call is no longer wanted: it is aborted.
        this.dataAborts.get(id)?.abort();
        this.dataAborts.delete(id);
        if (typeof data === 'string') {
            const raw = src, url = absolute(data, baseOf(raw, this.styleBase)), ac: AbortController & {failed?: boolean; raw?: object} = Object.assign(new AbortController(), {raw}), old = had.old ?? {type: 'FeatureCollection', features: []};
            // (The source was removed, or its data was set again since, also to the same URL: this answer is old.)
            const stale = () => ac.signal.aborted || this.removed || this.rawStyle?.sources[id] !== raw;
            this.dataAborts.set(id, ac);
            // The URL that had not answered yet when this one replaced it: its data is what the source has when this one fails.
            // (A URL that has just failed, while the request before it is asked again, is not asked once more.)
            const last = had.done ? undefined : failed || from === url ? this.geoLast.get(id) : {url: from, p: had.p};
            if (last) this.geoLast.set(id, last); else this.geoLast.delete(id);
            // (A file that does not load is an `error` event, as in MapLibre GL JS, and not a promise that rejects, #5486. The source keeps
            // its data, which the engine gets once more, so that the source counts as loaded and the map becomes idle; #5745.)
            const load = async () => {
                // (A listener of `error` can set other data at once: the URL counts as failed before the event.)
                try { return await this.geoJSONOf(url, ac.signal); } catch (error) { ac.failed = true; if (!stale()) this.fire('error', {error, sourceId: id}); }
                // (The request of the style reports its own failure.)
                if (last && !stale()) try { return await (last.p ?? this.geoJSONOf(last.url, ac.signal)); } catch (error) { this.geoLast.delete(id); if (!last.p && !stale()) this.fire('error', {error, sourceId: id}); }
                return old;
            };
            const p = new Promise<unknown>(done => { ac.signal.onabort = () => done(old); load().then(done); });
            // A change of the style sends the data of the source again: it must be this data, and it makes no second request.
            share(raw, url, p, had.old);
            data = await p;
            // (The signal lives as long as the response: its listener would keep the data from before, after each URL that fails.)
            ac.signal.onabort = null;
            if (stale()) return;
            this.dataAborts.delete(id);
            this.geoLast.delete(id);
        }
        // (Calls in the same task send only the last data of each source: the tile workers index it once.)
        // (While a change of the style is on its way, the engine may not know the source yet, and that change carries
        // older data: the data waits and is sent after that change.)
        if (!this.geoQueued) { this.geoQueued = true; queueMicrotask(() => { this.geoQueued = false; if (this.restyled === this.restyles) this.sendGeo(); }); }
        this.geoPending.set(id, data);
        this.geoSet(id);
        this.geoTurns.set(id, this.restyles);
    }
    private sendGeo() {
        // (Data that comes before the engine is there waits: `start` sets `resolved` once its URLs have answered, and a worker that cannot draw loses what it got, #5818.)
        if (!this.ready) return;
        const sent = this.geoSent ??= geoOf(this.resolved);
        let left = false;
        // (Data from `setData` is always sent, also the same object again: it can have changed in place.)
        // One update of each source is on its way to the tile workers at a time, and a newer one replaces the one that
        // waits, as in MapLibre GL JS. Without this, a page that sets data in each frame fills the queue of a worker
        // engine with copies of the data, and the engine draws no frame until the updates stop (#856).
        for (const [source, d] of this.geoPending) {
            if (this.geoBusy.has(source)) continue;
            this.geoPending.delete(source);
            if (!this.rawStyle?.sources[source]) continue;
            // (The engine does not have a source whose first URL failed, nor its layers: a change of the style brings both, with this data, #5795.)
            if (!this.resolved?.sources[source]) { left = true; continue; }
            this.geoBusy.add(source);
            // (An engine in a worker gets the data as JSON text and passes it on to the tile workers. A
            // structured clone of the objects would be read in the engine and written as text there again; #2981.
            // A new engine, after a fall back or a restart, gets the objects from `resolved` below. Data that
            // JSON refuses, as a cycle or a BigInt, is reported here: the tile workers could not get it either.)
            let json: string | undefined;
            if (this.renderer === 'worker' && d && typeof d === 'object') try { json = JSON.stringify(d); } catch (e) { this.notCopied({type: 'geojson', source, data: d}, e, e); continue; }
            this.post(json ? {type: 'geojson', source, json} : {type: 'geojson', source, data: d});
            const set = this.geoSets?.get(source);
            if (set) { set.seq = this.geoSeq; if (set.from === Infinity) set.from = this.geoSeq; }
            const old = sent.get(source), src = this.resolved?.sources[source];
            if (old) old.data = d;
            // (A new engine, after a fall back or a restart, starts with `resolved`: it must have this data; #852.)
            if (src?.type === 'geojson') this.resolved.sources[source] = {...src, data: d};
        }
        if (left) this.restyle(true);
    }
    /**
     * The data of each GeoJSON source that the engine has, and its options as text. `undefined`: as in `resolved` (the
     * style that a new engine starts with; `resend` sets it so).
     */
    private geoSent?: globalThis.Map<string, {data: unknown, key: string}>;
    /** The newest data of each GeoJSON source that waits to be sent to the engine at the end of the task. */
    private geoPending = new globalThis.Map<string, unknown>();
    /** The GeoJSON sources whose last data the engine has not yet indexed (see `geojsonDone`). */
    private geoBusy = new Set<string>();
    private geoQueued = false;
    /** The change of the style (`restyles`) at the time of the `setData` that waits in `geoPending`, for each source. */
    private geoTurns = new globalThis.Map<string, number>();
    // (A copy of the description: the map keeps the network result of a source by this object, and another map that is
    // given the same object must have its own. The data of a GeoJSON source is not copied.)
    // (A source that replaces one of the same id keeps the fade of its raster layers, which stay: #4741.)
    addSource(id: string, source: object) { return this._putSource(id, source); }
    /** @internal Adds or replaces a source of the style. The main API calls it: `addSource` of the compat entry throws for an id that exists. */
    _putSource(id: string, source: object) { return this.editStyle(s => { if (!s.sources[id]) delete this.sourceFade?.[id]; s.sources[id] = fromPage({...source}); }, id); }
    removeSource(id: string) { return this.editStyle(s => { delete s.sources[id]; delete this.sourceFade?.[id]; this.geoLast.delete(id); }); }
    addLayer(layer: {id: string}, beforeId?: string) {
        return this.editStyle(s => { s.layers.splice(beforeId ? this.layerIndex(s, beforeId) : s.layers.length, 0, layer); });
    }
    removeLayer(id: string) { return this.editStyle(s => { s.layers.splice(this.layerIndex(s, id), 1); }); }
    /** Changes the zooms at which a layer is drawn, without a new style. `undefined` or `null` removes the bound. */
    setLayerZoomRange(id: string, minzoom?: number | null, maxzoom?: number | null) {
        return this.editStyle(s => {
            const l = s.layers[this.layerIndex(s, id)];
            if (minzoom == null) delete l.minzoom; else l.minzoom = minzoom;
            if (maxzoom == null) delete l.maxzoom; else l.maxzoom = maxzoom;
        });
    }

    private setProp(group: 'paint' | 'layout', layerId: string, name: string, value: unknown) {
        // (The engine works out whether this needs tiles rebuilt: per-feature values are baked into their buffers.)
        return this.editStyle(s => {
            const l = s.layers[this.layerIndex(s, layerId)];
            // (As in MapLibre GL JS, a new `raster-fade-duration` becomes the fade of the source of the layer: see `sourceFade`.)
            if (name === 'raster-fade-duration' && l.type === 'raster' && this.sourceFade && !equal(l.paint?.[name], value)) this.sourceFade[l.source] = value;
            (l[group] ??= {})[name] = value;
        });
    }
    /** Sets a paint property of a layer. */
    setPaintProperty(layerId: string, name: string, value: unknown) { return this.setProp('paint', layerId, name, value); }
    /** Sets a layout property of a layer. */
    setLayoutProperty(layerId: string, name: string, value: unknown) {
        if (name === 'visibility') { this.toggled.add(layerId); this.keepForQuery(layerId); }
        return this.setProp('layout', layerId, name, value);
    }
    /**
     * The visibility and the filter that a layer had before the last `setLayoutProperty` of `visibility` or `setFilter`, until the next
     * `idle`. MapLibre GL JS answers `queryRenderedFeatures` from the tiles that are drawn, which are built with the old
     * values until the source reloads, so the query keeps using them until then (#2364).
     */
    private queryStale = new globalThis.Map<string, {visibility: unknown; filter: unknown}>();
    /** @internal Only the compat entry keeps the old values (MapLibre GL JS behavior); the main API answers with the current ones. */
    protected keepsOldQuery = false;
    /** @internal Called when the old values of the queries are dropped at `idle`. */
    protected staleCleared() {}
    private keepForQuery(id: string) {
        if (!this.keepsOldQuery) return;
        const l = this.rawStyle?.layers.find((l: any) => l.id === id);
        if (l && !this.queryStale.has(id)) this.queryStale.set(id, {visibility: l.layout?.visibility, filter: l.filter});
    }
    /** The layers that the page has hidden or shown. Their tiles are built also while they are hidden: the next change is at once. */
    private toggled = new Set<string>();
    /** The layers that the engine hides after the last style, as it reported them (#1032). */
    private hidden = new Set<string>();
    /** Sets the filter of a style layer. */
    setFilter(layerId: string, filter: unknown) { this.keepForQuery(layerId); return this.editStyle(s => { s.layers[this.layerIndex(s, layerId)].filter = filter; }); }

    /**
     * Adds the style sheet of the container, the controls and the message of `cannotShow` to the root node of the
     * container, once for each root: the document, or the shadow root of a map inside one (#47). A container that is
     * not in a document yet gets it in the page, and again in its root when it is attached (the resize observer).
     */
    /** @internal (`node`: a shadow root inside the container that shows a part of the map.) */
    _styles(node = this.container.getRootNode() as Document | ShadowRoot) {
        const root = node.nodeType === 9 || (node as ShadowRoot).host ? node : document;
        const doc = root.ownerDocument ?? root as Document;
        // (The main API adds a second sheet with its look, `css`, which goes after the first.)
        [CONTROL_CSS + LAST_CSS, this.options.css].forEach((css, i) => {
            if (!css) return;
            // A constructed style sheet is not subject to `style-src`. One sheet serves each root of its document.
            if (root.adoptedStyleSheets) try {
                const own = sheets.get(doc) ?? sheets.set(doc, []).get(doc)!;
                let sheet = own[i];
                if (!sheet) { sheet = own[i] = new doc.defaultView!.CSSStyleSheet(); sheet.replaceSync(css); }
                if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
                return;
            } catch { /* a browser without constructable style sheets uses a <style> element */ }
            // A sheet that `style-src` blocked has no `sheet`: a map with another `nonce` replaces it (#2435).
            const id = 'map-jr-control-css' + (i ? '-2' : ''), old = root.getElementById(id) as HTMLStyleElement | null;
            if (!old || !old.sheet && this.options.nonce && old.nonce !== this.options.nonce) {
                old?.remove();
                const el = Object.assign(doc.createElement('style'), {id, textContent: css});
                if (this.options.nonce) el.nonce = this.options.nonce;
                ((root as Document).head ?? root).appendChild(el);
            }
        });
    }

    // ---- controls ----
    private corners: Partial<Record<ControlPosition, HTMLElement>> = {};
    protected controls = new globalThis.Map<Control, HTMLElement>();
    addControl(control: Control, position?: ControlPosition) {
        const pos = position ?? control.getDefaultPosition?.() ?? 'top-right';
        const corner = this.corners[pos];
        if (!corner) throw new Error(`[map-jr-gl] E269 addControl(): "${pos}" is not a position. Write "top-left", "top-right", "bottom-left" or "bottom-right".`);
        const el = control.onAdd(this);
        adoptClasses(el); // a control written for MapLibre GL JS gets this library's styles
        this.controls.set(control, el);
        corner.appendChild(el);
        return this;
    }
    /** Removes a control that `addControl` added. */
    removeControl(control: Control<any>) {
        if (this.controls.delete(control)) control.onRemove(this);
        return this;
    }

    // ---- fonts and images ----
    /** Only in this library: loads more web fonts for labels after the map is created. See the option `fonts`. */
    addFonts(faces: FontFaces) { const fonts = fontFaces(faces, document.baseURI); this.fontsAdded.push(...fonts); this.post({type: 'fonts', fonts}); return this; }
    /** What `addFonts` was given: a new engine gets it again. */
    private fontsAdded: FontSource[] = [];

    /**
     * Adds an image for `icon-image` under `name`, and returns a promise of the map. `source` may be an SVG document (rasterized at the
     * screen's pixel density, so it stays sharp), an image URL, or anything drawable such as an ImageBitmap or canvas.
     * `width`/`height` are the display size in CSS pixels; they default to the image's natural size.
     *
     * An SVG document with slots (`{{name}}`) is a template. It is drawn one time for each different set of values that
     * the features of a layer give its slots: see "images" in docs/reference/description.md.
     */
    addImage(name: string, source: string | CanvasImageSource | ImageData | {width: number; height: number; data: Uint8Array | Uint8ClampedArray}, options: ImageOptions = {}) { return this.putImage(name, source, options); }
    /** Throws when raw pixels do not have width × height × 4 values. Both entries call it before anything else, so that the compat entry throws as MapLibre GL JS does (#2233). */
    protected checkPixels(name: string, source: Parameters<Map['addImage']>[1], method = 'addImage') {
        const data = typeof source == 'object' && 'data' in source ? (source as {data?: {length?: unknown}}).data : undefined;
        if (typeof data?.length != 'number') return;
        const {width, height} = source as {width: number; height: number};
        const length = data.length, expected = width * height * 4;
        if (length !== expected) throw new Error(`[map-jr-gl] E2233 ${method}("${name}"): the data has ${length} values, but an image of ${width}×${height} needs ${expected} (width × height × 4, RGBA). Pass an array of that length.`);
    }
    /**
     * `variant`: the image is one variant of a template, and the function says whether its template is still the one
     * that the map has. A variant is not an image that the page added, and it is not looked at for slots.
     * `again`: the entry of `imageInputs` that a new engine gets (`imagesAgain`). It is no change of the image, so it does not
     * stop a newer one that loads, and it is too late when that one is stored.
     */
    protected putImage(name: string, source: Parameters<Map['addImage']>[1], options: ImageOptions, variant?: () => boolean, update?: boolean, again?: [unknown, unknown]): Promise<this> {
        // (The engine asks for a variant again after a new style, also while the first drawing of it waits: that one is then too late, and this one takes its place.)
        // (An image that the map has and the engine was not given is a changed one, see `_redraw`: `idle` waits for its URL too, #5531.)
        // (So does the image that replaces it while it loads. An image that is replaced two times in a row before one of them
        // has loaded holds no more, so that an image that changes all the time does not hold `idle`, #4980.)
        const before = this.imagesComing.get(name);
        const waits = this.firstDrawings.get(name), changed = !again && (this._held.has(name) || this.imageNames.has(name) && (!this.engineImages.has(name) || !!waits && !(isSVG(source) && isSVG(waits.source))));
        const first = again || changed || !this.engineImages.has(name) || waits?.source === source && waits.turn === this.imageTurns.get(name);
        const put = this.loadImageOf(name, source, options, variant, update, again);
        this.engineImages.add(name);
        if (!variant && !again) {
            const coming: [typeof source, ImageOptions, boolean] = [source, options, !!before], done = () => { if (this.imagesComing.get(name) === coming) { this.imagesComing.delete(name); this.firstDrawings.delete(name); } }; // (an older one that never ends counts no more)
            this.imagesComing.set(name, coming);
            put.then(done, done);
        }
        // (A new engine that gets the old image again still waits for the one that replaces it.)
        if (first && (changed || isSVG(source)) && !(changed && before?.[2]) && !(again && waits && this.imagesComing.has(name))) {
            const drawing = {turn: this.imageTurns.get(name)!, source};
            this.firstDrawings.set(name, drawing);
            const done = () => { if (this.firstDrawings.get(name) === drawing) this.firstDrawings.delete(name); };
            // (After the caller has removed an image that failed: the `idle` that waited is then old.)
            put.then(done, done).then(() => this.idleAgain());
            // (The limit of 10 s starts with a report of the engine, and a request can take longer.)
            if (changed && !isSVG(source) && this.idleNow()) this.triggerRepaint();
        } else if (changed && before?.[2] && this.idleLater) this.triggerRepaint(); // (the `idle` that waited for the one before comes now)
        return put;
    }
    private async loadImageOf(name: string, source: Parameters<Map['addImage']>[1], options: ImageOptions, variant?: () => boolean, update?: boolean, again?: [unknown, unknown]): Promise<this> {
        if (!update) this.sendUpdates();
        this.checkPixels(name, source);
        let drawable: CanvasImageSource | undefined, width = options.width, height = options.height, sourceWidth = 0, w = 0, h = 0;
        const turn = again ? 0 : this.imageTurn(name), late = () => this.removed || (again ? this.imageInputs.get(name) !== again : this.imageTurns.get(name) !== turn);
        if (!variant) {
            const slots = isSVG(source) ? templateSlots(source) : [], before = this.templates.get(name);
            if (slots.length) {
                this._held.delete(name); this.retired.delete(name);
                this.templates.set(name, {svg: source as string, options, slots, count: 0});
                this.imageNames.add(name);
                this.imageInputs.set(name, [source, options]);
                this.sendTemplates(name, String(before?.slots) !== String(slots));
                return this;
            }
        }
        if (typeof source === 'string') {
            const img = new Image();
            let pic: HTMLImageElement | ImageBitmap = img, vector = true;
            if (isSVG(source)) {
                const [w, h] = svgSize(source);
                width ??= w; height ??= h;
                img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sizedSVG(source, width, height));
            } else {
                // (The request goes through `transformRequest` and the protocols with the kind `Image`, as in MapLibre GL JS.
                // A protocol can answer with a decoded image, #651.)
                // The file is fetched once, as `loadImage` of MapLibre GL JS fetches it (CORS as for an image with `crossOrigin`).
                // An SVG file is read as text, so that it has the size of an SVG given as text, also when it has only a
                // `viewBox` (#2828). An image draws it, as it draws an SVG given as text: it loads no other file.
                const res = await this.fetchAs('Image')(source);
                if (!res.ok) throw httpError('image', source, res.status);
                // (The file is bounded as an image of a sprite is: in bytes, and in pixels by its header, #4068.)
                const bitmap = (res as {image?: ImageBitmap}).image, bytes = bitmap ? undefined : await readBody(res, MAX_TILE_BYTES, 'image', source), size = bytes && imageSize(bytes);
                if (size) checkImage(size[0], size[1], MAX_IMAGE_PIXELS, 'image', source);
                const blob = bytes && new Blob([bytes as BlobPart], {type: res.headers?.get('content-type') ?? ''});
                let svg = blob && blob.size <= MAX_SVG && (!blob.type || blob.type.includes('svg')) ? await blob.text() : '';
                svg = /^\s*</.test(svg) ? svg.slice(Math.max(0, svg.search(/<svg\b/i))) : '';
                if (bitmap) pic = bitmap, vector = false;
                else if (svg) {
                    this.svgURLs.add(source);
                    const [w, h] = svgSize(svg);
                    width ??= w; height ??= h;
                    try { img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sizedSVG(svg, width, height)); } catch { img.src = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'})); }
                } else img.src = URL.createObjectURL(blob!), vector = false;
            }
            if (pic === img) try { await img.decode(); } finally { if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src); }
            // (While the image loaded, the map was removed, or the name got another image or was removed.)
            if (late()) return this;
            sourceWidth = pic === img ? img.naturalWidth : pic.width;
            const sourceHeight = pic === img ? img.naturalHeight : pic.height;
            width ??= sourceWidth / (options.pixelRatio ?? 1); height ??= sourceHeight / (options.pixelRatio ?? 1);
            drawable = pic;
            // A raster image is stored at its own size, as in MapLibre GL JS: drawn first at the size of the screen, it
            // was filtered twice and drew blurred (#1739). SVG is drawn at the size of the screen.
            if (!vector) w = sourceWidth, h = sourceHeight;
        } else if ('data' in source) {
            if (typeof (source.data as {length?: unknown})?.length !== 'number') throw new Error(`[map-jr-gl] E464 addImage("${name}"): images that draw themselves with WebGL (renderWithWebGL) are not supported. Pass pixels, a canvas, an image or SVG text.`);
            // Raw pixels, as MapLibre accepts (ImageData or {width, height, data}). They are stored at their own size, as in
            // MapLibre GL JS, and premultiplied directly below: scaling them to the screen adds no detail, and at a pixel
            // ratio of 3 it sent 9 times the bytes for each updateImage (#979). (`checkPixels` has checked the length.)
            sourceWidth = source.width;
            width ??= source.width / (options.pixelRatio ?? 1); height ??= source.height / (options.pixelRatio ?? 1);
            w = source.width; h = source.height;
        } else {
            drawable = source;
            sourceWidth = w = (source as ImageBitmap).width as number; h = (source as ImageBitmap).height as number;
            width ??= sourceWidth / (options.pixelRatio ?? 1); height ??= h / (options.pixelRatio ?? 1);
        }
        if (!w) { w = Math.ceil(width * this.dpr); h = Math.ceil(height * this.dpr); }
        // The size of the canvas comes from the image or from its width and height, which a style can give (#4068).
        if (w * h > MAX_IMAGE_PIXELS) throw new Error(`[map-jr-gl] E4068 The image "${name}" needs ${w} x ${h} pixels, more than ${MAX_IMAGE_PIXELS}. Give it a smaller width and height, or a smaller file.`);
        // A browser that adds noise to `getImageData` (Helium, a Chromium browser, does) reads the canvas through WebGL
        // (`pixels`). The read is in exact-pixels.ts, which loads only in such a browser (#431).
        if (drawable && canvasDistorted() && !exact) {
            exact = await import('../tiles/exact-pixels.ts');
            if (late()) return this;
        }
        const store = () => {
            // (The images that a restart gives to the new engine again, and the variants that this engine asks for, are no change by the page.)
            if (!again && !(variant && this.restarting)) this.uncoverSoon();
            return this.storeImage(name, source, options, !variant, update, drawable, width!, height!, sourceWidth, w, h);
        };
        // An image that was loaded waits for its turn to be drawn: during a zoom, the variants of templates and the
        // images of a resolver load many at once (#4541). Pixels, a canvas or a bitmap are stored in this call.
        return typeof source === 'string' ? this.budgeted(() => late() || variant?.() === false ? this : store()) : store();
    }
    /** Reads the pixels of an image that `putImage` has loaded and sends them to the engine. `added`: the page added the image (it is not a variant). */
    private storeImage(name: string, source: Parameters<Map['addImage']>[1], options: ImageOptions, added: boolean, update: boolean | undefined, drawable: CanvasImageSource | undefined, width: number, height: number, sourceWidth: number, w: number, h: number) {
        let data: Uint8Array;
        // An image of another origin that was loaded without CORS taints the canvas, and its pixels cannot be read: the call
        // fires `error` and adds nothing, where the error escaped unhandled before (#4073).
        try { data = drawable ? pixels(this.scratch[0] ??= document.createElement('canvas'), drawable, w, h) : premultiply((source as {data: ArrayLike<number>}).data); }
        catch (cause) {
            if ((cause as Error)?.name !== 'SecurityError') throw cause;
            this.fire('error', {error: new Error(`[map-jr-gl] E24073 addImage("${name}"): the image comes from another origin without CORS, so its pixels cannot be read. Load it with crossOrigin = "anonymous" from a server that sends Access-Control-Allow-Origin, or pass its URL to addImage().`, {cause})});
            return this;
        }
        // Stretch ranges and the content box are given in the source image's pixels; the stored copy may be another size.
        const k = sourceWidth ? w / sourceWidth : 1, scale = (v?: number[]) => v?.map(n => n * k);
        if (added) { this.imageNames.add(name); this.imageInputs.set(name, [source, options]); this._held.delete(name); this.retired.delete(name); }
        this.post({type: 'image', name, w, h, width, height, data, stretchX: options.stretchX?.map(r => scale(r) as [number, number]), stretchY: options.stretchY?.map(r => scale(r) as [number, number]),
            content: scale(options.content) as [number, number, number, number] | undefined, textFitWidth: options.textFitWidth, textFitHeight: options.textFitHeight, sdf: options.sdf, update, fromRender: this.fromRender || undefined}, [data.buffer]);
        // (The icons of a template stay until the image that replaces it is here. It goes first: tiles that are built before it have no icon, #5532.)
        if (added && this.templates.delete(name)) this.sendTemplates(name, true);
        return this;
    }
    /** Removes an image that `addImage` added. */
    removeImage(name: string) {
        this.unlistImage(name);
        this._held.delete(name); this.retired.delete(name);
        if (this.templates.delete(name)) this.sendTemplates(name, true);
        this.post({type: 'removeImage', name});
        return this;
    }
    private unlistImage(name: string) {
        this.sendUpdates();
        this.imageTurn(name); this.givenAgain.delete(name); this.imageNames.delete(name); this.imageInputs.delete(name); this.imagesComing.delete(name);
    }
    // A new style takes its images from the page at once, and from the picture later (#5718). `_held`: the names that the new style has
    // too, with what the page gave: the engine keeps their pixels. `retired`: the others, which the engine gets with the new style.
    /** @internal */ _held = new globalThis.Map<string, [Parameters<Map['addImage']>[1], ImageOptions]>();
    private retired = new Set<string>();
    /** @internal */
    _forgetImage(name: string, again?: boolean) {
        const given = again ? this.imageInputs.get(name) ?? this._held.get(name) : undefined;
        this.unlistImage(name);
        if (given) { this._held.set(name, given); this.retired.delete(name); } else { this._held.delete(name); this.retired.add(name); }
    }
    /** @internal Gives the page an image of `_held` back, when the new style has it with the same picture: nothing is loaded or sent. */
    _restoreImage(name: string, source: unknown, options: object) {
        const old = this._held.get(name);
        if (!old || old[0] !== source || JSON.stringify(old[1]) !== JSON.stringify(options)) return false;
        this._held.delete(name); this.imageNames.add(name); this.imageInputs.set(name, old);
        return true;
    }
    /** The engine draws each of these images until the tiles of the style that it has now are built. */
    private sendRetired() {
        for (const name of this.retired) {
            if (this.templates.delete(name)) this.sendTemplates(name, true);
            this.post({type: 'removeImage', name, later: true});
        }
        this.retired.clear();
    }
    /** The sources that `updateImage` got in this task, by image name (see `updateImage`). */
    protected updates = new globalThis.Map<string, Parameters<Map['addImage']>[1]>();
    /** Two canvases that scale images: one holds raw pixels, and the other draws at the stored size. */
    private scratch: HTMLCanvasElement[] = [];
    protected sendUpdates() {
        if (!this.updates.size) return;
        const list = [...this.updates];
        this.updates.clear();
        for (const [name, source] of list) if (!this.removed && this.imageNames.has(name)) this.putImage(name, source, this.imageInputs.get(name)?.[1] ?? {}, undefined, true);
    }
    /** Whether the map has an image with this name, from `addImage` or from a sprite. */
    hasImage(name: string) { return this.imageNames.has(name) || this.spriteNames.includes(name); }
    /**
     * Sets a function that supplies images on demand, as in MapLibre GL JS. When a style asks for an `icon-image` nothing provides, the resolver is called with
     * its name and may call `addImage` (it can be async). This is how generated icons such as highway shields work:
     * encode what to draw in the name, and build the SVG for it here. `later` is true for a name after the first of a
     * `coalesce` of images that the map has none of (#2827).
     */
    setMissingStyleImageResolver(resolver: ((id: string, later?: boolean) => void | Promise<void>) | null) { this.imageResolver = resolver; return this; }

    // ---- queries ----
    /** (`then` makes the result from the answer. The promise that the caller gets is kept, so that `drop` can find it.) */
    protected ask<T, R = T>(command: (id: number) => Command, then?: (answer: T) => R): Promise<R> {
        const id = this.nextQuery++;
        const answer = new Promise<T>((resolve, reject) => this.pending.set(id, {resolve, reject}));
        const result = then ? answer.then(then) : answer as unknown as Promise<R>;
        const entry = this.pending.get(id)!, c = command(id);
        entry.result = result; entry.sent = c;
        if (this.removed) this.drop('was removed'); else this.post(c);
        return result;
    }
    /** @internal For the benchmark page (#360): the engine fires a `tile` event for each step of a tile and for each frame. */
    _tileReport(on: boolean) { this.tapped = on; this.post({type: 'tileReport', on}); }
    private tapped = false;
    /** Rejects the queries that have no answer yet. The engine that had them is gone, so no answer can come. */
    private drop(why: string) {
        // (After `remove()`, a query that nobody awaits is not an unhandled rejection of the page: a caller that awaits
        // still gets the error, but the page that forgot the query does not hear of it, as with MapLibre's synchronous queries.)
        for (const p of this.pending.values()) { if (why === 'was removed') p.result?.catch(() => {}); p.reject(new Error(`[map-jr-gl] E10022 The query has no answer: the map ${why}.`)); }
        this.pending.clear();
    }

    /**
     * Only in this library: returns a promise of the features that the style layers draw, the top one first. `MapInstance.queryFeatures` of the main API is this method.
     * `at` is a point of the screen (`{x, y}`), a position (`[lng, lat]`), a rectangle of the screen (two points), or
     * nothing for the whole map; the options can come in its place (`queryFeatures({layers})`).
     */
    queryFeatures(at?: FeaturePlace | LngLatLike | FeatureOptions, o: FeatureOptions = {}): Promise<RenderedFeature[]> {
        if (isOptions(at)) { o = at as FeatureOptions; at = undefined; }
        // (At a point the default radius is 0, as in MapLibre GL JS: each layer adds how far it draws from its geometry; #4745.)
        const corners = Array.isArray(at) && typeof at[0] !== 'number' ? at as {x: number; y: number}[] : undefined, r = o.radius ?? 0;
        const place = at && !corners ? at as LngLatLike | {x: number; y: number} : undefined;
        const p = place ? 'x' in place ? place : this.project(place) : undefined;
        return this.queryLayers(p ? [[p.x - r, p.y - r], [p.x + r, p.y + r]] : corners as [PointLike, PointLike] | undefined, {layers: o.layers, filter: o.filter});
    }

    /**
     * Only in this library: returns a promise of the features in the data of a source. They need no style layer, and at a position they need not
     * be on the screen (the tile is fetched if necessary). `at` is a point of the screen or a position, or nothing for the
     * tiles of the view; the options can come in its place. `MapInstance.querySource` of the main API is this method.
     */
    querySource(sourceId: string, at?: FeaturePlace | LngLatLike | SourceOptions, o: SourceOptions = {}): Promise<QueriedFeature[]> {
        if (isOptions(at)) { o = at as SourceOptions; at = undefined; }
        const corners = Array.isArray(at) && typeof at[0] !== 'number' ? at as {x: number; y: number}[] : undefined;
        const place = at && !corners ? at as LngLatLike | {x: number; y: number} : undefined;
        if (place) {
            const [lng, lat] = 'x' in place ? this.tr.unproject(place.x, place.y) : toLngLat(place);
            return this.ask(id => ({...o, sources: [sourceId], type: 'query', id, lng, lat, radius: o.radius ?? 3}));
        }
        const sets = (o.sourceLayers ?? [undefined]).map(sourceLayer => ({layer: '', source: sourceId, sourceLayer, filter: o.filter, radius: 0}));
        const box: [number, number, number, number] = corners ? [corners[0].x, corners[0].y, corners[1].x, corners[1].y] : [0, 0, this.tr.width, this.tr.height];
        return this.ask<QueriedFeature[]>(id => ({type: 'queryRendered', id, box, sets, geometry: o.geometry}));
    }

    /**
     * The features that the style layers draw at a point or in a rectangle of the screen (the whole map when no
     * geometry is given), from the top layer down. The arguments and the features are those of MapLibre GL JS.
     *
     * The tile data is in a worker, so the complete result is a promise: `await map.queryRenderedFeatures(...)`.
     * The value is also an array, for code that uses the result at once as MapLibre permits. As an array it has the
     * features of the GeoJSON sources whose data is in the style (which the page can read itself), and not those of
     * tile sources. Plugins that draw and edit on the map query their own GeoJSON sources in this way.
     */
    /** What a query for drawn features needs: the rectangle of the screen, the layers to ask, and how to make the result. */
    protected rendered(geometry?: PointLike | [PointLike, PointLike] | RenderedQueryOptions, options: RenderedQueryOptions = {}) {
        const point = (p: PointLike): [number, number] => Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y];
        const isPoint = (g: unknown): g is PointLike => !!g && (Array.isArray(g) ? typeof g[0] === 'number' : typeof (g as {x?: unknown}).x === 'number');
        let box: [number, number, number, number];
        if (isPoint(geometry)) { const [x, y] = point(geometry); box = [x, y, x, y]; }
        else if (Array.isArray(geometry)) { const [a, b] = [point(geometry[0] as PointLike), point(geometry[1] as PointLike)]; box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
        else { box = [0, 0, this.tr.width, this.tr.height]; if (geometry) options = geometry as RenderedQueryOptions; }
        const only = options.layers ? new Set(options.layers) : null, z = this.tr.zoom, layers: any[] = this.rawStyle?.layers ?? [];
        const number = (v: unknown, fallback: number) => typeof v === 'number' ? v : fallback;
        // (As `sizeOf` of `src/tiles/query.ts`, which the page script does not load: half of the width, or of the gap and two widths.)
        const lineReach = (w: number, gap: number) => (gap > 0 ? gap + 2 * w : w) / 2;
        // A circle or line layer whose size is not a number (an expression or a function) is tested with the size of
        // each feature at the zoom of the map, as in MapLibre GL JS: the worker evaluates it (`QuerySet.size`).
        const size = (l: any): QuerySet['size'] => {
            // (A line with `line-offset` is moved by the worker too: the size carries the offset.)
            const line = l.type === 'line', o = line ? l.paint?.['line-offset'] : undefined, ab = line ? [l.paint?.['line-width'], l.paint?.['line-gap-width']] : l.type === 'circle' ? [l.paint?.['circle-radius'], l.paint?.['circle-stroke-width']] : l.type === 'heatmap' ? [l.paint?.['heatmap-radius'] ?? 30, 0] : [];
            // (Of a building: its height and its base, which the query needs also when they are numbers.)
            if (l.type === 'fill-extrusion') return {a: l.paint?.['fill-extrusion-height'] ?? 0, b: l.paint?.['fill-extrusion-base'] ?? 0, zoom: z};
            return o || ab.some(v => v !== undefined && typeof v !== 'number') ? {line, a: ab[0], b: ab[1], o, zoom: z} : undefined;
        };
        // A circle, fill, line or fill extrusion is drawn moved by its `*-translate` (pixels; with the anchor `map` they turn
        // with the bearing), and is found where it is drawn, as in MapLibre GL JS.
        // `*-translate` depends on the zoom only (style specification), so the page evaluates it at the zoom of the map:
        // a literal, `literal`, an `interpolate` or `step` on `zoom`, or a function with `stops`.
        const atZoom = (v: any): unknown => {
            const stops: any[] | undefined = Array.isArray(v) ? (v[0] === 'interpolate' && v[2]?.[0] === 'zoom' ? v.slice(3) : v[0] === 'step' && v[1]?.[0] === 'zoom' ? [-Infinity, ...v.slice(2)] : undefined)
                : Array.isArray(v?.stops) ? v.stops.flat(1) : undefined;
            if (!stops) return v?.[0] === 'literal' ? v[1] : v;
            let i = 0;
            while (i + 2 < stops.length && z >= stops[i + 2]) i += 2;
            const a = atZoom(stops[i + 1]), b = atZoom(stops[i + 3]);
            if (v[0] === 'step' || z <= stops[i] || !Array.isArray(a) || !Array.isArray(b)) return a;
            const type = v[1] ?? ['exponential', v.base ?? 1], d = stops[i + 2] - stops[i], base = type[0] === 'exponential' ? +type[1] : 1;
            let t = base === 1 ? (z - stops[i]) / d : (base ** (z - stops[i]) - 1) / (base ** d - 1);
            if (type[0] === 'cubic-bezier') t = bezier(type[1], type[2], type[3], type[4])(t);
            return a.map((x, k) => x + (b[k] - x) * t);
        };
        const shift = (raw: unknown, anchor: unknown): [number, number] | undefined => {
            const t = atZoom(raw), [x, y] = Array.isArray(t) && typeof t[0] === 'number' && typeof t[1] === 'number' ? t : [0, 0];
            if (!x && !y) return undefined;
            const a = anchor === 'viewport' ? 0 : -this.tr.bearing * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
            return [x * c - y * s, x * s + y * c];
        };
        const was = (l: any) => this.queryStale.get(l.id);
        const sets = layers.filter(l => l.source && (!only || only.has(l.id)) && (was(l) ? was(l)!.visibility : l.layout?.visibility) !== 'none' && z >= (l.minzoom || -Infinity) && z < (l.maxzoom || Infinity)
            && this.rawStyle.sources[l.source] && !/raster|image/.test(this.rawStyle.sources[l.source].type) && !/raster|hillshade/.test(l.type)).map(l => ({
            layer: l.id as string, source: l.source as string, sourceLayer: l['source-layer'] as string | undefined, filter: was(l) ? was(l)!.filter : l.filter, also: options.filter,
            // How far from its geometry a feature is drawn, in pixels: half the line width, the circle radius, a part of an icon or text.
            radius: l.type === 'line' ? lineReach(number(l.paint?.['line-width'], 1), number(l.paint?.['line-gap-width'], 0)) : l.type === 'circle' ? number(l.paint?.['circle-radius'], 5) + number(l.paint?.['circle-stroke-width'], 0) : l.type === 'heatmap' ? number(l.paint?.['heatmap-radius'], 30) : l.type === 'symbol' ? 10 : 0,
            size: size(l),
            ring: l.type === 'line', layout: l.type === 'line' ? l.layout : undefined,
            kind: /^(circle|fill)/.test(l.type) ? l.type as 'circle' | 'fill' | 'fill-extrusion' : l.type === 'heatmap' ? 'circle' : undefined,
            // On a tilted map a circle is tested where the shader draws it (see `circleTouches`).
            pitch: l.type === 'circle' ? [l.paint?.['circle-pitch-alignment'] === 'map', l.paint?.['circle-pitch-scale'] !== 'viewport'] as [boolean, boolean] : undefined,
            translate: /^(circle|fill|line|fill-extrusion)$/.test(l.type) ? shift(l.paint?.[`${l.type}-translate`], l.paint?.[`${l.type}-translate-anchor`]) : undefined,
        }));
        const order = new globalThis.Map(layers.map((l, i) => [l.id, i]));
        // (From the top layer down, and in a layer the feature that is drawn last, which is on top, first.)
        // A layer that was removed while the query was in flight has no features in the answer (#705).
        // The buildings of all the fill-extrusion layers come from the nearest to the farthest, as in MapLibre GL JS: one that
        // stands behind a building of a lower layer comes after it.
        const features = (all: FoundFeature[]): RenderedFeature[] => {
            // (Each layer is looked up one time: a rectangle can find thousands of features.)
            const now = new globalThis.Map([...new Set(all.map(f => f.layer!))].map(id => [id, this.getLayer(id)]));
            const found = all.filter(f => now.get(f.layer!)), tall = found.filter(f => f.depth).sort((a, b) => a.depth! - b.depth!), moved = new globalThis.Map<FoundFeature, number>(), at = (f: FoundFeature) => moved.get(f) ?? order.get(f.layer!)!;
            let low = Infinity;
            for (const f of tall) moved.set(f, low = Math.min(low, at(f)));
            return [...tall, ...found.filter(f => !f.depth).reverse()].sort((a, b) => at(b) - at(a)).map(f => ({
                type: 'Feature', id: f.id, geometry: f.geometry!, properties: f.properties, source: f.source, sourceLayer: f.sourceLayer || undefined,
                layer: now.get(f.layer!), state: f.id === undefined ? {} : this.getFeatureState({source: f.source, sourceLayer: f.sourceLayer || undefined, id: f.id}),
            }));
        };
        return {box, sets, features};
    }
    /** The features that the style layers draw in the geometry that `rendered` takes, from the top layer down. */
    private queryLayers(geometry?: PointLike | [PointLike, PointLike], options?: RenderedQueryOptions): Promise<RenderedFeature[]> {
        const {box, sets, features} = this.rendered(geometry, options);
        return sets.length || this.removed ? this.ask(id => ({type: 'queryRendered', id, box, sets, geometry: true}), features) : Promise.resolve([]);
    }



    /** Only in this library: returns a promise of the ground's height in meters at a position. */
    queryElevation(at: LngLatLike | {x: number; y: number}, options: {source?: string; zoom?: number} = {}): Promise<number | null> {
        const [lng, lat] = 'x' in at ? this.tr.unproject(at.x, at.y) : toLngLat(at);
        return this.ask(id => ({type: 'elevation', id, lng, lat, ...options}));
    }

    /** Replaces `<image href="https://...">` inside an SVG with the picture's data (embed-images.ts, which loads for such an SVG). */
    private embedImages(svg: string): string | Promise<string> {
        return /<image\b/.test(svg) ? import('./embed-images.ts').then(m => m.embedImages.call(this, svg)).catch(error => { this.fire('error', {error}); return svg; }) : svg;
    }

    // ---- input ----
    protected dragging = false;
    /** True from `dragstart` to `dragend`: a pinch whose center does not move has no drag events, as in MapLibre GL JS (#2530). */
    protected dragged = false;
    /** @internal Set by the input: ends the gesture of the pointers that are down, as `stop()` of MapLibre GL JS does. */
    protected dropGesture?: () => void;
    /**
     * Ends the movement of a gesture at its release: the end events of its zoom, rotate and pitch, then `moveend`. An
     * ease that runs on keeps its own (#2530).
     */
    private released(stopEase = false, inertia?: () => void) {
        // (The release of a pinch ends an ease that began during it, with its own `moveend`, before the end events of the pinch, as in MapLibre GL JS, #2605.)
        // (MapLibre GL JS ends the ease in the next frame, after a last frame of the ease with its `move`: the release waits
        // for the next report of the engine, which a new command or pointer does not wait for.)
        if (stopEase && this.easedDuringDrag && this.engineMoving && !this.pendingRelease) { this.pendingRelease = () => this.released(stopEase, inertia); return; }
        this.pendingRelease = undefined;
        if (stopEase && this.easedDuringDrag) {
            const g = this.gestureAxes;
            this.dropEase();
            this.endEase();
            [this.zooming, this.rotating, this.pitching] = g;
        }
        const own = this.easedDuringDrag, axes = own ? this.gestureAxes : [this.zooming, this.rotating, this.pitching];
        this.gestureAxes = [false, false, false, false];
        this.moving = !!inertia;
        // (A report of the worker that answers a command from before the release can arrive after it, and it starts no second movement, #2397.)
        if (!own) this.silenced = this.seq;
        if (!own) this.zooming = this.rotating = this.pitching = false;
        this.endsOf(axes);
        // (The zoom inertia of a pinch goes on as an ease, with no second `movestart`, as in MapLibre GL JS, #2606.)
        if (inertia) inertia(); else this.moveEnded();
    }
    /** Fires the end events of the axes that moved: zoom, rotate, pitch and roll. */
    protected endsOf(axes: boolean[]) { ['zoom', 'rotate', 'pitch', 'roll'].forEach((axis, i) => { if (axes[i]) this.fire(axis + 'end'); }); }
    /** Puts the engine, which can have applied moves that the page has no report of, at the camera of the page. False while the map follows a live point, which a jump would end. */
    protected goBack() { if (this.followed) return false; const {lng, lat, zoom, bearing, pitch, roll, padding} = this.tr; this.post({type: 'jump', center: [lng, lat], zoom, bearing, pitch, roll, padding}); this.jumped = this.seq; return true; }
    /** Stops the ease that runs, when a gesture ends it: the reports of the engine up to here fire no events. */
    private dropEase() { this.post({type: 'stop'}); this.jumped = this.silenced = this.seq; this.eased = this.seen = undefined; this.awaitingRest = this.engineMoving; }
    /** Ends the zoom, rotate and pitch of a gesture whose drag goes on, with their end events (#2651). */
    protected endAxes() {
        const own = this.easedDuringDrag, axes = own ? this.gestureAxes : [this.zooming, this.rotating, this.pitching];
        if (own) this.gestureAxes = [false, false, false, false];
        else { this.zooming = this.rotating = this.pitching = false; this.axesEnded = this.seq; }
        this.endsOf(axes);
    }
    /** The command at which `endAxes` ran: an older report of the engine starts no zoom, rotate or pitch again. */
    protected axesEnded = 0;
    /** The release of a pinch that waits for the next report of the engine to end the ease that runs (see `released`). */
    private pendingRelease?: () => void;
    private flushRelease() { this.pendingRelease?.(); }
    /** @internal True while the inertia of a gesture starts its ease: the movement goes on, and the ease does not end it. */
    protected inertial = false;
    protected awaitingInertia = false;
    private engineMoving = false;
    /** The `seq` of the last command of a gesture that moves the camera (see `toMainThread`). */
    private inputSeq = 0;
    /** The `seq` of the last turn of a rotate drag, and of the last command whose camera the engine has reported. */
    private turned = 0;
    private reported = 0;
    /** @internal True while the engine has not reported the camera of the last turn of a rotate drag: the worker renderer
     * reports it in a later frame, which can come after the release (#2152). */
    turnPending() { return this.reported < this.turned; }
    /** @internal Ends the movement that runs now, with its end events (the compat entry's `jumpTo` stops it so, #2340). */
    protected halt() { this.awaitingInertia = false; this.easedDuringDrag = false; if (this.moving) this.settle(); }
    /** @internal The engine has reported the end of a movement. (The compat entry ends a wheel zoom a moment later, #5064.) */
    protected rested() { this.settle(); }
    /** Fires `moveend`. After a gesture that paused before its release the engine is idle already: one more frame brings the `idle` after the `moveend`, as in MapLibre GL JS (#5286). (`pass` and not `post`: the frame changes nothing, so the map stays still and `state.idle` of the main API stays true, #5704.) */
    private moveEnded() { this.fire('moveend'); if (!this.removed && this._still()) this.pass({type: 'repaint'}); }
    /** Ends a movement: the end events of zoom, rotate, pitch and roll, then `moveend`. */
    private settle() {
        this.moving = false; this.easedDuringDrag = false;
        this.eased = undefined; // (the ease, if one ran, has ended: a restart does not run it again)
        // (All of them end before the first event: isRotating() is false in zoomend, as in MapLibre GL JS, #5321.)
        const axes = [this.zooming, this.rotating, this.pitching, this.rolling];
        this.zooming = this.rotating = this.pitching = this.rolling = false;
        this.endsOf(axes);
        this.moveEnded();
        this.wheelDone?.();
    }
    /** @internal Runs `f`, which moves the camera for the input event `_e`. The compat entry puts that event on the events of the move. */
    protected actOn(_e: Event, f: () => void) { f(); }
    private gated?: (gestureType: 'wheel_zoom' | 'touch_pan', e: Event) => boolean;
    private holdTouch?: () => void;
    /** A press can start the drag of a feature. */
    private takes = false;
    /** @internal The main API says whether a press can start the drag of a feature (`onFeatureDrag`). */
    _takes(on: boolean) { this.takes = on; this.holdTouch?.(); }
    /** @internal Set by `cooperativeGestures`: returns true when the gesture is blocked (the page scrolls). */
    get gate() { return this.gated; }
    /** Called when the movement of the map ends: ends the activity of `scrollZoom` 200 ms later. */
    private wheelDone?: () => void;
    set gate(fn) { this.gated = fn; this.touchable(); }
    /**
     * The touch gestures that the browser keeps for the page, as in the CSS of MapLibre GL JS: with `dragPan` off or cooperative gestures,
     * one finger scrolls the page, and with no gesture of two fingers, two fingers zoom it.
     */
    private touchable = () => {
        const two = this.touchZoomRotate.isEnabled() || this.touchPitch.isEnabled(), pan = this.dragPan.isEnabled();
        this.canvas.style.touchAction = pan && !this.gated ? two ? 'none' : 'pinch-zoom' : two || pan ? 'pan-x pan-y' : '';
        this.holdTouch?.();
    };
    /** True in the compat entry: the events of touches are those of MapLibre GL JS (a double tap, and the lists of `touchend`). */
    protected liftedOnly?: boolean;
    /** The compat entry moves the listeners that the page added to the canvas, when `this.canvas` has replaced another one (#5443). */
    protected canvasReplaced?(): void;
    /** Moves the input from the canvas that it listens on to `this.canvas` (see `bindInput`). `owed`: the old engine has not reported the last turn of a rotate drag. */
    private moveInput!: (owed?: boolean) => void;
    /** The input events that wait, or waited, for a press before them (see `later`): when each came, the view then, and the features that a press asked for at once. */
    private late = new WeakMap<object, {t: number; view: string; found?: Promise<RenderedFeature[]>}>();
    private viewNow() { const t = this.tr; return [t.lng, t.lat, t.zoom, t.bearing, t.pitch, t.roll] + ''; }
    /** The entry of an event in `late`, or nothing when the view has changed since it came: its question is then asked again. */
    private early(e: unknown) { const a = this.late.get(e as object); return a?.view === this.viewNow() ? a : undefined; }
    /** What is left of a wait of `ms` for the features of an event. The wait starts when the event came, also when it waited for a press before it.
     * An event that is older than `ms` does not wait, also when its question is asked again: the waits of a series of events do not add up. */
    protected left(e: unknown, ms: number) { const a = this.late.get(e as object), age = a ? performance.now() - a.t : 0; return age >= ms ? 0 : this.early(e) ? ms - age : ms; }
    /** Asks for the features under a press that has to wait for one before it: the answer can be there when its turn comes. */
    protected askEarly(point: {x: number; y: number}) { return this.pressFeatures?.(point); }
    private bindInput() {
        /** The canvas that the input listens on, and the one before it. */
        let el = this.canvas, replaced: HTMLCanvasElement | undefined;
        /** Each moves a listener from `replaced` to `el`. */
        const moves: (() => void)[] = [];
        // (`fingers`: the ids of the pointers of `pointers` that are touches.)
        const pointers = this.pressed = new globalThis.Map<number, {x: number; y: number}>(), fingers = new Set<number>();
        const handlers: Record<string, (e: any) => void> = {}; // (what a marker passes on, see "A marker" below)
        const listen = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
            handlers[type] = fn;
            el.addEventListener(type, fn, opts);
            const off = (c = el) => c.removeEventListener(type, fn, opts);
            // (A touch keeps the target of its start: its events still go to the canvas that was replaced.)
            moves.push(() => { if (!type.startsWith('touch')) off(replaced); el.addEventListener(type, fn, opts); });
            this.inputCleanup.push(() => { off(); off(replaced); });
        };
        // Screen pixels are divided by the CSS scale of the container, as in MapLibre's DOM.mousePos.
        const place = () => { const c = this.container, r = c.getBoundingClientRect(); return {c, r, sx: r.width / c.offsetWidth || 1, sy: r.height / c.offsetHeight || 1}; };
        const pos = (e: MouseEvent) => { const {c, r, sx, sy} = place(); return {x: (e.clientX - r.left) / sx - c.clientLeft, y: (e.clientY - r.top) / sy - c.clientTop}; };
        /**
         * Fires a map event for a DOM event. Returns true if a listener called preventDefault(): the map then does not act on it.
         * `act` is what the map does when no listener prevents it. It waits when `fire` sends the event later (see `fire`).
         */
        let holding: Promise<void> | null = null;
        /** The last move of each pointer since a press that waits for its listeners. */
        const heldMoves = new globalThis.Map<number, PointerEvent>();
        const applyHeld = () => { const moves = [...heldMoves.values()]; heldMoves.clear(); if (!this.removed) for (const m of moves) move(m); startPan(); };
        /** How many events wait for the press that holds them: a release, and what comes after it. */
        let late = 0;
        const later = (e: MouseEvent, f: () => void, press?: boolean) => {
            if (!this.late.has(e)) this.late.set(e, {t: performance.now(), view: this.viewNow(), found: press ? this.askEarly(pos(e)) : undefined});
            late++;
            holding!.then(() => { late--; applyHeld(); if (!this.removed) f(); });
        };
        /** When an event came. */
        const came = (e: MouseEvent) => this.late.get(e)?.t ?? performance.now();
        /** Calls `f` at once, or after the release that waits: the events keep their order. (A press before it in the line can wait again.) */
        const inTurn = (e: MouseEvent, f: () => void) => { if (holding && late) later(e, () => inTurn(e, f)); else f(); };
        const mouseEvent = (type: string, e: MouseEvent, extra = {}, act?: () => void) => {
            const point = pos(e);
            let prevented = false;
            const sent = this.fire(type, {point, lngLat: this.unproject(point), originalEvent: e, preventDefault() { prevented = true; }, get defaultPrevented() { return prevented; }, ...extra});
            // A press whose listeners are not all done (a compat layer listener waits for the engine) holds the drag: the moves and the
            // release wait for it, and a listener that prevents the press then takes the gesture (#4877). The moves apply when the listeners
            // are done: the pointer can rest from then until the release (#5025).
            if (sent && (type === 'mousedown' || type === 'touchstart') && !prevented) {
                heldMoves.delete((e as PointerEvent).pointerId);
                const h: Promise<void> = holding = Promise.resolve(sent).then(() => { if (prevented && pointers.size && !this.removed) { inert = taken = true; rest(); } }).finally(() => { if (holding === h) { holding = null; applyHeld(); } });
            }
            if (sent) sent.then(() => { if (!prevented && !this.removed && act) this.actOn(e, act); });
            else if (!prevented && act) this.actOn(e, act);
            return prevented;
        };
        /** The same for a pointer: touches fire touchstart, touchmove, touchend; a mouse fires mousedown, mousemove, mouseup. */
        const pointerEvent = (kind: 'start' | 'move' | 'end' | 'cancel', e: PointerEvent) => {
            if (e.pointerType !== 'touch') return kind === 'cancel' ? false : mouseEvent(kind === 'start' ? 'mousedown' : kind === 'move' ? 'mousemove' : 'mouseup', e);
            const points = [...pointers.values()].map(p => ({...p}));
            return mouseEvent('touch' + kind, e, {points, lngLats: points.map(p => this.unproject(p))});
        };
        // A listener that prevents the default of the event that starts a gesture takes the whole gesture for itself.
        let inert = false;
        /** A listener has taken the press: the page does not scroll with it. */
        let taken = false;
        /** Where the first pointer went down, and whether it has been 3 pixels or more away from there. */
        let pressAt = {x: 0, y: 0}, strayed = false;
        /** The `contextmenu` that came while a mouse button is down: it fires after `mouseup`, as in MapLibre GL JS (#6043). Chromium sends it at the
         * press on Linux and macOS, and after the release on Windows. `noMenu`: the press has become a gesture, which opens no menu. */
        let menu: MouseEvent | undefined, noMenu = false;
        /** The buttons of the mouse that went down on the map and are still down (as `buttons` of an event), and the one that began the gesture. */
        let buttons = 0, first = 0;
        /** The flag in `buttons` of each `button`. */
        const flags = [1, 4, 2, 8, 16];
        /** A listener had taken the press of the left button when another one began a gesture: the left one moves nothing after that gesture either. */
        let leftTaken = false;
        /** One of several buttons has lifted. Chromium then ends the capture of the pointer, sometimes twice, and the canvas captures it again. */
        let recapture = false;
        /** True after the first finger of a pinch has lifted, until the last one has. */
        let pinched = false, lastMid = {x: 0, y: 0}, lastFollow = false;
        /** True after a pinch has ended at the lift of its first finger, while the other finger stays down (#2651). */
        let afterPinch = false;
        /** The frame that ends the zoom, rotate and pitch of a gesture with a drag after its first finger lifts. */
        let axesFrame = 0;
        let box: {x: number; y: number; el: HTMLElement} | null = null;
        // `isActive()` of a handler is true from the start of its gesture (see where each is set) until a pointer of the gesture lifts.
        const rest = () => { for (const h of [this.dragPan, this.dragRotate, this.touchZoomRotate, this.touchPitch, this.boxZoom]) h.active = false; };
        this.inputCleanup.push(rest);
        let movePan: {type: 'pan'; dx: number; dy: number; x: number; y: number} | null = null;
        /** The pan, the zoom and the turn (degrees) of a pinch that are not posted yet, and the point that the zoom and the turn go around. */
        let movePinch: {dx: number; dy: number; zoom: number; turn: number; x: number; y: number; follow?: boolean; /** The last move that panned. */ e?: PointerEvent} | null = null;
        /** Posts the pan of the moves since the last frame, and the changes of a pinch (see `pointermove`). */
        const flushPan = () => {
            const pan = movePan, p = movePinch;
            movePan = movePinch = null;
            if (this.removed) return;
            if (pan) this.post(pan);
            if (!p) return;
            // (The fingers of one touch move arrive one at a time: when they keep their distance, the sum of the two changes is a rounding error.)
            if (Math.abs(p.zoom) < 1e-9) p.zoom = 0;
            if (Math.abs(p.turn) < 1e-9) p.turn = 0;
            // (The drag events of a pinch fire while the center of the fingers moves, and is 3 px or more from where it began, #2530.)
            const g = gesture, drags = p.e && Math.hypot(p.dx, p.dy) > 1e-6 && g && (this.dragged || Math.hypot(g.last.mid.x - g.first.mid.x, g.last.mid.y - g.first.mid.y) >= 3);
            if (drags && !this.dragged) { startDrag(p.e!); this.dragged = true; if (this.removed || gesture !== g) return; }
            // (The pan, the zoom and the turn go to the engine in one message: with the worker renderer a frame of the engine could
            // come between two messages, and its report would fire the `move` of the pan before the `zoomstart` of the zoom, where
            // MapLibre GL JS fires the start of each axis before the first `move`; #3942.)
            const {x, y, dx, dy} = p, send = this.hold(), globe = this.tr.globeness, slide = () => {
                if (!(dx || dy || (p.zoom || p.turn) && this.followed && !p.follow)) return;
                const pan = {type: 'pan' as const, dx, dy, x, y};
                this.post(pan);
                if (drags) { this.dragMove = p.e; this.dragSeq = (pan as {seq?: number}).seq!; }
            };
            // (A pan, also one of no length, ends the follow of a live point that the zoom or the turn leaves, #4697.)
            // (A throw before the delivery still sends what was collected, and the commands after it are not held.)
            try {
                // (As in MapLibre GL JS, the place that was under the center of the fingers comes under their new center. On the globe
                // the pan is the way of the fingers after the zoom.)
                if (!globe) slide();
                // As in MapLibre GL JS, the globe turns about its center, and a zoom of the same move then goes about the place that was
                // under the fingers before the turn (#5914).
                if (globe && p.zoom && p.turn) postTurn({type: 'zoom', delta: p.zoom, turn: p.turn, x, y});
                else {
                    if (p.zoom) this.post({type: 'zoom', delta: p.zoom, x, y});
                    if (p.turn) postTurn({type: 'rotate', delta: p.turn, ...!globe && !p.follow && {x, y}});
                }
                if (globe) slide();
                if (g && (p.zoom || p.turn)) g.turned = this.seq;
            } finally { send(); }
        };
        /** `dragPan.disable()` ran while a pointer was down: no drag pans until the next press, and `at` is where the pointer was (#5395). */
        let panOff: {at: {x: number; y: number}; ended?: boolean} | null = null, panEvent: PointerEvent | undefined;
        /** The pan of the move that starts a drag. It waits until the other listeners of that `pointermove` on the canvas have run: one of them can
         * call `dragPan.disable()` (terra-draw), and MapLibre GL JS pans at the `touchmove` or `mousemove` that comes later (#5507). */
        let firstPan: (() => void) | undefined;
        /** The `stop` of the press of the first pointer, or of the start of a turn, or 0 when a wheel zoom goes on. */
        let pressed = 0;
        const stopAtPress = () => { pressed = 0; if (!this.scrollZoom.active) { this.post({type: 'stop'}); pressed = this.seq; } };
        /** At the start of a drag or a turn: the movement that the press stopped ends here, before that of the gesture, when the engine
         * has not answered the `stop` of the press yet (#6001, #6024). Its reports up to here fire no events. `here`: no movement follows, so a worker,
         * which can be a frame ahead, goes back to the camera of the page, where the markers and the listeners of `moveend` are (#6077). */
        const endStopped = (here?: boolean) => {
            if (!this.moving || this.reported >= pressed || this.followed) return;
            if (here && this.renderer === 'worker') this.goBack();
            this.axesEnded = this.silenced = this.seq; this.halt();
        };
        const startPan = () => { const pan = firstPan; firstPan = undefined; if (!panOff && !this.removed) pan?.(); };
        /** Fires `dragstart`. As in MapLibre GL JS, `movestart` comes before it, and the camera moves (`move`) before `drag`: see `dragMove`. */
        const startDrag = (e: PointerEvent) => {
            // (The press of another button, before that of the left one, has stopped nothing.)
            if (!pressed) stopAtPress();
            endStopped();
            this.startsDrag = true;
            try {
                if (!this.moving) { this.moving = true; this.fire('movestart', {originalEvent: e}); }
                this.fire('dragstart', {originalEvent: e});
            } finally { this.startsDrag = false; }
        };
        /** Fires the `drag` that waits for the report of the engine, and `dragend` for the event `e`. */
        const lastDrag = (e?: PointerEvent) => {
            if (this.dragMove) { const ev = this.dragMove; this.dragMove = undefined; if (this.moving) this.fire('move'); this.fire('drag', {originalEvent: ev}); }
            if (this.dragged) { this.dragged = false; this.fire('dragend', {originalEvent: e}); }
        };
        const noPanFrame = () => { cancelAnimationFrame(panFrame); panFrame = 0; };
        /** Posts a turn of a gesture, and keeps its number. */
        const postTurn = (c: Extract<Command, {type: 'rotate' | 'zoom'}>) => { this.post(c); this.turned = (c as {seq?: number}).seq!; };
        /** Ends the drag that `dragPan.disable()` stopped, with no inertia, as MapLibre GL JS does in the next frame. */
        const endPan = () => {
            startPan();
            if (!panOff || panOff.ended) return;
            panOff.ended = true;
            if (this.removed || !this.dragging || gesture || rotating || tapDrag) return;
            flushPan();
            catchUp(panOff.at);
            noPanFrame(); pendingPan = null; samples = [];
            this.dragging = false;
            lastDrag(panEvent);
            if (this.moving) this.released();
        };
        // (In the next frame: `disable()` can run in a listener of the move that starts the drag.)
        this.dragPan.off = () => { if (panOff || !pointers.size) return; panOff = {at: {...pointers.values().next().value!}}; requestAnimationFrame(endPan); };
        // `dragRotate.disable()` ran during the drag: no drag turns the map until the next press, as in MapLibre GL JS (#5321).
        let turnOff = false;
        this.dragRotate.off = () => { turnOff = true; if (rotating) requestAnimationFrame(endTurn); };
        /** Ends a rotate drag with no inertia. One that the engine still turns ends at its next report. A press that has turned nothing ends nothing (#6061). (An animation that began after `disable()` goes on.) */
        const endTurn = () => { if (!this.removed && rotating && this.turned && !(turnOff && this.eased) && this.moving && !this.engineMoving && !this.dragging && !this.turnPending()) this.settle(); };
        this.inputCleanup.push(() => { this.dragPan.off = this.dragRotate.off = undefined; });
        let panFrame = 0, pinchFrame = 0, pinchMoved = new Set<number>(), pendingPan: {x: number; y: number} | null = null, rotating = false, rolls = false, ctrlRight = false, moved = 0, samples: {t: number; x: number; y: number; w?: number}[] = [], aim = {b: 0, p: 0}, pinch: {dist: number; angle: number} | null = null, pinchZ = 0, pinchB = 0, pinchSamples: {t: number; x: number; y: number}[] = [];
        // Wheel events do not say what produced them. As MapLibre does, tell mouse wheels from trackpads by their
        // deltas and timing, because the two need different handling to feel right.
        let wheelKind: 'wheel' | 'trackpad' | null = null, lastWheel = 0, held = 0, heldTimer: ReturnType<typeof setTimeout> | undefined, wheelEnd: ReturnType<typeof setTimeout> | undefined;
        // `scrollZoom.isActive()` is true from a wheel event until 200 ms after the zoom has ended, as in MapLibre GL JS.
        const rested = () => { this.scrollZoom.active = false; };
        this.wheelDone = () => { if (this.scrollZoom.active) { clearTimeout(wheelEnd); wheelEnd = setTimeout(rested, 200); } };
        this.inputCleanup.push(() => { clearTimeout(heldTimer); clearTimeout(wheelEnd); this.wheelDone = undefined; });

        // Touch gestures, matching MapLibre's set: one-finger pan, pinch to zoom and (past a threshold) rotate,
        // two fingers moving vertically together to tilt, double-tap to zoom in, two-finger tap to zoom out, and
        // double-tap-then-drag to zoom with one hand.
        type Fingers = {a: {x: number; y: number}; b: {x: number; y: number}; dist: number; angle: number; mid: {x: number; y: number}};
        let gesture: {mode: 'undecided' | 'pinch' | 'pitch'; mid: {x: number; y: number}; /** The two fingers where they landed, before the last touch move, and now. */ first: Fingers; was: Fingers; last: Fingers; /** The touch moves before the gesture is decided, from where the fingers landed. */ path: Fingers[]; /** Where each axis goes on from. */ zoomFrom: number; turnFrom: number; panFrom: {x: number; y: number}; panning?: boolean; zooming?: boolean; rotating?: boolean; minDist: number; seen: Set<number>; /** The command of the last zoom or turn. */ turned?: number; movedAt?: number; start: {x: number; y: number}[]; t0: number; travel: number; three?: boolean; /** A pinch near the live point that the camera follows: it zooms and turns around the point and keeps the follow (#4697). */ follow?: boolean} | null = null;
        let lastTap: {t: number; x: number; y: number; taken?: boolean} = {t: 0, x: 0, y: 0}, tapDrag: {x: number; y: number; zoomed: boolean} | null = null, suppressClick = false, lastPointerType = 'mouse';
        // With `cooperativeGestures`, a touch that stays one finger is blocked and reported (the hint). The report waits
        // 150 ms from the first finger, because a hand puts its two fingers down one after the other (iOS, #1687), and a
        // touch that has had two fingers is not reported again when one of them lifts first, as in MapLibre GL JS.
        let touches = {two: false, t: 0}, report: ReturnType<typeof setTimeout> | undefined;
        this.inputCleanup.push(() => clearTimeout(report));
        const solo = (e: PointerEvent) => {
            const seq = touches, wait = seq.t + 150 - performance.now();
            if (seq.two) return;
            if (wait <= 0) { this.gate?.('touch_pan', e); return; }
            report ??= setTimeout(() => { report = undefined; if (!seq.two) this.gate?.('touch_pan', e); }, wait);
        };
        /** The zoom of the gesture after `delta` more levels, inside the limits of the map. */
        const zoomIn = (delta: number) => Math.max(this.tr.low(), Math.min(this.tr.maxZoom, pinchZ + delta));
        /** An angle in radians between -π and π. */
        const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
        const zoomStep = (by: number, x: number, y: number) => this.easeTo({zoom: this.stepZoom(by), aroundPoint: this.aroundTap(x, y), duration: 300});
        /** A finger after the first two: it does not end the gesture of the first two, and it moves nothing, as the zoom, the turn and the tilt of MapLibre GL JS (#5961). */
        const extra = (e: PointerEvent) => [...pointers.keys()].indexOf(e.pointerId) > 1;
        const twoFingers = () => { const [a, b] = [...pointers.values()]; return {a, b, dist: Math.hypot(a.x - b.x, a.y - b.y), angle: Math.atan2(b.y - a.y, b.x - a.x), mid: {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}}; };

        // A rotate drag (the right mouse button, or Ctrl with the left one) turns the map as the default of MapLibre GL JS
        // does (`generateMouseRotationHandler` in its `src/ui/handler/mouse.ts`; the code here is new, #557). More than 100
        // pixels above or below the center of the map, the map turns by the angle that the sideways movement of the pointer
        // makes around that center. Nearer to the center, the map turns by 0.8 degrees for each pixel: with the pointer
        // below the center a drag to the right increases the bearing, and above the center it decreases the bearing.
        // The center is the point of the screen that the camera looks at (`centerPoint` in MapLibre GL JS), not the
        // projected center position: with 3D terrain the two differ (#1489).
        const turn = (a: {x: number; y: number}, b: {x: number; y: number}) => {
            const {cx, cy} = this.tr, y = b.y - cy, x0 = a.x - cx, x1 = b.x - cx;
            return Math.abs(cy - a.y) > 100 ? Math.atan2(y * (x1 - x0), x1 * x0 + y * y) * 180 / Math.PI : (x1 - x0) * (y < 0 ? -.8 : .8);
        };
        // With `cooperativeGestures`, a finger on a control counts toward the two fingers that move the map (#3849): it joins
        // the gesture, and the canvas captures it, once a finger on the canvas is down too. A finger alone on a control stays
        // with the control, so a tap works and a drag does not pan.
        const aside = new globalThis.Map<number, PointerEvent>(), c = this.container;
        const onControl = (t: EventTarget | null) => Object.values(this.corners).some(k => k!.contains(t as Node));
        const join = () => { for (const [id, ev] of aside) { aside.delete(id); down(ev); } };
        // (The end of a finger is heard on the window, in the capture phase: a control that is removed under the finger, or
        // that stops the propagation of `pointerup`, would otherwise leave the finger aside, and the next finger on the canvas
        // would join a finger that is not there.)
        const near = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, on: EventTarget = c) => {
            on.addEventListener(type, fn as EventListener, on !== c);
            this.inputCleanup.push(() => on.removeEventListener(type, fn as EventListener, on !== c));
        };
        near('pointerdown', e => { if (e.pointerType === 'touch' && this.gated && onControl(e.target)) { aside.set(e.pointerId, e); if (pointers.size) join(); } });
        near('pointermove', e => { if (aside.has(e.pointerId)) aside.set(e.pointerId, e); });
        near('pointerup', e => aside.delete(e.pointerId), window);
        near('pointercancel', e => aside.delete(e.pointerId), window);
        listen('pointerdown', e => { if (e.pointerType === 'touch') join(); down(e); });
        const grip = (e: PointerEvent) => { try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events have no capturable pointer */ } };
        const down = (e: PointerEvent, capture = true) => {
            endPan();
            this.flushRelease();
            if (capture) grip(e);
            // (A press after a release that waits is a new gesture: it waits too, and so do its moves and a double click.)
            if (holding && late) return later(e, () => down(e, false), true);
            const p = pos(e), now = came(e);
            lastPointerType = e.pointerType;
            pointers.set(e.pointerId, p);
            if (e.pointerType === 'touch') fingers.add(e.pointerId);
            afterPinch = false;
            suppressClick = pointers.size > 1;
            buttons = buttons & e.buttons | flags[e.button]; first = e.button; recapture = false;
            menu = undefined; noMenu = false;
            if (pointers.size === 1) { touches = {two: false, t: now}; pressAt = p; strayed = false; panOff = null; }
            else touches.two = true;
            rotating = this.dragRotate.isEnabled() && (e.button === 2 || !e.button && e.ctrlKey); // as in MapLibre GL JS, Ctrl + drag pans when rotation is off
            turnOff = false;
            ctrlRight = e.button === 2 && e.ctrlKey; // MapLibre GL JS: the rotate handler skips this drag, so it only tilts (#3882), or rolls and tilts with `rollEnabled`
            rolls = this.rollEnabled && ctrlRight; // MapLibre GL JS `rollEnabled`: Ctrl and the right button roll (and tilt) the map
            moved = pressed = 0; pinch = null; this.held = null; this.turned = 0;
            taken &&= pointers.size > 1;
            const {listeners} = this;
            if (pointerEvent('start', e)) inert = taken = true;
            if (inert) return;
            // (A press that moves nothing stops no ease: with another button, such as the middle one (#6075), or while `dragPan` is off (#6076). A fling that has not started goes on too: it needs its samples.)
            const idle = !rotating && (e.button > 0 || e.pointerType === 'mouse' && !this.dragPan.isEnabled());
            // (A listener of the press removed the map: as in MapLibre GL JS, the movement that this press stops still ends, with its events, #6102.)
            if (this.removed) { if (!idle && !rotating) { this.listeners = listeners; this.silenced = this.seq; this.halt(); this.listeners = {}; } return; }
            // Shift and drag: a box to zoom to.
            if (e.shiftKey && e.button === 0 && e.pointerType === 'mouse' && this.boxZoom.isEnabled()) {
                box = {x: p.x, y: p.y, el: this.container.appendChild(Object.assign(document.createElement('div'), {className: cls(this, 'boxzoom')}))};
                box.el.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;border:2px dotted #202020;background:rgba(255,255,255,.3);pointer-events:none;z-index:2';
                this.boxZoom.active = true;
                this.fire('boxzoomstart', {originalEvent: e});
                return;
            }
            flushPan();
            // (As in MapLibre GL JS, a press does not end a wheel zoom, #4274, and a press that can turn the map stops an ease only once it turns, #6061.)
            if (!idle) samples = [];
            // (A press that stops a fling which has not started ends the movement here, as no report of the engine would.)
            if (pointers.size > 1 || !idle && (!rotating || this.awaitingInertia)) { stopAtPress(); if (this.awaitingInertia) endStopped(true); }
            if (pointers.size === 1) {
                // (As in MapLibre, a mouse button that is down makes `dragPan` active before the pointer moves.)
                this.dragPan.active = e.pointerType === 'mouse' && !rotating && !idle;
                noMenu = this.dragPan.active && !e.ctrlKey;
                // A second tap landing soon after and near the first starts a double-tap (or tap-and-drag zoom).
                tapDrag = e.pointerType === 'touch' && secondTap(p, now) ? {x: p.x, y: p.y, zoomed: false} : null;
            } else if (pointers.size === 2 || pointers.size === 3 && this.gated) {
                const f = twoFingers(), three = pointers.size > 2;
                tapDrag = null; // (the second finger has ended it before a third one comes)
                pinchMoved.clear(); pinchSamples = [];
                // With `cooperativeGestures`, three fingers tilt, as in MapLibre GL JS, which measures the first two (#1762). The
                // fingers of a hand land one after the other, so the gesture is decided again from where the first two are now.
                if (three) { samples = []; rest(); } else { pinchZ = this.tr.zoom; pinchB = this.tr.bearing; }
                gesture = {mode: 'undecided', mid: f.mid, first: f, was: f, last: f, path: [], zoomFrom: f.dist, turnFrom: f.angle, panFrom: f.mid, minDist: f.dist, seen: new Set(), start: [{...f.a}, {...f.b}], t0: now, travel: 0, three};
            } else if (gesture) gesture.three = true; // (a tap of three fingers does not zoom out, as in MapLibre GL JS)
        };
        /** Fires the event of a release, and the `contextmenu` that waits for it. */
        const release = (e: PointerEvent, lifts: boolean) => {
            noMenu ||= inert || !!box;
            pointerEvent(lifts ? 'end' : 'cancel', e);
            if (menu && !noMenu && lifts && !this.removed) mouseEvent('contextmenu', menu);
            menu = undefined;
        };
        /**
         * Another button of the mouse goes down or up while one is down: the browser sends a `pointermove` for it (#6134). As in MapLibre GL JS, a gesture goes on until
         * its own button lifts (#6075), and the left button clicks when no other one went up since its press (#6103, #6132).
         */
        const otherButton = (e: PointerEvent, flag: number) => {
            // (As in MapLibre GL JS, `stop()` in a listener of the other button does not end the gesture.)
            const during = <T>(f: () => T) => { this.startsDrag = this.byGesture(); try { return f(); } finally { this.startsDrag = false; } };
            const p = pos(e);
            if (e.buttons & flag) {
                // (The canvas has captured the pointer: a press on a control, a popup or the page beside the map is not one of the map.)
                const at = (el.getRootNode() as Document).elementFromPoint(e.clientX, e.clientY), quiet = noMenu && buttons & 1, was = suppressClick;
                if (at !== el && !onMarker(at)) { noMenu ||= e.button === 2; return; }
                // (A button that moves nothing leaves the gesture of another one as it is.)
                if (e.button && (e.button !== 2 || !this.dragRotate.isEnabled()) || !inert && (this.dragging || rotating || box)) {
                    buttons |= flag;
                    pressAt = p;
                    leftTaken &&= e.button > 0;
                    noMenu ||= !e.button;
                    if (during(() => pointerEvent('start', e))) inert = true;
                } else { leftTaken = inert && !!(buttons & 1); inert = false; down(e, false); noMenu ||= !!quiet; }
                suppressClick = was && e.button > 0;
                return;
            }
            buttons &= e.buttons;
            recapture = true;
            if (e.button === (rotating ? first : 0)) {
                up(e);
                // (The pointer stays. After a turn, the left button that is still down moves nothing.)
                pointers.set(e.pointerId, p);
                inert = leftTaken || rotating && this.turned > 0; rotating = false; moved = pressed = 0;
            } else {
                during(() => release(e, true));
                if (!e.button && !suppressClick && Math.hypot(p.x - pressAt.x, p.y - pressAt.y) < 3) mouseEvent('click', e);
            }
            suppressClick = true;
        };
        const move = (e: PointerEvent): void => {
            if (holding && late) return later(e, () => move(e));
            startPan();
            // A mouse button released where we could not see it (outside the window, over a native dialog) leaves a
            // pointer we still think is down. No buttons pressed means the drag is over.
            if (e.pointerType === 'mouse' && pointers.has(e.pointerId)) {
                // (The flag of the button that has changed. A synthetic move can have the button 0 and any `buttons`: one that lacks a button of the map is no press.)
                const change = (buttons ^ e.buttons) & flags[e.button], press = !!(change & e.buttons);
                if (!e.buttons) up(e);
                else if (press ? !(buttons & ~e.buttons) : change) return holding ? later(e, () => move(e), press) : otherButton(e, change);
            }
            const p = pos(e), prev = pointers.get(e.pointerId);
            if (!prev) {
                mouseEvent('mousemove', e);
                return;
            }
            // (The press waits for its listeners: the last move after it applies the whole distance. A move of the mouse after the
            // release, which waits too, is not a part of the drag.)
            if (holding) { if (e.pointerType !== 'mouse' || e.buttons) heldMoves.set(e.pointerId, e); pointerEvent('move', e); return; }
            pointers.set(e.pointerId, p);
            strayed ||= Math.hypot(p.x - pressAt.x, p.y - pressAt.y) >= 3;
            const dx = p.x - prev.x, dy = p.y - prev.y;
            moved += Math.abs(dx) + Math.abs(dy);
            pointerEvent('move', e);
            if (inert) return;
            // (As in MapLibre GL JS, whose touch pan stays active, a move of the finger that stays down after a pinch stops the
            // inertia of the pinch, with its end events.)
            if (afterPinch && this.moving && !this.dragging) {
                afterPinch = false;
                this.dropEase();
                this.halt();
            }
            if (box) {
                Object.assign(box.el.style, {left: Math.min(box.x, p.x) + 'px', top: Math.min(box.y, p.y) + 'px', width: Math.abs(p.x - box.x) + 'px', height: Math.abs(p.y - box.y) + 'px'});
                return;
            }
            // (With `touchZoomRotate` off, a second tap that moves farther than a tap can is a pan alone.)
            if (moved > 30 && !this.touchZoomRotate.isEnabled()) tapDrag = null;
            if (gesture && !extra(e)) {
                const g = gesture, f = twoFingers();
                g.travel += Math.abs(dx) + Math.abs(dy);
                // (A touch move arrives as one event for each finger here: `was` is where the fingers were before the first of them.)
                if (g.seen.has(e.pointerId) || !g.seen.size) { g.seen.clear(); g.was = g.last; if (g.mode === 'undecided') g.path.push(g.was); }
                g.seen.add(e.pointerId);
                g.last = f;
                const {first, was} = g;
                // As in MapLibre GL JS, each axis of a pinch starts once its own threshold is crossed, measured from the start of the
                // gesture: 0.1 zoom levels for the zoom, 25 px of arc at the smallest distance of the fingers for the turn, and 3 px
                // of their center for the pan. The touch move that crosses the threshold applies its own change, and the moves before
                // it apply none (#2679, #2680). An axis can start before the gesture is decided: the pinch then applies the touch moves
                // since the start one after the other, because on the globe one large step ends at another place (#5913, #5915).
                const axes = (f: Fingers, was: Fingers) => {
                    g.minDist = Math.min(g.minDist, f.dist);
                    if (!g.zooming) { g.zoomFrom = was.dist; g.zooming = f.dist > 0 && first.dist > 0 && Math.abs(Math.log2(f.dist / first.dist)) >= this.touchZoomRotate.threshold; }
                    if (!g.rotating) { g.turnFrom = was.angle; g.rotating = Math.abs(wrap(f.angle - first.angle)) * g.minDist / 2 >= 25; }
                    if (!g.panning) { g.panFrom = was.mid; g.panning = Math.hypot(f.mid.x - first.mid.x, f.mid.y - first.mid.y) >= 3; }
                };
                axes(f, was);
                const pans = () => !g.follow && !panOff && this.dragPan.isEnabled();
                // Decide what the gesture is once both fingers have moved (events arrive one finger at a time).
                const [s0, s1] = g.start, moved2 = (k: 0 | 1, at = f) => Math.hypot((k ? at.b : at.a).x - g.start[k].x, (k ? at.b : at.a).y - g.start[k].y), t = came(e);
                // While one finger rests, the other one makes a pinch after 12 px that zoom or turn the map, when a tilt cannot begin so:
                // it moves sideways, or the fingers are one above the other, or it has moved for 100 ms since its first 2 px, as in
                // MapLibre GL JS (#5913). (In the last whole touch move, `was`: the event of the finger that seems to rest can still come.)
                const alone = (g.zooming || g.rotating) && Math.max(moved2(0, was), moved2(1, was)) >= 12 && Math.min(moved2(0, was), moved2(1, was)) < 2;
                if (Math.max(moved2(0), moved2(1)) >= 2) g.movedAt ??= t;
                if (g.mode === 'undecided' && g.travel > 8 && ((moved2(0) > 3 && moved2(1) > 3) || g.travel > 40
                    || alone && (Math.abs(was.mid.x - first.mid.x) > Math.abs(was.mid.y - first.mid.y) || t - g.movedAt! >= 100 || Math.abs(s0.y - s1.y) > Math.abs(s0.x - s1.x)))) {
                    // Tilt: both fingers travel vertically in the same direction while staying side by side. (Each by 2 px,
                    // as in MapLibre GL JS: the finger whose event comes second has moved less far here, and a slow tilt became a pan.)
                    const da = f.a.y - s0.y, db = f.b.y - s1.y, sideways = Math.abs(f.a.x - s0.x) + Math.abs(f.b.x - s1.x);
                    const together = Math.sign(da) === Math.sign(db) && Math.abs(da) > 2 && Math.abs(db) > 2 && sideways < Math.abs(da) + Math.abs(db);
                    // (With `cooperativeGestures`, two fingers move the map and do not tilt it, and three tilt it, as in MapLibre GL JS; #1687.)
                    g.mode = together && this.touchPitch.isEnabled() && (!this.gated || g.three) && Math.abs(f.a.y - f.b.y) < 120 && Math.abs(f.dist - first.dist) < 12 ? 'pitch' : 'pinch';
                    // A pinch near the live point that the camera follows (`follow`) zooms and turns around the point and keeps the
                    // follow (#4697). Near: where the fingers landed, the point (the center of the camera) is within half the distance
                    // between them, or within a quarter of the smaller side of the map, of their midpoint.
                    const {tr} = this, {mid} = first;
                    g.follow = g.mode === 'pinch' && !!this.followed && Math.hypot(tr.cx - mid.x, tr.cy - mid.y) <= Math.max(first.dist / 2, Math.min(tr.width, tr.height) / 4);
                    this.dragging = true;
                }
                if (g.mode === 'pinch') {
                    pinchMoved.add(e.pointerId);
                    if (!pinchFrame) pinchFrame = requestAnimationFrame(() => {
                        pinchFrame = 0;
                        flushPan(); // (the move of one finger, while the other rests, where no `touchmove` came)
                        g.seen.clear();
                        if (gesture !== g || this.removed || ![...pointers.keys()].slice(0, 2).every(id => pinchMoved.has(id))) return;
                        pinchMoved.clear();
                        const t = performance.now(), {mid} = twoFingers();
                        pinchSamples.push({t, x: pinchZ, y: pinchB}); // (one sample per frame, as the inertia of MapLibre GL JS records)
                        // (The center of the fingers gives the samples of the pan inertia, as the touch pan of MapLibre GL JS records it.)
                        if (pans() && Math.hypot(mid.x - first.mid.x, mid.y - first.mid.y) >= 3) samples.push({t, ...mid});
                    });
                }
                if (g.mode === 'pitch') { if (this.touchPitch.isEnabled()) { this.touchPitch.active = true; this.post({type: 'rotate', delta: 0, pitch: -(f.mid.y - g.mid.y) * 0.5}); } }
                else if (g.mode === 'pinch') {
                    // As in MapLibre GL JS, the pan of two fingers is a drag of `dragPan`, and their zoom and turn are of `touchZoomRotate`:
                    // each goes on without the other, also when the page turns one off during the gesture (#5920, #5921).
                    const z = this.touchZoomRotate, zooms = z.isEnabled();
                    if (this.dragged && !pans()) lastDrag(e);
                    // (After the report of the last zoom or turn, and once: a pan on the globe also changes the zoom.)
                    if (!zooms && this.reported >= g.turned!) { g.turned = undefined; if (this.zooming || this.rotating) this.endAxes(); }
                    // (As in MapLibre GL JS, whose touch pan runs together with the pinch, and moves the map and fires the drag
                    // events while the center of the fingers is 3 px or more from where it began, its `clickTolerance`.) Once the
                    // pan has begun, every move of the center pans: the fingers of one touch move arrive one at a time, and the
                    // move of the second finger brings the center back (#2810).
                    if (zooms && (g.zooming || g.rotating && z.rotation)) z.active = true;
                    this.dragPan.active = pans();
                    // (MapLibre GL JS applies a touch move once, around the center of both fingers where they are now. Here the fingers
                    // of one touch move arrive one at a time, so their changes are added up in `movePinch`, which goes to the engine
                    // when both have moved, or at the `touchmove` when one of them rests. A pinch or a turn around the center of the map
                    // then does not move it, also on the globe, where two opposite pans do not cancel; #3547, #5894.)
                    const apply = (f: Fingers) => {
                        const sum = movePinch ??= {dx: 0, dy: 0, zoom: 0, turn: 0, x: 0, y: 0};
                        // (A pinch that keeps a follow does not pan, and it zooms and turns around the center of the camera, #4697.)
                        Object.assign(sum, g.follow ? {x: this.tr.cx, y: this.tr.cy, follow: true} : f.mid);
                        if (g.panning) { if (pans()) { sum.dx += f.mid.x - g.panFrom.x; sum.dy += f.mid.y - g.panFrom.y; sum.e = e; } g.panFrom = f.mid; }
                        if (g.zooming) { if (zooms && f.dist > 0 && g.zoomFrom > 0) { const delta = Math.log2(f.dist / g.zoomFrom) * z.rate; pinchZ = zoomIn(delta); sum.zoom += delta; } g.zoomFrom = f.dist; }
                        if (g.rotating) { if (zooms && z.rotation) { const delta = -wrap(f.angle - g.turnFrom) * 180 / Math.PI; pinchB += delta; sum.turn += delta; } g.turnFrom = f.angle; }
                    };
                    if (g.path.length) {
                        g.zooming = g.rotating = g.panning = false;
                        g.minDist = first.dist;
                        g.path.forEach((at, i, path) => { if (i && gesture === g) { axes(at, path[i - 1]); apply(at); flushPan(); } });
                        if (gesture !== g) return; // (a listener of `movestart` or `dragstart` ended it)
                        g.path = [];
                        axes(f, was);
                    }
                    apply(f);
                    if (g.seen.size > 1) flushPan();
                }
                // (A tilt applies the whole way of the fingers, also the part before it is decided.)
                if (g.mode !== 'undecided') g.mid = f.mid;
            } else if (tapDrag && pointers.size === 1 && this.touchZoomRotate.isEnabled()) {
                // Second tap held and dragged: down zooms in, up zooms out, around the center of the map, as in MapLibre GL JS.
                // (With `touchZoomRotate` off, the finger pans.)
                // (The rate is that of MapLibre GL JS, 128 px for each zoom level. `dragging` keeps it one movement until the release,
                // and the zoom of each frame is a sample for its inertia, as for a pinch; #5286.)
                if (moved > 6) {
                    if (!tapDrag.zoomed) { pinchZ = this.tr.zoom; pinchB = this.tr.bearing; pinchSamples = []; }
                    const delta = (tapDrag.zoomed ? dy : p.y - tapDrag.y) / 128 * this.touchZoomRotate.rate;
                    tapDrag.zoomed = this.dragging = this.touchZoomRotate.active = true;
                    pinchZ = zoomIn(delta);
                    this.post({type: 'zoom', delta, x: this.tr.cx, y: this.tr.cy});
                    const list = pinchSamples;
                    pinchFrame ||= requestAnimationFrame(() => { pinchFrame = 0; list.push({t: performance.now(), x: pinchZ, y: pinchB}); });
                }
            } else if (rotating) { if (turnOff || !(dx || dy) || !strayed && e.pointerType !== 'touch') return; if (!this.turned) { stopAtPress(); aim = {b: this.tr.bearing, p: this.tr.pitch}; } endStopped(); if (!this.removed) { const from = this.dragRotate.active ? prev : pressAt, dy = p.y - from.y; this.dragRotate.active = noMenu = true; const b = ctrlRight ? 0 : turn(from, p), t = performance.now(); aim = {b: aim.b + b, p: Math.max(this.tr.minPitch, Math.min(this.tr.maxPitch, aim.p - dy * 0.5))}; addTurnSample(samples, {t, x: aim.b, y: aim.p}); postTurn({type: 'rotate', delta: b, pitch: -dy * 0.5, ...rolls && {roll: (p.x - from.x) * (p.y < this.tr.cy ? -.3 : .3)}}); } } // right- or ctrl-drag: turn and tilt (of a mouse from 3 px, where the first step has the whole way from the press, as in MapLibre GL JS, #6042). Another button sends a move of no length: the engine reports no camera for it, and the turn would not end (#6083)
            else if (moved > 3 && pointers.size === 1 && (e.pointerType === 'mouse' ? buttons & e.buttons & 1 && (dx || dy) : first !== 2) && !panOff && this.dragPan.isEnabled() && !(e.pointerType === 'touch' && this.gated && (solo(e), true))) {
                const pan = () => {
                    if (!this.dragging) startDrag(e);
                    this.dragging = this.dragged = this.dragPan.active = noMenu = true;
                    // (With 3D terrain the page does not know the ground well enough, and the engine moves the camera alone.)
                    // On the globe, as in MapLibre GL JS (handler_manager), the moves of one frame are applied together, once,
                    // in the frame: one turn from the first pointer to the last differs from several small turns (#479). On a
                    // flat map the sum of the moves is the same pan, and each move is sent at once, so that the camera, the
                    // markers and `move` follow the pointer in the same frame.
                    let seq: number | undefined;
                    if (this.tr.globeness) {
                        if (movePan) { movePan.dx += dx; movePan.dy += dy; movePan.x = p.x; movePan.y = p.y; }
                        else movePan = {type: 'pan', dx, dy, x: p.x, y: p.y};
                    } else {
                        flushPan();
                        const pan = {type: 'pan' as const, dx, dy, x: p.x, y: p.y};
                        this.post(pan);
                        seq = (pan as {seq?: number}).seq;
                    }
                    // (`drag` follows the `move` of the camera that this move gives: see `dragMove`.)
                    this.dragMove = panEvent = e;
                    this.dragSeq = seq ?? 0;
                    // (Not on the globe: there each move turns the globe from the last pointer, and the page waits for the engine's camera.)
                    // (The main renderer keeps `held` too, for the release: its engine reports a move in the next frame, see `up`.)
                    const h = seq === undefined || this.tr.heightAt ? null : this.held ??= {from: seq, t: 0, start: this.tr.unproject(p.x - dx, p.y - dy)};
                    if (h && this.renderer === 'worker') {
                        // The worker draws a move in the frame after the one in which the page receives it: the page places
                        // the markers for each move one frame later too.
                        h.pend = [p.x, p.y];
                        const frame = () => {
                            if (this.held !== h) return;
                            if (h.next && h.at) {
                                [h.x, h.y] = h.next; h.t = performance.now();
                                this.tr.setLocationAt(h.at[0], h.at[1], h.x, h.y);
                                for (const place of this.overlays) place();
                            }
                            h.next = h.pend; h.pend = undefined;
                            if (h.next) requestAnimationFrame(frame); else h.loop = false;
                        };
                        if (!h.loop) { h.loop = true; requestAnimationFrame(frame); }
                    }
                    // As in MapLibre GL JS, the moves of one frame give one sample, at the time of the frame (see `up`).
                    const list = samples;
                    pendingPan = {x: p.x, y: p.y};
                    if (!panFrame) panFrame = requestAnimationFrame(() => { panFrame = 0; flushPan(); if (pendingPan && list === samples) list.push({t: performance.now(), ...pendingPan}); pendingPan = null; });
                };
                if (this.dragging) pan(); else firstPan = pan;
            }
        };
        listen('pointermove', move);
        // (The `touchmove` comes after the `pointermove` of each finger that moved: a pinch where one finger rests goes to the engine
        // here, before the frame, and the next `pointermove` begins a new touch move.)
        listen('touchmove', () => { if (gesture) { gesture.seen.clear(); if (movePinch) flushPan(); } }, {passive: true});
        near('pointermove', startPan);
        /** Puts the camera of the page where the last move of the drag, to the point `at`, put the map. */
        const catchUp = (at?: {x: number; y: number}) => {
            // (Before the first report of the engine, the point under the pointer is the one where the drag began.)
            const h = this.held, grab = h?.at ?? h?.start;
            if (grab && at && !this.tr.heightAt && !this.tr.globeness && !this.adjusted()) {
                this.tr.setLocationAt(grab[0], grab[1], at.x, at.y);
                this.jumped = this.seq;
                for (const place of this.overlays) place();
            }
            this.held = null;
        };
        // A new canvas (a fall back to this thread, a restart) can come while a pointer is down, and the gesture goes on there
        // (#4979): it keeps its state, the pointer is captured again, and the new engine starts at the camera with the moves that
        // the old one has not reported.
        this.moveInput = (owed = this.turnPending()) => {
            replaced = el;
            el = this.canvas;
            for (const go of moves) go();
            for (const id of pointers.keys()) if (!viaMarker.has(id)) try { el.setPointerCapture(id); } catch { /* synthetic events have no capturable pointer */ }
            catchUp(panOff?.at ?? pointers.values().next().value);
            // (The turn goes as a command, so that its events fire.)
            if (pointers.size && rotating && owed) postTurn({type: 'rotate', delta: aim.b - this.tr.bearing, pitch: aim.p - this.tr.pitch});
            this.canvasReplaced?.();
        };
        /** Whether a finger that went down at `p` at the time `t` makes a second tap: soon after the first and near it. */
        const secondTap = (p: {x: number; y: number}, t: number) => t - lastTap.t < 500 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30;
        /** The `dblclick` of two taps and its zoom. `quiet`: the zoom alone. */
        const doubleTap = (e: PointerEvent, {x, y}: {x: number; y: number}, quiet?: boolean) => {
            // (The zoom waits for the listeners of `dblclick`, which the compat entry calls later: see `mouseEvent`.)
            // (`doubleClickZoom.isActive()` is true until the next task, as in MapLibre GL JS.)
            if (this.doubleClickZoom.isEnabled()) { this.doubleClickZoom.active = true; setTimeout(() => { this.doubleClickZoom.active = false; }); }
            const zoom = () => { if (this.doubleClickZoom.isEnabled()) zoomStep(1, x, y); };
            if (e.type === 'blur') zoom(); else if (quiet) this.actOn(e, zoom); else mouseEvent('dblclick', e, {}, zoom);
        };
        const up = (e: PointerEvent): void => {
            if (holding) return later(e, () => up(e));
            if (!pointers.has(e.pointerId)) return;
            const goesOn = gesture && extra(e);
            // (The pan of the moves of this frame comes before the end of the drag, as in MapLibre GL JS.)
            endPan();
            flushPan();
            // (A quick click: the ease that its press stopped ends before `mouseup` and `click`, as in MapLibre GL JS, #6077. An ease that began after the press goes on.
            // One with a new padding or `centerElevation` (see `goOn`) ends at the report of the engine, which puts the camera at their end.)
            const eased = this.eased?.c as {seq?: number} | undefined;
            if (!this.dragging && !(eased && (eased.seq! > pressed || 'elevation' in eased))) endStopped(true);
            if (this.removed) return;
            // With the worker renderer the camera of the page is a frame or two behind the drag, and with the main renderer
            // it lacks the moves of this frame, which the engine reports in its next frame (WebKit gives a move and the
            // release in one frame, #3010). At `dragend` it is where the last move put the map, as in MapLibre GL JS, and
            // older reports of the engine do not move it back: the inertia then starts from there (#2151).
            catchUp(pointers.get(e.pointerId));
            rest();
            // (The release of one button while another one stays down is a `pointermove`.)
            const lifts = e.type === 'pointerup' || e.type === 'pointermove' && e.buttons > 0;
            if (e.type !== 'blur') release(e, lifts);
            pointers.delete(e.pointerId); fingers.delete(e.pointerId);
            if (goesOn) return;
            if (inert) {
                if (pointers.size) return;
                inert = false;
                // (A listener can also prevent the press of a second button, during a drag or a turn: that ends below.)
                if (!this.dragging && !(rotating && this.turned)) {
                    // (As in MapLibre GL JS, a listener that prevents the press stops the pan and not the click, #5396, nor the double tap,
                    // #5479. A mouse that comes back to where it went down clicks too; a finger that has moved away does not tap.)
                    if (!lifts || e.button !== 0 || suppressClick) return;
                    const at = pos(e), touch = e.pointerType === 'touch';
                    if (touch ? strayed : Math.hypot(at.x - pressAt.x, at.y - pressAt.y) >= 3) return;
                    mouseEvent('click', e);
                    if (touch) if (secondTap(at, touches.t)) { lastTap.t = 0; doubleTap(e, at); } else lastTap = {t: came(e), ...at, taken: true};
                    return;
                }
            }
            if (box) {
                const b = box, at = e.type === 'blur' ? b : pos(e);
                box = null;
                b.el.remove();
                if (!lifts || Math.abs(at.x - b.x) < 4 || Math.abs(at.y - b.y) < 4) { this.fire('boxzoomcancel', {originalEvent: e}); return; }
                // (As in MapLibre GL JS, the fit is of the two places where the drag began and ended, at the bearing of the map (#5977),
                // and an ease, also in the compat entry, whose fitBounds flies.)
                const p = this.unproject(b), bounds = new LngLatBounds(p, p).extend(this.unproject(at)), camera = this.cameraForBounds(bounds, {bearing: this.tr.bearing});
                bounds.extend(this.unproject({x: b.x, y: at.y})).extend(this.unproject({x: at.x, y: b.y}));
                this.actOn(e, () => this.easeTo({...camera, duration: 300}));
                this.fire('boxzoomend', {originalEvent: e, boxZoomBounds: bounds});
                return;
            }
            pinch = null;
            const now = performance.now(), pinchEnds = gesture && gesture.mode !== 'undecided' && pointers.size === 1 && !this.dragged;
            // (With `cooperativeGestures`, the finger that stays down moves nothing, so a two-finger pan that has moved the map ends at
            // the first lift, with the inertia of its samples, as in MapLibre GL JS, whose touch pan needs two fingers there; #4001.)
            const gatedPanEnds = this.gated && gesture && gesture.mode !== 'undecided' && pointers.size === 1 && this.dragged;
            // (A pinch or tilt with a drag ends its zoom, rotate and pitch there, and the drag goes on with the other finger. As
            // in MapLibre GL JS, they end in the next frame, after `dragend` when both fingers lift in this one.)
            if (gesture && gesture.mode !== 'undecided' && pointers.size === 1 && this.dragged) axesFrame = requestAnimationFrame(() => { axesFrame = 0; if (pointers.size === 1 && this.dragging && !this.removed) this.endAxes(); });
            if (gesture) {
                // Two fingers down and up again quickly, without moving: zoom out. (A touch that the browser cancels is no tap; #5960.)
                if (lifts && gesture.mode === 'undecided' && !gesture.three && came(e) - gesture.t0 < 300 && gesture.travel < 12 && this.touchZoomRotate.isEnabled()) this.actOn(e, () => zoomStep(-1, gesture!.mid.x, gesture!.mid.y));
                lastMid = gesture.mid; lastFollow = !!gesture.follow;
                gesture = null;
                pinched = true;
                suppressClick = true; // the finger still down must not pan-fling or click when it lifts
                // (The samples of the center move to the finger that stays down, whose drag goes on from there.)
                const last = samples[samples.length - 1], stays = pointers.values().next().value;
                samples = last && stays ? samples.map(s => ({t: s.t, x: s.x - last.x + stays.x, y: s.y - last.y + stays.y})) : [];
            }
            // As in MapLibre GL JS, a pinch whose center has not moved ends when its first finger lifts, with its zoom
            // inertia and `moveend`, and the finger that stays down can then start a drag of its own (#2651).
            if (pinchEnds) { moved = 0; afterPinch = true; }
            else if (pointers.size && !gatedPanEnds) return;
            cancelAnimationFrame(axesFrame); axesFrame = 0;
            // (A tap and drag ends as a pinch does, around the center of the map, and it keeps the follow of a live point.)
            if (tapDrag?.zoomed) { lastMid = {x: this.tr.cx, y: this.tr.cy}; lastFollow = !!this.followed; pinched = true; tapDrag = null; lastTap.t = 0; }
            const wasDragging = this.dragging, wasPinch = pinched, zs = wasPinch && !this.easedDuringDrag && this.touchZoomRotate.isEnabled() ? pinchSamples : [];
            pinchSamples = [];
            // The zoom and the rotation of a pinch go on in one ease around the center of the fingers, as in MapLibre GL JS,
            // whose `around` then leaves out the pan inertia: a pinch without them goes on with the pan inertia of a drag.
            // (The zoom goes on from the zoom that the engine has when the ease starts, not from the sum of the page, which differs on
            // the globe and in a flat projection, and which the engine may not have reached yet, #2812.)
            const mid = lastMid, endB = pinchB, keep = wasPinch && lastFollow, inertiaAt = (t: number) => { const flung = pinchInertia(zs, samples, t); return flung && (() => { this.inertial = true; try { this.actOn(e, () => this.easeTo({zoom: flung.zoom ? pinchZ + flung.zoom : undefined, zoomBy: flung.zoom || undefined, bearing: flung.bearing ? this.spinBearing(endB + flung.bearing) : undefined, aroundPoint: keep ? undefined : [mid.x, mid.y], duration: flung.duration, easing: flung.easing ?? bezier(0, 0, 0.3, 1)})); } finally { this.inertial = false; } }); };
            pinched = false;
            this.dragging = false;
            // (A move that the engine has not reported yet gets its `move` here, so that `drag` follows a `move`, #2157.)
            lastDrag(e);
            // (A second touch that the browser cancels, also for a scroll of the page, is no double tap; #5960.)
            if (!lifts) tapDrag = null;
            if (tapDrag) {
                // (In MapLibre GL JS a double tap that zooms cancels its second `click` and the `dblclick`. The browser sends both when the
                // tap does not zoom, or when a listener took the first touch, #5504.)
                const quiet = this.liftedOnly && !lastTap.taken && this.doubleClickZoom.isEnabled();
                if (this.liftedOnly && !quiet && lifts) mouseEvent('click', e);
                doubleTap(e, tapDrag, quiet);
                tapDrag = null;
                lastTap.t = 0;
                if (wasDragging) { this.moving = false; this.moveEnded(); }
                return;
            }
            const last = samples[samples.length - 1];
            // A rotate drag turns on as in MapLibre GL JS (see `turnInertia`). Its samples are the bearing and the pitch
            // that the drag asked for, because the view of a worker renderer can be a frame behind.
            const spin = rotating && !turnOff && turnInertia(samples, now);
            if (rotating) samples = [];
            // (An ease that began during the turn goes on, as in MapLibre GL JS.)
            if (rotating && this.easedDuringDrag) this.released();
            if (spin) this.actOn(e, () => this.easeTo({bearing: this.spinBearing(last.x + spin.bearing), pitch: last.y + spin.pitch, duration: spin.duration, easing: spin.easing ?? bezier(0, 0, 0.3, 1)}));
            // A rotate drag released after a pause ends here; one released while the engine still turns ends at its next report.
            else endTurn();
            if (wasDragging && !rotating && !this.easedDuringDrag) {
                // Inertia as in MapLibre GL JS (see `inertiaSpan`): in the next frame, the movement of the last 60 ms of
                // frames over the time up to that frame, so that a pointer that slowed or stopped before the release
                // gives less or none (#479).
                const list = samples;
                this.awaitingInertia = true;
                noPanFrame();
                requestAnimationFrame(() => {
                    if (this.removed) return;
                    // (`stop()` or a camera call since the release has ended the movement: no inertia follows, #6089.)
                    if (list !== samples || this.dragging || !this.moving) { this.awaitingInertia = false; return; }
                    const t = performance.now();
                    if (pendingPan) list.push({t, ...pendingPan}), pendingPan = null;
                    const inertia = inertiaAt(t), [a, b] = inertia ? [] : inertiaSpan(list, t);
                    if (a && b && (a.x !== b.x || a.y !== b.y)) this.post({type: 'fling', dx: b.x - a.x, dy: b.y - a.y, ms: t - a.t});
                    else { this.awaitingInertia = false; this.released(wasPinch, inertia); }
                });
            } else if (wasDragging && this.moving) this.released(wasPinch);
            if (moved <= 3 && !(rotating && strayed) && lifts && e.button === 0 && !suppressClick) {
                const at = pos(e);
                if (e.pointerType === 'touch') lastTap = {t: came(e), x: at.x, y: at.y};
                mouseEvent('click', e);
            }
        };
        // While `cooperativeGestures` is on or `dragPan` is off, the canvas has `touch-action: pan-x pan-y` so that one finger scrolls the
        // page. A move of two fingers that started on the canvas cancels its default, as MapLibre GL JS does, so that
        // the browser does not take the gesture and end it with `pointercancel` (iOS Safari, #1286).
        // (A finger on a control counts too, #3849: the listener is on the container, where the moves of both arrive.)
        // A finger whose press a listener took does not scroll the page either (the drag of a feature, #5321). The browser reads `touch-action` when the finger goes
        // down, before the map knows the features there, so the moves cancel the scroll: also those that come before the answer.
        // With no zoom, turn or tilt of two fingers, the canvas has `pinch-zoom`, and two fingers still pan the map.
        const shared = () => /^p/.test(this.canvas.style.touchAction);
        // (The slide of a tap and slide is the map's too, also while the features of its press are asked for.)
        const slides = (e: TouchEvent) => !!tapDrag && e.target === el && pointers.size === 1 && !taken && !this.gated && this.touchZoomRotate.isEnabled();
        const hold = (e: TouchEvent) => { if ((taken || slides(e) || holding && this.takes || shared() && [...e.touches].filter(t => t.target === el || onControl(t.target)).length > 1) && e.cancelable) e.preventDefault(); };
        // The second touch of a tap and slide cancels its default: else the browser scrolls the page with it where `dragPan` is off (#5505), and Safari on iOS
        // can select text of the page (#5503). (`pointerdown` came before and has made `tapDrag`. The event of the map is that of the pointer: a listener of the
        // application does not see this as its own `preventDefault()`.)
        const second = (e: TouchEvent) => { if (slides(e) && !(holding && this.takes) && e.cancelable) e.preventDefault(); };
        let heard: HTMLElement | undefined;
        (this.holdTouch = () => {
            heard?.removeEventListener('touchstart', second);
            // (A listener that is not passive can delay the scroll of the page, so only a map with this gesture has it.)
            heard = !this.gated && this.touchZoomRotate.isEnabled() ? el : undefined;
            heard?.addEventListener('touchstart', second, {passive: false});
            c.removeEventListener('touchmove', hold);
            if (shared() || this.takes) c.addEventListener('touchmove', hold, {passive: false});
        })();
        moves.push(() => this.holdTouch?.());
        this.inputCleanup.push(() => { c.removeEventListener('touchmove', hold); heard?.removeEventListener('touchstart', second); this.holdTouch = undefined; });
        listen('pointerup', up);
        // (The pointers that stay down after `stop()` move nothing until they lift, as a gesture that a listener took.)
        this.dropGesture = () => { inert = pointers.size > 0; gesture = tapDrag = movePan = movePinch = pendingPan = null; firstPan = undefined; rotating = false; samples = []; this.held = null; this.dragMove = undefined; noPanFrame(); rest(); };
        listen('pointercancel', up);
        listen('lostpointercapture', e => { if (recapture) grip(e); else up(e); });
        // A touch can end with no `pointerup` or `pointercancel` (Safari on iOS, #3837). Its pointer would then stay down, and
        // every later gesture would count one finger more. The touch events say which fingers are down on the canvas, as
        // MapLibre GL JS reads them: after the pointer events of the same input (the next task), a touch pointer that is
        // more than they count ends as they say: with `pointerup` after a `touchend`, else with `pointercancel` (#5960). When each touch that they list has a pointer of that id (WebKit uses
        // the touch identifier as pointer id), the pointers that they do not list end; otherwise the oldest ones do.
        // (With `cooperativeGestures`, a finger on a control counts too, as in `join`, #3849.)
        let onCanvas: number[] = [], lifted = false, recount: ReturnType<typeof setTimeout> | undefined;
        const count = (e: TouchEvent) => { lifted = e.type === 'touchend'; onCanvas = [...e.touches].filter(t => t.target === el || t.target === replaced || this.gated && onControl(t.target)).map(t => t.identifier); recount ??= setTimeout(drop); };
        const drop = () => {
            recount = undefined;
            const ids = [...fingers], listed = onCanvas.length > 0 && onCanvas.every(id => fingers.has(id));
            for (const id of listed ? ids.filter(id => !onCanvas.includes(id)) : ids.slice(0, Math.max(0, ids.length - onCanvas.length))) {
                const p = pointers.get(id), {c, r, sx, sy} = place();
                if (p) up(new PointerEvent(lifted ? 'pointerup' : 'pointercancel', {pointerId: id, pointerType: 'touch', clientX: (p.x + c.clientLeft) * sx + r.left, clientY: (p.y + c.clientTop) * sy + r.top}));
            }
        };
        for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) listen(type, count, {passive: true});
        this.inputCleanup.push(() => clearTimeout(recount));
        // (In turn: a press that waits in the line has its pointer only after its turn, and the pointer ends there.)
        const blur = (e: Event) => inTurn(e as MouseEvent, () => { for (const id of [...pointers.keys()]) up({pointerId: id, type: 'blur'} as PointerEvent); });
        window.addEventListener('blur', blur);
        this.inputCleanup.push(() => window.removeEventListener('blur', blur));
        listen('wheel', e => {
            // With scroll zoom off, the wheel scrolls the page as it does outside the map.
            if (mouseEvent('wheel', e) || !this.scrollZoom.isEnabled() || this.gate?.('wheel_zoom', e)) return;
            e.preventDefault();
            const p = pos(e), now = performance.now(), gap = now - lastWheel;
            let value = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
            lastWheel = now;
            const send = (v: number) => {
                this.scrollZoom.active = true;
                clearTimeout(wheelEnd);
                // (If the map does not move, at the limit of the zoom, the handler rests after 1 s.)
                wheelEnd = setTimeout(rested, 1000);
                this.post({type: 'wheel', delta: -v, x: p.x, y: p.y, kind: wheelKind!});
            };
            if (value !== 0 && value % 4.000244140625 === 0) wheelKind = 'wheel';
            else if (value !== 0 && Math.abs(value) < 4) wheelKind = 'trackpad';
            else if (gap > 400) {
                // First event after a pause and ambiguous: wait a moment to see whether more follow quickly.
                wheelKind = null;
                held = value;
                heldTimer = setTimeout(() => { wheelKind = 'wheel'; heldTimer = undefined; send(held); }, 40);
                return;
            } else if (!wheelKind) {
                wheelKind = Math.abs(gap * value) < 200 ? 'trackpad' : 'wheel';
                if (heldTimer) { clearTimeout(heldTimer); heldTimer = undefined; value += held; }
            }
            if (e.shiftKey) value /= 4;
            if (wheelKind && value) send(value);
        }, {passive: false});
        listen('dblclick', e => inTurn(e, () => { if (lastPointerType === 'touch') return; /* touch double-taps are handled above, uniformly across browsers */ const p = pos(e); mouseEvent('dblclick', e, {}, () => { if (this.doubleClickZoom.isEnabled()) zoomStep(e.shiftKey ? -1 : 1, p.x, p.y); }); }));
        listen('contextmenu', e => {
            e.preventDefault();
            inTurn(e, () => {
                if (pointers.size && lastPointerType === 'mouse' && !(recapture && e.button === 2 && !(buttons & 2))) menu = e; // (on Windows it comes after the release, also while another button is down)
                // (The key for the menu has no button: its event fires also after a turn.)
                else if (!noMenu || e.button !== 2) mouseEvent('contextmenu', e);
            });
        });
        // (A draggable marker stops its `pointerdown`, and its menu does not belong to the press before it.)
        near('pointerdown', () => { noMenu = false; }, window);
        // A marker: it lies in the container above the canvas, so a gesture that starts on it reaches these handlers here,
        // as in MapLibre GL JS, where the handlers listen on the canvas container (#4310). A draggable marker stops its own
        // `pointerdown`, so its drag stays its own. The pointer is not captured at the start, because a capture would send the
        // `click` to the canvas and the marker would lose it. It is captured once it has moved 3 px, and the moves and the
        // release before that come from the window.
        const onMarker = (t: EventTarget | null) => t instanceof Element && t !== el && !!t.closest('.map-jr-marker') && this.container.contains(t);
        const viaMarker = new globalThis.Map<number, {x: number; y: number}>();
        near('pointerdown', e => {
            if (!onMarker(e.target)) return;
            if (e.pointerType === 'touch') join();
            viaMarker.set(e.pointerId, {x: e.clientX, y: e.clientY});
            down(e, false);
        });
        near('pointermove', e => {
            const from = viaMarker.get(e.pointerId);
            if (!from || e.target === el) return;
            if (Math.hypot(e.clientX - from.x, e.clientY - from.y) >= 3) grip(e);
            handlers.pointermove(e);
        }, window);
        for (const type of ['pointerup', 'pointercancel'] as const) near(type, e => {
            const forward = viaMarker.delete(e.pointerId) && e.target !== el;
            if (forward) handlers[type](e);
        }, window);
        for (const type of ['wheel', 'dblclick', 'contextmenu'] as const) near(type, e => { if (onMarker(e.target)) handlers[type](e); });
        listen('pointerenter', e => { if (e.pointerType === 'mouse') inTurn(e, () => mouseEvent('mouseover', e)); });
        listen('pointerleave', e => { if (e.pointerType === 'mouse') inTurn(e, () => mouseEvent('mouseout', e)); });
        // The keyboard focus shows on the frame of the map. (The canvas has no outline of its own: it is scaled.)
        const ring = (on: boolean) => { this.container.style.outline = on ? '2px solid var(--map-control-focus,#2f7fd1)' : ''; this.container.style.outlineOffset = on ? '-2px' : ''; };
        listen('focus', () => ring(this.canvas.matches(':focus-visible')));
        listen('blur', () => ring(false));
        listen('keydown', e => this.actOn(e, () => {
            // (A key with Ctrl, Alt or Meta is a shortcut of the browser or the page, as in MapLibre GL JS.)
            if (!this.keyboard.isEnabled() || e.ctrlKey || e.altKey || e.metaKey) return;
            const step = 100, k = e.key;
            // (As in MapLibre GL JS, Shift zooms two levels. On many keyboards, Shift with the minus key is `_`; #5285.)
            const zoom = k === '+' || k === '=' ? 1 : k === '-' || k === '_' ? -1 : 0;
            if (zoom) this.easeTo({zoom: this.stepZoom(e.shiftKey ? 2 * zoom : zoom), duration: 300});
            else if (k.startsWith('Arrow')) {
                e.preventDefault();
                // As in MapLibre GL JS: Shift with left or right rotates by 15°, with up or down pitches by 10°.
                if (e.shiftKey) { this.easeTo(k === 'ArrowLeft' || k === 'ArrowRight' ? {bearing: this.getBearing() + (k === 'ArrowLeft' ? -15 : 15), duration: 300} : {pitch: this.getPitch() + (k === 'ArrowUp' ? 10 : -10), duration: 300}); return; }
                const c = this.beside(k === 'ArrowLeft' ? -step : k === 'ArrowRight' ? step : 0, k === 'ArrowUp' ? -step : k === 'ArrowDown' ? step : 0);
                // (With the zoom given, as MapLibre GL JS does: on the globe the arrows keep the zoom, and the size of the globe changes.)
                this.easeTo({center: c, zoom: this.tr.zoom, duration: 200});
            }
        }));
    }

    /** Only in this library: returns the attribution of each source, which can contain HTML. */
    getAttributions(): string[] {
        // As in MapLibre GL JS: only the sources that a visible layer uses at the current zoom, and no blank text.
        const z = this.tr.zoom, sources = this.resolved?.sources ?? {}, layers: any[] = this.rawStyle?.layers ?? [];
        // A `visibility` expression of the global state is evaluated by the engine, which reports the layers it hides (#1032).
        const used = new Set(layers.filter(l => l.source && (Array.isArray(l.layout?.visibility) ? !this.hidden.has(l.id) : l.layout?.visibility !== 'none') && z >= (l.minzoom || -Infinity) && z < (l.maxzoom || Infinity)).map(l => l.source as string));
        return [...new Set(Object.entries(sources).filter(([id]) => used.has(id)).map(([, s]) => s.attribution?.trim()).filter((a): a is string => !!a))];
    }

    remove() {
        this.removed = true;
        this.styleTurn++; // (no answer for a style counts from now on)
        this.gone.abort();
        this.uncover();
        for (const ac of this.protocolAborts) ac.abort();
        this.fire('remove');
        this.drop('was removed');
        for (const c of [...this.controls.keys()]) this.removeControl(c);
        for (const fn of this.inputCleanup) fn();
        this.tilePool?.release();
        this.drawQueue = [];
        this.endImageWait();
        this.observer?.disconnect();
        this.viewWatch?.disconnect();
        for (const fn of this.cleanup) fn();
        this.syncVideos();
        // (Safari keeps the buffers of a canvas after its context is lost, until it collects the canvas: a small canvas has small ones, #5510.
        // The canvas then gets its size back, which a page can read, and which makes no buffers for a lost context.)
        const c = this.canvas, {width, height} = c, main = this.renderer === 'main';
        if (main) c.width = c.height = 1;
        // The engine frees the memory of the GPU first. A worker is stopped a moment later, so that it gets the message.
        if (this.ready) this.send({type: 'destroy'});
        if (main) { c.width = width; c.height = height; }
        const workers = this.workers;
        setTimeout(() => { for (const w of workers) w.terminate(); }, 100);
        this.canvas.remove();
        this.unavailable?.remove();
        this.listeners = {};
    }
}

/** Padding as MapLibre takes it: one number for all sides, or any of the four sides. */
export type {PaddingInput} from '../geo/geo.ts';
import type {PaddingInput} from '../geo/geo.ts';
/** The options of `flyTo` that `easeTo` does not have, as in MapLibre GL JS. */
export interface FlyOptions {
    /**
     * How far the camera zooms out on the way: a larger value zooms out further.
     * @default 1.42
     */
    curve?: number;
    /**
     * The average speed of the flight, relative to `curve`.
     * @default 1.2
     */
    speed?: number;
    /** The average speed of the flight in screens per second. It overrides `speed`. */
    screenSpeed?: number;
    /** The zoom level at the top of the flight. It overrides `curve`. */
    minZoom?: number;
    /** The longest duration of the flight in milliseconds, without `duration`: a longer flight jumps to the target instead. */
    maxDuration?: number;
}
export type CameraInput = Omit<CameraOptions, 'padding'> & {padding?: PaddingInput};
function paddingOf(p: PaddingInput): [number, number, number, number] {
    return typeof p === 'number' ? [p, p, p, p] : [p.top ?? 0, p.right ?? 0, p.bottom ?? 0, p.left ?? 0];
}

/** Whether the user asked the system for less motion and the options `o` do not say that the animation is essential. */
export const reduced = (o: object) => !(o as {essential?: boolean}).essential && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The largest number of variants of one SVG template that a map draws. The values come from data, and the texture of the images has a fixed size. */
const MAX_VARIANTS = 1000;
/** Whether an image is given as the text of an SVG document (and not as a URL). */
export const isSVG = (source: unknown): source is string => typeof source === 'string' && source.trimStart().startsWith('<');
/** The time in ms that the loaded images (variants of templates, images of a resolver) may take to draw between two frames (#4541). */
const DRAW_BUDGET = 2;
/** The longest SVG file (in bytes) that `addImage` reads as text to find its size; a longer one is drawn at its natural size (#2828). */
const MAX_SVG = 200_000;
/** The style sheet of the controls, constructed once for each document (see `styles`). */
const sheets = new WeakMap<Document, CSSStyleSheet[]>();
/**
 * The name of a projection as MapLibre GL JS gives it in `projectiontransition`: `mercator`, `globe`,
 * `vertical-perspective`, `identity` or the name of a projection of `addProjection` (also while its code loads), and
 * `globe` for an expression (MapLibre makes a globe of each expression). A name that it does not know is `mercator`,
 * which it draws then.
 */
/** What an engine in a worker needs of a projection of `addProjection` that reprojects Mercator tiles: its GLSL and its `definition` (see `flatOf` of reproject.ts). */
const flatSpec = (type: unknown) => { const name = flatName(type), P = flats.get(name); return P && {name: name!, pre: P.pre, glsl: P.glsl, d: P.d}; };
export const projectionName = (type: unknown): string => flatName(type) ?? (Array.isArray(type) ? 'globe' : type === 'globe' || type === 'vertical-perspective' || projectionWait(type) ? type as string : projectionOf(type).name);
/**
 * For an engine in a worker: the data of each GeoJSON source of `data` as JSON text, which the engine passes
 * on to the tile workers (#2891, as `sendGeo` does since #2981). A structured clone of a large FeatureCollection costs
 * the page and the engine worker more time than the JSON, and the engine would write it again. The value in `data`
 * becomes `undefined`, and its key stays. Data that JSON refuses stays an object: the message then reports it.
 */
function geoText(data: Record<string, unknown>): Record<string, string> {
    const json: Record<string, string> = Object.create(null);
    for (const name in data) {
        const d = data[name];
        if (d && typeof d === 'object') try { json[name] = JSON.stringify(d); data[name] = undefined; } catch { /* (see above) */ }
    }
    return json;
}
/**
 * A deep copy. Structured clone refuses a proxy (a Vue reactive object, #242), and JSON reads through one. The field
 * `json` of a command or of the options of an engine (the text of GeoJSON data, see `geoText`) stays as it is.
 */
export function plain<T>(v: T): T {
    try { return structuredClone(v); } catch {
        const {json} = v as {json?: unknown}, text = (v: unknown) => { try { return JSON.stringify(v); } catch { return JSON.stringify(v, (k, x) => { if (k === 'metadata') try { JSON.stringify(x); } catch { return; } return x; }); } }; // (`metadata` of a layer can refer to itself, #5563; only that one is left out, #5603)
        return json ? {...JSON.parse(text({...v, json: 0})), json} : JSON.parse(text(v));
    }
}

/** The options of `toBlob`. */
export interface MapImageOptions {
    /**
     * The MIME type of the image, such as `'image/jpeg'`.
     * @default 'image/png'
     */
    type?: string;
    /** From 0 to 1, for `'image/jpeg'` and `'image/webp'`. */
    quality?: number;
    /** The width of the image in CSS pixels. A larger image shows more of the map. Without it, the image has the width of the map. */
    width?: number;
    /** The height of the image in CSS pixels. Without it, the image has the height of the map. */
    height?: number;
    /** The number of image pixels for each CSS pixel, for example 3.125 to print at 300 dpi. Without it, that of the map. */
    pixelRatio?: number;
}

/** Options for `addImage`, as in MapLibre, plus an explicit size in CSS pixels. */
export interface ImageOptions {
    width?: number; height?: number;
    /** How many image pixels make one CSS pixel (2 for a "@2x" image). */
    pixelRatio?: number;
    /** For icons fitted around text: the ranges that may stretch and the box the text sits in, in image pixels. */
    stretchX?: [number, number][]; stretchY?: [number, number][]; content?: [number, number, number, number];
    textFitWidth?: 'stretchOrShrink' | 'stretchOnly' | 'proportional'; textFitHeight?: 'stretchOrShrink' | 'stretchOnly' | 'proportional';
    /** The image is a signed distance field in its alpha channel: `icon-color` and `icon-halo-*` recolor it. Default false. */
    sdf?: boolean;
}

/**
 * The exact read of pixels (exact-pixels.ts), once a browser that distorts the canvas has needed it for an image. It
 * describes the browser, not a map.
 */
let exact: typeof import('../tiles/exact-pixels.ts') | undefined;

/**
 * The pixels (not premultiplied) of `source` drawn at `w` × `h` on `canvas`. A browser that adds noise to
 * `getImageData` gets them by an upload of the canvas into WebGL, once `addImage` has loaded that read (#431).
 */
export function canvasPixels(canvas: HTMLCanvasElement, source: CanvasImageSource, w: number, h: number): Uint8ClampedArray {
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d', {willReadFrequently: true})!;
    ctx.drawImage(source, 0, 0, w, h);
    return exact ? exact.imagePixels(canvas, w, h) : ctx.getImageData(0, 0, w, h).data;
}

const pixels = (canvas: HTMLCanvasElement, source: CanvasImageSource, w: number, h: number) => premultiply(canvasPixels(canvas, source, w, h));

function premultiply(px: ArrayLike<number>): Uint8Array {
    const out = new Uint8Array(px.length);
    for (let i = 0; i < px.length; i += 4) {
        const a = px[i + 3] / 255;
        out[i] = px[i] * a; out[i + 1] = px[i + 1] * a; out[i + 2] = px[i + 2] * a; out[i + 3] = px[i + 3];
    }
    return out;
}

/** Applies one diff of `updateData` to GeoJSON data and returns a new FeatureCollection. */
function applyDiff(data: any, diff: GeoJSONDiff, promoteId?: string | Record<string, string>) {
    const key = typeof promoteId === 'string' ? promoteId : promoteId?._geojsonTileLayer;
    const idOf = (f: any) => key ? f.properties?.[key] : f.id;
    let features: any[] = diff.removeAll ? [] : data?.type === 'FeatureCollection' ? data.features : data?.type === 'Feature' ? [data] : [];
    // (Of two added features with one id, the last one counts, as in MapLibre GL JS.)
    const added = new globalThis.Map((diff.add ?? []).map((f: any) => [idOf(f), f]));
    features = [...features.filter(f => !diff.remove?.includes(idOf(f)) && !added.has(idOf(f))), ...added.values()];
    for (const u of diff.update ?? []) {
        const i = features.findIndex(f => idOf(f) === u.id);
        if (i < 0) continue;
        const f = features[i] = {...features[i], properties: u.removeAllProperties ? {} : {...features[i].properties}};
        if (u.newGeometry) f.geometry = u.newGeometry;
        for (const k of u.removeProperties ?? []) delete f.properties[k];
        for (const p of u.addOrUpdateProperties ?? []) f.properties[p.key] = p.value;
    }
    return {type: 'FeatureCollection', features};
}

/** The data and the options (as text) of each GeoJSON source of a resolved style: what an engine that starts with it has. */
function geoOf(style?: ResolvedStyle) {
    return new globalThis.Map(Object.entries(style?.sources ?? {}).filter(([, s]) => s.type === 'geojson').map(([name, s]) => [name, {data: s.data, key: JSON.stringify([s.options, s.maxzoom])}]));
}

/** Whether two styles are equal, apart from the camera fields that MapLibre GL JS leaves out of a diff. */
function sameStyle(a: any, b: any) {
    const camera = {center: 0, zoom: 0, bearing: 0, pitch: 0, roll: 0};
    return equal({...a, ...camera}, {...b, ...camera});
}
function equal(a: any, b: any): boolean {
    if (a === b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
    const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
    return ka.length === kb.length && ka.every(k => equal(a[k], b[k]));
}
