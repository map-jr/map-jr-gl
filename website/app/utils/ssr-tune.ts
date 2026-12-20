// The logic of /ssr (pages/ssr.vue), the page that tunes the server render of a style: the layers of a style, the
// bytes of each layer in a first view, the changes that the page suggests, and the code that the visitor copies. The
// page renders in the browser with `renderFirstView` of `@map-jr/map-jr-gl/server`. Nothing here needs a browser, so
// the functions also run in Node.

/** The changes of one layer for the server render, as `FirstViewOverrides` of the reference (the keys that the page edits). */
/**
 * A change of one layer. The visitor edits the first six keys. The others only undo a key of `map-jr:first-view` of the style
 * (see `withoutStyle`): `filter: null` removes its filter, and an empty `paint` or `layout` removes its paint or layout.
 */
export type Change = {
    hidden?: boolean; minzoom?: number; maxzoom?: number; simplify?: number; minSize?: number; precision?: number;
    filter?: null; paint?: Record<string, never>; layout?: Record<string, never>;
};
export type ChangeKey = 'hidden' | 'minzoom' | 'maxzoom' | 'simplify' | 'minSize' | 'precision';
export const changeKeys: ChangeKey[] = ['hidden', 'minzoom', 'maxzoom', 'simplify', 'minSize', 'precision'];

export type LayerInfo = {
    id: string;
    type: string;
    source?: string;
    sourceLayer?: string;
    /** The `minzoom` and `maxzoom` of the layer in the style. */
    minzoom?: number;
    maxzoom?: number;
    /** The `map-jr:first-view` of the layer in the style, or `{}` while the page ignores it. */
    style: Change & Record<string, unknown>;
    /** The `map-jr:first-view` of the layer in the style while the page ignores it. */
    ignored?: Record<string, unknown>;
};

/** A kind of place and its view. The page renders each place at `zoom`, and the visitor can change the zoom. */
export type Place = {id: string; label: string; kind: string; icon: string; center: [number, number]; zoom: number};

// The places cover the cases that make a first view large or small: dense streets, a coast with many islands,
// mountains with contours and hillshade, farmland, and the small zooms where a style draws countries.
export const places: Place[] = [
    {id: 'city', icon: 'i-lucide-building-2', label: 'Manhattan', kind: 'City center', center: [-74.0065, 40.7085], zoom: 14.3},
    {id: 'old-town', icon: 'i-lucide-landmark', label: 'Paris', kind: 'Old town', center: [2.3488, 48.8534], zoom: 15},
    {id: 'suburb', icon: 'i-lucide-house', label: 'Sugar Land', kind: 'Suburb', center: [-95.6349, 29.6197], zoom: 14},
    {id: 'farmland', icon: 'i-lucide-wheat', label: 'Central Iowa', kind: 'Farmland', center: [-93.62, 42.03], zoom: 11},
    {id: 'coast', icon: 'i-lucide-waves', label: 'Stockholm archipelago', kind: 'Coast and islands', center: [18.55, 59.36], zoom: 10.5},
    {id: 'mountains', icon: 'i-lucide-mountain-snow', label: 'Zermatt', kind: 'Mountains', center: [7.7491, 46.0207], zoom: 12},
    {id: 'region', icon: 'i-lucide-map', label: 'The Netherlands', kind: 'Region', center: [5.3, 52.2], zoom: 7},
    {id: 'continent', icon: 'i-lucide-earth', label: 'Europe', kind: 'Continent', center: [10, 50], zoom: 3.5},
    {id: 'world', icon: 'i-lucide-globe', label: 'World', kind: 'World', center: [0, 20], zoom: 1},
];

/** The zooms that the page offers as steps, with what a map shows at each. */
export const zoomSteps = [
    {zoom: 2, label: 'World'},
    {zoom: 5, label: 'Country'},
    {zoom: 8, label: 'Region'},
    {zoom: 11, label: 'City'},
    {zoom: 14, label: 'Streets'},
    {zoom: 16, label: 'Buildings'},
];

/** The styles that the page offers. A visitor can also enter the URL of any style. */
export const presetStyles = [
    {label: 'Map Jr. Elevation Zero', url: 'https://styles.map-jr.org/1/elevation-zero.json'},
    {label: 'Map Jr. Elevation', url: 'https://styles.map-jr.org/1/elevation.json'},
    {label: 'OpenFreeMap Liberty', url: 'https://tiles.openfreemap.org/styles/liberty'},
    {label: 'OpenFreeMap Bright', url: 'https://tiles.openfreemap.org/styles/bright'},
    {label: 'OpenFreeMap Positron', url: 'https://tiles.openfreemap.org/styles/positron'},
];

const finite = (value: unknown): number | undefined => typeof value === 'number' && Number.isFinite(value) ? value : undefined;
const text = (value: unknown): string | undefined => typeof value === 'string' ? value.slice(0, 200) : undefined;

/** The layers of a style object, with their `map-jr:first-view`. A style comes from anyone, so each value is checked. */
export function layersOf(style: unknown): LayerInfo[] {
    const layers = (style as {layers?: unknown})?.layers;
    if (!Array.isArray(layers)) return [];
    const result: LayerInfo[] = [];
    const seen = new Set<string>();
    for (const layer of layers.slice(0, 5000)) {
        const id = text(layer?.id);
        // The page keeps the changes in objects keyed by the id, where "__proto__" would set the prototype.
        if (!id || id === '__proto__' || seen.has(id)) continue;
        seen.add(id);
        const ssr = layer?.metadata?.['map-jr:first-view'];
        result.push({
            id,
            type: text(layer.type) ?? 'unknown',
            source: text(layer.source),
            sourceLayer: text(layer['source-layer']),
            minzoom: finite(layer.minzoom),
            maxzoom: finite(layer.maxzoom),
            style: ssr && typeof ssr === 'object' && !Array.isArray(ssr) ? {...ssr} : {},
        });
    }
    return result;
}

/** The value of `simplify` and `minSize` that `renderFirstView` uses for a type of layer when nothing sets one. */
export function firstViewDefault(type: string, key: 'simplify' | 'minSize'): number {
    if (key === 'simplify') return type === 'fill' || type === 'fill-extrusion' || type === 'hillshade' ? 3 : type === 'line' ? 2 : 0.6;
    return type === 'fill' || type === 'fill-extrusion' ? 8 : 0.8;
}

/**
 * The values that a layer without `map-jr:first-view` gets in a first view of the page: `precision` is that of the page when it
 * is not 1 (the option `precision` replaces that of the style), else that of `map-jr:first-view` at the root of the style, else 1.
 * `simplify` and `minSize` are those of the root, when it sets them.
 */
export type LayerDefaults = {precision: number; simplify?: number; minSize?: number};

/** The `LayerDefaults` of a style object for a precision of the page. A style comes from anyone, so each value is checked. */
export function layerDefaults(style: unknown, pagePrecision: number): LayerDefaults {
    const root = (style as {metadata?: Record<string, unknown>})?.metadata?.['map-jr:first-view'] as Record<string, unknown> | undefined;
    const own = root && typeof root === 'object' && !Array.isArray(root) ? root : {};
    // (The render ignores a `precision` outside 0.01 to 10, with a warning.)
    const rootPrecision = finite(own.precision), precision = pagePrecision !== 1 ? pagePrecision : rootPrecision !== undefined && rootPrecision >= 0.01 && rootPrecision <= 10 ? rootPrecision : 1;
    return {precision, simplify: finite(own.simplify), minSize: finite(own.minSize)};
}

/**
 * The change that undoes `map-jr:first-view` of the style for one layer: each key that the style sets goes back to the value
 * that the first view uses for a layer without it (`defaults`, else the default of a first view). The render of the
 * result is the same as with `overrides: false` for that layer, because a key of `overrides` replaces the same key of
 * `map-jr:first-view`.
 */
export function withoutStyle(layer: LayerInfo, style: Record<string, unknown>, defaults: LayerDefaults = {precision: 1}): Change {
    const change: Change = {};
    if ('hidden' in style) change.hidden = false;
    if ('filter' in style) change.filter = null;
    if ('minzoom' in style) change.minzoom = layer.minzoom ?? 0;
    if ('maxzoom' in style) change.maxzoom = layer.maxzoom ?? 24;
    // (The render does not give `simplify` of the root to a hillshade layer, where it would be the size of a shaded pixel.)
    if ('simplify' in style) change.simplify = (layer.type !== 'hillshade' ? defaults.simplify : undefined) ?? firstViewDefault(layer.type, 'simplify');
    if ('minSize' in style) change.minSize = defaults.minSize ?? firstViewDefault(layer.type, 'minSize');
    if ('precision' in style) change.precision = defaults.precision;
    if ('paint' in style) change.paint = {};
    if ('layout' in style) change.layout = {};
    return change;
}

/** The layers, where the page ignores `map-jr:first-view` of the style for the layers of `ids`. */
export function ignoring(layers: LayerInfo[], ids: ReadonlySet<string>): LayerInfo[] {
    return ids.size ? layers.map(layer => ids.has(layer.id) && Object.keys(layer.style).length ? {...layer, style: {}, ignored: layer.style} : layer) : layers;
}

/** The value of a key that the render uses: the change of the visitor, else `map-jr:first-view` of the style. */
export function effective(layer: LayerInfo, changes: Record<string, Change>, key: ChangeKey): Change[ChangeKey] {
    const own = changes[layer.id]?.[key];
    return own !== undefined ? own : layer.style[key] as Change[ChangeKey];
}

/**
 * The `overrides` for the render and for the code: for each layer, the changes of the visitor whose value differs from
 * `map-jr:first-view` of the style. A layer without such a change is not in the result.
 */
export function overridesOf(layers: LayerInfo[], changes: Record<string, Change>, defaults?: LayerDefaults): Record<string, Change> {
    const result: Record<string, Change> = {};
    for (const layer of layers) {
        const own = changes[layer.id];
        // A layer whose `map-jr:first-view` the page ignores gets the change that undoes it, under the changes of the visitor.
        const reset = layer.ignored ? withoutStyle(layer, layer.ignored, defaults) : undefined;
        if (!own) { if (reset) result[layer.id] = reset; continue; }
        const entry: Change = {...reset};
        for (const key of changeKeys) {
            const value = own[key];
            if (value === undefined) continue;
            const before = layer.style[key];
            // `hidden: false` on a layer that the style does not hide changes nothing.
            if (value === before || (key === 'hidden' && value === false && !before)) continue;
            (entry as Record<string, unknown>)[key] = value;
        }
        // A hidden layer needs no other change.
        if (entry.hidden) result[layer.id] = {hidden: true};
        else if (Object.keys(entry).length) result[layer.id] = entry;
    }
    return result;
}

/**
 * The bytes of each layer in the HTML of a first view. The SVG has a group `<g data-layer="<id>">` for each layer that
 * draws something, in the order of the style, so the bytes of a layer are those from its group to the next one.
 * `other` is the rest: the frame of the SVG, its definitions, and the attribution.
 */
export function bytesByLayer(html: string): {layers: Map<string, number>; other: number} {
    const layers = new Map<string, number>();
    const starts: [string, number][] = [];
    for (const match of html.matchAll(/<g data-layer="([^"]*)"/g)) starts.push([decodeAttribute(match[1]!), match.index!]);
    // The last group ends where the SVG ends.
    const end = html.lastIndexOf('</svg>');
    let counted = 0;
    const ranges = starts.map(([id, start], index) => [id, start, index + 1 < starts.length ? starts[index + 1]![1] : end > start ? end : html.length] as const);
    for (const [id, start, stop] of ranges) {
        layers.set(id, (layers.get(id) ?? 0) + stop - start);
        counted += stop - start;
    }
    // On 3D terrain, in a tilted view and on the globe, an image of a raster or hillshade tile is in <defs>, and the
    // group of its layer draws it with <use>. Its bytes count for the layer that uses it first.
    const first = ranges[0]?.[1] ?? html.length;
    for (const match of html.slice(0, first).matchAll(/<image id="([^"]+)"[^>]*\/>/g)) {
        const at = html.indexOf(`href="#${match[1]}"`, first);
        const owner = at < 0 ? undefined : ranges.find(([, start, stop]) => at >= start && at < stop);
        if (!owner) continue;
        layers.set(owner[0], layers.get(owner[0])! + match[0].length);
        counted += match[0].length;
    }
    return {layers, other: Math.max(0, html.length - counted)};
}
const decodeAttribute = (value: string) => value.replace(/&(amp|lt|gt|quot|#39|apos);/g, (_, name: string) => ({amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'"})[name]!);

/**
 * The images that a first view links by URL (raster tiles, the images of `image` sources and the icon sheet), each
 * once. The browser loads them after the HTML, and the map loads the same tiles.
 */
export function linkedImages(html: string): string[] {
    return [...new Set([...html.matchAll(/<image\b[^>]*?\shref="(https?:[^"]+)"/g)].map(match => decodeAttribute(match[1]!)))];
}

/** The keys of `Change` that a layer of a type uses: `simplify` and `minSize` change only shapes and a hillshade, and `precision` only fills and lines. */
export function keysOf(type: string): ('minzoom' | 'maxzoom' | 'simplify' | 'minSize' | 'precision')[] {
    if (type === 'hillshade') return ['minzoom', 'maxzoom', 'simplify'];
    if (type === 'fill' || type === 'line' || type === 'fill-extrusion') return ['minzoom', 'maxzoom', 'simplify', 'minSize', 'precision'];
    return type === 'raster' || type === 'background' ? ['minzoom', 'maxzoom'] : ['minzoom', 'maxzoom', 'simplify', 'minSize'];
}

/** The ids of the layers that a warning of the render names, by the code of the warning. */
export function layersOfWarnings(warnings: string[]): Map<string, Set<string>> {
    const result = new Map<string, Set<string>>();
    for (const warning of warnings) {
        const code = /\b(E\d{4})\b/.exec(warning)?.[1];
        const id = /the layer "([^"]+)"/.exec(warning)?.[1];
        if (!code || !id) continue;
        if (!result.has(id)) result.set(id, new Set());
        result.get(id)!.add(code);
    }
    return result;
}

/** The kinds of suggestions. The page shows one group for each kind, with the reason once. */
export const suggestionKinds = {
    'not-drawn': {label: 'Layers that the server render does not draw', reason: 'The server render does not draw these layers (a line-pattern, a raster layer of a PMTiles archive, or a video or canvas source), and the map draws them a moment later. Hiding them also removes their warnings.'},
    'hillshade': {label: 'Hillshade', reason: 'The server shades the hillshade into images, which are often the largest part of a first view, and the map draws it a moment later.'},
    'extrusion': {label: '3D buildings', reason: 'The server render draws only the flat footprint of a 3D layer.'},
    'poi': {label: 'Points of interest', reason: 'Points of interest are many small icons and labels, and the map adds them a moment later.'},
    'housenumber': {label: 'House numbers', reason: 'House numbers are many labels that a reader does not need in the first moment.'},
    'road-labels': {label: 'Road labels and shields', reason: 'The server measures labels with an estimate, so road labels are often placed differently than on the map.'},
    'casing': {label: 'Casings and outlines', reason: 'Without casings, the roads of the first view have no outline until the map draws. The render writes the path of a road once and draws its casing from the same path, so a casing costs less than its road: the size of each layer shows what it saves here.'},
    'building': {label: 'Buildings', reason: 'Buildings are the largest part of a city view, and the map draws them a moment later.'},
    'minor-roads': {label: 'Small roads and paths', reason: 'Small roads and paths are dense in a city. The first view shows them from zoom 15.'},
    'large': {label: 'Large label layers in this view', reason: 'Each of these label layers is a tenth or more of the SVG here. The first view leaves them out up to the next zoom.'},
} as const;
export type SuggestionKind = keyof typeof suggestionKinds;

export type Suggestion = {layer: string; kind: SuggestionKind; change: Change; reason: string; bytes?: number};

const named = (layer: LayerInfo, pattern: RegExp) => pattern.test(layer.id) || pattern.test(layer.sourceLayer ?? '');

/**
 * The changes that the page suggests for a style. Most come from the style alone: the kinds of layers that the map
 * adds a moment later anyway (points of interest, road labels, house numbers, casings, buildings) and the layers that
 * the server render cannot draw. The others come from the bytes of the current view: a layer with a large share of
 * the SVG gets coarser shapes. A suggestion that the current changes already meet is left out.
 *
 * `bytes` has the bytes of each layer in the render of the style without the changes of the visitor, and `share` is the
 * share of each layer in the render with the changes (0 to 1).
 */
export function suggest({layers, changes, bytes, share, warnings, zoom}: {
    layers: LayerInfo[];
    changes: Record<string, Change>;
    bytes: Map<string, number>;
    share: Map<string, number>;
    warnings: Map<string, Set<string>>;
    zoom: number;
}): Suggestion[] {
    const result: Suggestion[] = [];
    for (const layer of layers) {
        if (effective(layer, changes, 'hidden') === true) continue;
        const here = bytes.get(layer.id);
        const hide = (kind: SuggestionKind) => result.push({layer: layer.id, kind, change: {hidden: true}, reason: suggestionKinds[kind].reason, bytes: here});
        const codes = warnings.get(layer.id);
        if (codes?.has('E2434')) { hide('not-drawn'); continue; }
        if (layer.type === 'fill-extrusion') { hide('extrusion'); continue; }
        if (layer.type === 'hillshade') { hide('hillshade'); continue; }
        if (layer.type === 'symbol' && named(layer, /(^|[_-])pois?($|[_-])/i)) { hide('poi'); continue; }
        if (layer.type === 'symbol' && named(layer, /housenumber|house_number|addresses/i)) { hide('housenumber'); continue; }
        if (layer.type === 'symbol' && named(layer, /transportation_name|road.*(label|name)|highway.*(name|shield)|street.*(label|name)|roads?_labels?/i)) { hide('road-labels'); continue; }
        if (layer.type === 'line' && /casing|outline/i.test(layer.id)) { hide('casing'); continue; }
        if (layer.type === 'fill' && named(layer, /building/i)) { hide('building'); continue; }
        if (layer.type === 'line' && /path|track|service|minor|pedestrian|footway|cycle|steps/i.test(layer.id)) {
            const minzoom = effective(layer, changes, 'minzoom') as number | undefined ?? layer.minzoom ?? 0;
            if (minzoom < 15) result.push({layer: layer.id, kind: 'minor-roads', change: {minzoom: 15}, reason: suggestionKinds['minor-roads'].reason, bytes: zoom < 15 ? here : undefined});
            continue;
        }
        // A label layer with a large share of the SVG in the current view. (The level of detail makes fills and lines
        // smaller; see `detailLevels`.)
        const part = share.get(layer.id) ?? 0;
        if (part < 0.1 || (here ?? 0) < 8000 || layer.type !== 'symbol') continue;
        const minzoom = effective(layer, changes, 'minzoom') as number | undefined ?? layer.minzoom ?? 0;
        if (zoom >= minzoom) result.push({layer: layer.id, kind: 'large', change: {minzoom: Math.floor(zoom) + 1}, reason: suggestionKinds.large.reason, bytes: here});
    }
    return result;
}

// An id of a layer comes from the style, so a string is escaped to stay one line of code, also inside <script>.
const escapes: Record<string, string> = {'\\': '\\\\', "'": "\\'", '\n': '\\n', '\r': '\\r', '\t': '\\t'};
const escape = (character: string) => escapes[character] ?? `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`;

/** A value of JavaScript as code: keys without quotes where they can go without, and strings with single quotes. */
export function toCode(value: unknown, indent = ''): string {
    if (typeof value === 'string') return `'${value.replace(/[\\'\u0000-\u001f<>\u2028\u2029\u007f]/g, escape)}'`;
    if (Array.isArray(value)) return `[${value.map(item => toCode(item, indent)).join(', ')}]`;
    if (value && typeof value === 'object') {
        const entries = Object.entries(value);
        if (!entries.length) return '{}';
        const inner = indent + '  ';
        const key = (name: string) => /^[A-Za-z_$][\w$]*$/.test(name) ? name : toCode(name);
        // An object of plain values goes on one line.
        if (entries.every(([, item]) => item === null || typeof item !== 'object')) return `{${entries.map(([name, item]) => `${key(name)}: ${toCode(item)}`).join(', ')}}`;
        return `{\n${entries.map(([name, item]) => `${inner}${key(name)}: ${toCode(item, inner)},`).join('\n')}\n${indent}}`;
    }
    return String(value);
}

export type CodeOptions = {embed?: boolean; style: string; center: [number, number]; zoom: number; width: number; height: number; tileZoomOffset: number; precision?: number; overrides: Record<string, Change> | false; detail?: DetailLevel; scheme?: 'light' | 'dark'; flat?: boolean};

const round = (value: number, places: number) => Number(value.toFixed(places));

/** Strings as the code of an array, wrapped at about 90 columns. */
function wrappedArray(items: string[], indent: string): string {
    const lines: string[] = [];
    let line = '';
    for (const item of items.map(id => toCode(id))) {
        if (line && line.length + item.length + 2 > 88 - indent.length) { lines.push(line); line = ''; }
        line += (line ? ' ' : '') + item + ',';
    }
    if (line) lines.push(line);
    return `[\n${lines.map(text => indent + '  ' + text).join('\n')}\n${indent}]`;
}

/**
 * The overrides as code. The hidden layers are in an array `hidden`, and with a level of detail, the layers whose only
 * change is the level are in two arrays, `fills` and `lines`. The object takes their entries from the arrays, so that
 * the code stays short. The result is the code of the object and the declarations that it needs, or none.
 */
export function overridesCode(overrides: Record<string, Change>, detail: DetailLevel | undefined, indent: string): {value: string; declarations: string} {
    const preset = detailLevels.find(level => level.id === detail);
    const groups = [
        {name: 'hidden', values: {hidden: true} as Change, ids: [] as string[], label: 'The layers that the first view leaves out.'},
        {name: 'shown', values: {hidden: false} as Change, ids: [] as string[], label: 'The layers that the style hides in the first view, and the first view shows.'},
        ...preset?.fill ? [
            {name: 'fills', values: preset.fill as Change, ids: [] as string[], label: `The fill layers that take the detail "${preset.label}".`},
            {name: 'lines', values: preset.line as Change, ids: [] as string[], label: `The line layers that take the detail "${preset.label}".`},
        ] : [],
    ];
    const equal = (a: Change, b: Change) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
    const inner = indent + '  ';
    const key = (name: string) => /^[A-Za-z_$][\w$]*$/.test(name) ? name : toCode(name);
    const entries: string[] = [];
    for (const [id, change] of Object.entries(overrides)) {
        const group = groups.find(candidate => equal(change, candidate.values));
        if (group) group.ids.push(id);
        else entries.push(`${inner}${key(id)}: ${toCode(change)},`);
    }
    // A list of one or two layers is shorter as entries.
    for (const group of groups) if (group.ids.length && group.ids.length < 3) { entries.unshift(...group.ids.map(id => `${inner}${key(id)}: ${toCode(group.values)},`)); group.ids = []; }
    const used = groups.filter(group => group.ids.length);
    const spread = used.map(group => `${inner}...Object.fromEntries(${group.name}.map(id => [id, ${toCode(group.values)}])),`);
    const all = [...spread, ...entries];
    const declarations = used.map(group => `// ${group.label}\nconst ${group.name} = ${wrappedArray(group.ids, '')};\n`).join('');
    return {value: all.length ? `{\n${all.join('\n')}\n${indent}}` : '{}', declarations};
}

/** The code that the visitor copies, for the `ssr` prop of the Vue component and for `renderFirstView`. */
export function codeOf(form: 'vue' | 'server', options: CodeOptions): string {
    const center = toCode([round(options.center[0], 5), round(options.center[1], 5)]);
    const zoom = round(options.zoom, 2);
    const hasOverrides = options.overrides === false || Object.keys(options.overrides).length > 0;
    const {value, declarations} = options.overrides === false ? {value: 'false', declarations: ''} : overridesCode(options.overrides, options.detail, '  ');
    const lines = (fields: string[]) => fields.map(field => `  ${field},`).join('\n');
    const ssr = [`width: ${options.width}`, `height: ${options.height}`];
    if (options.tileZoomOffset) ssr.push(`tileZoomOffset: ${options.tileZoomOffset}`);
    if (options.precision !== undefined && options.precision !== 1) ssr.push(`precision: ${options.precision}`);
    if (options.embed) ssr.push('inlineImages: true');
    if (options.flat && form === 'vue') ssr.push('terrain: null');
    const dark = options.scheme === 'dark';
    if (hasOverrides) ssr.push(`overrides: ${value}`);
    if (form === 'vue') {
        return `<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';

${declarations}const ssr = {
${lines(ssr)}
};
</script>

<template>
  <div style="height: ${options.height}px">
    <MapJr
      map-style="${options.style.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"
${dark ? '      color-scheme="dark"\n' : ''}      :initial-view="{center: ${center}, zoom: ${zoom}}"
      :ssr="ssr"
    />
  </div>
</template>
`;
    }
    return `import {renderFirstView} from '@map-jr/map-jr-gl/server';

${declarations}const {html} = await renderFirstView({
${lines([`style: ${toCode(options.style)}`, `center: ${center}`, `zoom: ${zoom}`, ...dark ? [`colorScheme: 'dark'`] : [], ...ssr, ...options.flat ? ['terrain: null'] : [], 'controls: []'])}
});
`;
}

/**
 * `map-jr:first-view` of a layer with a change: a key that the change sets replaces the key of `before`. A change that undoes
 * a key of the style (see `withoutStyle`) leaves the key out: `hidden: false`, `filter: null`, and an empty `paint` or
 * `layout`.
 */
export function ssrWithChange(before: unknown, change: Change): Record<string, unknown> {
    const ssr: Record<string, unknown> = {...(before && typeof before === 'object' ? before : {}), ...change};
    if (ssr.hidden === false) delete ssr.hidden;
    if (ssr.filter === null) delete ssr.filter;
    for (const key of ['paint', 'layout']) if (ssr[key] && typeof ssr[key] === 'object' && !Object.keys(ssr[key] as object).length) delete ssr[key];
    return ssr;
}

/**
 * The style with each change in `metadata["map-jr:first-view"]` of its layer, for a style that the visitor writes. A key that
 * the change sets replaces the key of the style, and the other keys of `map-jr:first-view` stay.
 */
export function styleWithChanges(style: unknown, overrides: Record<string, Change>): unknown {
    const copy = structuredClone(style) as {layers?: {id?: string; metadata?: Record<string, unknown>}[]};
    for (const layer of copy.layers ?? []) {
        const change = layer.id ? overrides[layer.id] : undefined;
        if (!change) continue;
        const metadata = layer.metadata && typeof layer.metadata === 'object' ? layer.metadata : {};
        layer.metadata = {...metadata, 'map-jr:first-view': ssrWithChange(metadata['map-jr:first-view'], change)};
    }
    return copy;
}

/**
 * The general levels of detail. A level sets `simplify` and `minSize` for every fill and line layer of the style. It
 * never makes a layer more detailed than its `map-jr:first-view` in the style or the defaults of `renderFirstView`, and a
 * change of one layer by the visitor takes the place of the level for that layer.
 */
export const detailLevels = [
    {id: 'style', label: 'As styled', text: 'The defaults of the first view and the map-jr:first-view of the style.', fill: undefined, line: undefined},
    {id: 'lighter', label: 'Lighter', text: 'Fills simplify 4, no areas under 16 px; lines simplify 3.', fill: {simplify: 4, minSize: 16}, line: {simplify: 3}},
    {id: 'light', label: 'Light', text: 'Fills simplify 6, no areas under 40 px; lines simplify 4.', fill: {simplify: 6, minSize: 40}, line: {simplify: 4}},
    {id: 'minimal', label: 'Minimal', text: 'Fills simplify 10, no areas under 100 px; lines simplify 6.', fill: {simplify: 10, minSize: 100}, line: {simplify: 6}},
] as const;
export type DetailLevel = typeof detailLevels[number]['id'];

/** The changes of a level of detail merged with the changes of the visitor, which win for each key they set. */
export function withDetail(layers: LayerInfo[], changes: Record<string, Change>, level: DetailLevel): Record<string, Change> {
    const preset = detailLevels.find(item => item.id === level);
    if (!preset?.fill) return changes;
    const result: Record<string, Change> = {...changes};
    for (const layer of layers) {
        const values: Partial<Record<'simplify' | 'minSize', number>> | undefined = layer.type === 'fill' || layer.type === 'fill-extrusion' ? preset.fill : layer.type === 'line' ? preset.line : undefined;
        if (!values) continue;
        const entry: Change = {};
        for (const key of ['simplify', 'minSize'] as const) {
            const value = values[key];
            if (value === undefined) continue;
            const fromStyle = typeof layer.style[key] === 'number' ? layer.style[key] as number : firstViewDefault(layer.type, key);
            if (value > fromStyle) entry[key] = value;
        }
        if (Object.keys(entry).length) result[layer.id] = {...entry, ...changes[layer.id]};
    }
    return result;
}

/**
 * The level that the page suggests from the size of each level in a view (gzip, in the order of `detailLevels`): the
 * lightest level that still saves at least 8% of the size of "As styled" against the level before it, up to `lightest`.
 * The page never suggests "Minimal", which can leave out lakes and parks that a reader sees, and with tiles of a lower
 * zoom it suggests at most "Lighter", because "Light" on coarser tiles leaves out islands.
 */
export function suggestedLevel(sizes: (number | undefined)[], lightest: DetailLevel = 'light'): DetailLevel | undefined {
    const first = sizes[0];
    if (!first || sizes.some(size => size === undefined)) return undefined;
    let chosen: DetailLevel = 'style';
    const last = detailLevels.findIndex(level => level.id === lightest);
    for (let index = 1; index <= last && index < sizes.length; index++) {
        if ((sizes[index - 1]! - sizes[index]!) / first < 0.08) break;
        chosen = detailLevels[index]!.id;
    }
    return chosen;
}

/** The values of `tileZoomOffset` that the page offers: the zoom levels below the zoom of the render. */
export const tileOffsets = [0, 1, 2, 3] as const;

/**
 * The values of `precision` that the page offers, in pixels of the render. 1 is the default of a first view; 0.5 suits an
 * element twice as large as the render, and 2 and 3 give shorter numbers and coarser outlines.
 */
export const precisionSteps = [0.5, 1, 2, 3] as const;

/** The `precision` of a value of the address, or 1 (the default of a first view) when it is not one of `precisionSteps`. */
export function precisionOf(value: string | null): number {
    const step = Number(value);
    return value !== null && (precisionSteps as readonly number[]).includes(step) ? step : 1;
}

/**
 * The `tileZoomOffset` that the page suggests from the size of the first view at each offset (gzip, in the order of
 * `tileOffsets`): 1 when it saves at least 10% of the size at 0, else 0. The page suggests no more than 1: with tiles of
 * two levels lower, a view loses most of its labels and the shape of coasts and islands (Liberty at the Stockholm
 * archipelago and in Manhattan, 2026-12-07).
 */
export function suggestedOffset(sizes: (number | undefined)[]): number | undefined {
    const [first, second] = sizes;
    if (!first || second === undefined) return undefined;
    return (first - second) / first >= 0.1 ? 1 : 0;
}

/**
 * The `precision` that the page suggests from the size of the first view at each step of `precisionSteps` (gzip): 2 for a
 * stage of at least 1,000,000 pixels (1440 by 900) when it saves at least 10% of the size at the step in use, else
 * `undefined`. A step of 2 moves a point by 1 px at most and is not seen on a large stage; on a small one it is, so the
 * page suggests none there. The page never suggests 3. Measured with the server renderer on 2026-12-08 (Liberty, Bright,
 * Positron and Elevation Zero at four views): 2 saves 7% to 22% at 800 by 500, 10% to 22% at 1440 by 900 and 11% to 23%
 * at 2560 by 1600 against 1; 3 saves 12% to 37%, with a grid of 3 px.
 */
export function suggestedPrecision(sizes: (number | undefined)[], current: number, width: number, height: number): number | undefined {
    const now = sizes[precisionSteps.indexOf(current as typeof precisionSteps[number])];
    const next = sizes[precisionSteps.indexOf(2)];
    if (current >= 2 || width * height < 1_000_000 || !now || next === undefined) return undefined;
    return (now - next) / now >= 0.1 ? 2 : undefined;
}

/** The bytes of a text after gzip, as a server sends it. */
export async function gzipBytes(value: string): Promise<number> {
    const stream = new Blob([value]).stream().pipeThrough(new CompressionStream('gzip'));
    return (await new Response(stream).arrayBuffer()).byteLength;
}

/** A number of bytes as text, such as "12.3 KB". */
export const formatBytes = (bytes: number) => bytes < 1000 ? `${bytes} B` : bytes < 1_000_000 ? `${(bytes / 1000).toFixed(bytes < 100_000 ? 1 : 0)} KB` : `${(bytes / 1_000_000).toFixed(bytes < 10_000_000 ? 2 : 1)} MB`;
