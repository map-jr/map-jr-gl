// The part `raised` of the library (src/engine/parts.ts, #5345), which loads on demand: the queries of the features that are tested on
// the screen, where they are drawn (`sightTouches` of query-screen.ts). These are the circles and lines of a source with `heightMode`, in
// the air, and on the globe the circles, lines and fills of each source (#5501). The engine loads it with the first query of such a map.
// Its functions run as methods of the engine, as those of engine-query.ts do, and they get that module as
// their first argument (`import` would put a second copy of its code into this part).
import {latFromMerc, lngFromMerc, type TileID} from '../geo/geo.ts';
import type {CompiledLayer, SourceInfo} from '../style/style.ts';
import type {FoundFeature, QueriedFeature, QuerySet} from '../tiles/query.ts';
import {bySight, globeGround, inTileUnits, screenTouches, sightTouches} from '../tiles/query-screen.ts';
import type {Command} from './engine.ts';

type Queries = typeof import('./engine-query.ts');
type Question = Extract<Command, {type: 'queryRendered'}>;

export {bySight};

/**
 * The features of the layers `sets` of a source that are drawn in the rectangle of a question: one layer of a source with `heightMode`
 * (#5345), or the layers of another source on the globe. A point in the air covers the ground behind it, so its place on the ground is
 * between the ground under the pointer and the ground under the camera, as for a building. The tiles of the view give the features near
 * that ground, and `sightTouches` tests them.
 */
export function raised(this: any, m: Queries, src: SourceInfo, c: Question, sets: Question['sets']): Promise<QueriedFeature[]>[] {
    const tr = this.tr, layer = (id?: string): CompiledLayer => this.layers.find((l: CompiledLayer) => l.id === id), up = layer(sets[0].layer).raised, jobs: Promise<QueriedFeature[]>[] = [], source = sets[0].source;
    // (The rectangle grows by the reach of a circle that is four times as near as the center of the map. The box of the ground grows by a
    // quarter of its size, for a point below the ground.)
    const r = Math.min(4 * Math.max(...sets.map(s => m.setReach(s))), Math.max(tr.width, tr.height));
    const b = up ? m.boxOf(m.groundBehind(tr, [c.box[0] - r, c.box[1] - r, c.box[2] + r, c.box[3] + r], sets[0]).flatMap(p => [p[0], p[1]])) : globeGround(tr, c.box, r);
    // (A layer that is drawn moved by `*-translate` is asked with the ground moved back.)
    const moves = up ? [0] : sets.map(s => Math.hypot(...m.tileShift(tr, s) ?? [0]) / tr.worldSize), gx = up ? (b[2] - b[0]) / 4 : Math.max(...moves), gy = up ? (b[3] - b[1]) / 4 : gx;
    for (const t of tr.tileCover(src.minzoom, src.maxzoom, src.tileSize, false, this.lod[source]) as TileID[]) {
        const box = inTileUnits(tr, [b[0] - gx, b[1] - gy, b[2] + gx, b[3] + gy], t);
        if (box) jobs.push(m.askTile.call(this, src, {
            source, proj: tr.proj.c ? 'world' : tr.proj.name, z: t.z, zoom: up || t.z >= src.maxzoom ? Math.max(t.z, Math.floor(tr.zoom)) : t.z, x: t.x, y: t.y, px: 0, py: 0, radius: 0, box, geometry: true,
            sets: sets.map(s => ({layer: s.layer, sourceLayer: s.sourceLayer, filter: s.filter, also: s.also, radius: 0, ring: s.ring, kind: s.kind, raised: !!up})),
        }).then((found: QueriedFeature[]) => (found as FoundFeature[]).filter(f => {
            const hit = sightTouches(tr, m, sets.find(s => s.layer === f.layer)!, f, c.box, this.states.f[source], up, t);
            delete f.heights;
            if (!c.geometry) delete f.geometry;
            return hit;
        })));
    }
    return jobs;
}

/** `screenTouches` for a live point at the Mercator position (x, y) with the height `z`, in the world of the map's projection. */
export function liveTouches(this: any, m: Queries, L: CompiledLayer, s: QuerySet, x: number, y: number, z: number, box: number[], r: number): boolean {
    const P = this.tr.proj, lng = lngFromMerc(x), lat = latFromMerc(y);
    return screenTouches(this.tr, m, L.type, s, [[[P.x(lng, lat), P.y(lng, lat)]]], L.raised ? [z] : undefined, box, r, 0, L.raised);
}
