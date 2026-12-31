// The style with what a description of the main API adds to it: the page (src/page/host.ts) and the server renderer use it, and the compat
// entry does not, so it is not in the chunk that both entries load (#2861).
import type {SpriteInput} from '../page/host.ts';

/**
 * A style with a GeoJSON source for each key of `data` that is not the id of a source of the style (#487), and an empty `data` for a GeoJSON source of the style that has none (#1189). The source has
 * the default options, and no features unless `full` (for a renderer that gets the data with the style). `other` gets
 * each key that is the id of a source of another type.
 */
export function withData(style: any, data: Record<string, unknown> | undefined, full?: boolean, other?: (id: string, type: string) => void) {
    if (!data) return style;
    let sources = style.sources ?? {};
    for (const id in data) {
        const s = sources[id];
        if (!s) sources = {...sources, [id]: {type: 'geojson', data: full ? data[id] : {type: 'FeatureCollection', features: []}}};
        else if (s.type !== 'geojson') other?.(id, s.type);
        else if (full) sources = {...sources, [id]: {...s, data: data[id]}};
        else if (s.data == null) sources = {...sources, [id]: {...s, data: {type: 'FeatureCollection', features: []}}};
    }
    return sources === style.sources ? style : {...style, sources};
}

/** The error of a key of `data` that is the id of a source of another type. */
export const dataTypeError = (id: string, type: string) => new Error(`[map-jr-gl] E487 data: the source "${id}" has the type "${type}", and only a GeoJSON source takes data. Use another key in "data", or another id for the source.`);

/**
 * A style with the `sources`, `layers`, `terrain` and `sprite` of the description. A `terrain` of `null` removes that of
 * the style (a flat map), and no `terrain` keeps it. Each sprite of the description is added to the sprites of the style, in place of a sprite with the same id (#495).
 * A layer with the id of a layer of the style replaces it in its place, or goes below `before` when it has one (#5367).
 * `before: {type}` is the first layer of the style of that type (#5410).
 */
export function extended(style: any, extend?: {sources?: Record<string, object>; layers?: ({id: string; before?: string | {type: string}} & Record<string, unknown>)[]; terrain?: object | null; sprite?: SpriteInput[] | null}) {
    if (!extend) return style;
    const layers = [...style.layers];
    for (const {before, ...layer} of extend.layers ?? []) {
        const had = layers.findIndex(l => l.id === layer.id);
        if (had >= 0) layers.splice(had, 1);
        const at = !before ? had : layers.findIndex(l => typeof before === 'string' ? l.id === before : style.layers.some((x: {id: string; type: string}) => x.id === l.id && x.type === before.type));
        layers.splice(at < 0 ? layers.length : at, 0, layer);
    }
    const add = Array.isArray(extend.sprite) ? extend.sprite : [], own = typeof style.sprite === 'string' ? [{id: 'default', url: style.sprite}] : Array.isArray(style.sprite) ? style.sprite : [];
    return {
        ...style, sources: {...style.sources, ...extend.sources}, layers, terrain: extend.terrain === undefined ? style.terrain : extend.terrain ?? undefined,
        ...(add.length ? {sprite: [...own.filter((s: {id: string}) => !add.some(a => a.id === s.id)), ...add.map(({id, url}) => ({id, url}))]} : {}),
    };
}
