// The part `raised` of the library (src/engine/parts.ts, #5345), which loads on demand: the queries of the features that are tested on
// the screen, where they are drawn (`sightTouches` of query-screen.ts). These are the circles and lines of a source with `heightMode`, in
// the air, and on the globe the circles, lines and fills of each source (#5501). The engine loads it with the first query of such a map.
// The part also has the tiles that a view needs only for symbols in the air (`coverRaised`, #6025, #6032). The engine loads it for them with the
// first style that has a layer with `symbol-height-offset`.
// Its functions run as methods of the engine, as those of engine-query.ts do, and they get that module as
// their first argument (`import` would put a second copy of its code into this part).
import {latFromMerc, lngFromMerc, type TileID, type Transform} from '../geo/geo.ts';
import {withRaised} from '../geo/raised-tiles.ts';
import type {CompiledLayer, SourceInfo} from '../style/style.ts';
import type {FoundFeature, QueriedFeature, QuerySet} from '../tiles/query.ts';
import {bySight, inTileUnits, screenTouches, sightQuestions, sightTouches} from '../tiles/query-screen.ts';
import type {LabelSrc} from '../tiles/tile.ts';
import type {Command, TileState} from './engine.ts';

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
    const tr = this.tr, source = sets[0].source, up = this.layers.find((l: CompiledLayer) => l.id === sets[0].layer).raised;
    let asked: {t: TileID; box: [number, number, number, number]; sets: QuerySet[]}[] = [];
    const tiles: TileID[] = tr.tileCover(src.minzoom, src.maxzoom, src.tileSize, false, this.lod[source]);
    if (up) {
        // (The rectangle grows by the reach of a circle that is four times as near as the center of the map. The box of the ground grows by a
        // quarter of its size, for a point below the ground.)
        const [s] = sets, r = Math.min(4 * m.setReach(s), Math.max(tr.width, tr.height)), b = m.boxOf(m.groundBehind(tr, [c.box[0] - r, c.box[1] - r, c.box[2] + r, c.box[3] + r], s).flatMap(p => [p[0], p[1]])), gx = (b[2] - b[0]) / 4, gy = (b[3] - b[1]) / 4;
        for (const t of tiles) {
            const box = inTileUnits(tr, [b[0] - gx, b[1] - gy, b[2] + gx, b[3] + gy], t);
            if (box) asked.push({t, box, sets: [{layer: s.layer, sourceLayer: s.sourceLayer, filter: s.filter, also: s.also, radius: 0, ring: s.ring, kind: s.kind, raised: true}]});
        }
    } else asked = sightQuestions(tr, m, c.box, sets, tiles);
    return asked.map(({t, ...q}) => m.askTile.call(this, src, {
        source, proj: tr.proj.c ? 'world' : tr.proj.name, z: t.z, zoom: up || t.z >= src.maxzoom ? Math.max(t.z, Math.floor(tr.zoom)) : t.z, x: t.x, y: t.y, px: 0, py: 0, radius: 0, ...q, geometry: true,
    }).then((found: QueriedFeature[]) => (found as FoundFeature[]).filter(f => {
        const hit = sightTouches(tr, m, sets, f, c.box, this.states.f[source], t, up);
        delete f.heights;
        if (!c.geometry) delete f.geometry;
        return hit;
    })));
}

/** `screenTouches` for a live point at the Mercator position (x, y) with the height `z`, in the world of the map's projection. */
export function liveTouches(this: any, m: Queries, L: CompiledLayer, s: QuerySet, x: number, y: number, z: number, box: number[], r: number): boolean {
    const P = this.tr.proj, lng = lngFromMerc(x), lat = latFromMerc(y);
    return screenTouches(this.tr, m, L.type, s, [[[P.x(lng, lat), P.y(lng, lat)]]], L.raised ? [z] : undefined, box, r, 0, L.raised);
}

/** The highest `symbol-height-offset` that the tiles of a layer had so far, and the `tilesVersion` when it was read. A changed layer is a new object. */
const highest = new WeakMap<CompiledLayer, {high: number; version: number}>();
/**
 * `tiles`, the tiles of a source in the view `tr`, and the tiles that only its raised symbols need (see `withRaised`). A height
 * from the data is known once a tile has it, as in MapLibre GL JS. It stays when that tile goes, so that a view that comes back asks for the tile.
 */
export function coverRaised(this: any, tr: Transform, source: string, tiles: TileID[], tileSize: number): TileID[] {
    if (tr.flat && tr.globeness) return tiles; // (A projection of reproject.ts has a cover of its own.)
    let high = 0;
    for (const L of this.layers as CompiledLayer[]) {
        const h = L.type === 'symbol' && L.source === source && L.visible && tr.zoom >= L.minzoom && tr.zoom < L.maxzoom && L.p.lift;
        if (!h) continue;
        if (!h.dd) high = Math.max(high, +h.eval(tr.zoom) || 0);
        if (!h.dd && !h.zoom) continue;
        let seen = highest.get(L);
        if (!seen) highest.set(L, seen = {high: 0, version: -1});
        if (seen.version !== this.tilesVersion) {
            seen.version = this.tilesVersion;
            for (const [key, t] of this.tiles as Map<string, TileState>) if (key.startsWith(source + '|')) for (const l of (t.gl?.labels[L.id] ?? []) as LabelSrc[]) if (l.lift! > seen.high) seen.high = l.lift!;
        }
        high = Math.max(high, seen.high);
    }
    const {minzoom, maxzoom} = this.style.sources[source];
    return withRaised(tr, tiles, high, minzoom, maxzoom, tileSize, this.lod[source]);
}
