// The buildings of fill-extrusion layers in a query of rendered features: a building is found where it is drawn, on its roof
// and on its walls (#5236). The engine (engine-query.ts) and the page (sync-query.ts) load this with the queries of
// query.ts, on demand. A tile gives the features with a polygon whose box is on the line of sight (`groundBehind`, `QuerySet.sweep`),
// and `buildingDepth` tests each of them on the screen.
import {EXTENT, clamp, mercX, mercY, type Transform} from '../geo/geo.ts';
import type {MapStates} from '../style/expr.ts';
import {boxOf, meets, placeAt, sizesOf, tileShift, touches, under, type FoundFeature, type QueriedFeature, type QuerySet, type TileQuery} from './query.ts';

/**
 * The ground that a building under the rectangle `box` of the screen can stand on: points in Mercator units (0 to 1)
 * whose convex hull has it. A tall building covers the ground behind it, so its outline can be anywhere between the
 * ground under the pointer and the ground under the camera, as in MapLibre GL JS (`cameraPointQueryGeometry`). Above
 * the horizon it ends at about the distance where the map ends. On flat ground each point has the height of the line of
 * sight there in meters as its third number (see `under`). `translate` of the set moves the points back.
 */
export function groundBehind(tr: Transform, box: number[], s?: QuerySet): number[][] {
    const [x0, y0, x1, y1] = box, ws = tr.worldSize, {cos, sin, cp, sp, d, mx, my, ppm} = tr.terms, m = s && tileShift(tr, s) || [0, 0], point = x0 === x1 && y0 === y1;
    const corners = point ? [[x0, y0]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    let out: number[][] = [];
    if (tr.globeness) {
        // The line of sight of a pixel is over the ground between that pixel and the pixel of the point under the camera.
        // (On a plane, of a flat projection, `cam` is not set: that point is straight down from the camera.)
        const G = tr.globe!, c = G.frame(tr).cam, l = Math.hypot(...c), [dx, dy] = tr.rolled(0, d * sp / Math.max(cp, 0.01));
        const [ex, ey] = l ? tr.mercToScreen(mercX(Math.atan2(c[0], c[2]) * 180 / Math.PI), clamp(mercY(Math.asin(c[1] / l) * 180 / Math.PI), 0, 1)) : [tr.cx + dx, tr.cy + dy];
        for (const [x, y] of corners) for (let i = 0; i <= 8; i++) { const [a, b] = tr.screenToMerc(x + (ex - x) * i / 8, y + (ey - y) * i / 8); out.push([a + Math.round(mx - a), b]); }
        if (!point) { const [w, s, e, n] = G.bounds(tr, [x0, y0, x1, y1]); out.push([mercX(w), clamp(mercY(n), 0, 1)], [mercX(e), clamp(mercY(s), 0, 1)]); }
        const xs = out.map(p => p[0]), ys = out.map(p => p[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        // (Tiles have one copy of the world here: ground on both sides of the antimeridian is the whole width.)
        if (b[0] < 0 || b[2] > 1) b[0] = 0, b[2] = 1;
        if (!point || !b[0] && b[2] === 1) out = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]];
    } else {
        // (The far plane of the map is about 7 d away, and farther for a camera that is less than 100 m high: see `farZ` of the engine.)
        const up = d * cp - tr.flatZ, far = 7 * Math.max(1, up / d, 100 * ppm / up), rays = corners.map(([x, y]) => [...tr.rolled(x - tr.cx, y - tr.cy, true), x, y]);
        // A side of a rectangle that crosses the line of the farthest ground, just below the horizon, has a line of sight there
        // too: that of a corner above it stays high over the ground, and `under` leaves it out.
        const line = (up / far * 1.05 - d * cp) / sp;
        if (!tr.heightAt) for (let i = 0, n = rays.length; i < n; i++) {
            const a = rays[i], b = rays[(i + 1) % n];
            if (a[1] < line !== b[1] < line) rays.push(a.map((v, j) => v + (b[j] - v) * (line - a[1]) / (b[1] - a[1])));
        }
        for (const [sx, sy, x, y] of rays) {
            // The line of sight: at `t` it is t * d deep in the view, and 0 is the camera, `up` pixels above the ground.
            const down = d * cp + sy * sp;
            const at = (t: number) => { const rx = t * sx, ry = d * sp + t * (sy * cp - d * sp); return [mx + (cos * rx + sin * ry) / ws, my + (cos * ry - sin * rx) / ws, ...tr.heightAt ? [] : [(up - t * down) / ppm]]; };
            const hit = up / down, t = down > 0 && hit > 0 && hit < far ? hit : far;
            // (With 3D terrain, it ends at the ground that is seen there.)
            out.push(tr.heightAt && t < far ? placeAt(tr, x, y) : at(t), at(0));
        }
    }
    return out.map(([x, y, ...h]) => [x - m[0] / ws, y - m[1] / ws, ...h]);
}

/**
 * The question for the buildings of a tile, in one pass for all the fill-extrusion layers of a source: each set of `asked` whose
 * `ground` (see `groundBehind`) touches the tile, with that ground in tile units, and the rectangle around them. Nothing when
 * no building of the tile can be under the question. `size` gives the height and the base of a set for the tile.
 */
export function inTile<A extends {s: QuerySet; ground: number[][]}>(asked: A[], t: {z: number; x: number; y: number; w: number}, size: (a: A) => QuerySet['size']): {box: [number, number, number, number]; sets: QuerySet[]} | undefined {
    const n = 2 ** t.z, sets: QuerySet[] = [], all: number[] = [];
    for (const a of asked) {
        const sweep = a.ground.map(([x, y, ...h]) => [((x - t.w) * n - t.x) * EXTENT, (y * n - t.y) * EXTENT, ...h]);
        if (!meets(sweep, [0, 0, EXTENT, EXTENT])) continue;
        for (const p of sweep) all.push(p[0], p[1]);
        sets.push({...a.s, radius: 0, sweep, size: size(a)});
    }
    return sets.length ? {box: boxOf(all) as [number, number, number, number], sets} : undefined;
}

/** The point `h` meters high at a Mercator position (0 to 1) in pixels of the screen, and its distance from the camera in pixels along the view (as `projectTile` of the engine gives it, which the page does not have). */
export function place(tr: Transform, x: number, y: number, h: number): [number, number, number] {
    const {cos, sin, cp, sp, d, ws, mx, my, ppm} = tr.terms, dx = (x - mx) * ws, dy = (y - my) * ws, ry = sin * dx + cos * dy, z = (h - tr.elevation) * ppm, depth = d - ry * sp - z * cp, k = d / depth;
    const [px, py] = tr.rolled((cos * dx - sin * dy) * k, (ry * cp - z * sp) * k), flat: [number, number, number] = [px + tr.cx, py + tr.cy, depth];
    return tr.globeness ? tr.globe!.toScreen(tr, x, y, h, flat) : flat;
}

/**
 * How far from the camera the building of a feature is in the rectangle `box` of the screen, or nothing when it is not
 * drawn there. The method is that of MapLibre GL JS (`queryIntersectsFeature` of its fill-extrusion layer): the top
 * at `height` and the wall under each segment are projected and tested on the screen, whatever the shape of the roof
 * is, and the nearest of them counts. For a point it is the distance of the face at the point, and for a rectangle that
 * of the nearest corner of a face. `t` is the tile that found the feature, whose `near` this takes away.
 */
export function buildingDepth(tr: Transform, s: QuerySet, f: FoundFeature, height: number, base: number, box: number[], t: {z: number; x: number; y: number; w: number}): number | undefined {
    const m = tileShift(tr, s) ?? [0, 0], ws = tr.worldSize, n = 2 ** t.z, polygons = f.near!, point = box[0] === box[2] && box[1] === box[3], near = tr.cameraDistance / 100;
    delete f.near;
    let best = Infinity;
    // (Each point of a face is [x * depth, y * depth, depth]: these are linear along a side, so a side that goes behind the camera is cut there.)
    const face = (rings: number[][][]) => {
        const flat: number[] = [], ends: number[] = [], all: number[][] = [];
        for (const ring of rings) {
            ring.forEach((a, i) => {
                const b = ring[(i + 1) % ring.length], k = (near - a[2]) / (b[2] - a[2]);
                if (a[2] >= near) all.push(a);
                if (a[2] < near !== b[2] < near) all.push(a.map((v, j) => v + (b[j] - v) * k));
            });
            ends.push(all.length);
        }
        for (const [x, y, z] of all) flat.push(x / z, y / z);
        if (!all.length || !touches(3, flat, ends, 0, 0, 0, box)) return;
        if (!point) { for (const p of all) best = Math.min(best, p[2]); return; }
        // The distance at the point: 1 / depth is linear on the screen, so three corners give it (the three with the largest triangle).
        const at = (i: number) => [flat[i * 2], flat[i * 2 + 1], 1 / all[i][2]], a = at(0), away = (p: number[]) => (p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2;
        const area = (p: number[], q: number[]) => (p[0] - a[0]) * (q[1] - a[1]) - (p[1] - a[1]) * (q[0] - a[0]);
        let b = a, e = a;
        for (let i = 1; i < all.length; i++) { const p = at(i); if (away(p) > away(b)) b = p; }
        for (let i = 1; i < all.length; i++) { const p = at(i); if (Math.abs(area(b, p)) > Math.abs(area(b, e))) e = p; }
        const k = area(b, e);
        if (k) best = Math.min(best, 1 / (a[2] + (area(box, e) * (b[2] - a[2]) + area(b, box) * (e[2] - a[2])) / k));
    };
    for (const rings of polygons) {
        const ground = rings.map(r => { const o: number[][] = []; for (let i = 0; i < r.length; i += 2) o.push([(t.x + r[i] / EXTENT) / n + t.w + m[0] / ws, (t.y + r[i + 1] / EXTENT) / n + m[1] / ws]); return o; }), all = ground.flat();
        // (Without copies of the world, the map draws nothing past its edge.)
        if (!tr.copies && !tr.globeness && (all.every(p => p[0] > 1) || all.every(p => p[0] < 0))) continue;
        // (On 3D terrain a polygon stands on the ground at the mean of its points, and a base of 0 reaches 10 m lower, as it is drawn.)
        const mean = (i: number) => all.reduce((v, p) => v + p[i], 0) / all.length, lift = tr.heightAt ? tr.heightAt(mean(0) - t.w - m[0] / ws, mean(1) - m[1] / ws, undefined, t.z) : 0;
        const top = Math.max(0, height) + lift, low = Math.max(0, base) + lift - (tr.heightAt && !(base > 0) ? 10 : 0);
        // (The globe hides a building when it hides each point of its top.)
        if (tr.globeness && all.every(([x, y]) => tr.globe!.hidden(tr, x, y, 0, top))) continue;
        const at = (h: number) => ground.map(r => r.map(([x, y]) => { const [a, b, z] = place(tr, x, y, h); return [a * z, b * z, z]; })), tops = at(top), lows = at(low);
        face(tops);
        // (A line has no wall from its last point to its first.)
        tops.forEach((r, j) => r.forEach((a, i) => { const k = (i || r.length) - 1; if (i || f.type === 'Polygon') face([[r[k], a, lows[j][i], lows[j][k]]]); }));
    }
    return best < Infinity ? best : undefined;
}

/** The height and the base in meters of a building of the set `s`, as `circleRadius` gives the size of a circle. */
export function heightsOf(s: QuerySet, f: QueriedFeature, states?: MapStates['f'][string]): [number, number] {
    if (!s.size) return [0, 0];
    const {r, w, g} = sizesOf(s, f, states);
    return [r.eval(s.size.zoom, g), w.eval(s.size.zoom, g)];
}

/**
 * For the page (sync-query.ts): the buildings of the sets of a GeoJSON source where they are drawn, the nearest first, from the
 * tiles of the ground that they can stand on. `ask` answers a question (see `queryTile`) from the tile that it names.
 */
export function buildingsAt(tr: Transform, box: number[], sets: QuerySet[], zoom: number, ask: (z: number, x: number, y: number, q: Partial<TileQuery>) => FoundFeature[], states?: MapStates['f'][string]): FoundFeature[] {
    const tall: FoundFeature[] = [];
    const asked = sets.filter(s => s.kind === 'fill-extrusion').map(s => ({s, ground: under(groundBehind(tr, box, s), Math.max(0, ...s.most ?? []))}));
    const ground = asked.flatMap(a => a.ground), xs = ground.map(p => p[0]), ys = ground.map(p => p[1]);
    const range = (n: number) => [Math.min(...xs), Math.max(...xs), Math.max(0, Math.min(...ys)), Math.min(1 - 1e-9, Math.max(...ys))].map(v => Math.floor(v * n));
    // (A question that covers very many tiles takes larger ones.)
    let z = zoom, r = range(2 ** z);
    while (z && (r[1] - r[0] + 1) * (r[3] - r[2] + 1) > 256) r = range(2 ** --z);
    const n = 2 ** z;
    for (let tx = r[0]; tx <= r[1]; tx++) for (let y = r[2]; y <= r[3]; y++) {
        const w = Math.floor(tx / n), x = tx - w * n, t = {z, x, y, w}, q = (!w || tr.copies) && inTile(asked, t, a => a.s.size);
        if (q) for (const f of ask(z, x, y, {...q, zoom})) {
            const {s} = asked.find(a => a.s.layer === f.layer)!;
            f.depth = buildingDepth(tr, s, f, ...heightsOf(s, f, states), box, t);
            if (f.depth) tall.push(f);
        }
    }
    return tall.sort((a, b) => a.depth! - b.depth!);
}
