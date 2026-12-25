// The part `query` of the library (src/engine/parts.ts, #2342), which loads on demand: the queries of features
// (`queryRenderedFeatures`, `querySourceFeatures`). The tile workers use `queryTile` of query.ts, and the engine the
// functions below. The engine starts to load the part after the first `idle` of a map, so that it does not delay the
// first picture. A query that comes before the part has loaded waits for it. (The page's GeoJSON queries of the compat
// entry, sync-query.ts, use query.ts alone.)
//
// The functions below run as methods of the engine (src/engine/engine.ts): each is called with `fn.call(this, ...)` and reads
// the members of the engine, as the functions of 3D terrain do (src/engine/terrain.ts). The build gives each `this.name` the
// same short name in every file (scripts/private-names.mjs). They answer from tile data, independent of what is drawn.
import {EXTENT, clamp, latFromMerc, lngFromMerc, type TileID} from '../geo/geo.ts';
import {compileFilter, own as ownProperty, pickImage, textOf, type Feature} from '../style/expr.ts';
import {overlaps} from '../tiles/tile.ts';
import {isGeometrySource, screenTranslate, tileURL, type CompiledLayer, type SourceInfo} from '../style/style.ts';
import {VARIANT} from '../style/markers.ts';
import {boxAround, flatSize, groundSteps, liftOf, padBy, stretchAt} from '../labels/placement.ts';
import {boxOf, circleCenters, circleRadius, circleTouches, featureKey, fromWorld, moveReach, movedCenter, pitchedCircles, setReach, shiftBox, sizeOf, sizesOf, tileShift, tilesUnderBox, touches as touchesBox, typed, type FoundFeature, type QueriedFeature, type QuerySet, type TileQuery} from '../tiles/query.ts';
import {buildingDepth, groundBehind, inTile} from '../tiles/query-buildings.ts';
import type {Command} from './engine.ts';
import type {LiveShown} from './animate.ts';
import {sampleElevation} from '../tiles/elevation.ts';
import {imagePixels} from '../tiles/exact-pixels.ts';
import {fetchTile} from '../tiles/tile-fetch.ts';
import {withTimeout} from '../tiles/requests.ts';

export * from '../tiles/query.ts';

/**
 * The tile worker that answers a query about a tile: the one that loaded the tile, because it has the bytes that
 * the map shows. A tile of a GeoJSON source goes to the one worker that has the data of the source (`geoHome`, #962),
 * and another tile that the map does not have to the next worker in turn.
 */
function queryBackend(this: any, source: string, z: number, x: number, y: number) {
    return this.backends[this.style.sources[source]?.type === 'geojson' ? this.geoHome(source) : this.tiles.get(`${source}|${z}/${x}/${y}`)?.backend ?? this.nextBackend++ % this.backends.length];
}

/**
 * Asks the tile worker of a tile (see `queryBackend`). A tile of a `sparse` source that the server does not have is asked
 * from the ancestor that it is cut from (see `standIn` in engine.ts).
 */
function askTile(this: any, src: SourceInfo, q: TileQuery) {
    const at: [number, number, number] = this.tiles.get(`${q.source}|${q.z}/${q.x}/${q.y}`)?.from ?? [q.z, q.x, q.y];
    return queryBackend.call(this, q.source, q.z, q.x, q.y).query(tileURL(src, at[0], at[1], at[2], this.dpr, this.tr.proj.c?.tileMatrixSet), at[0] < q.z ? {...q, cut: at} : q);
}

/**
 * The points of a live source (animate.ts) that the sets of a query touch in a rectangle of the screen. They are in no tile,
 * so they are tested here, where the map draws them now. A point on its way has the properties of its newest data, and not
 * numbers between the old and the new ones: the map does not know which number is an angle (#5346). A set that names no
 * layer (`querySource`) takes the point itself.
 */
function liveFound(this: any, source: string, box: number[], sets: {layer: string; also?: unknown; pitch?: [boolean, boolean]}[], geometry?: boolean): QueriedFeature[] {
    const out: QueriedFeature[] = [], zoom = this.tr.zoom;
    for (const s of sets) {
        const L: CompiledLayer | undefined = this.layers.find((l: CompiledLayer) => l.id === s.layer), test = compileFilter(s.also);
        if (s.layer && (!L || L.type !== 'circle' && L.type !== 'symbol' || L.visible === false)) continue;
        const ctx = {zoom, f: null as Feature | null};
        if (L?.type === 'symbol') {
            // (A live symbol is found on the boxes of its icon and its text of the last frame, where it is drawn: see `liveLabels`.)
            for (const {layer, f, x, y, boxes} of this.liveShown as LiveShown[] ?? []) {
                ctx.f = f;
                if (layer !== L.id || test && !test(ctx) || !boxes.some(b => touches(b, box))) continue;
                out.push({source, sourceLayer: '', id: f.id, type: 'Point', layer: s.layer, properties: f.properties!, ...geometry ? {geometry: {type: 'Point', coordinates: [lngFromMerc(x), latFromMerc(y)]}} : {}} as QueriedFeature);
            }
            continue;
        }
        for (const {x, y, z, f, ends} of this.anim.livePoints.call(this, source)) {
            const now = ends?.[1] ?? f;
            ctx.f = f;
            if (L?.filter && !L.filter(ctx) || test && !test({zoom, f: now})) continue;
            // (The size is that of `drawLive`: the radius and the stroke at the zoom of the map, for this point.)
            const r = L ? L.p.radius.eval(zoom, f) + L.p.strokeWidth.eval(zoom, f) : 0;
            if (L?.raised ? !raisedTouches.call(this, L, s as any, [[[this.tr.proj.x(lngFromMerc(x), latFromMerc(y)), this.tr.proj.y(lngFromMerc(x), latFromMerc(y))]]], [z], box, r)
                : !circleTouches(this.tr, ...movedCenter(this.tr, s as any, x, y), box, r, s.pitch ?? [false, true])) continue;
            out.push({source, sourceLayer: '', id: f.id, type: 'Point', layer: s.layer || undefined, properties: now.properties!, ...geometry ? {geometry: {type: 'Point', coordinates: [lngFromMerc(x), latFromMerc(y)]}} : {}} as QueriedFeature);
        }
    }
    return out;
}

/** The features that the given style layers draw in a rectangle of the screen, from the tiles of the present zoom. */
export async function queryRendered(this: any, c: Extract<Command, {type: 'queryRendered'}>): Promise<QueriedFeature[]> {
    c = {...c, sets: c.sets.map(s => {
        if (!s.size) return s;
        const most = [0, 0, 0];
        for (const t of this.tiles.values()) this.most.get(t.gl!)?.[s.layer]?.forEach((v: number, i: number) => most[i] = Math.max(most[i], v));
        return {...s, most};
    })};
    const jobs: Promise<QueriedFeature[]>[] = [];
    // (The symbol layers of the question whose features are tested with their icon, and the distance in pixels for their text.)
    const radii = new Map<string, number>(), shown = new Map<string, Shown[]>();
    // (The places in their tiles of the features whose labels are in the rectangle: see `QuerySet.at`.)
    const wants = new Map<string, Map<string, number[]>>();
    // (The circle and line layers of the sources with `heightMode`: see `raised`.)
    const up = new Set(c.sets.filter(s => /^(circle|line)$/.test(this.layers.find((l: CompiledLayer) => l.id === s.layer && l.raised)?.type)));
    // (The circle layers of a tilted map, whose features are tested on the screen with `circleTouches`.)
    const pitched = pitchedCircles(this.tr, c.box, c.sets.filter(s => !up.has(s))), circles = new Map([...pitched?.circles ?? []].map(s => [s.layer, s]));
    const live: QueriedFeature[] = [];
    for (const [name, src] of Object.entries<SourceInfo>(this.style.sources)) {
        const mine = c.sets.filter(s => s.source === name && this.layers.find((l: CompiledLayer) => l.id === s.layer)?.visible !== false);
        if (!mine.length || !isGeometrySource(src)) continue;
        if (this.live?.has(name)) { live.push(...liveFound.call(this, name, c.box, mine, c.geometry)); continue; }
        // A feature of a symbol layer is found where its icon is drawn. The tiles are asked with a rectangle that
        // has grown by the farthest reach of an icon of the layer, in the other direction (an icon that reaches 30
        // pixels up from its point is under a pointer that is 30 pixels above the point). Each feature that
        // comes back is then tested with its own icon (`underIcon`). Sets with the same rectangle are asked together.
        const tall = mine.filter(s => s.kind === 'fill-extrusion' && this.layers.some((l: CompiledLayer) => l.id === s.layer));
        if (tall.length) jobs.push(...buildings.call(this, src, c, tall));
        for (const s of mine) if (up.has(s)) jobs.push(...raised.call(this, src, c, s));
        const boxes = new Map<string, {box: number[]; pad: number; move?: number[]; sets: typeof mine; exact: boolean}>();
        for (const s of mine) {
            if (s.kind === 'fill-extrusion' || up.has(s)) continue;
            const L = this.layers.find((l: CompiledLayer) => l.id === s.layer), r = s.radius;
            let reach: [number, number, number, number] | null = L?.type === 'symbol' ? iconReach.call(this, L) : null;
            // (The text of a label can reach farther than its icon: the reach covers both. Text along a line is not
            // counted: its label names its feature below.)
            const texts = L?.type === 'symbol' ? labelBoxes.call(this, L.id) : [];
            for (const t of texts) {
                if (t.line) continue;
                const d = [t.box[0] - t.x, t.box[1] - t.y, t.box[2] - t.x, t.box[3] - t.y];
                reach = reach ? [Math.min(reach[0], d[0]), Math.min(reach[1], d[1]), Math.max(reach[2], d[2]), Math.max(reach[3], d[3])] : [d[0], d[1], d[2], d[3]];
            }
            // (A symbol layer with no icon and no shown text is still tested with `underIcon`, so that a line whose
            // label is hidden is not found along its geometry: #1916.)
            if (L?.type === 'symbol') reach ??= [0, 0, 0, 0];
            if (reach) {
                radii.set(s.layer, r), shown.set(s.layer, texts);
                // (A label with a box in the rectangle names its feature, as it does in MapLibre GL JS, and the tile gives that
                // feature whether or not its geometry is near.)
                const want = new Map<string, number[]>(), add = (of: string) => { const i = of.lastIndexOf('/'), k = of.slice(0, i); (want.get(k) ?? want.set(k, []).get(k)!).push(+of.slice(i + 1)); };
                for (const t of texts) if (touches(t.box, c.box)) add(t.of);
                wants.set(s.layer, want);
            }
            const circle = circles.get(s.layer) === s;
            const box = reach ? [c.box[0] - Math.max(reach[2], r), c.box[1] - Math.max(reach[3], r), c.box[2] - Math.min(reach[0], -r), c.box[3] - Math.min(reach[1], -r)] : circle ? pitched!.box : c.box, pad = reach || circle ? 0 : setReach(s) + moveReach(this.tr, c.box, s);
            // (A fill, line or extrusion that is drawn moved is asked in each tile with the tile's rectangle moved back, in tile units: #2438.)
            const move = reach || circle ? undefined : tileShift(this.tr, s), key = box.join() + ',' + pad + ',' + move;
            const group = boxes.get(key) ?? {box, pad, move, sets: [], exact: !!reach || circle};
            // (A tilted circle whose size depends on the feature is asked with its size grown as `pitchedCircles` grows the rectangle.)
            group.sets.push(circle && s.size ? {...s, radius: 0, size: {...s.size, scale: pitched!.k}} : reach || circle ? {...s, radius: 0} : s);
            boxes.set(key, group);
        }
        for (const {box, pad, move, sets, exact} of boxes.values()) {
            const asked = new Set<string>(), tiles = tilesUnderBox(this.tr, box, src.minzoom, src.maxzoom, pad);
            for (const t of tiles) asked.add(`${t.z}/${t.x}/${t.y}`);
            // (A label can belong to a tile of another zoom than the tiles under the rectangle, as on a tilted map or on the globe.
            // The features of that tile that the label names are asked from it, with a rectangle that touches nothing.)
            for (const s of sets) for (const [key, at] of wants.get(s.layer) ?? []) {
                if (asked.has(key)) continue;
                const [z, x, y] = key.split('/').map(Number);
                jobs.push(askTile.call(this, src, {
                    source: name, proj: this.tr.proj.c ? 'world' : this.tr.proj.name, z, zoom: Math.max(z, Math.floor(this.tr.zoom)), x, y, px: 0, py: 0, radius: 0, box: [-1e6, -1e6, -1e6 + 1, -1e6 + 1], geometry: true,
                    sets: [{at, layer: s.layer, sourceLayer: s.sourceLayer, filter: s.filter, also: s.also, radius: 0, ring: s.ring, kind: s.kind}],
                }));
            }
            for (const t of tiles) jobs.push(askTile.call(this, src, {
                source: name, proj: this.tr.proj.c ? 'world' : this.tr.proj.name, z: t.z, zoom: Math.max(t.z, Math.floor(this.tr.zoom)), x: t.x, y: t.y, px: 0, py: 0, radius: 0, box: shiftBox(t.box, move, t.scale), geometry: c.geometry || exact,
                sets: sets.map(s => ({at: wants.get(s.layer)?.get(`${t.z}/${t.x}/${t.y}`) ?? (wants.has(s.layer) ? [] : undefined), layer: s.layer, sourceLayer: s.sourceLayer, filter: s.filter, also: s.also, radius: s.radius * t.scale, ring: s.ring, kind: s.kind, size: s.size && (s.radius || s.size.scale) ? {...s.size, scale: t.scale * (s.size.scale ?? 1)} : undefined})),
            }));
        }
    }
    // A feature that is in two tiles is given one time, when it has an id or comes from a GeoJSON source.
    const seen = new Set<string>();
    // (The tile workers give the geometry in a projection of `addProjection` as world positions: see `fromWorld`.)
    const found = (await Promise.all(jobs)).flat() as FoundFeature[];
    // (The piece of a building that is nearest to the camera is the one that is given.)
    found.sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0));
    return (this.tr.proj.c ? fromWorld(this.tr.proj, found) : found).filter(f => {
        const L = radii.has(f.layer!) && this.layers.find((l: CompiledLayer) => l.id === f.layer);
        if (L && !underIcon.call(this, L, f, c.box, shown.get(f.layer!)!)) return false;
        const circle = circles.get(f.layer!);
        if (circle && !circleCenters(f.geometry!).some(([lng, lat]) => circleTouches(this.tr, ...movedCenter(this.tr, circle, this.tr.proj.x(lng, lat), this.tr.proj.y(lng, lat)), c.box, circleRadius(circle, f, this.states.f[f.source]), circle.pitch!))) return false;
        if ((L || circle) && !c.geometry) delete f.geometry;
        const key = featureKey(f);
        return !key || (seen.has(key) ? false : (seen.add(key), true));
    }).concat(live);
}

/**
 * The buildings of the fill-extrusion layers `sets` of a source that are drawn in the rectangle of a question, each with its
 * distance from the camera (see `buildingDepth`). A building can stand in another tile than the ground under the pointer, so the
 * tiles are those of the view that the line of sight passes over.
 */
function buildings(this: any, src: SourceInfo, c: Extract<Command, {type: 'queryRendered'}>, sets: Extract<Command, {type: 'queryRendered'}>['sets']): Promise<QueriedFeature[]>[] {
    const tr = this.tr, zoom = tr.zoom, jobs: Promise<QueriedFeature[]>[] = [], source = sets[0].source;
    const asked = sets.map(s => {
        const {height, base, roofShape} = this.layers.find((l: CompiledLayer) => l.id === s.layer).p;
        // (Whether the tiles have the heights, found at the zoom that they were built for. The shader reads others at the zoom of the map: see `Batch.lift`.)
        return {s, height, base, built: height.dd || base.dd || roofShape.dd || roofShape.eval(zoom) !== 'flat', ground: groundBehind(tr, c.box, s)};
    });
    for (const t of tr.tileCover(src.minzoom, src.maxzoom, src.tileSize, false, this.lod[source]) as TileID[]) {
        const band = this.tiles.get(`${source}|${t.key}`)?.band ?? this.buildZoom(source, t), at = (a: typeof asked[number]) => a.built ? band : zoom;
        // (The tiles get the present value of a height in a transition, which they do not know.)
        const q = inTile(asked, t, a => ({a: a.height.dd ? a.s.size!.a : a.height.eval(at(a)), b: a.base.dd ? a.s.size!.b : a.base.eval(at(a)), zoom: at(a)}));
        if (q) jobs.push(askTile.call(this, src, {
            source, proj: tr.proj.c ? 'world' : tr.proj.name, z: t.z, zoom: t.z < src.maxzoom ? t.z : Math.max(t.z, Math.floor(zoom)), x: t.x, y: t.y, px: 0, py: 0, radius: 0, ...q, geometry: true,
        }).then((found: QueriedFeature[]) => (found as FoundFeature[]).filter(f => {
            const g = typed(f, this.states.f[source]), a = asked.find(a => a.s.layer === f.layer)!;
            f.depth = buildingDepth(tr, a.s, f, a.height.eval(at(a), g), a.base.eval(at(a), g), c.box, t);
            if (!c.geometry) delete f.geometry;
            return f.depth;
        })));
    }
    return jobs;
}

/**
 * The features of a circle or line layer `s` of a source with `heightMode` that are drawn in the rectangle of a question (#5345).
 * A point in the air covers the ground behind it, so its place on the ground is between the ground under the pointer and the
 * ground under the camera, as for a building. The tiles of the view give the features near that ground with their heights, and `raisedTouches` tests them.
 */
function raised(this: any, src: SourceInfo, c: Extract<Command, {type: 'queryRendered'}>, s: Extract<Command, {type: 'queryRendered'}>['sets'][number]): Promise<QueriedFeature[]>[] {
    const tr = this.tr, L: CompiledLayer = this.layers.find((l: CompiledLayer) => l.id === s.layer), jobs: Promise<QueriedFeature[]>[] = [];
    // (The rectangle grows by the reach of a circle that is four times as near as the center of the map. The box of the ground grows by a
    // quarter of its size, for a point below the ground.)
    const r = Math.min(4 * setReach(s), Math.max(tr.width, tr.height)), b = boxOf(groundBehind(tr, [c.box[0] - r, c.box[1] - r, c.box[2] + r, c.box[3] + r], s).flatMap(p => [p[0], p[1]])), gx = (b[2] - b[0]) / 4, gy = (b[3] - b[1]) / 4;
    for (const t of tr.tileCover(src.minzoom, src.maxzoom, src.tileSize, false, this.lod[s.source]) as TileID[]) {
        const n = 2 ** t.z, box = [((b[0] - gx - t.w) * n - t.x) * EXTENT, ((b[1] - gy) * n - t.y) * EXTENT, ((b[2] + gx - t.w) * n - t.x) * EXTENT, ((b[3] + gy) * n - t.y) * EXTENT] as [number, number, number, number];
        if (box[0] > EXTENT || box[1] > EXTENT || box[2] < 0 || box[3] < 0) continue;
        jobs.push(askTile.call(this, src, {
            source: s.source, proj: tr.proj.c ? 'world' : tr.proj.name, z: t.z, zoom: Math.max(t.z, Math.floor(tr.zoom)), x: t.x, y: t.y, px: 0, py: 0, radius: 0, box, geometry: true,
            sets: [{layer: s.layer, sourceLayer: s.sourceLayer, filter: s.filter, also: s.also, radius: 0, ring: s.ring, kind: s.kind, raised: true}],
        }).then((found: QueriedFeature[]) => (found as FoundFeature[]).filter(f => {
            const g = f.geometry as {type: string; coordinates: any}, z = s.size;
            const parts: number[][][] = g.type === 'Point' ? [[g.coordinates]] : /^(MultiPoint|LineString)$/.test(g.type) ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates.flat() : g.coordinates;
            let size = s.radius, offset = 0;
            if (L.type === 'circle') size = circleRadius(s, f, this.states.f[f.source]);
            else if (z) { const {r, w, o, g} = sizesOf(s, f, this.states.f[f.source]); size = sizeOf(true, r.eval(z.zoom, g), w.eval(z.zoom, g)); offset = o.eval(z.zoom, g); }
            const hit = raisedTouches.call(this, L, s, tr.proj.c ? parts : parts.map(p => p.map(([lng, lat]) => [tr.proj.x(lng, lat), tr.proj.y(lng, lat)])), f.heights, c.box, size, offset, t);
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
function raisedTouches(this: any, L: CompiledLayer, s: QuerySet, parts: number[][][], heights: number[] | undefined, box: number[], r: number, offset = 0, t?: TileID): boolean {
    const tr = this.tr, ws = tr.worldSize, m = tileShift(tr, s) ?? [0, 0], d = tr.cameraDistance, near = d / 100;
    const at = (x: number, y: number, h: number): [number, number, number] => tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, x * EXTENT, y * EXTENT, h);
    const inside = (points: number[][]) => touchesBox(3, points.flatMap(p => [p[0], p[1]]), [points.length], 0, 0, 0, box);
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

/** The tile of zoom `z` at a position, and the position in it (0 to 1). */
function tileAt(this: any, lng: number, lat: number, z: number) {
    const n = 2 ** z, mx = ((this.tr.proj.x(lng, lat) % 1) + 1) % 1 * n, my = clamp(this.tr.proj.y(lng, lat), 0, 1 - 1e-9) * n;
    return {x: Math.floor(mx), y: Math.floor(my), u: mx - Math.floor(mx), v: my - Math.floor(my)};
}

/** `queryElevation()`: the height in meters at a position, read from a tile of a `raster-dem` source that this map fetches for it (the last 16 stay). */
export async function queryElevation(this: any, c: Extract<Command, {type: 'elevation'}>): Promise<number | null> {
    const entry = Object.entries<SourceInfo>(this.style.sources).find(([name, src]) => src.type === 'raster-dem' && (!c.source || c.source === name));
    if (!entry) throw new Error(c.source
        ? `[map-jr-gl] E1214 queryElevation(): the style has no "raster-dem" source "${c.source}". Name a source of type "raster-dem".`
        : '[map-jr-gl] E11214 queryElevation(): the style has no "raster-dem" source. Add a source of type "raster-dem" to the style.');
    const src = entry[1], z = clamp(Math.floor(c.zoom ?? src.maxzoom), src.minzoom, src.maxzoom), t = tileAt.call(this, c.lng, c.lat, z);
    const url = tileURL(src, z, t.x, t.y, this.dpr, this.tr?.proj.c?.tileMatrixSet);
    const dem: Map<string, Promise<{width: number; height: number; data: Uint8ClampedArray} | null>> = this.dem;
    let pixels = dem.get(url);
    if (!pixels) {
        pixels = (async () => {
            const bytes = await fetchTile(url, withTimeout(this.fetchAs('Tile')), undefined, undefined, true, undefined, this.pm);
            if (!bytes) return null;
            const image = 'length' in bytes ? await createImageBitmap(new Blob([bytes as BlobPart]), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'}) : bytes;
            const {width, height} = image, data = imagePixels(image, width, height);
            image.close();
            return {width, height, data};
        })();
        dem.set(url, pixels);
        pixels.catch(() => dem.delete(url));
        if (dem.size > 16) dem.delete(dem.keys().next().value!);
    }
    const p = await pixels;
    return p ? sampleElevation(p.data, p.width, p.height, t.u, t.v, src.encoding ?? 'mapbox') : null;
}

export async function queryFeatures(this: any, c: Extract<Command, {type: 'query'}>): Promise<QueriedFeature[]> {
    const zoom = c.zoom ?? this.tr.zoom;
    const jobs = Object.entries<SourceInfo>(this.style.sources).filter(([name, src]) => isGeometrySource(src) && (!c.sources || c.sources.includes(name))).map(([name, src]) => {
        const z = clamp(Math.floor(zoom), src.minzoom, src.maxzoom), t = tileAt.call(this, c.lng, c.lat, z);
        // The tolerance is given in screen pixels at the queried zoom.
        const radius = c.radius * EXTENT / (512 * 2 ** (zoom - z));
        return askTile.call(this, src, {
            source: name, proj: this.tr.proj.c ? 'world' : this.tr.proj.name, z, x: t.x, y: t.y, px: t.u * EXTENT, py: t.v * EXTENT, radius,
            sourceLayers: c.sourceLayers, filter: c.filter, geometry: c.geometry,
        });
    });
    const found = (await Promise.all(jobs)).flat(), [px, py] = this.tr.project(c.lng, c.lat);
    // (The points of a live source: see `liveFound`.)
    return (this.tr.proj.c ? fromWorld(this.tr.proj, found) : found).concat(...[...this.live?.keys() ?? []].filter((n: string) => !c.sources || c.sources.includes(n)).map((n: string) => liveFound.call(this, n, [px - c.radius, py - c.radius, px + c.radius, py + c.radius], [{layer: '', also: c.filter}], c.geometry)));
}

/** The image with a name, or (for the name of a template) one of its variants: they all have one size. */
function imageNamed(this: any, name: string) {
    // An image of the style (`own`) takes the place of the sprite image of the same name: the page gives it on demand (#1199).
    const found = this.images.get(name) ?? (this.sprite && Object.hasOwn(this.sprite.icons, name) && !this.style?.own?.includes(name) ? this.sprite.icons[name] : undefined);
    if (found) return found;
    for (const [key, image] of this.images) if (key.startsWith(name + VARIANT)) return image;
}

/** The feature of a label, as `QueriedFeature.at` of a query tells it: the tile and the place of the feature in it. */
const labelOf = (p: {tile: {z: number; x: number; y: number}; src: {at: number}}) => `${p.tile.z}/${p.tile.x}/${p.tile.y}/${p.src.at}`;

/** A collision box of a shown label (see `labelBoxes`). */
type Shown = {x: number; y: number; box: number[]; line?: boolean; icon?: boolean; text?: string; of: string; m?: number[]};

/**
 * Whether the box `b` and the rectangle `box` of a question touch. A rectangle of no width (or no height), such as a
 * point, is in the box from its left edge up to and without its right edge (from the top edge up to and without the
 * bottom edge), as MapLibre GL JS tests a point in a collision box (`polygonContainsPoint`): a point on the right or
 * the bottom edge is not in the box (#2507). A wider rectangle that touches an edge touches the box.
 */
const touches = (b: number[], box: number[]) => (box[0] === box[2] ? b[0] <= box[0] && box[0] < b[2] : b[0] <= box[2] && b[2] >= box[0])
    && (box[1] === box[3] ? b[1] <= box[1] && box[1] < b[3] : b[1] <= box[3] && b[3] >= box[1])
    && (b[4] === undefined || circleTouchesRect(b, box));

/**
 * Whether the circle of a box that has a radius (`b[4]`, one circle of text along a line) touches the rectangle `box`, as
 * MapLibre GL JS tests the circles of its collision grid before it tests their boxes (`_circleAndRectCollide`): a point
 * in the corner of the box of a circle is not in the circle (#2571).
 */
function circleTouchesRect(b: number[], box: number[]) {
    const r = b[4], hw = (box[2] - box[0]) / 2, hh = (box[3] - box[1]) / 2, dx = Math.abs((b[0] + b[2]) / 2 - (box[0] + hw)), dy = Math.abs((b[1] + b[3]) / 2 - (box[1] + hh));
    if (dx > hw + r || dy > hh + r) return false;
    return dx <= hw || dy <= hh || (dx - hw) ** 2 + (dy - hh) ** 2 <= r * r;
}

/**
 * The collision boxes of the shown labels of a layer, in pixels of the screen, as MapLibre GL JS queries its collision
 * boxes: the box of the text (or of each circle of text along a line) and the box of the icon (`icon`), as placement
 * made them (`Placed.boxes`, `Placed.iconBox`), with `text-padding`, `icon-padding`, `icon-text-fit`, the translate
 * properties and the perspective. Between two placements each box moves with the point of its label, as the label
 * does. `x`, `y`: the point of the label on the screen now; `of`: its feature (see `labelOf`); `line`: a label along a line.
 */
function labelBoxes(this: any, layer: string) {
    const out: Shown[] = [], at: [number, number, number] = [0, 0, 0];
    for (const [key, {placed: p, target}] of this.labels) {
        if (!target || !key.startsWith(layer + '|')) continue;
        const [x, y] = this.tr.projectTile(p.tile, p.src.x, p.src.y, liftOf(this.tr, p.tile, p.src), at), dx = x - p.ax, dy = y - p.ay, of = labelOf(p), line = p.src.angle !== null;
        const move = (b: number[]) => b.length > 4 ? [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy, b[4]] : [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy];
        if (p.shaped) for (const b of p.boxes ?? []) out.push({x, y, line, text: p.src.text, of, box: move(b)});
        if (p.iconBox) out.push({x, y, line, icon: true, of, box: move(p.iconBox), m: [(p.tile.x + p.src.x / EXTENT) / 2 ** p.tile.z, (p.tile.y + p.src.y / EXTENT) / 2 ** p.tile.z]});
    }
    return out;
}

/** Whether the icons of a layer lie on the ground for the query: `text-pitch-alignment` is `map`, or `auto` with `text-rotation-alignment` `map`. */
const groundIcon = (L: CompiledLayer, f: Feature, z: number) => { const pitch = L.p.textPitch.eval(z, f); return pitch === 'map' || pitch !== 'viewport' && L.p.textAlign.eval(z, f) === 'map'; };

/**
 * Whether a feature of a symbol layer that a question found is drawn in the rectangle of the question (in pixels of
 * the screen). A feature with a shown label is found on the collision boxes of its label (see `labelBoxes`) and only
 * there, as in MapLibre GL JS, where each box belongs to the one feature that made it: the tile and the place of the
 * feature in the tile are the same (`LabelSrc.at`). A feature without a shown label is not found, as is a feature with no icon and no text (#2688), except in these cases:
 * - a polygon whose label lies in it with its text (#1969);
 * - an icon without text at a point that may overlap, which the tiles can draw apart from the labels, on its own box.
 */
function underIcon(this: any, L: CompiledLayer, q: FoundFeature, box: number[], shown: Shown[]): boolean {
    const own = shown.filter(t => t.of === q.at), where = `layer "${L.id}"`, tr = this.tr, z = tr.zoom, g = q.geometry, f: Feature = {type: 1, id: q.id, properties: q.properties};
    if (own.some(t => touches(t.box, box) && !(t.icon && !t.line && groundIcon(L, f, z)))) return true;
    // (The icon of a label at a point with `text-pitch-alignment` `map` is found on the box that MapLibre GL JS projects from the ground
    // (`groundIconBox`), which differs by a few pixels from the box that placement keeps: #2336.)
    for (const t of own) if (t.icon && !t.line && t.m && groundIcon(L, f, z)) {
        const img = imageNamed.call(this, textOf(L.p.icon.eval(z, f), where, true).trim().split(VARIANT)[0]);
        // (An icon that `icon-text-fit` stretches around text is found on the box that placement made on the ground (#2505): its size is not the size of the image. #3036.)
        if (!img || L.p.iconFit.eval(z, f) !== 'none') { if (touches(t.box, box)) return true; continue; }
        const depth = tr.pitch || tr.globeness ? tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, t.m[0] * EXTENT, t.m[1] * EXTENT)[2] : 0;
        const [x0, y0, x1, y1] = groundIconBox.call(this, L, f, img.width / img.pixelRatio, img.height / img.pixelRatio, L.p.iconRotate.eval(z, f) * Math.PI / 180, t.m[0], t.m[1], depth, L.p.textAlign.eval(z, f) === 'map'), [mx, my] = this.iconMove(L, t.m[0], t.m[1], t.x, t.y);
        if (touches([x0 + mx, y0 + my, x1 + mx, y1 + my], box)) return true;
    }
    if (own.length) return false;
    const points = g?.type === 'Point' ? [g.coordinates as number[]] : g?.type === 'MultiPoint' ? g.coordinates as number[][] : null;
    // (A `{name}` token of the text is replaced as the tiles replace it, so that the text is the one that is drawn: a name that
    // every object has, such as `constructor`, is a property only when the feature has it. #4268.)
    const field = textOf(L.p.field.eval(z, f), where), text = L.p.field.tokens ? field.replace(/\{([^}]+)\}/g, (_, k) => textOf(ownProperty(f.properties, k), where, true)) : field;
    const name = pickImage(textOf(L.p.icon.eval(z, f), where, true), n => imageNamed.call(this, n.split(VARIANT)[0])).split(VARIANT)[0];
    const image = imageNamed.call(this, (L.p.icon.tokens ? name.replace(/\{([^}]+)\}/g, (_, k) => textOf(ownProperty(f.properties, k), where, true)) : name).trim());
    // (A line or a polygon with an icon and no text is found only on its shown labels, as in MapLibre GL JS: its icon is always
    // placed among the labels (see `batchedIcon`). #2243, #3509.)
    if (!points) return !!g && !!text && labelInPolygon.call(this, g, box, shown, text.toLowerCase().replace(/\s/g, ''));
    // (A label that collision hid is not found, as in MapLibre GL JS: #1968, #2181.)
    if (!image && !text) return false;
    if (text || !overlaps(L.p.iconOverlapMode.eval(z, f), L.p.iconOverlap.eval(z, f))) return false;
    const turn = L.p.iconRotate.eval(z, f) * Math.PI / 180;
    return points.some(([lng, lat]) => {
        // (An icon behind the horizon of the globe is not drawn, and MapLibre GL JS does not place it: #5279.)
        if (tr.globeness && tr.globe!.hidden(tr, tr.proj.x(lng, lat), tr.proj.y(lng, lat))) return false;
        const [x, y] = tr.project(lng, lat);
        // (On a tilted map or the globe a near icon is larger and a far icon is smaller, as it is drawn.)
        const depth = tr.pitch || tr.globeness ? tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, tr.proj.x(lng, lat) * EXTENT, tr.proj.y(lng, lat) * EXTENT)[2] : 0;
        const pitch = L.p.textPitch.eval(z, f), align = L.p.textAlign.eval(z, f);
        if (pitch === 'map' || pitch !== 'viewport' && align === 'map') {
            const [x0, y0, x1, y1] = groundIconBox.call(this, L, f, image.width / image.pixelRatio, image.height / image.pixelRatio, turn, tr.proj.x(lng, lat), tr.proj.y(lng, lat), depth, align === 'map'), [mx, my] = this.iconMove(L, tr.proj.x(lng, lat), tr.proj.y(lng, lat), x, y);
            return touches([x0 + mx, y0 + my, x1 + mx, y1 + my], box);
        }
        // (The box has the perspective ratio also for a layer with `icon-offset`, whose icon is drawn without it, as the
        // collision box of MapLibre GL JS has: see `CompiledLayer.fixedSize` (#2168).)
        const k = depth > 0 ? Math.min(4, 0.5 + 0.5 * tr.cameraDistance / depth) : 1, size = L.p.iconSize.eval(z, f) * k * tr.symbolScale;
        // (An icon is found on its collision box, with `icon-padding` times the ratio, as in MapLibre GL JS.)
        const [x0, y0, x1, y1] = this.iconBox(L, image.width / image.pixelRatio, image.height / image.pixelRatio, size, turn, padBy(L.p.iconPadding.eval(z, f), k), f, this.iconMove(L, tr.proj.x(lng, lat), tr.proj.y(lng, lat), x, y));
        return touches([x + x0, y + y0, x + x1, y + y1], box);
    });
}

/**
 * The box on the screen of the icon of a symbol layer at a point whose `text-pitch-alignment` is `map`, as in MapLibre
 * GL JS (`_projectCollisionBox`): the box of the icon, with `icon-rotate` and `icon-padding`, lies on the ground at the
 * point (mx, my) in Mercator, at the distance `depth` from the camera, and the corners and the middles of its sides are
 * projected each on its own. The box turns with the map when `text-rotation-alignment` is `map` (`turns`), and is
 * upright on the screen otherwise. Its size on the ground is as in `flatSize`. Left, top, right and bottom in pixels.
 */
function groundIconBox(this: any, L: CompiledLayer, f: Feature, w: number, h: number, turn: number, mx: number, my: number, depth: number, turns: boolean): number[] {
    const tr = this.tr, z = tr.zoom, size = L.p.iconSize.eval(z, f) * tr.symbolScale, anchor = L.p.iconAnchor.eval(z, f) as string, offset = L.p.iconOffset.eval(z, f) as number[];
    const ox = (offset[0] + (anchor.includes('left') ? 0.5 : anchor.includes('right') ? -0.5 : 0) * w) * size, oy = (offset[1] + (anchor.includes('top') ? 0.5 : anchor.includes('bottom') ? -0.5 : 0) * h) * size;
    const [l, t, r, b] = boxAround(ox * Math.cos(turn) - oy * Math.sin(turn), ox * Math.sin(turn) + oy * Math.cos(turn), w * size, h * size, turn, L.p.iconPadding.eval(z, f));
    // (A pixel on the ground is longer on the globe away from the center, as in `groundFrame` of placement.ts.)
    const k = flatSize(tr, depth) / tr.worldSize * (1 + tr.globeness * (Math.cosh(Math.PI * (1 - 2 * my)) * Math.cos(Math.min(Math.abs(tr.scaleLat()), 85.051129) * Math.PI / 180) - 1));
    // (In a flat projection the box keeps its shape on the plane, as the icon does: see `groundSteps`.)
    const a = turns ? 0 : tr.turn * Math.PI / 180, [ux, uy, vx, vy] = groundSteps(stretchAt(tr, mx, my), Math.cos(a), Math.sin(a)).map(v => v * k), out = [Infinity, Infinity, -Infinity, -Infinity];
    for (const u of [l, (l + r) / 2, r]) for (const v of [t, (t + b) / 2, b]) {
        const [px, py] = tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, (mx + u * ux + v * vx) * EXTENT, (my + u * uy + v * vy) * EXTENT);
        out[0] = Math.min(out[0], px); out[1] = Math.min(out[1], py); out[2] = Math.max(out[2], px); out[3] = Math.max(out[3], py);
    }
    return out;
}

/**
 * Whether a shown label at a point, whose text without case and spaces is `field`, lies in the polygon `g` (a feature
 * that a question found) and has its box in the rectangle `box`. The point is tested on the screen, with the even-odd
 * rule over all rings.
 */
function labelInPolygon(this: any, g: NonNullable<QueriedFeature['geometry']>, box: number[], texts: {x: number; y: number; box: number[]; line?: boolean; text?: string}[], field: string): boolean {
    const polygons = (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []) as number[][][][];
    const hit = texts.filter(t => !t.line && t.text?.toLowerCase().replace(/\s/g, '') === field && touches(t.box, box));
    if (!hit.length || !polygons.length) return false;
    return polygons.some(rings => {
        const screen = rings.map(ring => ring.map(([lng, lat]) => this.tr.project(lng, lat)));
        return hit.some(t => {
            let inside = false;
            for (const ring of screen) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
                const [ax, ay] = ring[i], [bx, by] = ring[j];
                if ((ay > t.y) !== (by > t.y) && t.x < ax + (bx - ax) * (t.y - ay) / (by - ay)) inside = !inside;
            }
            return inside;
        });
    });
}

/**
 * How far from the point of a feature the icons of a symbol layer can reach on the screen: to the left, up, to the
 * right and down, in pixels (left and up are negative). It is found from the images that the tiles of the layer use
 * now, and it is the reach of the largest one in each direction: a question asks the tiles with it, and tests each
 * feature that comes back with its own icon. Null: the tiles have no icon of the layer.
 */
export function iconReach(this: any, L: CompiledLayer): [number, number, number, number] | null {
    // (The answer is kept while the tiles, the images and the view are the same: a question comes with each move of the pointer.)
    const tr = this.tr, z = tr.zoom, at = `${this.tilesVersion}|${this.tiles.size}|${this.styleVersion}|${this.iconsRev}|${z}|${tr.bearing}|${tr.pitch}|${tr.roll}|${tr.symbolScale}|${tr.fov}|${tr.width}|${tr.height}|${tr.padding}`, kept = this.reaches.get(L.id);
    if (kept?.at === at) return kept.reach;
    const names = new Set<string>(), each = L.p.iconAnchor.dd || L.p.iconOffset.dd || L.p.iconRotate.dd || L.p.iconAlign.dd;
    // (`icon-padding` is taken as its largest side on every side.)
    let size = L.p.iconSize.dd ? 0 : L.p.iconSize.eval(z), pad = L.p.iconPadding.dd ? 0 : Math.max(...L.p.iconPadding.eval(z));
    for (const [key, t] of this.tiles) {
        if (!t.gl || !key.startsWith(L.source + '|')) continue;
        const b = t.gl.icons?.[L.id]?.src;
        if (b) { for (const name of b.names) names.add(name); if (b.size) for (const s of b.size) if (s > size) size = s; }
        for (const l of t.gl.labels[L.id] ?? []) if (l.icon) { names.add(l.icon.name); if (L.p.iconSize.dd) size = Math.max(size, l.icon.size, l.icon.size1); if (L.p.iconPadding.dd) pad = Math.max(pad, ...l.icon.padding); }
    }
    size *= tr.symbolScale;
    let w = 0, h = 0, reach: [number, number, number, number] | null = null;
    for (const name of names) { const m = imageNamed.call(this, name); if (m) { w = Math.max(w, m.width / m.pixelRatio); h = Math.max(h, m.height / m.pixelRatio); } }
    if (w) {
        // (A tilted map can draw an icon up to four times larger. With an anchor, an offset or a turn for each
        // feature, an icon can reach as far as its corner and its offset in each direction.)
        // (The collision box grows with the same ratio: its `icon-padding` too, see `padBy` in placement.ts.)
        const k = tr.pitch || tr.globeness ? 4 : 1;
        size *= k; pad *= k;
        // (On the globe or a pitched map icon-translate moves each icon by its own amount on the screen (see
        // `iconMove`): the reach covers no move, twice the move in pixels and, on a pitched map, the move at the
        // bottom corners of the view, where the ground is nearest and a move is largest.)
        const move = screenTranslate(L.p.iconTranslate.eval(z), L.p.iconTranslateAnchor.eval(z), tr.bearing);
        const moves = !tr.globeness && !tr.pitch ? [move] : [[0, 0], move.map(v => 2 * v), ...(tr.globeness ? [] : [0, tr.width].map(px => this.iconMove(L, ...tr.screenToMerc(px, tr.height), px, tr.height)))];
        let far = 0, r = [Infinity, Infinity, -Infinity, -Infinity];
        for (const m of moves) {
            const [x0, y0, x1, y1] = this.iconBox(L, w, h, size, L.p.iconRotate.dd ? 0 : L.p.iconRotate.eval(z) * Math.PI / 180, pad, undefined, m as [number, number]);
            far = Math.max(far, Math.hypot(w, h) * size + Math.hypot(x0 + x1, y0 + y1) / 2 + 64 * size + 2 * pad);
            r = [Math.min(r[0], x0), Math.min(r[1], y0), Math.max(r[2], x1), Math.max(r[3], y1)];
        }
        reach = each ? [-far, -far, far, far] : r as [number, number, number, number];
    }
    this.reaches.set(L.id, {at, reach});
    return reach;
}
