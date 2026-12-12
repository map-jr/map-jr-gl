// The part `animate` of the library (src/engine/parts.ts, #1870), which loads on demand: the paint loops
// (`animations` of the description), the live points (the option `live` of a GeoJSON source) and the camera that follows
// a live point (`follow`), and the line behind each live point (`live.trail`, #4361).
// The engine loads it at the first command `animations`, `live` or `follow` (engine.ts), so that a map without
// animations does not download this code.
//
// The functions below run as methods of the engine (src/engine/engine.ts) or of the renderer (src/engine/gl.ts, `drawLive`):
// each is called with `fn.call(this, ...)` and reads the members of the engine, as the functions of the queries do
// (src/engine/engine-query.ts). The build gives each `this.name` the same short name in every file (scripts/private-names.mjs).
import {EXTENT, latFromMerc, lngFromMerc, mercX, mercY} from '../geo/geo.ts';
import {type EngineTransform as Transform} from '../geo/engine-transform.ts';
import {compileProp, warnOnce, type Feature, type Prop} from '../style/expr.ts';
import {SPEC, blend, ease, mapTranslate, type CompiledLayer, type LayerAnimation} from '../style/style.ts';
import {buildTile, toGL} from '../tiles/tile.ts';
import {GEOJSON_LAYER} from '../tiles/geojson.ts';
import type {Command} from './engine.ts';
import type {GLTile} from './gl.ts';
import type {RenderItem} from '../labels/placement.ts';

type Item = LayerAnimation & {still?: boolean};

/** A live point on its way: from where it was drawn (0) to where it goes (1), in Mercator units of the world, from `t0` for `span` ms. */
interface LiveState { id: string | number; x0: number; y0: number; x1: number; y1: number; p0: Record<string, unknown>; p1: Record<string, unknown>; t0: number; span: number }
type LiveAt = {x: number; y: number; f: Feature};
/** Where a live point is at a time, and its properties: a number is between its two values, and another value is the new one. */
function liveAt(p: LiveState, now: number): LiveAt {
    const t = p.span ? Math.min(1, Math.max(0, (now - p.t0) / p.span)) : 1;
    let properties = p.p1;
    if (t < 1) { properties = {...p.p1}; for (const k in properties) { const a = p.p0[k], b = properties[k]; if (typeof a == 'number' && typeof b == 'number') properties[k] = a + (b - a) * t; } }
    return {x: p.x0 + (p.x1 - p.x0) * t, y: p.y0 + (p.y1 - p.y0) * t, f: {type: 1, id: p.id, properties} as Feature};
}

/**
 * The commands `animations`, `live` and `follow` of the engine. The state is on the engine: `anims` (the paint values that
 * repeat), `animStarts` (when each one started, by its JSON), `live` (the live points by source and id) and `followed`
 * (the live point, source and id, that the center of the camera follows until the camera is moved in another way).
 */
export function animate(this: any, c: Extract<Command, {type: 'animations' | 'live' | 'follow'}>) {
    this.anims ??= [];
    this.live ??= new Map();
    if (c.type === 'animations') { this.anims = c.list; this.animHidden = !!c.hidden; restyle.call(this); }
    else if (c.type === 'live') {
        // (The number of positions of the trail is known before `setLive`, which checks the layers of a source that becomes live.
        // At most 10,000: the owner's decision of 2026-12-12 in #4361.)
        const trails: Map<string, number> = this.trailN ??= new Map(), had = !!trails.get(c.source);
        let positions = c.data == null ? 0 : Math.max(0, Math.floor(+c.trail!) || 0);
        if (positions > 10000) { warnOnce(`E14361 sources: "live.trail.positions" of the source "${c.source}" is ${c.trail}, and a trail keeps at most 10000 positions, so it keeps 10000. Write a number up to 10000, or put the older positions in a source without "live".`); positions = 10000; }
        trails.set(c.source, positions);
        setLive.call(this, c.source, c.data == null ? null : points(c.source, c.data), c.glide);
        track.call(this, c.source, positions);
        if (had !== !!positions) restyle.call(this);
    }
    else this.followed = c.source == null ? null : [c.source, c.id!];
    this.repaint();
}

/** A point of a live source: its id, its place and its properties. */
interface LivePoint { id: string | number; lngLat: [number, number]; properties: Record<string, unknown> }
/** The points of the GeoJSON of a live source. A feature with no `id`, or one that is not a point, is left out with a message. */
function points(source: string, data: any): LivePoint[] {
    const out: LivePoint[] = [];
    if (typeof data == 'string') { warnOnce(`E41870 data: the source "${source}" has the option "live", which takes GeoJSON objects and not a URL. Load the GeoJSON with fetch() and pass the object.`); return out; }
    for (const f of data?.type === 'FeatureCollection' ? data.features ?? [] : [data]) {
        const g = f?.geometry, at = g?.coordinates;
        const geometryType = g?.type ?? 'feature without geometry';
        if (geometryType !== 'Point' || !Array.isArray(at)) { warnOnce(`E21870 data: the source "${source}" has the option "live", which draws Point features only, and a ${geometryType} is left out. Put lines and polygons in a source without "live".`); continue; }
        if (f.id == null) { warnOnce(`E31870 data: a feature of the source "${source}" has no "id", and the option "live" needs one to move the point. Give each feature an "id" at the top level of the feature.`); continue; }
        out.push({id: f.id, lngLat: [+at[0], +at[1]], properties: f.properties ?? {}});
    }
    return out;
}

/** Puts the animations into the compiled layers, which a new style compiles again. */
export function restyle(this: any) {
    const now = this.clock(), starts = new Map<string, number>();
    for (const l of this.layers as CompiledLayer[]) for (const k in l.p) { const base = (l.p[k] as any).base; if (base) l.p[k] = base; }
    for (const l of this.layers as CompiledLayer[]) {
        if (!this.live.has(l.source!) || l.type === 'circle') continue;
        if (l.type !== 'line' || !this.trailN?.get(l.source)) warnOnce(`E51870 layers: the layer "${l.id}" is of the type "${l.type}", and the source "${l.source}" has the option "live", which only "circle" layers draw, and "line" layers when the source has "live.trail". Use a circle layer, give the source "trail", or use a source without "live" for this layer.`);
        // (A gradient needs the place along the whole line in each vertex, which changes as the line grows: the trail draws "line-color".)
        else if (l.ramp) { warnOnce(`E24361 layers: the layer "${l.id}" has "line-gradient", which a trail of the live source "${l.source}" does not draw, so the line has its "line-color". Use "line-color", or a source without "live" for a line with a gradient.`); l.ramp = l.steps = undefined; }
    }
    for (const a of this.anims as Item[]) {
        const key = JSON.stringify(a), start = this.animStarts?.get(key) ?? now, l = (this.layers as CompiledLayer[]).find(x => x.id === a.layer);
        starts.set(key, start);
        if (l) animateLayer(l, a, start, this.live.has(l.source!), () => this.drawnAt || this.clock());
    }
    this.animStarts = starts;
}

/** See the command `live`. */
function setLive(this: any, source: string, points: LivePoint[] | null, duration: number) {
    duration = +duration || 0;
    const live: Map<string, Map<string | number, LiveState>> = this.live, had = live.has(source), now = this.clock();
    if (!points) live.delete(source);
    else {
        const before = live.get(source), next = new Map<string | number, LiveState>();
        for (const p of points) {
            const was = before?.get(p.id), at = was && liveAt(was, now), x = mercX(p.lngLat[0]), y = mercY(p.lngLat[1]), properties = p.properties;
            // (The short way around the world.)
            const x0 = at ? at.x : x, x1 = x0 + ((x - x0 + 0.5) % 1 + 1) % 1 - 0.5;
            next.set(p.id, {id: p.id, x0, y0: at ? at.y : y, x1, y1: y, p0: at ? at.f.properties! : properties, p1: properties, t0: now, span: at ? Math.max(0, duration) : 0});
        }
        live.set(source, next);
    }
    if (had !== live.has(source)) restyle.call(this);
}

/** The live points of a source where they are drawn now, for the queries of engine-query.ts. */
export function livePoints(this: any, source: string): LiveAt[] {
    const at = this.drawnAt || this.clock();
    return [...this.live.get(source)?.values() ?? []].map(p => liveAt(p, at));
}

/**
 * The camera follows a live point. The center is the place of the point at the time `now` of the frame, which is also
 * the time that the point is drawn at, so the point does not move on the screen. 0: no point to follow; 1: the camera
 * follows a point at rest; 2: the point moves.
 */
export function followLive(this: any, now: number, tr: Transform): number {
    const fl = this.followed, point: LiveState | undefined = fl && !this.ease && this.live.get(fl[0])?.get(fl[1]);
    if (!point) return 0;
    const at = liveAt(point, now);
    tr.lng = lngFromMerc(at.x); tr.lat = latFromMerc(at.y); tr.constrain();
    return now < point.t0 + point.span ? 2 : 1;
}

/**
 * Where each live point is at `clockAt`, by source, and whether the map draws the next frame: a point that moves, and a
 * paint value that repeats in a layer that is drawn at this zoom, ask for it. Neither one keeps the map from `idle`.
 */
export function liveFrame(this: any, clockAt: number, tr: Transform, items?: Map<string, RenderItem<GLTile>[]>): [Map<string, LiveAt[]> | undefined, boolean] {
    // (Scrolled out of view, the map draws no frame for a loop; a glide still draws, so that a follow keeps the view of the page up to date.)
    let live: Map<string, LiveAt[]> | undefined, playing = !this.animHidden && (this.anims as Item[]).some(a => !a.still && (this.layers as CompiledLayer[]).some(l => l.id === a.layer && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom));
    for (const [source, points] of this.live as Map<string, Map<string | number, LiveState>>) {
        const list: LiveAt[] = [], trails = this.trails?.get(source), lines: RenderItem<GLTile>[] = [], tails: Cut[] = [];
        let key = Math.floor(tr.zoom) + ':';
        for (const p of points.values()) {
            const at = liveAt(p, clockAt), t = trails?.get(p.id);
            list.push(at);
            if (clockAt < p.t0 + p.span) playing = true;
            if (t && items) key += trailItems.call(this, source, t, at, tr, lines, tails);
        }
        (live ??= new Map()).set(source, list);
        if (trails && items) {
            // (The tails of the points of the source are built together, one tile for the tails in the frame of each tile, when one of them has changed.)
            const z = Math.max(0, Math.floor(tr.zoom)), state = (this.tails ??= new Map()).get(source) ?? {};
            if (state.key !== key) { free.call(this, state.pieces); state.key = key; state.pieces = []; upload.call(this, source, z, tails, state.pieces); this.tails.set(source, state); }
            place(state.pieces, z, tr, lines);
            items.set(source, lines);
        }
    }
    return [live, playing];
}

const EASINGS = {linear: (t: number) => t, ease, 'ease-out': (t: number) => 1 - (1 - t) ** 3};
/**
 * Puts the values of `a` into the layer. `start` is the time of the first pass, and `clock` gives the time of the frame
 * that is drawn. `live`: the engine draws the features of the layer one by one (see `setLive`), and a value can then be
 * different for each feature.
 */
function animateLayer(l: CompiledLayer, a: Item, start: number, live: boolean, clock: () => number) {
    for (const k in l.p) {
        const [property, kind, def, values] = SPEC[l.type][k], ends = a.paint?.[property], base = l.p[k];
        if (!ends) continue;
        if (kind !== 'number' && kind !== 'color') { warnOnce(`E1870 animations: "${property}" of the layer "${l.id}" is not a number or a color, and it is not animated. Animate a number or a color.`); continue; }
        const from = compileProp(ends[0], kind, def, values), to = compileProp(ends[1], kind, def, values);
        if (!live && (from.dd || to.dd || base.dd)) { warnOnce(`E11870 animations: "${property}" of the layer "${l.id}" has a value for each feature, and only a value for the whole layer is animated. Use a value without "get" and "feature-state".`); continue; }
        const span = Math.max(1, +a.duration || 0), curve = EASINGS[a.easing ?? 'linear'] ?? EASINGS.linear, shift = start + (+a.delay! || 0);
        l.p[k] = {dd: false, zoom: true, tokens: base.tokens, base, eval(zoom, f) {
            // (Reduced motion: the first value.)
            let t = a.still ? 0 : (clock() - shift) / span;
            if (a.repeat === false) t = t < 0 ? 0 : t > 1 ? 1 : t;
            else if (a.repeat === 'alternate') { t = (t % 2 + 2) % 2; if (t > 1) t = 2 - t; }
            else t = (t % 1 + 1) % 1;
            return blend(from.eval(zoom, f), to.eval(zoom, f), curve(t), kind === 'color');
        }} as Prop;
    }
}

/**
 * The circles of a live source, drawn by the renderer (`this` is the GLRenderer of gl.ts). Each point is a tile of its own
 * whose corner is the point: the place of the point is in the matrix, which is computed in double precision at each frame,
 * and the four vertices are at 0, 0. Each paint value is evaluated for the point and goes to the GPU as a uniform, so a
 * point can move and change at each frame with no new buffer. (With 3D terrain the circle is at the height 0.)
 */
export function drawLive(this: any, L: CompiledLayer, points: LiveAt[], tr: Transform) {
    const gl: WebGL2RenderingContext = this.gl, zoom = tr.zoom, p = L.p, u = this.use('circle', tr), z = Math.max(0, Math.floor(zoom)), n = 2 ** z;
    if (!this.liveQuad) {
        this.liveQuad = gl.createVertexArray()!;
        gl.bindVertexArray(this.liveQuad);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Int16Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.SHORT, false, 0, 0);
    }
    gl.bindVertexArray(this.liveQuad);
    // (Attributes without a buffer read these constants: the place 0, 0, a white color, the radius 1 and no part of the next zoom.)
    gl.vertexAttrib4f(1, 1, 1, 1, 1); gl.vertexAttrib4f(12, 1, 1, 1, 1); gl.vertexAttrib2f(2, 0, 0); gl.vertexAttrib1f(3, 1); gl.vertexAttrib1f(5, 1);
    gl.vertexAttrib4f(4, 1, 1, 1, 1); gl.vertexAttrib4f(10, 1, 1, 1, 1); gl.vertexAttrib2f(6, 0, 0); gl.vertexAttrib1f(9, 0); gl.vertexAttrib1f(11, 0);
    this.bindDem(u, null, 0, 0);
    gl.uniform4f(u.u_zt, 0, 0, 0, 0);
    gl.uniform2f(u.u_ct, 0, 0);
    gl.uniform1f(u.u_scale, tr.worldSize / n / EXTENT);
    gl.uniform1f(u.u_cam, tr.cameraDistance);
    gl.uniform4f(u.u_clip, -1, -1, 1, 1);
    gl.uniform1f(u.u_lift, 0);
    gl.uniform1i(u.u_depth, 2);
    const ctx = {zoom, f: null as Feature | null};
    for (const {x, y, f} of points) {
        ctx.f = f;
        if (L.filter && !L.filter(ctx)) continue;
        const c = p.color.eval(zoom, f), sc = p.strokeColor.eval(zoom, f), tl = mapTranslate(p.translate.eval(zoom, f), p.translateAnchor.eval(zoom, f), tr.bearing);
        gl.uniform4f(u.u_color, c[0], c[1], c[2], c[3] * p.opacity.eval(zoom, f));
        gl.uniform4f(u.u_stroke, sc[0], sc[1], sc[2], sc[3] * p.strokeOpacity.eval(zoom, f));
        gl.uniform1f(u.u_radius, p.radius.eval(zoom, f));
        gl.uniform1f(u.u_strokeWidth, p.strokeWidth.eval(zoom, f));
        gl.uniform1f(u.u_blur, p.blur.eval(zoom, f));
        gl.uniform2f(u.u_translate, tl[0], tl[1]);
        gl.uniform2f(u.u_pitch, +(p.pitchAlign.eval(zoom, f) === 'map'), +(p.pitchScale.eval(zoom, f) !== 'viewport'));
        // (The copy of the world that is nearest to the center of the map.)
        const id = {z, x: x * n, y: y * n, w: Math.round(tr.mx - x), key: ''};
        this.placeTile(u, id, tr.tileMatrix4(id));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
}

/** The positions of a block of a trail: a block is built once when it is finished, and the last one again for each position. */
const BLOCK = 256;
/** A tile of the GPU of a part of a trail, in the frame of the tile (x, y) of the zoom of its build (see `cut`). */
type Piece = {x: number; y: number; tile: GLTile};
/**
 * A part of the line of a point before it is built: its points `c` in units of the tile (x, y) of the zoom of the build,
 * the distance of its dashes at its start (`d`, tile units), and whether its start (`a`) and its end (`b`) have the cap of
 * the layer. An end without the cap meets the next part (see `Batch.trail` of tile.ts).
 */
type Cut = {f: Feature; x: number; y: number; c: number[]; d: number; a: boolean; b: boolean};
/**
 * A block of a trail: the positions from the sequence number `a` to `b`. Its line starts at `a` (with the cap of the layer,
 * at the oldest position of the trail) or at the middle of the segment before `a`, and it ends at the middle of the segment
 * after `b`: two blocks meet in the middle of a straight segment, where the butt ends of both meet with no gap. A finished
 * block (`done`) has `BLOCK` positions and is simplified for the zoom of its build (`imp`, see `importance`).
 */
interface Block { a: number; b: number; done?: boolean; imp?: Float64Array; key?: string; pieces?: Piece[]; /** The length of the line of the block in tile units, where the tail continues the dashes. */ len?: number }
/**
 * The line of one live point (`live.trail`, #4361). `xy` has its last positions in Mercator units of the world, unwrapped
 * as the point moves (see `setLive`), and `s` is the sequence number of the first. The last position is where the glide
 * of the point starts; the tail goes from the middle of the segment before it, through it, to where the point is drawn in
 * the frame, so the line ends at the point in every frame. `gen` names what the blocks were built from (the zoom and the
 * properties of the point, with `layers`), and `v` counts its changes, for the tails.
 */
interface Trail { xy: number[]; s: number; blocks: Block[]; f: Feature; v: number; props?: string; gen?: string; layers?: CompiledLayer[] }

/** Frees the tiles of the GPU of a list of pieces. */
function free(this: any, pieces?: Piece[]) { for (const p of pieces ?? []) this.renderer.destroyTile(p.tile); }
function freeTrail(this: any, t: Trail) { for (const b of t.blocks) { free.call(this, b.pieces); b.pieces = b.key = undefined; } }

/** Adds the start of the glide of each point of a live source to its trail, which keeps the last `n` positions. A point that left the data loses its trail. */
function track(this: any, source: string, n: number) {
    const all: Map<string, Map<string | number, Trail>> = this.trails ??= new Map(), before = all.get(source), now = new Map<string | number, Trail>();
    for (const p of n ? (this.live as Map<string, Map<string | number, LiveState>>).get(source)?.values() ?? [] : []) {
        const t: Trail = before?.get(p.id) ?? {xy: [], s: 0, blocks: [], f: {} as Feature, v: 0}, xy = t.xy, props = JSON.stringify(p.p1);
        before?.delete(p.id);
        now.set(p.id, t);
        if (props !== t.props) { t.props = props; t.f = {type: 2, id: p.id, properties: p.p1} as Feature; }
        if (xy[xy.length - 2] !== p.x0 || xy[xy.length - 1] !== p.y0) xy.push(p.x0, p.y0);
        const over = xy.length / 2 - n;
        if (over > 0) { xy.splice(0, over * 2); t.s += over; }
        const first = t.s, last = t.s + xy.length / 2 - 1;
        // (The blocks of the positions that the trail dropped go, and the first block starts at the first position.)
        while (t.blocks.length && t.blocks[0].b < first) free.call(this, t.blocks.shift()!.pieces);
        if (t.blocks.length && t.blocks[0].a < first) { t.blocks[0].a = first; t.blocks[0].imp = undefined; }
        // (The last block grows up to the position before the last, which belongs to the tail, and is finished at `BLOCK` positions.)
        let g = t.blocks[t.blocks.length - 1];
        if (!g || g.done) t.blocks.push(g = {a: g ? g.b + 1 : first, b: 0});
        g.b = last - 1;
        if (g.b - g.a + 1 >= BLOCK) g.done = true;
    }
    for (const t of before?.values() ?? []) freeTrail.call(this, t);
    if (now.size) all.set(source, now);
    else { all.delete(source); free.call(this, this.tails?.get(source)?.pieces); this.tails?.delete(source); }
}

/**
 * For each vertex of a line (x, y pairs), the squared distance at which Douglas-Peucker removes it, as `importance` of
 * src/tiles/geojson.ts computes it for a GeoJSON source (that file is the part `geojson`, which a map with only live sources
 * does not load). The ends are kept at every zoom.
 */
function importance(r: number[]): Float64Array {
    const n = r.length / 2, out = new Float64Array(n), stack = [0, n - 1];
    out[0] = out[n - 1] = Infinity;
    while (stack.length) {
        const j = stack.pop()!, i = stack.pop()!, ax = r[i * 2], ay = r[i * 2 + 1], dx = r[j * 2] - ax, dy = r[j * 2 + 1] - ay, dd = dx * dx + dy * dy;
        let max = -1, at = 0;
        for (let k = i + 1; k < j; k++) {
            const px = r[k * 2] - ax, py = r[k * 2 + 1] - ay, u = dd ? Math.max(0, Math.min(1, (px * dx + py * dy) / dd)) : 0, d = (px - dx * u) ** 2 + (py - dy * u) ** 2;
            if (d > max) { max = d; at = k; }
        }
        if (at) { out[at] = max; stack.push(i, at, at, j); }
    }
    return out;
}

/**
 * Cuts a line (x, y pairs in Mercator units of the world) at the zoom `z` into parts for `upload`. A vertex of a line is an
 * int16 in halves of a tile unit, so a part reaches two tiles each way from the corner of its tile: the line is cut in the
 * middle of a segment where it leaves that frame, and a segment longer than a tile gets vertices on its way. `capA` and
 * `capB` give the cap of the layer to the start and the end of the line, and `d0` is the distance of its dashes at the start.
 */
function cut(f: Feature, line: number[], z: number, capA: boolean, capB: boolean, d0: number, out: Cut[]) {
    const n = 2 ** z;
    let part: Cut | undefined, d = d0, px = 0, py = 0;
    const add = (x: number, y: number) => {
        if (part) {
            if (Math.abs(x - part.x) > 1.4 || Math.abs(y - part.y) > 1.4) {
                // (The middle of the segment is in this part, because a segment is at most a tile long.)
                const mx = (px + x) / 2, my = (py + y) / 2;
                d += Math.hypot(mx - px, my - py) * EXTENT;
                part.c.push(mx - part.x, my - part.y);
                out.push(part = {f, x: Math.floor(mx), y: Math.floor(my), c: [], d, a: false, b: false});
                part.c.push(mx - part.x, my - part.y);
                px = mx; py = my;
            }
            d += Math.hypot(x - px, y - py) * EXTENT;
        } else out.push(part = {f, x: Math.floor(x), y: Math.floor(y), c: [], d, a: capA, b: false});
        part.c.push(x - part.x, y - part.y); px = x; py = y;
    };
    for (let i = 0; i < line.length; i += 2) {
        const x = line[i] * n, y = line[i + 1] * n, steps = i ? Math.ceil(Math.hypot(x - px, y - py)) : 1, x0 = px, y0 = py;
        for (let k = 1; k <= steps; k++) add(x0 + (x - x0) * k / steps, y0 + (y - y0) * k / steps);
    }
    if (part) part.b = capB;
}

/**
 * Builds the parts of `cut` for the line layers of the source, one tile for the parts in the frame of each tile, and adds
 * the tiles to `out`. Returns the number of vertices built.
 */
function upload(this: any, source: string, z: number, cuts: Cut[], out: Piece[]): number {
    const layers = (this.layers as CompiledLayer[]).filter(l => l.source === source && l.type === 'line'), frames = new Map<string, Cut[]>();
    let count = 0;
    for (const c of cuts) { const k = c.x + ' ' + c.y, list = frames.get(k); if (list) list.push(c); else frames.set(k, [c]); count += c.c.length / 2; }
    for (const list of frames.values()) {
        const ir = buildTile({[GEOJSON_LAYER]: {features: list.map(c => ({...c.f as any, geometry(extent: number, xy: number[], ends: number[]) { for (const v of c.c) xy.push(v * extent); ends.push(xy.length / 2); return 1; }}))}}, z, layers, false);
        // (The ends of each feature that the batch of a layer has, in the order of the features that its filter keeps. A batch
        // of another image of `line-pattern` has some of them, so its parts meet with butt ends and start their dashes at 0.)
        for (const id in ir.layers) ir.layers[id].trail = list.flatMap(c => [0, 1, 0]);
        for (const L of layers) { const b = ir.layers[L.id]; if (b) b.trail = list.filter(c => !L.filter || L.filter({zoom: z, f: c.f})).flatMap(c => [c.d, +!c.a, +!c.b]); }
        out.push({x: list[0].x, y: list[0].y, tile: this.renderer.createTile(toGL(ir).tile)});
    }
    return count;
}

/** The line of the block `k` of a trail, simplified for the zoom `z` when the block is finished (see "The trail of a live point" in docs/reference/description.md). */
function blockLine(t: Trail, k: number, z: number): number[] {
    const B = t.blocks[k], xy = t.xy, at = (q: number) => (q - t.s) * 2, line: number[] = [];
    const mid = (q: number) => line.push((xy[at(q)] + xy[at(q + 1)]) / 2, (xy[at(q) + 1] + xy[at(q + 1) + 1]) / 2);
    if (B.a > t.s) mid(B.a - 1);
    for (let q = B.a; q <= B.b; q++) line.push(xy[at(q)], xy[at(q) + 1]);
    mid(B.b);
    if (!B.done || z >= 18) return line;
    // (A vertex that moves the line by less than 0.375 px of a tile 512 px wide at this zoom is left out, as in a GeoJSON source.)
    const imp = B.imp ??= importance(line), tol = (0.375 / 512 / 2 ** z) ** 2;
    return line.filter((_, i) => imp[i >> 1] > tol);
}

/** The render items of the pieces of a trail in a frame: the copy of the world that is nearest to the center of the map, as for the points. */
function place(pieces: Piece[], z: number, tr: Transform, out: RenderItem<GLTile>[]) {
    const n = 2 ** z;
    for (const p of pieces) {
        const id = {z, x: p.x, y: p.y, w: Math.round(tr.mx - (p.x + 0.5) / n), key: ''};
        out.push({id, matrix: tr.tileMatrix(id), matrix4: tr.tileMatrix4(id), scale: tr.worldSize / n / EXTENT, clip: [-1e9, -1e9, 1e9, 1e9], tile: p.tile});
    }
}

/**
 * The blocks of the trail of one live point in a frame, which are built when they change, at the zoom of the frame: a new
 * zoom, a new style or new properties of the point build them again. Adds their render items to `out` and the tail, the
 * line from the last block to `at` (where the point is drawn), to `tails`, and returns what the tail depends on. With
 * `_tileReport`, each build of a block sends the number of its vertices (`trail`), for the tests.
 */
function trailItems(this: any, source: string, t: Trail, at: LiveAt, tr: Transform, out: RenderItem<GLTile>[], tails: Cut[]): string {
    const z = Math.max(0, Math.floor(tr.zoom)), n = 2 ** z, xy = t.xy, count = xy.length / 2, gen = z + ' ' + t.props, l = count - 1;
    if (t.gen !== gen || t.layers !== this.layers) { freeTrail.call(this, t); t.gen = gen; t.layers = this.layers; t.v++; }
    t.blocks.forEach((B, k) => {
        if (B.a > B.b) return;
        const key = `${B.a} ${B.b} ${!!B.done}`;
        if (B.key !== key) {
            free.call(this, B.pieces);
            B.key = key; B.pieces = [];
            const line = blockLine(t, k, z), cuts: Cut[] = [];
            B.len = 0;
            for (let i = 2; i < line.length; i += 2) B.len += Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]) * n * EXTENT;
            cut(t.f, line, z, B.a === t.s, false, 0, cuts);
            const built = upload.call(this, source, z, cuts, B.pieces);
            if (this.tap) this.emit({type: 'tile', key: source + '|trail', kind: 'trail', t: performance.now(), n: built});
        }
        place(B.pieces!, z, tr, out);
    });
    if (!count) return '';
    // (The tail continues the dashes of the last block, which is not simplified.)
    const g = t.blocks[t.blocks.length - 1], tail = count > 1 ? [(xy[l * 2 - 2] + xy[l * 2]) / 2, (xy[l * 2 - 1] + xy[l * 2 + 1]) / 2] : [];
    cut(t.f, [...tail, xy[l * 2], xy[l * 2 + 1], at.x, at.y], z, count < 2, true, g && !g.done && g.a <= g.b ? g.len! : 0, tails);
    return `${t.v} ${t.s} ${count} ${at.x} ${at.y},`;
}
