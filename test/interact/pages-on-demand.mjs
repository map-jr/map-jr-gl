// After the renderers, on pages of their own: a file of the library that loads on demand and does not load (#2861). The map
// says so, and the next use asks for the file again. test/interact.mjs runs these checks once (see docs/development.md).
import {browser, origin, check, skip} from './setup.mjs';
import {workerRenders, noWorkerRender} from '../launch.mjs';

/** Runs `f` on a page where the first `times` requests for the file `name` fail. `f` gets the two entries. Returns its result with the errors that nobody caught. */
async function without(name, times, f) {
    const page = await browser.newPage({viewport: {width: 600, height: 400}}), uncaught = [];
    page.on('pageerror', e => uncaught.push(String(e.message)));
    // (The page hears that the worker that draws the map has lost its WebGL context, and that worker answers nothing more.)
    await page.addInitScript(() => {
        const Real = window.Worker, all = [];
        window.Worker = class extends Real { constructor(...a) { super(...a); all.push(this); } };
        window.loseWorkerContext = () => { const w = all.findLast(w => w.onmessage); if (!w) throw new Error('loseWorkerContext(): no worker has onmessage, so no worker draws the map'); w.onmessage({data: {type: 'contextlost'}}); w.terminate(); };
        window.wait = ms => new Promise(r => setTimeout(r, ms));
        window.until = async (ok, ms = 15000) => { for (const end = performance.now() + ms; !ok() && performance.now() < end;) await wait(30); return !!ok(); };
        window.box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99'}));
        window.point = {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}};
        window.style = {version: 8, sources: {p: {type: 'geojson', data: point}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'p', type: 'circle', source: 'p'}]};
    });
    let asked = 0;
    await page.route(new RegExp(`/dist/map-jr-gl-${name}-[\\w-]{8}\\.js`), r => asked++ < times ? r.abort() : r.continue());
    try {
        await page.goto(origin + '/bench');
        const result = await page.evaluate(f).catch(e => ({threw: String(e.message).split('\n')[0]}));
        return {...result, asked, uncaught};
    } finally { await page.close(); }
}

export default async function pagesOnDemand() {
    // The next three checks need a worker that draws. Without one the map draws on the main thread, and they would hang (#5641).
    const probe = await browser.newPage();
    let workerCan;
    try { await probe.goto(origin + '/bench'); workerCan = await workerRenders(probe); } finally { await probe.close(); }

    // A map that moves from its start on has not been idle. The first frame has asked for the file.
    const earlyName = '[worker] the code for a lost WebGL context loads after the first frame, before the map is idle, and webglcontextlost fires at the loss, which rejects the queries that wait; a query after it is answered';
    const early = workerCan && await without('engine-change', 0, async () => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), log = [], loaded = () => performance.getEntriesByType('resource').some(e => e.name.includes('engine-change'));
        const map = new Map({container: box(), style, renderer: 'worker', attributionControl: false, bearing: 1});
        for (const type of ['idle', 'webglcontextlost', 'webglcontextrestored']) map.on(type, () => log.push(type));
        map.easeTo({bearing: 170, duration: 60000});
        const there = await until(loaded), idle = log.includes('idle');
        const query = () => map.queryRenderedFeatures([150, 100]).then(f => f.length, e => String(e.message).slice(0, 20)), old = query();
        loseWorkerContext();
        // (The query before the loss is rejected at the loss, and the new engine answers the one after it.)
        const next = query(), atOnce = log.join(), restored = await until(() => log.includes('webglcontextrestored'));
        const answers = [await old, await next];
        map.remove();
        return {there, idle, atOnce, restored, answers};
    });
    if (!workerCan) skip(earlyName, noWorkerRender);
    else check(earlyName, early.there && !early.idle && early.atOnce === 'webglcontextlost' && early.restored && JSON.stringify(early.answers) === '["[map-jr-gl] E10022 h",1]', JSON.stringify(early));

    const lostName = '[worker] a lost WebGL context while the code for it does not load: one error, no query stays without an answer, and the map comes back when it loads';
    const lost = workerCan && await without('engine-change', 2, async () => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), log = [];
        const map = new Map({container: box(), style, renderer: 'worker', attributionControl: false});
        for (const type of ['webglcontextlost', 'webglcontextrestored', 'error']) map.on(type, () => log.push(type));
        await new Promise(r => map.once('idle', r));
        await wait(500); // (the first request, which fails)
        const waits = [];
        const ask = name => map.queryRenderedFeatures([150, 100]).then(() => waits.push(name + ' answered'), e => waits.push(name + ' ' + /E\d+/.exec(e.message)));
        ask('before'); loseWorkerContext(); ask('after');
        await until(() => log.includes('error')); await wait(50);
        const rejected = waits.join();
        await until(() => log.includes('webglcontextrestored'));
        const found = (await map.queryRenderedFeatures([150, 100])).length;
        map.remove();
        return {log: log.join(), found, rejected};
    });
    if (!workerCan) skip(lostName, noWorkerRender);
    else check(lostName, lost.log === 'webglcontextlost,error,webglcontextrestored' && lost.found === 1 && lost.rejected === 'before E10022,after E10022' && lost.asked >= 3, JSON.stringify(lost));

    const customName = '[worker] a custom layer whose move to the page does not load: one error and no layer in the worker, and the next layer moves the map';
    const custom = workerCan && await without('engine-change', 2, async () => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), errors = [], added = [];
        const map = new Map({container: box(), style, renderer: 'worker', attributionControl: false});
        map.on('error', e => errors.push(String(e.error?.message)));
        await new Promise(r => map.once('idle', r));
        await wait(500); // (the first request, which fails)
        const layer = id => ({id, type: 'custom', onAdd: () => added.push(id), render() {}});
        map.addLayer(layer('one'));
        await until(() => errors.length); await wait(500);
        const before = {errors: errors.length, added: added.join(), renderer: map.renderer};
        map.addLayer(layer('two'));
        await until(() => added.length > 1);
        const after = {errors: errors.length, added: added.sort().join(), renderer: map.renderer};
        map.remove();
        return {before, after};
    });
    if (!workerCan) skip(customName, noWorkerRender);
    else check(customName, JSON.stringify([custom.before, custom.after]) === '[{"errors":1,"added":"","renderer":"worker"},{"errors":1,"added":"one,two","renderer":"main"}]' && !custom.uncaught.length, JSON.stringify(custom));

    const watched = await without('host-more', 1, async () => {
        const {createMap} = await import('/dist/map-jr-gl.dev.js'), errors = [], calls = [], source = [];
        const map = createMap(box(), {style, attribution: false, onError: e => errors.push(e.message)});
        const stop = map.watchFeatures(f => calls.push(f.length)), never = map.watchFeatures(() => calls.push('stopped')); never();
        await map.once('idle'); await until(() => errors.length);
        const before = calls.length;
        const stopSource = map.watchSource('p', f => source.push(f.length));
        for (let i = 0; i < 20 && !calls.length; i++) { map.patch({view: {center: [i / 100, 0], zoom: 1}}); await map.once('idle'); await wait(100); }
        await until(() => source.length);
        stop(); stopSource(); map.destroy();
        return {errors, before, last: calls.at(-1), source: source.at(-1)};
    });
    check('[main API] watchFeatures() whose code does not load: one error with the prefix of the library, and the next idle starts the watch', watched.errors.length === 1 && watched.errors[0].startsWith('[map-jr-gl] E2861 ') && watched.before === 0 && watched.last === 1 && watched.source === 1 && !watched.uncaught.length, JSON.stringify(watched));

    const located = await without('geolocate-track', 2, async () => {
        const positions = [];
        Object.defineProperty(navigator, 'geolocation', {value: {getCurrentPosition: ok => positions.push(ok)}});
        const {Map, GeolocateControl} = await import('/dist/map-jr-gl-maplibre-compat.js'), errors = [], own = [], heard = [];
        const map = new Map({container: box(), style, attributionControl: false}), control = new GeolocateControl({fitBoundsOptions: {duration: 0}});
        map.on('error', e => errors.push(String(e.error?.message))); map.addControl(control);
        control.on('error', () => own.push(1));
        control.on('geolocate', () => { heard.push(1); if (heard.length === 1) throw new Error('of the application'); });
        const give = lng => positions.pop()({coords: {longitude: lng, latitude: 0, accuracy: 10}, timestamp: 1});
        await new Promise(r => map.once('idle', r));
        control.trigger(); await until(() => errors.length === 1); give(10); await until(() => errors.length === 2);
        const failed = {errors: errors.length, own: own.length, heard: heard.length, prefix: errors.every(e => e.startsWith('[map-jr-gl] E10042 '))};
        control.trigger(); give(20); await until(() => heard.length === 1); await wait(100);
        control.trigger(); give(30); await until(() => heard.length === 2);
        const lng = Math.round(map.getCenter().lng);
        map.remove();
        return {failed, heard: heard.length, lng};
    });
    check('[main] GeolocateControl whose code does not load fires error, and the next click loads it; an error of a listener is reported and the control goes on',
        JSON.stringify(located.failed) === '{"errors":2,"own":2,"heard":0,"prefix":true}' && located.heard === 2 && located.lng === 30 && located.uncaught.join() === 'of the application', JSON.stringify(located));

    const clusters = await without('clusters', 0, async () => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), near = [0, 1, 2].map(i => ({...point, id: i, geometry: {type: 'Point', coordinates: [i / 1000, 0]}}));
        const map = new Map({container: box(), attributionControl: false, zoom: 1, style: {version: 8, sources: {c: {type: 'geojson', cluster: true, data: {type: 'FeatureCollection', features: near}}}, layers: [{id: 'c', type: 'circle', source: 'c'}]}});
        await new Promise(r => map.once('idle', r));
        const id = (await map.queryRenderedFeatures([150, 100]))[0].properties.cluster_id, source = map.getSource('c');
        const leaves = source.getClusterLeaves(id, 10, 0), zoom = source.getClusterExpansionZoom(id);
        map.removeLayer('c'); map.removeSource('c');
        const out = {leaves: await leaves.then(l => l.length, e => String(e)), zoom: await zoom.then(z => z > 1, e => String(e))};
        map.remove();
        return out;
    });
    check('[main] the cluster methods of a source answer when the source is removed in the same task', clusters.leaves === 3 && clusters.zoom === true, JSON.stringify(clusters));

    const near = await without('none', 0, async () => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), map = new Map({container: box(), style, attributionControl: false});
        await new Promise(r => map.once('load', r));
        const {zoom} = map.calculateCameraOptionsFromTo([1e-10, 0], 0, [0, 0], 0);
        let same = ''; try { map.calculateCameraOptionsFromTo([0, 0], 0, [0, 0], 0); } catch (e) { same = e.message; }
        map.remove();
        return {zoom, same};
    });
    check('[main] calculateCameraOptionsFromTo() with two places that are 1e-10 degrees apart gives a camera, and one place throws', near.zoom > 40 && near.zoom < 43 && near.same.includes('same From and To'), JSON.stringify(near));
}
