// The part `animate` of the library (src/engine/parts.ts, #1870), which loads on demand: the paint loops
// (`animations` of the description), the live points (the option `live` of a GeoJSON source) and the camera that follows
// a live point (`follow`).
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
import {FULL_CLIP, placeLabels, CollisionGrid, type Placed, type RenderItem} from '../labels/placement.ts';
import {symbolSrc} from '../labels/symbol-src.ts';
import type {LabelSrc} from '../tiles/tile.ts';
import type {Command} from './engine.ts';
import type {Scene} from './gl.ts';

type Item = LayerAnimation & {still?: boolean};

/**
 * A live point on its way, in Mercator units of the world, from the time `t0` of its last position (#1870, #4363). Over
 * `span` ms (`glide`), it blends from where it was drawn (`x0`, `y0`, moving on at the velocity `vx0`, `vy0` of then) to
 * its new position (`x1`, `y1`), which moves on at the velocity `vx1`, `vy1` of `speed` and `heading`. Each path moves on
 * for at most `ext` ms (`extrapolate`). `until`: the time after which the point stands still.
 */
interface LiveState { id: string | number; x0: number; y0: number; x1: number; y1: number; vx0: number; vy0: number; vx1: number; vy1: number; p0: Record<string, unknown>; p1: Record<string, unknown>; t0: number; span: number; ext: number; until: number }
/** A live point at a time (see `liveAt`). On its way it also has the part of the way `t` and the feature with its properties at the start and at the end (`ends`). */
type LiveAt = {x: number; y: number; f: Feature; vx?: number; vy?: number; t?: number; ends?: [Feature, Feature]};
/**
 * Where a live point is at a time, its velocity then, and its properties: a number is between its two values, and another
 * value is the new one. The position is dead reckoning with projective velocity blending (Curtiss Murphy, "Believable Dead
 * Reckoning for Networked Games", Game Engine Gems 2, 2011): without a velocity, it is the straight glide from `x0` to `x1`.
 */
function liveAt(p: LiveState, now: number): LiveAt {
    const dt = Math.max(0, now - p.t0), t = p.span ? Math.min(1, dt / p.span) : 1, e = Math.min(dt, p.ext);
    const vx = p.vx0 + (p.vx1 - p.vx0) * t, vy = p.vy0 + (p.vy1 - p.vy0) * t, ox = p.x0 + vx * e, oy = p.y0 + vy * e;
    const feature = (properties: Record<string, unknown>) => ({type: 1, id: p.id, properties}) as Feature;
    let properties = p.p1;
    if (t < 1) { properties = {...p.p1}; for (const k in properties) { const a = p.p0[k], b = properties[k]; if (typeof a == 'number' && typeof b == 'number') properties[k] = a + (b - a) * t; } }
    const on = dt < p.ext;
    return {x: ox + (p.x1 + p.vx1 * e - ox) * t, y: oy + (p.y1 + p.vy1 * e - oy) * t, f: feature(properties), vx: on ? vx : 0, vy: on ? vy : 0, ...t < 1 && {t, ends: [feature(p.p0), feature(p.p1)]}};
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
    else if (c.type === 'live') setLive.call(this, c.source, c.data == null ? null : points(c.source, c.data), c.glide, c.extrapolate);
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
    for (const l of this.layers as CompiledLayer[]) if (l.type !== 'circle' && l.type !== 'symbol' && this.live.has(l.source!)) warnOnce(`E51870 layers: the layer "${l.id}" is of the type "${l.type}", and the source "${l.source}" has the option "live", which only "circle" and "symbol" layers draw. Use a circle or symbol layer, or a source without "live" for this layer.`);
    for (const a of this.anims as Item[]) {
        const key = JSON.stringify(a), start = this.animStarts?.get(key) ?? now, l = (this.layers as CompiledLayer[]).find(x => x.id === a.layer);
        starts.set(key, start);
        if (l) animateLayer(l, a, start, this.live.has(l.source!), () => this.drawnAt || this.clock());
    }
    this.animStarts = starts;
}

/** See the command `live`. */
function setLive(this: any, source: string, points: LivePoint[] | null, duration: number, extrapolate?: number) {
    duration = Math.max(0, +duration || 0);
    const ext = Math.max(0, +extrapolate! || 0);
    const live: Map<string, Map<string | number, LiveState>> = this.live, had = live.has(source), now = this.clock();
    if (!points) live.delete(source);
    else {
        const before = live.get(source), next = new Map<string | number, LiveState>();
        for (const p of points) {
            const was = before?.get(p.id), at = was && liveAt(was, now), x = mercX(p.lngLat[0]), y = mercY(p.lngLat[1]), properties = p.properties;
            // (The short way around the world.)
            const x0 = at ? at.x : x, x1 = x0 + ((x - x0 + 0.5) % 1 + 1) % 1 - 0.5;
            // The velocity of `speed` (m/s) and `heading` (degrees clockwise from north) in units of the world per ms: a unit
            // is 40,075,016.686 m times the cosine of the latitude (#4363).
            const speed = properties.speed, heading = properties.heading as number, k = ext && typeof speed == 'number' && Number.isFinite(speed) && Number.isFinite(heading) ? speed / (40075016686 * Math.cos(p.lngLat[1] * Math.PI / 180)) : 0;
            const vx1 = k && k * Math.sin(heading * Math.PI / 180), vy1 = k && -k * Math.cos(heading * Math.PI / 180), span = at ? duration : 0;
            next.set(p.id, {id: p.id, x0, y0: at ? at.y : y, x1, y1: y, vx0: at ? at.vx! : 0, vy0: at ? at.vy! : 0, vx1, vy1, p0: at ? at.f.properties! : properties, p1: properties, t0: now, span, ext, until: now + Math.max(span, vx1 || vy1 ? ext : 0)});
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
    return now < point.until ? 2 : 1;
}

/**
 * Where each live point is at `clockAt`, by source, and whether the map draws the next frame: a point that moves, and a
 * paint value that repeats in a layer that is drawn at this zoom, ask for it. Neither one keeps the map from `idle`.
 */
export function liveFrame(this: any, clockAt: number, tr: Transform): [Map<string, LiveAt[]> | undefined, boolean] {
    // (Scrolled out of view, the map draws no frame for a loop; a glide still draws, so that a follow keeps the view of the page up to date.)
    let live: Map<string, LiveAt[]> | undefined, playing = !this.animHidden && (this.anims as Item[]).some(a => !a.still && (this.layers as CompiledLayer[]).some(l => l.id === a.layer && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom));
    for (const [source, points] of this.live as Map<string, Map<string | number, LiveState>>) {
        const list: LiveAt[] = [];
        for (const p of points.values()) { list.push(liveAt(p, clockAt)); if (clockAt < p.until) playing = true; }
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
 * point can move and change at each frame with no new buffer. With 3D terrain the circle stands on the ground and is hidden
 * behind it, as a circle of a tile is (#4359).
 */
export function drawLive(this: any, L: CompiledLayer, points: LiveAt[], s: Scene) {
    const tr = s.tr, t = s.terrain, gl: WebGL2RenderingContext = this.gl, zoom = tr.zoom, p = L.p, u = this.use('circle', tr), z = Math.max(0, Math.floor(zoom)), n = 2 ** z;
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
    gl.uniform4f(u.u_zt, 0, 0, 0, 0);
    gl.uniform2f(u.u_ct, 0, 0);
    gl.uniform1f(u.u_scale, tr.worldSize / n / EXTENT);
    gl.uniform1f(u.u_cam, tr.cameraDistance);
    gl.uniform4f(u.u_clip, -1, -1, 1, 1);
    // (The lift and the depth of the ground on the screen as for the circles of a tile: see the circles of drawLayers in gl.ts.)
    gl.uniform1f(u.u_lift, t && this.depthTex ? 40075016.686 / 2 ** zoom / 32 * Math.max(1, t.exaggeration) : 0);
    gl.uniform1i(u.u_depth, 2);
    if (t && this.depthTex) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.depthTex); gl.activeTexture(gl.TEXTURE0); }
    const ctx = {zoom, f: null as Feature | null};
    for (const {x: mx, y: my, f} of points) {
        // (A live point is kept in Mercator. Its place in the world of the map's projection, which a projection of
        // `addProjection` changes, #4360.)
        const lng = lngFromMerc(mx), lat = latFromMerc(my), x = tr.proj.x(lng, lat), y = tr.proj.y(lng, lat);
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
        // With 3D terrain the heights are those of the elevation tile under the point, moved so that the corner of the
        // quad (the point) reads the place of the point in that tile. Without a tile the height is that of the center.
        const cx = Math.floor(id.x), cy = Math.floor(id.y), dem = t?.dem({z, x: ((cx % n) + n) % n, y: cy, w: 0, key: ''}), r = dem?.rect;
        this.bindDem(u, dem && {...dem, rect: [r![0] + (id.x - cx) * r![2], r![1] + (id.y - cy) * r![2], r![2], r![3]]}, t?.exaggeration ?? 0, t ? tr.elevation : 0);
        this.placeTile(u, id, tr.tileMatrix4(id));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
}

/** An angle in degrees on the way from its value at the start of a live point to its value at the end, the short way around (#4357). */
function turned(q: Prop, zoom: number, a: LiveAt): number {
    const from = q.eval(zoom, a.ends![0]), d = q.eval(zoom, a.ends![1]) - from;
    return from + ((d % 360 + 540) % 360 - 180) * a.t!;
}

/**
 * The symbols of the live points (#4357): adds to `labels` the icons and the text of each symbol layer of a live source,
 * placed at the point in this frame, and sorts `labels` by layer again. They are placed in each frame and without
 * collision: an icon as with `icon-allow-overlap` and `icon-ignore-placement`, and text only when the layer has both
 * `text-allow-overlap` and `text-ignore-placement` (else the text is left out with a message). The labels of the tiles do
 * not avoid them. Each point is a label of a tile of its own zoom level, so the placement gives it the size, the anchor, the
 * offset, the alignment and the height on 3D terrain of a symbol of a tile. `icon-rotate` and `text-rotate` turn the short
 * way while the point moves.
 */
export function liveLabels(this: any, tr: Transform, live: Map<string, LiveAt[]>, labels: Placed[]) {
    const layers = (this.layers as CompiledLayer[]).filter(L => L.type === 'symbol' && live.has(L.source!));
    if (!layers.length) return;
    const zoom = tr.zoom, z = Math.max(0, Math.floor(zoom)), n = 2 ** z, ctx = {zoom, f: null as Feature | null};
    const items = new Map<string, RenderItem<{labels: Record<string, LabelSrc[]>; z: number}>>();
    for (const L of layers) for (const a of live.get(L.source!)!) {
        ctx.f = a.f;
        if (L.filter && !L.filter(ctx)) continue;
        const l = symbolSrc(L.p, a.f, zoom, z, z + 1, false, `layer "${L.id}"`), ic = l?.icon;
        if (!l) continue;
        if (l.text && !(l.overlap && l.ignore)) {
            warnOnce(`E4357 layers: the symbol layer "${L.id}" draws the source "${L.source}", which has the option "live", and its text is left out, because a live point draws text without collision only. Set "text-allow-overlap" and "text-ignore-placement" of the layer to true, or use a source without "live" for this layer.`);
            l.text = '';
            if (!ic) continue;
        }
        if (ic) { ic.overlap = ic.ignore = true; if (a.ends) ic.rotate = turned(L.p.iconRotate, zoom, a); }
        if (a.ends) l.rotate = turned(L.p.rotate, zoom, a) * Math.PI / 180;
        // (The place of the point in the world of the map's projection, as in `drawLive`, in the copy of the world that is nearest to the center.)
        const lng = lngFromMerc(a.x), lat = latFromMerc(a.y), px = tr.proj.x(lng, lat), x = px * n, y = tr.proj.y(lng, lat) * n, w = Math.round(tr.mx - px), tx = Math.floor(x), ty = Math.floor(y), key = `${z}/${tx}/${ty}`;
        let it = items.get(key + '/' + w);
        if (!it) {
            const id = {z, x: tx, y: ty, w, key};
            items.set(key + '/' + w, it = {id, matrix: tr.tileMatrix(id), matrix4: tr.tileMatrix4(id), scale: tr.tileScale(z), clip: FULL_CLIP, tile: {labels: {}, z}});
        }
        (it.tile.labels[L.id] ??= []).push({...l, x: (x - tx) * EXTENT, y: (y - ty) * EXTENT, at: 0, angle: null, len: 0});
    }
    const placed = placeLabels(tr, [...items.values()], layers, this.atlas, new CollisionGrid(), this.icon);
    if (!placed.length) return;
    labels.push(...placed);
    const index = new Map((this.layers as CompiledLayer[]).map((L, i) => [L.id, i]));
    labels.sort((a, b) => (index.get(a.layer) ?? -1) - (index.get(b.layer) ?? -1));
}
