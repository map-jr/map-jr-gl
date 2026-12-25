// The part `raised` of the library (src/engine/parts.ts, #5345), which loads on demand: the queries of the circles and lines of a
// source with `heightMode`, which are found where they are drawn, in the air. The engine loads it with the first query of a map
// that has such a layer. Its functions run as methods of the engine, as those of engine-query.ts do, and they get that module as
// their first argument (`import` would put a second copy of its code into this part).
import {EXTENT, latFromMerc, lngFromMerc, type TileID} from '../geo/geo.ts';
import {compileProp} from '../style/expr.ts';
import type {CompiledLayer, SourceInfo} from '../style/style.ts';
import type {FoundFeature, QueriedFeature, QuerySet} from '../tiles/query.ts';
import type {Command} from './engine.ts';

type Queries = typeof import('./engine-query.ts');

/**
 * The features of a circle or line layer `s` of a source with `heightMode` that are drawn in the rectangle of a question (#5345).
 * A point in the air covers the ground behind it, so its place on the ground is between the ground under the pointer and the
 * ground under the camera, as for a building. The tiles of the view give the features near that ground with their heights, and `raisedTouches` tests them.
 */
export function raised(this: any, m: Queries, src: SourceInfo, c: Extract<Command, {type: 'queryRendered'}>, s: Extract<Command, {type: 'queryRendered'}>['sets'][number]): Promise<QueriedFeature[]>[] {
    const tr = this.tr, L: CompiledLayer = this.layers.find((l: CompiledLayer) => l.id === s.layer), jobs: Promise<QueriedFeature[]>[] = [];
    // (The rectangle grows by the reach of a circle that is four times as near as the center of the map. The box of the ground grows by a
    // quarter of its size, for a point below the ground.)
    const r = Math.min(4 * m.setReach(s), Math.max(tr.width, tr.height)), b = m.boxOf(m.groundBehind(tr, [c.box[0] - r, c.box[1] - r, c.box[2] + r, c.box[3] + r], s).flatMap(p => [p[0], p[1]])), gx = (b[2] - b[0]) / 4, gy = (b[3] - b[1]) / 4;
    const z = s.size, [width, gap, shift] = z?.line ? [compileProp(z.a, 'number', 1), compileProp(z.b, 'number', 0), compileProp(z.o, 'number', 0)] : [];
    for (const t of tr.tileCover(src.minzoom, src.maxzoom, src.tileSize, false, this.lod[s.source]) as TileID[]) {
        const n = 2 ** t.z, box = [((b[0] - gx - t.w) * n - t.x) * EXTENT, ((b[1] - gy) * n - t.y) * EXTENT, ((b[2] + gx - t.w) * n - t.x) * EXTENT, ((b[3] + gy) * n - t.y) * EXTENT] as [number, number, number, number];
        if (box[0] > EXTENT || box[1] > EXTENT || box[2] < 0 || box[3] < 0) continue;
        jobs.push(m.askTile.call(this, src, {
            source: s.source, proj: tr.proj.c ? 'world' : tr.proj.name, z: t.z, zoom: Math.max(t.z, Math.floor(tr.zoom)), x: t.x, y: t.y, px: 0, py: 0, radius: 0, box, geometry: true,
            sets: [{layer: s.layer, sourceLayer: s.sourceLayer, filter: s.filter, also: s.also, radius: 0, ring: s.ring, kind: s.kind, raised: true}],
        }).then((found: QueriedFeature[]) => (found as FoundFeature[]).filter(f => {
            const g = f.geometry as {type: string; coordinates: any};
            const parts: number[][][] = g.type === 'Point' ? [[g.coordinates]] : /^(MultiPoint|LineString)$/.test(g.type) ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates.flat() : g.coordinates;
            let size = s.radius, offset = 0;
            if (L.type === 'circle') size = m.circleRadius(s, f, this.states.f[f.source]);
            else if (width) { const g = m.typed(f, this.states.f[f.source]); size = m.sizeOf(true, width.eval(z!.zoom, g), gap!.eval(z!.zoom, g)); offset = shift!.eval(z!.zoom, g); }
            const hit = raisedTouches.call(this, m, L, s, tr.proj.c ? parts : parts.map(p => p.map(([lng, lat]) => [tr.proj.x(lng, lat), tr.proj.y(lng, lat)])), f.heights, c.box, size, offset, t);
            delete f.heights;
            if (!c.geometry) delete f.geometry;
            return hit;
        })));
    }
    return jobs;
}

/**
 * Whether a circle or a line of a source with `heightMode` is drawn in the rectangle `box` of the screen, as the shaders `circle` and `line`
 * of gl.ts draw it. `parts`: its points in Mercator units (0 to 1), with the height of each in `heights`. `r`: the radius of the circle
 * with its stroke, or half of the width of the line, in pixels. `t`: the tile of the feature (without it, a live point).
 */
function raisedTouches(this: any, q: Queries, L: CompiledLayer, s: QuerySet, parts: number[][][], heights: number[] | undefined, box: number[], r: number, offset = 0, t?: TileID): boolean {
    const tr = this.tr, ws = tr.worldSize, m = q.tileShift(tr, s) ?? [0, 0], d = tr.cameraDistance, near = d / 100;
    const at = (x: number, y: number, h: number): [number, number, number] => tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, x * EXTENT, y * EXTENT, h);
    const inside = (points: number[][]) => q.touches(3, points.flatMap(p => [p[0], p[1]]), [points.length], 0, 0, 0, box);
    let i = 0;
    return parts.some(part => {
        const points = part.map(([x, y]) => {
            const h = (heights?.[i++] ?? 0) + (L.raised === 'ground' && tr.heightAt ? tr.heightAt(x, y, undefined, t?.z) : 0);
            x += (t?.w ?? (tr.copies ? Math.round(tr.mx - x) : 0)) + m[0] / ws; y += m[1] / ws;
            return [x, y, h, tr.globeness && tr.globe!.hidden(tr, x, y, 0, h) ? 0 : at(x, y, h)[2]];
        });
        if (L.type === 'circle') return points.some(([x, y, h, depth]) => {
            if (depth < near) return false;
            const [px, py] = at(x, y, h), k = d / depth, [onMap, scaled] = s.pitch ?? [false, true], R = scaled ? r * k : r;
            if (!onMap) return Math.hypot(Math.max(box[0] - px, 0, px - box[2]), Math.max(box[1] - py, 0, py - box[3])) <= R;
            return inside(Array.from({length: 24}, (_, j) => { const a = j * Math.PI / 12, l = R / k / ws; return at(x + Math.cos(a) * l, y + Math.sin(a) * l, h); }));
        });
        return points.some((b, j) => {
            let a = points[j - 1];
            if (!a || a[3] < near && b[3] < near || a[0] === b[0] && a[1] === b[1]) return false;
            // (The part of the segment in front of the camera. The numbers are linear along it, but not on the globe, where an end can be hidden.)
            if (a[3] < near || b[3] < near) {
                if (tr.globeness) return false;
                const cut = a.map((v, k) => v + (b[k] - v) * (near - a[3]) / (b[3] - a[3]));
                if (a[3] < near) a = cut; else b = cut;
            }
            // The line lies level at its height, with the width in pixels that it has at the height of the center of the map (see `u_center`).
            const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (a[1] - b[1]) / l, ny = (b[0] - a[0]) / l;
            const side = (p: number[], w: number) => { const k = Math.min(p[3] / at(p[0], p[1], tr.elevation)[2] || 1, 1) / ws * w; return at(p[0] + nx * k, p[1] + ny * k, p[2]); };
            return inside([side(a, offset - r), side(b, offset - r), side(b, offset + r), side(a, offset + r)]);
        });
    });
}

/** `raisedTouches` for a live point at the Mercator position (x, y) with the height `z`, in the world of the map's projection. */
export function liveTouches(this: any, m: Queries, L: CompiledLayer, s: QuerySet, x: number, y: number, z: number, box: number[], r: number): boolean {
    const P = this.tr.proj, lng = lngFromMerc(x), lat = latFromMerc(y);
    return raisedTouches.call(this, m, L, s, [[[P.x(lng, lat), P.y(lng, lat)]]], [z], box, r);
}
