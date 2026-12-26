/**
 * Methods of `MapInstance` that few maps call and that answer later in any case: `watchFeatures`, `watchSource`, the cluster
 * methods, and `queryElevation` for a route or a list of positions. The file loads with the first call of one of them.
 */
import type {Map, RequestTransform} from './map.ts';
import {isOptions, type FeaturePlace} from './map.ts';
import type {MapElevationOptions, MapInstance, Position} from './host.ts';
import {withCode} from '../tiles/requests.ts';

type Found = {layer?: unknown; source: string; id?: unknown; properties: unknown};

/** Reads the forms of `watchFeatures` and `watchSource`: `(listener)`, `(options, listener)` and `(at, options, listener)`. */
function watchArgs(args: unknown[]): [FeaturePlace | undefined, any, (features: any[]) => void] {
    const listener = args[args.length - 1] as (features: any[]) => void;
    if (args.length === 1) return [undefined, {}, listener];
    if (args.length === 2) return isOptions(args[0]) || args[0] == null ? [undefined, args[0] ?? {}, listener] : [args[0] as FeaturePlace, {}, listener];
    return [args[0] as FeaturePlace | undefined, args[1] ?? {}, listener];
}
/**
 * Asks the question of `watchFeatures` (without `source`) or `watchSource` now and after each change that can change its
 * answer, and gives each new answer to the listener. The result stops it.
 */
export function watch(host: MapInstance, map: Map, alive: () => boolean, source: string | undefined, args: unknown[]): () => void {
    const [at, o, listener] = watchArgs(args), {state} = host;
    const ask = (): Promise<Found[]> => source === undefined ? host.queryFeatures(at, o) : host.querySource(source, at, o);
    // A watch of a source also calls the listener when `loaded` of the source changes, so that an empty result that is final is told.
    // One question at a time. An event during a question asks again after it.
    let last: string | undefined, busy = false, again = false, stopped = false;
    const run = () => {
        if (busy) { again = true; return; }
        busy = true;
        const loaded = source === undefined ? '' : String(state.get().sources[source]?.loaded);
        ask().then(found => {
            const text = loaded + JSON.stringify(found.map(f => [(f.layer as {id?: string})?.id ?? f.layer, f.source, f.id, f.properties]));
            if (alive() && !stopped && text !== last) { last = text; listener(found); }
        }, e => {
            // (A query of a removed map or of a lost context has no answer and is asked again later. Any other
            // rejection is a mistake of the caller: it is an error of the map, once until the answer changes. The code E10022 is
            // the one of "The query has no answer", which the production files keep without the text; #2148.)
            const text = 'e' + (e as Error)?.message;
            if (alive() && !stopped && text !== last && !text.includes('] E10022 ')) { last = text; map.fire('error', {error: e}); }
        }).finally(() => { busy = false; if (again && !stopped) { again = false; run(); } });
    };
    const data = (e: any) => { if (!source || !e.sourceId || e.sourceId === source) run(); };
    const moved = () => { if (!at || typeof (at as number[])[0] !== 'number') run(); };
    map.on('sourcedata', data); map.on('idle', run); map.on('moveend', moved);
    const unload = source === undefined ? () => {} : state.subscribe(s => s.sources[source]?.loaded, run);
    run();
    return () => { stopped = true; unload(); map.off('sourcedata', data); map.off('idle', run); map.off('moveend', moved); };
}

/** `clusterExpansionZoom`, `clusterChildren` and `clusterLeaves`: the method of the core source, with a message that names the method of the map. */
export async function cluster(map: Map, name: string, id: string, clusterId: number, options?: {limit?: number; offset?: number}): Promise<any> {
    try {
        const source = map.getSource(id) as any;
        if (!source?.getClusterLeaves) throw new Error(`E217 "${id}" is not a GeoJSON source of the style.`);
        if (typeof options !== 'object' && options !== undefined) throw new Error(`E503 the third argument is ${options}. Pass {limit, offset}, for example clusterLeaves(sourceId, clusterId, {limit: 50, offset: 100}).`);
        return await source['getC' + name.slice(1)](clusterId, options?.limit, options?.offset);
    } catch (e) { throw withCode(new Error(`[map-jr-gl] ${name}(): ${(e as Error)?.message?.replace(/^\[map-jr-gl\] /, '')}`)); }
}

/**
 * The heights of a route or of a list of positions, with the source of the style (#4438). `waiting` has what `destroy()` calls:
 * the promise then rejects.
 */
export async function elevations(map: Map, alive: () => boolean, waiting: Set<() => void>, at: {type: 'LineString'; coordinates: readonly Position[]} | readonly Position[], options: MapElevationOptions, transform: RequestTransform): Promise<any> {
    const ac = new AbortController(), stop = () => ac.abort(new Error('[map-jr-gl] E24438 queryElevation(): the map was removed before the heights were read.')), forward = () => ac.abort(options.signal!.reason);
    waiting.add(stop);
    options.signal?.aborted ? forward() : options.signal?.addEventListener('abort', forward, {once: true});
    try {
        if (!alive()) stop(); // (removed while this file loaded)
        else if (!map.getStyle()) {
            const failed = () => new Error('[map-jr-gl] E34438 queryElevation(): the style did not load, so the map has no "raster-dem" source to read. Fix the style, and call queryElevation() again.');
            if (map.styleFailed) throw failed();
            await new Promise<void>((resolve, reject) => {
                const done = () => { map.off('style.load', ok); map.off('error', bad); waiting.delete(drop); }, ok = () => { done(); resolve(); }, bad = () => { if (map.styleFailed) { done(); reject(failed()); } };
                const drop = () => { stop(); done(); reject(ac.signal.reason); };
                waiting.add(drop); map.on('style.load', ok); map.on('error', bad);
            });
        }
        if (!alive()) throw ac.signal.reason;
        const {signal, ...rest} = options, found = await (await import('../tile-query.ts')).queryMapElevation((map.getStyle()?.sources ?? {}) as any, id => map.sourceBase(id), at as any, {...rest, signal: ac.signal, transformRequest: transform});
        if (!alive()) throw ac.signal.reason;
        return found;
    } finally { waiting.delete(stop); options.signal?.removeEventListener('abort', forward); }
}
