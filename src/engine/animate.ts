// The part `animate` of the library (src/engine/parts.ts, #1870), which loads on demand: the paint loops
// (`animations` of the description), the live points (the option `live` of a GeoJSON source) and the camera that follows
// a live point (`follow`), and the line behind each live point (`live.trail`, #4361).
// The engine loads it at the first command `animations`, `live` or `follow` (engine.ts), so that a map without
// animations does not download this code.
//
// The functions below run as methods of the engine (src/engine/engine.ts) or of the renderer (src/engine/gl.ts, `drawLive`):
// each is called with `fn.call(this, ...)` and reads the members of the engine, as the functions of the queries do
// (src/engine/engine-query.ts). The build gives each `this.name` the same short name in every file (scripts/private-names.mjs).
import {EXTENT, GEOJSON_LAYER, latFromMerc, lngFromMerc, mercX, mercY, type Proj} from '../geo/geo.ts';
import {type EngineTransform as Transform} from '../geo/engine-transform.ts';
import {compileProp, warnOnce, type Feature, type Prop} from '../style/expr.ts';
import {SPEC, EASINGS, blend, mapTranslate, type CompiledLayer, type LayerAnimation} from '../style/style.ts';
import {FULL_CLIP, liftOf, placeLabels, CollisionGrid, type Placed, type RenderItem} from '../labels/placement.ts';
import {symbolSrc} from '../labels/symbol-src.ts';
import {buildTile, toGL, type LabelSrc} from '../tiles/tile.ts';
import type {Command} from './engine.ts';
import type {GLTile, Scene, TerrainTile} from './gl.ts';

type Item = LayerAnimation & {still?: boolean; /** The animation stands at this time in ms after its start (an image of `toBlob`, #5511). */ age?: number};
/** The answer to `ask` of the command `live`: each live source as GeoJSON, with the trails, and the time in ms since the start of each animation. */
export interface Moving { live: Record<string, object>; ages: number[] }

/**
 * A live point on its way, in Mercator units of the world, from the time `t0` of its last position (#1870, #4363). Over
 * `span` ms (`glide`), it blends from where it was drawn (`x0`, `y0`, moving on at the velocity `vx0`, `vy0` of then) to
 * its new position (`x1`, `y1`), which moves on at the velocity `vx1`, `vy1` of `speed` and `heading`. Each path moves on
 * for at most `ext` ms (`extrapolate`). `until`: the time after which the point stands still.
 */
interface LiveState { id: string | number; x0: number; y0: number; x1: number; y1: number; vx0: number; vy0: number; vx1: number; vy1: number; p0: Record<string, unknown>; p1: Record<string, unknown>; t0: number; span: number; ext: number; until: number; /** The past positions of the feature member `trail` (lng, lat pairs), which a new trail starts with (#4587). */ h?: number[]; /** The third coordinate of each of `h` (0 without one). */ hz?: number[]; /** The third coordinate before and after (see `LivePoint.z`). */ z0: number; z1: number }
/** A live point at a time (see `liveAt`). On its way it also has the part of the way `t` and the feature with its properties at the start and at the end (`ends`). */
type LiveAt = {x: number; y: number; /** The third coordinate, in meters: see `LivePoint.z`. */ z: number; f: Feature; vx?: number; vy?: number; t?: number; ends?: [Feature, Feature]};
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
    return {x: ox + (p.x1 + p.vx1 * e - ox) * t, y: oy + (p.y1 + p.vy1 * e - oy) * t, z: p.z0 + (p.z1 - p.z0) * t, f: feature(properties), vx: on ? vx : 0, vy: on ? vy : 0, ...t < 1 && {t, ends: [feature(p.p0), feature(p.p1)]}};
}

/**
 * The commands `animations`, `live` and `follow` of the engine. The state is on the engine: `anims` (the paint values that
 * repeat), `animStarts` (when each one started, by its JSON), `live` (the live points by source and id) and `followed`
 * (the live point, source and id, that the center of the camera follows until the camera is moved in another way).
 */
export function animate(this: any, c: Extract<Command, {type: 'animations' | 'live' | 'follow' | 'pins'}>) {
    this.anims ??= [];
    this.live ??= new Map();
    if (c.type === 'live' && c.ask != null) {
        const now = this.drawnAt || this.clock(), live: Moving['live'] = {}, at = (x: number, y: number, z: number) => [lngFromMerc(x - Math.floor(x)), latFromMerc(y), z];
        for (const source of this.live.keys()) live[source] = {type: 'FeatureCollection', features: livePoints.call(this, source).map(p => {
            const t: Trail | undefined = this.trails?.get(source)?.get(p.f.id);
            return {type: 'Feature', id: p.f.id, properties: p.f.properties, geometry: {type: 'Point', coordinates: at(p.x, p.y, p.z)}, trail: t?.z.map((z, i) => at(t.xy[i * 2], t.xy[i * 2 + 1], z))};
        })};
        this.emit({type: 'result', id: c.ask, value: {live, ages: this.anims.map((a: Item) => now - this.animStarts.get(JSON.stringify(a)))}});
        return;
    }
    if (c.type === 'animations') { this.anims = c.list; this.animHidden = !!c.hidden; restyle.call(this); }
    else if (c.type === 'pins') { this.pins = c.pins; this.pinned = undefined; }
    else if (c.type === 'live') {
        // (The number of positions of the trail is known before `setLive`, which checks the layers of a source that becomes live.
        // At most 10,000: the owner's decision of 2026-12-12 in #4361.)
        const trails: Map<string, number> = this.trailN ??= new Map(), had = !!trails.get(c.source);
        let positions = c.data == null ? 0 : Math.max(0, Math.floor(+c.trail!) || 0);
        if (positions > 10000) { warnOnce(`E14361 sources: "live.trail.positions" of the source "${c.source}" is ${c.trail}, and a trail keeps at most 10000 positions, so it keeps 10000. Write a number up to 10000, or put the older positions in a source without "live".`); positions = 10000; }
        trails.set(c.source, positions);
        setLive.call(this, c.source, c.data == null ? null : points(c.source, c.data, positions), c.glide, c.extrapolate, c.at);
        track.call(this, c.source, positions);
        if (had !== !!positions) restyle.call(this);
    }
    else {
        this.followed = c.source == null ? null : [c.source, c.id!];
        // (An ease toward another point, or toward a point whose follow has ended, goes on to where it aims now; #4586.)
        const chase = this.ease?.chase;
        if (chase && (chase[0] !== c.source || chase[1] !== c.id)) this.ease.chase = undefined;
    }
    this.repaint();
}

/** A point of a live source: its id, its place and its properties. */
interface LivePoint { id: string | number; lngLat: [number, number]; properties: Record<string, unknown>; h?: number[]; hz?: number[]; /** The third coordinate (0 without one), which a source with `heightMode` draws as the height of a circle. It glides as the position does. */ z: number }
/** The third coordinate of a position as a height in meters: 0 when it is not a number, and at most 1,000,000 m either way (as `prepareGeoJSON`). */
const height = (h: unknown) => typeof h == 'number' && Number.isFinite(h) ? Math.max(-1e6, Math.min(1e6, h)) : 0;
/**
 * The points of the GeoJSON of a live source. A feature with no `id`, or one that is not a point, is left out with a message.
 * With a trail of `n` positions, the feature member `trail` gives the last `n` past positions of a point (#4587).
 */
function points(source: string, data: any, n: number): LivePoint[] {
    const out: LivePoint[] = [];
    if (typeof data == 'string') { warnOnce(`E41870 data: the source "${source}" has the option "live", which takes GeoJSON objects and not a URL. Load the GeoJSON with fetch() and pass the object.`); return out; }
    for (const f of data?.type === 'FeatureCollection' ? data.features ?? [] : [data]) {
        const g = f?.geometry, at = g?.coordinates;
        const geometryType = g?.type ?? 'feature without geometry';
        if (geometryType !== 'Point' || !Array.isArray(at)) { warnOnce(`E21870 data: the source "${source}" has the option "live", which draws Point features only, and a ${geometryType} is left out. Put lines and polygons in a source without "live".`); continue; }
        if (![0, 1].every(i => typeof at[i] == 'number' && Number.isFinite(at[i]))) { warnOnce(`E14603 data: the feature "${f.id}" of the source "${source}" has Point coordinates that are not two finite numbers [lng, lat], and it is left out. Write for example coordinates: [-74.01, 40.70].`); continue; }
        if (f.id == null) { warnOnce(`E31870 data: a feature of the source "${source}" has no "id", and the option "live" needs one to move the point. Give each feature an "id" at the top level of the feature.`); continue; }
        // (The data comes from other parties: only the last `n` entries are read, and a trail with an entry that is not a
        // position is left out with a message.)
        let h: number[] | undefined, hz: number[] | undefined, past = f.trail;
        if (past != null) {
            if (!n) warnOnce(`E14587 data: a feature of the source "${source}" has "trail", which a source reads only with "live.trail". Give the source live: {trail: {positions: …}}, or leave out "trail".`);
            else if (!Array.isArray(past) || (h = past.slice(-n).flatMap(q => [q?.[0], q?.[1]])).some((v, i) => typeof v != 'number' || !Number.isFinite(v) || Math.abs(v) > (i % 2 ? 90 : 360))) {
                warnOnce(`E24587 data: the feature "${f.id}" of the source "${source}" has a "trail" that is not a list of positions [lng, lat], so its trail starts empty. Write for example trail: [[-74.01, 40.70], [-74.0, 40.71]].`);
                h = undefined;
            }
            if (h) hz = past.slice(-n).map((q: number[]) => height(q[2]));
        }
        out.push({id: f.id, lngLat: [at[0], at[1]], properties: f.properties ?? {}, h, hz, z: height(at[2])});
    }
    return out;
}

/** Puts the animations into the compiled layers, which a new style compiles again. */
export function restyle(this: any) {
    const now = this.clock(), starts = new Map<string, number>();
    for (const l of this.layers as CompiledLayer[]) for (const k in l.p) { const base = (l.p[k] as any).base; if (base) l.p[k] = base; }
    for (const l of this.layers as CompiledLayer[]) {
        if (!this.live.has(l.source!) || l.type === 'circle' || l.type === 'symbol') continue;
        if (l.type !== 'line' || !this.trailN?.get(l.source)) warnOnce(`E51870 layers: the layer "${l.id}" is of the type "${l.type}", and the source "${l.source}" has the option "live", which only "circle" and "symbol" layers draw, and "line" layers when the source has "live.trail". Use a circle or symbol layer, give the source "trail", or use a source without "live" for this layer.`);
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
function setLive(this: any, source: string, points: LivePoint[] | null, duration: number, extrapolate?: number, stamp?: number) {
    duration = Math.max(0, +duration || 0);
    const ext = Math.max(0, +extrapolate! || 0);
    const live: Map<string, Map<string | number, LiveState>> = this.live, had = live.has(source);
    // The time that the page made the patch, when it is not in the future and less than 3 s old (clocks of two threads can disagree), else the time it arrives (#4473).
    const late = Date.now() - stamp!, now = this.clock() - (late >= 0 && late <= 3000 && this.frozen == null ? late : 0);
    if (!points) live.delete(source);
    else {
        const before = live.get(source), next = new Map<string | number, LiveState>();
        for (const p of points) {
            const was = before?.get(p.id), at = was && liveAt(was, now), x = mercX(p.lngLat[0]), y = mercY(p.lngLat[1]), properties = p.properties;
            // (The short way around the world.)
            const x0 = at ? at.x : x, x1 = x - Math.floor(x - x0 + 0.5);
            // The velocity of `speed` (m/s) and `heading` (degrees clockwise from north) in units of the world per ms: a unit
            // is 40,075,016.686 m times the cosine of the latitude (#4363).
            const speed = properties.speed, heading = properties.heading as number, k = ext && typeof speed == 'number' && Number.isFinite(speed) && Number.isFinite(heading) ? speed / (40075016686 * Math.cos(p.lngLat[1] * Math.PI / 180)) : 0;
            const vx1 = k && k * Math.sin(heading * Math.PI / 180), vy1 = k && -k * Math.cos(heading * Math.PI / 180), span = at ? duration : 0;
            next.set(p.id, {id: p.id, x0, y0: at ? at.y : y, x1, y1: y, vx0: at ? at.vx! : 0, vy0: at ? at.vy! : 0, vx1, vy1, p0: at ? at.f.properties! : properties, p1: properties, t0: now, span, ext, until: now + Math.max(span, vx1 || vy1 ? ext : 0), h: p.h, hz: p.hz, z0: at ? at.z : p.z, z1: p.z});
        }
        live.set(source, next);
    }
    if (had !== live.has(source)) restyle.call(this);
}

/** A live symbol of the last frame for the queries: its layer, its point with the properties of the newest data, and where its icon and its text are on the screen (`Placed.iconBox`, `Placed.boxes`). */
export type LiveShown = {layer: string; f: Feature; x: number; y: number; boxes: number[][]};

/** The live points of a source where they are drawn now, for the queries of engine-query.ts. */
export function livePoints(this: any, source: string): LiveAt[] {
    const at = this.drawnAt || this.clock();
    return [...this.live.get(source)?.values() ?? []].map(p => liveAt(p, at));
}

/**
 * Aims the ease of `follow` with the options of `moveTo` (#4586) at the place where its live point is drawn at the time
 * `now`: the end of the ease (`to`, and `way` on the globe) moves with the point. A source without the point leaves it, and the function returns whether it found the point.
 */
export function chase(this: any, e: {to: number[]; way?: number[]; chase?: [string, string | number]}, now: number, tr: Transform): boolean {
    const point: LiveState | undefined = this.live.get(e.chase![0])?.get(e.chase![1]);
    if (!point) return false;
    const at = liveAt(point, now), lng = lngFromMerc(at.x), lat = latFromMerc(at.y);
    e.to[0] = tr.proj.x(lng, lat); e.to[1] = tr.proj.y(lng, lat);
    if (e.way) { e.way[2] = ((lng - e.way[0]) % 360 + 540) % 360 - 180; e.way[3] = lat - e.way[1]; }
    lift.call(this, e.chase![0], at.z, tr, true);
    return true;
}

/**
 * The height of the center while the camera follows a point of a source with `heightMode` (#4694): the center is the point
 * in the air, so that the point is at the center of the screen and not the ground under it. The engine reads `followLift`
 * where it sets the height of the center (`z` above sea level, or above the ground with `ground`). During the move of
 * `follow` to the point (`chase`), the height goes from the height of the center at the start to that of the point.
 */
function lift(this: any, source: string, z: number, tr: Transform, chasing: boolean) {
    const mode = this.style?.sources?.[source]?.options?.heightMode;
    if (mode !== 'ground' && mode !== 'absolute') { this.followLift = undefined; return; }
    const was = this.followLift;
    this.followLift = {z, ground: mode === 'ground', from: was ? was.from : tr.elevation, k: chasing ? was?.k ?? 0 : 1};
}

/**
 * The camera follows a live point. The center is the place of the point at the time `now` of the frame, which is also
 * the time that the point is drawn at, so the point does not move on the screen. 0: no point to follow; 1: the camera
 * follows a point at rest; 2: the point moves.
 */
export function followLive(this: any, now: number, tr: Transform): number {
    const fl = this.followed, point: LiveState | undefined = fl && (!this.ease || this.ease.keep) && this.live.get(fl[0])?.get(fl[1]);
    if (!point) { if (!this.ease?.chase) this.land(); return 0; }
    const at = liveAt(point, now);
    lift.call(this, fl[0], at.z, tr, false);
    // Projecting the center back to degrees can change it by a rounding error. The engine would then draw
    // a stationary follow as moving for 200 ms and repaint it at rest (#4646).
    if (mercX(tr.lng) !== at.x) tr.lng = lngFromMerc(at.x);
    if (mercY(tr.lat) !== at.y) tr.lat = latFromMerc(at.y);
    tr.constrain();
    return now < point.until ? 2 : 1;
}

/**
 * Where each live point is at `clockAt`, by source, and whether the map draws the next frame: a point that moves, and a
 * paint value that repeats in a layer that is drawn at this zoom, ask for it, and so does a trail that is still built for a new
 * zoom (see `trailFrame`). None of them keeps the map from `idle`. The render items of the trails replace those of their source in `items`,
 * and with 3D terrain in the pictures of the `ground` tiles (see `drape`).
 */
export function liveFrame(this: any, clockAt: number, tr: Transform, items?: Map<string, RenderItem<GLTile>[]>, ground?: TerrainTile[]): [Map<string, LiveAt[]> | undefined, boolean] {
    // (Scrolled out of view, the map draws no frame for a loop; a glide still draws, so that a follow keeps the view of the page up to date.)
    let live: Map<string, LiveAt[]> | undefined, playing = !this.animHidden && (this.anims as Item[]).some(a => !a.still && (this.layers as CompiledLayer[]).some(l => l.id === a.layer && l.visible && tr.zoom >= l.minzoom && tr.zoom < l.maxzoom));
    for (const [source, points] of this.live as Map<string, Map<string | number, LiveState>>) {
        const list: LiveAt[] = [], trails: Trails | undefined = this.tails?.get(source);
        let moving = false;
        for (const p of points.values()) {
            list.push(liveAt(p, clockAt));
            if (clockAt < p.until) moving = playing = true;
        }
        (live ??= new Map()).set(source, list);
        if (trails && items) {
            const lines: RenderItem<GLTile>[] = [], boxes: number[][] = [];
            if (trailFrame.call(this, source, trails, points, list, moving, tr, lines, boxes)) playing = true;
            items.set(source, lines);
            if (ground && !raisedTrails(this.layers, source)) drape(source, lines, boxes, ground, translated.call(this, source, this.pictureZoom || tr.zoom));
        }
    }
    // (The places of the overlays that stay on a live point, when one has changed: #5352.)
    if (this.pins) {
        const pins = (this.pins as [string, string | number][]).map(([source, id]) => {
            const p = (this.live as Map<string, Map<string | number, LiveState>>).get(source)?.get(id), at = p && liveAt(p, clockAt);
            return [source, id, at ? [lngFromMerc(at.x), latFromMerc(at.y)] : null] as [string, string | number, [number, number] | null];
        }), text = JSON.stringify(pins);
        if (text !== this.pinned) { this.pinned = text; this.emit({type: 'places', pins}); }
    }
    return [live, playing];
}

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
            let t = a.still ? 0 : ((a.age == null ? clock() : start + a.age) - shift) / span;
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
    this.fix(1, 1); this.fix(12, 1); this.fix(2, 0); this.fix(3, 1); this.fix(5, 1);
    this.fix(4, 1); this.fix(10, 1); this.fix(6, 0); this.fix(9, 0); this.fix(11, 0);
    this.set(u.u_zt, 0, 0, 0, 0);
    this.set(u.u_ct, 0, 0);
    this.set(u.u_scale, tr.worldSize / n / EXTENT);
    this.set(u.u_cam, tr.cameraDistance);
    this.set(u.u_dpr, this.dpr);
    this.set(u.u_clip, -1, -1, 1, 1);
    // (The lift and the depth of the ground on the screen as for the circles of a tile: see the circles of drawLayers in gl.ts.)
    this.set(u.u_lift, t && this.depthTex ? 40075016.686 / 2 ** zoom / 32 * Math.max(1, t.exaggeration) : 0);
    this.setInt(u.u_depth, 2);
    if (t && this.depthTex) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.depthTex); gl.activeTexture(gl.TEXTURE0); }
    const ctx = {zoom, f: null as Feature | null};
    // A live point of a source with `heightMode` stands at the height of its third coordinate (see `CompiledLayer.raised`).
    this.set(u.u_raise, L.raised === 'ground' ? 2 : L.raised ? 1 : 0);
    for (const {x: mx, y: my, z: mz, f} of points) {
        // (A live point is kept in Mercator. Its place in the world of the map's projection, which a projection of
        // `addProjection` changes, #4360.)
        const lng = lngFromMerc(mx), lat = latFromMerc(my), x = tr.proj.x(lng, lat), y = tr.proj.y(lng, lat);
        ctx.f = f;
        if (L.filter && !L.filter(ctx)) continue;
        const c = p.color.eval(zoom, f), sc = p.strokeColor.eval(zoom, f), tl = mapTranslate(p.translate.eval(zoom, f), p.translateAnchor.eval(zoom, f), tr.bearing);
        this.set(u.u_color, c[0], c[1], c[2], c[3] * p.opacity.eval(zoom, f));
        this.set(u.u_stroke, sc[0], sc[1], sc[2], sc[3] * p.strokeOpacity.eval(zoom, f));
        this.set(u.u_radius, p.radius.eval(zoom, f));
        this.set(u.u_strokeWidth, p.strokeWidth.eval(zoom, f));
        this.set(u.u_blur, p.blur.eval(zoom, f));
        this.set(u.u_translate, tl[0], tl[1]);
        this.set(u.u_pitch, +(p.pitchAlign.eval(zoom, f) === 'map'), +(p.pitchScale.eval(zoom, f) !== 'viewport'));
        // (The copy of the world that is nearest to the center of the map.)
        const id = {z, x: x * n, y: y * n, w: Math.round(tr.mx - x), key: ''};
        // With 3D terrain the heights are those of the elevation tile under the point, moved so that the corner of the
        // quad (the point) reads the place of the point in that tile. Without a tile the height is that of the center.
        const cx = Math.floor(id.x), cy = Math.floor(id.y), dem = t?.dem({z, x: ((cx % n) + n) % n, y: cy, w: 0, key: ''}), r = dem?.rect;
        this.bindDem(u, dem && {...dem, rect: [r![0] + (id.x - cx) * r![2], r![1] + (id.y - cy) * r![2], r![2], r![3]]}, t?.exaggeration ?? 0, t ? tr.elevation : 0);
        this.placeTile(u, id, tr.tileMatrix4(id));
        this.fix(13, L.raised ? mz : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // (The batches of the tiles that have no heights read 0.)
    this.fix(13, 0);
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
    const layers = (this.layers as CompiledLayer[]).filter(L => L.type === 'symbol' && live.has(L.source!) && L.visible && tr.zoom >= L.minzoom && tr.zoom < L.maxzoom);
    this.liveShown = undefined;
    if (!layers.length) return;
    // (Each label has its point in `of`, by the number in `at`, so that the queries of engine-query.ts find the point of a box: #4472.)
    const of: {L: CompiledLayer; a: LiveAt}[] = [];
    const zoom = tr.zoom, z = Math.max(0, Math.floor(zoom)), n = 2 ** z, ctx = {zoom, f: null as Feature | null}, pt: [number, number, number] = [0, 0, 0];
    const items = new Map<string, RenderItem<{labels: Record<string, LabelSrc[]>; z: number}>>();
    for (const L of layers) for (const a of live.get(L.source!)!) {
        ctx.f = a.f;
        // (A filter that reads the camera is evaluated by the placement below: see `CompiledLayer.camera`.)
        if (L.filter && !L.camera && !L.filter(ctx)) continue;
        // (The place of the point in the world of the map's projection, as in `drawLive`, in the copy of the world that is nearest to the center.)
        const lng = lngFromMerc(a.x), lat = latFromMerc(a.y), px = tr.proj.x(lng, lat), x = px * n, y = tr.proj.y(lng, lat) * n, w = Math.round(tr.mx - px), tx = Math.floor(x), ty = Math.floor(y), key = `${z}/${tx}/${ty}`;
        const id = {z, x: tx, y: ty, w, key}, at: Pick<LabelSrc, 'x' | 'y' | 'lift' | 'liftAbs'> = {x: (x - tx) * EXTENT, y: (y - ty) * EXTENT};
        // (`symbol-height-offset` and `symbol-height-anchor`, as for a symbol of a tile: see `LabelSrc.lift`.)
        const liftAbs = L.p.liftFrom.eval(zoom) === 'absolute' || undefined;
        if (liftAbs || L.p.lift.dd || L.p.lift.eval(zoom)) { at.lift = +L.p.lift.eval(zoom, a.f) || 0; at.liftAbs = liftAbs; }
        // (`placing` leaves out a label whose anchor is more than 300 px out of the view, its `margin` and its `band`. The values of
        // such a point are not worked out: they were most of the time of a frame with hundreds of points out of the view.)
        const [sx, sy] = tr.projectTile(id, at.x, at.y, liftOf(tr, id, at as LabelSrc), pt);
        if (sx < -300 || sx > tr.width + 300 || sy < -300 || sy > tr.height + 300) continue;
        const l = symbolSrc(L.p, a.f, zoom, z, z + 1, false, `layer "${L.id}"`, this.slots), ic = l?.icon;
        if (!l) continue;
        if (l.text && !(l.overlap && l.ignore)) {
            warnOnce(`E4357 layers: the symbol layer "${L.id}" draws the source "${L.source}", which has the option "live", and its text is left out, because a live point draws text without collision only. Set "text-allow-overlap" and "text-ignore-placement" of the layer to true, or use a source without "live" for this layer.`);
            l.text = '';
            if (!ic) continue;
        }
        if (ic) { ic.overlap = 1; ic.ignore = true; if (a.ends) ic.rotate = turned(L.p.iconRotate, zoom, a); }
        if (a.ends) l.rotate = turned(L.p.rotate, zoom, a) * Math.PI / 180;
        let it = items.get(key + '/' + w);
        if (!it) {
            items.set(key + '/' + w, it = {id, matrix: tr.tileMatrix(id), matrix4: tr.tileMatrix4(id), scale: tr.tileScale(z), clip: FULL_CLIP, tile: {labels: {}, z}});
        }
        (it.tile.labels[L.id] ??= []).push({...l, ...at, at: of.push({L, a}) - 1, angle: null, len: 0, feat: L.camera ? a.f : undefined});
    }
    const placed = placeLabels(tr, [...items.values()], layers, this.atlas, new CollisionGrid(), this.icon);
    if (!placed.length) return;
    this.liveShown = placed.map(p => ({layer: p.layer, f: of[p.src.at].a.ends?.[1] ?? of[p.src.at].a.f, x: of[p.src.at].a.x, y: of[p.src.at].a.y, boxes: [...p.boxes ?? [], ...p.iconBox ? [p.iconBox] : []]}));
    labels.push(...placed);
    const index = new Map((this.layers as CompiledLayer[]).map((L, i) => [L.id, i]));
    labels.sort((a, b) => (index.get(a.layer) ?? -1) - (index.get(b.layer) ?? -1));
}

/** The positions of a block of a trail: a block is built once when it is finished, and the last one again for each position. */
const BLOCK = 256;
/**
 * The points of a source whose trails share their tiles of the GPU (a `Group`), and the finished blocks of a sheet of a
 * group. A tile is one draw for each layer: 300 points with a tile each took twice the time of a frame without trails.
 */
const GROUP = 8, SHEET = 8;
/** With 3D terrain, the time in ms between two drawings of the tails of gliding points into the pictures of the ground (see `drape`). */
const TAIL_DRAPE = 100;
/** A segment that is longer than this, in tiles of the zoom of the build, is drawn only in the part of the view of `viewBox`. */
const LONG = 4;
/** The vertices of the line of one point, and of its tail, at most (see `cut`). */
const MAX_TRAIL = 1 << 17;
/** A tile of the GPU of a part of a trail, in the frame of the tile (x, y) of the zoom `z` of its build (see `cut`). */
type Piece = {z: number; x: number; y: number; tile: GLTile; /** The box of its points, in tiles of `z`: x0, y0, x1, y1. */ b: number[]; /** For the tails: what it was built from (see `stays`). */ of?: Cut[]};
/**
 * A part of the line of a point before it is built: its points `c` in units of the tile (x, y) of the zoom of the build,
 * the distance of its dashes at its start (`d`, tile units), and whether its start (`a`) and its end (`b`) have the cap of
 * the layer. An end without the cap meets the next part (see `Batch.trail` of tile.ts).
 */
type Cut = {f: Feature; x: number; y: number; c: number[]; d: number; a: boolean; b: boolean; /** With heights (see `Trail.z`): the height of each point of `c`. */ h?: number[]};
/**
 * A block of a trail `t`: the positions from the sequence number `a` to `b`. Its line starts at `a` (with the cap of the layer,
 * at the oldest position of the trail) or at the middle of the segment before `a`, and it ends at the middle of the segment
 * after `b`: two blocks meet in the middle of a straight segment, where the butt ends of both meet with no gap. A finished
 * block (`done`) has `BLOCK` positions and is simplified for the zoom of its build (`imp`, see `importance`).
 */
interface Block { a: number; b: number; t: Trail; done?: boolean; /** A block of the past positions of the feature member `trail` that was finished before its first build (see `trailFrame`). */ h?: boolean; imp?: Float64Array; /** The projection of `imp`. */ ip?: Proj; sheet?: Sheet; /** The vertices of its last build. */ n?: number; /** The length of its line in world units of the map's projection, where the tail continues the dashes. */ len?: number }
/**
 * Blocks that are built together, into one tile of the GPU for the parts in the frame of each tile (see `upload`). `changed`:
 * a block changed, and the sheet is built again before the frame is drawn. `z`, `layers` and `box` name what the pieces were
 * built for (`box`: the `viewBox` that cut a segment of the sheet).
 */
interface Sheet { blocks: Set<Block>; pieces: Piece[]; changed?: boolean; z?: number; layers?: CompiledLayer[]; box?: Box; /** The part of the world that its last build has, when the sheet reaches out of it (see `build`). */ part?: Box; /** The projection of its last build. */ P?: Proj }
/**
 * Up to `GROUP` points of a source: the sheet of their blocks that change with each position (`hot`: the growing blocks, and
 * the first ones while the trails drop positions) and the sheets of their other blocks, up to `SHEET` blocks each (`cold`).
 */
interface Group { hot: Sheet; cold: Sheet[]; size: number }
/** The trails of a live source: their groups, and the sheet of the tails, which is built again when `v` (a change of the trails) or the frame changes them. */
interface Trails { groups: Group[]; v: number; /** The lowest and the highest third coordinate of the trails and their points. */ zs?: [number, number]; /** The group that the next frame builds first (see `trailFrame`). */ next?: number; tail: Sheet & {/** The part of the view that its last build was cut to, as `box` of the other sheets. */ cutTo?: string; v?: number; moved?: boolean; /** The key of the tails in the pictures of 3D terrain, and when it changed (see `drape`). */ dv?: number; at?: number} }
/**
 * The line of one live point (`live.trail`, #4361). `xy` has its last positions in Mercator units of the world, unwrapped
 * as the point moves (see `setLive`), and `s` is the sequence number of the first. The last position is where the glide
 * of the point starts; the tail goes from the middle of the segment before it, through it, to where the point is drawn in
 * the frame, so the line ends at the point in every frame. `f` is its feature, made from the properties `props` of the
 * point, and `g` its group. The drawn line of its blocks ends at the middle of the segment after the position `end`, where
 * its dashes are at `len` (world units), as their last build left them: the tail starts there (see `trailFrame`). `z` has the
 * third coordinate of each position, which a source with `heightMode` draws as the height of the line (#4694).
 */
interface Trail { xy: number[]; z: number[]; s: number; blocks: Block[]; f: Feature; g: Group; props?: string; end?: number; len?: number }

/** Frees the tiles of the GPU of a list of pieces. */
function free(this: any, pieces?: Piece[]) { for (const p of pieces ?? []) this.renderer.destroyTile(p.tile); }
const sheet = (): Sheet => ({blocks: new Set(), pieces: []});
/** Moves a block to the sheet `to`, or out of its sheet. */
function put(B: Block, to?: Sheet) {
    if (B.sheet === to) return;
    if (B.sheet) { B.sheet.blocks.delete(B); B.sheet.changed = true; }
    if (to) { to.blocks.add(B); to.changed = true; }
    B.sheet = to;
}

/** Adds the start of the glide of each point of a live source to its trail, which keeps the last `n` positions. A point that left the data loses its trail. */
function track(this: any, source: string, n: number) {
    const all: Map<string, Map<string | number, Trail>> = this.trails ??= new Map(), before = all.get(source), now = new Map<string | number, Trail>();
    const sets: Map<string, Trails> = this.tails ??= new Map();
    let S = sets.get(source);
    for (const p of n ? (this.live as Map<string, Map<string | number, LiveState>>).get(source)?.values() ?? [] : []) {
        if (!S) sets.set(source, S = {groups: [], v: 0, tail: sheet()});
        let t = before?.get(p.id);
        if (!t) {
            let G = S.groups.find(G => G.size < GROUP);
            if (!G) S.groups.push(G = {hot: sheet(), cold: [], size: 0});
            G.size++;
            t = {xy: [], z: [], s: 0, blocks: [], f: {} as Feature, g: G};
            // (A new trail starts with the past positions of the feature member `trail`, unwrapped from the point back, #4587.)
            const h = p.h ?? [], hz = p.hz ?? [], xs: number[] = [];
            for (let i = h.length - 2, x = p.x0; i >= 0; i -= 2) xs[i >> 1] = x += ((mercX(h[i]) - x + 0.5) % 1 + 1) % 1 - 0.5;
            for (let i = 0; i < h.length; i += 2) { const x = xs[i >> 1], y = mercY(h[i + 1]), l = t.xy.length; if (t.xy[l - 2] !== x || t.xy[l - 1] !== y) { t.xy.push(x, y); t.z.push(hz[i >> 1] ?? 0); } }
        }
        const xy = t.xy, props = JSON.stringify(p.p1);
        before?.delete(p.id);
        now.set(p.id, t);
        if (props !== t.props) { t.props = props; t.f = {type: 2, id: p.id, properties: p.p1} as Feature; for (const B of t.blocks) if (B.sheet) B.sheet.changed = true; }
        if (xy[xy.length - 2] !== p.x0 || xy[xy.length - 1] !== p.y0) { xy.push(p.x0, p.y0); t.z.push(p.z0); }
        const over = xy.length / 2 - n;
        if (over > 0) { xy.splice(0, over * 2); t.z.splice(0, over); t.s += over; }
        const first = t.s, last = t.s + xy.length / 2 - 1;
        // (The blocks of the positions that the trail dropped go, and the first block starts at the first position.)
        while (t.blocks.length && t.blocks[0].b < first) put(t.blocks.shift()!);
        const B0 = t.blocks[0];
        if (B0 && B0.a < first) { B0.a = first; B0.imp = undefined; if (B0.sheet) B0.sheet.changed = true; }
        // (The last block grows up to the position before the last, which belongs to the tail, and is finished at `BLOCK` positions.)
        let g = t.blocks[t.blocks.length - 1];
        if (!g || g.done) t.blocks.push(g = {a: g ? g.b + 1 : first, b: first - 1, t});
        // (The past positions of a new trail make finished blocks of `BLOCK` positions, as they would have one by one.)
        for (;;) {
            const b = Math.min(last - 1, g.a + BLOCK - 1);
            if (g.b !== b) { g.b = b; if (g.sheet) g.sheet.changed = true; }
            if (b - g.a + 1 < BLOCK) break;
            g.done = true;
            if (b >= last - 1) break;
            g.h = true;
            t.blocks.push(g = {a: b + 1, b, t});
        }
        // (Each block goes to the sheet of its kind. A finished block stays in its cold sheet, and a new one goes to the last cold
        // sheet of the group that has room.)
        const G = t.g;
        for (const B of t.blocks) {
            if (!B.done || B === t.blocks[0] && t.s > 0) put(B, G.hot);
            else if (!B.sheet || B.sheet === G.hot) { let c = G.cold[G.cold.length - 1]; if (!c || c.blocks.size >= SHEET) G.cold.push(c = sheet()); put(B, c); }
        }
    }
    for (const t of before?.values() ?? []) { for (const B of t.blocks) put(B); t.g.size--; }
    if (!S) return;
    S.v++;
    let lo = Infinity, hi = -Infinity;
    for (const t of now.values()) for (const z of t.z) { lo = Math.min(lo, z); hi = Math.max(hi, z); }
    for (const p of (this.live as Map<string, Map<string | number, LiveState>>).get(source)?.values() ?? []) { lo = Math.min(lo, p.z1); hi = Math.max(hi, p.z1); }
    S.zs = [lo, hi];
    // (A sheet and a group that have no blocks and no points are freed.)
    S.groups = S.groups.filter(G => {
        G.cold = G.cold.filter(c => c.blocks.size || free.call(this, c.pieces));
        return G.size || free.call(this, G.hot.pieces);
    });
    if (now.size) all.set(source, now);
    else { all.delete(source); free.call(this, S.tail.pieces); sets.delete(source); }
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
 * The part of the world where a long segment of a trail is drawn: the tiles of the zoom `z` from (x0, y0) to (x1, y1), and
 * its name. It covers the view and a margin of the size of the view, and it is on a grid of that size, so that it changes
 * only after the view has moved by that much. (Up to 64 tiles each way: at a steep pitch the far part of a long segment can
 * be left out.) A trail `low` meters high is farther from the camera than the center when it is below the center, so more
 * of it is in the view.
 */
type Box = {x0: number; y0: number; x1: number; y1: number; key: string; /** The number of tiles of its zoom, each way. */ n: number};
function viewBox(tr: Transform, z: number, low = tr.elevation): Box {
    const n = 2 ** z, cos = Math.max(0.1, Math.cos(tr.pitch * Math.PI / 180)), far = 1 + Math.max(0, tr.elevation - low) * tr.pixelsPerMetre / cos / tr.cameraDistance;
    const reach = Math.hypot(tr.width, tr.height) / 2 / (tr.worldSize / n) / cos * far + 1;
    const r = Math.min(64, 2 ** Math.ceil(Math.log2(reach))), i = Math.floor(tr.mx * n / r), j = Math.floor(tr.my * n / r);
    return {x0: (i - 1) * r, y0: (j - 1) * r, x1: (i + 2) * r, y1: (j + 2) * r, key: `${z} ${r} ${i} ${j}`, n};
}

/**
 * The part of the world where the trails are drawn and their tails built (see `trailFrame`): the box of the screen's corners
 * on the ground (on the globe, the bounds of the view), in tiles of the zoom of the frame, with a margin of a tile and its
 * edges on whole tiles, so that a pan builds the tails of points at rest again once for each tile. Trails with heights
 * (`zs`, the lowest and the highest) are in the view where the corners of the screen are at these heights, and not on the
 * ground: the trail of a plane that the camera follows is kilometers from the ground in the view.
 */
function inView(tr: Transform, zs?: [number, number]): Box {
    const n = 2 ** Math.max(0, Math.floor(tr.zoom));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const ground = tr.groundRange;
    // (With 3D terrain the heights can be above the ground, so the box goes from the lowest ground to `zs` above the highest.)
    if (zs && ground) zs = [Math.min(ground[0], zs[0]), ground[1] + Math.max(0, zs[1])];
    if (tr.globeness) for (const h of zs ?? [undefined]) { const [w, s, e, north] = tr.globe!.bounds(tr, undefined, h); x0 = Math.min(x0, mercX(w)); x1 = Math.max(x1, mercX(e)); y0 = Math.min(y0, mercY(north)); y1 = Math.max(y1, mercY(s)); }
    else {
        if (zs) tr.groundRange = zs;
        for (const [x, y] of tr.footprints().flat()) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        tr.groundRange = ground;
    }
    x0 = Math.floor(x0 * n) - 1; y0 = Math.floor(y0 * n) - 1; x1 = Math.ceil(x1 * n) + 1; y1 = Math.ceil(y1 * n) + 1;
    return {x0, y0, x1, y1, key: `${x0} ${y0} ${x1} ${y1}`, n};
}

/**
 * Cuts a line (x, y pairs in world units of the map's projection) at the zoom `z` into parts for `upload`. A vertex of a line is an
 * int16 in halves of a tile unit, so a part reaches two tiles each way from the corner of its tile: the line is cut in the
 * middle of a segment where it leaves that frame, and a segment longer than a tile gets vertices on its way. A segment longer
 * than `LONG` tiles is drawn only in `box` (in the copy of the world that is nearest to it), so that its vertices do not grow
 * with the zoom, and the line has at most `max` vertices. `capA` and `capB` give the cap of the layer to the start and the end
 * of the line, and `d0` is the distance of its dashes at the start. With `hs`, the height of each point of `line`, each part
 * gets the heights of its points (`Cut.h`). Returns the number of vertices and whether `box` cut a segment.
 */
function cut(f: Feature, line: number[], z: number, capA: boolean, capB: boolean, d0: number, out: Cut[], box: Box, max: number, hs?: number[]): [number, boolean] {
    const n = 2 ** z;
    let part: Cut | undefined, d = d0, px = 0, py = 0, ph = 0, lx = 0, ly = 0, lh = 0, count = 0, clipped = false, cap = capA;
    const add = (x: number, y: number, h: number) => {
        if (part) {
            if (Math.abs(x - part.x) > 1.4 || Math.abs(y - part.y) > 1.4) {
                // (The middle of the segment is in this part, because a segment is at most a tile long.)
                const mx = (px + x) / 2, my = (py + y) / 2, mh = (ph + h) / 2;
                d += Math.hypot(mx - px, my - py) * EXTENT;
                part.c.push(mx - part.x, my - part.y); part.h?.push(mh);
                out.push(part = {f, x: Math.floor(mx), y: Math.floor(my), c: [], d, a: false, b: false, h: hs && []});
                part.c.push(mx - part.x, my - part.y); part.h?.push(mh);
                px = mx; py = my; ph = mh;
            }
            d += Math.hypot(x - px, y - py) * EXTENT;
        } else out.push(part = {f, x: Math.floor(x), y: Math.floor(y), c: [], d, a: cap, b: false, h: hs && []});
        part.c.push(x - part.x, y - part.y); part.h?.push(h); px = x; py = y; ph = h; count++;
    };
    // (The line goes on out of `box` with no vertices, and the part after it starts with a butt end.)
    const skip = (x: number, y: number, h: number) => { d += Math.hypot(x - px, y - py) * EXTENT; px = x; py = y; ph = h; part = undefined; cap = false; };
    for (let i = 0; i < line.length && count < max; i += 2) {
        const x = line[i] * n, y = line[i + 1] * n, h = hs?.[i >> 1] ?? 0, len = Math.hypot(x - lx, y - ly);
        if (!i) { add(x, y, h); lx = x; ly = y; lh = h; continue; }
        let t0 = 0, t1 = 1;
        if (len > LONG) {
            // (Liang-Barsky.)
            const s = n * Math.round(((lx + x) / 2 - (box.x0 + box.x1) / 2) / n), dx = x - lx, dy = y - ly;
            const edges = [-dx, lx - box.x0 - s, dx, box.x1 + s - lx, -dy, ly - box.y0, dy, box.y1 - ly];
            for (let k = 0; k < 8; k += 2) {
                const e = edges[k], q = edges[k + 1];
                if (!e) { if (q < 0) t1 = -1; }
                else if (e < 0) t0 = Math.max(t0, q / e); else t1 = Math.min(t1, q / e);
            }
            if (t0 > 0 || t1 < 1) clipped = true;
        }
        if (t1 > t0) {
            const sx = lx + (x - lx) * t0, sy = ly + (y - ly) * t0, sh = lh + (h - lh) * t0, ex = lx + (x - lx) * t1, ey = ly + (y - ly) * t1, eh = lh + (h - lh) * t1, steps = Math.ceil(len * (t1 - t0)) || 1;
            if (!part || t0 > 0) { skip(sx, sy, sh); add(sx, sy, sh); }
            for (let k = 1; k <= steps && count < max; k++) add(sx + (ex - sx) * k / steps, sy + (ey - sy) * k / steps, sh + (eh - sh) * k / steps);
        }
        if (t1 < 1) skip(x, y, h);
        lx = x; ly = y; lh = h;
    }
    if (part) part.b = capB;
    return [count, clipped];
}

/**
 * Whether a tile of tails that was built from `was` still shows the parts `now`: no point has moved more than a quarter of a
 * pixel on the screen since. On a map that is zoomed out most gliding points move less than that in a frame (#5119).
 */
function stays(was: Cut[], now: Cut[], z: number, tr: Transform): boolean {
    return was.length === now.length && now.every((c, i) => {
        const o = was[i];
        if (o.f !== c.f || o.a !== c.a || o.b !== c.b || o.c.length !== c.c.length) return false;
        // (The pixels of a tile at the point of the part that is nearest to the camera.)
        const id = {z, x: c.x, y: c.y, w: Math.round(tr.mx - (c.x + 0.5) / 2 ** z), key: ''};
        let depth = Infinity;
        for (let k = 0; k < c.c.length; k += 2) depth = Math.min(depth, tr.projectTile(id, c.c[k] * EXTENT, c.c[k + 1] * EXTENT, c.h?.[k >> 1])[2]);
        if (!(depth > 0)) return false;
        // (A point where the line goes on in another part is at the same place, so that the two parts meet with no gap.)
        const px = tr.worldSize / 2 ** z * tr.cameraDistance / depth, near = 0.25 / px;
        return Math.abs(o.d - c.d) <= near * EXTENT && c.c.every((v, k) => Math.abs(v - o.c[k]) <= (k < 2 && !c.a || k >= c.c.length - 2 && !c.b ? 0 : near)) && (!c.h || c.h.every((h, k) => Math.abs(h - o.h![k]) * tr.pixelsPerMetre * tr.cameraDistance / depth <= 0.25));
    });
}

/**
 * Builds the parts of `cut` for the line layers of the source, one tile for the parts in the frame of each tile, and adds
 * the tiles to `out`. Returns the number of vertices built. `old`: the tiles of the last frame, of which those that still show
 * their parts go to `out` and are not built (see `stays`; with no `tr`, none).
 */
function upload(this: any, source: string, z: number, cuts: Cut[], out: Piece[], old?: Piece[], tr?: Transform): number {
    const layers = (this.layers as CompiledLayer[]).filter(l => l.source === source && l.type === 'line'), frames = new Map<string, Cut[]>();
    let count = 0;
    for (const c of cuts) { const k = c.x + ' ' + c.y, list = frames.get(k); if (list) list.push(c); else frames.set(k, [c]); }
    const kept = new Map(tr && old?.map(p => [p.x + ' ' + p.y, p]));
    for (const [k, list] of frames) {
        const was = kept.get(k);
        if (was && stays(was.of!, list, z, tr!)) { out.push(was); old!.splice(old!.indexOf(was), 1); continue; }
        for (const c of list) count += c.c.length / 2;
        const ir = buildTile({[GEOJSON_LAYER]: {features: list.map(c => ({...c.f as any, heights: c.h, geometry(extent: number, xy: number[], ends: number[]) { for (const v of c.c) xy.push(v * extent); ends.push(xy.length / 2); return 1; }}))}}, z, layers, false);
        // (The ends of each feature that the batch of a layer has, in the order of the features that its filter keeps. A batch
        // of another image of `line-pattern` has some of them, so its parts meet with butt ends and start their dashes at 0.)
        for (const id in ir.layers) ir.layers[id].trail = list.flatMap(c => [0, 1, 0]);
        for (const L of layers) { const b = ir.layers[L.id]; if (b) b.trail = list.filter(c => !L.filter || L.filter({zoom: z, f: c.f})).flatMap(c => [c.d, +!c.a, +!c.b]); }
        const b = [Infinity, Infinity, -Infinity, -Infinity];
        for (const c of list) for (let i = 0; i < c.c.length; i += 2) { const x = c.x + c.c[i], y = c.y + c.c[i + 1]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
        out.push({z, x: list[0].x, y: list[0].y, tile: this.renderer.createTile(toGL(ir).tile), b, of: old && list});
    }
    return count;
}

/**
 * A line of positions in Mercator (x, y pairs) in the world of the projection `P`, in which a projection of `addProjection`
 * draws its tiles, as `drawLive` places the point (#4453). Straight segments in that world, as in the tiles of a GeoJSON source.
 */
function inWorld(line: number[], P: Proj): number[] {
    if (P.name === 'mercator') return line;
    const out: number[] = [];
    for (let i = 0; i < line.length; i += 2) { const lng = lngFromMerc(line[i]), lat = latFromMerc(line[i + 1]); out.push(P.x(lng, lat), P.y(lng, lat)); }
    return out;
}

/**
 * The line of the block `B` of a trail in the world of the projection `P`, simplified for the zoom `z` when the block is finished
 * (see "The trail of a live point" in docs/reference/description.md), and the height of each of its points.
 */
function blockLine(t: Trail, B: Block, z: number, P: Proj, raised?: boolean): [number[], number[]] {
    const xy = t.xy, at = (q: number) => (q - t.s) * 2, line: number[] = [], hs: number[] = [];
    const mid = (q: number) => { line.push((xy[at(q)] + xy[at(q + 1)]) / 2, (xy[at(q) + 1] + xy[at(q + 1) + 1]) / 2); hs.push((t.z[q - t.s] + t.z[q + 1 - t.s]) / 2); };
    if (B.a > t.s) mid(B.a - 1);
    for (let q = B.a; q <= B.b; q++) { line.push(xy[at(q)], xy[at(q) + 1]); hs.push(t.z[q - t.s]); }
    mid(B.b);
    const w = inWorld(line, P);
    // (A trail with heights keeps every position, as a line of a GeoJSON source with `heightMode` does: the simplification
    // measures the line on the ground and would drop a climb that goes straight on, #4694.)
    if (!B.done || z >= 18 || raised) return [w, hs];
    // (A vertex that moves the line by less than 0.375 px of a tile 512 px wide at this zoom is left out, as in a GeoJSON source.)
    if (B.ip !== P) { B.imp = importance(w); B.ip = P; }
    const imp = B.imp!, tol = (0.375 / 512 / 2 ** z) ** 2;
    return [w.filter((_, i) => imp[i >> 1] > tol), hs.filter((_, i) => imp[i] > tol)];
}

/** The box `b` with `k` times its size more on each side, and whether the box `a` is in the box `b` (of any two zooms). */
const grow = (b: Box, k: number): Box => { const w = (b.x1 - b.x0) * k, h = (b.y1 - b.y0) * k; return {...b, x0: b.x0 - w, y0: b.y0 - h, x1: b.x1 + w, y1: b.y1 + h}; };
const inside = (a: Box, b: Box) => a.x0 / a.n >= b.x0 / b.n && a.x1 / a.n <= b.x1 / b.n && a.y0 / a.n >= b.y0 / b.n && a.y1 / a.n <= b.y1 / b.n;

/** Whether the line layers of a source draw the heights of its trails (a source with `heightMode`, #4694). */
const raisedTrails = (layers: CompiledLayer[], source: string) => layers.some(l => l.source === source && l.type === 'line' && l.raised);

/**
 * Builds the blocks of a sheet at the zoom `z`, in the part of the world `part` (tiles of that zoom): a new position builds
 * the newest block of each trail again, and most of these are out of the view of a map that is zoomed in (#5117). With
 * `_tileReport`, each build sends the number of its vertices (`trail`), for the tests.
 */
function build(this: any, source: string, sh: Sheet, z: number, box: Box, P: Proj, part: Box) {
    free.call(this, sh.pieces);
    const all: Cut[] = [], raised = raisedTrails(this.layers, source);
    let clipped = false;
    for (const B of sh.blocks) {
        B.n = 0;
        if (B.a > B.b) continue;
        const t = B.t, [line, hs] = blockLine(t, B, z, P, raised);
        let used = 0;
        for (const o of t.blocks) used += o.n ?? 0;
        if (!B.done) { B.len = 0; for (let i = 2; i < line.length; i += 2) B.len += Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]); }
        const [count, cutByBox] = cut(t.f, line, z, B.a === t.s, false, 0, all, box, MAX_TRAIL - used, raised ? hs : undefined);
        B.n = count;
        clipped ||= cutByBox;
        if (B.b >= (t.end ?? -1)) { t.end = B.b; t.len = B.done ? 0 : B.len; }
    }
    // (A part reaches two tiles from its corner. The copy of the world is the one that is nearest to the view, as in `place`.)
    const mid = (part.x0 + part.x1) / 2, cuts = all.filter(c => { const x = c.x - part.n * Math.round((c.x + 0.5 - mid) / part.n); return x > part.x0 - 2 && x < part.x1 + 2 && c.y > part.y0 - 2 && c.y < part.y1 + 2; });
    sh.part = cuts.length < all.length ? part : undefined;
    sh.pieces = [];
    const built = upload.call(this, source, z, cuts, sh.pieces);
    sh.changed = false; sh.z = z; sh.P = P; sh.layers = this.layers; sh.box = clipped ? box : undefined;
    if (this.tap) this.emit({type: 'tile', key: source + '|trail', kind: 'trail', t: performance.now(), n: built});
}

/**
 * The render items of the pieces of a trail in a frame: the copy of the world that is nearest to the center of the map, as for the
 * points. `boxes` gets the box of each item in world units of that copy, the number of tiles of its zoom and the key of its
 * build in the pictures of 3D terrain (`key`, or the number of the tile of the GPU; see `drape`).
 */
function place(pieces: Piece[], tr: Transform, view: Box, out: RenderItem<GLTile>[], boxes: number[][], key?: number) {
    const m = 2 ** Math.max(0, Math.floor(tr.zoom));
    for (const p of pieces) {
        const n = 2 ** p.z, id = {z: p.z, x: p.x, y: p.y, w: Math.round(tr.mx - (p.x + 0.5) / n), key: ''};
        // (A piece out of the view is not drawn, #4589.)
        if (id.w + p.b[2] / n < view.x0 / m || id.w + p.b[0] / n > view.x1 / m || p.b[3] / n < view.y0 / m || p.b[1] / n > view.y1 / m) continue;
        out.push({id, matrix: tr.tileMatrix(id), matrix4: tr.tileMatrix4(id), scale: tr.worldSize / n / EXTENT, clip: [-1e9, -1e9, 1e9, 1e9], tile: p.tile});
        boxes.push([id.w + p.b[0] / n, p.b[1] / n, id.w + p.b[2] / n, p.b[3] / n, n, key ?? p.tile.uid!]);
    }
}

/** The greatest line-translate in pixels of a layer of the source at the zoom `zt`: a trail with it reaches that far beyond its points. */
function translated(this: any, source: string, zt: number): number {
    let r = 0;
    for (const l of this.layers as CompiledLayer[]) {
        const t = l.source === source && l.type === 'line' && l.visible && zt >= l.minzoom && zt < l.maxzoom ? l.p.translate.eval(zt) : 0;
        if (Array.isArray(t)) r = Math.max(r, Math.hypot(t[0], t[1]));
    }
    return r;
}

/**
 * 3D terrain (#4451): the pieces of the trails of a live source replace the tiles of the source in the picture of each ground
 * tile, as the line of a tile is draped on the ground, so that the trail lies on the terrain under the point. A ground tile
 * takes the pieces whose box (`boxes`, see `place`), with a margin of a quarter of a tile of their zoom for the width of the
 * line, reaches into it, and its picture is made again when the key of one of them changes. So a gliding point makes again
 * the pictures under its tail, and not those of the whole trail, and at most each `TAIL_DRAPE` ms (see `trailFrame`). The
 * items of a ground tile are shared with the cache of `groundSources`, so it gets a copy. A layer of the source with
 * line-translate moves its line by `moved` pixels at most (see `translated`), so the margin grows by that much (#4496).
 */
function drape(source: string, lines: RenderItem<GLTile>[], boxes: number[][], ground: TerrainTile[], moved: number) {
    for (const g of ground) {
        const n = 2 ** g.id.z, x0 = g.id.w + g.id.x / n, y0 = g.id.y / n, x1 = x0 + 1 / n, y1 = y0 + 1 / n, list: RenderItem<GLTile>[] = [];
        let signature = '|' + source;
        for (let k = 0; k < lines.length; k++) {
            const it = lines[k], [bx0, by0, bx1, by1, m, key] = boxes[k], r = 0.25 / m + moved / 512 / m;
            if (bx0 - r > x1 || bx1 + r < x0 || by0 - r > y1 || by1 + r < y0) continue;
            // (The view of the picture is in the world of wrap 0, see `groundSources`.)
            const id = {...it.id, w: it.id.w - g.id.w};
            list.push({id, matrix: g.view.tileMatrix(id), matrix4: g.view.tileMatrix4(id), scale: g.view.tileScale(id.z), clip: it.clip, tile: it.tile});
            signature += ',' + key;
        }
        g.items = new Map(g.items).set(source, list);
        // (A translated layer draws the items of `around` in the picture, so that a piece next to the tile moves into it, see `drawLayers`.)
        if (moved) g.around = new Map(g.around).set(source, list);
        g.signature += signature;
    }
}

/**
 * The render items of the trails of a live source in a frame (`points`, where they are drawn: `at`; `moving`: one of them
 * glides). A group whose style changed is built at the zoom of the frame before the frame is drawn. A group with new blocks
 * or of another zoom is drawn as it is, and is built at the zoom of the frame while the builds of the frame take less than
 * 4 ms, so that a new zoom level or new positions of many points do not build in one frame: then it returns true, for the
 * next frame. The tails, the lines from the end of the drawn blocks of each point to `at`, are built together in each frame
 * that changes one of them, for the points in the view (see `inView`), and only the pieces in the view are drawn.
 */
function trailFrame(this: any, source: string, S: Trails, points: Map<string | number, LiveState>, at: LiveAt[], moving: boolean, tr: Transform, out: RenderItem<GLTile>[], boxes: number[][]): boolean {
    const zs = raisedTrails(this.layers, source) ? S.zs : undefined;
    const z = Math.max(0, Math.floor(tr.zoom)), box = viewBox(tr, z, zs?.[0]), until = performance.now() + 4, P = tr.proj;
    const view = inView(tr, zs), groups = S.groups, ng = groups.length, start = (S.next ?? 0) % (ng || 1);
    // (A long segment that ends at the edge of the box of its build waits for the budget too, while that box reaches half the
    // size of the view beyond the center. A camera that follows a plane at zoom 18 leaves its box every few seconds, and the
    // trails of 220 planes then took 90 to 150 ms in one frame.)
    const half = (box.x1 - box.x0) / 6 / box.n, holds = (b: Box) => tr.mx - half >= b.x0 / b.n && tr.mx + half <= b.x1 / b.n && tr.my - half >= b.y0 / b.n && tr.my + half <= b.y1 / b.n;
    // (A sheet has the trails in the view and half its size around it, and is built again when a quarter of its size is left.)
    const part = grow(view, 0.5), soon = grow(view, 0.25);
    const urgent = (sh: Sheet) => sh.layers !== this.layers || sh.P !== P || !!sh.box && !holds(sh.box) || !!sh.part && !inside(view, sh.part), due = (sh: Sheet) => sh.changed || sh.z !== z || !!sh.box && sh.box.key !== box.key || !!sh.part && !inside(soon, sh.part) || urgent(sh);
    let later = false;
    // (The sheets of a group are built in the same frame, so that the line of each point ends at one place, `Trail.end`.
    // A group whose style changed is built at once. The others wait for the budget, and the groups take turns: a frame
    // starts at the first group that the frame before left, so that new positions each second for hundreds of points do not
    // build every group in one frame (#4590), and a group waits no longer than the others.)
    // (A sheet of the past positions of new trails that was never built, #4587, waits for the budget on its own, the newest
    // first: so a long history is built over several frames from the point back, and the line of each point has no gap.)
    const old = (G: Group, sh: Sheet) => sh !== G.hot && sh.z == null && [...sh.blocks].every(B => B.h);
    const wait = (i: number) => { if (!later) S.next = (start + i) % ng; later = true; };
    for (let i = 0; i < ng; i++) {
        const G = groups[(start + i) % ng], sheets = [G.hot, ...G.cold].filter(due), rest = sheets.filter(sh => !old(G, sh));
        if (rest.length) {
            if (!rest.some(urgent) && performance.now() >= until) { wait(i); continue; }
            for (const sh of rest) build.call(this, source, sh, z, box, P, part);
            // (The tails start where the new lines end.)
            S.v++;
        }
        for (const sh of sheets.filter(sh => old(G, sh)).reverse()) {
            if (performance.now() >= until) { wait(i); break; }
            build.call(this, source, sh, z, box, P, part);
        }
    }
    for (const G of groups) for (const sh of [G.hot, ...G.cold]) place(sh.pieces, tr, view, out, boxes);
    const T = S.tail, trails: Map<string | number, Trail> = this.trails.get(source), key = box.key + '|' + view.key;
    if (moving || T.moved || T.v !== S.v || T.z !== z || T.P !== P || T.layers !== this.layers || T.cutTo && T.cutTo !== key) {
        const cuts: Cut[] = [], old = T.pieces;
        let k = 0, clipped = false;
        const n = 2 ** z, bx = (view.x0 + view.x1) / 2, raised = raisedTrails(this.layers, source);
        for (const p of points.values()) {
            const t = trails.get(p.id), here = at[k++], xy = t?.xy ?? [], count = xy.length / 2, l = count - 1;
            if (!count) continue;
            // (The tail starts where the drawn line of the blocks ends, at the middle of the segment after the position `end`, and
            // continues its dashes. A block that waits for its build leaves more of the line to the tail.)
            const e = t!.end ?? -1, from = Math.max(e + 1, t!.s), tail = e >= t!.s ? [(xy[(e - t!.s) * 2] + xy[(e - t!.s) * 2 + 2]) / 2, (xy[(e - t!.s) * 2 + 1] + xy[(e - t!.s) * 2 + 3]) / 2] : [];
            const zs = t!.z, hs = e >= t!.s ? [(zs[e - t!.s] + zs[e - t!.s + 1]) / 2] : [];
            for (let q = from; q <= l + t!.s; q++) { tail.push(xy[(q - t!.s) * 2], xy[(q - t!.s) * 2 + 1]); hs.push(zs[q - t!.s]); }
            hs.push(here.z);
            const line = inWorld([...tail, here.x, here.y], P);
            // (A tail out of `view`, in the copy of the world that is nearest to it, is not built: with hundreds of points, the
            // tails out of view were most of the time of a frame, #4589.)
            let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
            for (let i = 0; i < line.length; i += 2) { const x = line[i] * n, y = line[i + 1] * n; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
            const s = n * Math.round(((x0 + x1) / 2 - bx) / n);
            if (x1 - s < view.x0 || x0 - s > view.x1 || y1 < view.y0 || y0 > view.y1) { clipped = true; continue; }
            clipped = cut(t!.f, line, z, e < t!.s, true, e >= t!.s ? (t!.len ?? 0) * 2 ** z * EXTENT : 0, cuts, box, MAX_TRAIL, raised ? hs : undefined)[1] || clipped;
        }
        T.pieces = [];
        // (At rest, and for a new zoom level, projection or style, each tail is built at its place.)
        const built = upload.call(this, source, z, cuts, T.pieces, old, moving && T.z === z && T.P === P && T.layers === this.layers ? tr : undefined);
        free.call(this, old);
        T.v = S.v; T.z = z; T.P = P; T.layers = this.layers; T.cutTo = clipped ? key : undefined; T.moved = moving;
        // (With 3D terrain, each new key of the tails makes the pictures of the ground under them again, see `drape`. While a point
        // glides, a new key comes at most each `TAIL_DRAPE` ms: a picture in each frame was more than WebGL in software could draw.)
        const now = performance.now();
        if (!moving || now - T.at! >= TAIL_DRAPE || !T.dv) { T.dv = (T.dv ?? 0) + 1; T.at = now; }
        if (this.tap) this.emit({type: 'tile', key: source + '|trail', kind: 'tail', t: performance.now(), n: built});
    }
    place(T.pieces, tr, view, out, boxes, -T.dv!);
    return later;
}
