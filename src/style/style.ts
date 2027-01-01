export * from './resolve.ts';
export * from './engine-style.ts';
import type {LayerJSON} from './resolve.ts';
import {colorRamp, compileFilter, compileProp, parseColor, warnOnce, type Fn, type Prop, type PropKind} from './expr.ts';
import {filterOnly} from '../tiles/value-index.ts';

/** Sources whose tiles are built into geometry by the tile workers (as opposed to images the engine draws directly). */
export const isGeometrySource = (s: {type: string}) => s.type === 'vector' || s.type === 'geojson' || s.type === 'contour';

/** The values of `text-anchor` and `icon-anchor`. */
const ANCHORS = ['center', 'left', 'right', 'top', 'bottom', 'top-left', 'top-right', 'bottom-left', 'bottom-right'];
/** Properties of a number that the specification does not mark `interpolated`: a legacy function of them steps between its stops. */
const STEPPED = new Set(['fill-sort-key', 'line-sort-key', 'circle-sort-key', 'symbol-sort-key', 'fill-extrusion-rounded-corner-distance', 'fill-extrusion-roof-direction']);
/** Supported properties per layer type: [style-spec name, kind, default]. Anything else in a style is ignored. */
export const SPEC: Record<string, Record<string, [string, PropKind, any, string[]?]>> = {
    custom: {},
    background: {
        color: ['background-color', 'color', '#000'],
        opacity: ['background-opacity', 'number', 1],
        pattern: ['background-pattern', 'string', null], // null when unset: an empty name draws nothing, as in MapLibre GL JS
    },
    fill: {
        color: ['fill-color', 'color', '#000'],
        opacity: ['fill-opacity', 'number', 1],
        outline: ['fill-outline-color', 'color', 'rgba(0,0,0,0)'],
        antialias: ['fill-antialias', 'raw', true],
        pattern: ['fill-pattern', 'string', ''],
        translate: ['fill-translate', 'string', [0, 0]],
        translateAnchor: ['fill-translate-anchor', 'string', 'map'],
        sortKey: ['fill-sort-key', 'number', 0],
        layerOpacity: ['fill-layer-opacity', 'number', 1],
        layerBlend: ['fill-layer-blend', 'string', 'normal'],
        round: ['fill-rounded-corner-distance', 'number', 0],
    },
    line: {
        color: ['line-color', 'color', '#000'],
        opacity: ['line-opacity', 'number', 1],
        width: ['line-width', 'number', 1],
        gap: ['line-gap-width', 'number', 0],
        pattern: ['line-pattern', 'string', ''],
        dash: ['line-dasharray', 'discrete', null],
        // (A property of this library, not of the style specification; both entries draw it, #4362.)
        dashOffset: ['line-dash-offset', 'number', 0],
        cap: ['line-cap', 'string', 'butt'],
        join: ['line-join', 'string', 'miter'],
        miterLimit: ['line-miter-limit', 'number', 2],
        roundLimit: ['line-round-limit', 'number', 1.05],
        offset: ['line-offset', 'number', 0],
        blur: ['line-blur', 'number', 0],
        translate: ['line-translate', 'string', [0, 0]],
        translateAnchor: ['line-translate-anchor', 'string', 'map'],
        sortKey: ['line-sort-key', 'number', 0],
        layerOpacity: ['line-layer-opacity', 'number', 1],
        layerBlend: ['line-layer-blend', 'string', 'normal'],
    },
    'fill-extrusion': {
        color: ['fill-extrusion-color', 'color', '#000'],
        // (Unset, it is the compiled fill-extrusion-color: see compileLayer.)
        roof: ['fill-extrusion-roof-color', 'color', '#000'],
        opacity: ['fill-extrusion-opacity', 'number', 1],
        height: ['fill-extrusion-height', 'number', 0],
        base: ['fill-extrusion-base', 'number', 0],
        gradient: ['fill-extrusion-vertical-gradient', 'raw', true],
        pattern: ['fill-extrusion-pattern', 'string', ''],
        translate: ['fill-extrusion-translate', 'string', [0, 0]],
        translateAnchor: ['fill-extrusion-translate-anchor', 'string', 'map'],
        round: ['fill-extrusion-rounded-corner-distance', 'number', 0],
        // (Read in the tile worker by the part `roofs`: see roof-shapes.ts. Below 0, the direction and the height are not set.)
        // (An unknown shape is flat: see `ROOF_SHAPES` of roof-shapes.ts.)
        roofShape: ['fill-extrusion-roof-shape', 'string', 'flat'],
        roofDirection: ['fill-extrusion-roof-direction', 'number', -1],
        roofHeight: ['fill-extrusion-roof-height', 'number', -1],
        occlusion: ['fill-extrusion-ambient-occlusion-wall-intensity', 'number', 0],
        occlusionRadius: ['fill-extrusion-ambient-occlusion-wall-radius', 'number', 3],
    },
    circle: {
        color: ['circle-color', 'color', '#000'],
        opacity: ['circle-opacity', 'number', 1],
        radius: ['circle-radius', 'number', 5],
        strokeColor: ['circle-stroke-color', 'color', '#000'],
        strokeWidth: ['circle-stroke-width', 'number', 0],
        strokeOpacity: ['circle-stroke-opacity', 'number', 1],
        blur: ['circle-blur', 'number', 0],
        translate: ['circle-translate', 'string', [0, 0]],
        translateAnchor: ['circle-translate-anchor', 'string', 'map'],
        sortKey: ['circle-sort-key', 'number', 0],
        pitchAlign: ['circle-pitch-alignment', 'string', 'viewport'],
        pitchScale: ['circle-pitch-scale', 'string', 'map'],
    },
    heatmap: {
        // (`color` and `opacity` are also read by the code shared with other layer types; a heatmap's color is its ramp.)
        color: ['heatmap-no-such-property', 'raw', null],
        opacity: ['heatmap-opacity', 'number', 1],
        weight: ['heatmap-weight', 'number', 1],
        intensity: ['heatmap-intensity', 'number', 1],
        radius: ['heatmap-radius', 'number', 30],
    },
    raster: {
        opacity: ['raster-opacity', 'number', 1],
        saturation: ['raster-saturation', 'number', 0],
        contrast: ['raster-contrast', 'number', 0],
        brightnessMin: ['raster-brightness-min', 'number', 0],
        brightnessMax: ['raster-brightness-max', 'number', 1],
        hueRotate: ['raster-hue-rotate', 'number', 0],
        // (`resampling` is the newer name; MapLibre GL JS reads it before `raster-resampling`.)
        resampling: ['resampling', 'string', null],
        rasterResampling: ['raster-resampling', 'string', 'linear'],
        layerBlend: ['raster-layer-blend', 'string', 'normal'],
        fadeDuration: ['raster-fade-duration', 'number', 0],
    },
    hillshade: {
        shadow: ['hillshade-shadow-color', 'colorArray', '#000'],
        highlight: ['hillshade-highlight-color', 'colorArray', '#fff'],
        accent: ['hillshade-accent-color', 'color', '#000'],
        exaggeration: ['hillshade-exaggeration', 'number', 0.5],
        direction: ['hillshade-illumination-direction', 'numberArray', 335],
        anchor: ['hillshade-illumination-anchor', 'string', 'viewport'],
        method: ['hillshade-method', 'string', 'standard'],
        altitude: ['hillshade-illumination-altitude', 'numberArray', 45],
        resampling: ['resampling', 'string', 'linear'],
    },
    'color-relief': {
        opacity: ['color-relief-opacity', 'number', 1],
        resampling: ['resampling', 'string', 'linear'],
    },
    symbol: {
        icon: ['icon-image', 'string', ''],
        iconSize: ['icon-size', 'number', 1],
        iconOffset: ['icon-offset', 'string', [0, 0]],
        iconRotate: ['icon-rotate', 'number', 0],
        rotate: ['text-rotate', 'number', 0],
        lineHeight: ['text-line-height', 'number', 1.2],
        translate: ['text-translate', 'string', [0, 0]],
        iconTranslate: ['icon-translate', 'string', [0, 0]],
        translateAnchor: ['text-translate-anchor', 'raw', 'map'],
        iconTranslateAnchor: ['icon-translate-anchor', 'raw', 'map'],
        iconIgnore: ['icon-ignore-placement', 'raw', false],
        iconPadding: ['icon-padding', 'padding', 2],
        sortKey: ['symbol-sort-key', 'number', 0],
        zOrder: ['symbol-z-order', 'string', 'auto'],
        lift: ['symbol-height-offset', 'number', 0],
        liftFrom: ['symbol-height-anchor', 'string', 'ground'],
        overlapMode: ['text-overlap', 'string', ''],
        iconOverlapMode: ['icon-overlap', 'string', ''],
        iconOpacity: ['icon-opacity', 'number', 1],
        iconAnchor: ['icon-anchor', 'string', 'center', ANCHORS],
        iconColor: ['icon-color', 'color', '#000'],
        iconHalo: ['icon-halo-color', 'color', 'rgba(0,0,0,0)'],
        iconHaloWidth: ['icon-halo-width', 'number', 0],
        iconHaloBlur: ['icon-halo-blur', 'number', 0],
        iconFit: ['icon-text-fit', 'string', 'none'],
        iconFitPad: ['icon-text-fit-padding', 'raw', [0, 0, 0, 0]],
        iconOverlap: ['icon-allow-overlap', 'raw', false],
        iconOptional: ['icon-optional', 'raw', false],
        textOptional: ['text-optional', 'raw', false],
        iconAlign: ['icon-rotation-alignment', 'string', 'auto'],
        iconPitch: ['icon-pitch-alignment', 'string', 'auto'],
        textAlign: ['text-rotation-alignment', 'string', 'auto'],
        textPitch: ['text-pitch-alignment', 'string', 'auto'],
        symbolSpacing: ['symbol-spacing', 'number', 250],
        varAnchor: ['text-variable-anchor', 'raw', null],
        varOffset: ['text-variable-anchor-offset', 'raw', null],
        maxAngle: ['text-max-angle', 'number', 45],
        keepUpright: ['text-keep-upright', 'raw', true],
        iconKeepUpright: ['icon-keep-upright', 'raw', false],
        radial: ['text-radial-offset', 'number', NaN],
        writing: ['text-writing-mode', 'raw', null],
        ignore: ['text-ignore-placement', 'raw', false],
        color: ['text-color', 'color', '#000'],
        opacity: ['text-opacity', 'number', 1],
        haloColor: ['text-halo-color', 'color', 'rgba(0,0,0,0)'],
        haloWidth: ['text-halo-width', 'number', 0],
        haloBlur: ['text-halo-blur', 'number', 0],
        justify: ['text-justify', 'string', 'center', ['auto', 'left', 'center', 'right']],
        field: ['text-field', 'string', ''],
        size: ['text-size', 'number', 16],
        font: ['text-font', 'raw', ['Open Sans Regular', 'Arial Unicode MS Regular']],
        maxWidth: ['text-max-width', 'number', 10],
        spacing: ['text-letter-spacing', 'number', 0],
        offset: ['text-offset', 'string', [0, 0]],
        anchor: ['text-anchor', 'string', 'center', ANCHORS],
        transform: ['text-transform', 'string', 'none', ['none', 'uppercase', 'lowercase']],
        padding: ['text-padding', 'number', 2],
        overlap: ['text-allow-overlap', 'raw', false],
        placement: ['symbol-placement', 'string', 'point'],
    },
};


/**
 * Per-layer adjustments for server-rendered output, read from `metadata["map-jr:first-view"]` in the style. `metadata` is the
 * style specification's extension point, so a style carrying these stays valid for MapLibre, which ignores them.
 */
export interface FirstViewOverrides {
    /** Whether to leave the layer out. */
    hidden?: boolean;
    /**
     * One more filter that features must pass, for example to keep only major roads. It can read `["zoom"]`, which is the
     * whole zoom of the render (of an over-zoomed tile too), as in a layer filter of MapLibre: a render at zoom 13.5 uses tiles of zoom 13,
     * so `["step", ["zoom"], false, 13, true]` keeps the features there and `[">=", ["zoom"], 13.5]` keeps none.
     */
    filter?: unknown;
    /** The `minzoom` of the layer on the server. */
    minzoom?: number;
    /** The `maxzoom` of the layer on the server. */
    maxzoom?: number;
    /** The paint properties to change. The other paint properties of the layer stay. */
    paint?: Record<string, unknown>;
    /** The layout properties to change. The other layout properties of the layer stay. */
    layout?: Record<string, unknown>;
    /**
     * How much of the shape of fills and lines to drop, in pixels, or the size of one pixel of a `hillshade` or `color-relief` layer. In
     * `renderFirstView`, `renderElement` and a render with `firstView`, the default is 3 for fills and for a `hillshade` or `color-relief` layer, and 2 for lines. With `3`,
     * the image of a `hillshade` layer is about a seventh of the size of `1` and the relief is blurred. On fills, which include fill-extrusion layers, and on lines, a larger value drops more
     * vertices: a vertex goes when the triangle that it makes with its two neighbors has an area under (`simplify` / 2)²
     * square pixels, so that spikes and zigzags go and corners stay. The first and the last point of each ring and line
     * stay. With a value of 0 or less, only a vertex that rounds to the same point as the one before it goes.
     * @default `0.6`, and `1` on a `hillshade` or `color-relief` layer
     */
    simplify?: number;
    /**
     * The size in pixels under which a fill or a line is left out. In `renderFirstView`, `renderElement` and a render with `firstView`, the default is 8 for fill and
     * fill-extrusion layers. The tiles cut a road into many short pieces, and each
     * piece is tested on its own, so a large value on a line layer leaves gaps in the roads; keep it to a few pixels there.
     * @default 0.8
     */
    minSize?: number;
    /**
     * The grid in pixels to which the points of the fills and lines of the layer are rounded, from 0.01 to 10. In `overrides` it comes before the `precision` option of the render, and in `map-jr:first-view` of the layer after
     * it. `precision` in `metadata["map-jr:first-view"]` of the style comes last.
     */
    precision?: number;
}
export const FIRST_VIEW_KEY = 'map-jr:first-view';

/** Applies each layer's server overrides, returning the style layers to render on the server. */
export function applySSROverrides(layers: LayerJSON[]): LayerJSON[] {
    const out: LayerJSON[] = [];
    for (const l of layers) {
        const o = l.metadata?.[FIRST_VIEW_KEY] as FirstViewOverrides | undefined;
        if (!o) { out.push(l); continue; }
        if (o.hidden) continue;
        out.push({...l, minzoom: o.minzoom ?? l.minzoom, maxzoom: o.maxzoom ?? l.maxzoom, paint: {...l.paint, ...o.paint}, layout: {...l.layout, ...o.layout},
            metadata: {...l.metadata, 'map-jr:and-filter': o.filter}});
    }
    return out;
}

/** The style specification's default heatmap colors. */
const HEATMAP_COLORS = ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0, 0, 255, 0)', 0.1, 'royalblue', 0.3, 'cyan', 0.5, 'lime', 0.7, 'yellow', 1, 'red'];

export interface CompiledLayer {
    id: string; type: string; source?: string; sourceLayer?: string; minzoom: number; maxzoom: number;
    visible: boolean; /** Built also while it is not visible. */ keep?: boolean; /** The source layer of a layer that reads feature state (set in a tile builder). */ reads?: string; filter: Fn | null; /** A property and the values of it that a feature must have to pass the filter (see `filterOnly`). */ only?: {key: string; values: (string | number | boolean)[]}; p: Record<string, Prop>;
    /**
     * Symbol layers: the filter reads `["pitch"]`, `["bearing"]` or `["distance-from-camera"]`. As in MapLibre GL JS, the build of a tile keeps every
     * feature, each label keeps its feature (`LabelSrc.feat`), and the placement evaluates the filter with the camera (#3803).
     */
    camera?: boolean;
    /** `camera`, and the filter reads `within` or `distance`: each label keeps the geometry of its feature too. */
    cameraGeometry?: boolean;
    /** The paint values as JSON, as they were when the layer was compiled (the page can change the style object in place). */
    paint: Record<string, string>;
    /** Line and circle layers of a GeoJSON source with `heightMode` "ground" or "absolute": they are drawn at the heights of their points (see `GeoJSONOptions.heightMode`). */
    raised?: 'ground' | 'absolute';
    /** Fill layers: the style sets `fill-outline-color` (also to a transparent color, which draws no edges). Unset, the edges take the fill color. */
    outlined?: boolean;
    /** Fill-extrusion layers: the style sets `fill-extrusion-roof-color`. Unset, the roofs take `fill-extrusion-color`. */
    roofed?: boolean;
    ssr?: FirstViewOverrides;
    /** Heatmap layers: the color for each density (see colorRamp). Line layers: the colors of `line-gradient` along the line. */
    ramp?: Uint8Array;
    /**
     * `color-relief` layers: the elevations in meters of the stops of `color-relief-color`, in rising order. `ramp` has
     * the color at each. As in MapLibre GL JS, only an `interpolate` expression gives stops, and the color between two
     * stops is a linear mix. Any other value gives one transparent stop, so that the layer draws nothing.
     */
    relief?: Float32Array;
    /**
     * Line layers whose `line-gradient` is a `step` expression: -1, then the stops of the steps, in rising order. `ramp`
     * has the color from each, and the shader takes the color of the last stop at or below the place along the line.
     * As in MapLibre GL JS, the steps stay hard however long the line is (a ramp of 256 pixels would blend them).
     */
    steps?: Float32Array;
    /** Symbol layers: the same for layers that have the same data and layout. As in MapLibre, such layers share their labels. */
    group?: string;
    /**
     * Symbol layers whose layout has `icon-offset` (any value, also `[0, 0]`): as in MapLibre GL JS (`u_is_offset` of its
     * symbol shaders), their icons are drawn without the perspective ratio of a tilted map. The collision box of such an
     * icon keeps the ratio, as in MapLibre GL JS (#2058). Their text at a point,
     * and an icon fitted to it, is drawn without the ratio too, and its collision box keeps it (#2057). Text along a line
     * keeps the ratio here.
     */
    fixedSize?: boolean;
}

/** The properties of a `hillshade` layer that take one value or a list of values, one for each light. */
export const LIGHT_PROPS = ['direction', 'altitude', 'shadow', 'highlight'];

/**
 * A `*-translate` in pixels along the axes of the map (x east, y south), as MapLibre GL JS's translatePosition has it
 * before it divides by the size of a tile unit. With the anchor `viewport` the direction turns against the bearing, so
 * that it stays fixed on the screen. The globe moves the point by this many tile units before it projects it.
 */
export function mapTranslate(t: unknown, anchor: unknown, bearing: number): [number, number] {
    const v = Array.isArray(t) ? t as number[] : undefined, x = v?.[0] ?? 0, y = v?.[1] ?? 0;
    if (anchor !== 'viewport' || !bearing || !(x || y)) return [x, y];
    const a = bearing * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [x * c - y * s, x * s + y * c];
}

/**
 * A `*-translate` in pixels of the screen. With the anchor `map` (the default) the direction turns with the bearing of
 * the map, and with `viewport` it stays fixed on the screen. A pitch does not change the result.
 */
export function screenTranslate(t: unknown, anchor: unknown, bearing: number): [number, number] {
    // (A value that is no array moves nothing.)
    const [x = 0, y = 0] = (Array.isArray(t) ? t : []) as number[];
    if (anchor === 'viewport' || !bearing || !(x || y)) return [x, y];
    const a = -bearing * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return [x * c - y * s, x * s + y * c];
}

/**
 * Draws with the filter `filter` on the bound texture, and gives the texture back its usual filter after (linear, and
 * `min` when the texture is made smaller): the textures of tiles are shared with other layers and with 3D terrain,
 * which must not see `nearest` (#1013).
 */
export function withFilter(gl: Pick<WebGL2RenderingContext, 'texParameteri' | 'TEXTURE_2D' | 'TEXTURE_MIN_FILTER' | 'TEXTURE_MAG_FILTER' | 'LINEAR'>, filter: number, draw: () => void, min: number = gl.LINEAR) {
    const set = (f: number, m: number) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); };
    if (filter !== gl.LINEAR) set(filter, filter);
    draw();
    if (filter !== gl.LINEAR) set(gl.LINEAR, min);
}

/**
 * A layer that cannot be compiled (a malformed expression, a value of the wrong type) is left out with a warning, and
 * the other layers draw: one bad layer does not stop the whole style (#4070).
 */
export function compileLayer(l: LayerJSON): CompiledLayer | null {
    try { return compileOne(l); } catch (err) {
        const layer = String(l?.id).slice(0, 80), reason = String((err as Error)?.message ?? err).replace(/^\[map-jr-gl\] /, '').slice(0, 200);
        warnOnce(`E4070 The layer "${layer}" is left out: ${reason}. Correct its paint, layout or filter values.`);
        return null;
    }
}

/** For `JSON.stringify`: the keys of each object in one order, so that two equal objects give the same text. */
const sortKeys = (_: string, v: unknown) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v;

function compileOne(l: LayerJSON): CompiledLayer | null {
    const spec = SPEC[l.type];
    if (!spec) return null;
    const p: Record<string, Prop> = {};
    for (const k in spec) {
        const [name, kind, def, values] = spec[k];
        const v = l.paint?.[name] ?? l.layout?.[name];
        // These properties of a hillshade layer take one value or a list of values, one for each light. A list is kept as it is.
        // fill-extrusion-roof-color that the style does not set is fill-extrusion-color, so that a transition to or from it starts or ends there.
        if (k === 'roof' && v == null) { p.roof = p.color; continue; }
        p[k] = l.type === 'hillshade' && LIGHT_PROPS.includes(k) && Array.isArray(v) ? compileProp(typeof v[0] !== 'string' || parseColor(v[0]) ? ['literal', v] : v, 'string', def) : compileProp(v, kind, def, values, STEPPED.has(spec[k][0]));
    }
    // A server-only extra filter is compiled separately, so it can be an expression even when the layer's own filter is legacy syntax.
    let relief: Float32Array | undefined, ramp: Uint8Array | undefined, steps: Float32Array | undefined;
    const g = l.type === 'line' && l.paint?.['line-gradient'];
    if (Array.isArray(g) && g[0] === 'step') {
        // (The colors come from the stops as written: a stop as a 32-bit float can be below it, and give the color before.)
        const at = [-1, ...g.slice(3).filter((v, i) => i % 2 < 1 && typeof v === 'number').slice(0, 2047)];
        steps = Float32Array.from(at);
        ramp = colorRamp(g, at);
    }
    if (l.type === 'color-relief') {
        const e = l.paint?.['color-relief-color'], stops = Array.isArray(e) && /^interpolate/.test(e[0]) ? e.slice(3).filter((v, i) => i % 2 < 1 && typeof v === 'number').slice(0, 2048) : []; // (a texture of 2048 pixels is the most that every browser has)
        relief = Float32Array.from(stops.length > 1 ? stops : [stops[0] ?? 0, (stops[0] ?? 0) + 1]);
        ramp = colorRamp(stops.length ? e : 'transparent', relief);
    }
    const own = compileFilter(l.filter), extra = compileFilter(l.metadata?.['map-jr:and-filter']);
    const camera = l.type === 'symbol' && !!(own?.camera || extra?.camera) || undefined, cameraGeometry = camera && !!(own?.geometry || extra?.geometry) || undefined;
    return {
        only: filterOnly(l.filter) ?? filterOnly(l.metadata?.['map-jr:and-filter']) ?? undefined,
        ssr: l.metadata?.[FIRST_VIEW_KEY],
        group: l.type === 'symbol' ? JSON.stringify([l.source, l['source-layer'], l.minzoom, l.maxzoom, l.filter, l.layout, l.metadata?.['map-jr:and-filter']], sortKeys) : undefined,
        fixedSize: l.layout?.['icon-offset'] != null,
        relief, steps, ramp: ramp ?? (l.type === 'heatmap' ? colorRamp(l.paint?.['heatmap-color'] ?? HEATMAP_COLORS) : g ? colorRamp(g) : undefined),
        id: l.id, type: l.type, source: l.source, sourceLayer: l['source-layer'], camera, cameraGeometry,
        // A layer without a limit is drawn at every zoom. As in MapLibre GL JS, a limit of 0 is no limit either (#5204).
        minzoom: l.minzoom || -Infinity, maxzoom: l.maxzoom || Infinity,
        // Pattern fills need sprite images, which are not supported yet; hiding them beats drawing solid black.
        // `visibility` can be an expression of the global state (as in MapLibre GL JS); a change of that state compiles the layers again.
        visible: (Array.isArray(l.layout?.visibility) ? compileProp(l.layout.visibility, 'string', 'visible').eval(0) : l.layout?.visibility) !== 'none', keep: l.keep, filter: own && extra ? c => own(c) && extra(c) : own ?? extra, p,
        paint: Object.fromEntries(Object.entries(l.paint ?? {}).map(([k, v]) => [k, JSON.stringify(v)])),
        outlined: l.type === 'fill' && l.paint?.['fill-outline-color'] != null,
        roofed: l.type === 'fill-extrusion' && l.paint?.['fill-extrusion-roof-color'] != null,
    };
}

const ease = (t: number) => 4 * (t < 0.5 ? t * t * t : 3 * (t - t * t) + t * t * t - 0.75);
/** A curve of a movement of the camera or of an animation of a layer. */
export type EasingName = 'linear' | 'ease' | 'ease-out';
/** The curves of these names, for `animations` and `moveTo`. */
export const EASINGS: Record<EasingName, (t: number) => number> = {linear: t => t, ease, 'ease-out': t => 1 - (1 - t) ** 3};
const numbers = (a: any) => Array.isArray(a) && a.every(x => typeof x == 'number');
/** The value at `t` between `a` and `b`: numbers, and lists of numbers of one length (a color premultiplied), else `b`. */
export function blend(a: any, b: any, t: number, color: boolean): any {
    if (typeof a == 'number' && typeof b == 'number') return a + (b - a) * t;
    // (A colorArray: each color of two lists of the same length.)
    if (Array.isArray(a?.[0]) && Array.isArray(b?.[0]) && a.length === b.length) return a.map((x: any, i: number) => blend(x, b[i], t, true));
    if (!numbers(a) || !numbers(b) || a.length !== b.length) return b;
    if (!color) return a.map((x: number, i: number) => x + (b[i] - x) * t);
    const alpha = a[3] + (b[3] - a[3]) * t;
    return [0, 1, 2].map(i => alpha && (a[i] * a[3] + (b[i] * b[3] - a[i] * a[3]) * t) / alpha).concat(alpha);
}

/**
 * An item of `animations`: paint values of one layer that go between two values, again and again. The map evaluates them
 * at each frame and builds no tile again.
 */
export interface LayerAnimation {
    /** The id of a layer of the style or of `layers`. */
    layer: string;
    /**
     * For each paint property, the two values that it goes between, for example `{'circle-radius': [8, 24]}`. Each value is
     * a number or a color. In a tiled layer, the value is the same for every feature; in a layer of a `live` source, a value
     * can read the properties of the point with `get`.
     */
    paint: Record<string, [unknown, unknown]>;
    /** The time of one pass, in milliseconds. */
    duration: number;
    /** Moves the start of the passes later, in milliseconds. @default 0 */
    delay?: number;
    /** `true` starts each pass again at the first value, `'alternate'` goes back and forth, and `false` makes one pass. @default true */
    repeat?: boolean | 'alternate';
    /** @default 'linear' */
    easing?: EasingName;
    /**
     * Whether the animation runs when the user asks for reduced motion (`prefers-reduced-motion: reduce`). Without it, the
     * layer then keeps the first of the two values. @default false
     */
    essential?: boolean;
}
/**
 * Paint transitions (#960), as in MapLibre GL JS: a paint value of `l` (compiled from `json`) that differs from the one
 * of the same layer before (`was`, compiled from `old`) goes from the old value to the new one, eased, over the
 * `duration` after the `delay` (ms) of its `*-transition`, or else of the style's `transition`, or else 300 and 0.
 * Values that a feature decides, texts, and lists of another length change at once. Gives the end of the last one (0 for none).
 * `clock` gives the time of a frame (the time of `setNow` of the compat entry while it is frozen; #3141).
 */
export function transition(l: CompiledLayer, json: LayerJSON, was: CompiledLayer, root: {duration?: number; delay?: number} | undefined, now: number, clock = () => performance.now(), spec = SPEC[l.type]): number {
    let last = 0;
    if (was.type !== l.type) return last;
    for (const k in l.p) {
        const [name, kind] = spec[k], from = was.p[k], to = l.p[k];
        if (!from || kind === 'raw' || kind === 'discrete' || from.dd || to.dd) continue;
        // (A value that did not change keeps the transition that it is in.)
        if (l.paint[name] === was.paint[name]) { if ((from as any).end > now) { l.p[k] = from; last = Math.max(last, (from as any).end); } continue; }
        const o = {duration: 300, delay: 0, ...root, ...json.paint?.[name + '-transition']}, begin = now + (+o.delay || 0), span = +o.duration || 0, end = begin + span;
        if (end <= now) continue;
        last = Math.max(last, end);
        // An outline color that the style did not set was the fill color (as in MapLibre GL JS), so it changes from that color.
        // (A transition that has ended starts from its last value: it does not keep the one before it, #4406.)
        let start: Prop = k === 'outline' && l.type === 'fill' && !was.outlined && !was.p.color.dd ? was.p.color : from;
        if ((start as any).end <= now) start = (start as any).to;
        l.p[k] = {dd: false, zoom: true, tokens: to.tokens, begin, end, to, eval(zoom, f) {
            const t = clock();
            // (As `prior = null` of MapLibre GL JS: the value before goes once the transition has ended.)
            if (t >= end) { start = to; return to.eval(zoom, f); }
            const a = start.eval(zoom, f);
            return t < begin ? a : blend(a, to.eval(zoom, f), ease((t - begin) / span), kind === 'color' || kind === 'colorArray');
        }} as Prop;
    }
    return last;
}

/** The values of the `light` of a style. All but the anchor have a transition. (An ambient value that is not set has no default: it changes at once.) */
const LIGHT: Record<string, [string, PropKind, any]> = {anchor: ['anchor', 'discrete', 'viewport'], color: ['color', 'color', '#fff'], position: ['position', 'string', [1.15, 210, 30]], intensity: ['intensity', 'number', 0.5],
    ambientColor: ['ambient-color', 'color', null], ambientIntensity: ['ambient-intensity', 'number', null]};
/** What an ambient value that is not valid gives (by identity: see `ambientOf`). A transition from it starts at black. */
const INVALID = [0, 0, 0, 1];
/** The ambient color of a light, where `color` is that of the light: an `ambient-color` that is not a color gives this one, and none gives undefined. */
export const ambientOf = (light: CompiledLayer['p'], zoom: number, color: number[]) => { const c = light.ambientColor?.eval(zoom) as number[] | undefined; return c === INVALID ? color : c; };
/** The light of a style as a layer, whose values move to those of a new style over their transition, as in MapLibre GL JS (#5272). */
export function compileLight(light: any): CompiledLayer {
    const p: Record<string, Prop> = {}, paint: Record<string, string> = {};
    for (const k in LIGHT) { const [name, kind, def] = LIGHT[k], v = light?.[name] ?? def; if (v != null) { p[k] = compileProp(v, kind, def ?? INVALID); paint[name] = JSON.stringify(v); } }
    return {type: 'light', p, paint} as unknown as CompiledLayer;
}
export const lightTransition = (l: CompiledLayer, light: unknown, was: CompiledLayer, root: {duration?: number; delay?: number} | undefined, now: number, clock: () => number) => transition(l, {paint: light} as LayerJSON, was, root, now, clock, LIGHT);

