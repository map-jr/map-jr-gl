// The code of the map that a map needs only after it is ready: a file that the page fetches after the first `idle` of
// a map, or at the first call that needs it (`later` of src/page/map.ts; #3971). Each method here is the body of a
// method of `Map` of the same name without `Now`, which calls it through `later`. The class is never made: its methods
// run with a map as `this`, and they can read what `Map` keeps `protected`.
import {Map, deref, equal, isOptions, type PointLike, type FeatureOptions, type FeaturePlace, type RenderedFeature, type SourceOptions, type StyleChange} from './map.ts';
import {prefetchParts} from './loader.ts';
import {toLngLat, type LngLatLike} from '../geo/geo.ts';
import type {QueriedFeature} from '../tiles/query.ts';

/** True in the development build (`dist/*.dev.js`). Code behind it is not in the production build. */
declare const __DEV__: boolean;

export class Later extends Map {
    /**
     * Starts the engine again on a new canvas, with the camera, style, images, markers and state that the map has now.
     * This is how the map recovers when the browser takes the WebGL context away, which phones do to save memory.
     */
    async restartNow(main?: boolean, quiet?: boolean) {
        if (this.restarting || this.removed) return;
        this.restarting = this.restarted = true;
        if (!quiet) this.retried = true;
        this.movingToMain = !!quiet;
        if (__DEV__) this.note('restart()', {main: !!main, quiet: !!quiet, renderer: this.renderer});
        this.watchTurn++;
        if (!quiet) this.fire('webglcontextlost');
        // (A move for a custom layer keeps the queries that the old engine has not answered: the new engine answers them
        // when it has the style and the images, as MapLibre GL JS, which has no move, answers them; #1998.)
        const asked = quiet ? [...this.pending.values()] : [];
        if (!quiet) this.drop('lost its WebGL context. Ask again');
        try {
            // (An engine on the main thread does not end with a worker. It must stop: it can still have a context when
            // the restart is for an engine that reported no frame.)
            if (this.ready) this.send({type: 'destroy'});
            for (const fn of this.inputCleanup.splice(0)) fn();
            this.observer?.disconnect();
            for (const w of this.workers.splice(0)) w.terminate();
            this.tilePool?.release();
            this.tilePool = undefined; // (a `remove` during the start below must not give the same workers back again)
            this.ready = false; this.queue = []; this.tilesLoaded = false; this.seq = 0; this.buffer = undefined; this.jumped = 0; this.beganAt = 0; this.turned = this.reported = 0;
            this.loadedSources.clear(); // (the new engine has no tiles)
            const fresh = this.canvas.cloneNode() as HTMLCanvasElement, tr = this.tr;
            this.canvas.replaceWith(fresh);
            this.canvas = fresh;
            this.options = {...this.options, style: this.rawStyle, center: [tr.lng, tr.lat], zoom: tr.zoom, bearing: tr.bearing, pitch: tr.pitch, roll: tr.roll, ...(main && {renderer: 'main' as const})};
            await this.start();
            this.resend();
            // The engine got the style without what `restyle` adds: the number of each source (without it the page does not
            // accept the report that a source is loaded), the layers that the page has hidden, and the global state.
            this.restyle(true);
            this.atRest = this.eased ? undefined : this.seq;
            this.resumeEase();
            this.templates.clear(); // (as after a fall back; #882)
            for (const [name, [source, options]] of this.imageInputs) await this.putImage(name, source, options);
            for (const p of asked) if (p.sent && [...this.pending.values()].includes(p)) this.post(p.sent);
            if (!quiet) this.contextRestored();
            if (__DEV__) this.note('restart() ended', {renderer: this.renderer, drew: this.drew});
        } catch (error) { if (__DEV__) this.note('restart() failed', String(error)); if (quiet) this.drop('could not move to the main thread'); this.fire('error', {error}); } finally { this.restarting = false; }
    }

    /**
     * The engine has no WebGL context: the browser says so, or (`silent`) the engine did not draw in the time that
     * `watch` gave it. An engine that drew before starts again in the same way. An engine in a worker that loses the
     * context before its first frame, or within 10 seconds of the loss before, or that did not draw in its time, would
     * fail again: the engine then starts on the main thread. An engine on the main thread that was started again
     * already and fails before its first frame, or does not draw in its time, is an error.
     */
    lostNow(silent?: boolean) {
        if (__DEV__) this.note('contextLost()', {silent: !!silent, removed: this.removed, restarting: this.restarting, retried: this.retried, renderer: this.renderer, drew: this.drew, sinceLastLoss: Date.now() - this.lostAt});
        if (this.removed) return;
        // (The new engine lost its context while `restart` still waits, for the images for example.)
        if (this.restarting) return void setTimeout(() => this.contextLost(silent), 1000);
        const worker = this.renderer === 'worker', now = Date.now(), drew = this.drew && !silent, toMain = worker && (!drew || now - this.lostAt < 10000);
        this.lostAt = now;
        if (__DEV__) this.note('decision', drew || worker || !this.retried ? toMain ? 'restart on the main thread' : 'restart with the same renderer' : 'error, no restart');
        if (drew || worker || !this.retried) {
            if (toMain && !this.partFailed) this.fellBack(silent ? 'the worker did not draw or answer within 5 seconds' : 'the WebGL context was lost');
            this.partFailed = false;
            this.restart(toMain);
        } else {
            this.watchTurn++;
            this.fire('error', {error: new Error('[map-jr-gl] E110 The WebGL context was lost again. Call remove() and create the map again later.')});
        }
    }

    /** `setStyle` with a style after the first: `loading` is the style that `loadStyle` reads, and `turn` the number of the call. */
    async setStyleNow(style: unknown, turn: number, loading: Promise<any>, options?: {transformStyle?: StyleChange, diff?: boolean}) {
        // (A style that cannot be loaded is an `error` event, as a failure of the first style is. The map keeps its style.)
        let next: any;
        try { next = await loading; } catch (error) { if (turn === this.styleTurn) { this.styleLoading = false; this.styleFailed = true; this.fire('error', {error}); this.post({type: 'repaint'}); } return; }
        // (A style that was asked for later has replaced this one, or the map was removed.)
        if (turn !== this.styleTurn || this.removed) return;
        // (An `idle` of the engine was dropped while the style loaded, and a style that changes nothing below sends no command: a repaint brings `idle` again.)
        this.styleLoading = false; this.post({type: 'repaint'});
        this.styleBase = typeof style === 'string' ? new URL(style, location.href).href : location.href;
        // (The style before is a copy whose `sources` is an ordinary object, as MapLibre GL JS gives a copy: the map keeps
        // its sources in an object without a prototype, see `deref`.)
        next = deref(options?.transformStyle?.({...this.rawStyle, sources: {...this.rawStyle.sources}}, next) ?? next);
        // (With `diff`, as in MapLibre GL JS 6.17: a style that differs from this one only in the camera changes nothing
        // and fires no event. Any other style fires `style.load`.)
        const camera = {center: 0, zoom: 0, bearing: 0, pitch: 0, roll: 0};
        if (options?.diff && equal({...this.rawStyle, ...camera}, {...next, ...camera})) return;
        // (With `diff`, a source that is equal to the one before keeps its object, so that its data, or the failure of its
        // request, is not fetched again, as in MapLibre (#809).)
        if (options?.diff) for (const [id, src] of Object.entries<any>(next.sources ?? {})) { const old = this.rawStyle.sources?.[id]; if (old && equal(old, src)) next.sources[id] = old; }
        this.sourceFade = this.loadedFades(next, options?.diff ? this.rawStyle : undefined);
        this.rawStyle = next;
        // (The parts that the new style needs reach the tile workers before they get its sources, so that each does not fetch them itself: #1856.)
        if (this.tilePool) { prefetchParts(this.options, next, false); this.tilePool.parts(); }
        this.newStyle = true;
        this.instant = !options?.diff;
        this.restyle(true);
    }

    querySourceNow(sourceId: string, at?: FeaturePlace | LngLatLike | SourceOptions, o: SourceOptions = {}): Promise<QueriedFeature[]> {
        if (isOptions(at)) { o = at as SourceOptions; at = undefined; }
        const corners = Array.isArray(at) && typeof at[0] !== 'number' ? at as {x: number; y: number}[] : undefined;
        const place = at && !corners ? at as LngLatLike | {x: number; y: number} : undefined;
        if (place) {
            const [lng, lat] = 'x' in place ? this.tr.unproject(place.x, place.y) : toLngLat(place);
            return this.ask(id => ({...o, sources: [sourceId], type: 'query', id, lng, lat, radius: o.radius ?? 3}));
        }
        const sets = (o.sourceLayers ?? [undefined]).map(sourceLayer => ({layer: '', source: sourceId, sourceLayer, filter: o.filter, radius: 0}));
        const box: [number, number, number, number] = corners ? [corners[0].x, corners[0].y, corners[1].x, corners[1].y] : [0, 0, this.tr.width, this.tr.height];
        return this.ask<QueriedFeature[]>(id => ({type: 'queryRendered', id, box, sets, geometry: o.geometry}));
    }

    queryFeaturesNow(at?: FeaturePlace | LngLatLike | FeatureOptions, o: FeatureOptions = {}): Promise<RenderedFeature[]> {
        if (isOptions(at)) { o = at as FeatureOptions; at = undefined; }
        const corners = Array.isArray(at) && typeof at[0] !== 'number' ? at as {x: number; y: number}[] : undefined, r = o.radius ?? 3;
        const place = at && !corners ? at as LngLatLike | {x: number; y: number} : undefined;
        const p = place ? 'x' in place ? place : this.project(place) : undefined;
        return this.queryLayers(p ? [[p.x - r, p.y - r], [p.x + r, p.y + r]] : corners as [PointLike, PointLike] | undefined, {layers: o.layers, filter: o.filter});
    }
}
