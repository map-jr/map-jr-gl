/**
 * What only the main entry asks of its map (host.ts): the loops of `animations`, a marker or a popup on a live point, and a change
 * of `padding` or `centerElevation` during a move. The compat entry does not load this file (#2861).
 *
 * The functions run with a map as `this`: the build shortens the name of a private member only where each use of it is `this.name`.
 */
import {toLngLat, type LngLatLike} from '../geo/geo.ts';
import type {LayerAnimation} from '../style/style.ts';

/** The paint loops of `animations` (#1870), instead of the ones before. */
export function animate(this: any, list: LayerAnimation[]) {
    this.animations = list;
    this.uncoverSoon();
    if (list.length && !this.viewWatch && typeof IntersectionObserver != 'undefined') {
        this.viewWatch = new IntersectionObserver(e => { const out = !e[e.length - 1].isIntersecting; if (out !== this.outOfView && this.animations) { this.outOfView = out; this.sendAnimations(); } });
        this.viewWatch.observe(this.container);
        this.motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
        this.motion?.addEventListener('change', () => { if (this.animations && !this.removed) this.sendAnimations(); });
    }
    this.sendAnimations();
}

/**
 * The data of a live source with each past trail cut to `trail` positions (#4361), before the structured clone of the command and
 * before the copy that a repost keeps (#4604): the engine reads only the last `trail` entries, and a feature of a source without
 * `live.trail` keeps an empty "trail", which the engine warns about.
 */
export function cutTrails(data: any, trail?: number): unknown {
    const keep = Math.max(0, Math.floor(+trail!) || 0), cut = (f: any) => Array.isArray(f?.trail) && f.trail.length > keep ? {...f, trail: keep ? f.trail.slice(-keep) : []} : f;
    return data && typeof data == 'object' ? data.type === 'FeatureCollection' && Array.isArray(data.features) ? {...data, features: data.features.map(cut)} : cut(data) : data;
}

/** Where the last data of a live source puts the point `id`, `[lng, lat]`, or `undefined`. */
export function livePlace(this: any, source: string, id: string | number): [number, number] | undefined {
    type F = {type?: string; id?: unknown; features?: F[]; geometry?: {coordinates?: unknown}};
    const data = this.livePoints[source]?.data as F | undefined;
    const at = (data?.type === 'FeatureCollection' ? data.features ?? [] : [data]).find(f => f?.id === id)?.geometry?.coordinates;
    return Array.isArray(at) && Number.isFinite(+at[0]) && Number.isFinite(+at[1]) ? [+at[0], +at[1]] : undefined;
}

/** Calls `fn` with the place of a live point in each frame that moves it, and with `null` while the data does not have it (#5352). The result stops that. */
export function pin(this: any, source: string, id: string | number, fn: (at: [number, number] | null) => void) {
    const pin = {source, id, fn};
    this.pins.add(pin); this.sendPins();
    return () => { if (this.pins.delete(pin) && !this.removed) this.sendPins(); };
}

/** Runs `f`, whose `jumpTo` or `setCenterElevation` keeps a movement that runs (#5339). */
export function during(this: any, f: () => void) {
    if (this.moving || this.eased) this.onward = goOn;
    try { f(); } finally { this.onward = undefined; }
}

function goOn(this: any, o: {padding?: [number, number, number, number]; elevation?: number | null}) {
    const e = this.eased;
    if (o.padding) this.inset = o.padding;
    const {center, zoom}: {center?: LngLatLike; zoom?: number} = o.padding && e?.view?.() || {}, to = {...o, ...center && {center: toLngLat(center)}, ...zoom !== undefined && {zoom}};
    this.post({type: 'jump', ...to, on: true});
    // (A restart of the engine runs the ease again. It sends the height on its own, see `resend`.)
    if (e) e.c = {...e.c, ...to, elevation: undefined};
    // (A drag, a glide or a wheel zoom has the padding at once; the reports of a move bring it.)
    else { if (o.padding) this.tr.padding = o.padding; this.jumped = this.seq; this.held = null; }
    return this;
}
