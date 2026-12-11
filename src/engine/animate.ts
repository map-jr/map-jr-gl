// The part `animate` of the library (src/engine/parts.ts, #1870), which loads on demand: the paint loops
// (`setAnimations`), the live points (`setLivePoints`) and the camera that follows a live point (`followLivePoint`).
// The engine loads it at the first command `animations`, `live` or `follow` (engine.ts), so that a map without
// animations does not download this code.
//
// The functions below run as methods of the engine (src/engine/engine.ts) or of the renderer (src/engine/gl.ts, `drawLive`):
// each is called with `fn.call(this, ...)` and reads the members of the engine, as the functions of the queries do
// (src/engine/engine-query.ts). The build gives each `this.name` the same short name in every file (scripts/private-names.mjs).
import {EXTENT, latFromMerc, lngFromMerc, mercX, mercY, type Transform} from '../geo/geo.ts';
import {compileProp, warnOnce, type Feature, type Prop} from '../style/expr.ts';
import {SPEC, blend, ease, mapTranslate, type CompiledLayer, type LayerAnimation} from '../style/style.ts';
import type {Command, LivePoint} from './engine.ts';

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
    if (c.type === 'animations') { this.anims = c.list; restyle.call(this); }
    else if (c.type === 'live') setLive.call(this, c.source, c.points, c.duration);
    else this.followed = c.source == null ? null : [c.source, c.id!];
}

/** Puts the animations into the compiled layers, which a new style compiles again. */
export function restyle(this: any) {
    const now = this.clock(), starts = new Map<string, number>();
    for (const l of this.layers as CompiledLayer[]) for (const k in l.p) { const base = (l.p[k] as any).base; if (base) l.p[k] = base; }
    for (const a of this.anims as LayerAnimation[]) {
        const key = JSON.stringify(a), start = this.animStarts?.get(key) ?? now, l = (this.layers as CompiledLayer[]).find(x => x.id === a.layer);
        starts.set(key, start);
        if (l) animateLayer(l, a, start, this.live.has(l.source!), () => this.drawnAt || this.clock());
    }
    this.animStarts = starts;
}

/** See the command `live`. */
function setLive(this: any, source: string, points: LivePoint[] | null, duration: number) {
    const live: Map<string, Map<string | number, LiveState>> = this.live, had = live.has(source), now = this.clock();
    if (!points) live.delete(source);
    else {
        const before = live.get(source), next = new Map<string | number, LiveState>();
        for (const p of points) {
            const was = before?.get(p.id), at = was && liveAt(was, now), x = mercX(p.lngLat[0]), y = mercY(p.lngLat[1]), properties = p.properties ?? {};
            // (The short way around the world.)
            const x0 = at ? at.x : x, x1 = x0 + ((x - x0 + 0.5) % 1 + 1) % 1 - 0.5;
            next.set(p.id, {id: p.id, x0, y0: at ? at.y : y, x1, y1: y, p0: at ? at.f.properties! : properties, p1: properties, t0: now, span: at ? Math.max(0, duration) : 0});
        }
        live.set(source, next);
    }
    if (had !== live.has(source)) restyle.call(this);
}

/**
 * The camera follows a live point. The center is the place of the point at the time `now` of the frame, which is also
 * the time that the point is drawn at, so the point does not move on the screen. True while the point moves.
 */
export function followLive(this: any, now: number, tr: Transform): boolean {
    const fl = this.followed, point: LiveState | undefined = fl && !this.ease && this.live.get(fl[0])?.get(fl[1]);
    if (!point) return false;
    const at = liveAt(point, now);
    tr.lng = lngFromMerc(at.x); tr.lat = latFromMerc(at.y); tr.constrain();
    return now < point.t0 + point.span;
}

/**
 * Where each live point is at `clockAt`, by source, and whether the map draws the next frame: a point that moves, and a
 * paint value that repeats in a layer that is drawn at this zoom, ask for it. Neither one keeps the map from `idle`.
 */
export function liveFrame(this: any, clockAt: number, tr: Transform): [Map<string, LiveAt[]> | undefined, boolean] {
    let live: Map<string, LiveAt[]> | undefined, playing = (this.anims as LayerAnimation[]).some(a => (this.layers as CompiledLayer[]).some(l => l.id === a.layer && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom));
    for (const [source, points] of this.live as Map<string, Map<string | number, LiveState>>) {
        const list: LiveAt[] = [];
        for (const p of points.values()) { list.push(liveAt(p, clockAt)); if (clockAt < p.t0 + p.span) playing = true; }
        (live ??= new Map()).set(source, list);
    }
    return [live, playing];
}

const EASINGS = {linear: (t: number) => t, ease, 'ease-out': (t: number) => 1 - (1 - t) ** 3};
/**
 * Puts the values of `a` into the layer. `start` is the time of the first pass, and `clock` gives the time of the frame
 * that is drawn. `live`: the engine draws the features of the layer one by one (see `setLive`), and a value can then be
 * different for each feature.
 */
function animateLayer(l: CompiledLayer, a: LayerAnimation, start: number, live: boolean, clock: () => number) {
    for (const k in l.p) {
        const [property, kind, def, values] = SPEC[l.type][k], ends = a.paint?.[property], base = l.p[k];
        if (!ends) continue;
        if (kind !== 'number' && kind !== 'color') { warnOnce(`E1870 setAnimations(): "${property}" of the layer "${l.id}" is not a number or a color, and it is not animated. Animate a number or a color.`); continue; }
        const from = compileProp(ends[0], kind, def, values), to = compileProp(ends[1], kind, def, values);
        if (!live && (from.dd || to.dd || base.dd)) { warnOnce(`E11870 setAnimations(): "${property}" of the layer "${l.id}" has a value for each feature, and only a value for the whole layer is animated. Use a value without "get" and "feature-state".`); continue; }
        const span = Math.max(1, +a.duration || 0), curve = EASINGS[a.easing ?? 'linear'] ?? EASINGS.linear, shift = start + (+a.delay! || 0);
        l.p[k] = {dd: false, zoom: true, tokens: base.tokens, base, eval(zoom, f) {
            let t = (clock() - shift) / span;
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
