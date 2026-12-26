// Features of GeoJSON sources at a place, found on the page without a worker. `queryRenderedFeatures` uses this to
// give a result at once for the sources whose data the page has. The page loads this file only when the style has
// such a source, because it needs the expression compiler (for the filters of layers).
import type {Transform} from '../geo/geo.ts';
import {prepareSource, sliceGeoJSON, type GeoJSONOptions, type PreparedSource} from '../tiles/geojson.ts';
import {compileProp} from '../style/expr.ts';
import {circleCenters, circleRadius, circleTouches, featureKey, moveReach, movedCenter, pitchedCircles, queryTile, setReach, shiftBox, sizeOf, tileShift, tilesUnderBox, touches, typed, type QueriedFeature, type QuerySet, type TileBoxes, type TileQuery} from '../tiles/query.ts';
import {buildingsAt, place} from '../tiles/query-buildings.ts';
import {bySight, globeGround, inTileUnits, sightTouches} from '../tiles/query-screen.ts';

// (By the data and the name of the projection: the features are cut in the projection of the map.)
const prepared = new WeakMap<object, Record<string, PreparedSource>>();

/** What a question keeps of a source for the next one: the tiles that it cut, with the boxes of their features, and the largest sizes of its layers. */
const kept = new WeakMap<PreparedSource, Map<string, any>>();
/** The value `make()` of a source under `key`, which the last 64 stay of. */
function keep<T>(data: PreparedSource, key: string, make: () => T): T {
    let all = kept.get(data);
    if (!all) kept.set(data, all = new Map());
    const v = all.get(key) ?? make();
    all.delete(key);
    all.set(key, v);
    if (all.size > 64) all.delete(all.keys().next().value!);
    return v;
}

/** The features of one GeoJSON source that the given style layers draw in a rectangle of the screen. */
export function queryGeoJSON(source: string, spec: GeoJSONOptions & {data: object; maxzoom?: number}, tr: Transform, box: number[], sets: QuerySet[], /** The feature state of the source, by "sourceLayer|id". */ states?: Record<string, Record<string, unknown>>): QueriedFeature[] {
    const proj = tr.proj.name, byProj = prepared.get(spec.data) ?? {};
    prepared.set(spec.data, byProj);
    const data = byProj[proj] ??= prepareSource(spec.data, {...spec, projection: proj}, spec.maxzoom ?? 18);
    // (A circle or line whose size depends on the feature reaches as far as its largest size in the data; see `QuerySet.most`.)
    // (The features as the source prepared them, with the id that `promoteId` or `generateId` gives.)
    const maxzoom = spec.maxzoom ?? 18, zoom = Math.min(Math.max(Math.floor(tr.zoom), 0), maxzoom);
    sets = sets.map(s => {
        if (!s.size) return s;
        const z = s.size!, key = JSON.stringify(z), find = () => {
            const ps = [compileProp(z.a, 'number', z.line ? 1 : 5), compileProp(z.b, 'number', 0), compileProp(z.o, 'number', 0)], most = [0, 0, 0];
            for (const f of [...data.features, ...data.points ?? []]) {
                const g = {type: f.type, id: f.id, properties: f.properties, state: f.id === undefined ? undefined : states?.[`|${f.id}`]};
                ps.forEach((p, i) => most[i] = Math.max(most[i], Math.abs(p.eval(z.zoom, g))));
            }
            return most;
        }, most = /-state"/.test(key) ? find() : keep(data, key, find);
        return {...s, most};
    });
    const ask = (z: number, x: number, y: number, q: Partial<TileQuery>) => {
        const t = keep(data, `${z}/${x}/${y}`, () => ({layers: sliceGeoJSON(data, z, x, y), boxes: {} as TileBoxes}));
        return queryTile(t.layers, {source, proj, z, x, y, px: 0, py: 0, radius: 0, geometry: true, ...q}, states, t.boxes);
    };
    const out: QueriedFeature[] = [], seen = new Set<string>(), give = (f: QueriedFeature) => { const key = featureKey(f); if (!key || !seen.has(key)) seen.add(key), out.push(f); };
    // (On a globe each feature is tested on the screen, as `raised` of query-raised.ts does.)
    const sight = sets.filter(s => bySight(tr, s, box));
    if (sight.length) {
        const r = Math.min(4 * Math.max(...sight.map(setReach)), Math.max(tr.width, tr.height)), b = globeGround(tr, box, r), m = Math.max(...sight.map(s => Math.hypot(...tileShift(tr, s) ?? [0]))) / tr.worldSize;
        for (const t of tr.tileCover(0, maxzoom)) {
            const q = inTileUnits(tr, [b[0] - m, b[1] - m, b[2] + m, b[3] + m], t);
            for (const f of q ? ask(t.z, t.x, t.y, {box: q, sets: sight.map(s => ({...s, radius: 0, size: undefined, translate: undefined}))}) : []) {
                const s = sight.find(s => s.layer === f.layer)!;
                if (sightTouches(tr, {circleRadius, place, sizeOf, tileShift, touches, typed}, s, f, box, states, undefined, t)) give(f);
            }
        }
        sets = sets.filter(s => !sight.includes(s));
    }
    const pitched = pitchedCircles(tr, box, sets);
    // (A set with a translation is asked in each tile with the rectangle of the tile moved back; see `shiftBox`.)
    // (The tiles are chosen under the rectangle grown by the reach of the set; see `setReach`.)
    const groups = new Map<string, {box: number[]; pad: number; move?: [number, number]; sets: QuerySet[]}>();
    for (const s of sets) {
        if (s.kind === 'fill-extrusion') continue;
        const tilted = pitched?.circles.has(s), b = tilted ? pitched!.box : pitched?.box ?? box, pad = tilted ? 0 : setReach(s) + moveReach(tr, box, s), move = tilted ? undefined : tileShift(tr, s), key = b.join() + ',' + pad + ',' + move;
        groups.set(key, {box: b, pad, move, sets: [...groups.get(key)?.sets ?? [], s]});
    }
    for (const g of groups.values()) for (const t of tilesUnderBox(tr, g.box, {minzoom: 0, maxzoom}, g.pad, g.sets.some(s => pitched?.circles.has(s)))) {
        for (const f of ask(t.z, t.x, t.y, {box: shiftBox(t.box, g.move, t.scale), sets: g.sets.map(s => pitched?.circles.has(s) ? {...s, radius: 0, size: s.size && {...s.size, scale: t.scale * pitched.k}} : {...s, radius: s.radius * t.scale, size: s.size && s.radius ? {...s.size, scale: t.scale} : undefined})})) {
            const set = pitched && sets.find(s => s.layer === f.layer && pitched.circles.has(s));
            if (set && !circleCenters(f.geometry!).some(([lng, lat]) => circleTouches(tr, ...movedCenter(tr, set, tr.proj.x(lng, lat), tr.proj.y(lng, lat)), box, circleRadius(set, f, states), set.pitch!))) continue;
            give(f);
        }
    }
    for (const f of buildingsAt(tr, box, sets, zoom, ask, states)) give(f);
    return out;
}
