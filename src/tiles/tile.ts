import * as earcutModule from 'earcut';
// (The type is written out: the declarations of the package would otherwise import earcut, which an app does not have, #5347.)
const earcut: (data: ArrayLike<number>, holes?: ArrayLike<number> | null, dimensions?: number) => number[] = earcutModule.default;
// The steps that the last call of the patched earcut left over (patches/earcut.patch); the types of earcut do not have it.
const stepsLeft = (earcutModule as unknown as {stepsLeft: () => number}).stepsLeft;

export {earcut, stepsLeft};
import {EXTENT, GEOJSON_LAYER} from '../geo/geo.ts';
import {places, type ValueIndex} from './value-index.ts';
import {decodeVectorTile} from './mvt.ts';
import type {CompiledLayer} from '../style/style.ts';
import {geo, warnOnce, type Feature, type MapStates, type Prop, type RGBA} from '../style/expr.ts';
import {labelShape} from '../labels/label-shape.ts';
import {symbolSrc} from '../labels/symbol-src.ts';

/**
 * Renderer-neutral tile geometry: flat rings in tile units plus per-feature paint values.
 * The SVG backend turns this straight into paths; `tessellate` turns it into GPU buffers.
 */
export interface Geom {
    /** In tile units, or in halves of a tile unit when `half` is set (lines and buildings, see `tessellateLine` and `tessellateExtrusion`). */
    coords: Int16Array | Float32Array;
    /** The coordinates are halves of a tile unit (the batches of lines and of buildings), clamped to int16. */
    half?: boolean;
    /** Cumulative point count at the end of each ring. */
    ringEnds: Uint32Array;
    /** Cumulative ring count at the end of each feature. */
    featEnds: Uint32Array;
    /** Lines and circles of a source with `heightMode`: the height of each point in meters (see `TileFeature.heights`). */
    heights?: Float32Array;
}
export interface Batch {
    type: 'fill' | 'line' | 'circle';
    geom: Geom;
    /** The `circle-sort-key` of each feature, when it depends on the feature: the circles of all tiles are drawn in its order (#5497). */
    keys?: Float64Array;
    /** Per-feature straight-alpha RGBA, present only when color or opacity is data-driven. */
    color?: Uint8Array;
    /**
     * `color` at the next zoom, present only when it changes (a color or opacity that reads the zoom and the feature):
     * the shader mixes the two by `u_ct`, as the `CompositeExpressionBinder` of MapLibre GL JS does.
     */
    color1?: Uint8Array;
    /**
     * Fills: `fill-opacity` of each feature, one byte (0 to 255), present only when the layer has a `fill-pattern` and
     * `fill-color` or `fill-opacity` is data-driven. `color` carries the alpha of the color times the opacity, which an
     * image that is a distance field needs; any other image takes the opacity alone, as in MapLibre GL JS.
     * Lines: four bytes (0, `line-opacity` at the zoom of the tile and at the next, 0), present only when `line-color` is
     * data-driven and `line-pattern` depends on the zoom alone: an image takes the opacity, and a line without one `color`.
     */
    opacity?: Uint8Array;
    width?: Float32Array;
    radius?: Float32Array;
    /** The width or radius one zoom level further in, present when it is different: the size then changes smoothly with zoom. */
    width1?: Float32Array;
    radius1?: Float32Array;
    /** `line-offset` for each feature (pixels), present only when it is data-driven. */
    offset?: Float32Array;
    /** Circles: straight-alpha RGBA of `circle-stroke-color` times `circle-stroke-opacity` for each feature, present only when one of them is data-driven. */
    stroke?: Uint8Array;
    /**
     * Circles: `circle-stroke-width` and `circle-blur` for each feature, present only when one of them is data-driven (0 for
     * the one that is not). Heatmaps: `heatmap-radius` and its change to the next zoom, present only when it is data-driven.
     */
    sb?: Float32Array;
    /**
     * Numbers of each feature that only some layers need, present when one of them is not 0 for some feature. For a line:
     * `line-blur` and `line-gap-width` in pixels (bits 1 and 2 of `featMask`), and how much `line-offset`, `line-blur`
     * and `line-gap-width` change from the zoom of the tile to the next (bits 4, 8 and 16). For a circle: how much
     * `circle-stroke-width` and `circle-blur` change to the next zoom (bits 1 and 2). Each feature has one number for
     * each bit of `featMask`, in the order of the bits, so that a property that is not needed takes no memory. The
     * shader adds `u_zt` times a change, as `width1` does for `line-width`, and a number that is not here reads 0.
     */
    feat?: Float32Array;
    /** See `feat`. */
    featMask?: number;
    /** Circles: `stroke` at the next zoom, present only when it changes; the shader mixes the two by `u_zt`. */
    stroke1?: Uint8Array;
    /** Lines whose `line-width`, `line-gap-width` or `line-offset` depends on the feature: the largest of each in pixels (the offset without its sign), for the choice of tiles of a query (`QuerySet.most`). */
    most?: number[];
    /** Lines with a gradient: for each feature, how far along the whole line it starts and ends (0 to 1). */
    progress?: Float32Array;
    /** With `progress`: `TileFeature.ahead` of each feature, where its dashes start. */
    ahead?: Float32Array;
    /**
     * Lines: 1 for each feature that is a polygon, whose rings are closed (see `tessellateLine`). Fills and building
     * extrusions: 1 for each feature that is a line. (A building has walls and no roof there, as in MapLibre GL JS.) Present when a feature has 1.
     */
    closed?: Uint8Array;
    cap?: string;
    /** Lines whose `line-cap` depends on the feature: the cap of each feature, as its index in `LINE_CAPS`. */
    caps?: Uint8Array;
    join?: string;
    /** Lines whose `line-join` depends on the feature: the join of each feature, as its index in `LINE_JOINS`. */
    joins?: Uint8Array;
    /** `line-miter-limit` and `line-round-limit`: the longest miter (in line widths) drawn as a miter or kept sharp instead of rounded. */
    miterLimit?: number;
    roundLimit?: number;
    /** Lines: how far from a sharp corner (tile units) each segment gets one more pair of vertices (see `tessellateLine`). */
    sharp?: number;
    /** Lines with dashes, a gradient or an image: the vertices keep their distance along the line (see `LINE_THIN`). */
    dist?: boolean;
    /** Lines with dashes and a `line-offset`: each vertex has its `gain`. */
    moved?: boolean;
    /** Lines of a tile that is shown deeper than its zoom: into how many tiles a side MapLibre GL JS cuts it (see `slices`). */
    slices?: number;
    /**
     * The parts of the lines of live points (`live.trail`, src/engine/animate.ts, #4361): for each feature, the distance of its
     * dashes at its start (tile units), and 1 for its start and its end where it meets the next part and has no cap.
     */
    trail?: number[];
    /** Fill layers with an explicit outline color. */
    outline?: boolean;
    /** Fill layers whose outline color depends on the feature (`fill-outline-color`, or `fill-opacity` with an outline color): the outline color of each feature, with its opacity. */
    edge?: Uint8Array;
    /** `edge` at the next zoom, present only when it changes (an outline color or opacity that reads the zoom and the feature): see `color1`. */
    edge1?: Uint8Array;
    /** False when the style turns edge smoothing off for a fill layer. */
    antialias?: boolean;
    /** Building extrusions: per-feature top and bottom heights in meters. */
    height?: Float32Array;
    base?: Float32Array;
    /** The height and the base are the same for the whole layer: the page draws them at the zoom of the map, so that they transition (#972). The batch has height 1 and base 0. */
    lift?: boolean;
    /** The order of the triangles shows in the picture (a sort key, or an image along a line), so `cellsOf` keeps it. */
    ordered?: boolean;
    /** Building extrusions with fill-extrusion-pattern: the walls carry the distance along their ring, for the image. */
    ed?: boolean;
    /** Building extrusions with fill-extrusion-rounded-corner-distance: the light blends across the walls of a corner. */
    smooth?: boolean;
    /** Building extrusions whose fill-extrusion-roof-color depends on the feature: the roof color of each feature, multiplied by its alpha. */
    roof?: Uint8Array;
    /** Building extrusions with fill-extrusion-roof-shape: the shape of each feature (an index of `ROOF_SHAPES` of
     * roof-shapes.ts), fill-extrusion-roof-direction (below 0 when not set), fill-extrusion-roof-height (see `buildTile`),
     * and the units of the tile in a meter. */
    shape?: Uint8Array; dir?: Float32Array; rh?: Float32Array; upm?: number;
    /** With `shape`: `outline` of each feature (see `TileFeature`). */
    hulls?: (TileFeature['outline'])[];
    /**
     * A pattern with a value for each feature: the images of the batch, at most `MAX_IMAGES`, and the place in `pats` of
     * the image of each feature (`pi`). The page has the place of each image in its texture in a table of uniforms, so one
     * draw call draws every image of the batch, as the image positions in the vertices of MapLibre GL JS do (#2044).
     */
    pats?: string[]; pi?: Uint8Array;
    /** A `line-dasharray` with a value for each feature: the dasharray of the features of this batch (see `patternKey`; empty for a solid line). */
    dash?: number[];
    /** With `dash`: the dashes of this batch have round ends, by the `line-cap` of its features. */
    round?: boolean;
    /** The points of a heatmap layer. */
    heat?: boolean;
}
/**
 * The key of the `k`th batch of a layer, when its line-dasharray has a value for each feature (one batch for each
 * dasharray), or when its pattern has a value for each feature and a tile has more than `MAX_IMAGES` images of it.
 */
export const patternKey = (id: string, k: number) => k ? id + '\0' + k : id;
/** The most batches of one dasharray after another that a line layer with a sort key and a dasharray for each feature has in a tile (#1445). */
export const MAX_RUNS = 64;
/** The most images of one batch of a pattern with a value for each feature: the size of the table of the shaders (`u_pr` of gl.ts). */
export const MAX_IMAGES = 32;
/** The feature of a label whose layer has a filter that reads the camera. */
export interface CameraFeature extends Feature { /** For `within` and `distance`: the points of the feature in tile units, and the end of each ring in points (data, because a label travels between threads). */ rings?: {coords: number[]; ends: number[]} }
export interface LabelSrc {
    x: number; y: number; text: string;
    /** The place of the feature in the layer of its tile, as `queryTile` counts it: a query finds the label's feature by it. A line made of several lines that meet (a road that comes in parts) belongs to the first of them that the tile has. */
    at: number;
    /** `symbol-sort-key`, when the layer has one. */
    key?: number;
    /** At a point: how many icons of the layer in the buffers of the tile (see `IconBatch`) are of the features before this one. They take their space first (#5719). */
    after?: number;
    /** The feature, when the filter of the layer reads the camera (`CompiledLayer.camera`): the placement evaluates the filter with it. */
    feat?: CameraFeature;
    /** `symbol-height-offset` at a point, in meters, when it is not 0, and `symbol-height-anchor` `absolute`: the anchor is
     * that high above the ground, or above sea level (see `liftOf` of placement.ts). */
    lift?: number; liftAbs?: boolean;
    /** Set by the placement of a point label whose anchor is outside the view: how far its text can reach from the anchor
     * across and down, in ems of the text size, and the `measures` of the shaper that shaped it (see `placeLabels`). */
    reach?: [number, number, number | undefined];
    /** Direction of the line at the anchor in tile space (radians), or null for point labels. */
    angle: number | null;
    /** Length of the line the label sits on, in tile units. */
    len: number;
    /** For text that follows a line: the nearby stretch of line as flat tile coordinates, and which of its points is the anchor. */
    path?: number[];
    pathIndex?: number;
    /** For text that faces the screen: `path` is the whole line, which the labels of the line share, with this anchor of the label before the point `pathIndex` (see `stretchOf` of placement.ts). */
    spot?: [number, number];
    /** `path` divided as on the globe, for the zoom of its tile, and the index of the anchor in it (see `globePath` of placement.ts). */
    globePath?: [number[], number];
    /** `symbol-placement: line`, and `line-center` with text: the whole line in tile units. The map finds the anchors
     * along it when it places the labels (see `lineLabels`), where the width of the text and of the icon is known; `x`
     * and `y` are its first point. */
    line?: number[];
    /** With `line`: the label is `line-center`, with one anchor at the middle of the line where the label fits. */
    center?: boolean;
    /** With `line`: `symbol-spacing` in tile units, tile units per pixel, the over-scaling of the tile, the stretch of line kept for curved text, and the zoom of the tile. */
    lineSpacing?: number; tpr?: number; ov?: number; window?: number; tz?: number;
    /** With `line`: `text-size` at zoom 18. MapLibre GL JS measures the label at this size to lay out its anchors
     * (`textMaxSize`), whatever the zoom of the tile, and so does `lineLabels` (#2544). */
    sizeMax?: number;
    /** With `line`: the tile is of a vector source, which MapLibre GL JS cuts into slices when it is over-zoomed (see `slices`). A GeoJSON tile is not cut. */
    cut?: boolean;
    size0: number; size1: number; color: RGBA; halo: RGBA; haloWidth: number; haloBlur: number;
    /** `text-opacity` when it has a value for each feature, else 1. It is in `color` and `halo` too; the page multiplies a color of the layer by it. */
    op: number;
    /** How the lines of a multi-line label align with each other: -1 left, 0 center, 1 right. */
    justify: number;
    /** `text-rotate`, in radians clockwise. */
    rotate: number;
    /** Line height in ems, and a fixed shift on screen in pixels. */
    lineHeight: number;
    font: string; maxWidth: number; spacing: number; offset: [number, number]; anchor: string; padding: number; overlap: Overlap;
    /** Text stays upright instead of following the line it is placed on (e.g. road shields). */
    upright: boolean;
    /** The text lies flat on the ground of a tilted map (`text-pitch-alignment`). */
    flat: boolean;
    /** `text-keep-upright`: text along a line turns over when it would read upside down. */
    keepUpright: boolean;
    textOptional: boolean; ignore: boolean; varAnchor: string[] | null; radial: number;
    /** `text-writing-mode` at a point, when it has `vertical`: the writing modes to try in turn, 1 for vertical and 0 for horizontal. */
    writing?: number[];
    /** `text-variable-anchor-offset`: anchors to try in turn, each with its own offset in ems. */
    varOffset: (string | [number, number])[] | null;
    /** Text along a line: the most that the line may turn within 3/5 em under the text, in degrees (`text-max-angle`). */
    maxAngle: number;
    /** `text-justify: auto`: lines align towards whichever anchor the label ends up with. */
    justifyAuto: boolean;
    icon?: {
        name: string; size: number; /** Size at the next zoom level, to interpolate towards. */ size1: number; offset: [number, number]; rotate: number; fit: string; fitPad: [number, number, number, number];
        opacity: number; anchor: string; color: RGBA; /** Distance-field icons: an outline in this color, this many pixels wide, blurred over this many pixels. */ halo: RGBA; haloWidth: number; haloBlur: number; ignore: boolean; /** `icon-padding`: top, right, bottom, left. */ padding: [number, number, number, number];
        overlap: Overlap; optional: boolean; upright: boolean; /** `icon-pitch-alignment` */ flat: boolean; /** `icon-keep-upright` */ keepUpright: boolean;
        /** The feature is a line or a polygon: its icon is placed among the labels, so that a query finds it on its box (#3509). */
        area?: boolean;
    };
}
/**
 * The icons of a symbol layer that are always shown: no text, at a point, with `icon-allow-overlap`. They need no
 * place among the labels, so the GPU has them in a buffer of the tile, and a frame costs the same for ten of them and
 * for 100,000.
 */
export interface IconBatch {
    /** The names of the images, each one time. */
    names: string[];
    /** For each icon: the index of its image in `names`. */
    name: Uint32Array;
    /** For each icon: x and y in tile units. */
    pos: Float32Array;
    /** Present when the property has a value for each feature: `icon-rotate` in radians; `icon-size` at the zoom of the tile and at the next; `icon-opacity`. */
    rotate?: Float32Array; size?: Float32Array; alpha?: Float32Array;
    /** Labels keep away from these icons (`icon-ignore-placement` is not set): the map gives each one its space when it places the labels. */
    avoid?: boolean;
    /** Present when a feature has several icons (a MultiPoint): for each icon, the index of the icon that takes its place when the icons of each feature are in reverse order (see `indexIcons`). */
    mirror?: Uint32Array;
}
/**
 * `z`: the zoom that the sizes of the tile were found at, when it is not the zoom of the tile (see `buildTile`).
 * `layers`, `labels` and `icons` are found by the id of the layer, which a style gives: their objects have no prototype,
 * so that "__proto__" or "constructor" is an id like any other (#3577).
 */
export interface TileIR { layers: Record<string, Batch>; labels: Record<string, LabelSrc[]>; icons?: Record<string, IconBatch>; z?: number; /** A build of the layers that read feature state (`TileRequest.state`) for a tile that has none of the changed features: nothing was built. */ same?: boolean; /** When the fetched tile is out of date, and its `ETag` (see `TileFetchState`). */ expires?: number; etag?: string; /** A reload of the tile with the `ETag` that `TileRequest.etag` names: nothing was built, and the built tile stays (#2238). */ unchanged?: true; /** The server has no tile (404, or none in a PMTiles archive): a `sparse` source shows an ancestor in its place (#2761). */ empty?: true; /** The tile is of a vector source, which MapLibre GL JS cuts into slices when it is over-zoomed (see `slices`). A GeoJSON tile is not cut (#4639). */ cut?: true }

export type GLBatch = {/** See `Batch.pats` and `Batch.dash`. */ pats?: string[]; /** See `Batch.pi`, for each vertex (fills, lines and extrusions). */ pi?: Uint8Array; dash?: number[]; /** See `Batch.round`. */ round?: boolean; /** See `cellsOf`. */ cells?: Float32Array; /** See `Batch.color1`, for each vertex. */ color1?: Uint8Array} & (
    | {type: 'fill'; /** A fill that was cut for the globe: how many indices end at the sides of the tile. The rest is the strip past them (see `cutFill`). */ grid?: number; /** Whole tile units, or floats where a GeoJSON polygon has halves of a unit. */ pos: Int16Array | Float32Array; idx: Uint32Array; color?: Uint8Array; /** See `Batch.opacity`, for each vertex. */ opacity?: Uint8Array; /** Polygon edges as vertex index pairs, drawn as one-pixel antialiased lines. */ edges?: Uint32Array; /** See `Batch.edge` and `Batch.edge1`: for each vertex. */ edge?: Uint8Array; edge1?: Uint8Array}
    | {type: 'extrusion'; /** See `TOPS`. */ tops?: Float32Array; /** Whole tile units, or floats (see the end of `tessellateExtrusion`). */ pos: Int16Array | Float32Array; /** Two numbers a vertex: its height in meters, and what it is (see `WALL_OTHER`). */ v: Float32Array; /** The walls, which `toGL` makes a batch of their own. */ walls?: {batch: GLBatch; groups?: Groups}; /** A batch of walls: how many it has, and their numbers (see `WALL`). */ n?: number; w?: Int16Array; idx: Uint32Array; /** fill-extrusion-roof-shape, four numbers a vertex: the part of the roof height at the vertex (0 at the eaves, 1 at the top; below 0 where the vertex keeps its height), the roof height (see `tessellateExtrusion`), and the normal of a roof face at a roof height of 1 m (see `RoofMesh` of roof-shapes.ts). */ rs?: Float32Array; color?: Uint8Array; /** Distance along the ring per vertex, for a pattern. */ ed?: Float32Array; /** See `Batch.lift`. */ lift?: boolean; /** See `Batch.roof`, for each vertex (the walls ignore it). */ roof?: Uint8Array; /** The centroid of each vertex's polygon, in tile units: on 3D terrain the ground under it lifts the polygon. */ c: Int16Array}
    | {type: 'line'; /** Packed vertices, LINE_VERTEX bytes each: see tessellateLine. */ v: Uint8Array; /** The vertices are LINE_THIN bytes each. */ thin?: boolean; idx: Uint32Array; /**
     * Lines with dashes and a `line-offset`: how much longer the moved line is than the line itself up to each vertex, for each
     * unit of the offset, as `a_offset_distance` of MapLibre GL JS. The moved line is shorter on the inside of a corner and
     * longer on the outside, and its dashes are measured along it (#5214).
     */ gain?: Float32Array; /** See `Geom.heights`, for each vertex. */ h?: Float32Array; color?: Uint8Array; width?: Float32Array; width1?: Float32Array; /** See `Batch.feat`, for each vertex. */ feat?: Float32Array; featMask?: number; /** See `Batch.most`. */ most?: number[]}
    | {type: 'circle'; /** For each group of points with one `Batch.keys`: the end of its indices, and the key. */ runs?: number[]; /** x, y, cornerX, cornerY per vertex: floats where a GeoJSON point has halves of a tile unit. */ pos: Int16Array | Float32Array; idx: Uint32Array; /** See `Geom.heights`, for each vertex. */ h?: Float32Array; color?: Uint8Array; radius?: Float32Array; radius1?: Float32Array; /** Each point is a grid of 4 × 4 corners, in sevenths (see `tessellate`). */ grid?: boolean; /** See `Batch.stroke`, `Batch.sb`, `Batch.feat` and `Batch.stroke1`, for each vertex. */ stroke?: Uint8Array; sb?: Float32Array; feat?: Float32Array; featMask?: number; stroke1?: Uint8Array});
export interface TileGL { layers: Record<string, GLBatch>; labels: Record<string, LabelSrc[]>; icons?: Record<string, IconBatch>; z?: number; expires?: number; etag?: string; /** See `TileIR.unchanged`. */ unchanged?: true; /** See `TileIR.empty`. */ empty?: true; /** See `TileIR.same`. */ same?: boolean; /** See `TileIR.cut`. */ cut?: true;
    /** A part that the tile could not use (the cut for the globe): the message of its failure. */ fault?: string }
/** A raster tile as the SVG backend sees it: just somewhere to load the image from. */
export interface TileImage {
    href: string;
    /** The place (x, y) and the size (width, height) of the image, in tiles: the server's hillshade reaches past the tile (#3210). */
    cover?: [number, number, number, number];
    /** The server's raster tile has pixels with alpha (#3633): its pixels when they were decoded, or else true. */
    alpha?: true | {width: number; height: number; data: Uint8Array | Uint8ClampedArray};
}

/** Adds a color to `out` in bytes. An `alpha` of a feature outside 0 to 1 is clamped: in a byte, 1.2 would be 0.2. */
function pushColor(out: number[], c: RGBA, alpha: number) {
    out.push(Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255), Math.round(c[3] * Math.min(1, Math.max(0, alpha)) * 255));
}

const WHITE: RGBA = [1, 1, 1, 1];

/** A decoded tile: named layers of features. Vector tiles and sliced GeoJSON both take this shape. */
export type TileLayers = Record<string, {features: TileFeature[]}>;
export interface TileFeature extends Feature { /** See `SlicedFeature`. */ index?: number; geometry(extent: number, coords: number[], ringEnds: number[]): number; /** A polygon of a feature of a source with `geometrySeed`: the feature, and the seed of the polygon (see `seedParts` in round-corners.ts). */ whole?: TileFeature; seed?: number;
    /** A polygon that the edge of the tile cut: the points of the whole building in the units of this tile, for the frame of its roof shape (see `roof` of roof-shapes.ts), when the tile knows them. */
    outline?: () => number[] | undefined;
    /** A piece of a GeoJSON line that a gradient measures (`mapbox_clip_start`): the length of the line before it, in units of this tile. */
    ahead?: number;
    /** A line or a point of a GeoJSON source with `heightMode`: the height of each point of `geometry` in meters. */
    heights?: number[] }

/** The code of fill-extrusion-rounded-corner-distance and fill-rounded-corner-distance, a part that the tile builder loads when a style uses it (see `setStyle` in tiles.ts). */
export const corners: {code?: typeof import('./round-corners.ts')} = {};
/** The code of fill-extrusion-roof-shape, a part that the tile builder loads when a style uses it (see `setStyle` in tiles.ts). */
export const roofs: {code?: typeof import('./roof-shapes.ts')} = {};

/** For each place in `at` (sorted numbers), the place at the same distance from the other end of its run of equal numbers, or undefined when each run has one. */
function mirrorRuns(at: number[]): Uint32Array | undefined {
    const out = new Uint32Array(at.length);
    let several = false;
    for (let i = 0, end = 0; i < at.length; i = end) {
        while (at[end] === at[i]) end++;
        if (end > i + 1) several = true;
        for (let k = i; k < end; k++) out[k] = i + end - 1 - k;
    }
    return several ? out : undefined;
}
/**
 * Whether the map draws the icons of a symbol layer at zoom `zs` from the buffers of the tile (`IconBatch`), as far as
 * the layer decides: its icons have one anchor, offset, alignment and color, and no order. `batchedIcon` decides for each icon.
 */
export const batchedLayer = (p: CompiledLayer['p'], zs: number) => !p.sortKey.dd && p.sortKey.eval(zs) === 0 && p.liftFrom.eval(zs) !== 'absolute' && !p.lift.dd && !p.lift.eval(zs) &&
    !p.iconAnchor.dd && !p.iconOffset.dd && !p.iconAlign.dd && !p.iconPitch.dd && p.iconPitch.eval(zs) !== 'map' && !(p.iconPitch.eval(zs) === 'auto' && p.iconAlign.eval(zs) === 'map') && !p.iconColor.dd && !p.iconPadding.dd;
/** Whether an icon of a layer of `batchedLayer` goes to the buffers of the tile: an icon without text of a point feature, that overlaps each symbol, does not fit text and has no halo. */
export const batchedIcon = (ic: NonNullable<LabelSrc['icon']>, text: string, along: boolean) => !text && !along && !ic.area && ic.overlap === 1 && ic.fit === 'none' && !(ic.haloWidth > 0 && ic.halo[3] > 0);

export function buildTile(data: Uint8Array | TileLayers, tz: number, layers: CompiledLayer[], overscaled: number | false, states?: MapStates['f'], templates?: Record<string, string[]>, /** Icons that need no place among the labels go to `icons` (see `IconBatch`). */ direct?: boolean, /** For a vector source, the `maxZoom` of the map (see `slices`). */ maxZoom?: number, /** For a vector source with `geometrySeed`: the name of the property, and the tile (zoom, x and y). See `seedParts`. */ seed?: {name: string; at: number[]}, /** The zoom that the heights of buildings are found at, when it is not that of the tile (see `buildZoom` in the engine). */ high?: number, /** The whole zoom up to which the tile has the layers that start there, when the globe shows it past its own level (see `buildZoom` in engine.ts). */ shown = tz): TileIR {
    const vt: TileLayers = data instanceof Uint8Array ? decodeVectorTile(data) : data;
    // The geometry of each feature that a layer draws, read once for the tile. Every feature is read into the same two
    // lists, and its geometry is a range of them: two lists of its own for each feature were about a fourth of what the
    // line layers of a tile allocated (#3362).
    const geomCache = new Map<TileFeature, Geometry>(), allCoords: number[] = [], allEnds: number[] = [], search = {left: 3e7};
    // The work and the labels that the pieces of large polygons may take (see `piecePoles`). They are apart from `search`, so a
    // polygon with one label has it at the same place whether or not others are cut.
    const cut = {left: 2.5e6, labels: 4096};
    // The places of the labels of each feature, a list for each outer ring: each layer has the same places, and the search is done once (#5550).
    const poles = new Map<TileFeature, number[][][]>();
    const geometry = (f: TileFeature) => {
        let g = geomCache.get(f);
        if (!g) {
            const p0 = allCoords.length / 2, r0 = allEnds.length;
            f.geometry(EXTENT, allCoords, allEnds);
            geomCache.set(f, g = {coords: allCoords, ringEnds: allEnds, p0, r0, r1: allEnds.length});
        }
        return g;
    };
    // `geometrySeed` of the source (#2967, #2989): each polygon, line or point of a feature as a feature of its own, with
    // its seed. A layer whose paint (or, for a symbol layer, whose layout) reads the property `seed.name` is built from
    // these, so that each of its values is found for each part. The parts of a feature share one copy of its properties,
    // and `seedOf` writes the seed of a part into the copy before a value of that part is found: a tile with many parts
    // and many properties then costs one copy for each feature. The filter, and the sort key of a layer that is not a
    // symbol layer, read the feature (`whole`), which has no seed. Two layers share the parts of a feature.
    const seeded = new Map<TileFeature, TileFeature[]>(), seedKey = seed && JSON.stringify(seed.name);
    const seedParts = (f: TileFeature): TileFeature[] => {
        let parts = seeded.get(f);
        // (Without the code, the features have no seed.)
        if (!parts) seeded.set(f, parts = corners.code?.seedParts(f, geometry(f), seed!.at, geomCache, ringArea) ?? [f]);
        return parts;
    };
    const seedOf = (f: TileFeature) => { if (f.whole) f.properties[seed!.name] = f.seed; };
    // A size is found at this zoom and at the next, and the map mixes the two. A tile that is built for the zoom of the
    // map (see `buildZoom` in the engine) has the correct size already. A tile of the deepest level that is shown at a
    // higher zoom finds its sizes at that zoom (`zs`), because the zoom part of a size that also reads the feature
    // continues past the level of the tile.
    // (An `overscaled` below the zoom of the tile comes from the server with `tileZoomOffset` < 0: the style is evaluated at that zoom, the zoom of the render.)
    const under = overscaled !== false && overscaled < tz, z = under ? overscaled : tz;
    const zs = overscaled && overscaled > z ? overscaled : z, z1 = zs % 1 ? zs : zs + 1;
    // The labels of a tile built for a zoom between two levels are found at the whole zoom below it (`zl`), as they are
    // in a tile of the same source without a 3D buildings layer: only their size follows `zs` (#2985).
    const zl = zs > z ? Math.floor(zs) : zs, zl1 = zs > z ? zl + 1 : z1;
    const out: TileIR = {layers: Object.create(null), labels: Object.create(null), z: zs, cut: maxZoom === undefined ? undefined : true};
    // The over-scaling of MapLibre GL JS: a tile shown deeper than its own zoom has its pixels that many times smaller.
    const ov = zs > tz ? 2 ** Math.max(0, Math.floor(zs) - tz) : 1;
    // MapLibre GL JS cuts such a tile of a vector source into the tiles of a deeper zoom (`zoomLevelsToOverscale`, 4
    // below the `maxZoom` of the map), as the labels of `squares` in placement.ts are.
    const slices = maxZoom === undefined ? 1 : Math.min(ov, 2 ** Math.max(0, Math.floor(maxZoom) - 4 - tz));
    // A filter and each property see the zoom that the sizes are found at, as in MapLibre GL JS (the over-zoomed zoom of
    // the tile, #994).
    const ctx = {zoom: zs, f: null as Feature | null};
    // The places of the features of a source layer by the value of a property, for the layers whose filter wants some
    // values of it (see `filterOnly`): such a layer runs its filter for the features with these values only, in the
    // order of the tile. (Each of about 25 layers of roads ran its filter for every road of the tile.)
    const byValue: ValueIndex = new Map();
    // The coordinates, the ring ends, the feature ends and the closed flags of the batch that is being built go into typed
    // arrays that are kept for the tile and grow, and each batch copies its part out. Lists for each batch that grew by
    // `push` were another fourth of what the line layers of a tile allocated (#3362).
    let bc = new Float64Array(4096), be = new Uint32Array(1024), bf = new Uint32Array(256), bcl = new Uint8Array(256), nc = 0, ne = 0, nf = 0;
    const xy = (x: number, y: number) => { if (nc + 2 > bc.length) bc = more(bc, nc + 2); bc[nc++] = x; bc[nc++] = y; };
    const ringEnd = () => { if (ne === be.length) be = more(be, ne + 1); be[ne++] = nc / 2; };
    const featEnd = (closed: number) => {
        if (nf === bf.length) { bf = more(bf, nf + 1); bcl = more(bcl, nf + 1); }
        bcl[nf] = closed; bf[nf++] = ne;
    };

    for (const L of layers) {
        if (L.type === 'background' || !L.visible && !L.keep) continue;
        // A tile is drawn from its own zoom up to the next one. A tile of the source's deepest level is drawn further: it has
        // all the shapes, and the labels of the layers that show up to one level above the zoom of the map.
        if (L.minzoom >= (overscaled === false ? shown + 1 : under ? z + 1 : L.type === 'symbol' ? zl + 2 : 99)) continue;
        // (The `maxzoom` of a layer is checked at the zoom of the tile, not at the over-zoomed zoom: the map hides the layer
        // by its own zoom, and a tile built at zoom 16 is shown at 15.5 until it is built again, #994.)
        if (L.maxzoom <= z) continue;
        // (A layer of the tile has this name: a `source-layer` such as "constructor" names no member of every object.)
        const from = L.sourceLayer ?? GEOJSON_LAYER, vl = Object.hasOwn(vt, from) ? vt[from] : undefined;
        if (!vl) continue;
        const p = L.p;
        ctx.zoom = L.type === 'symbol' ? zl : zs;

        if (L.type === 'symbol') {
            const labels: LabelSrc[] = [], keys: number[] = [], sorted = p.sortKey.dd || p.sortKey.eval(zl) !== 0;
            type Piece = {base: any; /** What the labels have behind them: `base`, or the values of the feature in front of those of the layer (see `alikeBehind`). */ behind: object; ring: number[]; /** The rings of a polygon with a label at a point: the outer one and its holes. */ ends: number[]; type: number; along: boolean | 'center'; spacing: number; key: number; sizeMax: number; /** Which outer ring of its feature a polygon is, also when the feature is in parts (see `poles`). */ nth: number; /** The larger `text-size` at `zl` and at `zl1` (see `window`). */ wide: number};
            const pieces: Piece[] = [];
            // (The icons of `IconBatch`. The layer gives them one anchor, offset, alignment and color, and no order.)
            // (`symbol-height-offset` and `symbol-height-anchor` at a point: see `LabelSrc.lift`.)
            const liftAbs = p.liftFrom.eval(zl) === 'absolute' || undefined, lifts = liftAbs || p.lift.dd || !!p.lift.eval(zl);
            // (The icons of a layer whose filter reads the camera go through the placement, which evaluates it.)
            const plain = direct && !L.camera && batchedLayer(p, zl);
            const iconNames = new Map<string, number>(), iconName: number[] = [], iconPos: number[] = [], iconRotate: number[] = [], iconSize: number[] = [], iconAlpha: number[] = [], iconAt: number[] = [];
            let iconAvoid: boolean | undefined;
            const all = vl.features, some = L.only && all.length > 32 ? places(byValue, vl, L.only) : null;
            // (A layer whose layout or paint reads the seed makes the labels of each part of a feature: see `seedParts`.)
            const parted = seedKey && (L.group!.includes(seedKey) || Object.values(L.paint).some(v => v.includes(seedKey)));
            // (The name of the layer in the warning E4272: see `textOf` of expr.ts.)
            const where = `layer "${L.id}"`;
            for (let n = 0, count = some ? some.length : all.length; n < count; n++) {
                const at = some ? some[n] : n, whole = all[at], state = whole.id === undefined ? undefined : states?.[L.source!]?.[`${L.sourceLayer ?? ''}|${whole.id}`];
                ctx.f = whole;
                whole.state = state;
                // (A filter that reads the pitch or the bearing is evaluated when the labels are placed: see `CompiledLayer.camera`.)
                if (L.filter && !L.camera && !L.filter(ctx)) continue;
                const parts = parted ? seedParts(whole) : null;
                for (let j = 0, nj = parts ? parts.length : 1; j < nj; j++) {
                    const f = parts ? parts[j] : whole;
                    f.state = state;
                    seedOf(f);
                    const placement = p.placement.eval(zl, f), along = placement !== 'point';
                    const common = symbolSrc(p, f, zl, zs, z1, along, where, templates);
                    if (!common) continue;
                    const text = common.text;
                    const base = Object.assign(common, {
                        at, ...lifts && !along ? {lift: +p.lift.eval(zl, f) || 0, liftAbs} : {},
                        feat: L.camera ? cameraFeature(f, L.cameraGeometry ? geometry(f) : undefined) : undefined,
                    });
                    // symbol-spacing is in pixels; tiles are EXTENT units across TILE_SIZE pixels.
                    const g = geometry(f), spacing = p.symbolSpacing.eval(zl, f) * EXTENT / 512 * 2 ** (tz - z), key = sorted ? +p.sortKey.eval(zl, f) || 0 : 0;
                    // (`text-size` at zoom 18, which MapLibre GL JS lays out the anchors along a line with: see `LabelSrc.sizeMax`.)
                    const sizeMax = along ? p.size.eval(18, f) : 0, wide = Math.max(p.size.eval(zl, f), p.size.eval(zl1, f));
                    let start = g.p0, outer = 0, nth = j;
                    for (let r = g.r0; r < g.r1; r++) {
                        const end = g.ringEnds[r];
                        const ring = g.coords.slice(start * 2, end * 2);
                        // A point label of a polygon sits in each outer ring and in no hole, so a MultiPolygon gets one label for each
                        // polygon, as in MapLibre GL JS (`classifyRings`; the first ring of area other than 0 sets the turn of an outer ring; #3647).
                        // The holes after an outer ring go to its label (see `pole`).
                        if (f.type === 3 && !along) {
                            const sign = Math.sign(ringArea(g.coords, start, end));
                            start = end;
                            if (sign !== (outer ||= sign)) { if (sign) { const {ring: all, ends} = pieces[pieces.length - 1]; for (const v of ring) all.push(v); ends.push(all.length / 2); } continue; }
                            if (!sign) continue;
                        }
                        // A ring of a polygon comes without its closing edge. As in MapLibre GL JS, a label along it follows the whole ring (#3091).
                        if (f.type === 3 && along && ring.length > 2 && (ring[0] !== ring[ring.length - 2] || ring[1] !== ring[ring.length - 1])) ring.push(ring[0], ring[1]);
                        const piece: Piece = {base, behind: base, ring, ends: [ring.length / 2], type: f.type, along: along && (placement === 'line' || 'center'), spacing, key, sizeMax, nth: nth++, wide};
                        pieces.push(piece);
                        // (Lines with the same text that meet end to end are joined when the labels are placed: see `squareLines`.)
                        start = end;
                    }
                }
            }
            if (pieces.length > 1) alikeBehind(pieces);
            for (const {base, behind, ring, ends, type, along, spacing, key, sizeMax, nth, wide} of pieces) {
                // (As in MapLibre GL JS, a point has no anchor along a line: `line` and `line-center` place nothing at it.)
                if (!ring.length || along && type === 1) continue;
                const text = base.text;
                // Enough line either side of the anchor to lay the text along it at this tile's own zoom (8 tile units per pixel).
                // Text that `text-offset` moves follows the moved line (see `followLine`), as MapLibre GL JS does along the
                // whole line: it starts `text-offset[0]` ems further along, and inside a bend the moved line is shorter by
                // `text-offset[1]` times 2 tan(turn / 2) at each corner, which 4 ems of line for each em covers up to a turn
                // of 126 degrees (#4030).
                const window = along && text && !base.upright ? (text.length * 0.7 * 0.6 + Math.abs(base.offset[0]) + 4 * Math.abs(base.offset[1])) * wide * 8 + 200 : 0;
                // (The anchors along the line are found when the labels are placed: see `lineLabels`. So is the anchor of
                // `line-center` text, which MapLibre GL JS drops where the label does not fit or bends more than
                // `text-max-angle`; a `line-center` icon alone keeps the middle of the line, as there.)
                if (along && type !== 1 && (along === true || text)) {
                    const label: LabelSrc = Object.assign(Object.create(behind), {x: ring[0], y: ring[1], angle: 0, len: 0, line: ring, lineSpacing: spacing / ov, tpr: EXTENT / 512 * 2 ** (tz - z) / ov, ov, window: window / ov, tz, cut: maxZoom !== undefined, sizeMax});
                    if (along !== true) label.center = true;
                    labels.push(label);
                    if (sorted) keys.push(label.key = key);
                    continue;
                }
                let places = [ring];
                if (type === 3 && !along) {
                    let own = poles.get(all[base.at]);
                    if (!own) poles.set(all[base.at], own = []);
                    // A polygon that is larger than about one screen (1024 x 768 pixels, of 8 / ov units) has a label for each piece (#5549).
                    if (!own[nth]) {
                        const [x0, y0, x1, y1] = boxOf(ring, 0, ends[0]);
                        const large = slices > 1 && ((x1 - x0) * ov > EXTENT * 2 || (y1 - y0) * ov > EXTENT * 1.5);
                        // (At most 16 by 16 squares, whatever the `maxzoom` of the source: past that, they are larger than those of MapLibre GL JS.)
                        own[nth] = large && piecePoles(ring, ends, Math.min(slices, 16), cut) || [pole(ring, ends, 8 / slices, search)];
                    }
                    places = own[nth];
                }
                // (An icon alone at the middle of a line, `line-center`. A point label of a line sits at its first point, as in MapLibre GL JS.)
                for (const a of along ? anchors(ring, 0) : places) {
                    if (a[0] < 0 || a[0] >= EXTENT || a[1] < 0 || a[1] >= EXTENT) continue;
                    // Everything a feature's labels have in common lives on a shared object behind each label, so a
                    // road with twenty anchors does not carry twenty copies of its text, colors and fonts.
                    const ic = base.icon;
                    if (plain && ic && batchedIcon(ic, text, !!along) && (iconAvoid ??= !ic.ignore) === !ic.ignore) {
                        let n = iconNames.get(ic.name);
                        if (n === undefined) iconNames.set(ic.name, n = iconNames.size);
                        iconName.push(n); iconPos.push(a[0], a[1]); iconRotate.push(ic.rotate * Math.PI / 180); iconSize.push(ic.size, ic.size1); iconAlpha.push(ic.opacity); iconAt.push(base.at);
                        continue;
                    }
                    const label: LabelSrc = Object.assign(Object.create(behind), {x: a[0], y: a[1], angle: along ? a[2] : null, len: along ? a[3] : 0, after: iconName.length});
                    labels.push(label);
                    if (sorted) keys.push(label.key = key);
                }
            }
            // symbol-sort-key: lower keys are placed first, so they win when labels compete for space.
            if (iconName.length) (out.icons ??= Object.create(null))[L.id] = {names: [...iconNames.keys()], name: Uint32Array.from(iconName), pos: Float32Array.from(iconPos),
                rotate: p.iconRotate.dd ? Float32Array.from(iconRotate) : undefined, size: p.iconSize.dd ? Float32Array.from(iconSize) : undefined, alpha: p.iconOpacity.dd ? Float32Array.from(iconAlpha) : undefined, avoid: iconAvoid, mirror: mirrorRuns(iconAt)};
            if (sorted) { const order = labels.map((_, i) => i).sort((a, b) => keys[a] - keys[b] || a - b); out.labels[L.id] = order.map(i => labels[i]); continue; }
            if (labels.length) out.labels[L.id] = labels;
            continue;
        }

        // A heatmap is made of the same points as a circle layer; each carries a weight where a circle carries a radius.
        const extrude = L.type === 'fill-extrusion', heat = L.type === 'heatmap', kind = extrude ? 'fill' : heat ? 'circle' : L.type;
        // A sort key puts the features of the layer in order: larger keys are drawn later, above the others.
        let features = vl.features;
        const sortKey = (L.type === 'fill' || L.type === 'line' || L.type === 'circle') && p.sortKey.dd ? p.sortKey : null;
        const byPattern = (L.type === 'fill' || L.type === 'line' || extrude) && p.pattern.dd, byDash = !byPattern && L.type === 'line' && p.dash.dd;
        // (With an image or a dasharray for each feature, a feature that the filter drops still gives its batch a place
        // in the order of the batches, and ends a run, see below: the layer then reads each feature, so that its batches
        // are the same.)
        // (The arrays of features below are filled with `push`, not made by `map`: in optimized code `map` gives an array that
        // V8 counts as holey, and the code below, optimized for the packed arrays of the tile, left its optimized code each
        // time it met one, #3361.)
        if (L.only && !byPattern && !byDash && features.length > 32) {
            const all = features, at = places(byValue, vl, L.only);
            features = [];
            for (let i = 0; i < at.length; i++) features.push(all[at[i]]);
        }
        if (sortKey) {
            const keyed: {f: (typeof features)[number]; key: number; i: number}[] = [];
            for (let i = 0; i < features.length; i++) keyed.push({f: features[i], key: +sortKey.eval(zs, features[i]) || 0, i});
            keyed.sort((a, b) => a.key - b.key || a.i - b.i);
            features = [];
            for (let i = 0; i < keyed.length; i++) features.push(keyed[i].f);
        }
        if (seedKey && Object.values(L.paint).some(v => v.includes(seedKey))) features = features.flatMap(seedParts);
        // fill-pattern, line-pattern and fill-extrusion-pattern with a value for each feature: the features keep their
        // order in one batch, and each has the place of its image among the images of the batch (`Batch.pats`, #2044). A
        // feature with no image is not drawn, as in MapLibre GL JS. A tile with more than MAX_IMAGES images in the layer
        // starts a new batch at the feature with the image that does not fit, so that the batches keep the order too.
        // A line-dasharray with a value for each feature (and no such pattern, which replaces the dashes) makes a batch for
        // each dasharray, found at the zoom of the tile (#1807). With a sort key, each run of features with the same
        // dasharray is a batch, so that the batches keep the order of the key. Each batch is a draw call in each frame, so
        // above MAX_RUNS runs in a tile the features of each dasharray are one batch again, and the key orders them only
        // within the dasharray (#1445).
        // (`names`: the image of each feature of the group, in the order of `fs`.)
        let groups: [string, typeof features, string[]?][] = [];
        const byName = new Map<string, typeof features>();
        if (byPattern) {
            let seen = new Set<string>();
            for (const f of features) {
                ctx.f = f;
                seedOf(f);
                const name = String(p.pattern.eval(zs, f) ?? '');
                if (!name) continue;
                if (!groups.length || !seen.has(name) && seen.size >= MAX_IMAGES) { groups.push(['', [], []]); seen = new Set(); }
                seen.add(name);
                const last = groups[groups.length - 1];
                last[1].push(f); last[2]!.push(name);
            }
        } else if (byDash) {
            for (const f of features) {
                ctx.f = f;
                seedOf(f);
                // (A line-cap with a value for each feature: the dashes with round ends are batches of their own, marked with a space, #5542.)
                const dash = p.dash.eval(zs, f) ?? [], name = JSON.stringify(dash) + (p.cap.dd && dash.length && p.cap.eval(zs, f) === 'round' ? ' ' : ''), last = groups[groups.length - 1];
                byName.get(name)?.push(f) ?? byName.set(name, [f]);
                if (sortKey) last?.[0] === name ? last[1].push(f) : groups.push([name, [f]]);
            }
            if (groups.length > MAX_RUNS) warnOnce(`E2040 layer "${L.id}": in the order of "${L.type}-sort-key", the features of a tile form more than ${MAX_RUNS} runs with the same "line-dasharray", so the key orders the features only within each value. Give the features of one value keys next to each other, or make a layer for each value.`);
            if (!sortKey || groups.length > MAX_RUNS) groups = [...byName];
        } else groups.push(['', features]);
        let k = 0;
        for (const [pat, fs, names] of groups) {
            // (The images of the batch in the order of their first feature that is drawn, and the place of the image of each feature.)
            const pats: string[] = [], pi: number[] = [];
            // fill-extrusion-roof-shape, when the style gives a shape other than flat and its part has loaded.
            const shaped = extrude && !!roofs.code && !!geo.tile && (p.roofShape.dd || p.roofShape.eval(zs) !== 'flat'), shapes: number[] = [], dirs: number[] = [], rhs: number[] = [], outlines: TileFeature['outline'][] = [];
            // (A value that does not depend on the feature is read by the shader, with its transition; a change of it to 0 or from 0 builds the tile again: see layerRules.)
            const rhSet = shaped && L.paint['fill-extrusion-roof-height'] != null, rhLive = rhSet && !p.roofHeight.dd && (!!p.roofHeight.zoom || p.roofHeight.eval(zs) > 0);
            const heights: number[] = [], bases: number[] = [], lift = extrude && !shaped && !p.height.dd && !p.base.dd;
            nc = ne = nf = 0;
            const keys: number[] | null = L.type === 'circle' && sortKey ? [] : null;
            const line = L.type === 'line';
            // (The heights of the points of a line or a circle, once a feature has them: see `Geom.heights`.)
            let hts: number[] | null = null;
            // A line with a gradient takes its color from the ramp, so only the opacity of each feature counts (see `tessellateLine`).
            // (So does a line with a `line-pattern`, whose image has its own colors (#5538). `progress` is for a gradient alone.)
            // (The image can end, or start, at a zoom that the tile is drawn at too: the line then needs both, its colors and the opacity
            // of each feature alone (#5567). With a pattern for each feature, the tile keeps the images of its own zoom.)
            const both = line && !L.ramp && !names && p.pattern.zoom && p.color.dd, ramp = line && !both && !!(L.ramp || names || p.pattern.eval(zs)), ddColor = ramp ? p.opacity.dd : p.color.dd || p.opacity.dd;
            // A fill-pattern that is not a distance field ignores fill-color, so it needs the opacity of each feature alone (see `Batch.opacity`).
            const ddOpacity = both || L.type === 'fill' && ddColor && !!(names || p.pattern.zoom || p.pattern.eval(zs)), opacity: number[] = [];
            const ddEdge = L.type === 'fill' && (p.outline.dd || L.outlined && p.opacity.dd && p.outline.eval(zs)[3] > 0), edge: number[] = [];
            const color: number[] = [], scalar: number[] = [], scalar1: number[] = [], offset: number[] = [], stroke: number[] = [], sb: number[] = [];
            const circle = L.type === 'circle', ddStroke = circle && (p.strokeColor.dd || p.strokeOpacity.dd), ddSb = circle ? p.strokeWidth.dd || p.blur.dd : heat && p.radius.dd;
            // The numbers of `Batch.feat`: `line-blur` and `line-gap-width` of each feature, and the change to the next zoom
            // of the properties that depend on the zoom and the feature.
            const moves = (q: Prop) => z1 > zs && q.dd && q.zoom;
            // (Array literals, not `map`, which gives packed or holey arrays to V8 by whether this runs optimized, #3361.)
            const delta = (q: Prop) => moves(q) ? [] as number[] : null;
            const nextProps = line ? [p.offset, p.blur, p.gap] : circle ? [p.strokeWidth, p.blur] : [];
            const deltas = line ? [delta(p.offset), delta(p.blur), delta(p.gap)] : circle ? [delta(p.strokeWidth), delta(p.blur)] : [];
            const feats = line ? [p.blur.dd ? [] as number[] : null, p.gap.dd ? [] as number[] : null, ...deltas] : deltas;
            const dz = (i: number, now: number, lo = -Infinity) => deltas[i]?.push(Math.max(lo, nextProps[i].eval(z1, ctx.f)) - now);
            const stroke1: number[] | null = ddStroke && (moves(p.strokeColor) || moves(p.strokeOpacity)) ? [] : null;
            const edge1: number[] | null = ddEdge && (moves(p.outline) || moves(p.opacity)) ? [] : null;
            const color1: number[] | null = ddColor && (moves(p.color) || moves(p.opacity)) ? [] : null;
            const featureColor = (out: number[], at: number) => {
                const c = p.color.dd && !ramp ? p.color.eval(at, ctx.f) : WHITE, op = p.opacity.dd ? p.opacity.eval(at, ctx.f) : 1;
                // As in MapLibre GL JS, the alpha of a fill-extrusion-color is multiplied into the color, and the opacity stays the alpha.
                pushColor(out, extrude ? [c[0] * c[3], c[1] * c[3], c[2] * c[3], 1] : c, op);
            };
            // fill-extrusion-roof-color for each feature, when the style sets it to an expression of the feature (else the page draws it).
            const ddRoof = extrude && !!L.roofed && p.roof.dd, roofColors: number[] = [];
            let grows = false;
            const most = [0, 0, 0];
            const progress: number[] | null = line && L.ramp ? [] : null, ahead: number[] = [], caps: number[] | null = line && p.cap.dd ? [] : null, joins: number[] | null = line && p.join.dd ? [] : null;
            const scalarProp = line ? p.width : heat ? p.weight : L.type === 'circle' ? p.radius : null;
            // fill-extrusion-rounded-corner-distance and fill-rounded-corner-distance, in units of the tile.
            const round = (extrude || L.type === 'fill') && corners.code && geo.tile ? corners.code.units(p.round.eval(zs), geo.tile) : 0;
            for (let n = 0; n < fs.length; n++) {
                const f = fs[n];
                // Circle and heatmap layers take any geometry: every vertex of a line or polygon is a point. The other layers
                // take lines and polygons: a fill layer fills a line as a ring, as MapLibre GL JS does (#5216).
                if (kind !== 'circle' && f.type === 1) continue;
                ctx.f = f.whole ?? f;
                    f.state = f.id === undefined ? undefined : states?.[L.source!]?.[`${L.sourceLayer ?? ''}|${f.id}`];
                if (L.filter && !L.filter(ctx)) continue;
                ctx.f = f;
                seedOf(f);
                const g = geometry(f);
                const c = g.coords;
                // (fill-extrusion-rounded-corner-distance rounds only a flat roof, as in the draft of MapLibre GL JS.)
                const shape = shaped && f.type === 3 ? Math.max(0, roofs.code!.ROOF_SHAPES.indexOf(p.roofShape.eval(zs, f))) : 0;
                let start = g.p0;
                for (let r = g.r0; r < g.r1; r++) {
                    const end = g.ringEnds[r];
                    // (As in MapLibre GL JS (`classifyRings`), a line of a MultiLineString that has no area makes no ring.)
                    if (kind === 'fill' && f.type === 2 && g.r1 > g.r0 + 1 && !ringArea(c, start, end)) { start = end; continue; }
                    if (kind === 'circle') {
                        if (circle && f.heights && !hts) hts = new Array(nc / 2).fill(0);
                        for (let i = start; i < end; i++) { xy(c[i * 2], c[i * 2 + 1]); hts?.push(f.heights?.[i - g.p0] ?? 0); ringEnd(); }
                        // A polygon ring ends where it began, and MapLibre counts that corner twice.
                        if (f.type === 3) { xy(c[start * 2], c[start * 2 + 1]); hts?.push(0); ringEnd(); }
                        start = end;
                        continue;
                    }
                    if (round > 0 && corners.code && !shape) {
                        const ring: number[] = [];
                        corners.code.roundRing(c, start, end, round, ring);
                        for (let i = 0; i < ring.length; i += 2) xy(ring[i], ring[i + 1]);
                    } else {
                        if (line && f.heights && !hts) hts = new Array(nc / 2).fill(0);
                        for (let i = start * 2; i < end * 2; i += 2) { xy(c[i], c[i + 1]); hts?.push(f.heights?.[i / 2 - g.p0] ?? 0); }
                    }
                    // Polygon rings drawn as lines need an explicit closing point.
                    if (line && f.type === 3) { xy(c[start * 2], c[start * 2 + 1]); hts?.push(0); }
                    ringEnd();
                    start = end;
                }
                featEnd(line === (f.type === 3) ? 1 : 0);
                keys?.push(+sortKey!.eval(zs, f) || 0);
                caps?.push(Math.max(0, LINE_CAPS.indexOf(p.cap.eval(zs, f))));
                joins?.push(Math.max(0, LINE_JOINS.indexOf(p.join.eval(zs, f))));
                if (ddColor) { featureColor(color, zs); if (color1) featureColor(color1, z1); }
                if (ddRoof) { const c = p.roof.eval(zs, f); pushColor(roofColors, [c[0] * c[3], c[1] * c[3], c[2] * c[3], 1], 1); }
                if (names) { let j = pats.indexOf(names[n]); if (j < 0) j = pats.push(names[n]) - 1; pi.push(j); }
                // (A line has the place 0 of its image in front, and the opacity at the next zoom after: see `pi` in `tessellateLine`.)
                if (ddOpacity) { const at = (z: number) => Math.round((p.opacity.dd ? Math.min(1, Math.max(0, p.opacity.eval(z, f))) : 1) * 255); if (both) opacity.push(0, at(zs), at(z1), 0); else opacity.push(at(zs)); }
                if (ddEdge) for (const [out, at] of edge1 ? [[edge, zs], [edge1, z1]] as const : [[edge, zs]] as const) pushColor(out, p.outline.eval(at, f), p.opacity.dd ? p.opacity.eval(at, f) : 1);
                if (scalarProp?.dd) {
                    const now = scalarProp.eval(zs, f), then = scalarProp.eval(z1, f);
                    scalar.push(now); scalar1.push(then);
                    most[0] = Math.max(most[0], now, then);
                    if (then !== now) grows = true;
                }
                if (line) {
                    const o = p.offset.dd ? p.offset.eval(zs, f) : 0, bl = p.blur.dd ? Math.max(0, p.blur.eval(zs, f)) : 0, g = p.gap.dd ? Math.max(0, p.gap.eval(zs, f)) : 0;
                    if (p.offset.dd) offset.push(o);
                    most[1] = Math.max(most[1], g), most[2] = Math.max(most[2], Math.abs(o));
                    feats[0]?.push(bl); feats[1]?.push(g);
                    dz(0, o); dz(1, bl, 0); dz(2, g, 0);
                }
                if (ddStroke) pushColor(stroke, p.strokeColor.dd ? p.strokeColor.eval(zs, f) : WHITE, p.strokeOpacity.dd ? p.strokeOpacity.eval(zs, f) : 1);
                if (stroke1) pushColor(stroke1, p.strokeColor.dd ? p.strokeColor.eval(z1, f) : WHITE, p.strokeOpacity.dd ? p.strokeOpacity.eval(z1, f) : 1);
                // (A heatmap has `heatmap-radius` and its change to the next zoom, which is 0 when it depends on the feature alone.)
                const sw = circle && p.strokeWidth.dd ? p.strokeWidth.eval(zs, f) : 0, cb = circle && p.blur.dd ? p.blur.eval(zs, f) : 0, r = heat && p.radius.dd ? p.radius.eval(zs, f) : 0;
                if (ddSb) sb.push(heat ? r : sw, heat ? (moves(p.radius) ? p.radius.eval(z1, f) - r : 0) : cb);
                if (circle) { dz(0, sw); dz(1, cb); }
                // (A ring of a polygon has no progress, as in MapLibre GL JS: it takes the first color of the gradient, and its dashes are those of a line without one.)
                if (progress) ahead.push(f.ahead ?? 0), progress.push(f.properties.mapbox_clip_start ?? 0, f.type === 3 ? 0 : f.properties.mapbox_clip_end ?? 1);
                // (As in MapLibre GL JS, a negative height or base is 0.)
                if (extrude) heights.push(lift ? 1 : Math.max(0, p.height.eval(high ?? zs, f))), bases.push(lift ? 0 : Math.max(0, p.base.eval(high ?? zs, f)));
                // fill-extrusion-roof-height: NaN when the style does not set it (the height then follows the pitch of the shape), -1
                // when the shader takes it from the layer (see `RoofMesh`), else the value for this feature in meters.
                if (shaped) { shapes.push(shape); dirs.push(p.roofDirection.eval(zs, f)); rhs.push(!rhSet ? NaN : rhLive ? -1 : Math.max(0, p.roofHeight.eval(zs, f))); outlines.push((f.whole ?? f).outline); }
            }
            if (!nf) continue;
            // (A fill or a circle keeps halves only where its points have them, which is a GeoJSON source: the points of a vector tile are whole.)
            const half = kind === 'line' || extrude || (kind === 'fill' || kind === 'circle') && fractional(bc, nc);
            const batch: Batch = {
                type: kind as Batch['type'],
                geom: {coords: half ? halves(bc, nc) : rounded(bc, nc), ringEnds: be.slice(0, ne), featEnds: bf.slice(0, nf), half: half || undefined, heights: hts ? Float32Array.from(hts) : undefined},
            };
            if (keys) batch.keys = Float64Array.from(keys);
            if (ddColor) batch.color = Uint8Array.from(color);
            if (color1?.some((c, i) => c !== color[i])) batch.color1 = Uint8Array.from(color1);
            if (ddOpacity) batch.opacity = Uint8Array.from(opacity);
            if (progress) batch.progress = Float32Array.from(progress), batch.ahead = Float32Array.from(ahead);
            if (kind !== 'circle' && bcl.subarray(0, nf).includes(1)) batch.closed = bcl.slice(0, nf);
            if (caps) batch.caps = Uint8Array.from(caps);
            if (joins) batch.joins = Uint8Array.from(joins);
            if (scalarProp?.dd) batch[line ? 'width' : 'radius'] = Float32Array.from(scalar);
            if (scalarProp?.dd && grows) batch[line ? 'width1' : 'radius1'] = Float32Array.from(scalar1);
            if (line && (scalarProp!.dd || p.gap.dd || p.offset.dd)) batch.most = most;
            if (offset.length) batch.offset = Float32Array.from(offset);
            if (ddStroke) batch.stroke = Uint8Array.from(stroke);
            if (ddSb) batch.sb = Float32Array.from(sb);
            if (stroke1?.some((c, i) => c !== stroke[i])) batch.stroke1 = Uint8Array.from(stroke1);
            interleaveFeat(batch, feats);
            if (extrude) { batch.height = Float32Array.from(heights); batch.base = Float32Array.from(bases); batch.lift = lift || undefined; if (ddRoof) batch.roof = Uint8Array.from(roofColors); if (shaped) { batch.shape = Uint8Array.from(shapes); batch.dir = Float32Array.from(dirs); batch.rh = Float32Array.from(rhs); batch.upm = roofs.code!.units(1, geo.tile!); batch.hulls = outlines; } if (round > 0) batch.smooth = true; if (names || p.pattern.zoom || p.pattern.eval(zs)) batch.ed = true; }
            if (line) { batch.cap = p.cap.eval(zs); batch.join = p.join.eval(zs); batch.miterLimit = p.miterLimit.eval(zs); batch.roundLimit = p.roundLimit.eval(zs); batch.sharp = ov > 16 ? 0 : 15 * EXTENT / 512 / ov; if (slices > 1) batch.slices = slices; const dashed = (L.paint['line-dasharray'] ?? 'null') !== 'null', image = names || p.pattern.zoom || p.pattern.eval(zs); if (dashed || ramp || image) batch.dist = true; if (dashed && !image && JSON.parse(L.paint['line-offset'] ?? '0')) batch.moved = true; }
            if (ddEdge) batch.edge = Uint8Array.from(edge);
            if (edge1?.some((c, i) => c !== edge[i])) batch.edge1 = Uint8Array.from(edge1);
            if (L.type === 'fill') { batch.outline = p.outline.dd || !!L.outlined && p.outline.eval(zs)[3] > 0; batch.antialias = p.antialias.eval(zs) !== false; }
            if (byDash) { batch.dash = JSON.parse(pat); batch.round = pat.endsWith(' '); }
            if (names) { batch.pats = pats; batch.pi = Uint8Array.from(pi); }
            // (Triangles of two images overlap in the order of the features, as one image over another.)
            if (sortKey || pats.length > 1 || line && (names || p.pattern.zoom || p.pattern.eval(zs))) batch.ordered = true;
            if (heat) batch.heat = true;
            out.layers[patternKey(L.id, k++)] = batch;
        }
    }
    return out;
}

/**
 * The length of (x, y), for finite numbers: `Math.hypot(x, y)` to the last bit, computed as V8 computes it (scaled by the
 * larger of the two). The builtin is many times slower and allocates for each call; it was a tenth of what `toGL`
 * allocated (#3384). `Math.sqrt(x * x + y * y)` differs in the last bit for some lengths, and that moves the angle of a
 * vertex of a round join from pi to -pi.
 */
export function hypot(x: number, y: number) {
    const ax = Math.abs(x), ay = Math.abs(y), m = Math.max(ax, ay);
    if (!m) return m;
    const a = ax / m, b = ay / m;
    return Math.sqrt(a * a + b * b) * m;
}

/**
 * The point [x, y] of the label of a polygon, by the method of `findPoleOfInaccessibility` of MapLibre GL JS: the point that is
 * farthest from the rings, to `precision` tile units, or the centroid of the outer ring when it is inside and as good to
 * `precision` (#5533). `ends` has the end of each ring of `c`: the outer ring, then the holes. The squares of the search are in the
 * order of the queue there (`tinyqueue`), because a symmetrical polygon has several such points. The polygons of a tile share the
 * work of `tile.left` (steps times numbers of `c`), and a polygon has 16 steps when none is left (#5550). Labels on all
 * 1,611 polygons of `landcover` of a tile of OpenFreeMap (zoom 7, shown at 10) take 2.6e7.
 * With `whole`, `tile.left` is also charged for the squares at the start, and the search ends when none is left: the result
 * then has no meaning.
 */
export function pole(c: number[], ends: number[], precision: number, tile = {left: 5e6}, whole?: boolean): number[] {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, j = ends[0] - 1; i < ends[0]; j = i++) {
        const x = c[i * 2], y = c[i * 2 + 1], u = c[j * 2], v = c[j * 2 + 1], k = x * v - u * y;
        a += k * 3; cx += (x + u) * k; cy += (y + v) * k;
    }
    const queue: number[][] = [], [x0, y0, x1, y1] = boxOf(c, 0, ends[0]);
    /** Puts the square around (x, y) into the queue: its center, its half side, the distance of its center from the rings (below 0 outside), and the greatest distance that a point of it can have. */
    const push = (x: number, y: number, h: number) => {
        let inside = -1, d = Infinity, i = 0, k = queue.length;
        for (const end of ends) for (let j = end - 1; i < end; j = i++) {
            const ax = c[i * 2], ay = c[i * 2 + 1], w = c[j * 2] - ax, v = c[j * 2 + 1] - ay;
            if (ay > y !== c[j * 2 + 1] > y && x < w * (y - ay) / v + ax) inside = -inside;
            const l = w * w + v * v, m = (x - ax) * w + (y - ay) * v, t = m > 0 ? m < l ? m / l : 1 : 0, dx = w * t + ax - x, dy = v * t + ay - y, e = dx * dx + dy * dy;
            if (e < d) d = e;
        }
        d = Math.sqrt(d) * inside;
        const max = d + h * Math.SQRT2;
        // (A step is 4 squares.)
        if (whole) tile.left -= c.length / 4;
        for (let up; k && queue[up = k - 1 >> 1][4] < max; k = up) queue[k] = queue[up];
        return queue[k] = [x, y, h, d, max];
    };
    const middle = push(cx / a, cy / a, 0), side = Math.min(x1 - x0, y1 - y0);
    let best = middle;
    const good = (d: number) => middle[3] > 0 && d - middle[3] <= precision;
    queue.pop();
    // (No point is farther from the rings than half the smaller side of the box: most convex polygons need no search. Tiles come from
    // other parties: about 256 squares at the start, and an end to the search of a polygon with very many points.)
    const step = Math.max(side, (x1 - x0 + y1 - y0) / 256);
    if (!good(side / 2)) for (let x = x0; x < x1; x += step) for (let y = y0; y < y1 && !(whole && tile.left < 0); y += step) push(x + step / 2, y + step / 2, step / 2);
    for (let left = Math.min(5e6, Math.max(tile.left, c.length * 16)) / c.length; queue.length && left > 0 && !(whole && tile.left < 0); left--, tile.left -= whole ? 0 : c.length) {
        const [x, y, half, d, max] = queue[0], last = queue.pop()!, h = half / 2;
        if (d > best[3] || !best[3]) best = [x, y, h, d];
        const n = queue.length;
        for (let k = 0, b; k < n; k = b) {
            b = k * 2 + 1;
            if (b + 1 < n && queue[b + 1][4] > queue[b][4]) b++;
            if (b >= n || queue[b][4] <= last[4]) { queue[k] = last; break; }
            queue[k] = queue[b];
        }
        if (max - best[3] > precision) for (const v of [-h, h]) for (const u of [-h, h]) push(x + u, y + v, h);
    }
    return good(best[3]) ? middle : best;
}

/**
 * The part of a polygon (as for `pole`) with x (`axis` 0) or y (`axis` 1) up to `at` (`side` 1) or from it (`side` -1). A ring
 * that has no area there is left out, and with the outer ring the holes go too.
 */
function sideOf(c: number[], ends: number[], axis: number, at: number, side: number): [number[], number[]] {
    const out: number[] = [], to: number[] = [];
    let i = 0;
    for (const end of ends) {
        const from = out.length;
        for (let j = end - 1; i < end; j = i++) {
            const a = c[j * 2 + axis], b = c[i * 2 + axis], o = c[j * 2 + 1 - axis], within = (b - at) * side <= 0;
            if ((a - at) * side <= 0 !== within) { const v = o + (c[i * 2 + 1 - axis] - o) * (at - a) / (b - a); out.push(axis ? v : at, axis ? at : v); }
            if (within) out.push(c[i * 2], c[i * 2 + 1]);
        }
        if (Math.abs(ringArea(out, from / 2, out.length / 2)) > 1) to.push(out.length / 2);
        else if (from) out.length = from;
        else break;
    }
    return [out, to];
}

/**
 * The places of the labels of a polygon that MapLibre GL JS cuts into the k by k squares of a tile with 1/32 of a square around
 * each (`sliceVectorTileLayer`): the `pole` of each piece, where it is inside the square of the piece. Tiles come from other
 * parties: all the work and the labels of the polygons of a tile come out of `cut`. A polygon that does not fit into what is
 * left, or that has no such place, gives nothing, and it then has its one label.
 */
function piecePoles(c: number[], ends: number[], k: number, cut: {left: number; labels: number}): number[][] | undefined {
    // (Cutting reads each point about this often. A polygon with too many points takes nothing from the next one.)
    if (c.length * 12 > cut.left) return;
    const out: number[][] = [], least = EXTENT / k, pad = least / 32;
    const side = (part: [number[], number[]], axis: number, at: number, to: number) => {
        cut.left -= part[0].length;
        return sideOf(...part, axis, at, to);
    };
    // (Halves of halves, so that a coast with many points is not read again for each square.)
    const halve = (part: [number[], number[]], x: number, y: number, w: number, h: number) => {
        if (!part[1].length || cut.left < 0 || out.length > cut.labels) return;
        if (w > least) {
            const axis = w > h ? 0 : 1, half = w / 2, at = (axis ? y : x) + half;
            if (axis) h = half; else w = half;
            halve(side(part, axis, at + pad, 1), x, y, w, h);
            halve(side(part, axis, at - pad, -1), axis ? x : at, axis ? at : y, w, h);
            return;
        }
        cut.left -= 500;
        const p = pole(...part, least / 512, cut, true);
        if (p[0] >= x && p[0] < x + w && p[1] >= y && p[1] < y + h) out.push(p);
    };
    let all: [number[], number[]] = [c, ends];
    for (const axis of [0, 1]) for (const to of [1, -1]) all = side(all, axis, to > 0 ? EXTENT + pad : -pad, to);
    halve(all, 0, 0, EXTENT, EXTENT);
    if (cut.left < 0 || !out.length || out.length > cut.labels) return;
    cut.labels -= out.length;
    return out;
}

/**
 * Yields [x, y, angle, length, (anchor index in path, ...path)] label anchors for one line. `ds` has the distances along
 * the line of its anchors: none or an empty list for the middle of the line. The points
 * of the path are rounded to `1 / grid` of a tile unit: an over-zoomed tile keeps the precision of the deeper tile that
 * MapLibre GL JS makes of it, or a gentle slope becomes flat steps.
 */
export function anchors(c: number[], window: number, ds?: number[], grid = 1): number[][] & {line?: number[]} {
    // (The distance along the line at each point, so that a place on a long line is found by a binary search.)
    const run = [0];
    for (let i = 1; i < c.length / 2; i++) run.push(run[run.length - 1] + hypot(c[i * 2] - c[i * 2 - 2], c[i * 2 + 1] - c[i * 2 - 1]));
    const len = run[run.length - 1];
    if (!len) return [];
    /** The first point (at least 1) at or past the distance `d`. */
    const after = (d: number) => {
        let lo = 1, hi = run.length - 1;
        while (lo < hi) { const m = (lo + hi) >> 1; if (run[m] < d) lo = m + 1; else hi = m; }
        return lo;
    };
    const at = (d: number): [number, number] => {
        const i = after(d), seg = run[i] - run[i - 1];
        if (d > len || !seg) return [c[i * 2], c[i * 2 + 1]];
        const t = (d - run[i - 1]) / seg;
        return [c[i * 2 - 2] + (c[i * 2] - c[i * 2 - 2]) * t, c[i * 2 - 1] + (c[i * 2 + 1] - c[i * 2 - 1]) * t];
    };
    // (An empty list of distances stands for the middle of the line, for `line-center`.)
    if (!ds?.length) ds = [len / 2];
    const out: number[][] & {line?: number[]} = [], snap = (v: number) => Math.round(v * grid) / grid;
    for (const d of ds) {
        const span = Math.min(d, len - d, 250);
        const [x, y] = at(d), [ax, ay] = at(d - span), [bx, by] = at(d + span);
        const anchor = [x, y, Math.atan2(by - ay, bx - ax), len];
        if (window === Infinity) {
            // The whole line, once for all its anchors, and no copy for each: then the first point past the anchor, and the anchor.
            out.line ??= c.map(snap);
            anchor.push(after(d), snap(x), snap(y));
        } else if (window > 0) {
            // The stretch of line around the anchor, for text that follows the curve: its points, then the index of the anchor among them.
            // (Not `Math.max(0, d - window)`: JavaScriptCore compiles that for whole numbers when most anchors are near the
            // start of their line, and throws the code away at each fraction, again and again (#3488).)
            const d0 = d > window ? d - window : 0, d1 = Math.min(len, d + window), path = [...at(d0)];
            let index = -1;
            for (let k = Math.max(1, after(d0) - 1); k < run.length && run[k - 1] < d1; k++) {
                if (index < 0 && d <= run[k] && d >= run[k - 1]) { index = path.length / 2; path.push(x, y); }
                if (run[k] > d0 && run[k] < d1 && run[k] !== d) path.push(c[k * 2], c[k * 2 + 1]);
            }
            if (index < 0) { index = path.length / 2; path.push(x, y); }
            path.push(...at(d1));
            anchor.push(index, ...path.map(snap));
        }
        out.push(anchor);
    }
    return out;
}

/** The box around the points `s` to `e` of `c`: the least x and y, then the greatest. */
export function boxOf(c: ArrayLike<number>, s = 0, e = c.length / 2): number[] {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = s * 2; i < e * 2; i += 2) { const x = c[i], y = c[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
}

function ringArea(c: ArrayLike<number>, start: number, end: number) {
    let a = 0;
    for (let i = start, j = end - 1; i < end; j = i++) a += (c[j * 2] - c[i * 2]) * (c[i * 2 + 1] + c[j * 2 + 1]);
    return a;
}

/**
 * Puts the values that every feature of a layer has alike on one object behind the values of each feature (`behind` of each
 * piece of `buildTile`), so that the copy between threads sends them once (see `packLabels`, #4563). It runs before a label
 * is made: an object behind another is slow to read in V8, and packLabels would read each value of each feature from it.
 * (`buildTile` reads the values of a feature from `base`: each tile has new objects behind, and the optimized code of
 * `buildTile` lost its place when it read a value through one, as with the kinds of arrays in #3361.)
 */
function alikeBehind(pieces: {base: object; behind: object}[]) {
    const bases: object[] = [], seen = new Set<object>();
    for (const q of pieces) if (!seen.has(q.base)) { seen.add(q.base); bases.push(q.base); }
    const [same, rests] = factor(bases);
    if (!Object.keys(same).length) return;
    const behind = new Map<object, object>();
    for (let i = 0; i < bases.length; i++) behind.set(bases[i], Object.assign(Object.create(same), rests[i]));
    for (const q of pieces) q.behind = behind.get(q.base)!;
}
/**
 * Labels as sent between threads: for each layer the shared part of each feature's labels once, then each label's own
 * values. The values that every shared part of the layer has alike, and those that every label has alike, are sent once
 * (`same`), and each shared part and each label has only its other values (#4563).
 */
export type PackedLabels = Record<string, {shared: object[]; own: [number, object][]; same: [object, object]}>;
/** Whether two values of a label are equal: the same value (NaN too: `text-radial-offset` without a value), or arrays or objects of one kind with equal entries. */
function equal(a: any, b: any): boolean {
    if (Object.is(a, b)) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a)) {
        if (!Array.isArray(b) || a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) if (!equal(a[i], b[i])) return false;
        return true;
    }
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    let n = 0;
    for (const k in a) { n++; if (!Object.hasOwn(b, k) || !equal(a[k], b[k])) return false; }
    for (const k in b) n--;
    return n === 0;
}
/**
 * The values that all of `objects` have alike, and for each object its other values. The copy between threads writes
 * each value of each object, and the shared part of a label has about 30 values (its color, halo and offset each an
 * array), of which a layer whose values do not depend on the feature has two or three of its own: the text, the number
 * of the feature and its image. With the values sent once, reading the labels of a dense tile from the message took 3.8 ms
 * in place of 8.3 ms (Node on an M4), and 2 to 4 ms in place of up to 14 ms of the page thread in a frame of a pan at Cairo
 * with the CPU slowed four times (#4563). Objects whose fields are not the same in the same order are sent as they are.
 */
function factor(objects: object[]): [object, object[]] {
    const same: Record<string, unknown> = {}, first = objects[0], keys = first ? Object.keys(first) : [], n = keys.length;
    if (objects.length < 2) return [same, objects];
    const rows = objects.map(o => Object.values(o)), head = rows[0];
    for (const o of objects) {
        const k = Object.keys(o);
        if (k.length !== n) return [{}, objects];
        for (let i = 0; i < n; i++) if (k[i] !== keys[i]) return [{}, objects];
    }
    const differ: number[] = [];
    for (let i = 0; i < n; i++) {
        const v = head[i];
        let alike = true;
        for (const r of rows) if (!equal(r[i], v)) { alike = false; break; }
        if (alike) same[keys[i]] = v; else differ.push(i);
    }
    return [same, rows.map(r => { const rest: Record<string, unknown> = {}; for (const i of differ) rest[keys[i]] = r[i]; return rest; })];
}
/** Prepares labels for posting to another thread (which copies only an object's own values, not what is behind it). */
export function packLabels(labels: Record<string, LabelSrc[]>): PackedLabels {
    const out: PackedLabels = Object.create(null);
    for (const id in labels) {
        const shared: object[] = [], index = new Map<object, number>();
        let sharedSame: object = {};
        const own = labels[id].map((l): [number, object] => {
            const behind = Object.getPrototypeOf(l);
            if (behind === Object.prototype) return [-1, l];
            let i = index.get(behind);
            if (i === undefined) {
                // (The values that the features of the layer have alike: see `buildTile`.)
                const all = Object.getPrototypeOf(behind);
                if (all !== Object.prototype) sharedSame = all;
                index.set(behind, i = shared.push(behind) - 1);
            }
            return [i, {...l}];
        });
        const [ownSame, ownRest] = factor(own.map(o => o[1]));
        out[id] = {shared, own: own.map((o, n) => [o[0], ownRest[n]]), same: [sharedSame, ownSame]};
    }
    return out;
}
/** Rebuilds each label as one object of one shape (see `labelShape`), because engines read an object whose prototype was set afterwards many times slower (#332). */
export function unpackLabels(packed: PackedLabels): Record<string, LabelSrc[]> {
    const out: Record<string, LabelSrc[]> = Object.create(null);
    for (const id in packed) {
        const {shared, own, same: [sharedSame, ownSame]} = packed[id];
        // Each label is a copy of a label of the values of the layer, made by `labelShape`, with the values of its feature and
        // its own written over them: a copy keeps the hidden class of its label, and writing a field that it has keeps it too.
        // (A label of four spreads took three times as long.) Own values come over shared ones, as the prototype of a label
        // in the worker gives them.
        const all = labelShape({...sharedSame, ...ownSame} as LabelSrc), alone = labelShape(ownSame as LabelSrc);
        out[id] = own.map(([i, o]) => i < 0 ? Object.assign({...alone}, o) : Object.assign({...all}, shared[i], ownSame, o));
    }
    return out;
}

/** `text-overlap` / `icon-overlap` ('never', 'always', 'cooperative') take precedence over the older allow-overlap flags. */
export const overlaps = (mode: string, allow: unknown): Overlap => mode === 'cooperative' ? 2 : +(mode ? mode !== 'never' : !!allow) as Overlap;
/** 0: the symbol overlaps nothing (`never`); 1: it overlaps each symbol (`always`); 2: it overlaps the symbols that are 1 or 2 (`cooperative`, #5496). */
export type Overlap = 0 | 1 | 2;

/** `text-justify` as a number; `auto` follows the side the text is anchored on. */
export function justification(justify: string, anchor: string): number {
    const side = justify === 'auto' ? anchor : justify;
    return side.includes('left') ? -1 : side.includes('right') ? 1 : 0;
}

/**
 * How a tile is built for the globe: cells a side, whether the tile touches the north or south edge of the world, and
 * whether a point of a heatmap is a grid of corners (see `tessellate`).
 */
export interface GlobeBuild { grid: number; north?: boolean; south?: boolean; heat?: boolean }
/** A `GlobeBuild` with the code of the cut, the part `subdivide` of the worker (see `toGL`). */
export type GlobeCut = GlobeBuild & Pick<typeof import('./subdivide.ts'), 'cutFill' | 'cutLine' | 'cutRings' | 'globeFill'>;

/**
 * Cells a side for a tile of zoom `tileZ` that is built for the zoom `zoom` (higher for an overzoomed tile), and 0 from
 * zoom 12, where the globe has turned into Mercator. One cell then spans 360° / (40 · √2^zoom), so its chord lies about
 * half a pixel under the sphere one zoom level past `zoom`: 40, 20, 10, 5, 3 and 1 cells at zoom 0, 2, 4, 6, 8 and 10.
 */
export function globeGrid(tileZ: number, zoom = tileZ): number {
    return zoom >= 12 ? 0 : Math.min(128, Math.max(1, Math.round(40 * 2 ** (zoom / 2 - tileZ))));
}

/**
 * The field `globe` of the request for a tile (`id`, built for `zoom`), or undefined when the tile needs no cut. A point
 * of a heatmap is a grid of corners below zoom 6 only: from there, the chord of one quad of the default radius (30
 * pixels) lies less than 0.15 pixel under the sphere, and the grid would cost 6 times the buffers for nothing (#1824).
 */
export function globeBuild(id: {z: number; y: number}, zoom = id.z): GlobeBuild | undefined {
    const grid = globeGrid(id.z, zoom), north = id.y === 0, south = id.y === 2 ** id.z - 1;
    // (A tile with one cell is still cut at its border: see `BORDER`.)
    return grid ? {grid, north, south, heat: zoom < 6} : undefined;
}

/**
 * Expands a neutral batch into vertex and index buffers for the GPU. With `globe` (a map that can show the globe),
 * fills and lines are cut along a grid first (see subdivide.ts); without it the result is what it always was.
 */
export function tessellate(b: Batch, globe?: GlobeCut, /** Gets the groups of the triangles, for `cellsOf` (not for a tile that is cut for the globe). */ groups?: Groups): GLBatch | null {
    // (A line with heights is not cut at the grid of the globe yet: its segments are straight between its points.)
    if (globe && b.type !== 'circle' && !b.height) return b.type === 'fill' ? globe.globeFill(b, globe) : tessellateLine(b.geom.heights ? b : {...b, geom: globe.cutRings(b.geom, globe, false)});
    const {coords, ringEnds, featEnds} = b.geom;
    if (b.type === 'circle') {
        // Four vertices per point (position plus which corner), drawn as ordinary indexed triangles. Instancing would
        // be more compact but is many times slower on software renderers (about 30 times in SwiftShader, #1824).
        // On a globe below zoom 6 (see `globeBuild`), a point of a heatmap is a grid of 4 × 4 corners, as in MapLibre GL JS
        // (granularity 3 of its CircleBucket): the corners lie on the sphere, and the four corners of one quad would cut
        // under it, which moves the bump toward the center of the globe. Its corners are in sevenths. (A grid of 3 × 3
        // is 1.3 % off the render test projection/globe/heatmap.)
        const grid = !!globe?.heat && b.heat, g = grid ? 4 : 2, v = g * g, e = grid ? [-7, -3, 3, 7] : [-1, 1];
        // (A point in halves of a tile unit (GeoJSON, see `sliceGeoJSON`) keeps them: its vertices are floats then.)
        const n = ringEnds.length, k = b.geom.half ? 2 : 1, pos = new (k > 1 ? Float32Array : Int16Array)(n * v * 4), idx = new Uint32Array(n * (g - 1) ** 2 * 6), feats = new Uint32Array(n * v), hs = b.geom.heights, h = hs && new Float32Array(n * v);
        for (let f = 0, r = 0; f < featEnds.length; f++) {
            for (; r < featEnds[f]; r++) {
                const i = ringEnds[r] - 1, o = r * v;
                feats.fill(f, o, o + v);
                h?.fill(hs![i], o, o + v);
                // (Number by number: a list for each corner took more than half of the time of this loop.)
                const x = coords[i * 2] / k, y = coords[i * 2 + 1] / k;
                for (let c = 0, q = o * 4; c < v; c++) { pos[q++] = x; pos[q++] = y; pos[q++] = e[c % g]; pos[q++] = e[c / g | 0]; }
                if (!grid) { const q = r * 6; idx[q] = o; idx[q + 1] = idx[q + 3] = o + 1; idx[q + 2] = idx[q + 5] = o + 2; idx[q + 4] = o + 3; }
                else for (let c = 0; c < 9; c++) { const q = o + (c / 3 | 0) * 4 + c % 3; idx.set([q, q + 5, q + 1, q, q + 4, q + 5], (r * 9 + c) * 6); }
            }
        }
        const each = <T extends Uint8Array | Float32Array>(a?: T) => perVertex(a, feats, featEnds.length);
        let runs: number[] | undefined;
        b.keys?.forEach((key, f) => { if (runs && runs[runs.length - 1] === key) runs[runs.length - 2] = featEnds[f] * 6; else (runs ??= []).push(featEnds[f] * 6, key); });
        return {type: 'circle', runs, pos, idx, h, color: each(b.color), color1: each(b.color1), radius: each(b.radius), radius1: each(b.radius1), stroke: each(b.stroke), sb: each(b.sb), feat: each(b.feat), featMask: b.featMask, stroke1: each(b.stroke1), ...grid && {grid}};
    }
    if (b.type === 'fill') {
        if (b.height) return tessellateExtrusion(b, globe, groups);
        const color = b.color ? new Uint8Array(coords.length * 2) : undefined, color1 = b.color1 ? new Uint8Array(coords.length * 2) : undefined, edge = b.edge ? new Uint8Array(coords.length * 2) : undefined, edge1 = b.edge1 ? new Uint8Array(coords.length * 2) : undefined, opacity = b.opacity ? new Uint8Array(coords.length / 2) : undefined, pi = b.pi ? new Uint8Array(coords.length / 2) : undefined, pos = b.geom.half ? Float32Array.from(coords, t => t / 2) : coords as Int16Array;
        // (The indices go into a typed array that grows, and `polygon` is made once for the batch, not for each feature:
        // lists of numbers and closures were much of what the tile workers allocate; #3381.)
        let idx = new Uint32Array(Math.max(64, coords.length * 3)), used = 0, f = 0;
        const polygon = (p0: number, p1: number, holes: number[]) => {
            // (The box has the holes too: in a polygon that is not valid a hole can lie outside the outer ring.)
            if (groups) group(groups, used, coords, p0, p1, b.geom.half ? 2 : 1);
            // (A line of two points has no area and one edge, which MapLibre GL JS draws: a triangle of no area keeps it.)
            const cut = earcut(coords.subarray(p0 * 2, p1 * 2) as any, holes), tris = cut.length ? cut : [0, 0, 0];
            if (used + tris.length > idx.length) { const more = new Uint32Array(Math.max(idx.length * 2, used + tris.length)); more.set(idx); idx = more; }
            for (let i = 0; i < tris.length; i++) idx[used++] = tris[i] + p0;
            if (color) spread(color, b.color!, f, p0, p1);
            if (color1) spread(color1, b.color1!, f, p0, p1);
            if (edge) spread(edge, b.edge!, f, p0, p1);
            if (edge1) spread(edge1, b.edge1!, f, p0, p1);
            opacity?.fill(b.opacity![f], p0, p1);
            pi?.fill(b.pi![f], p0, p1);
        };
        for (; f < featEnds.length; f++) eachPolygon(b.geom, f, polygon);
        if (!used) return null;
        // Without multisampling, triangle edges are jagged; a one-pixel line along every polygon edge smooths them
        // (and carries the outline color when the style sets one). Edges wholly outside the tile, which clipping at the
        // buffer creates, are skipped. An edge on the tile border is kept, as MapLibre GL JS draws it: both neighbor tiles
        // have it, and the clip of the fragment shader gives each of its pixels to one tile (#2464).
        let edges: Uint32Array | undefined;
        if (b.antialias !== false || b.outline) {
            // (A ring has as many edges as points, two numbers each.)
            const list = new Uint32Array(coords.length), out = (i: number, j: number, k: number) => (pos[i * 2 + k] < 0 && pos[j * 2 + k] < 0) || (pos[i * 2 + k] > EXTENT && pos[j * 2 + k] > EXTENT);
            let n = 0;
            for (let r = 0; r < ringEnds.length; r++) {
                const s = r ? ringEnds[r - 1] : 0, e = ringEnds[r];
                for (let i = s, j = e - 1; i < e; j = i++) if (!out(i, j, 0) && !out(i, j, 1)) { list[n++] = j; list[n++] = i; }
            }
            edges = list.slice(0, n);
        }
        return {type: 'fill', pos, idx: idx.slice(0, used), color, color1, opacity, pi, edges, edge, edge1};
    }

    return tessellateLine(b, groups);
}

/** Copies the four bytes of the feature `f` of `from` to the points `p0` to `p1` of `to` (a loop: a view for each point allocates). */
function spread(to: Uint8Array, from: Uint8Array, f: number, p0: number, p1: number) {
    const a = from[f * 4], b = from[f * 4 + 1], c = from[f * 4 + 2], d = from[f * 4 + 3];
    for (let i = p0 * 4, e = p1 * 4; i < e; i += 4) { to[i] = a; to[i + 1] = b; to[i + 2] = c; to[i + 3] = d; }
}

/** Whether one of the first `n` numbers of `c` is not whole (in a loop: it runs for each fill layer of each tile). */
function fractional(c: Float64Array, n: number): boolean {
    for (let i = 0; i < n; i++) if (c[i] % 1) return true;
    return false;
}

/**
 * The geometry of a feature (see `geometry` in `buildTile`): its rings are `ringEnds[r0]` to `ringEnds[r1 - 1]`, which
 * give the end of each ring in points of `coords`, and its first ring starts at the point `p0`.
 */
export interface Geometry { coords: number[]; ringEnds: number[]; p0: number; r0: number; r1: number }

/** The feature of a label with the method that gives its geometry, at the extent that `within` and `distance` ask for, to those two. */
export const withRings = (f: CameraFeature): Feature => { const {coords, ends} = f.rings!; return {...f, geometry(extent: number, c: number[], e: number[]) { const o = c.length / 2, k = extent / EXTENT; for (const v of coords) c.push(v * k); for (const n of ends) e.push(n + o); return 0; }} as Feature; };

/** A feature for the filter of a symbol layer that reads the camera, which the placement evaluates with, for `within` and `distance`, a copy of the geometry `g` (#3803). */
function cameraFeature(f: Feature, g?: Geometry): CameraFeature {
    return {type: f.type, id: f.id, properties: f.properties, rings: g && {coords: g.coords.slice(2 * g.p0, 2 * (g.r1 > g.r0 ? g.ringEnds[g.r1 - 1] : g.p0)), ends: g.ringEnds.slice(g.r0, g.r1).map(n => n - g.p0)}};
}

/** The first `n` numbers of `c`, rounded, as an Int16Array (in a loop: `from` with a mapping function is about 30 times slower in V8). */
function rounded(c: Float64Array, n: number): Int16Array {
    const out = new Int16Array(n);
    for (let i = 0; i < n; i++) out[i] = Math.round(c[i]);
    return out;
}

/** A copy of `a` with room for at least `n` numbers: twice as long, or longer. */
function more<T extends Float64Array | Uint32Array | Uint8Array>(a: T, n: number): T {
    const out = new (a.constructor as new (length: number) => T)(Math.max(n, a.length * 2));
    out.set(a);
    return out;
}

/**
 * Coordinates in halves of a tile unit, rounded and clamped to int16: 4 bytes a point, as whole units. A line needs no
 * more: MapLibre GL JS rounds every vertex of a GeoJSON tile, where a line is clipped too, to whole units of a tile 8192
 * wide.
 */
function halves(c: Float64Array, n: number): Int16Array {
    const out = new Int16Array(n);
    for (let i = 0; i < n; i++) { const t = Math.round(c[i] * 2); out[i] = t < -32768 ? -32768 : t > 32767 ? 32767 : t; }
    return out;
}

/**
 * Splits a feature's rings into polygons (an outer ring followed by its holes) and reports each as a point range
 * plus hole offsets, the form earcut wants. Ring direction relative to the first ring tells outers from holes.
 */
export function eachPolygon(g: Geom, f: number, cb: (p0: number, p1: number, holes: number[]) => void) {
    const {coords, ringEnds, featEnds} = g, first = f ? featEnds[f - 1] : 0, last = featEnds[f];
    let polyStart = first, outerSign = 0;
    const flush = (endRing: number) => {
        if (endRing <= polyStart) return;
        const p0 = polyStart ? ringEnds[polyStart - 1] : 0, holes: number[] = [];
        for (let h = polyStart; h < endRing - 1; h++) holes.push(ringEnds[h] - p0);
        cb(p0, ringEnds[endRing - 1], holes);
    };
    for (let r = first; r < last; r++) {
        const area = ringArea(coords as Int16Array, r ? ringEnds[r - 1] : 0, ringEnds[r]);
        if (!area) continue;
        const sign = area > 0 ? 1 : -1;
        if (!outerSign) outerSign = sign;
        if (sign === outerSign && r > polyStart) { flush(r); polyStart = r; }
    }
    flush(last);
}

/**
 * The fourth value of a building vertex says which face it is on. A roof is ROOF. A wall is the angle of its normal
 * (0 to 2 pi), plus WALL_TOP at the top edge, plus WALL_OTHER times the height of the other end of the wall in whole
 * meters: the light on a wall depends on the base and the height together.
 */
export const ROOF = -1, WALL_TOP = 8, WALL_OTHER = 16;

/**
 * Whether the edge from point j to point i of a ring runs along the edge of the buffer of the tile, where the clip of the
 * source cut the polygon. Such an edge gets no wall, as in MapLibre GL JS (`isBoundaryEdge`): buildings are not cut at the
 * edge of the tile, so the wall would stand inside the building, in the part that the next tile draws.
 */
const buffer = (c: ArrayLike<number>, i: number, j: number) => c[i * 2] === c[j * 2] && (c[i * 2] < 0 || c[i * 2] > EXTENT) || c[i * 2 + 1] === c[j * 2 + 1] && (c[i * 2 + 1] < 0 || c[i * 2 + 1] > EXTENT);

/**
 * Whether the points s to e of a ring all lie on one side outside the tile, in its buffer. MapLibre GL JS draws no such
 * polygon and no walls of such a ring (`isEntirelyOutside`): the next tile draws them, and here their centroid would lie
 * past the elevation tile under this tile (#2287).
 */
const outside = (c: ArrayLike<number>, s: number, e: number) => {
    const [x0, y0, x1, y1] = boxOf(c, s, e);
    return x1 < 0 || y1 < 0 || x0 > EXTENT || y0 > EXTENT;
};

/**
 * The numbers (int16) of a wall in `GLBatch.w`, which is a texture of WALL_ROW walls a row, with eight numbers in a texel (four int32): its
 * two corners on the ground in halves of a tile unit (x0, y0, x1, y1, seen from the outside), the heights of its base and
 * its top (two float32), the centroid of its polygon in tile units, its color and its color at the next zoom (four bytes
 * each; white without `Batch.color`), and two numbers that are not used.
 */
export const WALL = 16, WALL_ROW = 512;
/** The numbers of `n` walls, with the last row of the texture filled up when there are several. */
const wallTexture = (a: Int16Array, n: number) => { const out = new Int16Array((n > WALL_ROW ? Math.ceil(n / WALL_ROW) * WALL_ROW : n) * WALL); out.set(a.subarray(0, n * WALL)); return out; };

/**
 * Buildings: a roof at the feature's height and a wall under every edge. Each vertex says which way its face looks, for
 * the light. With `globe`, the roof is cut as a fill is (without the caps at the poles) and each wall is cut where its
 * edge crosses a line of the grid, as MapLibre GL JS does, so that both follow the sphere.
 */
/**
 * How many cells a tile has on a side for `tops` of its buildings: the height in meters of the tallest one in each cell. One more
 * row of cells on each side has what reaches past the tile. The near plane is in front of the nearest of these cells (`nearestWall`).
 */
export const TOPS = 32;
function tessellateExtrusion(b: Batch, globe?: GlobeCut, groups?: Groups): GLBatch | null {
    // (The geometry is in halves of a tile unit, as exact as in MapLibre GL JS, whose GeoJSON tiles are 8192 units wide:
    // a rounding to whole units moves an edge by up to 1/16 of a pixel and can leave a row of pixels out (#1803). The
    // vertices are floats, so they keep the halves.)
    let geom = b.geom;
    if (geom.half) { const from = geom.coords, coords = new Float32Array(from.length); for (let i = 0; i < from.length; i++) coords[i] = from[i] / 2; geom = {...geom, coords}; }
    // The buffers have room for the polygons of a tile that is not cut for the globe (a vertex for each point on the
    // roof and four for its wall, and 9 indices a point; `room` adds more for a polygon with many holes), so they are filled without a copy: a tile of a city
    // has hundreds of thousands of these numbers, and lists that grow were a third of the time of this function.
    const {featEnds} = geom, points = geom.coords.length / 2;
    // (A plain wall is one record of a texture, and not four vertices and six indices. The other walls keep their vertices.
    // Each device has textures of 2048 rows, so a tile with more points than fit there keeps its vertices too.)
    const plain = !globe && !b.shape && !b.ed && !b.smooth && points <= WALL_ROW * 2048, wi = new Int16Array(plain ? points * WALL : 0), wf = new Float32Array(wi.buffer), wallFeats = new Uint32Array(plain ? points : 0), wallGroups: Groups | undefined = plain && groups ? {a: new Float64Array(0), n: 0} : undefined;
    const tops = new Float32Array((TOPS + 2) ** 2), cellOf = (v: number) => Math.min(TOPS + 1, Math.max(0, Math.floor(v * TOPS / EXTENT) + 1));
    let walls = 0;
    const each = plain ? 1 : 5;
    let pos = new Float32Array(points * 2 * each), v = new Float32Array(points * 2 * each), idx = new Uint32Array(points * (plain ? 3 : 9)), feats = new Uint32Array(points * each), ed = new Float32Array(b.ed ? points * 5 : 0), c = new Int16Array(points * 2 * each);
    let count = 0, used = 0;
    // fill-extrusion-roof-shape: four numbers a vertex (see `GLBatch` of the extrusions), -1 first where a vertex is not on a roof shape.
    const shapes = !!b.shape && !globe;
    let rs = new Float32Array(shapes ? points * 20 : 0).fill(-1);
    const grow = <T extends Float32Array | Uint32Array | Int16Array>(a: T, n: number): T => { const out = new (a.constructor as new (n: number) => T)(n); out.set(a); return out; };
    /** Makes room for `nv` more vertices and `ni` more indices. */
    const room = (nv: number, ni: number) => {
        if (count + nv > feats.length) {
            const n = Math.max(feats.length * 2, count + nv);
            pos = grow(pos, n * 2); v = grow(v, n * 2); feats = grow(feats, n); c = grow(c, n * 2);
            if (b.ed) ed = grow(ed, n);
            if (shapes) { const at = rs.length; rs = grow(rs, n * 4); rs.fill(-1, at); }
        }
        if (used + ni > idx.length) idx = grow(idx, Math.max(idx.length * 2, used + ni));
    };
    const other = (h: number) => WALL_OTHER * Math.floor(Math.min(60000, Math.max(0, h)));
    // (The values of the feature, for `polygon`, which is made once for the batch and not for each building. `dist` is
    // used again for each ring.)
    let f = 0, top = 0, bottom = 0, otherTop = 0, otherBottom = 0, open: number | undefined;
    const dist: number[] = [], ring: number[] = [];
    const polygon = (p0: number, p1: number, holes: number[]) => {
        let coords: ArrayLike<number> = geom.coords.subarray(p0 * 2, p1 * 2), bounds = ring;
        bounds.length = 0; bounds.push(0); for (let h = 0; h < holes.length; h++) bounds.push(holes[h]); bounds.push(p1 - p0);
        if (outside(coords, 0, bounds[1])) return;
        // (The box has the holes too: in a polygon that is not valid a hole can lie outside the outer ring.)
        if (groups) group(groups, used, coords, 0, p1 - p0, 1, Math.max(top, bottom));
        if (wallGroups) group(wallGroups, walls * 6, coords, 0, p1 - p0, 1, Math.max(top, bottom));
        const [x0, y0, x1, y1] = boxOf(coords, 0, p1 - p0);
        const high = Math.max(top, bottom);
        for (let y = cellOf(y0); y <= cellOf(y1); y++) for (let x = cellOf(x0), o = y * (TOPS + 2); x <= cellOf(x1); x++) if (high > tops[o + x]) tops[o + x] = high;
        const firstWall = walls;
        // On 3D terrain, MapLibre GL JS lifts each polygon by the ground at its centroid (the mean of its points,
        // without the closing point of a ring), so the roof stays flat and every part of a MultiPolygon has its own.
        // The centroid is that of the piece of the polygon in this tile, as in MapLibre GL JS, so it lies in the
        // elevation tile under this tile. The pieces of a building that crosses the edge of a tile can stand at
        // different heights; they overlap by the buffer, and the higher piece hides the step (#2287, #2314).
        const first = count;
        let cx = 0, cy = 0, cn = 0;
        for (let r = 0; r + 1 < bounds.length; r++) for (let i = bounds[r]; i < bounds[r + 1]; i++) {
            if (i === bounds[r + 1] - 1 && coords[i * 2] === coords[bounds[r] * 2] && coords[i * 2 + 1] === coords[bounds[r] * 2 + 1]) continue;
            cx += coords[i * 2]; cy += coords[i * 2 + 1]; cn++;
        }
        // fill-extrusion-roof-shape: the faces of the roof replace the flat roof (not on the cut for the globe).
        const rh = shapes && b.shape![f] ? b.rh![f] : NaN, shaped = shapes && b.shape![f] ? roofs.code!.roof(coords, bounds, b.shape![f], rh === -1 ? 1 : rh, b.dir![f] < 0 ? NaN : b.dir![f], b.upm!, earcut as any, b.hulls![f]?.()) : null;
        // (The second number of a vertex: the roof height in meters, clamped to the height of the building, or -1 minus that
        // height when the shader takes the roof height from the layer.)
        const span = Math.max(0, top - bottom), R = !shaped ? 0 : rh === -1 ? -1 - span : Math.min(shaped.height, span);
        if (shaped) {
            const sv = shaped.v, si = shaped.idx, base = count;
            room(sv.length / 5, si.length);
            for (let i = 0; i < sv.length; i += 5, count++) {
                const o = count * 4, k = count * 2; pos[k] = sv[i]; pos[k + 1] = sv[i + 1]; v[k] = top; v[k + 1] = ROOF; feats[count] = f;
                rs[o] = sv[i + 2]; rs[o + 1] = R; rs[o + 2] = sv[i + 3]; rs[o + 3] = sv[i + 4];
            }
            for (let i = 0; i < si.length; i++) idx[used++] = base + si[i];
        } else if (!open) {
            const roof = count, cut = globe && globe.cutFill([[{coords, holes}]], {grid: globe.grid}), at = cut ? cut.pos : coords, tris = cut ? cut.idx : earcut(coords as any, holes);
            room(at.length / 2, tris.length);
            for (let i = 0; i < at.length; i += 2, count++) { const k = count * 2; pos[k] = at[i]; pos[k + 1] = at[i + 1]; v[k] = top; v[k + 1] = ROOF; feats[count] = f; }
            for (let i = 0; i < tris.length; i++) idx[used++] = roof + tris[i];
        }
        // (A base above the height has walls too, as in MapLibre GL JS. They wind the other way, so the renderer draws their inside.)
        if (top === bottom) return centroid(first, cx, cy, cn);
        if (globe) {
            // (cutLine repeats the first point of a ring at its end: it is dropped.)
            const out: number[] = [], ends = [0];
            for (let r = 0; r + 1 < bounds.length; r++) { globe.cutLine(coords, bounds[r], bounds[r + 1], Math.max(1, globe.grid), out, !open); if (!open) out.length -= 2; ends.push(out.length / 2); }
            coords = out; bounds = ends;
        }
        p0 = 0;
        // The side of an edge that is outside depends on the direction of the outer ring.
        let area = 0;
        for (let i = p0, j = p0 + bounds[1] - 1; i < p0 + bounds[1]; j = i++) area += coords[j * 2] * coords[i * 2 + 1] - coords[i * 2] * coords[j * 2 + 1];
        const out = open || area >= 0 ? 1 : -1;
        for (let r = 0; r + 1 < bounds.length; r++) {
            const s = p0 + bounds[r], e = p0 + bounds[r + 1], n = e - s;
            if (outside(coords, s, e)) continue;
            dist.length = 0;
            // For fill-extrusion-pattern: the distance along the ring where each wall starts, counted from the
            // corner where MapLibre GL JS starts, so that the image on the walls lines up as it does there.
            for (let k = 1, d = 0; b.ed && k <= n; k++) {
                const i = s + k % n, j = s + k - 1, len = buffer(coords, i, j) ? 0 : hypot(coords[i * 2] - coords[j * 2], coords[i * 2 + 1] - coords[j * 2 + 1]);
                if (len && d + len > EXTENT * 4) d = 0; // (32768 units of MapLibre GL JS)
                dist.push(d); d += len;
            }
            room(n * 4, n * 6);
            for (let i = s, j = e - 1; i < e; j = i++) {
                const ax = coords[j * 2], ay = coords[j * 2 + 1], bx = coords[i * 2], by = coords[i * 2 + 1], len = hypot(bx - ax, by - ay);
                if (!len || open && i === s || buffer(coords, i, j)) continue;
                if (plain) {
                    const q = walls * WALL, k = out > 0 ? 0 : 2;
                    wi[q + k] = ax * 2; wi[q + k + 1] = ay * 2; wi[q + 2 - k] = bx * 2; wi[q + 3 - k] = by * 2;
                    if (wi[q + k] === ax * 2 && wi[q + k + 1] === ay * 2 && wi[q + 2 - k] === bx * 2 && wi[q + 3 - k] === by * 2) { wf[q / 2 + 2] = bottom; wf[q / 2 + 3] = top; wallFeats[walls++] = f; continue; }
                }
                // (With rounded corners, the light blends across the walls of a corner: see `facing` in round-corners.ts.)
                const facing = Math.atan2(-(bx - ax) * out, (by - ay) * out) + Math.PI, fa = b.smooth ? corners.code!.facing(coords, s, e, out, i - s, -1) : facing, fb = b.smooth ? corners.code!.facing(coords, s, e, out, i - s, 1) : facing;
                const low = fa + otherTop, high = fa + WALL_TOP + otherBottom, low1 = fb + otherTop, high1 = fb + WALL_TOP + otherBottom;
                const d = dist[(i - s + n - 1) % n] ?? 0;
                // Under a roof shape, the top of the wall follows the roof, in a piece between each two stops of `wall`.
                const stops = shaped ? shaped.wall(ax, ay, bx, by) : null;
                for (let k = 0; k + 2 < (stops ? stops.length : 3); k += 2) {
                if (k) room(4, 6);
                const t0 = stops ? stops[k] : 0, t1 = stops ? stops[k + 2] : 1, px = ax + (bx - ax) * t0, py = ay + (by - ay) * t0, qx = ax + (bx - ax) * t1, qy = ay + (by - ay) * t1;
                // The four corners of the wall: the two at the bottom, then the two at the top.
                const q = count, o = q * 4, w = q * 2;
                pos[w] = pos[w + 6] = px; pos[w + 1] = pos[w + 7] = py; pos[w + 2] = pos[w + 4] = qx; pos[w + 3] = pos[w + 5] = qy;
                v[w] = v[w + 2] = bottom; v[w + 4] = v[w + 6] = top;
                v[w + 1] = low; v[w + 3] = low1; v[w + 5] = high1; v[w + 7] = high;
                feats[q] = feats[q + 1] = feats[q + 2] = feats[q + 3] = f;
                if (b.ed) { ed[q] = ed[q + 3] = d + len * (1 - t0); ed[q + 1] = ed[q + 2] = d + len * (1 - t1); }
                if (stops) { rs[o + 8] = stops[k + 3]; rs[o + 12] = stops[k + 1]; rs[o + 9] = rs[o + 13] = R; }
                count += 4;
                // (The renderer draws one side of each face, so the outside of a wall winds as the roof does: a ring wound
                // the other way turns the two triangles round; see `drawLayers` in gl.ts.)
                idx[used] = idx[used + 3] = q;
                if (out > 0) { idx[used + 1] = q + 1; idx[used + 2] = idx[used + 4] = q + 2; idx[used + 5] = q + 3; }
                else { idx[used + 1] = idx[used + 5] = q + 2; idx[used + 2] = q + 1; idx[used + 4] = q + 3; }
                used += 6;
                }
            }
        }
        centroid(first, cx, cy, cn, firstWall);
    };
    /** Gives each vertex of the polygon from `first` its centroid. */
    const centroid = (first: number, cx: number, cy: number, cn: number, firstWall = walls) => { const x = Math.floor(cx / cn), y = Math.floor(cy / cn); for (let i = first; i < count; i++) { c[i * 2] = x; c[i * 2 + 1] = y; } for (let i = firstWall; i < walls; i++) { wi[i * WALL + 8] = x; wi[i * WALL + 9] = y; } };
    for (; f < featEnds.length; f++) {
        open = b.closed?.[f]; top = b.height![f]; bottom = b.base ? b.base[f] : 0; otherTop = other(top); otherBottom = other(bottom);
        eachPolygon(geom, f, polygon);
    }
    // (A ring without an area, such as a fence that is drawn as a line and back, has walls and no roof.)
    if (!used && !walls) return null;
    // (Nearly all geometry is in whole tile units, and 16-bit positions take half the memory. Float positions stay where one has a
    // fraction or lies outside the range of 16 bits.)
    let whole: Int16Array | Float32Array = new Int16Array(pos = pos.subarray(0, count * 2));
    for (let i = 0; i < pos.length; i++) if (whole[i] !== pos[i]) { whole = pos.slice(); break; }
    if (walls) {
        const bytes = new Uint8Array(wi.buffer), {color, color1 = color} = b;
        for (let i = 0; i < walls; i++) for (let k = 0, o = i * WALL * 2 + 20, q = wallFeats[i] * 4; k < 4; k++) { bytes[o + k] = color ? color[q + k] : 255; bytes[o + 4 + k] = color1 ? color1[q + k] : 255; }
    }
    return {type: 'extrusion', tops, pos: whole, v: v.slice(0, count * 2), idx: idx.slice(0, used), color: perVertex(b.color, feats.subarray(0, count), featEnds.length), color1: perVertex(b.color1, feats.subarray(0, count), featEnds.length), ed: b.ed ? ed.slice(0, count) : undefined, pi: perVertex(b.pi, feats.subarray(0, count), featEnds.length), roof: perVertex(b.roof, feats.subarray(0, count), featEnds.length), rs: shapes ? rs.slice(0, count * 4) : undefined, c: c.slice(0, count * 2), lift: b.lift, ...walls && {walls: {groups: wallGroups, batch: {type: 'extrusion', n: walls, w: wallTexture(wi, walls), pos: new Int16Array(0), v: new Float32Array(0), c: new Int16Array(0), idx: new Uint32Array(0), lift: b.lift} as GLBatch}}};
}

const ARC_STEP = Math.PI / 5;

/**
 * Lines: each vertex becomes a pair extruded along its normal in the vertex shader. Vertex layout is
 * x, y, normalX, normalY, side (-1..1 across the line, for edge antialiasing), distance along the line (for dashes).
 */
/**
 * A line vertex is 16 bytes: position x, y (int16, halves of a tile unit, so that a vertex is as exact as in MapLibre GL
 * JS, whose tiles are 8192 units wide); the direction to push it sideways (int16, times
 * LINE_NORMAL; it is longer than 1 at a mitred corner); which side of the line it is on (int16: its sign;
 * 0 at the middle of a fan; see `pair` for the outer vertex of a bevel and `fan` for the outer vertices of a fan); the `line-offset` of the feature when it is data-driven (int16, eighths of a pixel; else 0); and the distance along the line (float32, for dashes).
 */
/** The bytes of a vertex without the distance along the line, its last 4 bytes: only dashes and images read it (see `toGL`). */
export const LINE_THIN = 12;
export const LINE_VERTEX = 16, LINE_NORMAL = 8192;
/** Keeps in `Batch.feat` the numbers of each feature of the lists that are not 0 for some feature. */
function interleaveFeat(batch: Batch, lists: (number[] | null)[]) {
    const kept = lists.filter(d => d?.some(x => x)) as number[][], k = kept.length;
    if (!k) return;
    const feat = batch.feat = new Float32Array(kept[0].length * k);
    for (let j = 0; j < k; j++) for (let f = 0; f < kept[j].length; f++) feat[f * k + j] = kept[j][f];
    batch.featMask = lists.reduce((m, d, i) => d?.some(x => x) ? m | 1 << i : m, 0);
}

/** The numbers of each feature in `a` (the same count for each of `features`), once for each vertex, whose feature is in `feats`. */
function perVertex<T extends Uint8Array | Float32Array>(a: T | undefined, feats: ArrayLike<number>, features: number): T | undefined {
    if (!a) return;
    const k = a.length / features, out = new (a.constructor as new (length: number) => T)(feats.length * k);
    for (let i = 0, o = 0; i < feats.length; i++) for (let j = feats[i] * k, end = j + k; j < end; j++) out[o++] = a[j];
    return out;
}

/** The cosine of half the turn above which a corner is sharp: a turn of 75 degrees, as in MapLibre GL JS. */
const COS_SHARP = Math.cos(75 / 2 * Math.PI / 180), SQRT3 = Math.sqrt(3);

/** The values of `line-cap`, in the order of `Batch.caps`. */
export const LINE_CAPS = ['butt', 'round', 'square'];
/** The values of `line-join`, in the order of `Batch.joins`. */
export const LINE_JOINS = ['miter', 'bevel', 'round'];

/**
 * A line of a tile that MapLibre GL JS cuts into k by k tiles of a deeper zoom, cut at the edges of those tiles (`xs`,
 * `ys` in halves of a tile unit). MapLibre clips the line to each of its tiles and a buffer of 1/32 of that tile around
 * it, and the line distance of a dash starts at 0 where the line enters that buffer: the piece of each tile here starts
 * at that distance (`d0`). `cutA` and `cutB` say that the piece starts or ends at a cut, where it has no cap. A cut at a
 * point of the line moves a half unit along the line, so that the join at that point stays in one piece.
 */
function slices(xs: ArrayLike<number>, ys: ArrayLike<number>, n: number, k: number) {
    // (Past the buffer of the tiles at the edge is one more row of cells a side, -1 and k, so that a line that comes back
    // into the tile starts its distance again too.)
    const size = EXTENT * 2 / k, pad = size / 32, end = EXTENT * 2 + pad, cell = (v: number) => v < -pad ? -1 : v > end ? k : Math.max(0, Math.min(k - 1, Math.floor(v / size)));
    const edges = [-pad, end];
    for (let m = 1; m < k; m++) edges.push(m * size);
    const out: {xs: number[]; ys: number[]; d0: number; cutA: boolean; cutB: boolean}[] = [];
    let cur = {xs: [xs[0]], ys: [ys[0]], d0: 0, cutA: false, cutB: false}, cx = cell(xs[0]), cy = cell(ys[0]);
    for (let i = 0; i < n - 1; i++) {
        const ax = xs[i], ay = ys[i], ex = xs[i + 1] - ax, ey = ys[i + 1] - ay, len = hypot(ex, ey);
        // (Where the segment crosses an edge between two of the tiles: a place from 0 to 1 along it.)
        const ts = [1];
        for (const v of edges) for (const [a, e] of [[ax, ex], [ay, ey]]) { const t = (v - a) / e; if (t > 0 && t < 1) ts.push(t); }
        ts.sort((p, q) => p - q);
        let t0 = 0;
        for (const t1 of ts) {
            if (t1 - t0 < 1e-9) continue;
            const tm = (t0 + t1) / 2, nx = cell(ax + ex * tm), ny = cell(ay + ey * tm);
            if (nx !== cx || ny !== cy) {
                const t = t0 || Math.min(0.5, 1 / len) * t1, px = ax + ex * t, py = ay + ey * t;
                cur.xs.push(px); cur.ys.push(py); cur.cutB = true; out.push(cur);
                cx = nx; cy = ny;
                // The distance from where the line enters the buffer of the new tile, back from the cut.
                const x0 = cx * size - pad, x1 = (cx + 1) * size + pad, y0 = cy * size - pad, y1 = (cy + 1) * size + pad;
                let d0 = 0, qx = px, qy = py;
                for (let j = i, steps = 0; j >= 0 && steps < 1024; j--, steps++) {
                    const bx = xs[j], by = ys[j], dx = bx - qx, dy = by - qy;
                    let s = 1;
                    if (bx < x0) s = Math.min(s, (x0 - qx) / dx); else if (bx > x1) s = Math.min(s, (x1 - qx) / dx);
                    if (by < y0) s = Math.min(s, (y0 - qy) / dy); else if (by > y1) s = Math.min(s, (y1 - qy) / dy);
                    d0 += Math.max(0, s) * hypot(dx, dy) / 2;
                    if (s < 1) break;
                    qx = bx; qy = by;
                }
                cur = {xs: [px], ys: [py], d0, cutA: true, cutB: false};
            }
            t0 = t1;
        }
        cur.xs.push(xs[i + 1]); cur.ys.push(ys[i + 1]);
    }
    out.push(cur);
    return out;
}

function tessellateLine(b: Batch, groups?: Groups): GLBatch | null {
    // (Positions are in halves of a tile unit throughout, so that they stay small integers, which is faster; lengths are
    // in tile units.)
    const {coords, ringEnds, featEnds} = b.geom, k = b.geom.half ? 1 : 2;
    // (`feats`: the feature of each vertex, for the numbers of each feature; see `perVertex`. The indices, the features
    // and the colors of `progress` go into typed arrays that grow, as the vertices do: lists of numbers and their copy at
    // the end were a tenth of what the tile workers allocate, and its garbage collection was a tenth of their time; #3381.)
    // (A gradient keeps the opacity of each feature in the alpha of the colors, and its value at the next zoom in `color1`.)
    let idx = new Uint32Array(Math.max(64, coords.length * 3)), used = 0, feats = new Uint32Array(Math.max(64, coords.length * 2)), color = new Uint8Array(b.progress ? feats.length * 4 : 0), color1 = new Uint8Array(b.progress && b.color1 ? color.length : 0);
    /** Makes room for `n` more indices. */
    const room = (n: number) => { if (used + n > idx.length) { const more = new Uint32Array(Math.max(idx.length * 2, used + n)); more.set(idx); idx = more; } };
    const tri = (a: number, c: number, d: number) => { room(3); idx[used] = a; idx[used + 1] = c; idx[used + 2] = d; used += 3; };
    // The vertices are written as they are made, packed to 16 bytes each (it was 24 as plain floats): lines are most of
    // a tile, and every byte is uploaded. (A list of their numbers that was packed at the end took a tenth of the time
    // of this function.) The buffer has room for four vertices a point, and grows for a line with many round joins.
    let packed = new ArrayBuffer(Math.max(64, coords.length * 2) * LINE_VERTEX), view = new DataView(packed);
    const half = (t: number) => Math.max(-32768, Math.min(32767, Math.round(t)));
    // As in MapLibre GL JS: a corner whose miter is longer than the limit (1 / cos of half the turn, in line widths)
    // gets a bevel or a round join; a bevel join keeps sharp the corners whose miter is shorter than 1.05. A `line-join`
    // of each feature (`joins`) sets them for each feature.
    let round = false, minCos = 1;
    const joinOf = (join?: string) => { round = join === 'round'; minCos = 1 / Math.max(1, round ? b.roundLimit ?? 1.05 : join === 'bevel' ? 1.05 : b.miterLimit ?? 2); };
    joinOf(b.join);
    let count = 0, f = 0, ringLength = 1, startAt = 0;
    // (A line with heights: the height of the point that `walk` is at, and the height of each vertex.)
    const heights = b.geom.heights;
    let h = 0, hv = new Float32Array(heights ? feats.length : 0);
    // (For `gainsOf`: the first vertex of each line.)
    const lines: number[] = [];
    const vert = (x: number, y: number, nx: number, ny: number, side: number, dist: number) => {
        if (heights) { if (count === hv.length) { const more = new Float32Array(hv.length * 2); more.set(hv); hv = more; } hv[count] = h; }
        if (b.progress) {
            // The place along the whole line goes in the color's red, green and blue bytes, as one 24-bit number, so that
            // the steps of a `step` gradient a millionth of the line apart stay apart (#1808).
            const from = b.progress[f * 2], span = b.progress[f * 2 + 1] - from, part = Math.min(1, Math.max(0, from + span * (dist - startAt) / ringLength)), t = Math.round(part * 16777215), c = count * 4;
            if (c + 4 > color.length) { const more = new Uint8Array(color.length * 2); more.set(color); color = more; }
            color[c] = t >> 16; color[c + 1] = t >> 8 & 255; color[c + 2] = t & 255; color[c + 3] = b.color ? b.color[f * 4 + 3] : 255;
            if (b.color1) {
                if (c + 4 > color1.length) { const more = new Uint8Array(color.length); more.set(color1); color1 = more; }
                color1[c] = t >> 16; color1[c + 1] = t >> 8 & 255; color1[c + 2] = t & 255; color1[c + 3] = b.color1[f * 4 + 3];
            }
            // (`dist` stays in tile units and starts at `ahead`, so that the dashes have the size of the style and go on from tile
            // to tile. MapLibre GL JS measures the line as 16383.5 units from end to end, whatever its length, #5616.)
        }
        const o = count * LINE_VERTEX;
        if (o + LINE_VERTEX > packed.byteLength) { const more = new ArrayBuffer(packed.byteLength * 2); new Uint8Array(more).set(new Uint8Array(packed)); packed = more; view = new DataView(packed); }
        view.setInt16(o, half(x), true); view.setInt16(o + 2, half(y), true);
        view.setInt16(o + 4, Math.round(nx * LINE_NORMAL), true); view.setInt16(o + 6, Math.round(ny * LINE_NORMAL), true);
        view.setInt16(o + 8, side, true);
        if (b.offset) view.setInt16(o + 10, Math.max(-32768, Math.min(32767, Math.round(b.offset[f] * 8))), true);
        view.setFloat32(o + 12, dist, true);
        if (count === feats.length) { const more = new Uint32Array(feats.length * 2); more.set(feats); feats = more; }
        feats[count] = f;
        return count++;
    };
    /**
     * A fan around (x, y) sweeping `sweep` radians from angle `from`: used for round joins and caps. `line-offset` moves
     * the whole fan along (ox, oy), as MapLibre GL JS does, so that it is centered on the offset corner: each vertex
     * stores that vector as its normal, and an outer vertex stores the angle of its direction in the side, as
     * 16384 + (angle / PI + 1) * 8191. The middle vertex has side 0. A cap passes its middle vertex (`e0`; -1 without a cap), and the pair (`e1`, `e2`)
     * at the end of the line as its first and last outer vertex, so that the fan and the line share their edges (see `quad`).
     */
    const angle = (a: number) => 16384 + Math.round((Math.atan2(Math.sin(a), Math.cos(a)) / Math.PI + 1) * 8191);
    const fan = (x: number, y: number, from: number, sweep: number, dist: number, ox: number, oy: number, e0 = -1, e1 = -1, e2 = -1) => {
        const cap = e0 >= 0, steps = Math.max(1, Math.ceil(Math.abs(sweep) / ARC_STEP)), centre = cap ? e0 : vert(x, y, ox, oy, 0, dist);
        let prev = cap ? e1 : vert(x, y, ox, oy, angle(from), dist);
        for (let k = 1; k <= steps; k++) {
            const cur = cap && k === steps ? e2 : vert(x, y, ox, oy, angle(from + sweep * k / steps), dist);
            tri(centre, prev, cur);
            prev = cur;
        }
    };
    // (The state of the line that `walk` tessellates. The functions below are made once for the batch, not for each line, and
    // get the distance along the line as an argument: a number that is not whole, kept in a closure, is a new object for
    // each change.)
    let closed = false, last = -1, mid1 = -1, mid2 = -1;
    /**
     * The two triangles from the pair `last` to the pair `a`. The middle vertex of a round cap lies on the edge
     * between the two vertices of the pair at the end of the line (`mid1` on that of `last`, `mid2` on that of
     * `a`): the triangles then have it as a corner too, because a vertex in the middle of an edge of another
     * triangle leaves a crack of a pixel at some angles (#2318).
     */
    const quad = (a: number) => {
        if (last < 0) return;
        // (The middle splits the triangle that has that edge in two, so that the diagonal stays where it was.)
        if (mid1 < 0) tri(last, last + 1, a); else { tri(last, mid1, a); tri(mid1, last + 1, a); }
        if (mid2 < 0) tri(last + 1, a + 1, a); else { tri(last + 1, a + 1, mid2); tri(last + 1, mid2, a); }
        mid1 = mid2 = -1;
    };
    /**
     * (ox, oy) moves the vertices along the line: both of them, or with `only` (1 or -1) the one on that side.
     * `c` is for the other vertex of a bevel, whose partner is moved to the inner miter point: `line-offset` moves
     * it along the miter, as MapLibre GL JS does, and not along its normal. The shader adds c times the offset
     * along the line; c goes into the side as 2 + (c + 2) * 4096, so that a side of -1, 0 or 1 still has c = 0.
     * `end` is the side of both vertices: 2 at the start and 3 at the end of a line with a square cap, whose vertices
     * `line-offset` moves along the normal of the line and not along their own direction (#5548).
     */
    const pair = (dist: number, x: number, y: number, nx: number, ny: number, ox = 0, oy = 0, only = 0, c = 0, end = 1) => {
        const k = c ? 2 + Math.round((c + 2) * 4096) : 1;
        const a = vert(x, y, nx + (only < 0 ? 0 : ox), ny + (only < 0 ? 0 : oy), only < 0 ? k : end, dist);
        vert(x, y, -nx + (only > 0 ? 0 : ox), -ny + (only > 0 ? 0 : oy), only > 0 ? -k : -end, dist);
        quad(a);
        last = a;
    };
    /** A pair at (x, y) across the normal (nx, ny) that `line-offset` moves along (ox, oy): stored as in `fan`. */
    const movedPair = (dist: number, x: number, y: number, nx: number, ny: number, ox: number, oy: number) => {
        const a = vert(x, y, ox, oy, angle(Math.atan2(ny, nx)), dist);
        vert(x, y, -ox, -oy, -angle(Math.atan2(-ny, -nx)), dist);
        quad(a);
        last = a;
    };
    /**
     * The pair on a segment near a sharp corner. `line-offset` moves it along the segment too, by c times the offset, as it
     * moves the corner: a corner that moves past the pair would fold the line back (`offsetNormalNearJoin` of MapLibre GL JS).
     */
    const near = (dist: number, x: number, y: number, nx: number, ny: number, c: number) => {
        const a = vert(x, y, nx, ny, 2 + Math.round((2 + c) * 4096), dist);
        vert(x, y, -nx, -ny, -2 - Math.round((2 - c) * 4096), dist);
        quad(a);
        last = a;
    };
    /** The flipbevel of a corner at (x, y): a pair across (jx, jy); see `walk`. */
    const flip = (dist: number, x: number, y: number, jx: number, jy: number, mx: number, my: number, k: number) => {
        const q = jy * mx - jx * my < 0 ? -1 : 1, a = vert(x, y, jx, jy, 15872 + q * k, dist);
        vert(x, y, -jx, -jy, -(15872 - q * k), dist);
        quad(a);
        last = a;
    };
    /** Tessellates the line through the `n` points of (xs, ys), whose distance starts at `d0`, with the cap `capA` at its start and `capB` at its end. */
    const walk = (xs: ArrayLike<number>, ys: ArrayLike<number>, n: number, d0: number, capA?: string, capB?: string, hs?: ArrayLike<number>) => {
        if (b.progress) { startAt = d0; ringLength = 0; for (let i = 0; i < n - 1; i++) ringLength += hypot(xs[i + 1] - xs[i], ys[i + 1] - ys[i]) / 2; }
        if (b.moved) lines.push(count);
        // As in MapLibre GL JS, the dashes of a polygon ring start with the length of its closing segment counted.
        last = -1; mid1 = mid2 = -1;
        let dist = closed ? hypot(xs[n - 1] - xs[n - 2], ys[n - 1] - ys[n - 2]) / 2 : d0, pdx = 0, pdy = 0, plen = 0;
        // As in MapLibre GL JS, a ring has the join of its first corner at its start and at its end. The segment before the
        // start is the last, and the one after the end is the first (`xs[n]` is its other point).
        if (closed) { plen = dist; pdx = (xs[n - 1] - xs[n - 2]) / plen / 2; pdy = (ys[n - 1] - ys[n - 2]) / plen / 2; }
        for (let i = 0, end = closed ? n : n - 1; i < end; i++) {
            // (A group of `cellsOf`: the triangles of LINE_GROUP segments, whose vertices are at the points from
            // the one before the first segment to the one after the last, or on the segments between them.)
            if (groups && i % LINE_GROUP === 0) {
                let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
                for (let j = i ? i - 1 : 0, e = Math.min(n, i + LINE_GROUP + 2); j < e; j++) { const x = xs[j], y = ys[j]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
                addGroup(groups, used, x0 / 2, y0 / 2, x1 / 2, y1 / 2, 0);
            }
            // (The extra pairs near a sharp corner take the height of the corner.)
            if (hs) h = hs[i];
            const x = xs[i], y = ys[i], ex = xs[i + 1] - x, ey = ys[i + 1] - y, len2 = hypot(ex, ey), len = len2 / 2;
            const dx = ex / len2, dy = ey / len2, nx = -dy, ny = dx;
            if (i === 0 && !closed) {
                const square = capA === 'square';
                pair(dist, x, y, nx, ny, square ? -dx : 0, square ? -dy : 0, 0, 0, square ? 2 : 1);
                if (capA === 'round') fan(x, y, Math.atan2(ny, nx), Math.PI, dist, nx, ny, mid1 = vert(x, y, nx, ny, 0, dist), last, last + 1);
            } else {
                const pnx = -pdy, pny = pdx, mx = pnx + nx, my = pny + ny, ml = hypot(mx, my);
                const cos = ml ? (mx * pnx + my * pny) / ml : 0;
                // As in MapLibre GL JS, a corner sharper than 75 degrees has one more pair of vertices on each
                // segment, 15 pixels from the corner, so that the join bends the dashes only near the corner.
                // (MapLibre rounds the step to whole units of its tiles, which are the halves of a unit here.)
                const sharp = cos < COS_SHARP && b.sharp ? b.sharp : 0;
                // (`c`: how far the offset moves the corner along the segment before it, and back along the one after it, for
                // each unit of the offset. The pairs near the corner move as far. A miter from 3 to 8 eases that to 0.)
                let c = 0;
                if (sharp) {
                    if (cos > 0.125) c = Math.max(-SQRT3, Math.min(SQRT3, (nx * pdx + ny * pdy) / ml / cos)) * Math.min(1, (8 - 1 / cos) / 5);
                    if (i && plen > 2 * sharp) near(dist - sharp, x - Math.round(pdx * sharp * 2), y - Math.round(pdy * sharp * 2), pnx, pny, c);
                }
                if (cos >= minCos) pair(dist, x, y, mx / (ml * cos), my / (ml * cos));
                else if (!round && cos < 0.5) {
                    // A miter or bevel join that turns more than 120 degrees is a "flipbevel", as in MapLibre GL JS:
                    // two pairs at the corner across the bisector, 1 / sin of half the turn long, in opposite order.
                    const s = pnx * ny - pny * nx > 0 ? -1 : 1, l = s / Math.sqrt(Math.max(1e-4, 1 - cos * cos));
                    const fx = cos < 0.01 ? -nx : -my / ml * l, fy = cos < 0.01 ? -ny : mx / ml * l;
                    // `line-offset` moves both pairs twice the offset along the bisector, and a miter from 3 to 8
                    // eases that to the normal of each pair (offsetFallback of MapLibre). The side stores the ease
                    // e as 15872 ± (1 + 510 e), its sign saying which way the bisector lies: see the shader of src/engine/gl.ts.
                    const e = Math.min(1, Math.max(0, (1 / cos - 3) / 5)), k = 1 + Math.round(e * 510);
                    flip(dist, x, y, fx, fy, mx, my, k);
                    flip(dist, x, y, -fx, -fy, mx, my, k);
                } else {
                    // Two pairs at the corner give a bevel; a fan on the outer side rounds it off. As in MapLibre GL
                    // JS, a corner of up to 120 degrees moves the inner vertices to where the inner edges meet, so
                    // that the two segments do not overlap and dashes fall where MapLibre draws them.
                    const outer = pnx * dx + pny * dy < 0 ? 1 : -1, back = cos >= 0.5 ? Math.sqrt(1 / (cos * cos) - 1) : 0;
                    // The offset moves a round join along the miter, at most twice the offset (MAX_OFFSET_MITER_LENGTH
                    // of MapLibre GL JS). Past a turn of 120 degrees the pairs at the corner move with the fan, and
                    // as in MapLibre a miter longer than 3 eases the vector back to the normal of each segment
                    // (fully at 8): one fan then goes with each pair.
                    const blunt = round && cos < 0.5, mc = ml * Math.max(cos, 0.5), bx = mc ? mx / mc : 0, by = mc ? my / mc : 0;
                    const ease = blunt ? Math.min(1, Math.max(0, (1 / cos - 3) / 5)) : 0;
                    const o1x = bx + (pnx - bx) * ease, o1y = by + (pny - by) * ease, o2x = bx + (nx - bx) * ease, o2y = by + (ny - by) * ease;
                    if (blunt) movedPair(dist, x, y, pnx, pny, o1x, o1y); else pair(dist, x, y, pnx, pny, -pdx * back, -pdy * back, -outer, back);
                    if (round) {
                        const a0 = Math.atan2(outer * pny, outer * pnx);
                        let sweep = Math.atan2(outer * ny, outer * nx) - a0;
                        if (sweep > Math.PI) sweep -= 2 * Math.PI; else if (sweep < -Math.PI) sweep += 2 * Math.PI;
                        fan(x, y, a0, sweep, dist, o1x, o1y);
                        if (ease) fan(x, y, a0, sweep, dist, o2x, o2y);
                    }
                    if (blunt) movedPair(dist, x, y, nx, ny, o2x, o2y); else pair(dist, x, y, nx, ny, dx * back, dy * back, -outer, -back);
                }
                if (i === n - 1) break;
                if (sharp && len > 2 * sharp) near(dist + sharp, x + Math.round(dx * sharp * 2), y + Math.round(dy * sharp * 2), nx, ny, -c);
            }
            dist += len;
            pdx = dx; pdy = dy; plen = len;
            if (i === n - 2 && !closed) {
                if (hs) h = hs[n - 1];
                const px = xs[n - 1], py = ys[n - 1], square = capB === 'square';
                const centre = capB === 'round' ? mid2 = vert(px, py, nx, ny, 0, dist) : -1;
                pair(dist, px, py, nx, ny, square ? dx : 0, square ? dy : 0, 0, 0, square ? 3 : 1);
                if (centre >= 0) fan(px, py, Math.atan2(ny, nx), -Math.PI, dist, nx, ny, centre, last, last + 1);
            }
        }
    };
    // (The points of each line, in two arrays that are used again for the next.)
    let xs = new Float64Array(64), ys = new Float64Array(64), zs = new Float64Array(heights ? 64 : 0);
    for (let r = 0; f < featEnds.length; f++) {
        for (; r < featEnds[f]; r++) {
            // Drop repeated points, then walk the segments.
            const start = r ? ringEnds[r - 1] : 0;
            if (ringEnds[r] - start >= xs.length) { const size = Math.max(xs.length * 2, ringEnds[r] - start + 1); xs = new Float64Array(size); ys = new Float64Array(size); if (heights) zs = new Float64Array(size); }
            let n = 0;
            for (let i = start; i < ringEnds[r]; i++) {
                const x = coords[i * 2] * k, y = coords[i * 2 + 1] * k;
                if (!n || x !== xs[n - 1] || y !== ys[n - 1]) { if (heights) zs[n] = heights[i]; xs[n] = x; ys[n++] = y; }
            }
            const cap = b.caps ? LINE_CAPS[b.caps[f]] : b.cap;
            if (b.joins) joinOf(LINE_JOINS[b.joins[f]]);
            closed = !!b.closed?.[f];
            if (n < (closed ? 3 : 2)) continue;
            // A tile that is shown deeper than its zoom is cut into the tiles of a deeper zoom in MapLibre GL JS, and the
            // distance of a dash starts again in each of them (see `slices`).
            // (A line with heights is a GeoJSON line, whose tile is not cut into slices.)
            if (closed) { xs[n] = xs[1]; ys[n] = ys[1]; }
            if (b.slices && !closed && !b.progress && !heights) for (const s of slices(xs, ys, n, b.slices)) walk(s.xs, s.ys, s.xs.length, s.d0, s.cutA ? 'butt' : cap, s.cutB ? 'butt' : cap);
            else walk(xs, ys, n, b.trail?.[f * 3] ?? b.ahead?.[f] ?? 0, b.trail?.[f * 3 + 1] ? 'butt' : cap, b.trail?.[f * 3 + 2] ? 'butt' : cap, heights ? zs : undefined);
        }
    }
    if (!used) return null;
    const vf = feats.subarray(0, count), each = <T extends Uint8Array | Float32Array>(a?: T) => perVertex(a, vf, featEnds.length);
    return {type: 'line', v: new Uint8Array(packed.slice(0, count * LINE_VERTEX)), idx: idx.slice(0, used), h: heights ? hv.slice(0, count) : undefined, gain: b.moved ? gainsOf(view, count, lines) : undefined, color: b.progress ? color.slice(0, count * 4) : each(b.color), color1: b.progress ? b.color1 && color1.slice(0, count * 4) : each(b.color1), width: each(b.width), width1: each(b.width1), feat: each(b.feat), featMask: b.featMask, most: b.most, pi: each(b.pi ?? b.opacity)};
}

/**
 * `gain` of the `count` vertices of `v`; `lines` has the first vertex of each line. A segment gets longer by how much
 * further the offset moves its end along it than its start. The vectors are read back from the vertices, as MapLibre GL JS
 * does (`addOffsetDistances`), so that other lines do no work for them.
 */
function gainsOf(v: DataView, count: number, lines: number[]) {
    const out = new Float32Array(count);
    for (let i = 0, l = 0, g = 0, x = 0, y = 0, ox = 0, oy = 0; i < count; i++) {
        const o = i * LINE_VERTEX, at = (j: number) => v.getInt16(o + j * 2, true), px = at(0), py = at(1), nx = at(2) / LINE_NORMAL, ny = at(3) / LINE_NORMAL, side = at(4), s = Math.abs(side);
        // (`k` and `c` as in the shader of a line, src/engine/gl.ts.)
        let k = 2 / Math.max(hypot(nx, ny), 2), c = 0;
        if (s > 15360 && s < 16384) { const u = s - 15872; k = (Math.abs(u) - 1) / 510; c = Math.sign(u) * (1 - k) * 2 / hypot(nx, ny); } else if (s === 2 || s === 3) { k = 0.5; c = 2.5 - s; } else if (s > 1 && s < 16384) c = (s - 2) / 4096 - 2;
        if (side < 0) k = -k;
        const qx = nx * k + ny * c, qy = ny * k - nx * c, dx = px - x, dy = py - y;
        if (i === lines[l]) { g = 0; l++; } else if (dx || dy) g += ((qx - ox) * dx + (qy - oy) * dy) / hypot(dx, dy);
        out[i] = g;
        x = px; y = py; ox = qx; oy = qy;
    }
    return out;
}

/** The floats of one cell of `GLBatch.cells`, and the floats before the first cell. */
export const CELL = 7, CELL_HEAD = 2;
/** A batch with fewer triangles than four times this is one cell, and a cell of a larger batch has about this many. */
const CELL_TRIANGLES = 128;
/** A batch with fewer numbers of coordinates than this is one cell (see `toGL`). */
const SMALL_BATCH = 1024;
/** The numbers of one group of `cellsOf`, and the segments of a line in one group. */
const GROUP = 6, LINE_GROUP = 16;
/**
 * The longest direction of a line vertex, in line widths: its two numbers are 16-bit integers of LINE_NORMAL to the unit
 * (see `tessellateLine`), so neither is above 4.
 */
const LINE_REACH = Math.SQRT2 * 32768 / LINE_NORMAL;
/** The bits of a number below 16 with a zero bit between them: the place of a cell on the Z curve is that of its x, and that of its y one bit higher. */
const Z_CURVE = Uint8Array.from({length: 16}, (_, v) => (v & 1) | (v & 2) << 1 | (v & 4) << 2 | (v & 8) << 3);

/**
 * The groups of `cellsOf`, GROUP numbers each: `n` numbers of `a`. `toGL` uses one for all the batches of a tile, so that
 * the list grows once and not for each batch (#3381).
 */
export interface Groups { a: Float64Array; n: number }

/** Adds a group of `cellsOf` that starts at the index `start`, with its box and its height. */
function addGroup(groups: Groups, start: number, x0: number, y0: number, x1: number, y1: number, top: number) {
    let a = groups.a;
    const n = groups.n;
    if (n + GROUP > a.length) { a = new Float64Array(Math.max(a.length * 2, 64 * GROUP)); a.set(groups.a); groups.a = a; }
    a[n] = start; a[n + 1] = x0; a[n + 2] = y0; a[n + 3] = x1; a[n + 4] = y1; a[n + 5] = top;
    groups.n = n + GROUP;
}

/** Adds a group of `cellsOf` that starts at the index `start`: the box of the points `s` to `e` of `c` (in units of 1 / `k` of a tile unit), and its height. */
function group(groups: Groups, start: number, c: ArrayLike<number>, s: number, e: number, k: number, top = 0) {
    const [x0, y0, x1, y1] = boxOf(c, s, e);
    addGroup(groups, start, x0 / k, y0 / k, x1 / k, y1 / k, top);
}

/**
 * Divides the triangles of a fill, a line or an extrusion among the cells of a grid over the tile, so that the renderer
 * can leave out the cells that are not in the view (`inView` in gl.ts): a tile of the view is often mostly off the
 * screen, above all a tile of the deepest level of its source on a map that is zoomed in further.
 *
 * `groups` comes from `tessellate`: for each polygon, and for each few segments of a line, the index where its
 * triangles start, a box in tile units that has all their vertices (x0, y0, x1, y1), and their height. The groups go
 * to the cell of the middle of their box, and the indices are sorted by cell, in the order of a Z curve, so that the
 * cells of a part of the tile are ranges that lie together; within a cell the groups keep their order. `cells` then has
 * the longest direction of a line vertex (in line widths) and the largest `line-width` of a feature, and for each cell
 * that is not empty its first index, its count of indices, the box of its groups and its largest height.
 *
 * Sorting changes the order in which the triangles of a batch are drawn. Where two triangles of one color overlap, the
 * result is the same in either order (to the rounding of a color channel). A batch whose triangles differ in color, or
 * whose order shows in another way (`ordered`), is not sorted: its cells are runs of groups in their order. The
 * buildings of a fill-extrusion layer are never sorted: each pixel takes the wall that is drawn first, and the shade of
 * a wall depends on the height of its building, so where the walls of a building and of its part lie in one plane, the
 * order shows.
 */
export function cellsOf(g: GLBatch, list: Groups, ordered?: boolean) {
    const idx = g.idx, wall = g.type === 'extrusion' && g.n, total = wall ? wall * 6 : idx.length, groups = list.a, n = list.n / GROUP;
    if (!n || groups[0] || total >= 1 << 24) return;
    const keep = ordered || !!g.color || g.type === 'extrusion';
    // (The side of the grid is a power of 2 up to 16, with about CELL_TRIANGLES triangles in a cell. A batch that keeps
    // its order has up to 256 cells of that many triangles or more.)
    const side = keep ? 1 : Math.min(16, 2 ** Math.max(0, Math.floor(Math.log2(total / 3 / CELL_TRIANGLES) / 2))), run = Math.max(CELL_TRIANGLES * 3, Math.ceil(total / 256));
    const count = keep ? Math.ceil(total / run) : side * side, grid = side > 1, scale = side / EXTENT / 2;
    const of = new Uint8Array(n), sizes = new Uint32Array(count), box = new Float32Array(count * 5);
    for (let c = 0; c < count; c++) { box[c * 5] = box[c * 5 + 1] = Infinity; box[c * 5 + 2] = box[c * 5 + 3] = -Infinity; }
    for (let i = 0, q = 0; i < n; i++, q += GROUP) {
        const start = groups[q], x0 = groups[q + 1], y0 = groups[q + 2], x1 = groups[q + 3], y1 = groups[q + 4];
        let c = 0;
        if (grid) {
            // (The cell of the middle of the box; x and y have their bits in turn, which is the Z curve.)
            let cx = (x0 + x1) * scale | 0, cy = (y0 + y1) * scale | 0;
            cx = cx < 0 ? 0 : cx >= side ? side - 1 : cx; cy = cy < 0 ? 0 : cy >= side ? side - 1 : cy;
            c = Z_CURVE[cx] | Z_CURVE[cy] << 1;
        } else if (keep) c = start / run | 0;
        of[i] = c;
        sizes[c] += (i + 1 < n ? groups[q + GROUP] : total) - start;
        const o = c * 5;
        if (x0 < box[o]) box[o] = x0;
        if (y0 < box[o + 1]) box[o + 1] = y0;
        if (x1 > box[o + 2]) box[o + 2] = x1;
        if (y1 > box[o + 3]) box[o + 3] = y1;
        if (groups[q + 5] > box[o + 4]) box[o + 4] = groups[q + 5];
    }
    const starts = new Uint32Array(count);
    for (let c = 1; c < count; c++) starts[c] = starts[c - 1] + sizes[c - 1];
    if (grid) {
        const sorted = new Uint32Array(total), next = starts.slice();
        for (let i = 0, q = 0; i < n; i++, q += GROUP) {
            const start = groups[q], end = i + 1 < n ? groups[q + GROUP] : total;
            let o = next[of[i]];
            // (Most groups are a few dozen indices: a loop copies them faster than a view of the list does.)
            if (end - start < 512) for (let k = start; k < end; k++) sorted[o++] = idx[k];
            else sorted.set(idx.subarray(start, end), o);
            next[of[i]] += end - start;
        }
        g.idx = sorted;
    }
    const cells = new Float32Array(CELL_HEAD + count * CELL);
    cells[0] = LINE_REACH; cells[1] = g.type === 'line' ? g.most?.[0] ?? 0 : 0;
    let o = CELL_HEAD;
    for (let c = 0; c < count; c++) if (sizes[c]) { cells[o] = starts[c]; cells[o + 1] = sizes[c]; cells.set(box.subarray(c * 5, c * 5 + 5), o + 2); o += CELL; }
    g.cells = o < cells.length ? cells.slice(0, o) : cells;
}

/** Whether two values of a batch are the same: numbers, texts, and lists and objects of them, compared by what they hold. */
function alike(a: any, b: any): boolean {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || a.length !== b.length) return false;
    if (ArrayBuffer.isView(a)) { for (let i = 0; i < (a as Uint8Array).length; i++) if ((a as Uint8Array)[i] !== b[i]) return false; return true; }
    for (const k in {...a, ...b}) if (!alike(a[k], b[k])) return false;
    return true;
}

/** `globe`: the tile is built for a map that can show the globe (see `tessellate`), with the code of the cut. */
export function toGL(ir: TileIR, globe?: GlobeCut): {tile: TileGL; transfer: ArrayBuffer[]} {
    const groups: Groups = {a: new Float64Array(0), n: 0};
    const tile: TileGL = {layers: Object.create(null), labels: ir.labels, icons: ir.icons, z: ir.z, expires: ir.expires, etag: ir.etag, unchanged: ir.unchanged, empty: ir.empty, same: ir.same, cut: ir.cut}, transfer = new Set<ArrayBuffer>(), next: Record<string, number> = Object.create(null);
    for (const b of Object.values(ir.icons ?? {})) for (const a of Object.values(b)) if (ArrayBuffer.isView(a)) transfer.add(a.buffer as ArrayBuffer);
    // Styles draw the same features in more than one layer: the casing of a road and the road, a fill and its pattern. Such
    // batches are often equal in all that the vertices are made of, and then the layers share one batch and its buffers.
    const built: [Batch, GLBatch[]][] = [];
    const add = (id: string, g: GLBatch) => {
        // (The batches of a layer are numbered again without gaps: one that has no triangles is left out.)
        const base = id.split('\0')[0], k = next[base] ?? 0;
        next[base] = k + 1;
        tile.layers[patternKey(base, k)] = g;
    };
    for (const id in ir.layers) {
        const b = ir.layers[id];
        // (The outline of a fill is drawn with the edges that smooth it, so it only matters to the vertices without them.)
        if (b.type === 'fill') b.outline ||= b.antialias !== false;
        const twin = built.find(([o]) => o.type === b.type && o.geom.coords.length === b.geom.coords.length && alike(o, b));
        if (twin) { for (const g of twin[1]) add(id, g); continue; }
        // (A tile that is cut for the globe is drawn on the sphere, where the cells are not used. A circle has none. A line
        // with a gap, a blur or an offset for each feature has none: its reach past its vertices is not known to the renderer.)
        const cells = !(globe || b.type === 'circle' || b.type === 'line' && (b.feat || b.offset));
        // (A batch of few points is one cell: its box comes from its points in one pass, and the tessellation makes no groups.)
        const small = cells && b.geom.coords.length < SMALL_BATCH;
        groups.n = 0;
        const g = tessellate(b, globe, cells && !small ? groups : undefined);
        if (!g) continue;
        const walls = g.type === 'extrusion' ? g.walls : undefined;
        if (walls) delete (g as {walls?: unknown}).walls;
        if (small) {
            let top = 0;
            for (const list of [b.height, b.base]) for (const h of list ?? []) if (h > top) top = h;
            group(groups, 0, b.geom.coords, 0, b.geom.coords.length / 2, b.geom.half ? 2 : 1, top);
            if (walls) cellsOf(walls.batch, groups, true);
            cellsOf(g, groups, true);
        } else if (cells) { cellsOf(g, groups, b.ordered); if (walls) cellsOf(walls.batch, walls.groups!, b.ordered); }
        if (b.pats) g.pats = b.pats;
        if (b.dash) { g.dash = b.dash; g.round = b.round; }
        if (g.type === 'line' && !b.dist) {
            const from = new Uint32Array(g.v.buffer), n = from.length / 4, to = new Uint32Array(n * 3);
            for (let i = 0, o = 0, k = 0; i < n; i++, o += 4) { to[k++] = from[o]; to[k++] = from[o + 1]; to[k++] = from[o + 2]; }
            g.v = new Uint8Array(to.buffer); g.thin = true;
        }
        const list = !walls ? [g] : g.idx.length ? [g, walls.batch] : [walls.batch];
        built.push([b, list]);
        for (const of of list) { add(id, of); for (const a of Object.values(of)) if (ArrayBuffer.isView(a)) transfer.add(a.buffer as ArrayBuffer); }
    }
    return {tile, transfer: [...transfer]};
}
