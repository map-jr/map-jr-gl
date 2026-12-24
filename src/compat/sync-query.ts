// Features of GeoJSON sources at a place, found on the page without a worker. `queryRenderedFeatures` uses this to
// give a result at once for the sources whose data the page has. The page loads this file only when the style has
// such a source, because it needs the expression compiler (for the filters of layers).
import type {Transform} from '../geo/geo.ts';
import {prepareSource, sliceGeoJSON, type GeoJSONOptions, type PreparedSource} from '../tiles/geojson.ts';
import {compileProp} from '../style/expr.ts';
import {circleCenters, circleRadius, circleTouches, featureKey, moveReach, movedCenter, pitchedCircles, queryTile, setReach, shiftBox, tileShift, tilesUnderBox, under, type FoundFeature, type QueriedFeature, type QuerySet} from '../tiles/query.ts';
import {buildingDepth, groundBehind, heightsOf, sweepOf} from '../tiles/query-buildings.ts';

// (By the data and the name of the projection: the features are cut in the projection of the map.)
const prepared = new WeakMap<object, Record<string, PreparedSource>>();

/** The features of one GeoJSON source that the given style layers draw in a rectangle of the screen. */
export function queryGeoJSON(source: string, spec: GeoJSONOptions & {data: object; maxzoom?: number}, tr: Transform, box: number[], sets: QuerySet[], /** The feature state of the source, by "sourceLayer|id". */ states?: Record<string, Record<string, unknown>>): QueriedFeature[] {
    const proj = tr.proj.name, byProj = prepared.get(spec.data) ?? {};
    prepared.set(spec.data, byProj);
    const data = byProj[proj] ??= prepareSource(spec.data, {...spec, projection: proj}, spec.maxzoom ?? 18);
    // (A circle or line whose size depends on the feature reaches as far as its largest size in the data; see `QuerySet.most`.)
    // (The features as the source prepared them, with the id that `promoteId` or `generateId` gives.)
    const feats = [...data.features, ...data.points ?? []];
    sets = sets.map(s => {
        if (!s.size) return s;
        const z = s.size, ps = [compileProp(z.a, 'number', z.line ? 1 : 5), compileProp(z.b, 'number', 0), compileProp(z.o, 'number', 0)], most = [0, 0, 0];
        for (const f of feats) {
            const g = {type: f.type, id: f.id, properties: f.properties, state: f.id === undefined ? undefined : states?.[`|${f.id}`]};
            ps.forEach((p, i) => most[i] = Math.max(most[i], Math.abs(p.eval(z.zoom, g))));
        }
        return {...s, most};
    });
    const out: QueriedFeature[] = [], seen = new Set<string>(), pitched = pitchedCircles(tr, box, sets);
    // (A set with a translation is asked in each tile with the rectangle of the tile moved back; see `shiftBox`.)
    // (The tiles are chosen under the rectangle grown by the reach of the set; see `setReach`.)
    const groups = new Map<string, {box: number[]; pad: number; move?: [number, number]; sets: QuerySet[]}>();
    for (const s of sets) {
        if (s.kind === 'fill-extrusion') continue;
        const tilted = pitched?.circles.has(s), b = tilted ? pitched!.box : pitched?.box ?? box, pad = tilted ? 0 : setReach(s) + moveReach(tr, box, s), move = tilted ? undefined : tileShift(tr, s), key = b.join() + ',' + pad + ',' + move;
        groups.set(key, {box: b, pad, move, sets: [...groups.get(key)?.sets ?? [], s]});
    }
    for (const g of groups.values()) for (const t of tilesUnderBox(tr, g.box, 0, spec.maxzoom ?? 18, g.pad)) {
        for (const f of queryTile(sliceGeoJSON(data, t.z, t.x, t.y), {source, proj, z: t.z, pitch: tr.pitch, bearing: tr.bearing, x: t.x, y: t.y, px: 0, py: 0, radius: 0, box: shiftBox(t.box, g.move, t.scale), geometry: true, sets: g.sets.map(s => pitched?.circles.has(s) ? {...s, radius: 0, size: s.size && {...s.size, scale: t.scale * pitched.k}} : {...s, radius: s.radius * t.scale, size: s.size && s.radius ? {...s.size, scale: t.scale} : undefined})}, states)) {
            const set = pitched && sets.find(s => s.layer === f.layer && pitched.circles.has(s));
            if (set && !circleCenters(f.geometry!).some(([lng, lat]) => circleTouches(tr, ...movedCenter(tr, set, tr.proj.x(lng, lat), tr.proj.y(lng, lat)), box, circleRadius(set, f, states), set.pitch!))) continue;
            const key = featureKey(f);
            if (key && seen.has(key)) continue;
            seen.add(key);
            out.push(f);
        }
    }
    // The buildings, where they are drawn (see `buildingDepth`), from the tiles of the ground that they can stand on. The
    // nearest piece of a feature that several tiles hold is the one that is given.
    const tall: FoundFeature[] = [];
    for (const s of sets) if (s.kind === 'fill-extrusion') {
        const ground = under(groundBehind(tr, box, s), Math.max(0, ...s.most ?? [])), xs = ground.map(p => p[0]), ys = ground.map(p => p[1]), zoom = Math.min(Math.max(Math.floor(tr.zoom), 0), spec.maxzoom ?? 18);
        const range = (n: number) => [Math.min(...xs), Math.max(...xs), Math.max(0, Math.min(...ys)), Math.min(1 - 1e-9, Math.max(...ys))].map(v => Math.floor(v * n));
        // (A question that covers very many tiles takes larger ones.)
        let z = zoom, r = range(2 ** z);
        while (z && (r[1] - r[0] + 1) * (r[3] - r[2] + 1) > 256) r = range(2 ** --z);
        const n = 2 ** z;
        for (let tx = r[0]; tx <= r[1]; tx++) for (let y = r[2]; y <= r[3]; y++) {
            const w = Math.floor(tx / n), x = tx - w * n, q = sweepOf(ground, {z, x, y, w});
            if (q) for (const f of queryTile(sliceGeoJSON(data, z, x, y), {source, proj, z, zoom, pitch: tr.pitch, bearing: tr.bearing, x, y, px: 0, py: 0, radius: 0, box: q.box, geometry: true, sets: [{...s, radius: 0, sweep: q.sweep}]}, states) as FoundFeature[]) {
                f.depth = buildingDepth(tr, s, f, ...heightsOf(s, f, states), box, {z, x, y, w});
                if (f.depth) tall.push(f);
            }
        }
    }
    for (const f of tall.sort((a, b) => a.depth! - b.depth!)) {
        const key = featureKey(f);
        if (!key || !seen.has(key)) seen.add(key), out.push(f);
    }
    return out;
}
