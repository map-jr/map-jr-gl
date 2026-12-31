/**
 * `toBlob` with a width, a height or a pixel ratio (#5511): a second map of the same state draws the image. It is hidden, it has
 * the size of the image, and it goes when the image is taken, so the map on the page does not change. It shares the tile
 * workers and the answers in the cache of the browser. The file loads with the first call that gives a size.
 */
import type {Map, MapImageOptions} from './map.ts';
import {resend} from './engine-change.ts';

/** The images of a map are drawn one after the other, and at most two at once on the page: each needs a WebGL context and the memory of its canvas. */
const last = new WeakMap<Map, Promise<unknown>>(), turns: (() => void)[] = [];
let free = 2;
/** The maps that were told about their custom layers. */
const told = new WeakSet<Map>();
/** The time in seconds after which an image that is not complete rejects. */
const LIMIT = 60;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const late = (what: string) => new Error(`[map-jr-gl] E65511 toBlob(): the image is not complete after ${LIMIT} seconds, because ${what} is still loading. Look for its requests in the network panel of the browser, and call toBlob() again when they work.`);

// These functions run with a map as `this`: the build shortens the name of a private member only where each use of it is `this.name`.
/** The style, a change of it or the engine is on its way. */
function starting(this: any): boolean { return !this.removed && (!this.ready || this.styleLoading || this.restarting || this.restyled !== this.restyles); }
function drawing(this: any): boolean { return !this.removed && (this.restarting || !this.loaded()); }
function largest(this: any, ratio: number, width: number, height: number): number { return this.fitRatio(ratio, width, height); }
function image(this: any, name: string): [unknown, unknown] | undefined { return this.imageInputs.get(name); }
function put(this: any, name: string, [source, options]: [unknown, unknown]): Promise<unknown> { return this.putImage(name, source, options); }
/**
 * The class of the map in the library: the core, the compat entry (`forMapLibre` is true) or a map with plugins (false). A class of
 * the application that extends one of them can need other arguments, so it is not made again.
 */
function classOf(this: any): new (o: object) => any {
    const chain: any[] = [];
    for (let p = Object.getPrototypeOf(this); p && 'toBlob' in p; p = Object.getPrototypeOf(p)) chain.unshift(p);
    return chain[this.forMapLibre === undefined ? 0 : this.forMapLibre ? 1 : 2].constructor;
}
/** Asks the resolver of the map and then its listeners for an image, and waits for the one that they give. */
async function ask(this: any, name: string, later?: boolean) {
    if (this.imageInputs.has(name)) return;
    // (`map-jr:asked-again`: the map has asked for the same image since, and that question fires the event, #5868.)
    // (At most 10 s, as `load` and `idle` wait, #5928. A resolver that has not answered gives no event, as on the map on the page.)
    const answer = await Promise.race([this.imageResolver?.(name, later), sleep(10000).then(() => 'map-jr:asked-again')]);
    if (answer !== 'map-jr:asked-again' && !this.imageInputs.has(name) && !later && !this.removed) this.fire('styleimagemissing', {id: name});
    for (const end = performance.now() + (this.imageTurns.has(name) ? 5000 : this.listens?.('styleimagemissing') ? 2000 : 0); !this.removed && !this.imageInputs.has(name) && performance.now() < end;) await sleep(50);
}
/** A copy of the picture that each video and canvas source shows now. A video that has just started gets up to 5 seconds for its first one. */
async function pictures(this: any, sources: Record<string, any>) {
    const all: [string, ImageBitmap][] = [];
    await Promise.all(Object.keys(sources).filter(id => /^(video|canvas)$/.test(sources[id]?.type)).map(async id => {
        for (let n = 0; n < 100 && !this.removed; n++) {
            const s = this.videos && this.videos.source(id, sources[id]), from = s && (s.getVideo ?? s.getCanvas)(), picture = from && await createImageBitmap(from).catch(() => {});
            if (picture) return all.push([id, picture]);
            await sleep(50);
        }
    }));
    return all;
}
/** Gives a map that has not started yet what `_now` gave. `find` gets the images that it asks for by name. */
function give(this: any, [globalState, ...state]: ReturnType<Map['_now']>['set'], ratio: number, find: (name: string, later?: boolean) => Promise<unknown>, videos: [string, ImageBitmap][], job: (p: Promise<unknown>) => unknown) {
    Object.assign(this.globalState, globalState);
    [this.featureStates, this.livePoints, this.animations, this.fontsAdded, this.centreHeld, this.lods] = state;
    this.tooLarge = ratio; // (it does not warn, because the promise rejects)
    this.imageResolver = find;
    // (In place of the players: the map waits for its other sources, which it does not while a video plays.)
    const frame = () => { for (const [source, picture] of videos) job(createImageBitmap(picture).then(image => { if (!this.removed) this.post({type: 'frame', source, image}, [image]); })); };
    this.videos = {sync: frame, frame, playing: () => false};
    this.once('style.load', () => resend.call(this)); // (what a new engine gets through commands: the feature state, the live data and others)
    // (The first frame of a large image can take longer than the 5 seconds after which a map takes its worker for one that hangs.)
    const watch = this.watch;
    this.watch = (seconds: number) => watch.call(this, seconds && 60);
}

/** `view`: the camera at the call, or `undefined` when the map had no style yet. `now`: the state at the call, or `undefined` when a style was on its way. */
export async function shoot(map: Map, o: MapImageOptions, view?: any, now?: ReturnType<Map['_now']>): Promise<Blob> {
    if (typeof o == 'string') throw new Error(`[map-jr-gl] E45511 toBlob(): the arguments are one object. Write toBlob({type: '${o}', quality: 0.8}).`);
    const src = map as any;
    for (const field of ['width', 'height', 'pixelRatio'] as const) { const given = o[field]; if (given != null && !(given > 0 && given < Infinity)) throw new Error(`[map-jr-gl] E15511 toBlob(): "${field}" is ${given}. Pass a number above 0, or leave it out for that of the map.`); }
    for (const end = performance.now() + LIMIT * 1000; starting.call(src); await sleep(20)) if (performance.now() > end) throw late('the style');
    if (src.removed) return map.toBlob(); // (it rejects)
    const tr = view ?? src.tr, {lng, lat, zoom, bearing, pitch, roll, width: w, height: h, padding} = tr, width = Math.round(o.width ?? w), height = Math.round(o.height ?? h), ratio = o.pixelRatio ?? src.dpr;
    if (!width || !height) throw new Error(`[map-jr-gl] E55511 toBlob(): an image of ${width} × ${height} CSS pixels has no size. Pass a "width" and a "height" of at least 1. Without them, the image has the size of the map, which is 0 while its container is hidden.`);
    const large = (fits: number) => {
        const imageWidth = Math.round(width * ratio), imageHeight = Math.round(height * ratio), largestRatio = Math.floor(fits * 100) / 100;
        return new Error(`[map-jr-gl] E25511 toBlob(): an image of ${imageWidth} × ${imageHeight} pixels is larger than this device can draw. Pass a "pixelRatio" of at most ${largestRatio}, or a smaller "width" and "height".`);
    };
    const fits = largest.call(src, ratio, width, height);
    if (fits < ratio) throw large(fits);
    const {style: {center: _c, zoom: _z, bearing: _b, pitch: _p, roll: _r, ...style}, custom, base, set, moving, options} = now ?? map._now();
    if (custom && !told.has(map)) {
        told.add(map);
        console.warn('[map-jr-gl] E35511 toBlob(): an image with a "width", a "height" or a "pixelRatio" has no custom layers. Call toBlob() without them to have the custom layers in the image.');
    }
    const camera = {center: [lng, lat], zoom, bearing, pitch, roll, minZoom: tr.minZoom, maxZoom: tr.maxZoom, maxPitch: tr.maxPitch, renderWorldCopies: tr.worldCopies}, fov = tr.fov, constrain = tr.customConstrain;
    const [top, right, bottom, left] = width === w && height === h ? padding : [0, 0, 0, 0]; // (room for a panel on the page: another size has none)
    const transformRequest = src.transformRequest, [pics, at] = await Promise.all([pictures.call(src, style.sources), moving && Promise.race([moving, sleep(5000) as Promise<undefined>])]);
    // (The points and the animations stand where they were at the call.)
    const state = [...set] as any;
    if (at) {
        for (const id in state[2]) if (at.live[id]) state[2][id] = {data: at.live[id], glide: 0, trail: state[2][id].trail && Math.min(10000, state[2][id].trail + 1), at: Date.now()};
        state[3] = state[3]?.map((a: object, i: number) => ({...a, age: at.ages[i]}));
    }

    const draw = async () => {
        if (src.removed) return map.toBlob();
        // (In the view of the page but hidden: a browser can stop the frames of a canvas outside of it.)
        const el = document.createElement('div');
        el.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px;visibility:hidden;pointer-events:none;contain:strict;z-index:-1`;
        el.inert = true;
        document.body.append(el);
        let copy: any, fail!: (e: unknown) => void, seconds = 0;
        const failed = new Promise<never>((_, no) => { fail = no; });
        failed.catch(() => {});
        const gone = () => copy?.remove();
        const timer = setInterval(() => {
            if (++seconds < LIMIT) return;
            const waits = Object.entries(copy?._sourcesLoaded() ?? {}).filter(([, loaded]) => !loaded).map(([id]) => `"${id}"`).join(', ');
            fail(late(waits ? 'the source ' + waits : 'the map'));
        }, 1000);
        try {
            copy = new (classOf.call(src))({...options, ...camera, container: el, style, hash: false, bounds: undefined, maxBounds: undefined, startPadding: {top, right, bottom, left}, exactView: undefined, interactive: false, cooperativeGestures: false,
                attributionControl: false, maplibreLogo: false, loadingGrid: false, pixelRatio: ratio, renderer: src.renderer, transformRequest});
            copy.on('error', (e: any) => {
                // (No engine, or a context that was lost again: the image never comes. The app hears of any other error as of one of the map.)
                if (/\bE(110|20017|30017)\b/.test(e.error?.message)) fail(e.error); else if (!src.removed) src.fire('error', {error: e.error, ...e.sourceId && {sourceId: e.sourceId}});
            });
            map.once('remove', gone);
            const jobs = new Set<Promise<unknown>>(), job = (p: Promise<unknown>) => { const one: Promise<unknown> = p.catch(() => {}).finally(() => jobs.delete(one)); jobs.add(one); return one; };
            // (The images that the map asks for by name go through the map on the page, which has the resolver and the listeners of the app.)
            const given = new globalThis.Map<string, Promise<unknown>>();
            const find = async (name: string, later?: boolean) => {
                // (An image of the call is on its way, and the map on the page can have another one by now.)
                if (given.has(name)) return given.get(name);
                await ask.call(src, name, later);
                const input = image.call(src, name);
                if (input && !copy.removed) await put.call(copy, name, input);
            };
            // (The map starts after this task.)
            give.call(copy, state, ratio, (name, later) => job(find(name, later)), pics, job);
            // (The style is given as an object, and its relative URLs belong to the place that it came from.)
            Object.defineProperty(copy, 'styleBase', {get: () => base, set() {}});
            copy.tr.fov = fov; copy.tr.customConstrain = constrain;
            for (const [name, input] of state[7]) given.set(name, job(put.call(copy, name, input as [unknown, unknown])));
            const work = async () => {
                for (let n = 0; ; n++) {
                    while (!copy.removed && (jobs.size || drawing.call(copy))) await sleep(20);
                    if (copy.dpr < ratio) throw large(copy.dpr);
                    // (E10022: the engine lost its WebGL context and starts again.)
                    try { return await copy.toBlob({type: o.type, quality: o.quality}) as Blob; } catch (e) { if (n > 1 || copy.removed || !/\bE10022\b/.test((e as Error)?.message)) throw e; }
                }
            };
            const blob = await Promise.race([work(), failed]);
            if (copy.dpr < ratio) throw large(copy.dpr);
            return blob;
        } finally {
            // (The element goes first: nothing stays in the page when the end of the copy fails.)
            clearInterval(timer); map.off('remove', gone); el.remove();
            for (const [, picture] of pics) picture.close();
            if (copy && !copy.removed) copy.remove();
        }
    };
    const mine = (last.get(map) ?? Promise.resolve()).then(async () => {
        if (free) free--; else await new Promise<void>(r => turns.push(r));
        try { return await draw(); } finally { const next = turns.shift(); if (next) next(); else free++; }
    });
    last.set(map, mine.catch(() => {}));
    return mine;
}
