/**
 * What happens when a map gets another engine: it starts again after a lost WebGL context, an engine worker cannot draw, or the
 * map moves to this thread. It also starts each engine on this thread. The file loads with the code of that engine, and in every
 * other map after its first frame (see `engineChange` of map.ts).
 *
 * The functions run with a map as `this`: the build shortens the name of a private member only where each use of it is `this.name`.
 */
import {ui} from '../controls/controls.ts';
import type {Command, EngineOptions} from '../engine/engine.ts';
import type {TileBackend} from '../tiles/tiles.ts';
import {workerStalled} from './loader.ts';

/** True in the development build (`dist/*.dev.js`). Code behind it is not in the production build. */
declare const __DEV__: boolean;

/**
 * Gives the images to a new engine, all at the same time (#5058). One that fails fires `error` and the others go on. A newer
 * image of the same name that the page has given and that still loads replaces the one given here when it is loaded.
 */
function imagesAgain(this: any): Promise<unknown> {
    this.templates.clear(); // (given as new; #882)
    return Promise.all(([...this.imageInputs] as [string, [unknown, unknown]][]).map(([name, input]) => {
        const put = this.putImage(name, input[0], input[1], undefined, undefined, input);
        this.givenAgain.set(name, put);
        return put.catch((error: unknown) => {
            if (this.givenAgain.get(name) === put) this.givenAgain.delete(name);
            if (!this.removed) this.fire('error', {error});
        });
    }));
}

/**
 * Starts the engine again on a new canvas, with the camera, style, images, markers and state that the map has now.
 * This is how the map recovers when the browser takes the WebGL context away, which phones do to save memory.
 */
async function restart(this: any, main?: boolean, quiet?: boolean, html?: boolean): Promise<void> {
    if (this.restarting || this.removed) return;
    this.restarting = this.restarted = true;
    if (!quiet) this.retried = true;
    this.movingToMain = !!quiet;
    if (__DEV__) this.note('restart()', {main: !!main, quiet: !!quiet, renderer: this.renderer});
    this.watchTurn++;
    // (A move for a custom layer keeps the queries that the old engine has not answered: the new engine answers them
    // when it has the style and the images, as MapLibre GL JS, which has no move, answers them; #1998.)
    // (After a lost context these are the queries since the loss: the map has rejected the ones before it.)
    const asked: any[] = [...this.pending.values()];
    try {
        // (The old engine still has the trails of the live points, also without its context, and the new engine starts with them, #5610. A worker
        // that `stalled` took away does not answer. The commands from now on wait for the new engine, and no other report of the old one counts.)
        const workers = this.workers.splice(0);
        let id: number;
        const answer = this.ready && (workers[0] || this.renderer === 'main') && Object.values(this.livePoints).some((p: any) => p.trail) && this.ask((ask: number) => ({type: 'live', source: '', data: 0, glide: 0, at: 0, ask: id = ask})).catch(() => {});
        for (const w of workers) { const hear = w.onmessage; w.onmessage = (e: MessageEvent) => { if (e.data.type === 'result' && e.data.id === id) hear.call(w, e); }; }
        // (An engine on the main thread does not end with a worker. It must stop: it can still have a context when
        // the restart is for an engine that reported no frame.)
        if (this.ready && !workers[0]) this.send({type: 'destroy'});
        this.observer?.disconnect();
        this.tilePool?.release();
        this.tilePool = undefined; // (a `remove` during the start below must not give the same workers back again)
        const owed = this.turnPending(); // (before the numbers start again, #5078)
        // (Without a report of the old engine, a move that it did not report is known only from its command.)
        const still = this.told || Math.max(this.jumped, this.inputSeq) <= this.atRest;
        this.ready = false; this.queue = []; this.tilesLoaded = this.onlyJumps = false; this.seq = this.nonJumpSeq = this.geoSeq = 0; for (const g of this.geoSets?.values() ?? []) { g.seq = 0; g.from = undefined; } this.lastIdle = this.buffer = undefined; this.jumped = 0; this.beganAt = 0; this.wheelSteps = []; this.turned = this.reported = this.inputSeq = 0;
        // (The new engine counts its commands from 0: a number kept from the old one would drop the events of its reports, #5379.)
        this.silenced = this.axesEnded = this.dragSeq = this.lastJump = this.firstJump = 0; this.awaitingRest = false;
        this.loadedSources.clear(); this._sourcesChanged?.(); this.engineImages.clear(); this._held.clear(); // (the new engine has no tiles and no images)
        const old = this.canvas, fresh = old.cloneNode() as HTMLCanvasElement, tr = this.tr, whole = html && this.drawnAll && !this.animations?.length;
        const live = {...this.livePoints};
        // (The zoom of the wheel that the old engine had not ended goes on in the new one, before the commands from now on, #5656.)
        for (const c of this.wheels.splice(0)) this.post(c);
        this.uncover();
        // (A move keeps the last picture of the worker over the new canvas until the new engine has the tiles of its
        // view, else the map is blank for about 200 ms; #4960. The picture goes when the camera moves, and after 10 s
        // at most, for a tile that never comes. With much data the tiles take more than a second, #5380. See `uncoverSoon`.
        // A custom layer, for which the map moves without `html`, shows after a second at most, and so do animations and tiles that still load.)
        if (quiet) { old.before(fresh); old.style.pointerEvents = 'none'; old.removeAttribute('tabindex'); old.ariaHidden = 'true'; this.cover = old; this.covered = performance.now(); this.on('movestart', this.uncover); setTimeout(this.uncover, whole ? 10000 : 1000); }
        else old.replaceWith(fresh);
        this.canvas = fresh;
        // (The input listens again at once: a click while the new engine starts is not lost. The constructor binds it for the first start; #4721.)
        this.moveInput(owed);
        const trails = answer && await Promise.race([answer, new Promise(r => setTimeout(r, 1000))]);
        for (const w of workers) w.terminate();
        if (this.removed) return;
        this.options = {...this.options, style: this.rawStyle, center: [tr.lng, tr.lat], zoom: tr.zoom, bearing: tr.bearing, pitch: tr.pitch, roll: tr.roll, ...(main && {renderer: 'main' as const})};
        // (The live points as they were at the loss come first, with their trails: the positions that came since then wait in the queue, and each one goes into the trail, #5657.)
        for (const source in live) {
            const p = live[source], past = new Map<unknown, unknown>((p.trail && trails || undefined)?.live[source]?.features.map((f: any) => [f.id, f.trail])), add = (f: any) => past.has(f?.id) ? {...f, trail: past.get(f.id)} : f;
            this.queue.unshift([{type: 'live', source, ...p, data: p.data.features ? {...p.data, features: p.data.features.map(add)} : add(p.data)}]);
        }
        await this.start();
        resend.call(this);
        // The engine got the style without what `restyle` adds: the number of each source (without it the page does not
        // accept the report that a source is loaded), the layers that the page has hidden, and the global state.
        this.restyle(true, false, undefined, true);
        this.atRest = this.eased || !still ? undefined : this.seq;
        resumeEase.call(this);
        // (An image that does not finish loading ends the wait after 5 s, and it is stored if it loads later, #5075.)
        await Promise.race([imagesAgain.call(this), new Promise(r => setTimeout(r, 5000))]);
        askAgain.call(this, asked);
        if (!quiet) this.contextRestored();
        if (__DEV__) this.note('restart() ended', {renderer: this.renderer, drew: this.drew});
    } catch (error) { if (__DEV__) this.note('restart() failed', String(error)); if (quiet) this.drop('could not move to the main thread'); this.fire('error', {error}); } finally { this.restarting = false; }
}

/**
 * Moves the engine of a map that draws in a worker to this thread, as `restart` does after a lost context
 * but without the events of a lost context. The compat entry calls it for its first custom layer (#1730). It
 * waits for the start or a restart that runs, and does nothing when the engine is on this thread already. It also
 * waits while a pointer is down: the new canvas did not see the press, so a drag or a pinch would stop (#4960).
 * For an HTML marker (`html`) it waits while the map moves too (for up to 10 s), so that a wheel zoom, a fling or an
 * `easeTo` ends as it began, and it moves only while the map still has a marker. A report of the worker can be late,
 * so it also waits for the report of the last command of a gesture (`inputSeq`): a wheel zoom, or a drag or a pinch
 * that was released, would else lose what the old engine has not reported (#5155). (`resumeEase` replays an ease.)
 */
export async function toMainThread(this: any, html?: boolean) {
    const until = performance.now() + 10000;
    while (!this.removed && (!this.ready || this.restarting || this.pressed?.size || html && (this.moving || this.reported < this.inputSeq) && performance.now() < until)) await new Promise(r => setTimeout(r, 50));
    if (this.renderer === 'worker' && (!html || this.overlays.size)) await restart.call(this, true, true, html);
}

/**
 * A new engine (after a fall back or a restart) runs the last `easeTo` for the time that is left; #777, #807. An
 * `easeTo` that has not ended (`settle` forgets it) and whose time ran out ends at its target at once, and not where
 * the old engine stopped: the time can run out during a slow start, or before the loss is seen, while the page is
 * blocked (#1757). A turn of the wheel after the ease has ended it: `wheels` has only the turns since the last ease.
 */
function resumeEase(this: any) {
    if (this.wheels.length) this.eased = undefined;
    const ease = this.eased;
    if (ease) this.post({...ease.c, duration: Math.max(1, ease.at + (ease.c as {duration: number}).duration - performance.now())});
}

/**
 * The engine has no WebGL context: the browser says so, or (`silent`) the engine did not draw in the time that
 * `watch` gave it. An engine that drew before starts again in the same way. An engine in a worker that loses the
 * context before its first frame, or within 10 seconds of the loss before, or that did not draw in its time, would
 * fail again: the engine then starts on the main thread. An engine on the main thread that was started again
 * already and fails before its first frame, or does not draw in its time, is an error.
 */
export function contextLost(this: any, silent?: boolean): void {
    if (__DEV__) this.note('contextLost()', {silent: !!silent, removed: this.removed, restarting: this.restarting, retried: this.retried, renderer: this.renderer, drew: this.drew, sinceLastLoss: Date.now() - this.lostAt});
    if (this.removed) return;
    this.restarting = false; // (the map has set it at the loss)
    const worker = this.renderer === 'worker', now = Date.now(), drew = this.drew && !silent, toMain = worker && (!drew || now - this.lostAt < 10000);
    this.lostAt = now;
    if (__DEV__) this.note('decision', drew || worker || !this.retried ? toMain ? 'restart on the main thread' : 'restart with the same renderer' : 'error, no restart');
    if (drew || worker || !this.retried) {
        if (toMain && !this.partFailed) this.fellBack(silent ? 'the worker did not draw or answer within 5 seconds' : 'the WebGL context was lost');
        if (worker && silent && !this.partFailed) stalled.call(this);
        this.partFailed = false;
        restart.call(this, toMain);
    } else {
        this.watchTurn++;
        this.fire('error', {error: new Error('[map-jr-gl] E110 The WebGL context was lost again. Call remove() and create the map again later.')});
    }
}

/**
 * The engine worker did not draw or answer within its watch: the page marks its way of making workers as stalled, so
 * that a later map does not wait for a worker that hangs (#4196). The worker is not ended at once. It gets a question
 * that it answers from its message handler, and 10 seconds for it. A worker that answers or draws in that time was busy
 * and not hung, and its mark is taken back: in Firefox on the macOS runner of CI, the links of the shaders kept an
 * engine worker from answering for more than 4 s in one map of about 500, and the mark of that map moved each later
 * worker map of the page to the main thread (#4931). The worker gets no other command: its engine is not destroyed,
 * so that it can draw its first frame if it has none.
 */
function stalled(this: any) {
    const w = this.workers.pop(), o = this.options;
    workerStalled(o, 1);
    if (!w) return;
    const end = setTimeout(() => w.terminate(), 10000);
    w.onmessage = (e: MessageEvent) => { if (e.data?.type === 'pong' || e.data?.type === 'frame') { w.onmessage = null; clearTimeout(end); w.terminate(); workerStalled(o, -1); } };
    w.postMessage({type: 'ping', n: 1, now: true});
    this.send = () => {};
}

/**
 * Gives the new engine the queries `asked` that still have no answer. An image of `toBlob` starts again, because it waits for the first
 * `idle` of the new engine, and the engine on this thread does not answer `snapshot`: the page reads its canvas (#6150).
 */
function askAgain(this: any, asked: any[]) {
    for (const [id, p] of [...this.pending]) if (asked.includes(p)) {
        const c = p.sent;
        if (c.type === 'snapshot') { this.pending.delete(id); this.toBlob({type: c.mime, quality: c.quality}).then(p.resolve, p.reject); } else this.post(c);
    }
}

/** Sends again what an engine gets through commands, and not through the style. A new engine needs it. */
export function resend(this: any) {
    this.geoSent = undefined;
    // (The answers for data sent to the old engine do not come: the data that waits goes to the new one.)
    this.geoBusy.clear();
    if (this.geoPending.size) queueMicrotask(() => { if (this.restyled === this.restyles) this.sendGeo(); });
    this.limits(false, true);
    if (this.rulesSent) this.sendRequestRules();
    if (this.wantsFrames) this.post({type: 'frames', on: true});
    if (this.wantsTiles) this.post({type: 'tileLoads', on: true});
    if (this.beforeFrame) this.post({type: 'beforeFrames', on: true});
    if (this.videos) this.videos.frame();
    for (const source of Object.keys(this.featureStates)) this.post({type: 'featureState', source, states: this.featureStates[source], replace: true});
    if (this.asleep) this.post({type: 'pause', on: true});
    if (this.animations) this.sendAnimations();
    for (const source in this.livePoints) this.post({type: 'live', source, ...this.livePoints[source]});
    if (this.followed) this.post({type: 'follow', ...this.followed});
    if (this.pins?.size) this.sendPins();
    // (The padding and the height of the camera, the fonts of `addFonts` and the report of the benchmark page are set by calls; #1050.)
    // (`on`: a wheel zoom that the engine got before goes on, #5609.)
    if (this.centreHeld != null || this.tr.padding.some(Boolean)) { this.post({type: 'jump', padding: this.tr.padding, elevation: this.centreHeld ?? undefined, on: true}); this.jumped = this.seq; }
    if (this.fontsAdded.length) this.post({type: 'fonts', fonts: this.fontsAdded});
    if (this.tapped) this.post({type: 'tileReport', on: true});
    this.resend(); // (what a class that extends the map has)
}

/**
 * The engine worker `w` could not create a WebGL2 context: the engine starts on this thread, with the options that the worker had.
 * `asked`: the queries that the worker did not answer. The map has set `ready` to false, so the commands since then wait.
 */
export function leaveWorker(this: any, w: Worker, why: string, engineOptions: EngineOptions, asked: any[]) {
    if (this.removed) return;
    this.fellBack(why);
    // (A transferred canvas cannot be taken back, so swap in a new one.)
    const fresh = this.canvas.cloneNode() as HTMLCanvasElement;
    this.canvas.replaceWith(fresh);
    this.canvas = fresh;
    // (The input listens again at once: a click while the engine chunk loads is not lost. The commands that it sends wait in the queue.)
    this.moveInput();
    // The commands that the page sent so far went to the worker, which does not answer them. Until the new
    // engine runs, commands wait. It then gets the style as it is now, and what `resend` sends.
    // (The queries that the worker did not answer go to the new engine; as a move for a custom layer does, #1998, #3805.)
    w.terminate();
    // (The ports went to the worker and end with it. New ones keep the tiles in the tile workers; #812.)
    startMainEngine.call(this, fresh, {...engineOptions, style: {...this.resolved, ...this.fades()}, width: this.tr.width, height: this.tr.height, dpr: this.dpr, center: [this.tr.lng, this.tr.lat], zoom: this.tr.zoom, bearing: this.tr.bearing, pitch: this.tr.pitch, roll: this.tr.roll, grid: this.options.loadingGrid}, this.tilePool?.connect() ?? []).then(() => {
        if (this.removed) return;
        this.ready = true;
        for (const [c, t] of this.queue.splice(0)) this.deliver(c, t);
        resend.call(this);
        askAgain.call(this, asked);
        // (The data of GeoJSON sources and changes of the style since the start. It is also a numbered command:
        // the new engine reports `idle` with the number that the page waits for. It sends the style that the
        // map has resolved, so a source that failed is not fetched and reported again; #777.)
        this.restyle(true, true);
        // (`putImage` and not `addImage`: an image of the style stays one in the compat entry; #853.)
        // (The new engine can build tiles before it has the slots of the templates: they are given as new,
        // so that those tiles are built again; #882.)
        imagesAgain.call(this);
        // (The worker drew nothing, so an animation that the page started went nowhere; #777.)
        resumeEase.call(this);
    }, (error: unknown) => this.fire('error', {error}));
}

/** Runs the engine on this thread. Its code (engine-entry.ts) is a file of its own, which loads at the same time as this one. */
export async function startMainEngine(this: any, canvas: HTMLCanvasElement, options: EngineOptions, ports: MessagePort[]) {
    // (Without tile workers this thread cuts the tiles of a GeoJSON source: its chunk loads now, in parallel with the
    // chunk of the engine, which does not contain it.)
    if (!ports.length && Object.values(options.style.sources ?? {}).some(s => s?.type === 'geojson')) void import('../tiles/geojson.ts').catch(() => {});
    const {Engine, LocalBackend, PortBackend} = await import('../engine/engine-entry.ts');
    if (this.removed) return;
    const backends: TileBackend[] = ports.length ? ports.map(p => new PortBackend(p)) : [new LocalBackend()];
    let engine: InstanceType<typeof Engine>;
    try { engine = new Engine(canvas, options, backends, e => this.onEngineEvent(e)); } catch (cause) { throw cannotShow.call(this, cause as Error); }
    this.send = (c: Command) => engine.command(c);
    this.renderer = 'main';
    addEventListener('beforeprint', this.print);
    this.cleanup.push(() => removeEventListener('beforeprint', this.print));
}

/**
 * No engine could start, usually because the browser has no WebGL2. The container gets a message instead of an
 * empty canvas, and the caller reports the error that this returns. An application changes the message with CSS
 * (`.map-jr-unavailable`), or avoids it with `supported()`. When the container holds a first view from the server, the
 * message is a bar at the top and the first view stays.
 */
function cannotShow(this: any, cause: Error) {
    if (!this.unavailable) {
        this._styles();
        const el = this.unavailable = document.createElement('div');
        el.className = 'map-jr-unavailable';
        el.textContent = ui(this, 'Map.Unavailable', 'This browser cannot show the map.');
        // A first view from the server stays: the message is a bar along the top edge, above the picture (the first view
        // follows the canvas in the container) and below the controls of the first view, which have `z-index: 2`, so
        // that the picture, its controls and its credits at the bottom stay visible (#1386).
        if (this.container.querySelector('[data-map-jr-ssr]')) el.style.cssText = 'inset:0 0 auto;z-index:1';
        this.canvas.after(el);
    }
    return new Error(/WebGL2/.test(cause.message) ? `[map-jr-gl] E30017 The map cannot be shown: ${cause.message}. Call supported() before you make a map, and show other content when it returns false.` : `[map-jr-gl] E20017 The map cannot be shown: ${cause.message}.`, {cause});
}
