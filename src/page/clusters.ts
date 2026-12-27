import type {PreparedSource} from '../tiles/geojson.ts';
import type {Map} from './map.ts';
import {absolute, baseOf} from '../style/resolve.ts';

/** The indexes of each map, by source. */
const made = new WeakMap<Map, globalThis.Map<string, {data: unknown; key: string; index: Promise<PreparedSource>}>>();
/**
 * The cluster index of the GeoJSON source `id`, with its specification `spec` and its data `given` at the call, for the cluster methods of `getSource()`. It is made on this thread at
 * the first call for the data. (It runs with a map as `this`, as the functions of shot.ts do.)
 */
export function clusterIndex(this: any, id: string, spec: any, given: unknown): Promise<PreparedSource> {
    const indexes = made.get(this) ?? made.set(this, new globalThis.Map()).get(this)!, known = indexes.get(id);
    // (The cluster options are part of the key: the compat entry can change them with `setClusterOptions`.)
    const key = '' + [spec.cluster, spec.clusterRadius, spec.clusterMaxZoom, this.tr.proj.name];
    if (known && known.data === given && known.key === key) return known.index;
    const index = (async () => {
        const data = typeof given === 'string' ? await this.geoJSONOf(absolute(given, baseOf(spec, this.styleBase))) : given;
        // Loaded only when a page asks about clusters, so that the page script stays small.
        const {prepareSource} = await import('../tiles/geojson.ts');
        return prepareSource(data, {...spec, projection: key.split(',')[3]}, spec.maxzoom ?? 18);
    })();
    indexes.set(id, {data: given, key, index});
    return index;
}
