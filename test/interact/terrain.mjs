// The checks of 3D terrain on the demo map: drags, and turning it on and off. test/interact.mjs runs them in each
// renderer, on the page of the demo (see docs/development.md).
import {out, check, idle} from './setup.mjs';

export default async function terrain({page, mode, decodes}) {
    // 3D terrain, as people use it: a dragged point of ground stays under the pointer on a tilted map, and nothing
    // moves once the drag is over.
    await page.evaluate(() => { const m = window.map; m.jumpTo({center: [7.70, 45.99], zoom: 12, bearing: 20, pitch: 60}); m.setTerrain({source: 'dem', exaggeration: 1.5}); });
    await page.waitForTimeout(500);
    await idle(page);
    const from = {x: 640, y: 420}, held = await page.evaluate(q => window.map.unproject(q), from);
    await page.mouse.move(from.x, from.y); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { await page.mouse.move(from.x - i * 10, from.y - i * 5); await page.waitForTimeout(25); }
    // The worker may still be applying the last moves (software rendering is slow). With 3D terrain the camera of the
    // page is the one that the engine reports after it draws a frame, and on a loaded runner a frame can take longer
    // than any fixed quiet interval (#2619). The check waits for the value that it measures: the held point under the
    // pointer in two readings in a row, or 15 seconds.
    const during = await page.evaluate(async ([q, want]) => {
        let at = window.map.project([q.lng, q.lat]), near = 0;
        for (let i = 0; i < 100 && near < 2; i++) {
            await new Promise(r => setTimeout(r, 150));
            at = window.map.project([q.lng, q.lat]);
            near = Math.hypot(at.x - want.x, at.y - want.y) < 1.5 ? near + 1 : 0;
        }
        return at;
    }, [held, {x: from.x - 120, y: from.y - 60}]);
    await page.mouse.up();
    await page.waitForTimeout(1500);
    const peakAt = () => page.evaluate(() => window.map.project([7.6586, 45.9763]));
    const rest1 = await peakAt(); await page.waitForTimeout(1500); const rest2 = await peakAt();
    check(`[${mode}] 3D terrain: a dragged point stays under the pointer, and the view is still afterwards`,
        Math.hypot(during.x - (from.x - 120), during.y - (from.y - 60)) < 1.5 && Math.hypot(rest1.x - rest2.x, rest1.y - rest2.y) < 0.5, JSON.stringify({during, rest1, rest2}));
    // A drag over ground whose elevation tiles have not arrived (a slow connection) must still move the map, at each
    // step. (Reported from an iPhone: the map stopped panning at a tile with no terrain yet.)
    // (Diagnosis of #3011: when each elevation request is held and let go, in ms of the test.)
    const t0 = Date.now(), routes = [];
    const slow = /mapterhorn/, late = async route => { const at = Date.now() - t0; await new Promise(r => setTimeout(r, 2500)); routes.push([at, Date.now() - t0]); route.continue().catch(() => {}); };
    await page.route(slow, late);
    await page.evaluate(() => window.map.jumpTo({center: [8.45, 46.55], zoom: 12, bearing: 20, pitch: 60})); // ground that is not loaded
    await page.evaluate(() => {
        const m = window.map, d = window.__diag3011 = {t0: performance.now(), moves: [], renders: [], data: [], ptr: [], drag: [], frames: 0};
        const now = () => Math.round(performance.now() - d.t0), c = () => { const x = m.getCenter(); return [+x.lng.toFixed(5), +x.lat.toFixed(5)]; };
        d.on = {move: () => d.moves.push([now(), ...c()]), render: () => d.renders.push(now()), sourcedata: e => e.sourceId === 'dem' && d.data.push([now(), e.tile ? 1 : 0, e.sourceDataType || '']),
            dragstart: () => d.drag.push(['start', now(), ...c()]), drag: () => d.drag.length < 80 && d.drag.push(['drag', now(), ...c()]), dragend: () => d.drag.push(['end', now(), ...c()])};
        for (const [k, f] of Object.entries(d.on)) m.on(k, f);
        const el = m.getCanvasContainer();
        d.ptrf = e => d.ptr.push([e.type[7] || e.type[5], now(), e.clientX, e.clientY]);
        for (const k of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup']) el.addEventListener(k, d.ptrf, true);
        d.state = () => { try { return d.state0(); } catch (e) { return String(e); } };
        d.state0 = () => ({now: now(), loaded: m.areTilesLoaded(), terrain: m.getTerrain()?.source, renderer: m.renderer ?? m._renderer ?? null, moving: m.isMoving(), dragging: m.dragPan?.isActive?.(), center: c(), elevation: m.queryTerrainElevation ? m.queryTerrainElevation(m.getCenter()) : null});
        d.states = [d.state()];
    });
    await page.waitForTimeout(400);
    const lives = [['before', await page.evaluate(() => window.__glDiagWorkers?.())]];
    lives.push(['clock at the first drag', await page.evaluate(() => Math.round((performance.timeOrigin + performance.now()) % 1e6))]);
    const centres = [];
    for (let k = 0; k < 3; k++) {
        await page.mouse.move(500, 200); await page.mouse.down();
        for (let i = 1; i <= 10; i++) { await page.mouse.move(500 + i * 4, 200 + i * 20); await page.waitForTimeout(30); }
        // (A slow test machine draws these frames slowly: the centre is read when it has changed, or after 3 seconds.)
        const last = centres[k - 1] ?? [8.45, 46.55];
        await page.waitForFunction(([lng, lat]) => { const c = window.map.getCenter(); return Math.hypot(c.lng - lng, c.lat - lat) > 0.01; }, last, {timeout: 3000, polling: 50}).catch(() => {});
        await page.waitForTimeout(250);
        centres.push(await page.evaluate(() => { const c = window.map.getCenter(); window.__diag3011.states.push(window.__diag3011.state()); return [c.lng, c.lat]; }));
        await page.mouse.up(); await page.waitForTimeout(300);
        await page.evaluate(() => window.__diag3011.states.push(window.__diag3011.state()));
        lives.push(['drag ' + k, await page.evaluate(() => window.__glDiagWorkers?.())]);
    }
    await page.unroute(slow, late);
    const d3011 = await page.evaluate(() => {
        const d = window.__diag3011, m = window.map;
        for (const [k, f] of Object.entries(d.on)) m.off(k, f);
        for (const k of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup']) m.getCanvasContainer().removeEventListener(k, d.ptrf, true);
        delete window.__diag3011;
        const ptr = {}; for (const [k] of d.ptr) ptr[k] = (ptr[k] || 0) + 1;
        return {states: d.states, moves: d.moves.length, movesFirstLast: [d.moves.slice(0, 3), d.moves.slice(-3)], movesSample: d.moves.filter((_, i) => i % 10 === 0).slice(0, 40), renders: d.renders.length, rendersSample: d.renders.filter((_, i) => i % 10 === 0).slice(0, 40), data: d.data.slice(0, 30), ptr, ptrFirst: d.ptr.slice(0, 6), drag: d.drag.slice(0, 40)};
    });
    console.log(`DIAG  #3011 [${mode}] ${JSON.stringify({routes, centres, ...d3011})}`);
    console.log(`DIAG  #3011 [${mode}] workers ${JSON.stringify(lives)}`);
    console.log(`DIAG  #3011 [${mode}] messages ${JSON.stringify(await page.evaluate(() => (window.__workerMsgs ?? []).filter(r => Object.keys(r.counts).some(k => k.startsWith('out:pan') || k.startsWith('out:style'))).map(r => ({...r, now: Math.round((performance.timeOrigin + performance.now()) % 1e6)})))) }`);
    // Each drag pulls the far ground towards the viewer by a good part of the view: the centre goes on each time.
    const moved = centres.map((c, i) => Math.hypot(c[0] - (i ? centres[i - 1][0] : 8.45), c[1] - (i ? centres[i - 1][1] : 46.55)));
    check(`[${mode}] 3D terrain: a drag moves the map over ground whose elevation has not arrived`, moved.every(d => d > 0.01), JSON.stringify(moved.map(d => +d.toFixed(4))));
    await idle(page).catch(() => {});
    await page.evaluate(() => window.map.setTerrain(null));
    // 3D terrain: the ground rises, so a summit's label position moves up the screen once the map is tilted.
    const terrain = await page.evaluate(async () => {
        const m = window.map, peak = [7.6586, 45.9763];
        m.jumpTo({center: [7.70, 45.99], zoom: 12, bearing: 0, pitch: 60});
        const flat = m.project(peak);
        m.setTerrain({source: 'dem', exaggeration: 1});
        for (let i = 0; i < 150 && !(m.areTilesLoaded() && i > 20); i++) await new Promise(r => setTimeout(r, 100));
        const centre = m.project(m.getCenter()), size = m.getContainer().getBoundingClientRect();
        // On the raised ground a summit appears higher up the screen, and screen points convert both ways.
        const lifted = m.project(peak), ground = m.unproject({x: 600, y: 300}), again = m.project(ground);
        const out = {on: m.getTerrain()?.source, lift: flat.y - lifted.y, roundTrip: Math.hypot(again.x - 600, again.y - 300), centre, mid: [size.width / 2, size.height / 2], loaded: m.areTilesLoaded()};
        m.setTerrain(null);
        m.jumpTo({pitch: 0});
        return {...out, off: m.getTerrain(), flat};
    });
    // (`decodes` says whether the tile workers can decode elevation tiles; test/interact.mjs asks the browser once.)
    if (!decodes) console.log(`INFO  [${mode}] not tested in this browser (no OffscreenCanvas in workers): 3D terrain heights, relief shading`);
    else check(`[${mode}] 3D terrain turns on and off, keeping the map centre in the middle`, terrain.on === 'dem' && terrain.off === null && terrain.loaded && terrain.lift > 30 && terrain.roundTrip < 1 && Math.abs(terrain.centre.x - terrain.mid[0]) < 0.5 && Math.abs(terrain.centre.y - terrain.mid[1]) < 0.5, JSON.stringify(terrain));
    await page.screenshot({path: `${out}/terrain-${mode}.png`});
}
