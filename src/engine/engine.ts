import {heightsChanged} from '../geo/geo.ts';
import {EngineTransform as Transform} from '../geo/engine-transform.ts';
import {aboveSeaLevel, EXTENT, MIN_TILE_SIZE, TILE_SIZE, bezier, flatName, flats, globeStops, groundHeight, clamp, demLevel, keepSize, projectionOf, tileOrder, type HeightGrid, type Hold, type LngLatLike, type TileID} from '../geo/geo.ts';
import {compileFor, geo, IMAGE_OR, mergeFeatureState, parseColor, pickImage, plain, sizeT, warnOnce, type Feature, type MapStates} from '../style/expr.ts';
import {VARIANT, variantName} from '../style/markers.ts';
import {layerRules} from './rules.ts';
import {EASINGS, compileLayer, compileLight, lightTransition, transition, type EasingName, type LayerAnimation, isGeometrySource, screenTranslate, mapTranslate, loadSprite, tileURL, promoteIds, geometrySeeds, mltSources, type CompiledLayer, type FontSource, type ResolvedStyle, type Sprite, type SpriteIcon} from '../style/style.ts';
import {AtlasSpace} from './atlas-space.ts';
import {GLRenderer, SPRITE_ATLAS, emptyTile, type GLTile, type Scene, type TerrainTile} from './gl.ts';
import {boxAround, CollisionGrid, eastAngle, flatSize, FULL_CLIP, GROUND, liftOf, LineLists, moveLabel, padBy, perspective, placeLabels, placing, quadBox, waits, tooFar, renderItems, seenOf, type Placed, type Rejected, type RenderItem} from '../labels/placement.ts';
import {BASELINE, EM, GlyphAtlas, codeRanges, type Shaped, type Shaper} from '../labels/text.ts';
import {fetchWith, finalFailure, httpError, withTimeout, type Ask, type RequestAnswer, type RequestRules} from '../tiles/requests.ts';
import {checkImage, imageSize, MAX_IMAGE_PIXELS, MAX_TILE_BYTES, readBody} from '../tiles/bounds.ts';
import {decodeElevation, type DemEncoding} from '../tiles/elevation.ts';
import type {QuerySet} from '../tiles/query.ts';
import type {ElevationTile, FeatureStates, Hub, TileBackend, TileRequest} from '../tiles/tiles.ts';
import {globeBuild, overlaps, type IconBatch, type LabelSrc, type TileGL} from '../tiles/tile.ts';
import {newPMCache} from '../tiles/tile-fetch.ts';
import {isPartFailure, oncePerPart, part, type PartName, type Parts} from './parts.ts';
import {RARE_LAYERS, hasSpace} from './gl-names.ts';

export interface CameraOptions {
    center?: LngLatLike; zoom?: number; bearing?: number; pitch?: number; /** The roll in degrees. */ roll?: number; /** Space at the edges covered by other things: top, right, bottom, left. */ padding?: [number, number, number, number];
    /** The height of the map center in meters, kept until it is set again (`setCenterElevation`); `null` puts the center on the ground. */
    elevation?: number | null;
}
export type {FontSource} from '../style/style.ts';
export interface EngineOptions extends CameraOptions {
    style: ResolvedStyle; width: number; height: number; dpr: number; fontFamily: string; fonts?: FontSource[];
    minZoom?: number; maxZoom?: number; maxPitch?: number; worldCopies?: boolean; antialias?: boolean;
    /** `loadingGrid` of the description (#3945): `true`, `false` or a CSS color. */
    grid?: boolean | string;
    /** `scaleFactor` of the description (#4105). */
    scale?: number;
    /** The page's rules for requests at the start, so that the first tiles follow them too (#355). */
    requests?: RequestRules;
    /** Answers that the page requested before the engine started, by URL (only for an engine on the page's thread). */
    early?: Map<string, Promise<Response>>;
    /** Tiles are not requested again when they expire (`refreshExpiredTiles: false` of the compat entry). */
    noExpiry?: boolean;
    /** The labels of each source collide only with labels of the same source (`crossSourceCollisions: false` of the compat entry). */
    bySource?: boolean;
    /** Terrain tiles have no skirts (`terrainSkirtLength: "none"` of the compat entry). */
    noSkirt?: boolean;
    /** The height of the center in an engine before this one, for 3D terrain: a drag that goes on keeps it. */
    centerHeight?: number;
    /** The data of GeoJSON sources of `style` as JSON text, from a page whose engine is in a worker (#2891). */
    json?: Record<string, string>;
}
export interface FeatureQuery { radius: number; zoom?: number; sources?: string[]; sourceLayers?: string[]; filter?: unknown; geometry?: boolean }
export type Command =
    | {type: 'resize'; width: number; height: number; dpr: number}
    | ({type: 'jump'; /** The vertical field of view in radians. */ fov?: number; /** The jump is a step of a gesture, which keeps the pitch and the zoom that it edits over 3D terrain. */ gesture?: boolean; /** A change of `padding` or `centerElevation` of the description: a running move, a glide or a wheel zoom goes on (#5339). A center and a zoom are the new end of the move. */ on?: boolean; /** The page gets a report of the camera also when the jump changes nothing. */ tell?: boolean; /** The camera of a style (compat entry): a wheel zoom goes on from it (#5624). The number is what the jump adds to the zoom. */ wheel?: number} & CameraOptions)
    | ({type: 'ease'; duration: number; /** The time of the call on the page (`Date.now()`): the ease starts then and not when the engine handles the command, which a busy worker does late (#4765). Not `performance.timeOrigin` plus a time: each thread fixes its `timeOrigin` at its start (#4524). */ at?: number; around?: [number, number]; easing?: number[] | EasingName; fly?: number[]; /** `preload` of the move, in milliseconds: the camera waits at the start for the tiles of the end view and the coarse tiles of the path of a flight, at most this long (#4114). */ wait?: number; /** The zoom to add to the zoom that the engine has when it starts the ease (the inertia of a pinch, #2812). It replaces `zoom`. */ zoomBy?: number; /** The live point (source and id) that the ease aims at in each frame, for `follow` with the options of `moveTo` (#4586). It does not end the follow. */ chase?: [string, string | number]; /** The ease sets no center and does not end the follow of a live point, which places the center in each frame: a zoom, a turn or a tilt while the camera follows (#4697, #4698). */ keep?: boolean} & CameraOptions)
    /** Moves the map by a screen distance. With `x`, `y` (where the pointer now is) the ground first grabbed stays under the pointer, tilt, terrain and all. */
    | {type: 'pan'; dx: number; dy: number; x?: number; y?: number}
    /** `turn`: the globe turns by these degrees about its center, and then zooms about the place that was under the point. */
    | {type: 'zoom'; delta: number; x: number; y: number; turn?: number}
    | {type: 'wheel'; delta: number; x: number; y: number; kind: 'wheel' | 'trackpad'; /** The zoom where a turn that the engine before had begun ends (see `wheel` of the event `camera`). */ target?: number; snap?: number; from?: number; /** The rates that the application set: of a trackpad and of a mouse wheel. */ rates?: [number?, number?]}
    | {type: 'rotate'; delta: number; pitch?: number; roll?: number; x?: number; y?: number}
    | {type: 'fling'; dx: number; dy: number; ms: number; bearing?: number}
    | {type: 'stop'}
    /** Requests the tiles of a view and keeps them (`preload` of the main API; #4114). The answer is `true` when they have all arrived, `false` when a newer `preload` or a movement replaced it first. */
    | ({type: 'preload'; id: number} & CameraOptions)
    /** Commands that the page sent in one task, run in one task here, so that no frame comes between them (#3942). */
    | {type: 'many'; list: Command[]}
    | {type: 'limits'; minZoom: number; maxZoom: number; maxPitch: number; minPitch?: number; maxBounds?: [number, number, number, number] | null; worldCopies?: boolean; keep?: boolean; /** See `Transform.aniso`. */ aniso: number}
    /** Throws away a source's tiles (all sources if none is named) and loads them again. */
    | {type: 'refresh'; source?: string}
    /** The parameters of `setSourceTileLodParams` (maximum zoom levels on screen, tile count ratio) for these sources; an empty `lod` drops them (removeSource). */
    | {type: 'lod'; sources: string[]; lod: number[]}
    /** The debug drawing of the compat entry (`showCollisionBoxes` and the others; #3075). */
    | {type: 'debug'; on: Record<string, boolean>}
    /** `loadingGrid` of the description (#3945): `true`, `false` or a CSS color. */
    | {type: 'grid'; grid?: boolean | string}
    /** `scaleFactor` of the description (#4105): text and icons this many times larger. */
    | {type: 'scale'; scale: number}
    /** The time of `setNow` of the compat entry (ms since 1970 by `Date.now()`), or `null` when the time runs again: the animations of the map follow it (#3141). */
    | {type: 'now'; at: number | null}
    | {type: 'style'; style: ResolvedStyle; reload: boolean; /** A number for each source that changes when the page changes what its tiles are built from. */ versions?: Record<string, number>;
        /** The data of the GeoJSON sources that are new or changed since the last style (the sources in `style` carry no data). */ data?: Record<string, unknown>;
        /** The data of some of the sources of `data` as JSON text, from a page whose engine is in a worker (#2891). */ json?: Record<string, string>;
        /** A whole new style (`setStyle` without `diff`): its paint values do not transition from the style before. */ instant?: boolean; /** The number of the change that the page resolved: `imagemissing` carries the number of the style that it asked for (#3290). */ turn?: number}
    /**
     * The images that are SVG templates: the slots of each one by name. `changed` has the names whose template is new,
     * other or gone: their variants are dropped and asked for again. `rebuild`: the slots are different, so tiles are built again.
     */
    | {type: 'templates'; slots: Record<string, string[]>; changed: string[]; rebuild: boolean}
    | {type: 'fonts'; fonts: FontSource[]}
    | {type: 'image'; name: string; w: number; h: number; width: number; height: number; data: Uint8Array; stretchX?: [number, number][]; stretchY?: [number, number][]; content?: [number, number, number, number]; textFitWidth?: 'stretchOrShrink' | 'stretchOnly' | 'proportional'; textFitHeight?: 'stretchOrShrink' | 'stretchOnly' | 'proportional'; sdf?: boolean; update?: boolean; fromRender?: boolean}
    | {type: 'removeImage'; name: string; later?: boolean}
    /** A new frame of a video or canvas source (the page makes it). The engine closes the bitmap. */
    | {type: 'frame'; source: string; image: ImageBitmap}
    | {type: 'geojson'; source: string; data?: unknown; /** The JSON of the data, from a page whose engine is in a worker. */ json?: string}
    /** Replaces the feature state of one source ("sourceLayer|id" -> state); its tiles are rebuilt in place. */
    /** The states of the features that changed (`null`: no state), or all states of the source with `replace`. */
    | {type: 'featureState'; source: string; states: FeatureStates; replace?: boolean}
    | ({type: 'query'; id: number; lng: number; lat: number} & FeatureQuery)
    /** Features that style layers draw, in a rectangle of the screen. Each set is one style layer (its radius is in pixels). */
    | {type: 'queryRendered'; id: number; box: [number, number, number, number]; sets: (QuerySet & {source: string})[]; geometry?: boolean}
    | {type: 'elevation'; id: number; lng: number; lat: number; source?: string; zoom?: number}
    | {type: 'repaint'; /** Draws in this task, for a print of the page. */ now?: boolean}
    /**
     * The page is hidden and waits for nothing (`on`): an engine that has reported `idle` since the last change of its camera or
     * its style draws no frame for new data (see `rest`). Without `on`, it draws its latest state (#4915).
     */
    | {type: 'pause'; on: boolean}
    /**
     * The paint values that repeat (`animations` of the description, #1870), in place of the ones before. `still`: the user
     * asks for reduced motion, and the item keeps its first value. `hidden`: the map is scrolled out of view, and a loop asks
     * for no frame.
     */
    | {type: 'animations'; list: (LayerAnimation & {still?: boolean})[]; hidden?: boolean}
    /**
     * The data of a GeoJSON source with the option `live` (#1870), which the engine draws itself at each frame (`null`: the
     * source has tiles again). A point with an id that the source had moves from where it is drawn now to its new
     * position, and its numbers go to their new values, over `glide` milliseconds. With `extrapolate`, a point with `speed`
     * and `heading` moves on from each position for up to that many milliseconds (#4363).
     */
    | {type: 'live'; source: string; data: unknown; glide: number; extrapolate?: number; /** `live.trail.positions` (#4361). */ trail?: number; /** When the page made the patch (`Date.now()`): a late delivery does not make the points lag (#4473). */ at?: number; /** In place of all this: asks for the points, their trails and the times of the animations now (`Moving`, #5511). */ ask?: number}
    /** The center of the camera follows a live point (`follow` of the description, #1870) until a drag, an ease or a jump to a center (`source: null` ends it too). */
    | {type: 'follow'; source: string | null; id?: string | number}
    /** The live points whose places the engine reports with `places`, for the overlays that stay on them (#5352). */
    | {type: 'pins'; pins: [string, string | number][]}
    /** The map was removed: free the memory of the GPU. */
    | {type: 'destroy'}
    /** Which requests the page wants to change (see requests.ts), and the page's answer to one question. */
    | {type: 'requests'; rules: RequestRules}
    /** The browser is online again: the tiles that failed are requested now, and not at their next try (#5429). */
    | {type: 'online'}
    | ({type: 'resourceResult'; id: number} & RequestAnswer)
    /** Asks for a `frame` event after each frame that is drawn (for the `render` event of the map). */
    | {type: 'frames'; on: boolean}
    /** Asks for a `beforeFrame` event before each frame (images with `render()`, #2128). The frame does not wait for the page. */
    | {type: 'beforeFrames'; on: boolean}
    /** Asks for a `pong` event with the same number: in the next animation frame when the engine has drawn and has no frame planned, otherwise after the next frame that it has drawn to its end. With `now`, an engine that has drawn answers at once (#4393). */
    | {type: 'ping'; n: number; now?: boolean}
    /** In a worker: answers with the next frame that is drawn, encoded as an image (a Blob), taken in the same task as the frame (#965). */
    | {type: 'snapshot'; id: number; mime: string; quality?: number}
    /** For the benchmark page (#360): report the steps of each tile and the tiles of the view of each frame with `tile` events. */
    | {type: 'tileReport'; on: boolean}
    /** The compat entry, when a listener wants `data` or `sourcedata`: report each tile that has loaded with a `tileLoaded` event. */
    | {type: 'tileLoads'; on: boolean}
    /** The compat entry, with the engine on the main thread: draws its custom layers (custom-layers.ts). The answer is the WebGL context. */
    | {type: 'custom'; id: number; draw: GLRenderer['custom']}
    /** The compat entry, with the engine on the main thread: the answer gives the context, the texture and the place of a runtime image (#2784). */
    | {type: 'glImages'; id: number}
    | {type: 'bound'; id: number; fn: ((tr: Transform) => void) | null}
    /** A function that changes the camera before each frame (`setTransformCameraUpdate` of the compat entry; main thread only). With `step`, a step of a gesture comes: the function puts the camera that the gesture asked for back. */
    | {type: 'cameraUpdate'; fn: ((tr: Transform, step?: boolean, last?: boolean) => void) | null};
export type EngineEvent =
    | {type: 'camera'; lng: number; lat: number; zoom: number; bearing: number; pitch: number; roll: number; /** Ground height at the center with 3D terrain, else 0. */ elevation: number; exaggeration: number; /** The level of the elevation tiles that the camera heights read (see `demZoom`). */ dem: number; groundRange?: [number, number]; padding: [number, number, number, number]; moving: boolean; /** The zoom where the turn of the wheel that runs ends: a new engine goes on to it (#5656). */ wheel?: number; /** The camera moves only because it follows a live point (#1870): the page keeps `idle`. */ follow?: boolean; /** Every tile of the view has loaded and the sprite and the glyphs are ready: a page that has only jumped since `idle` keeps `loaded()` true (#4431). */ tiles?: boolean;
        /** During a drag: the ground that it grabbed, and the number of the command that grabbed it (#38). */
        grab?: [number, number, number];
        /** The number of the last command that the engine has applied (see `seq` in map.ts). */
        seq?: number;
        /** The time of the frame at which the animations, and a camera that follows a live point, placed this camera: ms since 1970 by the clock of the system (`Date.now()`), or the time of `setNow` while it is frozen. It is not `performance.timeOrigin` plus the time of the engine: each thread fixes its `timeOrigin` when it starts, so a step of the system clock between the start of the page and the start of a worker makes the two disagree (#4492). */
        at: number}
    /** `part`: the map waits only for newer data of GeoJSON sources or feature state, and draws all of both up to `seq`. The page can fire `load` for it, and not `idle` (#5698). */
    | {type: 'idle'; seq: number; part?: boolean}
    /** A turn of the wheel has ended and left the zoom as it was, at `minZoom` or `maxZoom`: no camera report tells the page (#5656). */
    | {type: 'wheelEnd'; seq: number}
    /** A drag, an ease or a jump to a center ended the follow of a live point (#1870). */
    | {type: 'followEnd'; source: string; id: string | number}
    /** Where the frame draws each point of the last command `pins`, `[lng, lat]`, or `null` for one that the data does not have (#5352). */
    | {type: 'places'; pins: [string, string | number, [number, number] | null][]}
    /** The names of the icons of the style's sprites, with the prefix `<id>:` for a sheet that is not `default`. */
    | {type: 'icons'; names: string[]}
    /** The tiles of a source for the view are all loaded, or are no longer all loaded. */
    | {type: 'source'; source: string; loaded: boolean; /** The version of the source that the page gave (see the `style` command). */ v: number}
    /** 3D terrain: the height grid of an elevation tile that has loaded (or, without `grid`, been dropped). */
    | {type: 'heights'; key: string; grid?: HeightGrid}
    /** About once a second while drawing: frames drawn per second and the engine's average CPU time per frame. */
    /** `labels`: how many labels and icons of the last frame were placed among the labels (the icons that the tiles have in buffers are not counted). */
    | {type: 'stats'; fps: number; frameMs: number; labels: number}
    /** The layers that the last style hides, also by a `visibility` expression of the global state. */
    | {type: 'hidden'; layers: string[]}
    | {type: 'frame'; /** The last command before the frame. */ seq: number; /** The frame has the whole picture, as at `idle`. Only the camera can still move, and a paint transition run. */ whole: boolean}
    /** `images`: the images that the tiles of the last frame and the patterns of its layers use (an image with `render()` that no layer uses is not rendered, as in MapLibre GL JS; #2236). */
    | {type: 'beforeFrame'; images: string[]}
    /** The tile workers have indexed the data of the last `geojson` command for this source. The page sends the next data then. */
    | {type: 'geojsonDone'; source: string}
    /** The engine still takes commands and runs its animation frames, and has its context, after the `ping` command with this number. */
    | {type: 'pong'; n: number; hold?: true}
    /** The worker asks the browser for its WebGL context (worker.ts), or waits for the link of a shader program (`waiting`). Its next message comes when the browser has given it (#4831, #4931). */
    | {type: 'context'}
    /** The wait for the link of a shader program that `context` began has ended (`waiting`). */
    | {type: 'linked'}
    /** The browser took the WebGL context away (for example, a phone that needs the memory). The page starts the map again. */
    | {type: 'contextlost'}
    /** A question to the page about one request. */
    | {type: 'resource'; id: number; url: string; kind: string}
    /** A frame at a new canvas size has been drawn. */
    | {type: 'resized'; width: number; height: number; dpr: number; /** The size of the drawing buffer, which the browser can clamp (#950). */ buffer: [number, number]}
    | {type: 'result'; id: number; value?: unknown; error?: string}
    /** `later`: a name after the first of a `coalesce` of images, which the page gives when it is an image of the style (#2827). */
    | {type: 'imagemissing'; name: string; later?: boolean; turn?: number}
    | {type: 'error'; message: string; source?: string; /** The projection of `addProjection` whose GLSL does not compile: the page forgets it too. */ flat?: string; /** For a failed request: its HTTP status (0 when it got no response) and URL. */ status?: number; url?: string; /** A glyph file that failed: the compat entry warns instead of firing `error` (#2951). */ glyphs?: boolean}
    /** After `tileReport`: a step of a tile (`req`, `ans`, `up`, `miss`, `fail`, `drop`, `rebuild`), or, with `kind` `frame`, the tile slots of the view in a frame. `t`: the engine's clock, in ms. */
    | {type: 'tile'; key: string | string[]; kind: string; t: number; error?: string; /** The vertices of a build of a trail (#4361). */ n?: number}
    /** After `tileLoads`: the tile `key` (`source|z/x/y`) has loaded. */
    | {type: 'tileLoaded'; key: string};

/**
 * The parts of the tile code (see parts.ts) that the sources of a style need. A part that is not named here still
 * loads when a tile needs it; naming it saves the wait for its file at the first tile. (A part for an expression of
 * the layers, as `within` would be, is chosen here from `style.layers`.)
 */
/** The identity of a web font: a font with the same key is not loaded again. */
const fontKey = (f: FontSource) => JSON.stringify([f.family, f.src, f.weight, f.style, f.unicodeRange]);

function partsFor(style: ResolvedStyle): PartName[] {
    const out = new Set<PartName>();
    for (const s of Object.values(style.sources)) {
        if (s.type === 'geojson') out.add('geojson');
        if (s.contour) out.add('dem');
        if (s.tiles?.some(t => t.startsWith('pmtiles://'))) out.add('pmtiles');
        if (s.mlt) out.add('mlt');
    }
    if (globeStops(style.projection?.type)) out.add('subdivide');
    return [...out];
}

/** The rules of the layers of one source, as `sourceSignature` makes its text from them. */
interface RuleSet { /** What the text has after the rules of the layers: the globe, and the global state that a layer reads. */ tail: string; /** The type of each layer and the text of its rules, by its id. */ byId: Map<string, [string, string]> }
/** More of `TileState`: the layers whose rules changed since the tile was built, when they can be built again alone (see `changedLayers`); `stateStale` is set with it. */
/** The picture of an image, video or canvas source. */
export type Picture = {url?: string; gl?: GLTile; /** The picture is on its way: the map is not idle (as in MapLibre GL JS, a picture that fails to load no longer holds it). */ loading?: boolean; /** Until the picture of a new URL has loaded: the corners of the one that is drawn, and the corners (as text) that came with the new URL. */ kept?: [[number, number][], string]; /** The corners that it was drawn at last. */ at?: [number, number][]; /** Corners that came with new GeoJSON data and wait for its tiles (see `moveCorners`), and the corners until then. */ due?: [number, number][]; queue?: {at: [number, number][]; sources: string[]; version: number; until: number; frame: number}[]};
export interface TileState { part?: string[]; /** Shows a build that arrived and that waits for the other tiles of a moved picture (see `moveCorners`), with the `tilesVersion` when it began. */ ready?: {began: number; go(): void}; /** The `tilesVersion` when the build that is drawn began (see `moveCorners`). */ began?: number; /** The last command (`seq`) when that build began: it has the data of the commands up to it (#5698). */ asked?: number; /** The last frame that drew the tile (`used` counts the overview too). */ drawn?: number }
/** The types of the layers whose buffers in a tile can be built again alone (see `rebuildState`). */
const ALONE = /^(fill|line|circle|heatmap|fill-extrusion)$/;
/**
 * Describes what a source's tiles depend on: first the source itself, then everything about its layers that is baked
 * into tile buffers (filters, layout, and paint values that vary per feature). Paint values that are the same for a
 * whole layer are applied at draw time, so changing them needs no new tiles.
 */
function sourceSignature(style: ResolvedStyle, name: string, /** Gets the rules of each layer by its id (the type, and the text of its rules), and what follows them in the text. */ parts?: (set: RuleSet) => void): [string, string] {
    const src = style.sources[name] as any;
    // (3D terrain is not part of this: an elevation tile keeps its heights, so that terrain goes on and off with the
    // tiles that are there. See `ground`. New data of a GeoJSON source is not part of it either: see `newData`.)
    // (The seed of `geometrySeed` is part of the build of a tile, not of its data: a style with another seed on the same
    // tiles builds them again in place, as a change of the layers does, and does not start the source over; #4101.)
    const source = JSON.stringify({...src, head: undefined, data: undefined, seed: undefined});
    if (!isGeometrySource(src)) return [source, '']; // image tiles do not depend on layers
    // (In the order of their ids: each layer is built on its own, so a new order of the layers draws the same tiles in
    // another order and needs no new tiles; #961.)
    const layers = style.layers.filter(l => l.source === name).map(l => layerRules(l)).sort((a, b) => (a[0] as string) < (b[0] as string) ? -1 : 1);
    // Layers that read global state are rebuilt when it changes. A tile for a globe is cut along a grid (subdivide.ts),
    // so a change between the globe and Mercator builds the tiles again.
    const tail = (globeStops(style.projection?.type) ? 'globe' : '') + (src.seed ?? ''), json = JSON.stringify(layers) + tail, state = json.includes('"global-state"') ? JSON.stringify(style.state ?? {}) : '';
    parts?.({tail: tail + state, byId: new Map(layers.map(l => [l[0] as string, [l[1] as string, JSON.stringify(l)]]))});
    return [source, json + state];
}

export interface TileState { state: 'loading' | 'ok' | 'error'; gl?: GLTile; /** Feature state changed, and the layers that read it are built again (see `rebuildState`). */ stateStale?: boolean; /** How many changes of feature state of the source the tile has (see `stateLog`): none when that is not known. */ stateSeen?: number; /** An image tile that the server does not have (404). */ missing?: boolean; /** A vector tile of a `sparse` source that the server does not have, cut from this ancestor (zoom, x and y) that it has, as in MapLibre GL JS (see `standIn`). */ from?: [number, number, number]; /** The zoom that the tile was built for (see `buildZoom`). */ band?: number; /** A tile past the deepest level of its source: its build for the zoom before, which comes back when the zoom does, as MapLibre GL JS keeps a tile for each overscaled zoom (#4025). */ kept?: {band: number; gl: GLTile; id: TileID; rules?: string; seen?: number}; /** A build for another level, made while the zoom changes: it is shown once the zoom has been still (`CONTOUR_WAIT`), and until then the old build is shown (#4292). `keep` is what the old build was built for, `go` shows this one. */ held?: {gl: GLTile; band: number; rules?: string; keep: Omit<NonNullable<TileState['kept']>, 'gl' | 'id'>; go(): void}; /** A number that changes each time the state or the content of the tile changes. */ rev?: number; /** Elevation tiles shaping 3D terrain: the lowest and highest ground on the tile, in meters. */ range?: [number, number]; /** An elevation tile: its heights, for when it shapes 3D terrain (see `ground`). */ dem?: {grid: HeightGrid; lo: number; hi: number}; used: number; cancel(): void; /** A failed load: how many loads of this tile have failed, and when it is requested again. */ tries?: number; retryAt?: number; /** The server gave the time of the next try (`Retry-After`). */ after?: boolean; /** Built, and waiting for its turn to be uploaded: it is not canceled when it leaves the view. */ built?: boolean; /** Shown, but built from data that has since changed. */ stale?: boolean; rebuilding?: boolean | 'other'; /** The tile worker that loaded the tile. */ backend?: number; /** When the tile was requested (`performance.now()`). */ sent?: number; /** When the tile arrived (`performance.now()`; none while `setNow` freezes the time, #3513): a raster tile fades in from then (see `fadeIn`) on the time of the map. */ at?: number; /** The rules of the style that the tile was built for (see `sourceSignature`). */ rules?: string; /** When the tile is out of date (`Date.now()`, see `expire`), and how many loads in a row came back out of date. */ expires?: number; late?: number; /** How many builds of the tile in a row have failed: only the first one fires an `error` (#2072). */ fails?: number; /** When the tile is built again after that (`Date.now()`). */ again?: number; /** The data of its source changed (`newData`): its next rebuild reports a `tileLoaded`, as a reload in MapLibre GL JS fires `sourcedata` (#2051). */ reload?: boolean; /** The `ETag` of the response of a vector tile: a reload of the expired tile with the same `ETag` (a 304) reports no `tileLoaded`, as in MapLibre GL JS (#2136). */ etag?: string; /** A tile that the engine requested for its overview and that no view has needed: its loads report no `tileLoaded`, as MapLibre GL JS does not load it (#2135). */ quiet?: boolean; /** A tile of a source with `preload` that no layer has drawn: the cache drops it before the others (#4862). */ pre?: boolean; /** The key of the bytes of a tile of geometry in the tile workers (see `forget`), */ bytes?: string; /** and the tile has been out of view, so they can be gone. */ away?: boolean }
/**
 * A label that is shown or fading. `drawn` is the copy of `placed` that the frames move with the map; it is made once
 * for each placement and changed in place in each frame, so that a frame makes no new object for a label (#692).
 */
interface LabelState { placed: Placed; opacity: number; target: number; drawn?: Placed; drawnFrom?: Placed; turned?: boolean }

const raf: (cb: () => void) => unknown = globalThis.requestAnimationFrame
    ? cb => globalThis.requestAnimationFrame(cb) : cb => setTimeout(cb, 16);
/** The commands that give the map new data or pixels, and `many`, whose commands come one by one: they wake no engine that rests on a hidden page (see `rest`). */
const DATA = /^(geojson|live|animations|featureState|image|frame|repaint|resourceResult|many)$/;
const MAX_TILES = 160;
/** Whether a frame after a pause is drawn twice (WebKit; see `lastFrameAt` in `frame`). */
const REPEATS = !/(Chrome|Firefox)\//.test(globalThis.navigator?.userAgent ?? '');
/**
 * Whether the engine asks for a frame that does nothing while tiles are built from new data. With it, Chrome on a Galaxy
 * S21 shows 10,000 new points 5 to 8 ms sooner (#5569). Safari shows them 3 to 5 ms later with it, on an M4 and an
 * iPhone 12 mini, and Chromium on an M4 at the same time. An engine in a worker shows them 2 to 3 ms later with it on the S21.
 */
const EMPTY_FRAME = typeof document !== 'undefined' && /Android.*Chrome\//.test(globalThis.navigator?.userAgent ?? '');
/** The keys of feature state whose change a source remembers, for the tiles that are built for them later (see `rebuildState`). */
const STATE_LOG = 256;
/** How long the zoom must be still before new contour tiles are made, in milliseconds. */
const CONTOUR_WAIT = 250;
/** At most this many tiles, over all sources, are requested by one `preload` (#4114): a view of 1920 x 1080 pixels at pitch 60 needs about 40 of one source. */
const PRELOAD_TILES = 64;
/** At most this many tiles of each source are requested early for one movement (#361). */
const PREFETCH_TILES = 6;
/** How often labels are re-decided while the map moves, and how long they take to fade. Between decisions they stay pinned to the map. */
const PLACE_INTERVAL = 250, FADE = 200;
/** While the zoom is changing quickly labels crowd together (or thin out) fast, so decide and fade sooner. */
const ZOOMING_PLACE_INTERVAL = 100, ZOOMING_FADE = 100;
/** How long a placement runs in one frame while the camera moves, in milliseconds (2 ms in MapLibre GL JS; #2982). */
const PLACE_SLICE = 2;
/**
 * A placement that runs in slices (see `placing` in placement.ts): `camera` is the camera of its start, `angle` and `fade`
 * are what its result brings, `until` is the end of the slice of this frame, and `cost` is the time of its slices so far.
 * `again` places in one piece with the same arguments.
 */
type PlaceJob = {run: Generator<void, Placed[]>; again: (shaper: Shaper) => Placed[]; camera: string; layers: CompiledLayer[]; glyphGen: number; angle: number; fade: number; until: number; cost: number; waited: boolean; /** The tiles of `Engine.reloaded` at its start. */ reloaded: Map<string, {was: GLTile['labels']}>; /** The boxes that collisions rejected, for `showCollisionBoxes` (see `placing`). */ rejected?: Rejected[]};
/**
 * Says whether the labels are placed again in this frame. `now` and `last` are the times of this frame and of the last
 * placement, and `cost` is how long the last placement took, all in milliseconds. While the camera moves, the time
 * between two placements is at least three times the cost: with many labels a placement can take longer than the
 * interval, and the map would place the labels again in every frame (#122). When the camera has stopped, the usual
 * interval applies, so that the labels settle soon. With `rest` (the map is at rest, or has not been idle yet) the labels
 * are placed in the next frame, as in MapLibre GL JS, so that the labels of a tile that has just arrived do not hold
 * up `idle` (#371); the time between two placements is still at least the cost of one.
 */
/**
 * Says whether the camera has stopped, for the placement of the labels: no animation runs, the camera did not change in
 * this frame, no drag holds the map, and the camera has been still for `still` ms, at least STOP_WAIT. The wait keeps a
 * gesture whose events come less often than the frames (a pinch or a trackpad on a busy page, a page that moves the
 * camera in every other frame) from placing the labels in each frame between two events (#122).
 */
export const cameraStopped = (animating: boolean, cameraChanged: boolean, held: boolean, still: number) => !animating && !cameraChanged && !held && still >= STOP_WAIT;
const STOP_WAIT = 50;
export const placeDue = (now: number, last: number, cost: number, zooming: boolean, moving: boolean, rest = false) =>
    now - last >= (rest ? cost : Math.max(zooming ? ZOOMING_PLACE_INTERVAL : PLACE_INTERVAL, moving ? 3 * cost : 0));
/**
 * The opacity of a label after `dt` ms of a fade of `fade` ms toward `target` (0 or 1). Before the first `idle` of the
 * map (`instant`), a label shows or hides at once, as MapLibre GL JS 6.17 does with a fade duration of 0 until its first
 * `idle` (#371): a label pushed out by the labels of a later tile must not hold `idle` back for a fade.
 */
export const fadeStep = (opacity: number, target: number, dt: number, fade: number, instant: boolean) =>
    instant ? target : target ? Math.min(1, opacity + dt / fade) : Math.max(0, opacity - dt / fade);
/** Camera feel, matching MapLibre's defaults so the map responds the way people expect. */
/**
 * The curve of flyTo (van Wijk and Nuij, as `flyTo` of MapLibre GL JS 6.17) from `tr` to `to`. `o` is [curve, speed,
 * screenSpeed, minZoom, maxDuration, 1 when the duration follows from the distance]. Returns [r0, rho, S, the factor of
 * u, the sign of an exponential zoom when the center does not move (else 0), the duration in milliseconds]; S is 0 when
 * the camera eases instead (nothing to fly, or longer than maxDuration, which is then a jump).
 */
function flight(tr: Transform, to: Transform, [rho, speed, screenSpeed, minZoom, maxDuration, auto]: number[], given: number, globe = false) {
    const [pt, pr, pb, pl] = to.padding, world = tr.worldSize;
    // On the globe (as in MapLibre GL JS): the zooms are those of the same size of the globe at the equator (see
    // `keepSize`), and the length of the way is that of the great circle on the globe at the start, in pixels.
    const z = (t: Transform, zoom = t.zoom) => globe ? zoom + keepSize(t.scaleLat(), 0) : zoom, z0 = z(tr), z1 = z(to);
    const cos = (lat: number) => Math.cos(lat * Math.PI / 180), arc = () => Math.acos(clamp(Math.sin(tr.lat * Math.PI / 180) * Math.sin(to.lat * Math.PI / 180) + cos(tr.lat) * cos(to.lat) * cos(to.lng - tr.lng), -1, 1));
    const u1 = globe ? arc() * world / (2 * Math.PI * cos(Math.min(Math.abs(tr.scaleLat()), 85.051129))) : Math.hypot((to.mx - tr.mx) * world, (to.my - tr.my) * world);
    const w0 = Math.max(tr.width - pl - pr, tr.height - pt - pb), w1 = w0 / 2 ** (z1 - z0);
    if (minZoom > -99) rho = Math.sqrt(w0 / 2 ** (Math.max(z(to, to.low()), Math.min(z(to, Math.max(minZoom, to.minZoom)), z0, z1)) - z0) / u1 * 2);
    const rho2 = rho * rho, zr = (i: number) => {
        const b = (w1 * w1 - w0 * w0 + (i ? -1 : 1) * rho2 * rho2 * u1 * u1) / (2 * (i ? w1 : w0) * rho2 * u1);
        return Math.log(Math.sqrt(b * b + 1) - b);
    };
    const r0 = zr(0);
    let S = (zr(1) - r0) / rho, sign = 0;
    if (u1 < 2e-6 || !isFinite(S)) {
        sign = w1 < w0 ? -1 : 1;
        S = Math.abs(Math.log(w1 / w0)) / rho;
    }
    const duration = 1000 * S / (screenSpeed ? screenSpeed / rho : speed);
    const jump = auto && duration > maxDuration;
    // (Nothing to fly: the camera eases, in 500 ms as easeTo does when no duration is given.)
    const still = Math.abs(w0 - w1) < 1e-6 && sign;
    return [r0, rho, jump || still ? 0 : S, w0 / u1 / rho2, sign, jump ? 1 : !auto ? given : still ? 500 : duration];
}
/**
 * An animation of the camera. `route` has the coarse tiles of the path of a flight (see `route`), and `ahead` the tiles of
 * the end view (see `cover`). With `preload` of the move, the camera waits at its start until `hold` (a time of the clock)
 * while one of them loads (#4114); `held`: it waited in the last frame.
 */
type Ease = {/** The limits of the camera changed during the ease: each frame is kept inside them. */ limited?: boolean; from: number[]; to: number[]; start: number; duration: number; around?: [number, number]; anchor?: Hold; easing?: number[] | EasingName; fly?: number[]; globe?: boolean; way?: number[]; route?: [string, TileID, string, number][]; ahead?: string[]; hold?: number; held?: boolean; /** See `chase` of the command `ease`. */ chase?: [string, string | number]; /** See `keep` of the command `ease`. */ keep?: boolean; /** The ease started with no place to aim at, because its point had no data yet. */ bare?: boolean; /** The distance of the camera from where the ease would put it when its point came, and the progress then (see `animate`). */ lead?: number[]; /** The camera at the end, without `around`. */ end: Transform; /** The progress in the last frame. */ k: number;
    /** A change of the end during the ease (see `bend`): what is added to the values of `from` and `to` (the center in degrees on the globe). It goes from `from` at the progress `k` to `to` at the end. */ bend?: {from: number[]; to: number[]; k: number};
    /** The padding of the description, when `bend` changes it on the way: a move that ends early ends with it. */ inset?: [number, number, number, number]; /** The height of the center at the progress `k`, from which it goes to the new `centerElevation`. */ rise?: {from: number; k: number}};
/** The part of the way from the progress `from` to the end at the progress `k`. */
const since = (from: number, k: number) => from < 1 ? clamp((k - from) / (1 - from), 0, 1) : 1;
const bent = ({from, to, k: at}: NonNullable<Ease['bend']>, k: number) => from.map((f, i) => f + (to[i] - f) * since(at, k));
/** The progress of the animation `e` at the part `t` of its time (0 to 1), after its easing. */
const eased = (e: Ease, t: number, q = e.easing, j = t * 64 | 0) => Array.isArray(q) ? q[j] + ((q[j + 1] ?? q[j]) - q[j]) * (t * 64 - j) : (EASINGS[q!] ?? defaultEasing)(t);
/** Puts `tr` where the animation `e` is at the progress `k` (0 to 1, after the easing). */
function pose(tr: Transform, e: Ease, k: number) {
    const v = e.from.map((f, i) => f + (e.to[i] - f) * k);
    // (As in MapLibre GL JS, the center goes ahead of a zoom in and stays behind a zoom out, so that the movement on the screen is even, #6156.)
    let part = k * 2 ** (clamp(e.to[2] - e.from[2], -1, 1) * (1 - k));
    if (e.fly) {
        // flyTo (van Wijk and Nuij, as in MapLibre GL JS): w is the width of the view relative to the start, u the
        // part of the way that the center has gone. (A flight of the zoom alone has no way; a follow that has one by the time its
        // point arrives goes along it with the progress, #4598.)
        const [r0, rho, S, c, sign] = e.fly, s = k * S;
        const u = sign ? +!!e.chase * k : c * (Math.cosh(r0) * Math.tanh(r0 + rho * s) - Math.sinh(r0));
        part = u;
        v[2] = k < 1 ? e.from[2] - Math.log2(sign ? Math.exp(sign * rho * s) : Math.cosh(r0) / Math.cosh(r0 + rho * s)) : e.to[2];
    }
    for (const i of [0, 1]) v[i] = e.from[i] + (e.to[i] - e.from[i]) * part;
    const b = e.bend && bent(e.bend, k);
    if (b) for (const i in b) if (!e.way || +i > 1) v[i] += b[i];
    // (New limits hold before the place of `around` is set, so that it stays under its pixel.)
    // (On the globe the turn to the place of `around` keeps the size of the globe, so the zoom is that of this size at the center of the last frame:
    // with the zoom of the end, each frame gave the globe another size, and the center went to and fro, #5979.)
    const size = e.globe && e.around ? v[2] + keepSize(0, tr.scaleLat()) : v[2];
    tr.zoom = e.limited && (!e.globe || e.around) ? clamp(size, tr.low(), tr.maxZoom) : size;
    tr.padding = [v[5], v[6], v[7], v[8]];
    tr.set(undefined, undefined, v[3], v[4], v[9]);
    if (e.anchor) tr.setLocationAt(...e.anchor);
    else if (e.way && tr.globe) { [tr.lng, tr.lat] = tr.globe.globeWay(e.way, part); if (b) { tr.lng += b[0]; tr.lat += b[1]; } tr.constrain(); }
    else { [tr.lng, tr.lat] = tr.toLngLat(v[0], v[1]); tr.constrain(); }
    if (e.globe) { tr.zoom = clamp(v[2] + keepSize(0, tr.scaleLat()), tr.low(), tr.maxZoom); tr.constrain(); }
}
const defaultEasing = bezier(0.25, 0.1, 0.25, 1), inertiaEasing = bezier(0, 0, 0.3, 1);
const WHEEL_STEP = 4.000244140625, WHEEL_RATE = 1 / 450, TRACKPAD_RATE = 1 / 100;

/**
 * Everything that happens per frame: camera animation, tile selection, label placement and drawing.
 * It never touches the DOM, so it runs unchanged on the main thread or inside a worker with an OffscreenCanvas,
 * driven purely by `Command` messages and reporting back through `EngineEvent`s.
 */

/** How many times a tile whose request failed is requested again. */
const TILE_RETRIES = 3;
/** After the last of those, the milliseconds until the next request, for as long as the view needs the tile (#686). */
const TILE_RETRY_LATER = 15000;
/** A request after the last retry runs in the background: `idle` and the loaded state of the source do not wait for it, and its failure fires no `error` (#686). */
const background = (t: TileState) => t.state === 'loading' && t.tries! > TILE_RETRIES;
/** The tiles `ideal` of a view and their coarse overview, up to 3 levels above and not below `minzoom`, as a frame keeps them (see `frame`). */
const withOverview = (ideal: TileID[], minzoom: number, dz = Math.min(3, ideal.length ? ideal[0].z - minzoom : 0)): TileID[] =>
    [...ideal, ...dz > 0 ? ideal.map(i => { const z = Math.max(minzoom, i.z - dz), x = i.x >> i.z - z, y = i.y >> i.z - z; return {z, x, y, w: i.w, key: `${z}/${x}/${y}`}; }) : []];
/** Says whether a tile has something that the placement of labels reads: labels, icons that labels avoid, or elevation data. */
function changesLabels(gl: GLTile) {
    for (const k in gl.labels) if (gl.labels[k].length) return true;
    for (const k in gl.icons) if (gl.icons[k].src.avoid) return true;
    return !!gl.raw;
}

/**
 * The message of a tile that failed names its source, after the prefix (#2099). A part of the worker that did not load
 * is not a fault of the source, and its message stays the same for each source, so that the map reports it once (#79).
 */
/** The fields of a failed request (`status`, `url`) for the message to the page. */
const failed = (err: any) => err.status == null ? {} : {status: err.status, url: err.url};
const tileMessage = (source: string, err: Error, m = String(err.message)) => isPartFailure(m) ? m : m.replace(/^(\[map-jr-gl\] )?/, `[map-jr-gl] E2106 The source "${source}": `);

/** The color of the grid of `loadingGrid` for the renderer (see `GLRenderer.loadGrid`): a color that does not parse takes the color from the background. */
const gridColor = (g?: boolean | string) => typeof g == 'string' ? parseColor(g) ?? true : !!g;

/**
 * Whether the sky, or space, shows in the view (see `drawSky` and `drawSpace`): a corner of the screen is above the line of the
 * horizon of Mercator, or its ray passes the globe. The ground ends at a line or at a cone, so a view with no such corner
 * shows neither. During the change to the globe either is enough. The edge is 1 pixel (Mercator) and 4 pixels (the globe) inside
 * the drawn one, because space reaches 2 pixels under the globe: the answer can be true too early, and never too late.
 */
export const skyShows = (tr: Transform, g: Scene['globe']) => [0, 1, 2, 3].some(i => {
    const x = i & 1 && tr.width, y = i & 2 && tr.height, r = tr.roll * Math.PI / 180;
    if ((!g || g.t < 1) && (tr.cx - x) * Math.sin(r) + (tr.cy - y) * Math.cos(r) > tr.horizon() - 1) return true;
    if (!g) return false;
    const q = [0, 1, 2].map(k => g.rays[k] * x + g.rays[k + 3] * y + g.rays[k + 6]), d = Math.hypot(...g.cam);
    // (The angle of the ray from the center of the globe, less that of the edge. NaN, from a rounded cosine, counts as shown.)
    return !(Math.acos(-(q[0] * g.cam[0] + q[1] * g.cam[1] + q[2] * g.cam[2]) / d / Math.hypot(...q)) - Math.asin(Math.min(1 / d, 1)) < -4 / tr.cameraDistance);
});

/** The fonts that the canvases of this thread draw with. */
const fontSet = (): any => typeof document === 'undefined' ? (globalThis as any).fonts : document.fonts;
/** The camera as numbers, to compare. */
const cameraNow = (tr: Transform) => [tr.lng, tr.lat, tr.zoom, tr.bearing, tr.pitch, tr.roll, tr.elevation, ...tr.padding];

export class Engine {
    tr = new Transform();
    /** The buildings of the last frame, for `nearestWall` of the transform, or null when a custom layer can draw at any place. */
    private walls: {id: TileID; tops: Float32Array; height: number; pad: number}[] | null = [];
    /** See `nearest` of the transform. (Below zoom 12 the globe bends the places of the tiles.) */
    private nearestWall(tr: Transform) {
        // (The plane is at most a tenth of the distance to the map center away, so a building farther away than that does not count.)
        return !this.walls || tr.globeness && tr.zoom < 12 ? 0 : this.walls.reduce((a, w) => tr.nearestWall(w.id, w.tops, w.height, w.pad, a), Math.max(tr.height / 50, tr.cameraDistance / 10));
    }
    private renderer: GLRenderer;
    private atlas: GlyphAtlas;
    private style!: ResolvedStyle;
    private layers: CompiledLayer[] = [];
    private tiles = new Map<string, TileState>();
    private frameNo = 0;
    /** The layers whose fonts the glyph atlas has looked up (see `GlyphAtlas.warm`). */
    private warmed?: CompiledLayer[];
    /** The layers and the fonts of their labels at each zoom (see `GlyphAtlas.warmScripts`). */
    private scriptFonts?: [CompiledLayer[], unknown[]];
    private scheduled = false;
    private nextReq = 1;
    /** The sources and the messages of failures that are final and not from a request, which are reported once (see the tile error). */
    private reportedFinal = new Set<string>();
    private nextBackend = 0;
    /**
     * The tile worker of each GeoJSON source. One worker has the data of a source and builds its tiles, as in MapLibre GL
     * JS, so that an update is parsed and indexed once and not once in each tile worker (#962). Sources take turns.
     */
    private geoHomes = new Map<string, number>();
    private geoHome(source: string) {
        let i = this.geoHomes.get(source);
        if (i === undefined) this.geoHomes.set(source, i = this.nextBackend++ % this.backends.length);
        return i;
    }
    private lastCamera = '';
    /**
     * An `ease` has come since the last report of the camera. The next frame reports the camera also when it is the camera of
     * the last report. A jump and an ease back to the camera before it can come before one frame, and when that frame comes
     * after the end of the ease, the camera of the frame is the old one. Without the report, the page kept the camera of the
     * jump, which it writes in advance, and the movement had no events (#4327).
     */
    private easeSent = false;
    /** A jump has come since the last frame: the page has its camera already, and a pan, a zoom or a turn after it is reported also when it ends at the last camera. */
    private leapt = false;
    /** `lastCamera` without the height of the ground and the exaggeration of the terrain. */
    private lastView = '';
    private wasIdle = false;
    private inResize = false;
    /** The last frame is the one that a resize drew at once, and no command has come since. */
    private drawnSize = false;
    /** The map has been idle once: the overview tiles wait for that (#326). */
    private wentIdle = false;
    /** Whether an `idle` has gone to the page. A first `idle` that a command of the page canceled in its task (`send` below) is owed to it (#4543). */
    private idleSent = false;
    /** The page has no `load` yet and has sent new data of a GeoJSON source or feature state: a frame that waits only for newer data is reported too (`part` of `idle`, #5698). */
    private dataOwed = false;
    /** The count of the commands `jump` and `ease`. */
    private cameraCalls = 0;
    /** When the previous frame began (performance.now()). */
    private lastFrameAt = 0;
    /** The time of `setNow` of the compat entry: the animations and transitions take it in place of `performance.now()` (#3141). It is on the scale of `performance.now()` of the engine: the engine turns the `Date.now()` time of the command into it (#4523). */
    private frozen: number | null = null;
    /** The time of the animations: `performance.now()`, or the time of `setNow`. */
    private clock() { return this.frozen ?? performance.now(); }
    /** `clock` for the transitions of paint values. (Made once: a function made in `setStyle` would keep each style alive, #4406.) */
    private clockFn = () => this.clock();
    /** The view at the end of the movement under way, its tiles are requested early (#361). */
    private target: Transform | null = null;
    /** Tiles requested for a target that are on their way: they finish when a newer movement replaces it (#361). */
    private early = new Set<string>();
    /** The tiles of the last `preload` (#4114), kept in the cache until a movement of the camera by a call or a newer `preload`; `id` is the query that waits for them. */
    private preloaded: {id: number; keys: string[]; done?: boolean} | null = null;
    /** The last frame had no tile of a drawn source on its way: the tiles of a source with `preload` can be requested (#4862). */
    private viewIn = false;
    /** The average time from the request of a tile to its arrival, in milliseconds (see `request`). */
    private lag = 500;
    /** When the engine started. A map that never becomes idle (a long animation, a style that keeps repainting) requests
     * its overview this long after the start instead: 3 s is past the first idle of a usual map here, and short enough
     * that a fast pan still lands on blurry map (#326). */
    private readonly born = performance.now();
    private seq = 0;
    private moving = false;

    private ease: Ease | null = null;
    private wheel: {
        delta: number; kind: 'wheel' | 'trackpad'; x: number; y: number; lastEvent: number; snap?: number; from?: number; rates?: [number?, number?];
        target?: number; start?: number; easing?: (t: number) => number; doneAt?: number;
    } | null = null;
    private prevWheelEase: {start: number; easing: (t: number) => number} | null = null;
    private fling: {dx: number; dy: number; start: number; duration: number; done: number; turn: number; from: number} | null = null;
    private lastTime = 0;

    private labels = new Map<string, LabelState>();
    private placeDirty = true;
    /** For the delay of contour tiles while the zoom changes: the time of this frame, when the zoom last changed, and if a tile waits. */
    private frameTime = 0;
    private zoomMovedAt = -1e9;
    private zoomSeen = NaN;
    /** 3D terrain: the zoom of the style in the pictures of the ground (see terrainTiles). */
    private pictureZoom = NaN;
    private contourWait = false;
    private reportFrames = false;
    private preFrames = false;
    /** The images that the last `beforeFrame` event named. */
    private preImages: string[] = [];
    /** Whether the page runs `render()` of its images now (main renderer), and whether the next frame skips it (#2279). */
    private inPreFrame = false;
    private skipPreFrame = false;
    private drew = false;
    private pinged = 0;
    /** The `snapshot` commands that wait for the next frame. */
    private shots: Extract<Command, {type: 'snapshot'}>[] = [];
    /** The WebGL context is gone: nothing more is drawn. */
    private lost = false;
    // Requests that the page can change. This thread and the tile workers ask the page through `ask`.
    private rules?: RequestRules;
    private asked = new Map<number, (a: RequestAnswer) => void>();
    private nextAsk = 0;
    private ask: Ask = (url, kind) => new Promise(done => { this.asked.set(++this.nextAsk, done); this.emit({type: 'resource', id: this.nextAsk, url, kind}); });
    /** The PMTiles archives of this map (for the queries of the page; the tile threads have their own). */
    readonly pm = newPMCache();
    /** `destroy` aborts it, and the requests of the engine end (#5744). */
    private gone = new AbortController();
    private fetchAs = (kind: string) => withTimeout(fetchWith(() => this.rules, this.ask, kind), undefined, this.gone.signal);
    /** When the camera last changed. A short time after that still counts as movement, so that a pause in a gesture does not start costly work. */
    private cameraMovedAt = -1e9;
    /**
     * When the camera of a follow of a live point last moved (#4565). A follow does not set `cameraMovedAt`, which keeps the
     * map from `idle`. Its frames are still drawn as for a map that moves, because images and labels at whole pixels step
     * against the map in each frame.
     */
    private followMovedAt = -1e9;
    /** The timer of the frame at rest after a follow has stopped moving the camera. */
    private followRest?: ReturnType<typeof setTimeout>;
    /** How many sprite and font downloads are in progress. */
    private spritePending = 0;
    /** The code of the animations (#1870), which loads at the first of their commands (animate.ts, which keeps its state on the engine). */
    private anim?: typeof import('./animate.ts');
    /** The live point that the camera follows (see animate.ts, #1870); a drag, an ease or a jump to a center ends it. */
    private followed?: unknown;
    /** The center of this frame is the live point of `followed` (see `followLive`). */
    private following = false;
    /**
     * The camera follows a live point, and nothing else moves it (#1870). Its moves, and the placement and the fades of
     * labels that they bring, do not keep the map from `idle`: only tiles and data that load do.
     */
    private followOnly = false;
    /** The time of the frame that is drawn: all animated values of a frame are of one moment (#1870). */
    private drawnAt = 0;
    /** When the last paint transition ends (#960): the map draws until then and is not idle. */
    private transitionEnd = 0;
    /** The light of the style, with its transitions (#5272). */
    private light = compileLight(null);
    /** The answers that the page requested before the engine started, while the first style is set. */
    private answered?: Map<string, Promise<Response>>;
    private lastPlace = -Infinity;
    /** How long the last placement took, in milliseconds. */
    private placeCost = 0;
    /** The placement that runs in slices while the camera moves, until it ends. */
    private placeJob: PlaceJob | null = null;
    /**
     * The `resets` of the atlas and the camera of the last placement from an empty atlas that did not fit (see `placeAgain`).
     * An atlas that has been emptied since does not hold the glyphs of that view, also when a placement while the camera
     * moves to that view fills it again and sets `keep` (#4954).
     */
    private fittedCamera = '';
    /**
     * The camera and the layers of the placements that put the glyphs into the atlas since it was last emptied (`at` is
     * `resets` of the atlas then), or no camera when placements of more than one view did, and the labels of the last of
     * these placements in their order. A placement of that view after more of its tiles have come does not empty a full
     * atlas, and one after a change of its text does (see `frame`).
     */
    private filler = {camera: '', layers: [] as CompiledLayer[], at: -1, labels: [] as Placed[]};
    /** The opacity of each label (by key) when the glyph atlas was emptied, until the next placement shows it again. */
    private shownBeforeReset = new Map<string, number>();
    private placeAngle = 0;
    /** The lists in which `moveLabel` lays text along its line in each frame. */
    private lineLists = new LineLists();
    /** The view of the last frame (`moveLabel` keeps a label along a line while it stays): its signature, its layers and its number. */
    private viewSig = ''; private viewLayers: unknown = null; private viewId = 0;
    private placeZoom = 0;
    /** The lowest zoom of the camera since it was last at rest (see `low` of `placing`). */
    private lowZoom = 0;
    private fade = FADE;
    /** The tiles (`TileID.key`) that arrived in the last half second, with the time: at rest, their new labels show without a fade. */
    private freshTiles = new Map<string, number>();
    /**
     * The tiles of GeoJSON sources that were built again since the last placement, by source and tile, with the labels that
     * they had at that placement. As in MapLibre GL JS (`justReloaded`), a label that the data did not have shows at once and
     * one that it has no more goes at once; a label that the data has before and after fades (#5477).
     */
    private reloaded = new Map<string, {was: GLTile['labels']}>();

    private sprite: Sprite | null = null;
    private spriteUrl = '';
    // The sheets of the sprite that were asked for, by the URL of their files: a sheet that stays is not requested again (#5249).
    private sheets = new Map<string, Promise<{sprite: Sprite; image: ImageBitmap}>>();
    private styleFonts = '';
    /** The web fonts that were given to the browser, as text (see `loadFonts`). The glyph atlas reads them as its `faces`. */
    private fontsLoaded = new Map<string, {face?: FontFace, dropped?: boolean, name: string, ranges: number[][]}>();
    /** The keys of `fontsLoaded` that the faces of the style gave: a style that does not name them any more takes them out. */
    private styleKeys = new Set<string>();
    /** The end of the last call of `loadFonts`: the next call adds its faces after it. */
    private fontsAdding: Promise<void> = Promise.resolve();
    /** The faces that this map gave to the browser, which it takes back when it is removed, and the part of their family name that is this map's (see `own` of the atlas). */
    private faces: FontFace[] = [];
    private fontId = Math.random().toString(36).slice(2, 8);
    /** Counts the family names of `own`: a family that comes back after its faces were taken out gets a new name (#4183). */
    private fontNames = 0;
    private images = new Map<string, SpriteIcon & {custom: true; gone?: true}>();
    private missing = new Set<string>();
    /** The images of the map changed (`iconsRev` counts the changes): the icons that the tiles have in buffers are made again. */
    private iconsRev = 0;
    private iconsDone = 0;
    /** The last change that a frame saw, when it saw it, and when the first change since the last refresh was. */
    private iconsSeen = 0;
    private iconsLast = 0;
    private iconsSince = 0;
    /** An image that the map had is gone or has another place: each buffer is made again, not only those that wait for an image. */
    private iconsAll = false;
    private dem = new Map<string, Promise<{width: number; height: number; data: Uint8ClampedArray} | null>>();
    private dpr = 1;

    constructor(private canvas: HTMLCanvasElement | OffscreenCanvas, o: EngineOptions, private backends: TileBackend[], private emit: (e: EngineEvent) => void) {
        // A part of the tile code that did not load fails each tile and query that needs it: the map reports it once (#79).
        this.emit = oncePerPart(emit);
        this.noExpiry = o.noExpiry;
        this.bySource = o.bySource;
        this.noSkirt = o.noSkirt;
        this.rawElevation = (o.centerHeight ?? 0) / (o.style.terrain?.exaggeration || 1);
        this.renderer = new GLRenderer(canvas, o.antialias);
        this.renderer.iconOf = this.icon;
        if (typeof document === 'undefined') this.renderer.onWait = on => this.waiting?.(on);
        this.renderer.loadGrid = gridColor(o.grid);
        (canvas as EventTarget).addEventListener('webglcontextlost', () => { if (!this.lost) { this.lost = true; this.emit({type: 'contextlost'}); } }); // (not when the map itself freed the context)
        this.atlas = new GlyphAtlas(o.fontFamily);
        this.atlas.faces = this.fontsLoaded;
        this.atlas.images = name => this.icon(name);
        // (A reset of the atlas drops the labels, whose text points at stale glyphs. The next placement gives them their
        // opacity back, so that they do not fade in again.)
        this.atlas.onReset = () => { for (const [key, st] of this.labels) this.shownBeforeReset.set(key, st.opacity); this.labels.clear(); };
        this.atlas.flush = () => this.renderer.glyphs(this.atlas);
        this.atlas.fetchGlyphs = this.fetchAs('Glyphs');
        this.atlas.onGlyphs = () => this.glyphsArrived();
        this.atlas.onPartError = err => this.emit({type: 'error', message: String(err.message)});
        // (A glyph file that failed is reported once, and the atlas requests it again (#2951).)
        this.atlas.onGlyphsError = err => this.emit({type: 'error', message: String(err.message), glyphs: true, ...failed(err)});
        this.tr.width = o.width;
        this.tr.height = o.height;
        this.dpr = this.atlas.dpr = o.dpr;
        this.renderer.resize(o.width, o.height, o.dpr);
        Object.assign(this.tr, {minZoom: o.minZoom ?? -2, maxZoom: o.maxZoom ?? 22, maxPitch: o.maxPitch ?? 60, worldCopies: o.worldCopies ?? true, symbolScale: o.scale ?? 1});
        // (The projection decides how the camera is kept on the map: a globe is not kept inside the height of the world.)
        this.tr.globeStops = globeStops(o.style.projection?.type);
        this.tr.flat = flatName(o.style.projection?.type);
        this.tr.proj = this.renderer.proj = projectionOf(o.style.projection?.type);
        this.tr.set(o.center, o.zoom, o.bearing, o.pitch, o.roll);
        if (o.requests) { this.rules = o.requests; for (const b of backends) b.setRequests(o.requests, this.ask); }
        const hub: Hub = new Map();
        for (const b of backends) b.hub = hub;
        this.answered = o.early;
        this.setStyle(o.style, true, undefined, undefined, o.json);
        this.answered = undefined;
        if (o.fonts?.length) this.loadFonts(o.fonts);
    }

    /**
     * A glyph file has arrived: the labels that waited for it can be placed now. The labels on the map keep their
     * state (they did not use the file: a label waits for all its glyphs), so they do not vanish and fade in again.
     * (Clearing them here made all labels blink after a change of the view that needed a new glyph file, such as the
     * switch from the globe to the flat map: #463.)
     */
    private glyphsArrived() {
        this.lastPlace = -Infinity;
        this.invalidate();
    }
    /** Throws away placed labels (their shaped text is stale) and places again from scratch. */
    private relabel() {
        this.labels.clear();
        this.placeJob = null;
        this.lastPlace = -Infinity;
        this.invalidate();
    }

    /** Counts elevation tiles arriving, so heights derived from them (under markers) are refreshed. */
    private demVersion = 0;
    /** The elevation tiles that arrived last, with the version that each one made and its extent (mercator, 0 to 1). */
    private demArrivals: {version: number; x0: number; y0: number; x1: number; y1: number}[] = [];
    /**
     * `version` changes with each fill of the heights (`meshFills`), so that the GPU takes each new fill; `checked` is the newest
     * elevation data that is known not to change them; `tz` is the level of the terrain tile that they were made for (`terrainLevel`).
     */
    private meshHeights = new Map<string, {data: Float32Array; version: number; checked: number; used: number; tz?: number}>();
    private meshFills = 0;
    /** 3D terrain: a mesh waits for its new heights. Only a frame with terrain sets these three, so without terrain they are old (#5124). */
    private meshBehind = false;
    /** 3D terrain: a ground picture still waits for tiles of its sources, and `idle` waits for them too (#1493). */
    private groundWaits = false;
    /** 3D terrain: an elevation tile that the ground needs is still loading in this frame. */
    private demLoading = false;
    private grab: {lng: number; lat: number; at: number; seq: number} | null = null;
    /** 3D terrain: the center was set by the API rather than reached by a gesture, so it keeps its position. */
    private centreGiven = true;
    private unplacedSince = 0;
    private easeHeights: {ease: unknown; from: number} | null = null;
    /** 3D terrain: height of the ground at the map center in real (unexaggerated) meters. */
    private rawElevation = 0;
    /** The height of the map center in meters that the page set (`setCenterElevation`), or null: the center is on the ground. */
    private heldElevation: number | null = null;
    private lastPose = '';
    private movedAt = -1e9;
    /** When the center last took the height of the ground (a center set outright is not moved along the line of sight before the map moves, as in MapLibre GL JS, #1480). */
    private placedAt = -1e9;
    private lastTilt = '';
    private tiltedAt = -1e9;
    /** 3D terrain: the exaggeration in force this frame (zero with no terrain). */
    private exaggeration = 0;
    /** Counts changes to the style and its images, so cached terrain pictures know when they are out of date. */
    private styleVersion = 0;
    /** The part of `styleVersion` that new styles raised: what a style changes on the ground of 3D terrain is in `groundVersion`. */
    private styleSets = 0;
    /** Counts changes to the layers on the ground of 3D terrain (see `groundStyle` in terrain.ts), with the style and its layers that it was counted for. */
    private groundVersion = 0;
    private groundOf?: ResolvedStyle;
    private groundJSON?: string;
    /** The parameters of `setSourceTileLodParams` by source. */
    private lod: Record<string, number[]> = Object.create(null);
    private invalidate() { this.placeDirty = true; this.viewId++; this.repaint(); }

    /**
     * Places the labels of `job` again, to the end, from an empty glyph atlas, after the atlas was emptied part-way
     * through the placement. When the text of the view does not fit in the atlas even then (#3046), the labels are
     * placed again from an empty atlas, and then a last time, in which only the text that fits is shaped: the text of the
     * labels that come first in the order of placement. The labels after them are not shown, and the map warns once.
     * (Before, the result of the second placement was used, and its first labels pointed at glyphs that the atlas no
     * longer had.)
     */
    private placeAgain(job: PlaceJob): Placed[] {
        const atlas = this.atlas, wait: Shaped = {lines: [], width: 0, height: 0, lineHeight: 0, wait: true};
        // (Each text shaped, with the resets of the atlas after it, or -1 when the atlas was emptied while it was shaped.)
        const made = new WeakMap<Shaped, number>();
        let calls = 0, full = -1, limit = Infinity;
        const call = <T extends Shaped | null | undefined>(shape: () => T): T => {
            if (calls >= limit) return wait as T;
            const before = atlas.resets, s = shape();
            if (atlas.resets !== before && full < 0) full = calls;
            calls++;
            if (s && !made.has(s)) made.set(s, atlas.resets === before ? before : -1);
            return s;
        };
        const shaper: Shaper = {
            get generation() { return atlas.generation; },
            get measures() { return atlas.measures; },
            shape: (...a) => call(() => atlas.shape(...a)),
            vertical: (...a) => call(() => atlas.vertical(...a)),
            // (Drawing the glyphs of a label that is placed can empty the atlas too, so it counts as a call.)
            commit: s => { let ok = false; call(() => { ok = atlas.commit(s); return null; }); return ok; },
        };
        // (The atlas is emptied because it is full, or for another view: the text keeps its sizes, and the labels outside
        // the view whose text cannot reach into it are still skipped before they are shaped; see `LabelSrc.reach`.)
        // (Each placement here draws its glyphs only when it is kept: the atlas drops those of a placement that empties it.)
        atlas.defer();
        atlas.clear(false, true); atlas.onReset!();
        let placed = job.again(shaper);
        if (full < 0) return placed;
        // The first placement shaped the text of the labels outside the view whose reach was not known yet, and its glyphs
        // took places in the atlas. Placed again, these labels are skipped, as in each later placement of this view, so that
        // the labels of the view do not depend on what the placements before knew (#3919).
        atlas.clear(false, true); atlas.onReset!();
        calls = 0; full = -1;
        placed = job.again(shaper);
        if (full < 0) return placed;
        // The text of this view needs more than the whole atlas: the same placement from an empty atlas shapes the same
        // texts in the same order, and it stops before the text that emptied the atlas.
        atlas.clear(false, true); atlas.onReset!();
        calls = 0; limit = full; full = -1;
        placed = job.again(shaper).filter(p => !p.shaped || made.get(p.shaped) === atlas.resets);
        // Until the camera stops at another view, the atlas keeps these glyphs and is not emptied when it is full: the
        // text that needs more waits. Otherwise each placement of a zoom would place three times and draw every glyph
        // again (#3096).
        this.fitted(job);
        return placed;
    }

    /** The atlas keeps the glyphs of the view of `job`, and the text that needs more waits (see `keep` of the atlas). */
    private fitted(job: PlaceJob) {
        this.atlas.keep = true; this.fittedCamera = this.atlas.resets + '|' + job.camera;
        // E3046: The text of every label that the map places at one time must fit in one glyph atlas of 2048 × 2048
        // pixels. A glyph has the same size in the atlas at each "text-size". Text with many different characters, or
        // a font with tall glyphs, can need more. The map then shows the labels that come first in the order of
        // placement, and leaves out the labels after them, also their icons.
        warnOnce('E3046 The text of the labels in this view needs more glyphs than the glyph atlas holds (2048 × 2048 pixels), so some labels are not shown. Show fewer labels at this zoom, with "minzoom" or a "filter" on the symbol layers, or zoom in.');
    }

    /** The deepest loaded elevation tile at or above a position, and its zoom. */
    private demTile(x: number, y: number, z: number): {t: TileState; z: number} | null {
        const terrain = this.style.terrain, src = terrain && this.style.sources[terrain.source];
        if (!src) return null;
        for (let tz = Math.min(z, src.maxzoom); tz >= src.minzoom; tz--) {
            const n = 2 ** tz, t = this.tiles.get(`${terrain!.source}|${tz}/${Math.floor(x * n)}/${Math.floor(y * n)}`);
            if (t?.state === 'ok' && t.gl?.raw) return {t, z: tz};
        }
        return null;
    }

    /**
     * Whether the source of 3D terrain has no elevation data at a mercator position for now: its tile of the lowest level
     * there came back empty, or failed (a 404, a 5xx, a network error), or is being requested again after a failure. The
     * ground there is at sea level, as in MapLibre GL JS, and the camera does not wait for its height (#1820, #2589).
     */
    private demNone(x: number, y: number): boolean {
        const terrain = this.style.terrain, src = terrain && this.style.sources[terrain.source];
        if (!src) return false;
        const n = 2 ** src.minzoom, t = this.tiles.get(`${terrain!.source}|${src.minzoom}/${Math.floor(x * n)}/${Math.floor(y * n)}`);
        return !!t && (t.state === 'error' || t.state === 'loading' && !!t.tries || t.state === 'ok' && !t.gl?.raw);
    }

    /** Ground height at a mercator position in meters (exaggerated), from the best elevation tile loaded so far. */
    private heightAt = (mx: number, my: number, _unknown?: number, z?: number): number => {
        const src = z === undefined ? undefined : this.style.terrain && this.style.sources[this.style.terrain.source];
        return this.rawHeightAt(mx, my, src ? demLevel({z: z!}, src) : undefined) * this.exaggeration;
    };
    /** Height grids of the loaded elevation tiles, keyed "z/x/y"; mirrored to the page so it can project onto the ground too. */
    private heights = new Map<string, HeightGrid>();
    /**
     * The level of the elevation tiles that the camera and the queries read: the level that the mesh of the ground tile at the
     * center of the view reads (`demLevel` of `terrainLevel`), so that they give the height of the surface that is drawn
     * (#2946). With a steep tilt that ground tile can be of a coarser level than the zoom of the map, as in MapLibre GL JS
     * (#4849), and with a `tileSize` of 512 its terrain tile is of a coarser level still (#4856).
     */
    private demZoom(src: {minzoom: number; maxzoom: number; tileSize: number}) {
        const tr = this.tr, c = this.centerLevel, t = tr.terms, on = !!tr.heightAt;
        if (t !== c.terms || on !== c.on || src.tileSize !== c.size) { c.terms = t; c.on = on; c.size = src.tileSize; c.z = tr.coverLevel(t.mx, t.my, src.tileSize * 2); }
        return demLevel({z: c.z}, src);
    }
    /** The level of the ground tile at the center for `demZoom`, kept for the camera `terms` (heights are read thousands of times a frame). */
    private centerLevel = {terms: undefined as Transform['terms'] | undefined, on: false, size: 0, z: 0};
    /** (`from`: the deepest level to read, which the mesh of a ground tile limits, see demLevel in terrain.ts; `unknown`: the result where no tile has heights.) */
    private rawHeightAt(mx: number, my: number, from?: number, unknown = this.rawElevation): number {
        const src = this.style.terrain && this.style.sources[this.style.terrain.source];
        return src ? groundHeight(this.heights, mx, my, from ?? this.demZoom(src), src.minzoom, unknown) : 0; // where nothing is known yet, level with the center
    }

    /**
     * Tiles built by the workers and decoded raster tiles, waiting to be sent to the GPU. Sending is the most expensive
     * thing the drawing thread does when tiles arrive, and several often arrive together, so each frame sends only a limited amount.
     */
    /** The map was removed (`destroy`): nothing more is sent to the GPU. */
    private removed = false;
    private uploads: {bytes: number; make(): GLTile; done(gl: GLTile): void; drop?(): void}[] = [];
    /**
     * For each tile on the GPU, the largest sizes of each circle or line layer whose size depends on the feature (see
     * `QuerySet.most`). A query takes the largest over the tiles held now, as MapLibre GL JS takes them from its buckets,
     * so the reach follows the current paint and data (#2269).
     */
    private most = new WeakMap<GLTile, Record<string, number[]>>();
    private sized(tile: TileGL, gl: GLTile, r: Record<string, number[]> = Object.create(null)) {
        for (const [k, b] of Object.entries(tile.layers)) {
            const m = r[k.split('\0')[0]] ??= [0, 0, 0];
            if (b.type === 'line') b.most?.forEach((v, i) => m[i] = Math.max(m[i], v));
            if (b.type !== 'circle') continue;
            for (const a of [b.radius, b.radius1]) for (const v of a ?? []) m[0] = Math.max(m[0], v);
            for (let i = 0; i < (b.sb?.length ?? 0); i += 2) m[1] = Math.max(m[1], b.sb![i]);
        }
        this.most.set(gl, r);
        return gl;
    }
    private upload(tile: TileGL, wanted: () => boolean, outdated?: () => boolean): Promise<GLTile> {
        let bytes = 0;
        for (const b of new Set(Object.values(tile.layers))) for (const v of Object.values(b)) if (ArrayBuffer.isView(v)) bytes += v.byteLength;
        // (A tile that is no longer wanted when its turn comes is not sent.)
        return this.paced(bytes, () => { if (!wanted()) return emptyTile(); this.quiet = !!outdated?.(); try { return this.sized(tile, this.renderer.createTile(tile)); } finally { this.quiet = false; } });
    }
    /**
     * Does a piece of GPU upload work in its turn, so that one frame never has too much of it. `drop` frees what the
     * work holds when it never comes (the map was removed).
     */
    private paced(bytes: number, make: () => GLTile, drop?: () => void): Promise<GLTile> {
        if (this.removed) return drop?.(), Promise.resolve(emptyTile());
        return new Promise(done => { this.uploads.push({bytes, make, done, drop}); this.repaint(); });
    }
    private flushUploads(paced = true) {
        // While the camera moves, about 4 ms of upload work a frame. Before the first idle and while the camera is still,
        // no movement is smooth to keep, so a frame does up to 24 ms, which saves a frame for most tiles that waited and
        // still answers input soon (#436). A frame always uploads at least one tile, so that progress is certain.
        for (const t0 = performance.now(), ms = paced ? 4 : 24; this.uploads.length && performance.now() - t0 < ms;) {
            const u = this.uploads.shift()!;
            u.done(u.make());
        }
        if (this.uploads.length) this.repaint();
    }

    private pictures = new Map<string, Picture>();
    /**
     * The picture of an image, video or canvas source. When the URL of an image changes, the old picture stays, at its corners, until the
     * new one has loaded, as in MapLibre GL JS (`updateImage`, #5463).
     */
    private picture(source: string) {
        const url = this.style.sources[source].url;
        let st = this.pictures.get(source);
        if (!st || st.url !== url && !(st.url && url)) {
            if (st?.gl) this.renderer.destroyTile(st.gl);
            this.pictures.set(source, st = {});
        }
        return st;
    }
    /** The picture of an image source, whose request starts when its URL is new (see `pictureItems` in layers-more.ts, which draws it). */
    private loadPicture(source: string) {
        const src = this.style.sources[source], url = src.url, st = this.picture(source);
        if (st.url !== url) {
            if (st.gl) st.kept = [st.at!, String(src.coordinates)];
            st.url = url;
            st.loading = true;
            this.fetchAs('Image')(url!).then(async res => {
                if (!res.ok) throw httpError('image', url!, res.status);
                const image = await this.boundedImage(res, 'image', url!);
                if (this.pictures.get(source) === st && st.url === url) { if (st.gl) this.renderer.destroyTile(st.gl); st.kept = undefined; st.gl = this.renderer.createImageTile(image, undefined, {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'}); this.styleVersion++; this.invalidate(); }
                image.close();
            }).catch(err => this.emit({type: 'error', message: String(err.message), source, ...failed(err)})).finally(() => { if (st.url === url) st.loading = false; this.invalidate(); });
        }
        return st;
    }

    /** Counts each change to the set of tiles and their state, so that work that depends on the tiles can be kept until it changes. */
    private tilesVersion = 0;
    /** 3D terrain: the tiles of an image source that the view selects, found one time for each frame. */
    private viewCovers = new Map<string, TileID[]>();
    /** The tiles of a source that cover the view of `tr`. The elevation source of 3D terrain has tiles of twice its size (see `viewCover`), unless `size` gives a size. */
    private coverOf(tr: Transform, source: string, size?: number) {
        const src = this.style.sources[source], ground = !size && this.style.terrain?.source === source;
        const tiles = tr.tileCover(src.minzoom, src.maxzoom, size ??= ground ? src.tileSize * 2 : src.tileSize, !ground && (src.type === 'raster' || src.type === 'raster-dem'), this.lod[source]);
        return this.airCode ? this.airCode.coverRaised.call(this, tr, source, tiles, size) : tiles;
    }
    /** The part `raised`, once a style has a layer with `symbol-height-offset`: it finds the tiles that only such symbols need (#6025). */
    private airCode?: Parts['raised'];
    private viewCover(source: string) {
        let cover = this.viewCovers.get(source);
        if (!cover) {
            // The elevation tiles of 3D terrain are one level less detailed than the map, as in MapLibre GL JS (it selects
            // them as tiles of twice the size, and without rounding up). The ground and the relief shading need no more,
            // and a view then needs about a quarter of the elevation data.
            this.viewCovers.set(source, cover = this.coverOf(this.tr, source));
        }
        return cover;
    }
    /** The raster and elevation sources that a layer on the ground draws from. */
    private imageSources: string[] = [];
    private groundCache = new Map<string, ReturnType<typeof import('./terrain.ts').groundSources> & {used?: number}>();
    /**
     * The code of 3D terrain (terrain.ts), which loads on demand with the part for elevation data (#1849). Until it is
     * there, the map requests the elevation tiles of the view (`demFirst`) and holds its frame as it does for the
     * height of the center. When it fails to load, the map is drawn flat.
     * `terrainPart` is the code once it has loaded, and `terrainCode` is set from it once the program `terrain` has
     * linked (`GLRenderer.linked`): a map that has drawn a frame draws flat in the meantime, so that its frames do not
     * wait for the compile (130 to 200 ms in Safari on a Mac; #3861).
     */
    private terrainCode?: typeof import('./terrain.ts');
    private terrainPart?: typeof import('./terrain.ts');
    private terrainFailed = false;
    /**
     * The code of the layer types heatmap, hillshade and color-relief (layers-more.ts), which loads on demand with the
     * first style that has such a layer (#2215). Until it is there, these layers are not drawn and the map is not idle.
     */
    private layerCode?: typeof import('./layers-more.ts');
    /** The parts that the style asked for: `true` while one loads and once it has loaded, and after a failure the JSON of what asked for it (see `asksFor`). */
    private asks = new Map<PartName, string | true>();
    /** The code of space around the globe and above the horizon of Mercator (the part `space`, #4108, #4458), once a `sky` with space has asked for it. */
    private spaceCode?: typeof import('../geo/space.ts');
    /** The code of the sky and of the fog (the part `sky`, #5190), once a style with a `sky` has asked for it. */
    private skyCode?: typeof import('./sky.ts');
    /** Whether the last frame lacks a sky, a fog or space whose code still loads: the map is not idle then. */
    private skyWaits = false;
    /**
     * 3D terrain while its code loads: the elevation tiles of the view are requested now, in parallel with the code. The
     * frame asks for the nearest one (it places the camera) before the tiles of the flat layers, and for the others after
     * them, so that neither waits behind the other for a connection (#1849).
     */
    private demFirst(source: string, wanted: Set<string>, count = Infinity) {
        this.demLoading = !this.terrainFailed;
        const src = this.style.sources[source];
        // The tiles that the mesh of each ground tile reads (`demLevel`, as `terrainTiles` requests them), not those of the view
        // level, which the mesh does not read (#2952).
        for (const g of this.tr.tileCover(0, 22, TILE_SIZE).slice(0, Math.min(count, 96))) {
            const z = demLevel({z: this.tr.terrainLevel(g, src.tileSize)}, src);
            if (z < src.minzoom || z > g.z) continue;
            const x = g.x >> g.z - z, y = g.y >> g.z - z, t = {z, x, y, w: 0, key: `${z}/${x}/${y}`}, key = source + '|' + t.key, have = this.tiles.get(key);
            wanted.add(key);
            if (!have) this.request(source, t, key); else if ((have.used = this.frameNo, have.state === 'ok')) this.refresh(source, t, key, have);
        }
    }


    /** Per source: what its tiles were fetched from, and what they were built with. */
    private sourceLoaded = new Map<string, number>();
    private versions: Record<string, number> = Object.create(null);
    private sourceSigs = new Map<string, [string, string]>();
    /**
     * A new style whose layers are mostly new keeps the picture before it on screen (#4101): the tiles on
     * screen are built again in place, and until then they have nothing for the new layers, so the map showed the
     * background alone. The frames draw nothing (as `hold` of 3D terrain) until no tile in the view waits for its build,
     * the camera moves (from the camera of the picture on screen, `lastCamera`), or this time has come (2 s after the
     * change; 0 when no style is held). (A tile that the view still loads from the network does not hold the picture: it
     * would hold it for as long as a slow server takes.)
     */
    private styleHold = 0;
    /** The URL of the glyph files changed, and tiles with labels of the style before can still be on screen. */
    private newGlyphs = false;
    /**
     * A switch from Mercator to the globe that waits for the cut tiles: until then the map is drawn in Mercator. (A
     * tile without the cut has long triangles, which cut through the sphere near its edge, so that the background
     * showed through in wedges until the cut tiles arrived: #463.)
     */
    private globeWait: {stops: number[]; since: number} | null = null;
    /** The code that `tr.globe` has or waits for: `globe`, or the name of a flat projection (reproject.ts). */
    private globeName?: string;
    /** The projection (JSON) whose code did not load. */
    private globeFailed?: string;
    /** The parts of the tile code (see parts.ts) that the tile workers were told to load. */
    private partsSent = new Set<PartName>();
    /**
     * Starts to load the code of the queries (the part `query`, engine-query.ts) on this thread and in each tile worker
     * at once, after the first `idle` or at the first query (#2342).
     */
    private needQueries() {
        if (!this.partsSent.has('query')) { this.partsSent.add('query'); for (const b of this.backends) b.need(['query']); }
        return part('query');
    }
    /**
     * Loads a part when the style has a use for it (`use`: a value of the style, or nothing). `done` gets its code, or nothing when it failed.
     * A part that failed is asked for again when its use changes, and not with each change of the style (#5254). Returns
     * whether the part is asked for now.
     */
    private asksFor<K extends PartName>(name: K, use: unknown, done: (code?: Parts[K]) => void) {
        const before = this.asks.get(name), text = JSON.stringify(use);
        if (before !== true && !use) this.asks.delete(name);
        if (before === true || !use || before === text) return false;
        this.asks.set(name, true);
        part(name).then(done, (err: Error) => { this.asks.set(name, text); if (!this.lost) this.emit({type: 'error', message: String(err.message)}); done(); });
        return true;
    }
    /** What the tile workers last got from `setStyle` and `setContours`: they get it again only when it changes. */
    private sentRules?: string;
    private sentContours?: string;
    /** The states of this map (see `MapStates`). The tile builders have the feature state too; the engine reads it for the size of a circle in a query. */
    private states: MapStates = {g: {}, f: Object.create(null)};

    /**
     * `data`: the data of the GeoJSON sources that are new or changed. Without it (at the start), the sources of `style`
     * carry their data. The engine does not keep the data: the tile workers have it.
     */
    /** The `turn` of the last whole style that the page sent (see `imagemissing`). */
    private styleTurn?: number;

    private setStyle(style: ResolvedStyle, reload: boolean, data?: Record<string, unknown>, instant?: boolean, json?: Record<string, string>) {
        // (A new style can have an image that the style before did not have: the engine asks the page again, #628.)
        if (reload) this.missing.clear();
        // (The record of the changes of feature state of a source goes with the source.)
        for (const id of this.stateLog.keys()) if (!style.sources[id]) { this.stateLog.delete(id); this.stateParts.delete(id); }
        // A source that the new style removes or replaces drops its values of setSourceTileLodParams, as in MapLibre GL JS (#1059).
        for (const id in this.lod) if (this.style?.sources[id] && JSON.stringify(style.sources[id]) !== JSON.stringify(this.style.sources[id])) delete this.lod[id];
        // `encoding: 'custom'` of a `raster-dem` source (#590): the factors and the shift come from the style or from a
        // TileJSON as they are. When one is not a finite number, the source and its contours are read as `mapbox`.
        for (const [name, src] of Object.entries(style.sources)) {
            // (The tile cover takes a `tileSize` below 64 as 64; #4069.)
            if (!(src.tileSize >= MIN_TILE_SIZE)) warnOnce(`E4069 The source "${name}": a "tileSize" of ${JSON.stringify(src.tileSize)} counts as ${MIN_TILE_SIZE}. Give the size in pixels of the tiles of the source, for example 256 or 512.`);
            const bad = (e?: string | number[]) => typeof e == 'object' && !e.every(Number.isFinite);
            if (src.contour && bad(src.contour.encoding)) src.contour.encoding = 'mapbox';
            if (!bad(src.encoding)) continue;
            src.encoding = 'mapbox';
            warnOnce(`E590 The source "${name}": "redFactor", "greenFactor", "blueFactor" and "baseShift" of the encoding "custom" must be finite numbers. The source is read with the encoding "mapbox". Write a number for each one, or leave it out for its default (1, 1, 1 and 0).`);
        }
        // The globe (#463): the stops say at which zooms the projection draws it. Its code loads with the first style
        // that needs it (a part of the worker, `map-jr-gl-worker-globe.js`, or a chunk for the engine on the main
        // thread; #2006), and frames wait for it (see `frame`).
        // A switch from Mercator to the globe waits until the tiles that the globe draws are cut (see `holdGlobe` in globe.ts).
        const stops = globeStops(style.projection?.type), had = this.tr.globeStops;
        this.tr.flat = flatName(style.projection?.type);
        if (stops && !this.tr.globeStops && this.tiles.size) {
            // (A frame comes at the end of the wait also when no tile arrives, so that the map switches then.)
            if (!this.globeWait) setTimeout(() => this.invalidate(), 1010);
            this.globeWait ??= {stops, since: performance.now()};
        } else { this.globeWait = null; this.tr.globeStops = stops; }
        // A change of the projection loads the tiles again: the slopes of elevation tiles and the GeoJSON sources depend on it.
        const proj = projectionOf(style.projection?.type);
        if (proj !== this.tr.proj) { for (const [key, t] of this.tiles) this.dropTile(key, t); this.tr.proj = this.renderer.proj = proj; this.tr.constrain(); }
        // (The next projection can have a higher smallest zoom than the globe, and keeps the world in view: #5885.)
        else if (had) this.tr.constrain();
        // (A flat projection has its own code for the path of the globe, the part `reproject`. It takes the grid of the
        // image tiles from the part of the globe, so both load.)
        const flat = flatName(style.projection?.type), code = stops ? flat ?? 'globe' : this.globeName;
        // (Code that failed is asked for again when the projection changes, #5254.)
        const type = JSON.stringify(style.projection);
        if (!stops) this.globeFailed = undefined;
        if (code !== this.globeName && type !== this.globeFailed) {
            this.globeName = code; this.tr.globe = undefined;
            Promise.all([part('globe'), flat && part('reproject')]).then(([g, r]) => {
                if (this.globeName !== code) return;
                // (The GLSL of a projection of `addProjection` compiles first in the context of this map. When it does not, the
                // map forgets the projection and draws Mercator: the page sends the style again, see `flat` of EngineEvent.)
                const P = flats.get(flat);
                if (P?.pre && (r as typeof import('../geo/reproject.ts')).glslError(this.renderer.gl, P, flat!, e => this.emit(e))) { flats.delete(flat); return; }
                this.tr.globe = r ? {...g, ...r.of(flat!, P)} : g; this.repaint();
            }, err => { if (this.globeName === code) this.globeName = undefined, this.globeFailed = type; if (!this.lost) this.emit({type: 'error', message: String(err.message)}); });
        }
        data ??= Object.fromEntries(Object.entries(style.sources).filter(([, s]) => s.type === 'geojson').map(([name, s]) => [name, s.data]));
        style = {...style, sources: Object.setPrototypeOf(Object.fromEntries(Object.entries(style.sources).map(([name, s]) => [name, s.type === 'geojson' ? {...s, data: undefined} : s])), null)};
        if (JSON.stringify(style.terrain) !== JSON.stringify(this.style?.terrain)) {
            this.centreGiven = true;
            // (An animation about a place goes on with the height of the place in the new terrain, see `hold` of `Transform`.)
            if (this.ease?.anchor) this.ease.anchor.length = 4;
        }
        // Another source shapes the ground, or none: the elevation tiles that are loaded go in or out of the ground.
        const was = this.style?.terrain?.source, now = style.terrain?.source;
        if (was !== now) for (const [key, t] of this.tiles) { const source = key.slice(0, key.lastIndexOf('|')); if (source === was) this.ground(key, t, false); else if (source === now) this.ground(key, t, true); }
        const before = this.style;
        this.style = style;
        // The picture of an image or video source that the style no longer has is freed with its texture (#1450).
        for (const [id, st] of this.pictures) if (!style.sources[id]) { if (st.gl) this.renderer.destroyTile(st.gl); this.pictures.delete(id); }
        this.styleVersion++; this.styleSets++;
        this.states.g = style.state ?? {};
        compileFor(this.states);
        const olds = new Map(this.layers.map(l => [l.id, l])), lit = this.light, at = this.clock();
        this.light = compileLight(style.light);
        // (`rasterFade`: the `raster-fade-duration` of a raster layer that gives none, 300 ms in the compat entry and 0 in the main entry.)
        this.layers = style.layers.map(l => compileLayer(style.rasterFade && l.type === 'raster' && l.paint?.['raster-fade-duration'] === undefined ? {...l, paint: {...l.paint, 'raster-fade-duration': style.rasterFade}} : l)).filter((l): l is CompiledLayer => !!l);
        for (const l of this.layers) { const mode = l.type === 'line' || l.type === 'circle' ? (style.sources[l.source!] as {options?: {heightMode?: string}} | undefined)?.options?.heightMode : undefined; if (mode === 'ground' || mode === 'absolute') {
            l.raised = mode;
            // E4694: A raised line is drawn on the screen in the place of its points in the air, and not into a picture of its
            // own layer, which line-layer-opacity and line-layer-blend need.
            if (l.paint['line-layer-opacity'] !== undefined || l.paint['line-layer-blend'] !== undefined) warnOnce(`E4694 layers: the layer "${l.id}" has "line-layer-opacity" or "line-layer-blend", which a line of the source "${l.source}" with "heightMode" does not draw. Use "line-opacity", or a source without "heightMode" for this layer.`);
        } }
        // The code of `within` and `distance` for the filter of a symbol layer that reads the pitch or the bearing: the placement evaluates it here (#3803).
        if (!geo.code && this.layers.some(l => l.cameraGeometry)) part('within').then(m => { geo.code = m; if (!this.lost) this.invalidate(); }, err => { if (!this.lost) this.emit({type: 'error', message: String(err.message)}); });
        // (The page names in the attribution only the sources that a visible layer uses, #1032.)
        this.emit({type: 'hidden', layers: this.layers.filter(l => !l.visible).map(l => l.id)});
        // (A changed paint value of a layer that stays moves to the new value over its transition, #960.)
        if (before && !instant) {
            const json = new Map(style.layers.map(l => [l.id, l]));
            for (const l of this.layers) { const was = olds.get(l.id); if (was) this.transitionEnd = Math.max(this.transitionEnd, transition(l, json.get(l.id)!, was, style.transition, at, this.clockFn)); }
            this.transitionEnd = Math.max(this.transitionEnd, lightTransition(this.light, style.light, lit, style.transition, at, this.clockFn));
        }
        this.anim?.restyle.call(this);
        const built = (of: (p: CompiledLayer['p']) => any[]) => new Set(this.layers.filter(l => l.type === 'fill-extrusion' && of(l.p).some(p => p?.dd && p.zoom)).map(l => l.source));
        this.zoomBuilt = built(Object.values); this.highBuilt = built(p => [p.height, p.base]);
        this.imageSources = Object.keys(style.sources).filter(name => /^raster/.test(style.sources[name].type) && this.layers.some(l => l.source === name && l.visible));
        if (style.sprite && style.sprite !== this.spriteUrl) {
            this.spriteUrl = style.sprite;
            // The map is not idle while the sprite loads: its icons are part of the first complete picture.
            this.spritePending++;
            this.loadIcons(style.sprite).catch(err => this.emit({type: 'error', message: String(err.message), ...failed(err)})).finally(() => { this.spritePending--; this.invalidate(); });
        } else if (!style.sprite && this.spriteUrl) {
            // (A style without a sprite: the icons of the sprite before are not drawn any more.)
            this.spriteUrl = ''; this.sprite = null; this.sheets.clear(); this.emit({type: 'icons', names: []});
            this.iconsRev++; this.iconsAll = true; this.styleVersion++;
        }
        const faces = JSON.stringify(style.fonts ?? []);
        if (faces !== this.styleFonts) {
            this.styleFonts = faces;
            // (A face that the new style does not name is taken out, so that its labels use the faces of the new style, and a style that goes back loads it again.)
            const keys = new Set((style.fonts ?? []).map(fontKey));
            for (const k of this.styleKeys) if (!keys.has(k)) this.dropFont(k);
            this.styleKeys = new Set([...keys].filter(k => this.styleKeys.has(k) || !this.fontsLoaded.has(k)));
            if (style.fonts?.length) this.loadFonts(style.fonts);
        }
        if (style.glyphs !== this.atlas.glyphsURL) { this.newGlyphs = true; this.atlas.setGlyphs(style.glyphs); this.relabel(); }
        // The layer types whose code loads on demand: it is part of the first complete picture, as the sprite is (#2215).
        // When it arrives, the pictures of the 3D terrain that were drawn without these layers are stale.
        // (Those of image, video and canvas sources, `loadPicture`, are in the same part.)
        const rare = style.layers.filter(l => RARE_LAYERS.test(l.type) || style.sources[l.source!]?.coordinates).map(l => l.id);
        if (this.asksFor('layers', rare.length && rare, m => { if (m) { this.layerCode = m; this.styleVersion++; } this.spritePending--; this.invalidate(); })) this.spritePending++;
        // (The tiles that only the symbols of `symbol-height-offset` need: see `coverOf`.)
        if (this.asksFor('raised', style.layers.filter(l => l.layout?.['symbol-height-offset']).length, m => { this.airCode = m; this.spritePending--; this.invalidate(); })) this.spritePending++;
        // Space around the globe and above the horizon of Mercator: its code loads with the first style whose `sky` has
        // space (#4108, #4458). A map whose view shows no space is idle without it, as for the sky below (#5253). (A flat projection draws no sky.)
        const skyUse = !flatName(style.projection?.type) && style.sky;
        this.asksFor('space', hasSpace(style.sky) && skyUse, m => { this.spaceCode = m; if (this.skyWaits) this.invalidate(); });
        // The sky and the fog: a map whose view shows neither is idle without this code (`skyShows`), so
        // it does not count as pending here (#5190).
        this.asksFor('sky', skyUse, m => { this.skyCode = m; if (this.skyWaits) this.invalidate(); });
        // 3D terrain: its code starts to load with the style, in parallel with the first elevation tiles (#1849).
        if (this.asksFor('dem', style.terrain, m => { this.terrainFailed = !m; if (!this.lost) { this.terrainPart = m; this.invalidate(); } })) this.terrainFailed = false;
        if (reload) {
            // The parts of the tile code that the style needs start to load before the first tile asks for one (#79).
            const parts = partsFor(style).filter(n => !this.partsSent.has(n));
            if (parts.length) { for (const n of parts) this.partsSent.add(n); for (const b of this.backends) b.need(parts); if (parts.includes('pmtiles')) part('pmtiles').catch(() => {}); }
            // Only the GeoJSON sources whose data or options changed are indexed again (#8).
            for (const name in data) { const src = style.sources[name]; if (src?.type === 'geojson') Promise.resolve(this.backends[this.geoHome(name)].setGeoJSON(name, data[name], src.options, src.maxzoom, json?.[name])).catch(err => this.emit({type: 'error', message: String(err.message), source: name})); }
            // The page has read the first bytes of each PMTiles archive: the readers of the tiles do not fetch them again.
            for (const {head} of Object.values(style.sources)) if (head && !this.pm.heads.has(head.url)) { this.pm.heads.set(head.url, head.bytes); for (const b of this.backends) b.setHead(head.url, head.bytes); }
            const contours = Object.fromEntries(Object.entries(style.sources).filter(([, s]) => s.contour).map(([name, s]) => [name, s.contour!])), ids = promoteIds(style), mlt = mltSources(style), seeds = geometrySeeds(style), text = JSON.stringify([contours, ids, mlt, seeds]);
            if (text !== this.sentContours) { this.sentContours = text; for (const b of this.backends) b.setContours(contours, ids, mlt, seeds); }
            // Only tiles whose contents the change can affect are touched. A changed source starts over; changed
            // layers rebuild their source's tiles in place, so the old ones stay on screen until the new are ready.
            const sigs = new Map(Object.keys(style.sources).map(name => { let set: RuleSet | undefined; const sig = sourceSignature(style, name, r => set = r); if (set) this.keepRules(sig[1], set); return [name, sig]; }));
            // The tile workers build tiles with the rules of the layers. A change that no tile depends on (a paint value
            // that is the same for the whole layer) does not go to them.
            const rules = JSON.stringify([...sigs].map(([name, s]) => [name, s[1]]));
            if (rules !== this.sentRules) { this.sentRules = rules; for (const b of this.backends) b.setStyle(style.layers, style.state); }
            for (const [key, t] of this.tiles) {
                const name = key.slice(0, key.lastIndexOf('|')), was = this.sourceSigs.get(name), now = sigs.get(name);
                if (!was || !now || was[0] !== now[0]) this.dropTile(key, t);
                else {
                    // A tile is out of date when it was built for other rules than the present ones. (A layer that is
                    // hidden and shown again has the rules of before: its tiles are good.) A tile that is on its way
                    // was built with the rules of some moment between: it is built again. A tile that waits for new data or a
                    // new feature state still waits: it was marked, and its rules are those of the last style (#5414).
                    const stale = t.state === 'loading' || !!t.rebuilding ? was[1] !== now[1] || !!t.stale : !!t.reload || t.rules !== undefined && (t.rules !== now[1] || !!t.stale && t.rules === was[1]);
                    // A stale tile that is not on screen goes: kept, it would stand in for a tile of another zoom,
                    // drawn with the rules before until its rebuild arrives (#550).
                    if (stale && t.state === 'ok' && !t.rebuilding && t.used < this.frameNo - 1) this.dropTile(key, t);
                    else {
                        // Where the rules of a few layers changed, and each of them has buffers of its own in the tile,
                        // only these layers are built again (`rebuildState`): a new filter of one layer built every
                        // layer of every tile of the source, about a hundred layers of a street map.
                        const part = stale && t.state === 'ok' && !t.rebuilding && !t.stale && t.gl && t.band !== undefined ? this.changedLayers(t.rules!, now[1]) : null;
                        // (A tile that waited for such a build and has the rules of now again, or is built in full, waits for it no more.)
                        if (t.part && !part && (this.stateLog.get(name)?.count ?? 0) === (t.stateSeen ?? 0)) t.stateStale = false;
                        t.part = part ?? undefined;
                        if (part) { t.stateStale = true; t.rev = ++this.tilesVersion; }
                        else if (stale !== !!t.stale) { t.stale = stale; t.rev = ++this.tilesVersion; }
                    }
                }
            }
            this.sourceSigs = sigs;
            // (More than half of the layers are layers of a source that the tiles on screen were not built with. A frame
            // in which no tile in the view waits for its build ends the hold at once.)
            if (this.layers.filter(l => l.source && !olds.has(l.id)).length * 2 > this.layers.length) this.styleHold = performance.now() + 2e3;
            for (const name in data) if (this.style.sources[name]) this.newData(name);
        }
        this.layerCode?.queueCorners.call(this, before, Object.keys(data));
        this.invalidate();
    }

    /** New data for one source: keep drawing its current tiles and rebuild them in place, so nothing blinks. */
    private newData(source: string) {
        for (const [key, t] of this.tiles) {
            if (!key.startsWith(source + '|')) continue;
            // Tiles on screen or still loading are rebuilt in place once they can be; canceling loads here
            // would starve a map that is being moved while its data updates.
            if (t.state === 'loading' || t.used >= this.frameNo - 1) { t.stale = t.reload = true; t.rev = ++this.tilesVersion; } else this.dropTile(key, t);
        }
    }

    /** The tiles in view that the tile workers know (see `forget`). */
    private sentShown = '';
    /** While `buildNow` runs: how many builds for a change of feature state it has started (see `rebuildState`). */
    private stateBuilds?: {n: number};
    /** Whether a built tile of the overview is not on the screen: a new build of it changes nothing in the picture (#5521). */
    private unseen(t: TileState) { return t.quiet && t.band !== undefined && !(t.drawn! >= this.frameNo - 1); }

    /** Starts to build the tiles of a source that the last frame drew from its new data or feature state. Returns whether one is being built, which asks for a frame at its end. */
    private buildNow(source: string) {
        let some = false;
        this.stateBuilds = {n: 0};
        for (const [key, t] of this.tiles) if (key.startsWith(source + '|') && t.state === 'ok' && t.used >= this.frameNo - 1) { this.renew(source, key.slice(source.length + 1), t, true); some ||= !!t.rebuilding && !this.unseen(t); }
        this.stateBuilds = undefined;
        // (The page hears that the source loads, as from a frame, so that the frame with the new tiles tells it that the source has loaded.)
        const v = some && (this.versions[source] ?? 0);
        if (v !== false && this.sourceLoaded.get(source) !== v * 2) { this.sourceLoaded.set(source, v * 2); this.emit({type: 'source', source, loaded: false, v}); }
        if (some && EMPTY_FRAME) raf(() => {});
        return some;
    }

    private closeSheets() { this.sheets.forEach(s => s.then(s => s.image.close(), () => {})); }

    /**
     * Loads the sprite of the style: one sheet (a URL), or several sheets with ids (a list, as text). The icons of a
     * sheet with an id other than `default` have the names `id:name`. Several sheets are put into one image.
     */
    private async loadIcons(spec: string) {
        const sheets: {id: string; url: string}[] = spec[0] === '[' ? JSON.parse(spec) : [{id: 'default', url: spec}];
        // (A sheet that does not load is an error, and the icons of the other sheets are drawn.)
        const before = this.sheets, dense = this.dpr > 1, next: typeof before = this.sheets = new Map();
        const loaded = (await Promise.all(sheets.map(({id, url}) => {
            const key = url + (dense ? '@2x' : '');
            // (The two files of a sprite are asked for at the same time: the URL of the image does not depend on the JSON.)
            const sheet = before.get(key) ?? next.get(key) ?? (async () => {
                // (An answer that the page requested before the engine started is taken once; see `early` of the options.)
                const early = this.answered, got = (f: typeof fetch): typeof fetch => u => early?.get(String(u)) ?? f(u);
                const [sprite, res] = await Promise.all([loadSprite(url, dense, got(this.fetchAs('SpriteJSON'))), got(this.fetchAs('SpriteImage'))(key + '.png')]);
                if (!res.ok) throw httpError('sprite image', key + '.png', res.status);
                return {sprite, image: await this.boundedImage(res, 'sprite image', key + '.png')};
            })();
            next.set(key, sheet);
            return sheet.then(files => ({id, ...files}), err => {
                // (The next change asks for a sheet that failed again.)
                this.sheets.delete(key);
                if (spec === this.spriteUrl) this.emit({type: 'error', message: String(err.message), ...failed(err)});
            });
        }))).filter(l => !!l);
        if (spec !== this.spriteUrl || !loaded.length) return;
        const icons: Sprite['icons'] = {}, width = Math.max(...loaded.map(l => l.image.width)), height = loaded.reduce((sum, l) => sum + l.image.height, 0);
        // (The sheets go into one texture: together they are bounded as one sheet is.)
        try { checkImage(width, height, MAX_IMAGE_PIXELS, 'sprite image', spec, this.renderer.maxTexture); } catch (err) { this.closeSheets(); this.sheets.clear(); this.emit({type: 'error', message: String((err as Error).message), ...failed(err)}); return; }
        // (Without OffscreenCanvas the engine runs on the page, and the sheets go into a canvas element.)
        const all = loaded.length > 1 ? typeof document === 'undefined' || typeof OffscreenCanvas != 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), {width, height}) : null, ctx = all?.getContext('2d');
        let top = 0;
        for (const {id, sprite, image} of loaded) {
            ctx?.drawImage(image, 0, top);
            for (const name in sprite.icons) icons[id === 'default' ? name : `${id}:${name}`] = {...sprite.icons[name], y: sprite.icons[name].y + top};
            top += image.height;
        }
        this.renderer.setIcons(all ?? loaded[0].image, width, height);
        this.sprite = {icons, image: '', width, height};
        this.emit({type: 'icons', names: Object.keys(icons)});
        this.iconsRev++; this.iconsAll = true;
        this.styleVersion++;
        this.invalidate();
    }

    /**
     * The image of an `image` source or of a sprite sheet, decoded only when it is within `MAX_IMAGE_PIXELS` and
     * `MAX_TEXTURE_SIZE` (#4068). A protocol can answer with an image that is decoded already.
     */
    private async boundedImage(res: Response, what: string, url: string): Promise<ImageBitmap> {
        const given = (res as {image?: ImageBitmap}).image, bytes = given ? undefined : await readBody(res, MAX_TILE_BYTES, what, url);
        const size = bytes ? imageSize(bytes) : [given!.width, given!.height];
        if (size) checkImage(size[0], size[1], MAX_IMAGE_PIXELS, what, url, this.renderer.maxTexture);
        const image = given ?? await createImageBitmap(new Blob([bytes as BlobPart]));
        try { checkImage(image.width, image.height, MAX_IMAGE_PIXELS, what, url, this.renderer.maxTexture); } catch (e) { image.close(); throw e; }
        return image;
    }

    /** Takes a face that a style gave out of the browser, and draws the text again without it. */
    private dropFont(key: string) {
        const rec = this.fontsLoaded.get(key);
        this.fontsLoaded.delete(key);
        if (!rec) return;
        rec.dropped = true;
        if (!rec.face) return;
        fontSet().delete(rec.face);
        this.faces = this.faces.filter(f => f !== rec.face);
        // (Firefox keeps drawing a deleted face in a worker under its family name, so a family without faces is not named any
        // more, and a family that comes back gets a new name; #4183.)
        const family = (k: string) => JSON.parse(k)[0].toLowerCase();
        if (![...this.fontsLoaded.keys()].some(k => family(k) === family(key))) this.atlas.own.delete(family(key));
        this.atlas.clear(true); this.relabel();
    }

    /** Loads web fonts into whichever thread the engine runs on, then redraws all text with them. */
    private loadFonts(fonts: FontSource[]) {
        const set = fontSet();
        // (A face that was loaded before is not loaded again: a new style or description with the same faces costs no request.)
        const todo = fonts.filter(f => !this.fontsLoaded.has(fontKey(f))).map(f => { const rec = {name: f.name ?? f.family, ranges: codeRanges(f.unicodeRange)}; this.fontsLoaded.set(fontKey(f), rec); return {f, rec} as {f: FontSource, rec: {face?: FontFace, dropped?: boolean, name: string, ranges: number[][]}}; });
        if (!todo.length) return;
        this.spritePending++; // fonts are also part of the first complete picture
        // (Each font loads on its own: a file that does not load is an error with its name, and the other fonts are still used.)
        // (The faces load at the same time, but they go to the browser in the order they were given, across calls too: of two
        // faces of one name and style, the one given last is the one that draws, as on a map that never restarted; #1657.)
        const before = this.fontsAdding;
        const loaded = Promise.all(todo.map(async ({f, rec}) => {
            try {
                // The font file is fetched here and given to the browser as bytes. WebKit (Safari) does not load a font from a
                // URL inside a worker, and the labels then used a fallback font.
                const res = await this.fetchAs('Font')(f.src);
                if (!res.ok) throw httpError('font', f.src, res.status);
                const bytes = await res.arrayBuffer();
                const key = f.family.toLowerCase();
                let family = this.atlas.own.get(key);
                if (!family) this.atlas.own.set(key, family = `map-jr ${this.fontId}-${this.fontNames++} ${f.family}`);
                const face = new FontFace(family, bytes, {weight: String(f.weight ?? '400'), style: f.style ?? 'normal', ...(f.unicodeRange ? {unicodeRange: f.unicodeRange} : {})});
                return {rec, face: await face.load()};
            } catch (err) {
                // (The glyph files then draw the characters of the face, as in MapLibre GL JS; #4139.)
                rec.dropped = true;
                // (A failed request already names the font and its URL: its text is used as it is, with the name of the font.)
                const m = (err as Error).message, font = f.name ?? f.family;
                if (m.startsWith('[map-jr-gl]')) this.emit({type: 'error', message: m.replace(/^\[map-jr-gl\] /, `[map-jr-gl] E10494 The labels use the next font of their "text-font" instead of "${font}". `), ...failed(err)});
                else this.emit({type: 'error', message: `[map-jr-gl] E494 fonts: the font "${font}" did not load from ${f.src} (${m}). The labels use the next font of their "text-font".`});
            }
        }));
        this.fontsAdding = loaded.then(async faces => {
            await before;
            if (this.removed) return;
            for (const r of faces) if (r && !r.rec.dropped) { r.rec.face = r.face; set.add(r.face); this.faces.push(r.face); }
            this.atlas.clear(true); this.relabel();
        }).finally(() => { this.spritePending--; this.invalidate(); });
    }

    /** The variants of templates that the map has no more: the tiles draw them until they are built again, so they go at the next `idle` (#5532). */
    private oldVariants: string[] = [];
    /** The images that a new style took away, until its tiles are built: the tiles of the style before still draw them (#5718). */
    private oldImages = new Set<string>();
    /** When the first of `oldImages` came, and the timer that brings a frame 10 s later, also to a map at rest. */
    private oldSince = 0;
    private oldTimer?: ReturnType<typeof setTimeout>;
    /** The slots of each SVG template (see the command `templates`). */
    private slots: Record<string, string[]> = {};
    /** An image for a pattern: the name of a template with `params` names one of its variants (see `variantName`). */
    private pattern = (name: string) => this.icon(name.includes(VARIANT) ? name.split(IMAGE_OR).map(n => variantName(n, this.slots)).join(IMAGE_OR) : name);

    /**
     * Asks the page for the images of a tile that the map does not have, when the tile arrives. The page then makes them
     * while the tile goes to the GPU, and the first picture of the tile has its icons. Without this, the map asks when
     * it first draws the tile, and an image that the page draws on demand (a variant of an SVG template, an image of a
     * style) comes one round later than the tile (#628). A tile that the view does not use yet (`used` below 0: an
     * overview, a tile of the end of a movement) asks when it is drawn, so that it does not end `idle`.
     */
    private askImages(tile: {labels?: Record<string, {icon?: {name: string}}[]>; icons?: Record<string, {names: string[]}>}) {
        for (const list of Object.values(tile.labels ?? {})) for (const l of list) if (l.icon) this.icon(l.icon.name);
        for (const b of Object.values(tile.icons ?? {})) for (const name of b.names) this.icon(name);
    }
    /** The names of the images that the tiles of the frame `frameNo` and the patterns of the visible layers use (#2236). With `built`, not those of a tile that waits for its build: it has the names of the style before (#5822). */
    private usedImages(frameNo: number, built = false) {
        const names = new Set<string>(), add = (n: unknown) => { if (n) names.add(pickImage(String(n), m => this.images.has(m))); };
        for (const [key, t] of this.tiles) {
            if (t.used !== frameNo || !t.gl || built && this.outdated(key, t)) continue;
            for (const list of Object.values(t.gl.labels)) for (const l of list) add(l.icon?.name);
            for (const b of Object.values(t.gl.icons ?? {})) b.src.names.forEach(add);
            for (const b of Object.values(t.gl.batches)) b.pats?.forEach(add);
        }
        for (const L of this.layers) if (L.visible && L.p.pattern && !L.p.pattern.dd) add(L.p.pattern.eval(this.tr.zoom));
        return [...names];
    }
    /**
     * The image of the map or of the sprite with the name `name`. (The name can come from data: `toString` is no icon of the
     * sprite.) An image of the style (`own`) takes the place of the sprite image of the same name: the page gives it on
     * demand (#1199).
     */
    private imageOf(name: string) {
        return this.images.get(name) ?? (this.sprite && Object.hasOwn(this.sprite.icons, name) && !this.style?.own?.includes(name) ? this.sprite.icons[name] : undefined);
    }
    /** The images that the engine looks up are not asked for (see `refreshIcons`). */
    private quiet = false;
    /** A tile that was built for the rules before the present ones, or waits for a build: its icons name the images of the style before. */
    private outdated = (key: string, t: TileState, building = false) => !!(t.stale || t.stateStale || !building && t.rebuilding) || t.rules !== this.sourceSigs.get(key.slice(0, key.lastIndexOf('|')))?.[1];
    private icon = (name: string) => {
        // (One name that the map has: the placement asks this for each label in each frame of a moving map, and the steps
        // below make lists and functions, #3380. They find the same image and ask for nothing.)
        if (!name.includes(IMAGE_OR)) {
            const found = this.imageOf(name);
            if (found) return found;
        }
        // `coalesce` with images: the first image that the map has, or a variant of a template (it is made when it is
        // asked for). With none, the first name is the image that is missing, as in MapLibre GL JS.
        const all = name.split(IMAGE_OR), have = (n: string) => this.images.has(n) || this.sprite && Object.hasOwn(this.sprite.icons, n);
        name = pickImage(name, n => have(n) || Object.hasOwn(this.slots, n.split(VARIANT)[0]));
        const found = this.imageOf(name);
        // Ask the page for images the style names but nothing provides (once each, and only after the sprite has had its chance).
        // (The other names of a `coalesce` that the map does not have are asked for too, with `later`: the names before the
        // one that is drawn, and with none drawn the names after the first. The page gives an image of the style for them
        // and fires no `styleimagemissing`, as MapLibre GL JS asks only for the name that it draws; #2827.)
        const k = all.indexOf(name);
        if (!this.quiet && (this.sprite || !this.spriteUrl)) all.forEach((n, i) => {
            const loud = !found && i === k, key = loud ? n : IMAGE_OR + n;
            if ((loud || (i < k || !found && !k) && i !== k && !have(n)) && !this.missing.has(key)) { this.missing.add(key); this.emit({type: 'imagemissing', name: n, later: !loud, turn: this.styleTurn}); }
        });
        return found;
    };

    command(c: Command) {
        const tr = this.tr;
        // (The page jumps in each frame: a jump that comes between a frame and the task of its `idle` would cancel the first `idle` each time, #5690.
        // Live data and `triggerRepaint` in each frame do the same, #5698, #5740. The page marks these commands with `first` until its `load`.)
        // (In a worker only: on the page, `idle` would fire inside the call of the application, and there the next animation frame sends it.)
        const first = !!(c as {first?: boolean}).first;
        if (first && !this.idleSent && typeof document === 'undefined') this.idleSend?.();
        // Whatever was asked, report when the map has settled again, so callers can wait on any change.
        // (A resize to the size that the canvas has changes nothing: `resize()` of the page and the observer of its
        // container both send the size after one change. It gets no new canvas and no frame at once.)
        const cv = this.canvas, sameSize = c.type === 'resize' && c.width === tr.width && c.height === tr.height && c.dpr === this.dpr && !!c.width && !!c.height
            && cv.width === Math.max(1, Math.round(c.width * c.dpr)) && cv.height === Math.max(1, Math.round(c.height * c.dpr)) && !this.lost;
        const sized = this.drawnSize, was = this.wasIdle;
        if (c.type !== 'query' && c.type !== 'elevation' && c.type !== 'queryRendered' && c.type !== 'ping' && c.type !== 'tileReport' && c.type !== 'tileLoads' && c.type !== 'pause') { this.wasIdle = this.drawnSize = false; if (!DATA.test(c.type)) this.rest = false; }
        // (The page numbers its commands. `idle` and `source` carry the last number, so that the page can tell a report
        // about a state from before its last command.)
        const seq = (c as {seq?: number}).seq;
        if (seq) this.seq = seq;
        // (The page has not taken an `idle` yet: it drops one from before its last command that is not a jump, and waits for another, #5690.)
        if (first) this.idleSent = false;
        if (c.type === 'geojson' || c.type === 'featureState') this.dataOwed = first;
        if (c.type === 'jump' || c.type === 'ease') this.cameraCalls++;
        switch (c.type) {
            case 'resize':
                if (sameSize) {
                    // (The page still gets its answer, a frame, and `idle` after that frame, as after any resize. When the last thing that
                    // the engine did was to draw the frame of this size, for the other of the two, that frame counts for both, #6067.)
                    if (!sized || this.wants !== this.served || !was && this.dataOwed) this.repaint();
                    else if (was) { this.wasIdle = true; this.idleSoon(); }
                    this.emit({type: 'resized', width: c.width, height: c.height, dpr: c.dpr, buffer: [this.renderer.gl.drawingBufferWidth, this.renderer.gl.drawingBufferHeight]});
                    return;
                }
                tr.width = c.width; tr.height = c.height; this.dpr = this.atlas.dpr = c.dpr;
                this.renderer.resize(c.width, c.height, c.dpr);
                this.placeDirty = true;
                // Draw immediately: resizing clears the canvas, and waiting a frame would flash. On the page this runs in
                // the callback of the ResizeObserver, so `idle` waits for the next frame: code that runs on `idle` (a new
                // map, for example) must not change the layout in that callback (#751).
                this.inResize = true;
                try { this.frame(); } finally { this.inResize = false; }
                this.drawnSize = true;
                this.emit({type: 'resized', width: c.width, height: c.height, dpr: c.dpr, buffer: [this.renderer.gl.drawingBufferWidth, this.renderer.gl.drawingBufferHeight]});
                return;
            case 'jump': // (A change of the field of view alone keeps a running animation, as in MapLibre GL JS; #1858.)
                if (!c.gesture && (c.center || c.zoom !== undefined || c.bearing !== undefined || c.pitch !== undefined)) this.unpreload();
                // (During a drag the jump keeps the parts that it does not give as the drag asked for them, as in MapLibre GL JS.)
                if (c.gesture) this.unadjust();
                if (c.on && this.ease) { this.bend(c); break; }
                // (The move has ended in the engine and the page did not know: a new end of it holds only while nothing else has moved the camera.)
                if (c.on) { this.grab = null; if (!this.arrived) c.center = c.zoom = undefined; }
                else if (Object.keys(c).some(k => k !== 'type' && k !== 'seq' && k !== 'fov')) {
                    // (A height of the center that still changes comes with the jump, which keeps the zoom that it does not give, #5339.)
                    if (this.ease?.rise) { this.ease.rise = undefined; if (c.elevation === undefined) c.elevation = this.heldElevation; }
                    const w = c.wheel !== undefined && this.wheel, by = c.wheel!;
                    this.stop();
                    // (The page gives a style's camera only in the frame of the wheel event. A worker can have drawn a part of that zoom, so the whole step counts from the new zoom.)
                    if (w) this.wheel = {...w, start: w.start === undefined ? undefined : w.start + by, target: w.target === undefined ? undefined : w.target + by};
                }
                if (c.center) this.unfollow();
                if (c.tell) this.easeSent = true;
                this.leapt = true;
                if (c.padding) tr.padding = c.padding; if (c.fov) { tr.fov = c.fov; this.invalidate(); } tr.set(c.center, c.zoom, c.bearing, c.pitch, c.roll); if (c.center || c.zoom !== undefined) this.centreGiven = true;
                // (A turn or a tilt by a call is not a gesture: over 3D terrain the camera solves the pitch and the zoom again, as in MapLibre GL JS, #1486.)
                if (!c.gesture && (c.bearing !== undefined || c.pitch !== undefined)) this.lastTilt = `${tr.bearing},${tr.pitch}`;
                if (c.elevation !== undefined && (this.heldElevation = c.elevation) === null) this.centreGiven = true;
                // Without terrain a center below sea level lifts the camera when it is set, as `jumpTo` of MapLibre GL JS
                // does, and not in the next frame: otherwise the zoom depends on whether a frame comes before the next
                // command (#3602).
                else if (c.elevation != null && !((this.style?.terrain?.exaggeration ?? 0) > 0) && !tr.globeness) { tr.elevation = c.elevation; aboveSeaLevel(tr); }
                break;
            case 'ease': {
                // (A move that ends a running move or gesture does not wait for its tiles: it starts at once, #4114.)
                // (The page drops `wait` during a drag, which only it knows; here an animation, inertia or a zoom by the wheel runs.)
                // (`keep` does not keep a follow during another move, such as the move of `follow` to the point: the follow would
                // put the center on the point at once.)
                const w = this.wheel, busy = this.ease || this.fling || w && w.doneAt === undefined, keep = c.keep && (!this.ease || this.ease.keep);
                // (A move that comes while the padding or the height of the center still changes takes the rest of the change with it.)
                const inset = c.padding ? undefined : this.ease?.inset, padding = c.padding ?? inset ?? tr.padding, rise = this.ease?.rise && {from: tr.elevation, k: 0};
                if (this.ease) this.ease.inset = this.ease.rise = undefined;
                this.stop(); if (!c.chase && !keep) this.unfollow();
                this.unpreload();
                const to = new Transform();
                // (The target is constrained as a jump is: it needs the size, the padding and the bounds of the map.)
                Object.assign(to, tr, {padding});
                to.set(c.center, c.zoomBy !== undefined ? tr.zoom + c.zoomBy : c.zoom, c.bearing, c.pitch, c.roll);
                const short = (d: number) => ((d + 180) % 360 + 360) % 360 - 180, db = short(to.bearing - tr.bearing);
                // On the globe the zoom is animated as the zoom that the same size of the globe has at the equator, so
                // that the globe keeps its size while the center moves north or south (as in MapLibre GL JS).
                const globe = !!tr.globeness, z = (t: Transform) => globe ? t.zoom + keepSize(t.scaleLat(), 0) : t.zoom;
                const fly = c.fly && flight(tr, to, c.fly, c.duration, globe);
                this.ease = {
                    from: [tr.mx, tr.my, z(tr), tr.bearing, tr.pitch, ...tr.padding, tr.roll], to: [to.mx, to.my, z(to), tr.bearing + db, to.pitch, ...padding, tr.roll + short(to.roll - tr.roll)],
                    start: this.frozen ?? (c.at === undefined ? performance.now() : Math.min(performance.now(), c.at - Date.now() + performance.now())), duration: Math.max(1, fly ? fly[5] : c.duration), around: c.around, easing: c.easing, fly: fly && fly[2] ? fly : undefined,
                    anchor: c.around ? tr.hold(...c.around, to) : undefined, globe,
                    way: globe && !c.around ? [tr.lng, tr.lat, ((to.lng - tr.lng) % 360 + 540) % 360 - 180, to.lat - tr.lat] : undefined, chase: c.chase, bare: c.chase && !c.center, keep,
                    end: Object.assign(new Transform(), to), k: 0, inset, rise,
                };
                // (With `around`, the end differs from `to` in its center: the point under `around` stays there.)
                if (this.ease.anchor) to.setLocationAt(...this.ease.anchor);
                this.aim(to);
                if (this.ease.fly) this.route(this.ease);
                if (c.wait! > 0 && !busy) { this.ease.ahead = this.cover(to); this.ease.hold = this.clock() + c.wait!; }
                this.centreGiven = !c.around;
                this.easeSent = true;
                break;
            }
            case 'pan': {
                this.easeSent ||= this.leapt;
                this.unadjust(); this.unfollow();
                this.fling = null; this.endEase(); this.target = null;
                const now = performance.now();
                if (c.x === undefined || c.y === undefined) { tr.set(tr.panned(-c.dx, -c.dy)); break; }
                this.centreGiven = false;
                // On the globe each move turns the globe from the last pointer to this one, as MapLibre GL JS does (globe.ts).
                if (tr.globeness) { tr.globe!.drag(tr, c.x - c.dx, c.y - c.dy, c.x, c.y); tr.constrain(); this.grab = null; break; }
                // A drag holds on to the ground (and its height) where it began; each move puts that point under the pointer.
                // (A new drag is recognized by a pause, or by the pointer not being where the held point is.)
                const held = this.grab && now - this.grab.at < 300 ? tr.project(this.grab.lng, this.grab.lat) : null;
                if (!held || Math.hypot(held[0] - (c.x - c.dx), held[1] - (c.y - c.dy)) > 24) {
                    const [lng, lat] = tr.unproject(c.x - c.dx, c.y - c.dy);
                    this.grab = {lng, lat, at: now, seq: this.seq};
                }
                tr.setLocationAt(this.grab!.lng, this.grab!.lat, c.x, c.y);
                this.grab!.at = now;
                break;
            }
            case 'zoom':
                this.easeSent ||= this.leapt;
                this.unadjust();
                this.centreGiven = false;
                this.stop();
                this.zoomAround(tr.zoom + c.delta, c.x, c.y, c.turn);
                break;
            case 'wheel': {
                this.centreGiven = false;
                this.fling = null; this.endEase(); this.target = null;
                const now = this.clock(), w = this.wheel;
                // A pause ends the gesture: later scrolling starts from the zoom actually on screen.
                const fresh = !w || (w.doneAt !== undefined && now - w.doneAt > 200);
                this.wheel = {...(fresh ? {} : w), delta: (fresh ? 0 : w!.delta) + c.delta, kind: c.kind, x: c.x, y: c.y, snap: c.snap, from: c.from, rates: c.rates, lastEvent: now, doneAt: undefined};
                if (c.target !== undefined) this.wheel!.target = c.target;
                break;
            }
            case 'rotate': {
                this.easeSent ||= this.leapt;
                this.unadjust(); this.arrived = false;
                // With a point (the center of the fingers of a pinch) the turn keeps the place under that point, as MapLibre GL JS does (#2678).
                const at = c.x === undefined ? undefined : tr.hold(c.x, c.y!);
                tr.set(undefined, undefined, tr.bearing + c.delta, tr.pitch + (c.pitch ?? 0), c.roll === undefined ? undefined : tr.roll + c.roll);
                if (at) tr.setLocationAt(...at);
                break;
            }
            case 'fling': {
                // Inertia: carry on at a fraction of the release speed and decelerate steadily.
                const dist = Math.hypot(c.dx, c.dy), linearity = 0.3;
                if (!dist) break;
                this.unadjust(); if (typeof document !== 'undefined') this.cameraUpdate?.(tr, false, true);
                // (Two pointer events can have the same time where the clock of the browser is coarse.)
                const speed = Math.min(1400, dist * linearity / (Math.max(c.ms, 1) / 1000)), seconds = speed / (2500 * linearity), amount = speed * seconds / 2;
                this.grab = null;
                // `bearing` (the compat entry's bearingSnap) turns the map to that bearing during the glide, as MapLibre GL JS does.
                const turn = c.bearing === undefined ? 0 : c.bearing - tr.bearing;
                this.fling = {dx: c.dx / dist * amount, dy: c.dy / dist * amount, start: this.clock(), duration: seconds * 1000, done: 0, turn, from: tr.bearing};
                const end = new Transform();
                Object.assign(end, tr);
                end.set(tr.panned(-this.fling.dx, -this.fling.dy), undefined, tr.bearing + turn);
                this.aim(end);
                break;
            }
            case 'stop': this.stop(); break;
            case 'preload': {
                this.unpreload();
                const to = Object.assign(new Transform(), tr, {padding: c.padding ?? tr.padding});
                to.set(c.center, c.zoom, c.bearing, c.pitch, c.roll);
                this.preloaded = {id: c.id, keys: this.cover(to)};
                this.repaint();
                break;
            }
            case 'many': for (const x of c.list) this.command(x); return;
            case 'limits': Object.assign(tr, {minZoom: c.minZoom, maxZoom: c.maxZoom, maxPitch: c.maxPitch, minPitch: c.minPitch ?? 0, maxBounds: c.maxBounds ?? null, worldCopies: c.worldCopies ?? true, aniso: c.aniso});
                // (`keep`: setRenderWorldCopies does not move the view, as in MapLibre GL JS; the next camera change does.)
                if (c.keep) { this.viewCovers.clear(); this.invalidate(); } else { tr.set(undefined, tr.zoom, undefined, tr.pitch); if (this.ease) this.ease.limited = true; }
                break;
            case 'debug':
                // (The part loads at the first switch that is on; a map that never turns one on does not load it.)
                if (this.renderer.debug || Object.values(c.on).some(v => v)) part('debug').then(code => {
                    if (this.removed) return;
                    this.renderer.debug = Object.assign(this.renderer.debug ?? {code}, c.on);
                    this.invalidate();
                }, (err: Error) => this.emit({type: 'error', message: String(err.message)}));
                break;
            case 'grid': this.renderer.loadGrid = gridColor(c.grid); this.invalidate(); break;
            // (A new `scaleFactor` places the labels again, as new glyphs do; the tiles stay as they are.)
            case 'scale': tr.symbolScale = c.scale; this.placeJob = null; this.placeDirty = true; this.glyphsArrived(); break;
            case 'lod': for (const id of c.sources) if (c.lod.length) this.lod[id] = c.lod; else delete this.lod[id]; this.viewCovers.clear(); this.invalidate(); break;
            case 'refresh':
                for (const [key, t] of this.tiles) if (!c.source || key.startsWith(c.source + '|')) this.dropTile(key, t);
                // The tile workers keep the bytes of recent tiles for queries: those are old now.
                for (const b of this.backends) b.forget(c.source);
                this.invalidate();
                break;
            case 'style':
                // (A copy from another thread has the prototype of objects again: an id such as "constructor" or
                // "__proto__" is a key like any other only in an object without one, #3577.)
                this.versions = Object.setPrototypeOf(c.versions ?? {}, null);
                Object.setPrototypeOf(c.style.sources, null);
                if (c.reload) this.styleTurn = c.turn;
                this.setStyle(c.style, c.reload, c.data ?? {}, c.instant, c.json);
                // The tiles that the changed style needs are asked for now, not in the next frame: a page can show a
                // layer for a moment only (to load one layer after another), and a frame can come later than that.
                if (!this.exaggeration && this.tr.width) for (const source in this.style.sources) {
                    const src = this.style.sources[source], tr = this.tr;
                    if (src.coordinates || this.style.terrain?.source === source || !this.used(source, tr.zoom)) continue;
                    for (const id of this.coverOf(tr, source, src.tileSize)) {
                        const key = source + '|' + id.key;
                        if (!this.tiles.has(key)) this.request(source, id, key);
                    }
                }
                break;
            case 'fonts': this.loadFonts(c.fonts); break;
            case 'image': {
                this.oldImages.delete(c.name);
                // (`updateImage` with pixels of the same size: the texture changes in place, and the icons keep their places.)
                const old = c.update && this.images.get(c.name);
                if (old && old.width === c.w && old.height === c.h) {
                    this.renderer.uploadSprite(old.x, old.y, c.w, c.h, c.data, false);
                    // (Pixels from `render()` do not repaint, as in MapLibre GL JS, so an image animates only while the page
                    // calls `triggerRepaint()`. On the main renderer they are in the frame that runs now. A worker gets them
                    // after its frame: it draws one frame that runs no `render()`, so that the pixels show and the map can
                    // go idle; #2279.)
                    if (!c.fromRender) break;
                    if (!this.inPreFrame) this.extraFrame();
                    return;
                }
                // (The image takes the place of an icon of the sprite, which the buffers of the tiles have: they are made again, #5841.)
                if (this.imageOf(c.name)) this.iconsAll = true;
                this.dropImage(c.name);
                const rect = this.addSprite(c.w, c.h, c.data);
                if (rect) this.images.set(c.name, {x: rect[0], y: rect[1], width: c.w, height: c.h, pixelRatio: c.w / c.width, custom: true, stretchX: c.stretchX, stretchY: c.stretchY, content: c.content, textFitWidth: c.textFitWidth, textFitHeight: c.textFitHeight, sdf: c.sdf});
                this.styleVersion++;
                this.placeDirty = true; this.iconsRev++;
                break;
            }
            case 'frame': {
                if (this.style.sources[c.source]?.coordinates) {
                    const st = this.picture(c.source);
                    st.gl = this.renderer.createImageTile(c.image, undefined, {z: 0, x: 0, y: 0, w: 0, key: ''}, st.gl);
                    this.styleVersion++;
                }
                c.image.close();
                break;
            }
            case 'removeImage':
                if (c.later) {
                    if (!this.images.has(c.name)) break;
                    if (!this.oldImages.size) { this.oldSince = performance.now(); clearTimeout(this.oldTimer); this.oldTimer = setTimeout(() => this.repaint(), 1e4); }
                    this.oldImages.add(c.name);
                    break;
                }
                // (A layer that uses an image that the map had asks for it again, as in MapLibre GL JS, #5862.)
                if (this.images.has(c.name)) this.missing.delete(c.name);
                this.oldImages.delete(c.name); this.dropImage(c.name); this.placeDirty = true; this.iconsRev++; break;
            case 'templates':
                this.slots = c.slots;
                for (const b of this.backends) b.setTemplates(c.slots);
                for (const name of [...this.images.keys(), ...this.missing]) {
                    const image = name.split(VARIANT)[0];
                    if (!c.changed.includes(image)) continue;
                    this.missing.delete(name);
                    if (Object.hasOwn(c.slots, image)) this.dropImage(name); else { this.oldVariants.push(name); this.iconsAll = true; }
                }
                // (Only tiles with shapes are built again: `band` is the zoom that such a tile was built for.)
                if (c.rebuild) for (const t of this.tiles.values()) if (t.band !== undefined) { t.stale = true; t.rev = ++this.tilesVersion; }
                this.styleVersion++;
                this.placeDirty = true; this.iconsRev++;
                break;
            case 'geojson': {
                const done = () => this.emit({type: 'geojsonDone', source: c.source});
                Promise.resolve(this.backends[this.geoHome(c.source)].setGeoJSON(c.source, c.data, this.style.sources[c.source]?.options, this.style.sources[c.source]?.maxzoom, c.json)).then(done, done);
                this.newData(c.source);
                // (The tiles in view are built now, and the frame comes when one of them is there: a frame now would draw the old picture again, #5384.)
                if (this.buildNow(c.source)) return;
                break;
            }
            case 'featureState':
                for (const b of this.backends) b.setFeatureState(c.source, c.states, c.replace);
                mergeFeatureState(this.states.f, c.source, c.states, c.replace);
                // The tile workers keep the state for a layer that reads it later. Tiles are built again only when a
                // layer of the source reads feature state now. (A frame comes in each case: it reports `idle` to the page.)
                if (this.sourceSigs.get(c.source)?.[1].includes('"feature-state"')) {
                    // Where each layer that reads the state is a fill, a line, a circle, a heatmap or a fill extrusion, only
                    // these layers are built again, and only in the tiles that have a changed feature (`rebuildState`):
                    // a pointer over the map changes the state of a feature in each frame, and building every layer of
                    // every tile of the source for it took tens of milliseconds. The log has the keys that changed.
                    const partial = this.stateLayers(c.source), log = this.stateLog.get(c.source) ?? {count: 0, keys: []};
                    this.stateLog.set(c.source, log);
                    // (A change that replaces every state, or of very many features, is not listed: each tile is then built.)
                    const keys = Object.keys(c.states);
                    if (c.replace || keys.length > STATE_LOG) log.keys = []; else log.keys = [...log.keys, ...keys].slice(-STATE_LOG);
                    log.count += c.replace ? keys.length + STATE_LOG + 1 : keys.length;
                    for (const [key, t] of this.tiles) if (key.startsWith(c.source + '|')) { if (partial) t.stateStale = true; else t.stale = true; t.rev = ++this.tilesVersion; }
                    // (As for `setData`: the frame comes when a tile with the new state is there, and not one of the old picture before it.)
                    if (this.buildNow(c.source)) return;
                }
                break;
            case 'queryRendered':
            case 'query':
                // (The code of the queries is a part that loads on demand: engine-query.ts. A map that was removed while it loaded asks nothing.)
                // (The question is about the camera of now: a jump in the same task, or before the tiles answer, does not change the answer, #5258.)
                const at = Object.create(this, {tr: {value: Object.assign(Object.create(Object.getPrototypeOf(tr)), tr)}});
                Promise.all([this.needQueries(), this.layers.some(l => l.raised) || at.tr.globeness ? part('raised') : undefined]).then(([m, air]) => this.removed ? [] : c.type === 'query' ? m.queryFeatures.call(at, c) : m.queryRendered.call(at, c, m, air))
                    .then(value => this.emit({type: 'result', id: c.id, value}), err => this.emit({type: 'result', id: c.id, error: String(err.message)}));
                return; // (no frame: a question on `idle` must not make the map idle again)
            case 'elevation':
                // (The code is in the part of the queries, which the tile workers do not need for it.)
                part('query').then(m => m.queryElevation.call(this, c)).then(value => this.emit({type: 'result', id: c.id, value}), err => this.emit({type: 'result', id: c.id, error: String(err.message)}));
                return;
            case 'repaint':
                if (typeof document !== 'undefined' && c.now) { this.inResize = true; try { this.frame(); } finally { this.inResize = false; } }
                break;
            // (A frame that a paused engine did not draw is drawn now, once for all the changes.)
            case 'pause': this.paused = c.on; if (this.wants !== this.served) this.repaint(); return;
            case 'animations': case 'live': case 'follow': case 'pins':
                if (c.type === 'follow') this.arrived = false;
                // (#1870: the code is a part that loads on demand, animate.ts. The commands that come while it loads
                // wait for it in their order; once it has loaded, a command runs at once, in its order with the camera commands.)
                if (this.anim) { this.anim.animate.call(this, c); if (c.type === 'live' && c.ask != null) return; break; } // (no frame for a question, as for `query`)
                part('animate').then(m => { if (this.removed) return; this.anim = m; m.animate.call(this, c); this.repaint(); }, err => { if (!this.lost) this.emit({type: 'error', message: String(err.message)}); });
                break;
            case 'destroy':
                this.lost = this.removed = true; this.gone.abort(); clearTimeout(this.wakeTimer); clearTimeout(this.restTimer); clearTimeout(this.oldTimer);
                this.atlas.setGlyphs(); // (and a glyph file that failed is not requested again)
                // The uploads that wait end with nothing, and their decoded images are closed (no tile is wanted any more).
                this.tiles.clear();
                for (const u of this.uploads.splice(0)) { u.drop?.(); u.done(emptyTile()); }
                // (Safari kept the pixels of a bitmap that is not closed: 2 MB for each map with a sprite, #5510. The bitmap of a protocol is a copy.)
                this.spriteUrl = ''; this.closeSheets();
                this.renderer.destroy();
                for (const face of this.faces) fontSet().delete(face);
                return;
            case 'frames': this.reportFrames = c.on; break;
            case 'now': this.frozen = c.at === null ? null : c.at - Date.now() + performance.now(); break;
            case 'beforeFrames': this.preFrames = c.on; break;
            case 'ping':
                // An engine that has drawn and has no frame planned answers in its next animation frame, with no new
                // drawing: the answer shows that the worker still takes messages, runs its animation frames and has its
                // context, and a map at rest draws no frame for it (#2562). Otherwise the next frame answers.
                this.pinged = c.n;
                // (`now`: the page has asked for 15 seconds, and a browser can stop the animation frames of a healthy worker, a
                // page that is out of view for example: the worker answers at once, which shows that it takes messages; #4393.)
                if (c.now && this.drew) { this.pong(); return; }
                if (!this.drew || this.scheduled) break;
                raf(() => this.pong());
                return;
            case 'snapshot': if (typeof document === 'undefined') this.shots.push(c); break;
            case 'requests': this.rules = c.rules; for (const b of this.backends) b.setRequests(c.rules, this.ask); break;
            case 'resourceResult': this.asked.get(c.id)?.(c); this.asked.delete(c.id); break;
            case 'online': {
                // (Each begins its quick tries again, because the first requests after the event can fail too. A tile whose server
                // gave a `Retry-After` waits for that time.)
                const again = [...this.tiles.values()].filter(t => t.retryAt && !t.after);
                for (const t of again) t.retryAt = t.tries = 0;
                if (again.length) break;
                return;
            }
            case 'tileReport': this.tap = c.on; return;
            case 'tileLoads': this.tellLoads = c.on; return;
            case 'custom': if (typeof document !== 'undefined') { this.renderer.custom = c.draw; this.emit({type: 'result', id: c.id, value: this.renderer.gl}); } break;
            case 'glImages': if (typeof document !== 'undefined') this.emit({type: 'result', id: c.id, value: (name: string) => { const i = this.images.get(name); return i && [this.renderer.gl, this.renderer.spriteTexture(), i.x, i.y, i.width, i.height, i]; }}); break;
            case 'cameraUpdate': if (typeof document !== 'undefined') { this.cameraUpdate = c.fn as typeof this.cameraUpdate; this.cameraUpdated = cameraNow(this.tr); } break;
            case 'bound': tr.customConstrain = c.fn as typeof tr.customConstrain; tr.set(undefined); this.emit({type: 'result', id: c.id, value: 0}); break;
        }
        this.repaint();
    }

    /**
     * Requests the coarse tiles of the path of the flight `e` at its start, because the tiles of the view arrive too late
     * for most frames of a long flight (#3936). The camera is put at 95 points of the way, the tiles of each are taken 3
     * zoom levels coarser, and the 20 tiles that the most points need are requested, without those that the map has.
     * A flight that zooms out by less than 5 zoom levels from its start requests nothing: there the cost was larger than
     * the gain.
     */
    private route(e: Ease) {
        const at: Transform[] = [], counts = new Map<string, [string, TileID, string, number]>();
        for (let i = 1; i < 96; i++) { const p = Object.assign(new Transform(), this.tr); pose(p, e, defaultEasing(i / 96)); at.push(p); }
        if (this.tr.zoom - Math.min(...at.map(p => p.zoom)) < 5) return;
        for (const p of at) for (const source in this.style.sources) {
            const src = this.style.sources[source];
            if (src.coordinates || src.type === 'geojson' || !this.used(source, p.zoom)) continue;
            for (const id of this.coverOf(p, source, src.tileSize * 8)) {
                const key = source + '|' + id.key, n = counts.get(key);
                if (!this.tiles.has(key)) counts.set(key, [source, id, key, (n?.[3] ?? 0) + 1]);
            }
        }
        // (They are requested now, before the tiles of the target, and they finish when a newer movement starts; see `early`.)
        for (const [source, id, key] of e.route = [...counts.values()].sort((a, b) => b[3] - a[3] || a[1].z - b[1].z).slice(0, 20)) { this.request(source, id, key); const t = this.tiles.get(key); if (t) { t.used = -1; this.early.add(key); } }
    }
    /**
     * Requests the tiles of the view `to` that the map does not have, and returns the keys of the tiles of that view (`preload`
     * of the main API and of a move; #4114). At most `PRELOAD_TILES` tiles over all sources, raster and vector alike.
     */
    private cover(to: Transform) {
        const keys: string[] = [];
        // (The tiles of each source that a layer draws at the zoom of the view, the nearest to its center first, as a frame
        // would request them; image and video sources have no tiles.)
        for (const source in this.style?.sources) {
            const src = this.style.sources[source], ground = this.style.terrain?.source === source;
            if (src.coordinates || !ground && !this.used(source, to.zoom)) continue;
            // (And the coarse overview 3 levels up that a frame of that view keeps; see `frame`.)
            for (const id of withOverview(this.coverOf(to, source), src.minzoom)) {
                const key = source + '|' + id.key;
                if (keys.length >= PRELOAD_TILES || keys.includes(key)) continue;
                keys.push(key);
                if (!this.tiles.has(key)) this.request(source, id, key);
            }
        }
        return keys;
    }
    /**
     * Whether a visible layer of `source` draws at `zoom`. With `view`, on 3D terrain only the layers that draw from the
     * tiles of the view count: the flat layers are drawn into the ground textures (see `groundSources`). A line of a source
     * with `heightMode` is in the air and draws from the tiles of the view (#5111).
     */
    private used(source: string, zoom: number, view?: boolean) {
        const flat = view && this.exaggeration > 0 && this.style.terrain && this.terrainCode;
        return this.layers.some(l => l.source === source && l.visible && zoom >= l.minzoom && zoom < l.maxzoom && (!flat || l.raised || /^(symbol|fill-extrusion|circle|heatmap)$/.test(l.type)));
    }
    /** Ends the hold of the tiles of the last `preload`: its answer is `false` when they had not all arrived. */
    private unpreload() { const p = this.preloaded; if (p && !p.done) this.emit({type: 'result', id: p.id, value: false}); this.preloaded = null; }
    /** Ends the follow of a live point, and tells the page (`onFollowEnd`, #1870). */
    private unfollow() { const f = this.followed as [string, string | number] | null | undefined; if (f) { this.followed = null; this.land(); this.emit({type: 'followEnd', source: f[0], id: f[1]}); } }
    /** The height of the center while it follows a point of a source with `heightMode`, set by `followLive` and `chase` of animate.ts (#4694). `k` is the progress of the move of `follow` to the point. */
    private followLift?: {z: number; ground: boolean; from: number; k: number};
    /**
     * The end of a follow of a point in the air: the center goes down to the ground under the middle of the screen, and the
     * camera stays where it is, so that nothing moves on the screen.
     */
    private land() { if (this.followLift) { this.followLift = undefined; this.settleHeight(null); } }
    /** Puts the center at the height `held`, or on the ground, on the line of sight of the camera, which stays where it is. A camera that cannot see that height goes there with the center. */
    private settleHeight(held: number | null) {
        const tr = this.tr, terrain = held === null && this.exaggeration > 0, had = tr.heightAt;
        // (Without terrain the ground is flat at sea level, and its range is set for the walk of `screenToGround`.)
        const range = tr.groundRange;
        tr.heightAt = terrain ? this.heightAt : () => held ?? 0;
        if (!terrain) tr.groundRange = [held ?? 0, held ?? 0];
        if (!(tr.globeness ? tr.globe!.landUnder(tr) : tr.recenterOnGround())) tr.elevation = tr.heightAt(tr.mx, tr.my);
        tr.heightAt = had; tr.groundRange = range;
        if (terrain) this.rawElevation = tr.elevation / this.exaggeration;
        this.lastPose = `${tr.lng},${tr.lat},${tr.zoom}`;
    }
    /** Ends a move before its end. A padding that still changes gets its last value, and the place under the new center of the view stays there. A height of the center that still changes gets its last value too. */
    private endEase() {
        const {inset, rise} = this.ease ?? {}, tr = this.tr;
        this.ease = null; this.arrived = false;
        if (inset) {
            const to = Object.assign(new Transform(), tr, {padding: inset}), at = tr.globeness ? tr.panned(to.cx - tr.cx, to.cy - tr.cy) : tr.unproject(to.cx, to.cy);
            tr.padding = inset;
            if (tr.globeness) tr.set(at); else tr.setLocationAt(at[0], at[1], tr.cx, tr.cy);
        }
        if (rise && !this.followLift) this.settleHeight(this.heldElevation);
    }
    /** The last move went to its end, and no gesture, move or follow has come after it. */
    private arrived = false;
    /**
     * Gives the running move a new padding, a new height of the center or a new end (#5339). The move goes on: what changes
     * at its end grows from nothing in this frame to all of it at the end, so that the picture does not jump.
     */
    private bend({padding, elevation, center, zoom}: CameraOptions) {
        const e = this.ease!, tr = this.tr, k = e.k, old = e.end;
        if (elevation !== undefined) { this.heldElevation = elevation; e.rise = {from: tr.elevation, k}; }
        if (!padding) return;
        const to = Object.assign(new Transform(), tr, {padding, lng: old.lng, lat: old.lat, zoom: old.zoom, bearing: old.bearing, pitch: old.pitch, roll: old.roll});
        to.set(center, zoom);
        const size = (t: Transform) => t.zoom + (e.globe ? keepSize(t.scaleLat(), 0) : 0), turn = (d: number, round: number) => d - Math.round(d / round) * round;
        // (The center of a move to a live point, and of a zoom about a point, does not depend on the padding.)
        const still = e.chase || e.around, x = still ? 0 : e.way ? turn(to.lng - old.lng, 360) : turn(to.mx - old.mx, 1), y = still ? 0 : e.way ? to.lat - old.lat : to.my - old.my;
        e.bend = {from: e.bend ? bent(e.bend, k) : Array(9).fill(0), to: [x, y, size(to) - size(old), 0, 0, ...padding.map((v, i) => v - e.to[5 + i])], k};
        e.inset = padding;
        if (!still) this.aim(to);
        if (e.hold! > this.clock()) e.ahead = this.cover(to);
    }
    private stop() { this.endEase(); this.wheel = null; this.fling = null; this.grab = null; this.target = null; }

    /** Sets the view whose tiles are requested early. A newer movement replaces the view of an older one. */
    private aim(to: Transform) { this.target = to; }

    private zoomAround(zoom: number, x: number, y: number, turn = 0) {
        const tr = this.tr;
        const at = tr.hold(x, y);
        // A point outside the world of a flat projection has no place: `unproject` gives a point of the edge, which would move the center by up
        // to half a turn at each step of a pinch. As in a drag (reproject.ts), the view zooms about its center then (#2813, #2924).
        // (The globe zooms as MapLibre GL JS does: see `zoomAround` of globe.ts.)
        if (tr.globeness) {
            if (!tr.flat) return tr.globe!.zoomAround(tr, zoom, x, y, turn);
            const [sx, sy] = tr.project(at[0], at[1]);
            if (!(Math.hypot(sx - x, sy - y) < 1)) at.splice(0, 4, ...tr.unproject(tr.cx, tr.cy), tr.cx, tr.cy);
        }
        tr.set(undefined, zoom, tr.bearing + turn);
        tr.setLocationAt(...at);
    }

    /** The places in the texture of images: the place of an image that the map has no more goes to later images (#27). */
    private space = new AtlasSpace(256);
    private atlasFull = false;
    /** Takes an image from the map, and frees its place in the texture. */
    private dropImage(name: string) {
        const img = this.images.get(name);
        if (!img) return;
        this.iconsAll = true;
        // (A placed icon keeps the image until the next placement, which can come frames later in a zoom: it draws nothing,
        // because another image can take the place, also a new image of the same name; #3857.)
        img.gone = true;
        this.space.give(img.x, img.y, img.width, img.height);
        this.images.delete(name);
        this.atlasFull = false;
    }
    /** Takes the `oldImages` from the map. */
    private dropOld() {
        const old = [...this.oldImages];
        this.oldImages.clear();
        clearTimeout(this.oldTimer);
        for (const name of old) { this.dropImage(name); this.placeDirty = true; this.iconsRev++; }
        return old.length;
    }
    /** Copies an image into the dynamic atlas shared by markers and runtime-added icons. */
    private addSprite(w: number, h: number, data: Uint8Array): [number, number, number, number] | null {
        // (When the texture is full, the images stay as they are until one goes: placing all of them again for each further image takes hundreds of milliseconds, #642.)
        // (The images of the style before give their places first.)
        const at = this.space.take(w, h) ?? (this.dropOld() ? this.space.take(w, h) : null) ?? (this.atlasFull ? null : this.repack(w, h));
        if (!at) {
            // (One message, not one for each image that follows.)
            if (!this.atlasFull) this.emit({type: 'error', message: '[map-jr-gl] E10121 The texture of the images is full, so this image and the images after it are not drawn. Use fewer or smaller images. (An SVG template is drawn one time for each different set of values.)'});
            this.atlasFull = true;
            return null;
        }
        this.renderer.uploadSprite(at[0], at[1], w, h, data);
        return [at[0], at[1], w, h];
    }
    /**
     * Places all images again in an empty texture, moving their pixels on the GPU, then takes a place for an image of `w` by `h`.
     * Free places that share only part of an edge do not join, so a texture that is mostly free can have no place.
     * The texture starts at 256² (256 KB) and doubles here up to SPRITE_ATLAS² (16 MB) when the images do not fit (#27).
     */
    private repack(w: number, h: number): [number, number] | null {
        const list = [...this.images.values()];
        let space: AtlasSpace, at: [number, number][] | null = null;
        for (let size = this.space.size; !at && size <= SPRITE_ATLAS; size *= 2) at = (space = new AtlasSpace(size)).repack([...list.map(m => [m.width, m.height] as [number, number]), [w, h]]);
        if (!at) return null; // (the images stay where they are)
        this.space = space!;
        this.renderer.moveSprites(list.map((m, i) => [m.x, m.y, m.x = at[i][0], m.y = at[i][1], m.width, m.height]), space!.size);
        this.iconsAll = true;
        return at[list.length];
    }

    // ---- queries: answered from tile data, independent of what is drawn ----

    // ---- frame loop ----

    /**
     * A frame that runs no `render()` of images (#2279): it shows pixels that came after a frame, or repeats a frame for
     * WebKit. Otherwise, with slow frames, each such frame would call `render()` again and the map would not go idle.
     * A repaint for any other reason (a command, a tile that arrives, a timer) makes the planned frame a usual one, which
     * calls `render()`, as MapLibre GL JS does in every frame (#2315).
     */
    /** Answers the last `ping` while the context is there. `hold`: the frame of the answer is one of the hold before the first frame (#4836). */
    private pong(hold?: boolean) {
        if (this.pinged && !this.removed && !this.renderer.gl.isContextLost()) { this.emit({type: 'pong', n: this.pinged, hold: hold || undefined}); this.pinged = 0; }
    }
    private extraFrame() { if (!this.scheduled) { this.repaint(); this.skipPreFrame = true; } }
    /** The count of the calls of `repaint`, and its value when the last frame started: a frame that a resize draws at once also serves the calls before it. */
    private wants = 0;
    private served = 0;
    /**
     * The browser stops the animation frames of a hidden page, and not those of a worker. So the page says when it is hidden
     * (`paused`), and an engine that rests then draws no frame: `wants` keeps the request, and the end of the pause draws
     * it (#4915). In place of the frame, `catchUp` builds the tiles of the last frame from the new data, so that the first
     * frame after the pause has that data. `rest`: the engine has sent `idle` since the last command that is not one of `DATA`. A move of the camera or
     * a new style is thus drawn to its `idle` on a hidden page too. (Only a command that also resets `wasIdle` ends the rest:
     * the next `idle` then begins it again. A `ping` does not, or a loop of `animations` would draw on after it.)
     */
    private paused = false;
    private rest = false;
    repaint() {
        this.skipPreFrame = false;
        this.wants++;
        if (this.scheduled) return;
        this.scheduled = true;
        if (!this.armed) this.nextFrame();
    }
    /**
     * On the page, the engine also asks for the animation frame after each frame that it draws, and draws nothing there when nothing
     * has changed. A callback of the page that runs before the one of the engine and changes a value in each frame would otherwise
     * ask for the frame after it each second time, and the map drew 30 frames a second (#4173). It asks in a task after the frame, so that
     * its callback stays behind those of the page: in front of them, it drew a frame, and a `resize()` of the page drew a second one.
     */
    private armed = false;
    private nextFrame() {
        raf(() => {
            this.armed = false;
            if (!this.scheduled) return;
            const t = performance.now();
            if (typeof document === 'undefined') { this.gap = Math.min(t - this.rafAt, this.gap + 1); this.rafAt = t; }
            // (A resize draws its frame at once. When nothing has asked for a frame since that frame started, the frame
            // that was asked for before it would draw the same picture a second time.)
            this.scheduled = false; this.idleSend?.(); if (this.paused && this.rest) this.catchUp(); else if (this.wants !== this.served) { if (typeof document === 'undefined' && this.gpuBehind()) { const skip = this.skipPreFrame; this.wants--; this.repaint(); this.skipPreFrame = skip; } else if (typeof document === 'undefined' && this.held && !this.ahead?.(this.took)) this.owed = t; else this.frame(); }
            if (typeof document !== 'undefined') setTimeout(() => { if (!this.scheduled && !this.armed) { this.armed = true; this.nextFrame(); } });
        });
    }
    /** What a paused engine at rest does in place of a frame (see `rest`). */
    private catchUp() {
        this.flushUploads();
        for (const [key, t] of this.tiles) if (t.state === 'ok' && t.used >= this.frameNo - 1) { const i = key.lastIndexOf('|'); this.renew(key.slice(0, i), key.slice(i + 1), t); }
        this.pong();
    }
    /**
     * True while the page has not answered the last `frame` (see `emit` in worker.ts): a frame drawn then would reach the
     * canvas before the page has fired `render` with the camera of the frame before, and the picture ran up to three frames
     * ahead of `project()` on a busy page (#4457). The frame waits for the answer, and `release` draws it.
     * `ahead` returns a true value when the page answers so quickly that the frame may be drawn now (see `ahead` in worker.ts,
     * #4621, #4578). When the `frame` of the frame before still waits for its task, `ahead` posts it first. It gets the time
     * in ms that the last frame took to draw (`took`).
     * An answer that comes in the first half of the frame interval (`gap`) after the animation frame that the hold skipped
     * (`owed`, its time) draws the frame at once, in the task of the answer: Safari on the iPhone runs the animation frame of
     * the worker before the task of an answer that the page sent 2 ms after the report, and the map lost every second vsync
     * (#4661). The next animation frame then comes at least half an interval later, so that two frames do not share a vsync.
     * (Only a frame that runs past the next animation frame can be followed at once by the next frame, by `ahead` or by this
     * rule. Each frame draws the camera of its own time.) `gap` is the shortest time between two animation frames of late:
     * it grows by 1 ms in each animation frame. The `frame` of that frame goes in a task after it (see `emit` in worker.ts),
     * and in WebKit and Firefox `render` reads its picture. In Chromium it read the frame before, so that there, as after a
     * later answer, the frame waits for the next animation frame.
     */
    held = false;
    ahead?: (took: number) => unknown;
    /**
     * In a worker in Firefox, a frame waits until the GPU has done the frame before the last one (#4931). Firefox runs the
     * animation frames of a worker at the rate of the screen and queues the work of each frame for the GPU without
     * waiting, so that with software GL a 6 s ease of the demo map queued 275 to 302 frames (51 to 107 with the fence). A
     * new map of the page got its context 14 to 23 s later, after the GPU had done them, and its engine missed the watch of
     * the page (`watch` in map.ts). The main thread is paced by the browser (56 frames in the same ease) and needs no
     * fence. Chromium paces the frames of a worker too, and there the fence passed late: a worker map that got new data
     * in each frame drew 6 to 10 frames in a second instead of 38 to 53.
     * The fence of `fenceUp` goes in before the drawing of a frame, so a frame waits for the frame two before it. A frame
     * that draws nothing (`hold`) gets no fence: on Windows such a fence did not pass, because nothing after it sent the
     * queue to the GPU, and a map with 3D terrain drew its first frame a second or more later (#4991). A fence that has
     * not passed after 1 s is dropped, so that a fence that never passes does not stop the map.
     */
    private fence?: WebGLSync | null = typeof document === 'undefined' && /Firefox\//.test(navigator.userAgent) ? null : undefined;
    private fenceAt = 0;
    private fenceUp() {
        if (typeof document !== 'undefined') return;
        const gl = this.fence === null && this.renderer.gl;
        if (gl && !gl.isContextLost()) { this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); this.fenceAt = performance.now(); }
    }
    private gpuBehind() {
        if (typeof document !== 'undefined') return false;
        const f = this.fence, gl = f && this.renderer.gl;
        if (!gl || gl.isContextLost()) return false;
        if (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - this.fenceAt < 1000) return true;
        gl.deleteSync(f); this.fence = null; return false;
    }
    /**
     * The engine starts (`on`) or ends a wait for the link of a shader program, in a browser that does not link in the
     * background. The worker tells the page with `context` and `linked`, because the worker takes no message until the link
     * has ended (see `watch` in map.ts). On the macOS runner of CI, Firefox kept an engine worker in one such wait for 4.2 to
     * 5.3 s (#4931). The end is a message of its own: a worker that hangs after a wait must not keep the page waiting.
     */
    waiting?: (on: boolean) => unknown;
    private took = 0;
    private owed = 0;
    private rafAt = 0;
    private gap = 16;
    release() {
        if (typeof document !== 'undefined') return;
        this.held = false;
        if (this.owed) {
            const skip = this.skipPreFrame, soon = performance.now() - this.owed < this.gap / 2 && !/Chrome\//.test(navigator.userAgent);
            this.owed = 0;
            if (soon) { if (this.wants !== this.served) this.frame(); } else { this.repaint(); this.skipPreFrame = skip; }
        }
    }
    /** The `idle` of the last frame, waiting for the task after the frame (see `frame`). */
    private idleSend?: () => void;
    /** Sends `idle` in a task after this one. */
    private idleSoon() {
        const seq = this.seq;
        // (Not after the loss of the context: the page would fire `idle` before the new engine has the images, #5631.)
        const send = this.idleSend = () => { if (this.idleSend === send) { this.idleSend = undefined; if (this.wasIdle && !this.lost && seq === this.seq) { this.idleSent = this.rest = true; this.emit({type: 'idle', seq}); } } };
        setTimeout(send);
    }

    /** The only movement is one that waits for its tiles (see `hold` of `Ease`). */
    private holding = false;
    /** Advances camera animations; returns true while any is still running. */
    private animate(now: number): boolean {
        const tr = this.tr;
        if (this.ease) {
            // (The time of a frame can be before the start of an ease that came in the same frame: `t` is not below 0, or
            // the table of a custom easing gives NaN.)
            const e = this.ease;
            // (With `preload` of the move, the camera starts when the tiles of the end view and the coarse tiles of the path of a
            // flight have arrived, or at `hold`. A map that waits draws no frame for the wait: a tile that arrives asks for one, and
            // so does the timer. With a frame in each animation frame, software WebGL on Windows left the tile workers no time,
            // and the wait went on to its limit, #5627. The first frame after the wait is 16 ms into the move, unless `setNow`
            // freezes the time: a frame at the same time moves nothing, #3141.)
            const held = e.hold! > now && [...e.ahead!, ...(e.route ?? []).map(r => r[2])].some(key => { const t = this.tiles.get(key); return t?.state === 'loading' && !t.built; });
            if (held) { e.start = now; this.wake(Date.now() + e.hold! - now); } else { if (e.held && this.frozen === null) e.start = now - 16; e.hold = 0; }
            e.held = held;
            const t = Math.max(0, Math.min(1, (now - e.start) / e.duration));
            // (An ease of `follow` ends where the live point is drawn in this frame, so that the follow goes on from there with no jump; #4586.)
            // (A point that comes into the data during the move does not move the camera by a jump: the camera keeps its distance
            // from the place that the ease then gives it, and the distance goes to 0 at the end of the ease.)
            const k = eased(e, t), found = e.chase && this.anim?.chase.call(this, e, now, tr);
            if (found && this.followLift) this.followLift.k = k;
            e.k = k;
            // (An easing of a plugin can end at another value than 1: the changed part ends at its end.)
            if (t >= 1 && e.bend) e.bend.k = 1;
            if (found && e.bare) {
                e.bare = false;
                const lng = tr.lng, lat = tr.lat;
                pose(tr, e, k);
                if (k < 1) e.lead = [((lng - tr.lng) % 360 + 540) % 360 - 180, lat - tr.lat, k];
            }
            pose(tr, e, k);
            if (e.lead && k < 1) { const w = (1 - k) / (1 - e.lead[2]); tr.lng += e.lead[0] * w; tr.lat += e.lead[1] * w; tr.constrain(); }
            if (t >= 1) this.ease = null, this.target = null, this.arrived = true;
        }
        const w = this.wheel;
        if (w && w.doneAt === undefined) {
            // (Before the zoom at which the ease starts is read, as in MapLibre GL JS.)
            this.unadjust();
            if (w.delta) {
                // Each batch of scrolling multiplies the scale by up to 2, saturating smoothly for big deltas.
                const rate = w.kind === 'wheel' && Math.abs(w.delta) > WHEEL_STEP ? w.rates?.[1] ?? WHEEL_RATE : w.rates?.[0] ?? TRACKPAD_RATE;
                let scale = 2 / (1 + Math.exp(-Math.abs(w.delta * rate)));
                if (w.delta < 0) scale = 1 / scale;
                let target = clamp((w.target ?? tr.zoom) + Math.log2(scale), tr.zoomFloor, tr.maxZoom);
                // The option zoomSnap of the compat entry: as in MapLibre GL JS, a mouse wheel goes to the next multiple in
                // the direction of the turn, measured from the zoom on screen rounded to a multiple. The multiples count from
                // `from`, the option zoomSnapOffset.
                if (w.kind === 'wheel' && w.snap) {
                    const inv = 1 / w.snap, o = w.from!, z = (target - o) * inv, d = z - Math.round((tr.zoom - o) * inv);
                    if (Math.abs(d) >= 1e-10) target = clamp((d > 0 ? Math.ceil(z - 1e-9) : Math.floor(z + 1e-10)) / inv + o, tr.zoomFloor, tr.maxZoom);
                }
                w.target = target;
                if (w.kind === 'wheel') {
                    // Mouse wheels arrive in coarse steps: ease to the target, starting at the speed already under way.
                    w.start = tr.zoom;
                    let easing = defaultEasing;
                    const prev = this.prevWheelEase;
                    if (prev) {
                        const t = (now - prev.start) / 200, speed = prev.easing(t + 0.01) - prev.easing(t);
                        const x = 0.27 / Math.sqrt(speed * speed + 0.0001) * 0.01;
                        easing = bezier(x, Math.sqrt(0.27 * 0.27 - x * x), 0.25, 1);
                    }
                    this.prevWheelEase = {start: now, easing};
                    w.easing = easing;
                }
                w.delta = 0;
            }
            if (w.target !== undefined) {
                let done = true, zoom = w.target;
                if (w.kind === 'wheel' && w.start !== undefined && w.easing) {
                    const t = Math.min((now - w.lastEvent + 5) / 200, 1);
                    zoom = w.start + (w.target - w.start) * w.easing(Math.max(0, t));
                    done = t >= 1;
                }
                // Trackpads report fine-grained deltas, so they are applied directly: any smoothing would feel like lag.
                const from = tr.zoom;
                this.zoomAround(zoom, w.x, w.y);
                // On the globe the zoom also changes with the latitude of the center. The gesture goes on from the zoom on screen, as in
                // MapLibre GL JS: with the old target, a frame after one with several events zoomed back (#5056).
                // (The smallest zoom changes in the same way, so an ease to it still ends there.)
                if (tr.globeness && !tr.flat) { const by = tr.zoom - zoom; w.target += by; if (w.start !== undefined) w.start += by; }
                if (done) { w.doneAt = now; if (tr.zoom === from) this.emit({type: 'wheelEnd', seq: this.seq}); }
            } else {
                // (Opposite turns in one frame add up to no turn, which has no target: it ends at once, with no movement, as in MapLibre GL JS, #5681.)
                w.doneAt = now;
                this.emit({type: 'wheelEnd', seq: this.seq});
            }
        }
        // A glide after a drag counts as movement in each frame that it is applied in, also the frame that ends it. (A
        // short glide can start and end in one frame. The page waits to see the glide before it reports `moveend`.)
        const glide = this.fling;
        if (glide) {
            const f = glide, t = Math.min(1, (now - f.start) / f.duration), k = inertiaEasing(t);
            tr.set(tr.panned(-f.dx * (k - f.done), -f.dy * (k - f.done)), undefined, f.turn ? f.from + f.turn * k : undefined);
            f.done = k;
            if (t >= 1) this.fling = null, this.target = null;
        }
        // The camera follows a live point (see `followLive` in animate.ts, #1870). A move of the follow alone does not keep the map from `idle`.
        const follow = this.anim?.followLive.call(this, now, tr) ?? 0, other = !!(this.ease || (this.wheel && this.wheel.doneAt === undefined) || glide);
        this.following = follow > 0;
        this.followOnly = follow > 0 && !other;
        this.holding = !!this.ease?.held && !follow && !glide && !(w && w.doneAt === undefined);
        return follow > 1 || other;
    }

    /** The tile of a key, requested again first when its request failed and the time to try again has come. */
    private retried(source: string, id: TileID, key: string) {
        const t = this.tiles.get(key);
        if (!(t?.retryAt! <= performance.now())) return t;
        this.dropTile(key, t!);
        this.request(source, id, key, t!.tries! + 1);
        return this.tiles.get(key);
    }

    /** The benchmark page asks for `tile` events (#360). The report itself is made on the page (demo/tile-report.mjs). */
    private tap = false;
    private tellLoads = false;
    private tapTile(key: string | string[], kind: string, error?: string) { if (this.tap) this.emit({type: 'tile', key, kind, t: performance.now(), error}); }

    private dropTile(key: string, t: TileState) {
        this.tapTile(key, 'drop');
        if (t.state === 'loading') t.cancel();
        if (t.gl) this.renderer.destroyTile(t.gl);
        if (t.kept) this.renderer.destroyTile(t.kept.gl);
        if (t.held) this.renderer.destroyTile(t.held.gl);
        this.tiles.delete(key);
        t.ready?.go(); // (frees the build: the tile is gone)
        this.tilesVersion++;
        this.ground(key, t, false);
    }

    /**
     * Makes a loaded elevation tile a part of the ground of 3D terrain, or takes it out. The tile keeps its heights in
     * each case: when terrain is switched on or off, the tiles that are there are used, and the relief does not go away.
     */
    private ground(key: string, t: TileState, on: boolean) {
        const k = key.slice(key.lastIndexOf('|') + 1);
        if (on && t.dem && !t.range) {
            const [z, x, y] = k.split('/').map(Number), n = 2 ** z;
            t.range = [t.dem.lo, t.dem.hi];
            this.heights.set(k, t.dem.grid);
            // Only the ground under and beside this tile gets new mesh heights (see terrainTiles).
            this.demArrivals.push({version: this.demVersion + 1, x0: x / n, y0: y / n, x1: (x + 1) / n, y1: (y + 1) / n});
            if (this.demArrivals.length > 48) this.demArrivals.shift();
            this.emit({type: 'heights', key: k, grid: t.dem.grid});
            this.demVersion++;
        } else if (!on && t.range) {
            t.range = undefined;
            this.heights.delete(k);
            this.emit({type: 'heights', key: k});
        } else return;
        heightsChanged(this.heights);
    }

    private request(source: string, id: TileID, key: string, tries = 0) {
        const src = this.style.sources[source], url = this.urlOf(src, id.z, id.x, id.y);
        // Contour lines are made from elevation data, which is much work. While the zoom changes, each step would start
        // tiles that are out of date a moment later, and slow devices cannot keep up. The lines of the last zoom stay
        // on the map (they are scaled) until the zoom has been still for a moment.
        if (src.contour && this.frameTime - this.zoomMovedAt < CONTOUR_WAIT) { this.contourWait = true; return; }
        // (The tile is built with the feature state of this moment: a later change builds the layers that read it again.)
        const t: TileState = {state: 'loading', used: this.frameNo, tries, cancel() {}, stateSeen: this.stateLog.get(source)?.count ?? 0};
        this.tiles.set(key, t);
        this.tapTile(key, 'req');
        t.rev = t.began = ++this.tilesVersion;
        t.asked = this.seq;
        let load: Promise<GLTile>;
        // A tile outside the bounds of the source is empty, without a request.
        if (this.outside(src, id.z, id.x, id.y)) load = Promise.resolve(emptyTile());
        else if (isGeometrySource(src)) {
            const backend = this.backends[t.backend = src.type === 'geojson' ? this.geoHome(source) : this.nextBackend++ % this.backends.length], req = this.nextReq++;
            t.cancel = () => backend.cancel(req);
            load = backend.load(this.build(req, source, id, t)).then(tile => (t.built = true, t.expires = tile.expires, t.etag = tile.etag, t.missing = src.sparse && tile.empty, tile.fault && this.emit({type: 'error', message: tile.fault, source}), this.tapTile(key, 'ans'), t.used < 0 || this.outdated(key, t) || this.askImages(tile), this.upload(tile, () => this.tiles.get(key) === t, () => this.outdated(key, t))));
        } else {
            // Elevation tiles are decoded in a tile worker, which also reads the heights that 3D terrain needs: this thread
            // only sends the finished pixels to the GPU. (Reading pixels back here made the map hitch as tiles arrived.)
            if (src.type === 'raster-dem') {
                const backend = this.backends[this.nextBackend++ % this.backends.length], req = this.nextReq++, encoding = src.encoding ?? 'mapbox';
                t.cancel = () => backend.cancel(req);
                load = backend.loadElevation({id: req, url, encoding}).then(dem => !dem ? (t.missing = true, emptyTile()) : (t.expires = dem.expires, this.elevationTile(dem, source, id, key, t, encoding)));
            } else {
                // Raster tiles are fetched and decoded in a tile worker too, and the image is transferred here (see `loadImage`).
                const backend = this.backends[this.nextBackend++ % this.backends.length], req = this.nextReq++;
                t.cancel = () => backend.cancel(req);
                load = backend.loadImage({id: req, url}).then(r => (t.missing = r.missing, t.expires = r.expires, this.imageTile(r.image, id, () => this.tiles.get(key) === t)));
            }
        }
        const sent = t.sent = performance.now();
        load.then(gl => {
            // (The time from the request to the arrival: an animation of the camera requests the tiles that its view
            // draws after that time; see `frame`.)
            this.lag += (performance.now() - sent - this.lag) / 8;
            // A tile that was dropped while it waited (it left the view, or the source changed) frees what it sent to the GPU (#400).
            if (this.tiles.get(key) !== t) return this.renderer.destroyTile(gl);
            this.tapTile(key, t.missing ? 'miss' : 'up');
            if (this.tellLoads && !t.quiet) this.emit({type: 'tileLoaded', key});
            t.gl = gl;
            t.state = 'ok';
            this.backfill(source, id, key, gl);
            this.expire(t, t.expires);
            // (A tile that arrives while `setNow` freezes the time shows at once, as in MapLibre GL JS, whose fade of 0 at that time ends at once; #3513.)
            t.at = this.frozen === null ? performance.now() : undefined;
            t.rev = ++this.tilesVersion;
            this.freshTiles.set(id.key, performance.now());
            // (A tile of the overview that no frame has drawn yet changes nothing in the image. From now on it ages like any other tile.)
            if (t.used >= 0) this.invalidate(); else { t.used = this.frameNo; if (this.ease?.held) this.repaint(); }
        }, err => {
            if (this.tiles.get(key) !== t) return;
            this.tapTile(key, 'fail', err.message);
            t.state = 'error';
            t.rev = ++this.tilesVersion;
            if (err.message === 'aborted' || err.name === 'AbortError') return this.repaint();
            // A tile reports its failure once, at its first failed request, as MapLibre GL JS 6.17 fires one `error` for
            // each failed tile (and makes no request again). The retries below are silent (#2007).
            // (A failure of the browser itself, which is the same for each tile of a source, is reported once for the source, #3784.)
            if (!t.tries && !(err.final && !err.built && err.status === undefined && this.reportedFinal.size === this.reportedFinal.add(source + err.message).size)) this.emit({type: 'error', message: tileMessage(source, err), source, ...failed(err)});
            // A failed request (a lost connection, an HTTP status 5xx) is made again while the view needs the tile:
            // after 0.5 s, 1 s and 2 s. Without this, one failed request left a hole in the map until the tile left the view (#360).
            // A status 4xx other than 408 and 429, or a rejection by a protocol, would fail again, so it is final (#652). A `Retry-After` of the answer lengthens the wait (#1637).
            // After those, it is requested every 15 s while the view needs it, in the background (see `background`): an
            // overview tile that failed four times stood in for nothing until the source changed (#686).
            if (!finalFailure(err)) { const wait = Math.max(t.tries! < TILE_RETRIES ? 500 * 2 ** t.tries! : TILE_RETRY_LATER, err.retryAfter ?? 0); t.after = !!err.retryAfter; t.retryAt = performance.now() + wait; setTimeout(() => this.repaint(), wait); }
            this.repaint();
        });
    }

    /** Builds a tile again from changed data and swaps it in when ready; the old one stays on screen meanwhile. */
    /**
     * The zoom that a tile is built for: its own level. A tile of the deepest level of its source also serves each
     * zoom past that level. The standard 3D buildings layer gives a height that depends on the zoom and on the feature
     * (it grows from 0 between zoom 15 and 15.05), so such a tile is built for the zoom of the map, and built again when
     * the zoom has changed and is still. A tile below the deepest level is built again for such a height too, and only its
     * heights are found at the zoom of the map (`TileRequest.high`, #5259).
     *
     * The globe draws tiles of a lower level than the zoom of the map (`covering` in globe.ts), which also have the layers
     * that start between the two (`starts`, #5393, #5471). Without such a height, the zoom here is the last one at which one of
     * them starts, and with one it has both: 64 times that zoom plus 1, and the zoom of the map (see `build`), so that a far tile, whose
     * layers are those of a lower zoom, is not built again by a pan. (A tile that the globe does not draw itself, such as the overview, stays as it was built.)
     */
    private buildZoom(source: string, id: TileID) {
        if (id.z >= this.style.sources[source].maxzoom) return Math.max(id.z, this.zoomBuilt.has(source) ? this.tr.zoom : Math.floor(this.tr.zoom));
        const high = this.highBuilt.has(source), at = id.at;
        if (at === undefined && (!high || this.tr.globeness)) return this.tiles.get(source + '|' + id.key)?.band ?? id.z;
        const top = at === undefined ? id.z : this.starts(source, id.z, at);
        return high ? (top + 1) * 64 + Math.max(id.z, this.tr.zoom) : top;
    }
    /** The last whole zoom at which a layer of the source starts that a tile of level `z` needs when the globe shows it at the zoom `at`; `z` when there is none. */
    private starts(source: string, z: number, at: number) {
        if (at >= z + 1) for (const L of this.layers) if (L.source === source && (L.visible || L.keep) && L.minzoom < Math.floor(at) + 1 && L.maxzoom > at) z = Math.max(z, Math.floor(L.minzoom));
        return z;
    }
    /**
     * The request to build a tile. A tile of the deepest level of its source is shown at each higher zoom also. It has
     * the labels of the layers that show near the zoom of the map only (as in MapLibre GL JS), and is built again when
     * the map comes to another whole zoom. (A city has thousands of labels that show only from zoom 17.)
     */
    private build(req: number, source: string, id: TileID, t: TileState, /** A build of some layers for the zoom that the tile has (see `rebuildState`). */ same?: boolean, /** The expired tile asks for its own URL, not for the ancestor that it was cut from (see `rebuild`). */ own?: boolean): TileRequest {
        const src = this.style.sources[source], band = same ? t.band! : t.band = this.buildZoom(source, id), deepest = id.z >= src.maxzoom;
        // (`z` is the level of the tile, and `overscaled` the zoom that its style is found at. A tile built for a zoom between
        // two levels, of a source with a 3D buildings layer (see `buildZoom`), keeps its level as `z`: its labels are sized
        // and spaced from the two, #2964.)
        if (!same) t.rules = this.sourceSigs.get(source)?.[1];
        // (A map that can show the globe cuts the fills and lines of a tile along a grid: see subdivide.ts.)
        const cut = own ? undefined : t.from, f = cut ?? [id.z, id.x, id.y], n = 2 ** f[0], url = this.urlOf(src, f[0], f[1], f[2]);
        t.bytes = source + '|' + url;
        // (A vector source with roof shapes: the URLs of the tiles around, for the frame of a building that the edge of a tile cuts, #3814.)
        const near = src.type === 'vector' && this.style.layers?.some(l => l.source === source && l.type === 'fill-extrusion' && (l.layout?.['fill-extrusion-roof-shape'] ?? 'flat') !== 'flat')
            ? Array.from({length: 9}, (_, c) => { const x = ((f[1] + Math.floor(c / 3) - 1) % n + n) % n, y = f[2] + c % 3 - 1; return y < 0 || y >= n || this.outside(src, f[0], x, y) ? null : this.urlOf(src, f[0], x, y); }) : undefined;
        return {id: req, source, url, cut, near, at: [id.z, id.x, id.y], z: id.z, overscaled: deepest && band, high: deepest ? undefined : band % 64, shown: deepest ? undefined : band < 64 ? band : (band >> 6) - 1, maxZoom: src.type === 'vector' ? this.tr?.maxZoom : undefined, direct: true, globe: this.globeWait || this.tr?.globeStops ? globeBuild(id, deepest ? band : id.z) : undefined};
    }
    private urlOf(src: ResolvedStyle['sources'][string], z: number, x: number, y: number) { return tileURL(src, z, x, y, this.dpr, this.tr?.proj.c?.tileMatrixSet); }
    /** The tile is outside the `bounds` of the source: it is empty, and the map does not request it (also for the tiles around a tile, for roof shapes). */
    private outside(src: ResolvedStyle["sources"][string], z: number, x: number, y: number) {
        const b = src.bounds, n = 2 ** z, P = b && this.tr.proj;
        return !!P && (x + 1 <= P.x(b[0], b[3]) * n || x >= P.x(b[2], b[1]) * n || y + 1 <= P.y(b[0], b[3]) * n || y >= P.y(b[2], b[1]) * n);
    }
    private zoomBuilt = new Set<string | undefined>();
    private highBuilt = new Set<string | undefined>();
    /**
     * A vector tile of a `sparse` source that the server does not have is built from its nearest ancestor that the server
     * has, cut to the area of the tile, at the zoom of the tile, as MapLibre GL JS cuts it (`_loadFromNearestAncestor`).
     * Its filters, lines, labels and queries are then those of its own zoom. The ancestor is drawn in its place meanwhile.
     */
    private standIn(source: string, id: TileID, key: string, t: TileState, from: [number, number, number], backend?: number, expires?: number) {
        if (t.band === undefined || t.rebuilding || t.from?.join() === from.join()) return t.rebuilding;
        t.from = from;
        // (The tile expires with its ancestor, as in MapLibre GL JS, and then asks for its own URL again: see `rebuild`.)
        this.expire(t, expires);
        // (The tile worker that loaded the ancestor has its bytes.)
        t.backend = backend;
        this.rebuild(source, id, key, t);
        return true;
    }
    /** Builds a tile again when its data is out of date, or when it was built for another zoom than it is now for. */
    private refresh(source: string, id: TileID, key: string, t: TileState) {
        // (Only a tile of geometry has a zoom that it was built for. An image tile is never built again: its bytes are not geometry.)
        // The zoom must be still for a moment before a tile is built for it. A frame comes after that moment (see
        // `contourWait`, which is set under the same condition in each place of a frame).
        // A tile whose response said when it is out of date (`Cache-Control`, `Expires`) is requested again then, while the
        // view needs it, as in MapLibre GL JS (#687). The old tile stays on screen until the new one is there.
        // After a failed reload it waits (`again`), and the next one builds it also when its `ETag` is the same.
        if (t.again && !t.rebuilding) { if (Date.now() < t.again) this.wake(t.again); else { t.again = 0; t.stale = true; } }
        if (t.expires && !t.again && t.state === 'ok' && !t.rebuilding) { if (Date.now() >= t.expires) return this.rebuild(source, id, key, t, true); this.wake(t.expires); }
        if (t.band === undefined || t.state !== 'ok' || t.rebuilding) return;
        const moving = () => this.contourWait ||= this.zoomMoves();
        const band = this.buildZoom(source, id), h = t.held;
        if (h) {
            if (!t.stale && h.rules === this.sourceSigs.get(source)?.[1] && h.band === band) {
                // (Shown before a build for new state, which would put it off again and again while the state changes in each frame. Its
                // state is that of the build on screen: a state build goes into both.)
                if (!moving()) { t.held = undefined; h.go(); }
                return void (t.stateStale && this.rebuildState(source, id, key, t));
            }
            // (The zoom came back to the level that is shown, or went on to another one, or the tile changed: the held build is dropped.)
            this.renderer.destroyTile(h.gl);
            t.held = undefined;
            t.band = h.keep.band; t.rules = h.keep.rules; t.stateSeen = h.keep.seen;
            // (Layers of the shown build are from a state build for the zoom of the held one: they are built for their own zoom again.)
            if (t.stateSeen === undefined && t.band === band) t.stateStale = true;
        }
        // A zoom that comes back to the level that the tile was built for before takes that build again (#4025).
        const k = t.kept;
        if (k && t.gl && k.band === band && !t.stale && !t.stateStale && k.rules === this.sourceSigs.get(source)?.[1] && k.seen !== undefined && k.seen === t.stateSeen) {
            t.kept = {band: t.band, gl: t.gl, id, rules: t.rules, seen: t.stateSeen};
            t.gl = k.gl; t.band = band; t.rev = ++this.tilesVersion;
            return this.invalidate();
        }
        // (A tile that is not built again in full gets the layers that read feature state, when that changed.)
        // A tile whose zoom has come to another whole level is built again at once, also while the zoom changes, as MapLibre
        // GL JS loads the tile of that level, but the new build is held: the old build stays on screen, so that a fast zoom
        // does not swap the labels at each whole level, until the zoom has been still for a moment (`CONTOUR_WAIT`). Then the
        // held build is shown at once. So the labels during a zoom past the deepest level of a source are those of the level
        // before, which differs from the placement at rest (#3067, #4292). A zoom between two levels (3D buildings) waits, and
        // so do contour lines.
        const level = Math.floor(t.band) === Math.floor(band), contour = this.style.sources[source].contour;
        if (!t.stale && (t.band === band || (level || contour) && moving())) return void (t.stateStale && this.rebuildState(source, id, key, t));
        const keep = t.stale || t.stateStale || t.fails ? undefined : {band: t.band, rules: t.rules, seen: t.stateSeen};
        t.stale = t.stateStale = false;
        t.part = undefined;
        t.stateSeen = this.stateLog.get(source)?.count ?? 0;
        this.rebuild(source, id, key, t, false, keep, !contour);
    }

    /** The zoom has not been still for a moment (see `refresh`). */
    private zoomMoves() { return this.frameTime - this.zoomMovedAt <= CONTOUR_WAIT; }

    /**
     * The layers of a source that read feature state, when each of them is drawn from buffers of its own (a fill, a line,
     * a circle, a heatmap or a fill extrusion), so that they can be built again alone. With a symbol layer among them
     * (its labels are placed with those of the other layers) the answer is null, and the tiles are built in full.
     */
    private stateLayers(source: string): string[] | null {
        const sig = this.sourceSigs.get(source);
        let known = this.stateParts.get(source);
        if (!known || known.sig !== sig) {
            const reads = this.style.layers.filter(l => l.source === source && JSON.stringify(l).includes('"feature-state"'));
            this.stateParts.set(source, known = {sig, ids: reads.every(l => /^(fill|line|circle|heatmap|fill-extrusion)$/.test(l.type)) ? reads.map(l => l.id) : null});
        }
        return known.ids;
    }
    private stateParts = new Map<string, {sig: unknown; ids: string[] | null}>();
    /** For each source, how many keys of feature state have changed, and the last of them (see `STATE_LOG`). */
    private stateLog = new Map<string, {count: number; keys: string[]}>();

    /** The rules of the layers of the last styles, by the text that a tile keeps as its rules (see `sourceSignature`). */
    private ruleSets = new Map<string, RuleSet>();
    private keepRules(text: string, set: RuleSet) {
        this.ruleSets.delete(text);
        this.ruleSets.set(text, set);
        if (this.ruleSets.size > 24) this.ruleSets.delete(this.ruleSets.keys().next().value!);
    }
    /**
     * The layers whose rules differ between two texts of rules of one source, when a tile that was built for `was` gets
     * the rules `now` with a build of these layers alone: the two have the same layers, each changed layer is a fill, a
     * line, a circle, a heatmap or a fill extrusion before and after, and they are at most half of the layers. Null
     * otherwise: the tile is then built in full.
     */
    private changedLayers(was: string, now: string): string[] | null {
        const a = this.ruleSets.get(was), b = this.ruleSets.get(now), ids: string[] = [];
        if (!a || !b || a.tail !== b.tail || a.byId.size !== b.byId.size) return null;
        for (const [id, [type, text]] of b.byId) {
            const old = a.byId.get(id);
            if (!old) return null;
            if (old[1] === text) continue;
            if (!ALONE.test(type) || !ALONE.test(old[0])) return null;
            ids.push(id);
        }
        return ids.length && ids.length * 2 <= b.byId.size ? ids : null;
    }

    /**
     * Builds the layers of a tile that read feature state again, in place of all its layers, and puts their buffers in
     * place of the old ones. The tile worker gets the keys that changed since the tile had them, when the log still has
     * them, and builds nothing for a tile with none of these features. A held build (see `held`) gets the same buffers,
     * because it replaces the tile later (#5890).
     */
    private rebuildState(source: string, id: TileID, key: string, t: TileState) {
        // (With `part`, the layers whose rules changed are built too, for every feature, and the tile then has the rules of now.)
        const part = t.part, rules = this.sourceSigs.get(source)?.[1], log = this.stateLog.get(source) ?? (part && {count: t.stateSeen ?? 0, keys: []});
        // (The state of the tile is that of now when the tile has seen each change of it: no layer is built for the state then.)
        const read = !part || t.stateSeen !== log!.count ? this.stateLayers(source) : [];
        // (The style changed since the state did, and a symbol layer reads it now: the tile is built in full in the next frame.)
        if (!read || !log) { t.stateStale = false; t.part = undefined; t.stale = true; return this.repaint(); }
        const layers = part ? [...new Set([...part, ...read])] : read;
        const first = log.count - log.keys.length, seen = t.stateSeen, upTo = log.count, asked = this.seq;
        const backend = this.backends[t.backend ?? this.nextBackend++ % this.backends.length];
        // (The builds that one change of feature state starts share one frame, which comes after the last of them.)
        // (A tile that was out of view can need a request: the others do not wait for it.)
        const builds = !t.away && this.stateBuilds || {n: 0};
        builds.n++;
        t.stateStale = false;
        t.part = undefined;
        t.rebuilding = true;
        this.tapTile(key, 'rebuild');
        backend.load({...this.build(this.nextReq++, source, id, t, true), again: true, state: {layers, changed: !part && seen !== undefined && seen >= first ? log.keys.slice(seen - first) : undefined}}).then(tile => {
            if (this.tiles.get(key) !== t || !t.gl) return;
            t.stateSeen = upTo;
            if (!tile.same) t.away = false;
            // (The build is for the zoom of the held build. In the shown one it stands in, so that build is not kept for its zoom,
            // also when a later change is `same` for the tile.)
            const h = t.held;
            if (h) h.keep.seen = tile.same && h.keep.seen !== undefined ? upTo : undefined;
            if (part && !t.stale) t.rules = rules;
            if (!t.stale) t.asked = asked;
            // (A tile that became stale meanwhile, with new data or another style, is built in full: its old buffers are
            // not mixed with buffers of the new data.)
            if (!tile.same && !t.stale) {
                for (const gl of h ? [t.gl, h.gl] : [t.gl]) {
                    const most = this.most.get(gl) ?? Object.create(null);
                    for (const l of layers) delete most[l];
                    this.renderer.replaceBatches(gl, layers, tile);
                    this.sized(tile, gl, most);
                }
                t.rev = ++this.tilesVersion;
            }
        }, () => {
            // The build failed (the worker has the bytes of the tile no more, and the request for them failed): the tile
            // is built in full, which reports its failure as any build of a tile does.
            if (this.tiles.get(key) !== t) return;
            t.stateSeen = undefined;
            t.stale = true;
        }).finally(() => {
            t.rebuilding = false;
            // (The labels of the tile are those that it had: a frame draws the new buffers, and nothing is placed again.)
            if (!--builds.n) this.repaint();
        });
    }

    /** Builds a stale tile again, in full, or the layers that read feature state when only that changed. */
    private renew(source: string, k: string, t: TileState, /** Before the next frame. */ now?: boolean) {
        if (!t.stale && !t.stateStale || t.rebuilding) return;
        const [z, x, y] = k.split('/').map(Number), id = {z, x, y, w: 0, key: k};
        // (A tile that another zoom needs built again is built by the next frame, with the state: with new state in each frame, that build never came, #5740.)
        // (So is a tile whose rules changed while it has a held build, which has the rules of before, and one whose held build is due: the frame shows it first.)
        if (!t.stale && (t.held && t.part || now && (t.held && !this.zoomMoves() || t.band !== this.buildZoom(source, id)))) return;
        if (t.stale) { t.stale = t.stateStale = false; t.part = undefined; t.stateSeen = this.stateLog.get(source)?.count ?? 0; this.rebuild(source, id, source + '|' + k, t); }
        else this.rebuildState(source, id, source + '|' + k, t);
    }

    /** With `fresh`, the tile is fetched again (it has expired); an image tile is only ever fetched again. */
    private rebuild(source: string, id: TileID, key: string, t: TileState, fresh?: boolean, /** A rebuild for another zoom only: the old build is kept for that zoom. */ keep?: Omit<NonNullable<TileState['kept']>, 'gl' | 'id'>, /** A rebuild for another level during a zoom: the result is held until the zoom is still (see `refresh`). */ hold?: boolean) {
        if (t.held) { this.renderer.destroyTile(t.held.gl); t.held = undefined; }
        // (The tile worker that loaded the tile has its bytes still: it builds the tile again without a request.)
        const backend = this.backends[t.backend ?? this.nextBackend++ % this.backends.length], req = this.nextReq++, st: {expires?: number; etag?: string} = {};
        this.tapTile(key, fresh ? 'expired' : 'rebuild');
        // One rebuild at a time per tile; data that changes meanwhile marks it stale again. (`other`: not only for newer data, but for another zoom,
        // for an expired tile or from an ancestor. `load` waits for that one, #5740.)
        t.rebuilding = fresh || t.missing ? 'other' : true; const band = t.band;
        const wasStale = t.stale, began = this.tilesVersion, asked = this.seq;
        if (fresh) t.stale = false;
        // A reload of new data or of an expired tile reports the tile once it is there; a rebuild for another zoom or style does not.
        const report = fresh || t.reload;
        t.reload = false;
        const missing = t.missing;
        const src = this.style.sources[source];
        // A reload of a built tile sends its `ETag`: when the answer has the same, the tile worker builds nothing (#2238). A tile that was built for another zoom than the map has now (`band`, see `buildZoom`) is built again.
        const etag = fresh && t.gl && !t.from && !wasStale && !t.stateStale && t.band === this.buildZoom(source, id) ? t.etag : undefined;
        // A reload that answers 404 makes the tile one that the server does not have, as a first load does: a tile of a lower
        // zoom stands in (MapLibre GL JS marks it `errored`, #2124).
        (src.type === 'raster-dem'
            ? backend.loadElevation({id: req, url: this.urlOf(src, id.z, id.x, id.y), encoding: src.encoding ?? 'mapbox'}).then(dem => (st.expires = dem?.expires, dem ? this.elevationTile(dem, source, id, key, t, src.encoding ?? 'mapbox') : this.demGone(source, key, t)))
            : t.band === undefined
            ? backend.loadImage({id: req, url: this.urlOf(src, id.z, id.x, id.y)}).then(r => (st.expires = r.expires, this.tiles.get(key) === t && (t.missing = r.missing), this.imageTile(r.image, id, () => this.tiles.get(key) === t)))
            : backend.load({...this.build(req, source, id, t, false, fresh && !!t.from), again: !fresh, etag}).then(tile => {
                st.expires = tile.expires; st.etag = tile.etag;
                if (this.tiles.get(key) !== t || tile.unchanged) return null;
                // A tile that was cut from its ancestor asks for its own URL when it expires. When the server still does not have
                // it, the cut stays and the old buffers stay on screen; when it has it now, the tile is its own (as in MapLibre GL JS,
                // where the reload of the tile loads from the server first, #2936).
                if (fresh && t.from) { if (src.sparse && tile.empty) return st.expires = this.tiles.get(source + '|' + t.from.join('/'))?.expires, null; t.from = undefined; }
                t.missing = src.sparse && tile.empty;
                this.quiet = !!(t.stale || t.stateStale);
                try { return this.sized(tile, this.renderer.createTile(tile)); } finally { this.quiet = false; }
            })
        ).then(gl => {
            // (A tile on screen whose data came with new corners of a picture: `moveCorners` shows it.)
            if (gl && !this.paused && this.tiles.get(key) === t && t.drawn! >= this.frameNo - 1 && [...this.pictures.values()].some(p => p.queue?.some(q => q.version <= began && q.sources.includes(source)))) { t.ready = {began, go: () => { t.ready = undefined; arrive(gl); }}; this.repaint(); }
            else arrive(gl);
        }, err => {
            t.rebuilding = false;
            t.stateSeen = undefined; // (the tile that stays was built before: which states it has is not known)
            // A failed reload of an expired tile fires one `error`, with its source, as in MapLibre GL JS 6.17. The
            // reloads after it (1 s, 2 s, 4 s and so on, or the time of a `Retry-After`) fire none until one succeeds (#2072).
            // (The frame sets the timer for the next one, also on a map that is still, and sends `idle`: #5856.)
            // Any other failed build that can succeed later is made again at the same times (#5918).
            this.repaint();
            if (fresh || t.band !== undefined && !finalFailure(err)) {
                const now = Date.now(), n = t.fails ?? 0;
                if (!(t.again! > now)) { t.again = now + Math.max(1000 * 2 ** Math.min(n, 20), err.retryAfter ?? 0); t.fails = n + 1; }
                if (n) return;
            }
            this.emit({type: 'error', message: tileMessage(source, err), source, ...failed(err)});
        });
        if (t.band !== band) t.rebuilding = 'other'; // (`build` has set it)
        const arrive = (gl: GLTile | null) => {
            t.rebuilding = false;
            // A reload of an expired tile that the server answers with 304 (the same `ETag`) fires no event (#2136).
            const same = fresh && !!st.etag && st.etag === t.etag;
            t.again = t.fails = 0;
            if (fresh) this.expire(t, st.expires), t.etag = st.etag;
            // A rebuild that fetched the tile again keeps the ETag of that response; one that used the cached bytes has none (#3898).
            else if (st.etag !== undefined) t.etag = st.etag;
            // (An unchanged tile draws no frame, which would set the timer for the next reload.)
            if (this.tiles.get(key) !== t || !gl) return gl ? this.renderer.destroyTile(gl) : t.expires && this.wake(t.expires);
            const go = () => {
                const old = t.gl;
                t.gl = gl;
                t.began = began;
                t.asked = asked;
                this.backfill(source, id, key, gl);
                t.rev = ++this.tilesVersion;
                // The labels are placed again only when this tile changes what the placement reads: its labels, the icons
                // that labels avoid, the heights of 3D terrain, or which tile is drawn here (a tile that the server has no
                // more, or has again). A GeoJSON source of circles that gets `setData` in each frame placed all labels of
                // the map in each frame before (#2980).
                const place = !old || !t.missing !== !missing || changesLabels(gl) || changesLabels(old);
                if (t.kept) this.renderer.destroyTile(t.kept.gl);
                t.kept = old && keep ? {...keep, gl: old, id} : (old && this.renderer.destroyTile(old), undefined);
                if (report && !same && this.tellLoads && !t.quiet) this.emit({type: 'tileLoaded', key});
                // (In Firefox this tile came after the frame of the new data, and that picture was drawn a second time. A tile whose data has changed again needs a frame, which builds it.)
                if (this.unseen(t) && !t.stale && !t.stateStale) return;
                if (place && old && !keep && src.type === 'geojson') this.reloaded.set(key, {was: this.reloaded.get(key)?.was ?? old.labels});
                if (place) this.invalidate(); else this.repaint();
            };
            if (hold && keep && t.gl && !t.stale && !t.stateStale && this.zoomMoves()) {
                t.held = {gl, band: t.band!, rules: t.rules, keep, go};
                return this.repaint();
            }
            go();
        };
    }

    /**
     * Sets when a tile is out of date. A response that is out of date when it arrives is requested
     * again after 1 s, 2 s, 4 s and so on, as in MapLibre GL JS.
     */
    private expire(t: TileState, at?: number) {
        if (this.noExpiry) return void (t.expires = undefined);
        const now = Date.now();
        t.late = at! <= now ? (t.late ?? 0) + 1 : 0;
        t.expires = t.late ? now + 1000 * 2 ** Math.min(t.late - 1, 20) : at;
    }
    /** One timer for the next tile to expire: a frame then requests it again (see `refresh`). */
    private wakeAt = 0; private wakeTimer?: ReturnType<typeof setTimeout>; private restTimer?: ReturnType<typeof setTimeout>; private noExpiry?: boolean; private bySource?: boolean; private noSkirt?: boolean;
    private wake(at: number) {
        if (this.wakeAt && this.wakeAt <= at) return;
        this.wakeAt = at;
        clearTimeout(this.wakeTimer);
        this.wakeTimer = setTimeout(() => { if (this.wakeAt === at) { this.wakeAt = 0; this.repaint(); } }, Math.min(at - Date.now(), 2 ** 31 - 1));
    }

    /**
     * The GPU tile of an elevation tile, in its turn (see `paced`). It also gives the tile its heights, which shape 3D
     * terrain; a tile that is loaded again because it expired replaces the heights of the old one at the same moment.
     */
    /**
     * An elevation tile whose reload answered 404: it becomes a tile that the server does not have, as a vector tile in the
     * same case, and the terrain leaves its heights. (MapLibre GL JS marks the tile `errored`, which has no data, #2055.)
     */
    private demGone(source: string, key: string, t: TileState): GLTile | null {
        if (this.tiles.get(key) !== t) return null;
        if (t.dem && this.style.terrain?.source === source) this.ground(key, t, false);
        t.dem = undefined;
        t.missing = true;
        return emptyTile();
    }

    /**
     * The border of the texture of a new elevation tile takes the edges of the loaded tiles around it, and their borders
     * take its edges, as in MapLibre GL JS (#2319). (This runs when the tile is stored, so two tiles that arrive in the
     * same frame each find the other.)
     */
    private backfill(source: string, id: TileID, key: string, gl: GLTile) {
        const n = 2 ** id.z;
        if (!gl.raw) return;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const y = id.y + dy, k = `${source}|${id.z}/${(id.x + dx + n) % n}/${y}`, o = this.tiles.get(k)?.gl;
            if (k === key || y < 0 || y >= n || !o?.raw) continue;
            this.renderer.backfillDem(gl, o, dx, dy);
            this.renderer.backfillDem(o, gl, -dx, -dy);
        }
    }

    private elevationTile(dem: ElevationTile, source: string, id: TileID, key: string, t: TileState, encoding: DemEncoding) {
        return this.paced(dem.pixels.length * 2, () => {
            if (this.tiles.get(key) !== t) return emptyTile();
            const terrain = this.style.terrain?.source === source;
            if (terrain && t.dem) this.ground(key, t, false);
            t.dem = {grid: dem.grid, lo: dem.lo, hi: dem.hi};
            // (Its heights now place the camera. A frame that dropped it as a tile that is no longer wanted took
            // them away again, and the camera went back and forth between two places for good, #1468.)
            t.built = true;
            if (terrain) this.ground(key, t, true);
            return this.renderer.createImageTile({width: dem.width, height: dem.height, data: dem.pixels}, encoding, id);
        });
    }

    /**
     * A raster tile from the image that a tile worker decoded (see `loadImage`; none for a tile that does not exist or is empty), in its turn (see `paced`),
     * unless `wanted` says no more. (WebKit takes 1.4 to 5 ms to send one image to the GPU, and a fast zoom brought
     * dozens of them in one frame, #2068. A tile that leaves the view while it waits is dropped, and its turn sends nothing.)
     */
    private async imageTile(image: ImageBitmap | null, id: TileID, wanted: () => boolean): Promise<GLTile> {
        if (!image) return emptyTile();
        if (!wanted()) return image.close(), emptyTile();
        return this.paced(image.width * image.height * 4, () => {
            const tile = wanted() ? this.renderer.createImageTile(image, undefined, id, undefined, true) : emptyTile();
            image.close();
            return tile;
        }, () => image.close());
    }

    private stats = {since: 0, frames: 0, cpu: 0};

    private cameraUpdate: ((tr: Transform, step?: boolean, last?: boolean) => void) | null = null;
    /**
     * The camera after the last call of `cameraUpdate`, or when the function was set: as in MapLibre GL JS, the function runs only when the
     * camera changed, so that a map whose function always changes the camera still goes idle (#1970), and a map at rest stays where it is (#5047).
     */
    private cameraUpdated?: number[];
    /** Before a step of a gesture (a pan, a zoom, a turn, a frame of the inertia): it starts from the camera that the gesture asked for (see `cameraFrame` of the compat entry). */
    private unadjust() { if (typeof document !== 'undefined') this.cameraUpdate?.(this.tr, true); }
    // A frame has one time, the time at its start, as in MapLibre GL JS: the camera of a follow and the live point that it
    // follows are placed at it (#4512). The time of `requestAnimationFrame` is earlier by the callbacks that ran before this one.
    private frame() {
        // (With the engine on the page, a listener of an event of this frame can jump or start an ease: see `moved` below.)
        const calls = this.cameraCalls;
        const tr = this.tr, frameNo = ++this.frameNo, began = performance.now(), now = began, skipPre = this.skipPreFrame, frozen = this.frozen, clockAt = frozen ?? began;
        if (this.terrainPart && !this.terrainCode && this.renderer.linked('terrain')) this.terrainCode = this.terrainPart;
        this.skipPreFrame = this.drawnSize = false;
        this.served = this.wants;
        // (After the last paint transition the layers get their new values back, and a frame does no work for them, #960. A translate of
        // a symbol layer that ends has moved its symbols: the labels are placed again, #5980.)
        this.drawnAt = clockAt;
        // (Before the line that ends the transitions: the pictures of the ground take the new values too, #5996.)
        if (this.transitionEnd) this.terrainCode?.landPaint.call(this, clockAt);
        if (this.transitionEnd && clockAt >= this.transitionEnd) { this.transitionEnd = 0; for (const l of [...this.layers, this.light]) for (const k in l.p) { const to = (l.p[k] as any).to; if (!to) continue; l.p[k] = to; if (l.type === 'symbol' && (k === 'translate' || k === 'iconTranslate')) this.placeDirty = true; } }
        compileFor(this.states); // (the sky of the style is compiled when it is drawn)
        if (this.lost || (tr.globeStops && !tr.globe)) return;
        // A map of size 0 (a container with `display: none`) needs no tiles and draws nothing. As in MapLibre GL JS, it is
        // idle once the sprite and the glyphs have loaded (#964); a resize starts the usual frames.
        if (!tr.width || !tr.height) {
            const idle = !this.spritePending && !this.atlas.loading;
            if (idle && !this.wasIdle) this.emit({type: 'idle', seq: this.seq});
            this.wasIdle = idle;
            return;
        }
        // The fonts of the labels are looked up while the tiles load, and not in the first label placement (#326).
        if (this.warmed !== this.layers) {
            this.warmed = this.layers;
            this.atlas.warm(this.layers.filter(l => l.type === 'symbol' && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom && !l.p.font.dd && (l.p.field.dd || l.p.field.eval(tr.zoom) !== '')).map(l => l.p.font.eval(tr.zoom)));
        }
        // The page runs `render()` of its images before the frame (#2128). On the main renderer this is a call, and the new
        // pixels are in this frame, as in MapLibre GL JS. A worker does not wait for the page: its pixels come a frame later.
        if (this.preFrames && !skipPre) { this.inPreFrame = true; this.emit({type: 'beforeFrame', images: this.preImages = this.usedImages(frameNo - 1)}); this.inPreFrame = false; }
        // The animations, the paint transitions and the fades of the labels run on the time of `setNow` while it is frozen
        // (#3141): a frame at the same time moves them no further. The other waits of a frame keep the time of the frame.
        const dt = Math.min(100, frozen === null ? now - this.lastTime || 16 : Math.max(0, frozen - this.lastTime));
        this.lastTime = frozen ?? now;
        this.frameTime = began;
        if (tr.zoom !== this.zoomSeen) { if (!Number.isNaN(this.zoomSeen)) this.zoomMovedAt = began; this.zoomSeen = tr.zoom; }
        if (this.fling) this.unadjust();
        const cameraAnimating = this.animate(frozen ?? now), animating = cameraAnimating;
        // (As in MapLibre GL JS, the camera that the function returns is the one that the frame draws, #1711.)
        let proposed = false;
        if (typeof document !== 'undefined' && this.cameraUpdate && !this.cameraUpdated?.every((v, i) => v === cameraNow(this.tr)[i])) {
            const before = cameraNow(this.tr).join();
            try { this.cameraUpdate(tr); } catch (e) { this.emit({type: 'error', message: String((e as Error)?.message ?? e)}); }
            this.cameraUpdated = cameraNow(this.tr);
            // (A function that sets the camera back leaves the camera as it was, but the page still gets the move that proposed the change: a controlled map follows it with its state, #3605.)
            proposed = before !== this.cameraUpdated.join();
        }
        this.flushUploads(this.wentIdle && (cameraAnimating || began - this.cameraMovedAt < 200));
        this.layerCode?.moveCorners.call(this);

        tr.nearest = this.nearestWall(tr);
        const items = new Map<string, RenderItem<GLTile>[]>(), all: RenderItem<GLTile>[] = [];
        // (`dataSeq`: the last command whose data and feature state each tile in view shows, when a tile waits only for newer ones.)
        let complete = true, unbuilt = false, dataSeq = Infinity; const loading = new Set<string>();
        // (3D terrain: the center has an elevation tile and takes its height in the next frame; see `centreGiven` below.)
        let centreWaits = false;
        const wanted = new Set<string>();
        // 3D terrain: the camera follows the ground under the map center, easing so that newly loaded heights do not jolt it.
        // The relief is drawn at every pitch, as in MapLibre GL JS (#2718).
        this.exaggeration = this.style.terrain?.exaggeration ?? 0;
        const globeness = tr.globeness;
        const terrain = this.exaggeration > 0 ? this.style.terrain : undefined, up = this.followLift;
        // A follow of a point in the air puts the center at the height of the point (see `followLift`).
        let held = this.heldElevation;
        if (up) {
            const ground = terrain ? this.heightAt(tr.mx - Math.floor(tr.mx), tr.my) : 0, high = (up.ground ? ground : 0) + up.z;
            held = up.from + (high - up.from) * up.k;
        }
        // (A new `centerElevation` during a move: the height goes there, or to the ground, with the rest of the move; see `bend`.)
        const rise = up ? undefined : this.ease?.rise, high = held !== null;
        if (rise) held = rise.from + ((held ?? (terrain ? this.heightAt(tr.mx - Math.floor(tr.mx), tr.my) : 0)) - rise.from) * since(rise.k, this.ease!.k);
        if (terrain) {
            tr.heightAt = this.heightAt;
            // The center's height is remembered in real meters, so it shrinks and grows together with the relief.
            // (A center with a height of its own is not on the ground: the range of the ground starts at the ground there.)
            // On the globe the camera looks at the ground under the center (see `frame` in globe.ts), and screen positions
            // follow the ground as in Mercator (#1430). The camera does not ease or keep its height while it moves.
            tr.elevation = globeness || held !== null ? this.heightAt(tr.mx - Math.floor(tr.mx), tr.my) : this.rawElevation * this.exaggeration;
            // The lowest and highest ground on the elevation tiles in use: valleys far below the center (or peaks far
            // above it) reach further across the screen than flat ground would.
            let lo = tr.elevation, hi = tr.elevation;
            for (const [key, t] of this.tiles) {
                if (!t.range || t.used < frameNo - 2 || !key.startsWith(terrain.source + '|')) continue;
                lo = Math.min(lo, t.range[0] * this.exaggeration); hi = Math.max(hi, t.range[1] * this.exaggeration);
            }
            tr.groundRange = [lo, hi];
        }
        if (terrain && globeness) {
            this.rawElevation = tr.elevation / this.exaggeration;
            // (The center of a follow stays above the ground, as in Mercator below.)
            if (held !== null) tr.elevation = up ? Math.max(held, tr.elevation) : held;
        } else if (terrain) {
            // The lowest ground of the elevation tile under the center, for the far plane (`farZ`), as MapLibre GL JS's
            // `minElevationForCurrentTile` (#2212).
            const under = this.demTile(tr.mx - Math.floor(tr.mx), tr.my, Math.floor(tr.zoom))?.t.dem;
            tr.lowUnder = under ? under.lo * this.exaggeration : undefined;
            // A center with a height of its own keeps it: it does not follow the ground, and the camera may go below it.
            // (The center of a follow in the air rises instead, so that the camera stays above the ground: a point below the
            // ground, such as a plane with a height above sea level that is lower than the terrain, does not put the camera
            // into a hill, #4710.)
            if (held !== null) { tr.elevation = held; if (up || !high) this.terrainPart?.raiseCamera.call(this, tr, true); }
            else {
                // While the map is being moved the center keeps its height: the camera goes where it is sent rather than
                // bobbing over every ridge. At rest the center is put back on the ground the camera is looking at, with
                // the camera left exactly where it is, so nothing on screen moves when a gesture ends or heights arrive.
                const pose = `${tr.lng},${tr.lat},${tr.zoom}`;
                // (The first pose is not a movement: a map that starts is at rest, so the center takes the height of the
                // ground as soon as it is known, and `idle` does not come with the center still at sea level, #793.)
                if (pose !== this.lastPose) { if (this.lastPose) this.movedAt = now; this.lastPose = pose; }
                const moving = cameraAnimating || now - this.movedAt < 150;
                // (A turn or a tilt is a movement too while the camera is kept clear of the ground.)
                const tilt = `${tr.bearing},${tr.pitch}`;
                if (tilt !== this.lastTilt) { if (this.lastTilt) this.tiltedAt = now; this.lastTilt = tilt; }
                const turning = moving || now - this.tiltedAt < 150;
                const known = (mx: number, my: number) => !!this.demTile(mx - Math.floor(mx), my, 30);
                const e = this.ease;
                // Whether the center has the height of the ground in this frame of a movement that sets it (#5415).
                let onGround = false;
                // The center of a follow is the live point, on the ground there: it is not moved to the ground that the camera
                // looks at, which changes the zoom (#5416).
                const following = this.following;
                if (following) this.placedAt = now;
                if (e && !e.around && !following) {
                    // An animation to a stated place: the center's height eases to the ground there along with everything else.
                    if (this.easeHeights?.ease !== e) this.easeHeights = {ease: e, from: this.rawElevation};
                    if (known(e.to[0], e.to[1])) {
                        const k = defaultEasing(clamp((now - e.start) / e.duration, 0, 1));
                        tr.elevation = (this.easeHeights.from + (this.rawHeightAt(e.to[0], e.to[1]) - this.easeHeights.from) * k) * this.exaggeration;
                    }
                } else if (moving) {
                    // Jumps in each frame, as in MapLibre GL JS: the center takes the height of the ground at once, from the best
                    // tile that is there, and is placed for good at rest. (A drag keeps the height that it began with.)
                    if ((following || this.centreGiven && !cameraAnimating && !(this.grab && now - this.grab.at < 300)) && known(tr.mx, tr.my)) { tr.elevation = this.heightAt(tr.mx - Math.floor(tr.mx), tr.my); onGround = true; }
                } else {
                    if (this.centreGiven || following) {
                        // The center was set outright (jumpTo, the end of an animation, terrain switched on): it stays where
                        // it was put and takes the height of the ground there, as soon as that is known.
                        // It waits for the elevation tile that the mesh reads (`demZoom`)
                        // while that is loading: a height from the coarse tile of the surroundings would fix the camera at
                        // another height for good, and the picture would depend on which tile arrived first, #820.
                        const src = this.style.sources[terrain.source], dz = this.demZoom(src), d = this.demTile(tr.mx - Math.floor(tr.mx), tr.my, dz);
                        // (`demLoading` is that of the frame before: the frame in which the last elevation tile of the view has
                        // arrived is not idle, and the next frame places the center. Otherwise `idle` came with the center at
                        // sea level, and the far ground and its tiles came after it, #3056.)
                        // Below the `minzoom` of the source the mesh reads no elevation tile and none is requested: the ground
                        // is flat at sea level, as in MapLibre GL JS, and the center is placed there at once (#2954).
                        if (dz < src.minzoom) { tr.elevation = 0; this.centreGiven = false; this.placedAt = now; }
                        else if (d && (d.z >= dz || !this.demLoading)) { tr.elevation = this.heightAt(tr.mx, tr.my); this.centreGiven = false; this.placedAt = now; }
                        else centreWaits = !!d;
                    } else if (this.movedAt > this.placedAt && tr.recenterOnGround()) this.lastPose = `${tr.lng},${tr.lat},${tr.zoom}`;
                }
                // Never inside the mountain (as MapLibre GL JS's _terrainHeightAboveCamera and _raiseCameraByPitchAndZoom,
                // #1480, #1486): the ground under the camera and under 9 points of the near clipping plane stays below them.
                // During a gesture or an animation the center's height rises instead, so that the pitch and the zoom that the
                // movement edits are kept. At rest the camera rises over the same point of the ground and keeps the same
                // center: the pitch and the zoom are solved again. Not while the center waits for its own height.
                // While the center waits for its height the ground is not known yet, and the camera stays above sea level,
                // as MapLibre GL JS keeps it above the terrain of height 0 where it has no elevation data.
                const waits = this.centreGiven && !onGround;
                if (waits) aboveSeaLevel(tr);
                else this.terrainPart?.raiseCamera.call(this, tr, turning || following);
            }
            this.rawElevation = tr.elevation / this.exaggeration;
        } else {
            tr.heightAt = undefined; tr.groundRange = tr.lowUnder = undefined; tr.elevation = held ?? 0;
            if (!globeness) aboveSeaLevel(tr);
            const st = this.style.terrain, src = st && this.style.sources[st.source];
            if (src) {
                // Looking straight down the relief is not drawn, but the height under the center is still tracked (it
                // needs one elevation tile), so that tilting starts from the right place.
                const z = clamp(Math.round(tr.zoom), src.minzoom, src.maxzoom), n = 2 ** z, mx = tr.mx - Math.floor(tr.mx);
                const id = {z, x: Math.floor(mx * n), y: clamp(Math.floor(tr.my * n), 0, n - 1), w: 0, key: ''};
                id.key = `${z}/${id.x}/${id.y}`;
                const key = st!.source + '|' + id.key, t = this.tiles.get(key);
                wanted.add(key);
                if (!t) this.request(st!.source, id, key); else if ((t.used = frameNo, t.state === 'ok')) this.refresh(st!.source, id, key, t);
                if (this.heights.size) this.rawElevation = this.rawHeightAt(tr.mx, tr.my);
            } else this.rawElevation = 0;
        }
        this.viewCovers.clear();
        const ground = terrain && this.terrainCode ? this.terrainCode.terrainTiles.call(this, wanted) : undefined;
        if (terrain && !this.terrainCode) this.demFirst(terrain.source, wanted, 1);
        // (The raster tiles that only the pictures of the ground draw are not in the loop below.)
        if (ground && this.groundWaits) complete = false;
        if (this.globeWait && !this.tr.globe?.holdGlobe.call(this, wanted, frameNo)) complete = false;
        // The tiles of the view at the end of the movement under way, requested at its start (#361). A few at most per
        // source, the nearest to the center of that view first. When a newer movement starts, the tiles of the older one
        // that were not requested yet are not requested, and those on their way finish and stay in the cache.
        const aim = this.target;
        // (The coarse tiles of the path of a flight are kept while it runs; see `route`.)
        // (And the tiles of the end view of a move with `preload`; #4114.)
        for (const key of [...this.ease?.route?.map(r => r[2]) ?? [], ...this.ease?.ahead ?? []]) { const t = this.tiles.get(key); if (t) { wanted.add(key); if (t.state !== 'loading') t.used = frameNo; } }
        // (The tiles of `preload` are kept and stay on their way; its answer comes when none of them is loading.)
        const kept = this.preloaded;
        if (kept) {
            let waiting = false;
            for (const key of kept.keys) { const t = this.tiles.get(key); if (t) { wanted.add(key); if (t.state === 'loading') waiting = true; else t.used = frameNo; } }
            if (!waiting && !kept.done) { kept.done = true; this.emit({type: 'result', id: kept.id, value: true}); }
        }
        const prefetch = (source: string) => {
            if (!aim) return;
            let n = 0;
            for (const id of this.coverOf(aim, source)) {
                const key = source + '|' + id.key;
                if (wanted.has(key)) continue;
                if (++n > PREFETCH_TILES) break;
                wanted.add(key);
                const t = this.tiles.get(key);
                if (!t) { this.request(source, id, key); const made = this.tiles.get(key); if (made) { made.used = -1; this.early.add(key); } } else if (t.state !== 'loading') t.used = frameNo;
            }
        };
        const drawn = (source: string) => this.used(source, tr.zoom, true);
        const cover = (source: string, v = tr) => this.coverOf(v, source);
        const ready = (t?: TileState) => t?.state === 'ok' && !t.missing;
        // The places where a source draws nothing yet because it has no loaded tile there, not even one of a lower
        // zoom, and whose layers start at this zoom (`water_us` with `minzoom` 7, which takes over the features
        // that `water` filters out from zoom 7). There, the other sources keep their loaded tiles of the lower zoom
        // until it has its tiles, so that the features are drawn by one of the two layers all the time (#3098).
        const ideals = new Map<string, TileID[]>(), blank: {source: string; z: number; x: number; y: number}[] = [];
        for (const source in this.style.sources) {
            const src = this.style.sources[source];
            if (src.coordinates || !drawn(source)) continue;
            const ideal = cover(source);
            ideals.set(source, ideal);
            // (Only a source whose layers or tiles start less than one zoom level below the view: a pan to a place
            // whose tiles of one source have not loaded yet holds back no other source.)
            if (src.minzoom <= tr.zoom - 1 && !this.layers.some(l => l.source === source && l.visible && l.minzoom > tr.zoom - 1 && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom)) continue;
            for (const id of ideal) {
                const t = this.tiles.get(source + '|' + id.key);
                if (t && t.state !== 'loading') continue;
                let z = id.z;
                while (z > src.minzoom && !ready(this.tiles.get(`${source}|${z - 1}/${id.x >> id.z - z + 1}/${id.y >> id.z - z + 1}`))) z--;
                if (z === src.minzoom) blank.push({source, z: id.z, x: id.x, y: id.y});
            }
        }
        // (A tile of another source is held back where it overlaps such a place, when a loaded tile of a lower zoom
        // than that place can stand in for it.)
        const heldBack = (source: string, k: string) => {
            if (!blank.length) return false;
            const [z, x, y] = k.split('/').map(Number);
            for (const b of blank) {
                if (b.source === source || z < b.z) continue;
                if (x >> z - b.z !== b.x || y >> z - b.z !== b.y) continue;
                for (let pz = b.z - 1; pz >= 0; pz--) if (ready(this.tiles.get(`${source}|${pz}/${x >> z - pz}/${y >> z - pz}`))) return true;
            }
            return false;
        };
        const view: string[] = [];
        // During an animation of the camera, a missing tile of the view is requested only when the view at its predicted
        // arrival (`lag` from now) draws it; else the nearest tile up to 3 levels above it that that view draws, if any. A
        // fast flight leaves the tiles of each view before they can arrive: they were canceled, and they took the link
        // from the tiles that the flight needs (#3937). (A tile that has been on its way for longer than `lag` arrives
        // later than that: the link is busy, and the prediction takes that time.)
        const e = frozen === null && this.ease, soon = e && Object.assign(new Transform(), tr);
        let lag = this.lag;
        if (soon) for (const t of this.tiles.values()) if (t.state === 'loading' && !t.built) lag = Math.max(lag, began - t.sent!);
        if (soon) pose(soon, e, eased(e, clamp((now + lag - e.start) / e.duration, 0, 1)));
        for (const source in this.style.sources) {
            // Skip sources nothing visible draws from at this zoom (e.g. low-zoom relief imagery when zoomed in). With 3D
            // terrain, the flat layers are drawn into the ground textures, which ask for their own tiles (see groundSources):
            // only labels, buildings, circles, heatmaps and raised lines are drawn from the tiles of the view. (Without this, the elevation tiles for relief
            // shading were loaded two times, at two sets of zoom levels.) While the code of 3D terrain loads, the flat layers ask for
            // the tiles of the view, so that they do not wait behind the elevation tiles of `demFirst` (#1849).
            if (!drawn(source)) {
                // (Tiles on their way stay on their way: a page that hides a layer for a moment and shows it again, to
                // load one layer after another, does not start again each time.)
                // Its tiles for the view are kept too, so that the layer is there at once when the page shows it.
                const src = this.style.sources[source];
                // A source whose layers start at the zoom where the movement ends (a layer of `minzoom` 7 that takes
                // over the features of another source there) has its tiles requested too, as the drawn sources do:
                // otherwise the other source shows its tiles of that zoom first, without those features, and the
                // background shows until the tiles of this source arrive (#3098).
                if (aim && !src.coordinates && this.used(source, aim.zoom, true)) prefetch(source);
                // (A source with `preload` has its tiles below.)
                if (!src.coordinates && !this.style.preload?.includes(source) && this.layers.some(l => l.source === source)) for (const id of this.coverOf(tr, source, src.tileSize)) {
                    const key = source + '|' + id.key, t = this.tiles.get(key);
                    if (t) { t.used = frameNo; wanted.add(key); }
                }
                continue;
            }
            const src = this.style.sources[source];
            if (src.coordinates) { const st = this.loadPicture(source); if (this.layerCode) items.set(source, this.layerCode.pictureItems.call(this, source, tr)); if (st.loading || st.queue) complete = false; continue; }
            // (The elevation source of 3D terrain has the tiles of `viewCover` also while the map is seen from above and the
            // ground is flat: relief shading then looks the same as on a tilted map, and a tilt loads no other tiles.)
            const ground = this.style.terrain?.source === source;
            const ideal = ideals.get(source) ?? cover(source), later = new Set<string>();
            // (The tiles that the view at the arrival draws.)
            if (soon) for (const id of cover(source, soon)) later.add(id.key);
            if (this.tap) for (const id of ideal) view.push(source + '|' + id.key);
            for (const id of ideal) {
                const key = source + '|' + id.key;
                wanted.add(key);
                const t = this.retried(source, id, key);
                // (When the view at the arrival does not draw the tile, the nearest tile above it, up to 3 levels, that that
                // view draws is requested instead. A tile above it that the map has or that is on its way stops the search:
                // the tile on its way is kept for the frames until it arrives.)
                let u = id.z, k = id.key, pk = key;
                if (soon) while (u > id.z - 4 && !later.has(k) && !this.tiles.has(pk)) u--, k = `${u}/${id.x >> id.z - u}/${id.y >> id.z - u}`, pk = source + '|' + k;
                if (t) this.refresh(source, id, key, t);
                else if (u > id.z - 4 && u >= src.minzoom) {
                    wanted.add(pk);
                    if (!this.tiles.has(pk)) this.request(source, u === id.z ? id : {z: u, x: id.x >> id.z - u, y: id.y >> id.z - u, w: id.w, key: k}, pk);
                }
                // (A tile that was requested for the overview and that the view now needs: its arrival changes the image.)
                if (t && t.used < 0) t.used = frameNo;
                if (t) t.quiet = t.pre = false;
                // (A tile that is drawn from old data, or that is being built again, is not complete: `idle` waits for it.
                // Only a tile of geometry is built again; see `refresh`.)
                if (!t || t.state === 'loading' && !background(t) || t.retryAt && t.tries! < TILE_RETRIES) complete = false;
                else if (t.rebuilding || (t.stale || t.stateStale) && t.state === 'ok' && t.band !== undefined) { if (this.dataOwed && !this.idleSent && t.gl && t.rebuilding !== 'other' && t.band === this.buildZoom(source, id)) dataSeq = Math.min(dataSeq, t.asked!); else complete = false; }
                if (!t || t.state === 'loading' && !background(t) || t.stale || t.stateStale || t.rebuilding) loading.add(source);
                if (t?.stale || t?.stateStale || t?.rebuilding) unbuilt = true;
                // The server does not have this tile: the nearest tile above it that the server has is drawn in its place (as in
                // MapLibre GL JS, at most 10 levels above). One level is requested at a time. A vector tile is then cut from
                // that tile (see `standIn`).
                let m = t, z = id.z, x = id.x, y = id.y;
                for (; m?.missing && z > src.minzoom && z > id.z - 10;) {
                    const k = `${--z}/${x >>= 1}/${y >>= 1}`, pk = source + '|' + k;
                    wanted.add(pk);
                    m = this.tiles.get(pk);
                    if (!m) { this.request(source, {z, x, y, w: id.w, key: k}, pk); complete = false; } else { m.used = frameNo; if (m.state === 'loading') complete = false; }
                }
                // (`idle` waits for the tile that is cut from the ancestor.)
                if (m !== t && m?.state === 'ok' && !m.missing && this.standIn(source, id, key, t!, m.from ?? [z, x, y], m.backend, m.expires)) complete = false;
            }
            // Keep a coarse overview of the same area loaded as well. It costs a tile or two and means fast pans
            // and zoom-outs land on blurry map rather than on nothing.
            const dz = Math.min(3, ideal.length ? ideal[0].z - src.minzoom : 0);
            if (dz > 0) {
                for (const id of ideal) {
                    // (A tilted view has tiles of more than one level: the overview of a coarse tile stops at the lowest level of the source.)
                    const z = Math.max(src.minzoom, id.z - dz), x = id.x >> id.z - z, y = id.y >> id.z - z, k = `${z}/${x}/${y}`, key = source + '|' + k;
                    if (wanted.has(key)) continue;
                    wanted.add(key);
                    const oid = {z, x, y, w: id.w, key: k}, t = this.retried(source, oid, key);
                    // (The overview waits for the first `idle` of the map: its tiles are large, and before that they would take
                    // the connections and the tile workers from the tiles of the view and the engine from the label placement.
                    // A map that is not idle 3 s after the start requests it then (see `born`), once the tiles of the view
                    // have loaded. After the first `idle` it does not wait for the tiles of the view: a pan that reaches a new
                    // overview tile would otherwise show no map at its leading edge until the tiles of the view arrive (#360).)
                    // (`used` below 0: a tile that no frame has needed yet. Its arrival changes nothing in the image, so it
                    // does not place the labels again, which would delay the first `idle`. It keeps that mark while it loads.)
                    // (A tile of the view whose request failed needs its overview now: it stands in for that tile, so it is
                    // requested at once, its arrival changes the image, and `idle` waits for it (#379).)
                    const v = this.tiles.get(source + '|' + id.key), failed = v?.state === 'error' && !v.missing;
                    // (Between its first retries, it waits for its next request, as a tile of the view does (#1644).)
                    if (failed && t && (t.state === 'loading' && !background(t) || t.retryAt && t.tries! < TILE_RETRIES)) { complete = false; if (t.used < 0) t.used = frameNo; }
                    // (During an animation, the overview of a tile that the view at the arrival draws is requested as at other times.)
                    if (!t) { if (failed || (this.wentIdle || complete && dataSeq === Infinity && performance.now() - this.born > 3000) && (!soon || later.has(id.key))) { this.request(source, oid, key); const made = this.tiles.get(key); if (made) made.used = failed ? frameNo : -1, made.quiet = true; if (failed) complete = false; } } else {
                        if (t.state !== 'loading') t.used = frameNo;
                        // Keep the overview current too, or it would flash old data when it stands in for a missing tile.
                        this.refresh(source, oid, key, t);
                    }
                }
            }
            prefetch(source);
            const get = (k: string) => {
                const t = this.tiles.get(source + '|' + k);
                if (t?.state !== 'ok' || t.missing || heldBack(source, k)) return undefined;
                t.used = t.drawn = frameNo;
                // (A tile of another zoom level standing in for a missing one: bring its data up to date as well.)
                this.renew(source, k, t);
                return t.gl;
            };
            let list = renderItems(tr, ideal, get);
            let fade = 0;
            for (const l of this.layers) if (l.type === 'raster' && l.source === source && l.visible) fade = Math.max(fade, l.p.fadeDuration.eval(tr.zoom));
            if (fade > 0 && !this.style.noFade?.includes(source)) list = this.fadeIn(tr, source, ideal, list, get, fade);
            items.set(source, list);
            all.push(...list);
        }
        // The nearest building decides on the near plane (`nearPlane`, #5494). The matrices of this frame were made with the tiles of the
        // frame before, so when these tiles give another plane, it is for the next frame.
        const before = this.walls;
        this.walls = this.layers.some(l => l.visible && l.type === 'custom') ? null : this.layers.flatMap(l => l.type !== 'fill-extrusion' || !l.visible || tr.zoom < l.minzoom || tr.zoom >= l.maxzoom ? [] :
            (items.get(l.source!) ?? []).flatMap(it => this.renderer.topsOf(it, l.id).map(tops => ({id: it.id, tops, height: l.p.height.dd ? 0 : l.p.height.eval(tr.zoom), pad: Math.hypot(...l.p.translate.eval(tr.zoom) as [number, number])}))));
        const near = tr.nearPlane(), nearest = tr.nearest;
        // (With the same tiles and heights the plane is the same. A height that does not come from the data can change with no new tile.)
        if (this.walls?.length !== before?.length || this.walls?.some((w, i) => w.tops !== before![i].tops || w.height !== before![i].height || w.pad !== before![i].pad)) tr.nearest = this.nearestWall(tr);
        if (tr.nearPlane() !== near) complete = false, this.repaint();
        tr.nearest = nearest;
        // A source with `preload: true` that no visible layer draws has the tiles of the view and their overview, built
        // for each of its layers, so that a layer that the page shows or adds later draws at once (#4862). At most
        // PRELOAD_TILES of each source, the nearest to the center first. Its requests start in the frame after the one in
        // which no tile of a drawn source is on its way any more (the overview of the drawn sources goes first), and `idle`
        // does not wait for them. (`used` below 0 and `quiet`, as a tile of the overview: its arrival changes nothing in
        // the image and reports no `tileLoaded`.) These tiles are not in `wanted`: they do not raise the number of tiles
        // that the cache keeps, and the cache drops the other tiles of `preload` first (see below).
        const pre = new Set<string>(), go = !loading.size && this.viewIn;
        let more = false;
        this.viewIn = !loading.size;
        for (const source of this.style.preload ?? []) {
            const src = this.style.sources[source];
            if (!src || src.coordinates || src.contour || drawn(source)) continue;
            for (const id of withOverview(cover(source), src.minzoom).slice(0, PRELOAD_TILES)) {
                const key = source + '|' + id.key, t = this.tiles.get(key);
                pre.add(key);
                if (t) { if (t.state !== 'loading') t.used = frameNo; } else if (go) { this.request(source, id, key); const made = this.tiles.get(key); if (made) made.used = -1, made.quiet = made.pre = true; } else more = true;
            }
        }
        if (more && this.viewIn) this.repaint();
        // (The other elevation tiles, after the flat layers: see demFirst.)
        if (terrain && !this.terrainCode) this.demFirst(terrain.source, wanted);
        this.tapTile(view, 'frame');
        for (const key of this.early) if (this.tiles.get(key)?.state !== 'loading') this.early.delete(key);
        for (const [key, t] of this.tiles) {
            // (A tile that is built and waits for its upload is kept: its work is done, and a view that turns or pans back
            // often needs it again a moment later. With 3D terrain, a tile at the edge of the view was canceled there and
            // requested again 1.4 s later, #384.)
            if (t.state === 'loading' && !t.built && !wanted.has(key) && !pre.has(key) && !this.early.has(key)) this.dropTile(key, t);
            // (The build for the zoom before is for a zoom back in the same place. It goes once the center is more than four tiles away:
            // after five cities, the second builds of the tiles out of view were 30% of the bytes of all tiles on the GPU, #5085.)
            const k = t.kept;
            if (k && t.used !== frameNo && Math.hypot(tr.mx * 2 ** k.id.z - k.id.x - 0.5, tr.my * 2 ** k.id.z - k.id.y - 0.5) > 4) { this.renderer.destroyTile(k.gl); t.kept = undefined; }
        }
        // Tell the page when the tiles of a source are all there (the map can be busy with other sources still).
        for (const source in this.style.sources) {
            const loaded = !loading.has(source), v = this.versions[source] ?? 0, state = v * 2 + +loaded;
            if (this.sourceLoaded.get(source) !== state) { this.sourceLoaded.set(source, state); this.emit({type: 'source', source, loaded, v}); }
        }
        // (The tile workers keep the bytes of the tiles in view, for a change of feature state.)
        const shown = [...this.tiles].map(([k, t]) => wanted.has(k) ? t.bytes : void (t.away = true));
        if (this.sentShown !== (this.sentShown = shown.join())) for (const b of this.backends) b.forget(undefined, shown);
        // How many tiles are kept follows what the view needs: three times that many, so that the view can go back and
        // forth without new downloads. A small screen keeps fewer tiles, and so uses less memory on the GPU.
        // (The tiles of `preload` of this view come on top of that number. The other tiles of `preload` go first.)
        const keep = clamp(wanted.size * 3 + 16, 48, MAX_TILES), over = this.tiles.size - [...pre].filter(k => this.tiles.has(k)).length - keep;
        if (over > 0) {
            const old = [...this.tiles].filter(([k, t]) => t.used !== frameNo && t.state !== 'loading' && !pre.has(k)).sort((a, b) => +!!b[1].pre - +!!a[1].pre || a[1].used - b[1].used);
            for (const [key, t] of old.slice(0, over)) this.dropTile(key, t);
        }

        const camera = tr.cameraKey(this.exaggeration), cameraChanged = camera !== this.lastCamera;
        // (The first camera of the map is not a movement: a map that starts is at rest, and the wait for a camera that
        // has just stopped would hold up the first `idle` by a fifth of a second, #436.)
        // (Nor is a new height of the ground under the camera, which comes with the elevation data of 3D terrain and not
        // from a movement: the camera string without it is `flat`.)
        const flat = camera.replace(/,[^,]*,[^,]*$/, '');
        if (cameraChanged) { this.placeDirty = true; if (this.lastCamera && flat !== this.lastView) { if (this.followOnly) this.followMovedAt = began; else this.cameraMovedAt = began; } }
        this.lastView = flat;

        // Decide which labels show only every so often; in between they ride along with the map and fade.
        const zooming = Math.abs(tr.zoom - this.placeZoom) > 0.12;
        // At rest (and before the first `idle`), place in this frame and show the labels of new tiles at once, as
        // MapLibre GL JS does with `skipFade` (#371). A moving map keeps the interval and the fade.
        const rest = !this.wentIdle || (!animating && !cameraChanged && began - this.cameraMovedAt >= 200);
        // The camera has stopped: the labels are placed now and not when the interval has passed, so that `idle` comes a
        // quarter of a second after the stop. (With the interval, the placement came up to 250 ms after the stop, and
        // `idle` 200 ms after that, when its labels had faded in.)
        const stopped = cameraStopped(animating, cameraChanged, !!this.grab, began - this.cameraMovedAt);
        // While the camera moves, a placement runs in slices of PLACE_SLICE ms over several frames, with the camera of its
        // start, and its result shows when it ends, as `PauseablePlacement` of MapLibre GL JS does (#2982). At rest, after
        // the camera has stopped and before the first `idle`, a placement runs to its end in one frame.
        const sliced = this.wentIdle && !rest && !stopped;
        this.lowZoom = sliced ? Math.min(this.lowZoom, tr.zoom) : tr.zoom;
        let job = this.placeJob;
        // (A placement in slices for a view that the camera has left when it stops, or for layers or glyphs that changed,
        // is dropped, and the labels are placed again.)
        if (job && (job.layers !== this.layers || job.glyphGen !== this.atlas.resets || !sliced && job.camera !== camera)) { this.placeJob = job = null; this.placeDirty = true; }
        if (!job && this.placeDirty && placeDue(now, this.lastPlace, this.placeCost, zooming, cameraChanged, rest || stopped)) {
            this.placeDirty = false;
            this.lastPlace = now;
            this.placeZoom = tr.zoom;
            // (A placement in slices keeps a copy of the camera of its start.)
            const at = sliced ? Object.assign(new Transform(), tr, {padding: [...tr.padding]}) : tr, layers = this.layers;
            // (After a new URL of the glyph files, a tile that waits for its build with the new style places no labels: they
            // would ask the new server for a font of the old style.)
            const old = new Set<unknown>();
            if (this.newGlyphs) for (const [key, t] of this.tiles) if (t.band !== undefined && t.gl && this.outdated(key, t)) old.add(t.gl);
            this.newGlyphs = old.size > 0;
            const from = old.size ? all.filter(it => !old.has(it.tile)) : all;
            // (While the camera moves, a symbol layer that the zoom has just reached waits: see `low` of `placing`.)
            const low = sliced ? this.lowZoom : undefined;
            // (A label with several anchors tries the one that it shows first, as in MapLibre GL JS. Before the first `idle` it
            // does not: the anchor came from a placement while some tiles of the view were still loading, so the labels of
            // the complete view would depend on the order in which its tiles arrived, #3336.)
            const shown = (key: string) => { const st = this.wentIdle ? this.labels.get(key) : undefined; return st?.target ? st.placed.anchor : undefined; };
            const reserve = (L: CompiledLayer, g: CollisionGrid) => this.reserve(g, items, L, at);
            const rejected = this.renderer.debug?.showCollisionBoxes ? [] : undefined;
            const made: PlaceJob = {
                run: placing(at, from, layers, this.atlas, new CollisionGrid(), this.icon, reserve, shown, this.bySource, sliced ? () => performance.now() > made.until : undefined, low, rejected), rejected,
                reloaded: new Map(this.reloaded), again: shaper => placeLabels(at, from, layers, shaper, new CollisionGrid(), this.icon, reserve, shown, this.bySource, undefined, low, rejected && (made.rejected = [])), camera, layers, glyphGen: this.atlas.resets,
                angle: -tr.turn * Math.PI / 180, fade: zooming ? ZOOMING_FADE : FADE, until: 0, cost: 0,
                waited: layers.some(L => L.type === 'symbol' && tr.zoom >= L.minzoom && waits(L, tr.zoom, low))};
            job = this.placeJob = made;
        }
        if (job) {
            const start = performance.now();
            job.until = sliced ? start + PLACE_SLICE : Infinity;
            // A placement to the end of the view whose placements alone filled the atlas since it was emptied (the camera of a
            // jump, when more of its tiles have come) keeps the glyphs of the atlas when it is full, as a later placement of
            // a view that does not fit does. When its labels start with those of the last placement, in the same order, the
            // atlas holds the glyphs that a placement from an empty atlas would draw first, at the same places, and the
            // result is the same. Otherwise the labels are placed again from an empty atlas. (Before, the atlas was always
            // emptied and filled again for the same view, which drew about twice the glyphs of the view on a first visit, #4904.)
            const f = this.filler, atlas = this.atlas;
            if (f.at !== atlas.resets) { f.camera = job.camera; f.layers = job.layers; f.at = atlas.resets; f.labels = []; }
            // (The labels of the last placement of that view come first in `placed`, in the same order and with the same text.)
            const starts = (placed: Placed[]) => f.labels.every((p, i) => placed[i]?.key === p.key && placed[i].shaped === p.shaped);
            const extend = !sliced && !atlas.keep && f.camera === job.camera && f.layers === job.layers;
            atlas.hold = sliced || extend;
            // (A placement to the end draws its glyphs when it is kept: one that `placeAgain` drops does not draw them.)
            if (!sliced) this.atlas.defer();
            let placed;
            try {
                let step;
                try { step = job.run.next(); } finally { this.atlas.hold = false; }
                placed = step.done ? step.value : undefined;
                // (Otherwise `placeAgain` below places them from an empty atlas.)
                if (extend && atlas.keep && placed && starts(placed)) this.fitted(job);
                // The glyph atlas filled up and was emptied part-way through: earlier labels now point at stale glyphs. Place
                // again, to the end; the fresh atlas only has to hold this view's text.
                if (this.atlas.resets !== job.glyphGen) placed = this.placeAgain(job);
                // (When the camera has stopped at another view while the atlas keeps the glyphs of an earlier one, the atlas is
                // filled again for this view. A placement in slices that ends there before the camera counts as stopped is
                // placed again after the stop, or the labels whose glyphs did not fit would wait until the next movement; #3919.
                // So is the atlas of the same view when its text has changed, by a new style, new data or new tiles: the atlas
                // holds the glyphs of the old text, and the new text would wait until the camera moves, #4907.)
                else if (placed && atlas.keep && (atlas.resets + '|' + job.camera !== this.fittedCamera || f.camera === job.camera && !starts(placed))) { if (!sliced) placed = this.placeAgain(job); else this.placeDirty = true; }
                // (An atlas that this placement emptied holds the glyphs of its view. A placement of another view, or of other
                // text, adds its own.)
                if (atlas.resets !== f.at) { f.camera = job.camera; f.layers = job.layers; f.at = atlas.resets; } else if (f.camera !== job.camera || f.layers !== job.layers && !(placed && starts(placed))) f.camera = '';
                if (placed && f.camera === job.camera) { f.layers = job.layers; f.labels = placed; }
            } finally { this.atlas.drawDeferred(); }
            job.cost += performance.now() - start;
            if (placed) {
                this.placeJob = null;
                // (A layer that waited is placed when the camera has stopped, also when this placement ends after the stop.)
                if (job.waited) this.placeDirty = true;
                this.placeCost = job.cost;
                this.placeAngle = job.angle;
                if (this.renderer.debug) this.renderer.debug.rejected = job.rejected;
                this.fade = job.fade;
                const keep = new Set<string>();
                // Whether the tile of the label `p` was built again (`reloaded`) and does not have the label in `labels`: those
                // before (`before`) or those of now. (The names of the labels of a tile are made once, so that many labels that move cost little.)
                const sets = new Map<unknown, Set<string>>(), name = (l: Placed['src']) => `${l.x},${l.y},${l.text}`, sources = new Map(job.reloaded.size ? this.layers.map(l => [l.id, l.source]) : []);
                const changed = (p: Placed, before: boolean) => {
                    const k = sources.get(p.layer) + '|' + p.tile.key, was = job!.reloaded.get(k)?.was, labels = before ? was : this.tiles.get(k)?.gl?.labels;
                    if (!was || !labels) return false;
                    let set = sets.get(labels);
                    if (!set) sets.set(labels, set = new Set(Object.values(labels).flatMap(list => list.map(name))));
                    return !set.has(name(p.src));
                };
                for (const p of placed) {
                    keep.add(p.key);
                    const st = this.labels.get(p.key);
                    // (Each label goes to the end of the map, so that labels are drawn in the order of this placement and
                    // not in the order in which they were first seen: that order depends on which tile came first.)
                    this.labels.delete(p.key);
                    this.labels.set(p.key, st ? (st.placed = p, st.target = 1, st) : {placed: p, opacity: this.shownBeforeReset.get(p.key) ?? (rest && this.freshTiles.has(p.tile.key) || changed(p, true) ? 1 : 0), target: 1});
                }
                this.shownBeforeReset.clear();
                // (A label of a new tile can be placed only later, when its glyphs or images have come: the tile stays new for a while.)
                for (const [key, at] of this.freshTiles) if (now - at > 500) this.freshTiles.delete(key);
                for (const [key, st] of this.labels) if (!keep.has(key)) { st.target = 0; if (changed(st.placed, false)) st.opacity = 0; }
                for (const [key, r] of job.reloaded) if (this.reloaded.get(key) === r) this.reloaded.delete(key);
            }
        }
        const labels: Placed[] = [];
        let fading = false;
        const turn = -tr.turn * Math.PI / 180 - this.placeAngle, at: [number, number, number] = [0, 0, 0], far = tr.depthRange()[1];
        // (The `text-translate` and `icon-translate` of each symbol layer in this frame, for `moveLabel`.)
        const moves = new Map<string, unknown[][]>(), movesOf = (id: string) => {
            let m = moves.get(id);
            if (!m) { const L = this.layers.find(l => l.id === id), z = tr.zoom; moves.set(id, m = L?.type === 'symbol' ? [[L.p.translate.eval(z), L.p.translateAnchor.eval(z)], [L.p.iconTranslate.eval(z), L.p.iconTranslateAnchor.eval(z)]] : []); }
            return m;
        };
        // (A label along a line is laid out again only in a frame with a new `view`: see `moveLabel`. A change of the style bumps it. With terrain the heights
        // can change without the camera, and a transition of a paint property does too, so each such frame is new.)
        const sig = `${camera},${tr.width},${tr.height},${tr.globeness},${this.placeAngle},${this.styleVersion}`;
        if (sig !== this.viewSig || this.viewLayers !== this.layers) { this.viewSig = sig; this.viewLayers = this.layers; this.viewId++; }
        const viewNo = tr.heightAt || this.transitionEnd ? undefined : this.viewId;
        for (const [key, st] of this.labels) {
            if (st.opacity !== st.target) {
                st.opacity = fadeStep(st.opacity, st.target, dt, this.fade, !this.wentIdle);
                fading ||= st.opacity !== st.target;
            }
            if (!st.opacity && !st.target) { this.labels.delete(key); continue; }
            const p = st.placed;
            // On the globe a label whose anchor has turned behind the horizon is not drawn in this frame, as MapLibre GL
            // JS does in its shaders. It keeps its state, so that it is there at once when it turns back. (Placement
            // comes every 250 ms only, and the fade takes 200 ms more: until then the label showed through the globe.) A label
            // that the placement marked `behind` (text on the ground along a line whose anchor was behind the horizon) is
            // drawn: `followLine` left out its glyphs behind the horizon (#2686).
            const lift = liftOf(tr, p.tile, p.src);
            if (globeness && !p.behind && tr.globe!.hidden(tr, (p.tile.x + p.src.x / EXTENT) / 2 ** p.tile.z, (p.tile.y + p.src.y / EXTENT) / 2 ** p.tile.z, 0, lift)) continue;
            const q = tr.projectTile(p.tile, p.src.x, p.src.y, lift, at);
            // (An anchor that is too far away or beyond the horizon is not drawn in this frame, as at a placement (#924).
            // It keeps its state, as on the globe.)
            if (tooFar(tr, q[2], far, p.stays, p.src)) continue;
            // With 3D terrain, a label behind a ridge is drawn faint, or not drawn when the ground hides it, in each frame, as
            // MapLibre GL JS does in its shaders (`calculate_visibility`). It keeps its place and its room (#4588).
            const seen = seenOf(tr, p, q[2]);
            if (seen < 0.1) continue;
            // (Nor is a label along a line whose anchor is more than 256 pixels outside the map, as in MapLibre GL JS
            // (`updateLineLabels`). Between placements a fast pan of a tilted map carries such an anchor toward the camera,
            // where its glyphs on the ground grew to cover the map for a frame, #4337.)
            if (p.line !== undefined && !(q[0] > -256 && q[0] < tr.width + 256 && q[1] > -256 && q[1] < tr.height + 256)) continue;
            let d = st.drawn!;
            if (st.drawnFrom !== p) {
                d = st.drawn = {...p, icon: p.icon && {...p.icon, gx: p.icon.gx?.slice(), gy: p.icon.gy?.slice(), frame: p.icon.frame?.slice()}, curve: p.curve?.slice(), ground: p.ground?.slice(), second: p.second?.slice(), frame: p.frame?.slice()};
                st.drawnFrom = p; st.turned = false;
            }
            d.opacity = Math.min(st.opacity, seen);
            labels.push(d);
            // (A symbol at a point that is aligned with the map turns with the map between placements, and a label along a
            // line follows its line (see `moveLabel`); otherwise they would hold the old angle and then snap, which reads as
            // rocking while the map rotates.)
            st.turned = moveLabel(tr, p, d, q[0], q[1], q[2], turn, !!st.turned, movesOf(p.layer), this.lineLists, viewNo);
            // (The drawn copy has the distance of its anchor in this frame: the edge of text on the ground widens with it, see `textQuads`.)
            d.depth = q[2];
            if (d.icon?.merc) d.icon.corners = globeness ? tr.globe!.groundCorners(tr, d, q[2], movesOf(p.layer)[d.icon.tt ? 1 : 0], GROUND) : undefined;
        }
        // Labels are drawn in the order of the layers, as in MapLibre GL JS: placement puts the top layer first, and an
        // icon of a later layer was drawn under one of an earlier layer (#2700). The sort is stable, so the labels of one
        // layer keep the order of placement (`symbol-sort-key`, `symbol-z-order`).
        if (labels.length > 1) {
            const index = new Map(this.layers.map((L, i) => [L.id, i]));
            labels.sort((a, b) => (index.get(a.layer) ?? -1) - (index.get(b.layer) ?? -1));
        }
        if (this.iconsRev !== this.iconsDone) {
            // Images often come one after another (the variants of a template, the answers to missing images). The
            // buffers are made again when no image came for a tenth of a second, and after a second at the latest.
            if (this.iconsRev !== this.iconsSeen) { this.iconsSeen = this.iconsRev; this.iconsLast = now; this.iconsSince ||= now; }
            // (Before the first `idle` the buffers do not wait: an image that a layer asked for is on the way to the first
            // complete picture, and a wait of a tenth of a second would hold up `idle` (#628). Nor do they wait when images
            // moved or went (`iconsAll`): until then each icon would show the part of the texture where its image was, #3654.)
            if (!this.wentIdle || this.iconsAll || now - this.iconsLast >= 100 || now - this.iconsSince >= 1000) {
                this.iconsDone = this.iconsRev; this.iconsSince = 0;
                // (A tile that waits for its rebuild has icons of the style before: they ask for no image, #3290.)
                for (const [key, t] of this.tiles) if (t.gl?.icons) { this.quiet = this.outdated(key, t); this.renderer.refreshIcons(t.gl, this.iconsAll); }
                this.quiet = false;
                this.iconsAll = false;
            }
        }
        // 3D terrain that has just been switched on, or a camera just sent somewhere new: until the height of the ground
        // at the center is known the camera cannot be placed, and drawing from sea level would show the wrong view and
        // then jump. Keep what is on screen for a moment instead (but not for long, in case the data never comes).
        // (The same holds while the code of 3D terrain loads, but not while its program links: see `terrainPart`.)
        // An animation is not held: its frames show the camera moving, and a hold would freeze the map for the first
        // seconds of a flight that changes the style (#3943). During the animation the center does not wait for its height
        // (the height eases to that of the destination), and the ground is drawn flat until the code of 3D terrain has loaded.
        const mx0 = tr.mx - Math.floor(tr.mx);
        const unplaced = !!terrain && !globeness && (this.centreGiven && !cameraAnimating && !this.demTile(mx0, tr.my, 30) && !this.demNone(mx0, tr.my) || !this.terrainPart && !this.terrainFailed);
        if (!unplaced) this.unplacedSince = 0; else if (!this.unplacedSince) this.unplacedSince = now;
        // A new style keeps the picture before it until its tiles on screen are built (`styleHold`, #4101).
        if (cameraAnimating || cameraChanged || !unbuilt) this.styleHold = 0;
        const hold = unplaced && !cameraAnimating && now - this.unplacedSince < 3000 || began < this.styleHold;
        // For a moment after the camera stops, a frame is drawn as for a map that moves. One more frame comes after it:
        // the frame for the map at rest (sharp images). The map is not idle before that frame.
        const settling = began - this.cameraMovedAt < 200, followed = began - this.followMovedAt < 200;
        const globeScene = globeness ? tr.globe!.scene(tr) : undefined;
        // (The tiles of the grid of `loadingGrid`: the tiles of the view of the source with the most tiles, see `drawGrid`.)
        let gridTiles: TileID[] = [];
        for (const ideal of ideals.values()) if (ideal.length > gridTiles.length) gridTiles = ideal;
        // (#1870): where each live point is now, and whether an animation asks for the next frame (see `liveFrame` in animate.ts).
        // The trails of live points (#4361) replace the items of their source, and with 3D terrain in the pictures of the ground (#4451).
        const [live, playing] = this.anim?.liveFrame.call(this, clockAt, tr, items, ground) ?? [];
        // (The icons and the text of the symbol layers of live sources join the labels: see `liveLabels`, #4357.)
        if (live) this.anim!.liveLabels.call(this, tr, live, labels);
        const sky = globeScene && this.globeName !== 'globe' ? undefined : this.style.sky;
        // The parts `sky` and `space` that this view needs and that still load. The camera of a globe sees the sky and the fog only
        // below 1000 km (1.157 radii from the center), and the fog needs a pitch above 60.
        const loads = (name: PartName, code: unknown) => !code && this.asks.get(name) === true, skyLoads = loads('sky', this.skyCode), spaceLoads = loads('space', this.spaceCode);
        if (sky && (skyLoads || spaceLoads)) {
            const low = !globeScene || globeScene.t < 1 || Math.hypot(...globeScene.cam) < 1.16, space = hasSpace(sky), shows = (low || space) && skyShows(tr, globeScene);
            this.skyWaits = skyLoads && (shows || low && tr.pitch > 60) || spaceLoads && space && shows;
        } else this.skyWaits = false;
        if (!hold) this.fenceUp();
        const behind = hold || this.renderer.render({live, anim: this.anim, tr, layers: this.layers, items, labels, gridTiles, atlas: this.atlas, clock: clockAt, icon: this.pattern, light: this.light.p, sky, moving: settling, glide: settling || followed, globe: globeScene, layerCode: this.layerCode, spaceCode: this.spaceCode, skyCode: this.skyCode, skyWaits: this.skyWaits && skyLoads,
            // (Past the time limit and still unplaced: draw the ground flat, with its draped layers, rather than raise
            // terrain around a camera in the wrong place; #2589.)
            terrain: ground ? {exaggeration: unplaced ? 0 : this.exaggeration, tiles: ground, dem: id => this.terrainCode!.demUnder.call(this, id), code: this.terrainCode!, noSkirt: this.noSkirt} : undefined});

        // (The grid of `loadingGrid` waits or fades in. The timer does not keep the map from `idle`, #4297.)
        if (!hold && this.renderer.gridNext < Infinity) this.wake(Date.now() + this.renderer.gridNext - performance.now());
        this.leapt = false;
        if (cameraChanged || animating !== this.moving || proposed || this.easeSent) {
            this.lastCamera = camera; this.easeSent = false;
            this.moving = animating;
            this.emit({type: 'camera', lng: tr.lng, lat: tr.lat, zoom: tr.zoom, bearing: tr.bearing, pitch: tr.pitch, roll: tr.roll, elevation: tr.elevation, exaggeration: this.exaggeration, dem: terrain ? this.demZoom(this.style.sources[terrain.source]) : 0, groundRange: tr.groundRange, padding: tr.padding, moving: animating, wheel: this.wheel && this.wheel.doneAt === undefined ? this.wheel.target : undefined, follow: this.followOnly || undefined, tiles: complete && dataSeq === Infinity && !this.spritePending && !this.skyWaits && !this.atlas.loading, seq: this.seq, at: Date.now() - performance.now() + (frozen ?? now),
                grab: this.grab ? [this.grab.lng, this.grab.lat, this.grab.seq] : undefined});
        }
        // (Not at `idle`, which an animation can keep away; and after 10 s in any case, so that no image stays for good.)
        if (this.oldImages.size && (complete && !hold && !behind && !fading && !this.placeDirty && !this.placeJob && this.iconsRev === this.iconsDone && !this.renderer.iconsBehind || performance.now() - this.oldSince >= 1e4)) {
            this.dropOld();
            // (A layer of the new style can name one of them: the page is asked for it before the map is idle.)
            for (const name of this.usedImages(frameNo, true)) this.icon(name);
        }
        const labelWork = fading || this.placeDirty || !!this.placeJob;
        // (A map that only waits for elevation tiles is not idle, and it draws no frame for the wait: each tile that arrives or
        // fails asks for one. With a frame in each animation frame, software WebGL can leave the tile workers no time, #5703.)
        const demWaits = !!terrain && this.demLoading;
        const late = labelWork && !this.followOnly || this.iconsRev !== this.iconsDone || behind || this.renderer.iconsBehind || !!terrain && (this.meshBehind || !this.terrainCode && !!this.terrainPart) || centreWaits && !demWaits;
        const work = late || clockAt < this.transitionEnd;
        const draws = work || animating && !this.followOnly && !this.holding, busy = draws || this.holding || demWaits;
        // (The first `idle` that reaches the page does not wait for the camera to settle: MapLibre GL JS fires `load` and `idle` while the page moves the camera in each frame, #4477. In a worker a jump of the page can come before the task of `send` and cancel it: the next frame sends it, #4543.)
        const has = complete && !this.spritePending && !this.skyWaits && !this.contourWait && !this.atlas.loading, settledDraw = has && !busy && (!settling || !this.idleSent), idle = settledDraw && dataSeq === Infinity;
        const whole = has && !late && !this.holding && !demWaits && dataSeq === Infinity
            // (Not the frame in which the map switched to the globe: it still drew the flat map. Nor one without the first picture of a canvas or video source.)
            && tr.globeness === globeness && !this.layers.some(l => l.visible && this.style.sources[l.source!]?.coordinates && !this.style.sources[l.source!].url && !this.pictures.get(l.source!)?.gl);
        // (The frame for the map at rest comes when the 200 ms are over, not 200 ms after this frame.)
        if (settling && !draws) setTimeout(() => this.repaint(), 200 - (began - this.cameraMovedAt));
        // (Also after a follow: its frames keep the map idle, so the timer is not one for each frame.)
        if (followed && !settling && !this.followRest) this.followRest = setTimeout(() => { this.followRest = undefined; this.repaint(); }, 200 - (began - this.followMovedAt));
        if (this.contourWait) { this.contourWait = false; setTimeout(() => this.repaint(), CONTOUR_WAIT + 20); }
        // (A context can be lost with no event. Nothing was drawn then, and the page must not take this for a frame.)
        // The page always gets a `frame` event for the first frame that an engine has drawn to its end: a new engine that
        // sends none cannot draw (see `watch` in map.ts). The event comes after the drawing, because the drawing can fail,
        // and not while the context is lost, because a context can be lost with no event.
        // A frame of the hold of 3D terrain or of a new style (`hold`) draws nothing and keeps the old picture: as in MapLibre GL JS, `render`
        // comes only for a frame that was drawn (#3946). The map is busy during the hold, so it is not idle either.
        if (!this.renderer.gl.isContextLost()) {
            if (!hold && (this.reportFrames || !this.drew)) { this.drew = true; this.emit({type: 'frame', seq: this.seq, whole}); }
            // (The answer to `ping`: this worker still takes messages and still draws. An answer from the hold before the
            // first frame says so, and the watch of the page then waits longer for that frame; #4836.)
            this.pong(hold && !this.drew);
            // (The bitmap is copied when `convertToBlob` is called, before the drawing buffer goes to the page and is cleared.
            // WebKit gives blank pixels for the canvas of the page whose control went to a worker; #965.)
            // (In Chromium the call waits until the GPU has done the work queued before, also that of other canvases, and the worker takes no
            // message meanwhile. The page knows from `waiting` that the worker is not lost, #5797.)
            if (typeof document === 'undefined') {
                const shots = this.shots.splice(0);
                if (shots[0]) this.waiting?.(true);
                for (const c of shots) (this.canvas as OffscreenCanvas).convertToBlob({type: c.mime, quality: c.quality})
                    .then(value => this.emit({type: 'result', id: c.id, value}), err => this.emit({type: 'result', id: c.id, error: '[map-jr-gl] E44 toBlob(): the browser could not encode the image as ' + c.mime + '. ' + err}));
                if (shots[0]) this.waiting?.(false);
            }
        }
        // In a worker, the frame of the `OffscreenCanvas` goes to the page at the end of this task, so `idle` goes in a task
        // after it (#555), or from the next frame that the engine asks for before that task. It does not wait for the next
        // animation frame of the worker: those frames can come 100 to 1,500 ms late (WebGL in software on a loaded machine),
        // and a timer of 100 ms then sent `idle` about 100 ms after the frame (#3901). (Nor does it ask for an animation
        // frame: in WebKit, one that waits runs before the message of the page that came in the same frame, and about one
        // frame in six was lost while the page called `triggerRepaint()` in each of its frames; #3172.)
        // (A listener has moved the camera: this frame is of the view before, and its `idle` would carry the number of the
        // new command, so the page would take it for the new view, #5297. The first `idle` still goes, as `load` must come
        // while the page jumps in each frame, #4477; another one follows for the new view.)
        const moved = this.cameraCalls !== calls;
        if (idle && !this.wasIdle && !(moved && this.idleSent)) {
            for (const name of this.oldVariants.splice(0)) if (name.includes(VARIANT) && !Object.hasOwn(this.slots, name.split(VARIANT)[0])) this.dropImage(name);
            // The fallback fonts of the scripts on the map are looked up for every font of the labels, at every zoom, before a
            // zoom needs them, in tasks after `idle` and only while the map stays idle (#4532).
            setTimeout(() => {
                if (!this.wasIdle) return;
                if (this.scriptFonts?.[0] !== this.layers) this.scriptFonts = [this.layers, this.layers.flatMap(l => {
                    if (l.type !== 'symbol' || !l.visible || l.p.font.dd) return [];
                    const fonts = [];
                    for (let z = Math.max(0, Math.floor(l.minzoom)); z < Math.min(24, l.maxzoom); z++) if (l.p.field.dd || l.p.field.eval(z) !== '') fonts.push(l.p.font.eval(z));
                    return fonts;
                })];
                this.atlas.warmScripts(this.scriptFonts[1], () => this.wasIdle && !this.lost);
            });
            // (The pictures of the ground out of view are for a movement that comes back: a map at rest for 10 s gives their memory back, #5140.)
            clearTimeout(this.restTimer);
            if (this.terrainCode) this.restTimer = setTimeout(() => { if (this.wasIdle && !this.lost) this.terrainCode!.freeUnseen.call(this.renderer); }, 10000);
            if (typeof document !== 'undefined' && !this.inResize) { this.idleSent = true; this.rest = !moved; this.emit({type: 'idle', seq: this.seq}); }
            else this.idleSoon();
        }
        // (The page sets data in each frame before `load`: the tiles are never those of the newest data. The page decides whether this picture is enough, #5698.)
        if (settledDraw && !idle && !this.inResize) {
            const send = () => { if (!this.lost && this.dataOwed) this.emit({type: 'idle', seq: dataSeq, part: true}); };
            if (typeof document !== 'undefined') send(); else setTimeout(send);
        }
        // (`busy` first: the two extra frames below run no `render()` of images, and a busy frame must; #2279.)
        // (A frame that drew an image of the page for the first time is followed by one that calls its `render()`, which can
        // animate it: the event before a frame names the images of the frame before; #2784.)
        if (draws || playing || labelWork || this.preFrames && this.usedImages(frameNo).some(n => !this.preImages.includes(n))) this.repaint();
        // (One more frame after the first `idle`: it requests the overview tiles.)
        // (After the first `idle`, the code of the queries starts to load here and in the tile workers, so that it does not
        // delay the first picture; #2342.)
        if (idle && !this.wentIdle) { this.wentIdle = true; this.extraFrame(); this.needQueries().catch(() => {}); }
        // WebKit does not always show the one frame that a map draws after a pause (#429): the page keeps the old picture,
        // with no error and no lost context. A frame that comes after a pause is therefore followed by one more frame.
        // (That one more frame asks for no other: where frames come more than 100 ms apart, a slow device or WebGL in
        // software, each would ask for the next, and a map at rest would draw without end; #971.)
        // (Chromium and Firefox show each frame: there the second one doubled the frames of a slow drag that sets data, #5384.)
        if (REPEATS && began - this.lastFrameAt > 100 && !skipPre) this.extraFrame();
        this.lastFrameAt = began;
        this.wasIdle = idle && !moved;
        const st = this.stats, end = performance.now();
        // (The code of the queries also starts to load after the second frame, so that the first query of a busy main thread does not wait for the three requests in a row; #2342.)
        if (++st.frames === 2 && !this.partsSent.has('query')) this.needQueries().catch(() => {});
        st.cpu += this.took = end - began;
        if (!st.since) st.since = began;
        else if (end - st.since >= 1000) {
            this.emit({type: 'stats', fps: st.frames / ((end - st.since) / 1000), frameMs: st.cpu / st.frames, labels: labels.length});
            this.stats = {since: end, frames: 0, cpu: 0};
        }
        // After a pause the next burst of frames starts a fresh measurement instead of averaging in the idle time.
        if (!busy && !playing) this.stats.since = 0;
    }

    /**
     * The box of an icon of a symbol layer around the point of its feature, in pixels: left, top, right and bottom.
     * `w` and `h` are the size of the image, `turn` is `icon-rotate` in radians, and `pad` is `icon-padding`, which is
     * added before the box is turned. `east` is the `eastAngle` at the point. (The same rules as for an icon that is placed with the labels: see `placeLabels`.)
     */
    private iconBox(L: CompiledLayer, w: number, h: number, size: number, turn: number, pad: number | readonly number[], f?: Feature, move = screenTranslate(L.p.iconTranslate.eval(this.tr.zoom), L.p.iconTranslateAnchor.eval(this.tr.zoom), this.tr.bearing), tr = this.tr, east = -tr.turn * Math.PI / 180) {
        const z = tr.zoom, anchor = L.p.iconAnchor.eval(z, f) as string, offset = L.p.iconOffset.eval(z, f) as number[];
        const angle = (L.p.iconAlign.eval(z, f) === 'map' ? east : 0) + turn, c = Math.cos(angle), s = Math.sin(angle);
        // (`icon-offset` and the shift of `icon-anchor` turn with the icon; `icon-translate` does not.)
        const ox = (offset[0] + (anchor.includes('left') ? 0.5 : anchor.includes('right') ? -0.5 : 0) * w) * size, oy = (offset[1] + (anchor.includes('top') ? 0.5 : anchor.includes('bottom') ? -0.5 : 0) * h) * size;
        // (As in placement, `text-rotation-alignment` decides whether the box is turned by the bearing; #2037.)
        const bt = L.p.placement.eval(z, f) === 'point' && L.p.textAlign.eval(z, f) === 'map' && (!tr.pitch || L.p.textPitch.eval(z, f) === 'viewport') ? east : 0;
        return boxAround(ox * c - oy * s + move[0], ox * s + oy * c + move[1], w * size, h * size, turn + bt, pad, bt);
    }

    /**
     * `icon-translate` as an offset on the screen from the point (ax, ay) at Mercator x, y (0 to 1). The point is moved
     * in tile units and projected again, as the GPU draws it (see `drawIcons`).
     */
    private iconMove(L: CompiledLayer, x: number, y: number, ax: number, ay: number, tr = this.tr): [number, number] {
        const t = L.p.iconTranslate.eval(tr.zoom), a = L.p.iconTranslateAnchor.eval(tr.zoom);
        const [mx, my] = mapTranslate(t, a, tr.bearing), ws = tr.worldSize;
        if (!mx && !my) return [0, 0];
        const [px, py] = tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, (x + mx / ws) * EXTENT, (y + my / ws) * EXTENT);
        return [px - ax, py - ay];
    }

    /** The reach of the icons of each symbol layer, which a query keeps while the view and the tiles stay (see `iconReach` in engine-query.ts). */
    private reaches = new Map<string, {at: string; reach: [number, number, number, number] | null}>();

    /**
     * Marks the raster tiles of the view that arrived less than `fade` ms ago, as MapLibre GL JS 6.17 does with
     * `raster-fade-duration`: a tile with a loaded parent or loaded children fades in over them (they are drawn below it
     * with `under`), and a tile at the edge of the view with none fades in over nothing. Another tile shows at once.
     */
    private fadeIn(tr: Transform, source: string, ideal: TileID[], list: RenderItem<GLTile>[], get: (k: string) => GLTile | undefined, fade: number) {
        const keys = new Set(ideal.map(id => id.key)), now = this.clock(), out: RenderItem<GLTile>[] = [];
        // The edge: the tiles in the first or last row or column of the view, measured at the deepest level (MapLibre's getEdgeTiles).
        const z = Math.max(...ideal.map(id => id.z)), at = (id: TileID) => [(id.x + id.w * 2 ** id.z) * 2 ** (z - id.z), id.y * 2 ** (z - id.z)];
        const xs = ideal.map(id => at(id)[0]), ys = ideal.map(id => at(id)[1]);
        const edge = (id: TileID) => { const [x, y] = at(id); return x === Math.min(...xs) || x === Math.max(...xs) || y === Math.min(...ys) || y === Math.max(...ys); };
        for (const it of list) {
            const t = keys.has(it.id.key) && it.clip === FULL_CLIP ? this.tiles.get(source + '|' + it.id.key) : undefined;
            if (t?.at && now - t.at < fade) {
                const below = renderItems(tr, [it.id], k => k === it.id.key ? undefined : get(k));
                if (below.length || edge(it.id)) {
                    for (const b of below) { b.under = true; out.push(b); }
                    it.born = t.at;
                }
            }
            out.push(it);
        }
        return out;
    }

    /**
     * Gives the icons of the symbol layer `L` that the tiles have in buffers, and that labels avoid (see `IconBatch`), their
     * space in `grid`. They are always shown, and they take their space in the order of MapLibre GL JS, as an icon that is
     * placed: after the labels of the layers above, tile by tile, and in a tile in the order of the features, or from the
     * bottom of the screen up with `symbol-z-order` `viewport-y`. The result gives their space to the icons before the label
     * `l` of the tile `it`, or to all that are left (#5719).
     */
    private reserve(grid: CollisionGrid, items: Map<string, RenderItem<GLTile>[]>, L: CompiledLayer, tr: Transform) {
        const list = (items.get(L.source!) ?? []).filter(it => it.tile.icons?.[L.id]?.src.avoid).sort(tileOrder);
        if (!list.length) return;
        const zoom = tr.zoom, byY = L.p.zOrder.eval(zoom) === 'viewport-y', sin = Math.sin(-tr.turn * Math.PI / 180), cos = Math.cos(-tr.turn * Math.PI / 180);
        // (The place in the order: with `viewport-y` the turned y, as in `placing`, and then the place in the tile.)
        const place = (x: number, y: number, i: number) => byY ? i - Math.round(sin * x + cos * y) * 2 ** 21 : i;
        const steps = list.map(it => {
            const b = it.tile.icons![L.id].src, n = b.name.length;
            let i = 0, order: Float64Array | undefined, put: ((i: number) => void) | undefined;
            return (l?: LabelSrc) => {
                if (i === n) return;
                put ??= this.reserveIcon(grid, it, b, L, tr);
                // (Without labels of the layer in the tile, the order of its icons makes no difference.)
                if (byY && l) order ??= Float64Array.from({length: n}, (_, k) => place(b.pos[k * 2], b.pos[k * 2 + 1], k)).sort();
                for (const end = l ? place(l.x, l.y, l.after ?? 0) : Infinity; i < n && (order ? order[i] : i) < end; i++) put(order ? order[i] - Math.floor(order[i] / 2 ** 21) * 2 ** 21 : i);
            };
        });
        let at = 0;
        return (it?: RenderItem<GLTile>, l?: LabelSrc) => {
            // (A tile without such icons: those of the tiles before it take their space.)
            while (at < list.length && list[at] !== it && (!it || tileOrder(list[at], it) <= 0)) steps[at++]();
            if (l && list[at] === it) steps[at]?.(l);
        };
    }

    /** Gives an icon of the buffers `b` of the tile `it` its space in `grid` (see `reserve`). */
    private reserveIcon(grid: CollisionGrid, it: RenderItem<GLTile>, b: IconBatch, L: CompiledLayer, tr: Transform) {
        const zoom = tr.zoom, far = tr.depthRange()[1], key = L.source + '|' + it.id.key, old = this.tiles.get(key), images = b.names.map(n => { this.quiet = !old || this.outdated(key, old); try { return this.icon(n); } finally { this.quiet = false; } }), t = sizeT(L.p.iconSize, it.tile.z ?? it.id.z, zoom), pad = L.p.iconPadding.eval(zoom), fixed = plain(L.p.iconSize, zoom, 1), turn = plain(L.p.iconRotate, zoom, 0) * Math.PI / 180;
        return (i: number) => {
            const m = images[b.name[i]], x = b.pos[i * 2], y = b.pos[i * 2 + 1];
            if (!m || x < it.clip[0] || y < it.clip[1] || x >= it.clip[2] || y >= it.clip[3]) return;
            const [ax, ay, depth] = tr.projectTile(it.id, x, y);
            // (As in `placing`: an anchor up to 300 pixels outside the view, in front of the horizon, not too far away on a tilted map,
            // and a box that reaches into the view grown by 100 pixels.)
            if (ax < -300 || ay < -300 || ax > tr.width + 300 || ay > tr.height + 300) return;
            const w = 2 ** it.id.z;
            if (tooFar(tr, depth, far) || tr.globeness && tr.globe!.hidden(tr, (it.id.x + x / EXTENT) / w, (it.id.y + y / EXTENT) / w)) return;
            const k = perspective(tr, depth), size = (b.size ? b.size[i * 2] + (b.size[i * 2 + 1] - b.size[i * 2]) * t : fixed) * k * tr.symbolScale;
            // (`icon-padding` is added before the box is turned, as for a placed icon (#1734). The box and its padding have
            // the perspective ratio (#2592), also where the drawn icon has none (`L.fixedSize`), as in placement and in
            // MapLibre GL JS (#2168).)
            const [x0, y0, x1, y1] = this.iconBox(L, m.width / m.pixelRatio, m.height / m.pixelRatio, size, b.rotate ? b.rotate[i] : turn, padBy(pad, k), undefined, this.iconMove(L, (it.id.x + it.id.w * 2 ** it.id.z + x / EXTENT) / 2 ** it.id.z, (it.id.y + y / EXTENT) / 2 ** it.id.z, ax, ay, tr), tr, eastAngle(tr, it.id, x, y));
            if (ax + x1 >= -100 && ax + x0 < tr.width + 100 && ay + y1 >= -100 && ay + y0 < tr.height + 100) grid.insert(ax + x0, ay + y0, ax + x1, ay + y1, 0, true);
        };
    }
}
