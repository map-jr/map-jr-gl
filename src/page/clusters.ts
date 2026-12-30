import type {PreparedSource} from '../tiles/geojson.ts';
import type {Map} from './map.ts';
import {absolute, asked, baseOf, before} from '../style/resolve.ts';
import {projectionWait} from './projection-stubs.ts';

/** The indexes of each map, by source. */
const made = new WeakMap<Map, globalThis.Map<string, {data: unknown; key: string; index: Promise<PreparedSource>}>>();
/**
 * The cluster index of the GeoJSON source `id`, with its specification `spec` and its data `given` at the call, for the cluster methods of `getSource()`. It is made on this thread at
 * the first call for the data. A URL gives what the map has for it: its answer, or the data from before while a `setData` with it loads or after it failed, as in MapLibre GL JS.
 * It makes no second request (#5763). (It runs with a map as `this`, as the functions of shot.ts do.)
 */
export async function clusterIndex(this: any, id: string, spec: any, given: unknown): Promise<PreparedSource> {
    let data = given;
    if (typeof given === 'string') {
        const url = absolute(given, baseOf(spec, this.styleBase));
        let request = asked(spec, url);
        data = before(spec, url).old;
        if (!data) {
            if (!request) {
                // (The style asks for a new source in a microtask, or after the code of its projection has loaded, as in `updateGeoJSON`.)
                await null;
                await projectionWait(this.projectionType);
                request = asked(spec, url) ?? this.geoJSONOf(url);
            }
            data = await request;
        }
    }
    const indexes = made.get(this) ?? made.set(this, new globalThis.Map()).get(this)!, known = indexes.get(id);
    // (The cluster options are part of the key: the compat entry can change them with `setClusterOptions`.)
    const key = '' + [spec.cluster, spec.clusterRadius, spec.clusterMaxZoom, this.tr.proj.name];
    if (known && known.data === data && known.key === key) return known.index;
    const index = (async () => {
        // Loaded only when a page asks about clusters, so that the page script stays small.
        const {prepareSource} = await import('../tiles/geojson.ts');
        return prepareSource(data, {...spec, projection: key.split(',')[3]}, spec.maxzoom ?? 18);
    })();
    indexes.set(id, {data, key, index});
    return index;
}
