// The checks of pitch, the zoom control, a released drag, once, addLayer and fitBounds, Point, touch gestures.
// test/interact.mjs runs them in each renderer, on the page of the demo (see docs/development.md).
import {out, check, skip, noCDP, settle, idle, browser, origin} from './setup.mjs';
import {browserName, noWorkerWebGLOn} from '../launch.mjs';

export default async function gestures({page, mode}) {
    await tapAndSlide(mode);
    await touchAsMapLibre(mode);
    // A colour that is the same for the whole layer is applied at draw time: no tiles are fetched or rebuilt.
    let refetched = 0;
    const count = r => { if (r.url().includes('/tiles/')) refetched++; };
    page.on('request', count);
    await page.evaluate(() => { window.map.setPaintProperty('water', 'fill-color', '#e88'); });
    await page.waitForTimeout(400);
    page.off('request', count);
    check(`[${mode}] setPaintProperty with a plain colour fetches no tiles`, refetched === 0, `${refetched} requests`);
    await idle(page);
    await page.waitForTimeout(300);
    await page.screenshot({path: `${out}/restyle-${mode}.png`});
    // Tilt: the camera pitches, and screen positions still convert both ways.
    await page.evaluate(() => window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 15, bearing: 20, pitch: 50}));
    await idle(page);
    const tilt = await page.evaluate(() => { const m = window.map, ll = m.unproject({x: 300, y: 200}), back = m.project(ll); return {pitch: m.getPitch(), err: Math.hypot(back.x - 300, back.y - 200)}; });
    check(`[${mode}] pitch applies and projection round-trips`, tilt.pitch === 50 && tilt.err < 0.01, JSON.stringify(tilt));
    await page.screenshot({path: `${out}/pitch-${mode}.png`});
    await page.evaluate(() => window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14.3, bearing: 0, pitch: 0}));
    await idle(page);

    // Controls: the zoom-in button works, and a control written against MapLibre's contract can be added.
    const zBefore = await page.evaluate(() => window.map.getZoom());
    await page.click('button[aria-label="Zoom in"]');
    await page.waitForTimeout(300); await settle(page);
    const ctl = await page.evaluate(() => {
        const control = {onAdd(map) { this.el = Object.assign(document.createElement('div'), {className: 'maplibregl-ctrl', id: 'third-party', textContent: 'z' + map.getZoom().toFixed(0)}); return this.el; }, onRemove() { this.el.remove(); }};
        window.map.addControl(control, 'top-left');
        // Found by MapLibre's class names (kept for compatibility), and given this library's own so its styles apply.
        const added = !!document.querySelector('.maplibregl-ctrl-top-left #third-party') && !!document.querySelector('.map-jr-ctrl-top-left #third-party.map-jr-ctrl');
        window.map.removeControl(control);
        return {added, removed: !document.getElementById('third-party'), zoom: window.map.getZoom()};
    });
    check(`[${mode}] zoom control and third-party control contract`, Math.abs(ctl.zoom - zBefore - 1) < 0.01 && ctl.added && ctl.removed, JSON.stringify(ctl));

    // A drag whose button is released where the page cannot see it must not leave the map stuck to the cursor.
    // (The made event must have the id of the real mouse pointer, which differs between browsers: 1 in Chromium, 0 in Firefox.)
    await page.evaluate(() => window.map.getCanvas().addEventListener('pointerdown', e => { window.mouseId = e.pointerId; }, {once: true, capture: true}));
    await page.mouse.move(500, 400); await page.mouse.down(); await page.mouse.move(520, 420, {steps: 3});
    await page.evaluate(() => window.map.getCanvas().dispatchEvent(new PointerEvent('pointermove', {pointerId: window.mouseId ?? 1, pointerType: 'mouse', buttons: 0, clientX: 530, clientY: 430, bubbles: true})));
    await settle(page);
    // The release may start a short glide; wait until the centre has really stopped changing before comparing.
    const c1 = await page.evaluate(async () => { let c = window.map.getCenter(); for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 200)); const n = window.map.getCenter(); if (n.lng === c.lng && n.lat === c.lat) break; c = n; } return c; });
    await page.evaluate(() => window.map.getCanvas().dispatchEvent(new PointerEvent('pointermove', {pointerId: window.mouseId ?? 1, pointerType: 'mouse', buttons: 0, clientX: 700, clientY: 600, bubbles: true})));
    await page.waitForTimeout(300);
    const c2 = await page.evaluate(() => window.map.getCenter());
    await page.mouse.up();
    check(`[${mode}] a drag released out of sight does not stick`, c1.lng === c2.lng && c1.lat === c2.lat);

    // `once` with no listener returns a promise for the event, as in MapLibre GL JS (#33).
    const oncePromise = await page.evaluate(async () => {
        const m = window.map, p = m.once('moveend'), isPromise = p instanceof Promise;
        m.jumpTo({center: m.getCenter(), zoom: m.getZoom() + 0.01});
        const e = await Promise.race([p, new Promise(r => setTimeout(() => r(null), 3000))]);
        return {isPromise, type: e?.type, chained: m.once('idle', () => {}) === m};
    });
    check(`[${mode}] once with no listener returns a promise for the event`, oncePromise.isPromise && oncePromise.type === 'moveend' && oncePromise.chained, JSON.stringify(oncePromise));

    // Runtime style changes and camera helpers from MapLibre's API.
    const api = await page.evaluate(async () => {
        const m = window.map;
        m.addLayer({id: 'test-water-line', type: 'line', source: 'omt', 'source-layer': 'water', paint: {'line-color': '#f0f', 'line-width': 3}}, 'building');
        const order = m.getLayersOrder(), added = order.indexOf('test-water-line') === order.indexOf('building') - 1;
        m.removeLayer('test-water-line');
        const cam = m.cameraForBounds([-74.02, 40.70, -73.99, 40.72], {padding: 40});
        // (The listener comes first: as in MapLibre GL JS, a fit with duration 0 fires moveend during the call; #2340.)
        const fitted = new Promise(r => m.once('moveend', r));
        m.fitBounds([-74.02, 40.70, -73.99, 40.72], {padding: 40, duration: 0});
        await fitted;
        const b = m.getBounds();
        return {added, removed: !m.getLayer('test-water-line'), fits: b.west <= -74.02 && b.east >= -73.99 && b.south <= 40.70 && b.north >= 40.72, zoom: cam.zoom, images: m.listImages().filter(n => n.startsWith('shield|')).length};
    });
    check(`[${mode}] addLayer/removeLayer and fitBounds`, api.added && api.removed && api.fits && api.zoom > 13 && api.zoom < 16, JSON.stringify(api));
    check(`[${mode}] missing-image resolver supplied generated shields`, api.images > 0, `${api.images} shield images`);

    // #203: as in MapLibre, `project()` and `point`/`points` of mouse and touch events are a `Point` with methods.
    const points = await page.evaluate(async () => {
        const m = window.map, c = m.getCanvas(), r = c.getBoundingClientRect(), got = {};
        const off = [m.on('mousemove', e => { got.mouse ??= typeof e.point.dist === 'function' && typeof e.defaultPrevented === 'boolean'; }), m.on('touchstart', e => { got.touch ??= typeof e.point.sub === 'function' && e.points.every(p => typeof p.add === 'function'); })];
        c.dispatchEvent(new PointerEvent('pointermove', {pointerId: window.mouseId ?? 1, pointerType: 'mouse', buttons: 0, clientX: r.left + 300, clientY: r.top + 300, bubbles: true}));
        c.dispatchEvent(new PointerEvent('pointerdown', {pointerId: 31, pointerType: 'touch', isPrimary: true, clientX: r.left + 300, clientY: r.top + 300, button: 0, buttons: 1, bubbles: true}));
        c.dispatchEvent(new PointerEvent('pointerup', {pointerId: 31, pointerType: 'touch', isPrimary: true, clientX: r.left + 300, clientY: r.top + 300, button: 0, buttons: 0, bubbles: true}));
        await new Promise(res => setTimeout(res, 400));
        const p = m.project(m.getCenter());
        got.project = typeof p.dist === 'function' && p.dist(p.add({x: 3, y: 4})) === 5;
        return got;
    });
    check(`[${mode}] project() and the point of mouse and touch events are a Point with methods`, points.mouse && points.touch && points.project, JSON.stringify(points));
    // `originalEvent` of a touch event has the lists of a `TouchEvent`, and `points` of `touchend` has the finger that lifted, as in
    // MapLibre GL JS (#5445): the numbers of `touches`, `changedTouches` and `points` for two fingers down and up are those of 6.23.1.
    const lists = await page.evaluate(async () => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:50px;top:30px;width:300px;height:200px;z-index:99'}));
        const m = new Map({container: el, renderer: window.map.renderer, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [0, 0], zoom: 2, attributionControl: false});
        await new Promise(r => m.once('load', r));
        const got = [], places = [], centers = [], c = m.getCanvas(), at = {41: [100, 80], 42: [200, 120]};
        for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) m.on(type, e => {
            const {touches, targetTouches, changedTouches} = e.originalEvent;
            got.push([type, touches.length, changedTouches.length, e.points.length, targetTouches.length, e.lngLats.length].join());
            places.push(changedTouches[0].identifier + ':' + [...touches].map(t => [t.identifier, t.clientX - 50, t.clientY - 30].map(Math.round).join('/')).join(' ') + '|' + e.points.map(p => Math.round(p.x) + '/' + Math.round(p.y)).join(' '));
            const at = m.project(e.lngLat);
            centers.push([e.point.x, e.point.y, at.x, at.y].map(Math.round).join('/'));
        });
        const send = (type, id) => c.dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', clientX: 50 + at[id][0], clientY: 30 + at[id][1], button: 0, buttons: 1, bubbles: true}));
        send('pointerdown', 41); send('pointerdown', 42); at[42] = [210, 120]; send('pointermove', 42); send('pointerup', 42); send('pointerup', 41);
        send('pointerdown', 41); send('pointerdown', 42); send('pointercancel', 41); send('pointercancel', 42);
        await new Promise(r => setTimeout(r, 50));
        m.remove(); el.remove();
        return {got, places, centers};
    });
    check(`[${mode}] compat: a touch event has touches, targetTouches and changedTouches, and touchend has the point of the finger that lifted (#5445)`,
        lists.got.join(' ') === 'touchstart,1,1,1,1,1 touchstart,2,1,2,2,2 touchmove,2,1,2,2,2 touchend,1,1,1,1,1 touchend,0,1,1,0,1 touchstart,1,1,1,1,1 touchstart,2,1,2,2,2 touchcancel,1,1,1,1,1 touchcancel,0,1,0,0,0'
        && lists.places.slice(0, 5).join() === '41:41/100/80|100/80,42:41/100/80 42/200/120|100/80 200/120,42:41/100/80 42/210/120|100/80 210/120,42:41/100/80|210/120,41:|100/80', JSON.stringify(lists));
    check(`[${mode}] compat: point and lngLat of a touch event of two fingers are the center of the fingers, as in MapLibre GL JS (#5321)`,
        lists.centers.slice(0, 5).join(' ') === '100/80/100/80 150/100/150/100 155/100/155/100 210/120/210/120 100/80/100/80', JSON.stringify(lists.centers));
    // #5321: as in MapLibre GL JS, a key with Ctrl, Alt or Meta does not move the map, and the browser keeps its shortcut.
    const keys = await page.evaluate(async () => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:-2000px;top:0;width:300px;height:200px'}));
        const m = new Map({container: el, renderer: window.map.renderer, style: {version: 8, sources: {}, layers: []}, center: [0, 0], zoom: 2, attributionControl: false}), eased = [];
        await new Promise(r => m.once('load', r));
        m.easeTo = function () { eased.push(1); return this; };
        const press = (key, more) => { const e = new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...more}); eased.length = 0; m.getCanvas().dispatchEvent(e); return eased.length + (e.defaultPrevented ? 'p' : ''); };
        const out = ['ArrowLeft', '='].map(k => [{}, {ctrlKey: true}, {altKey: true}, {metaKey: true}].map(o => press(k, o)).join()).join(' ');
        m.remove(); el.remove();
        return out;
    });
    check(`[${mode}] compat: a key with Ctrl, Alt or Meta does not move the map (#5321)`, keys === '1p,0,0,0 1,0,0,0', keys);
    // Touch gestures, driven with synthetic touch pointers.
    await page.evaluate(() => {
        window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14, bearing: 0, pitch: 0});
        const c = window.map.getCanvas();
        window.touch = (type, id, x, y) => c.dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true}));
        // Moves two fingers from one pair of positions to another over several steps, then lifts them.
        window.twoFingers = async (from, to, steps = 8, rest = 0) => {
            window.touch('pointerdown', 11, ...from[0]); window.touch('pointerdown', 12, ...from[1]);
            for (let i = 1; i <= steps; i++) {
                const t = i / steps, at = k => [from[k][0] + (to[k][0] - from[k][0]) * t, from[k][1] + (to[k][1] - from[k][1]) * t];
                window.touch('pointermove', 11, ...at(0)); window.touch('pointermove', 12, ...at(1));
                await new Promise(r => setTimeout(r, 16));
            }
            // A pause before the lift leaves the zoom inertia of a pinch no sample within 160 ms, as a user who stops before lifting gets none
            // (as in MapLibre GL JS; a fast release zooms on by an amount that depends on how many frames the machine draws).
            if (rest) await new Promise(r => setTimeout(r, rest));
            window.touch('pointerup', 11, ...to[0]); window.touch('pointerup', 12, ...to[1]);
            // Wait for the real state: the gesture is applied a little later in a worker, and a turn that ends near north snaps to it (#1324).
            await new Promise(r => setTimeout(r));
            for (let i = 0; i < 100 && !(window.map.areTilesLoaded() && !window.map.isMoving()); i++) await new Promise(r => setTimeout(r, 50));
        };
        window.cam = () => ({zoom: window.map.getZoom(), bearing: window.map.getBearing(), pitch: window.map.getPitch()});
    });
    await idle(page);
    const t = await page.evaluate(async () => {
        const out = {};
        await window.twoFingers([[400, 350], [600, 350]], [[300, 350], [700, 350]], 8, 250); // spread to twice the distance, and stop before the lift
        out.pinch = window.cam();
        await window.twoFingers([[400, 350], [600, 350]], [[400, 345], [600, 355]], 8, 250); // a slight twist, as any pinch has
        out.smallTwist = window.cam();
        await window.twoFingers([[400, 350], [600, 350]], [[430, 280], [570, 420]]); // a deliberate turn
        out.turn = window.cam();
        window.map.jumpTo({bearing: 0});
        await window.twoFingers([[450, 400], [550, 400]], [[450, 320], [550, 320]]); // both fingers up together
        out.tilt = window.cam();
        // Both fingers up together by 36 px, by 1 to 6 px in each touch move (#5916).
        out.tilts = {};
        for (const px of [1, 2, 3, 4, 6]) {
            window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14, bearing: 0, pitch: 0});
            await window.twoFingers([[450, 400], [550, 400]], [[450, 364], [550, 364]], 36 / px, 250);
            out.tilts[px] = [window.cam().pitch, window.map.getCenter().lat].map(v => +v.toFixed(4));
        }
        // A jump and a tilt in one frame that end at the camera before the jump: the map keeps that camera, and the page has it too.
        out.again = [];
        for (let k = 0; k < 2; k++) {
            window.map.jumpTo({pitch: 0});
            window.touch('pointerdown', 11, 450, 400); window.touch('pointerdown', 12, 550, 400);
            for (let y = 396; y >= 364; y -= 4) { window.touch('pointermove', 11, 450, y); window.touch('pointermove', 12, 550, y); }
            await new Promise(r => setTimeout(r, 250));
            window.touch('pointerup', 11, 450, 364); window.touch('pointerup', 12, 550, 364);
            for (let i = 0; i < 40 && Math.abs(window.cam().pitch - 18) > 0.01; i++) await new Promise(r => setTimeout(r, 50));
            out.again.push(+window.cam().pitch.toFixed(4));
        }
        window.map.jumpTo({pitch: 0, zoom: 14});
        // Waits until the engine has run every command (the map reports its tiles loaded only for the newest command)
        // and, with `expect`, until the zoom is near that value (a double tap starts its ease after the listeners of
        // dblclick). A fixed time is not sufficient when software rendering is slow (#2375).
        const still = async (expect) => {
            for (let i = 0; i < 300; i++) {
                await new Promise(r => setTimeout(r, 50));
                if (window.map.areTilesLoaded() && !window.map.isMoving() && (expect === undefined || Math.abs(window.cam().zoom - expect) < 0.02)) break;
            }
        };
        // The two taps of a double tap are sent in one task: a timer between them can last longer than the 500 ms of a
        // double tap on a loaded runner.
        const tap = (x, y) => { window.touch('pointerdown', 11, x, y); window.touch('pointerup', 11, x, y); };
        tap(500, 350); tap(500, 350);
        await still(15);
        out.doubleTap = window.cam();
        window.touch('pointerdown', 11, 450, 350); window.touch('pointerdown', 12, 550, 350); window.touch('pointerup', 11, 450, 350); window.touch('pointerup', 12, 550, 350);
        await still(14);
        out.twoFingerTap = window.cam();
        tap(500, 350);
        window.touch('pointerdown', 11, 500, 350);
        for (let y = 350; y <= 450; y += 10) { window.touch('pointermove', 11, 500, y); await new Promise(r => setTimeout(r, 16)); }
        window.touch('pointerup', 11, 500, 450);
        await still();
        out.tapDrag = window.cam();
        return out;
    });
    check(`[${mode}] touch: pinch zooms without rotating on a slight twist`, Math.abs(t.pinch.zoom - 15) < 0.05 && Math.abs(t.pinch.bearing) < 1e-6 && Math.abs(t.smallTwist.bearing) < 1e-6, JSON.stringify([t.pinch, t.smallTwist]));
    check(`[${mode}] touch: a deliberate twist rotates, two fingers moving up tilts`, Math.abs(t.turn.bearing) > 10 && t.tilt.pitch > 20 && Math.abs(t.tilt.bearing) < 0.01, JSON.stringify([t.turn, t.tilt]));
    // (The map panned, with a pitch of 0, for 1, 2 and 4 px. MapLibre GL JS tilts by half a degree for each pixel.)
    check(`[${mode}] touch: two fingers that move up slowly tilt the map and do not pan it (#5916)`, Object.values(t.tilts).every(([pitch, lat]) => Math.abs(pitch - 18) < 0.01 && Math.abs(lat - 40.7085) < 1e-6), JSON.stringify(t.tilts));
    check(`[${mode}] touch: a tilt in the frame of a jump that ends at the camera before the jump gives the page its pitch (#5942)`, t.again.join() === '18,18', JSON.stringify(t.again));
    check(`[${mode}] touch: double-tap zooms in, two-finger tap zooms out, tap-and-drag zooms`, Math.abs(t.doubleTap.zoom - 15) < 0.02 && Math.abs(t.twoFingerTap.zoom - 14) < 0.02 && t.tapDrag.zoom > 14.5, JSON.stringify([t.doubleTap.zoom, t.twoFingerTap.zoom, t.tapDrag.zoom]));
    // #5930: the pan of two fingers is a drag of `dragPan`, and their zoom and turn are of `touchZoomRotate`: each goes on without the other. A tilt is
    // no drag. (The cameras and the events are those of MapLibre GL JS 6.23.1 for the same touches in Chromium: zoom, longitude, latitude, bearing, pitch.)
    const handlers = {
        'a pinch that pans fires movestart before dragstart, and drag after move': {at: 'all', cam: [3.638, 2.554, 33.091, -27.502, 0], events: 'movestart dragstart zoomstart rotatestart dragend zoomend rotateend moveend', drags: true},
        'a tilt fires no drag event': {at: 'up', cam: [2.5, 10, 30, 0, 36], events: 'movestart pitchstart pitchend moveend', drags: false},
        'with dragPan off, a pinch zooms and turns, and does not pan (#5920)': {at: 'all', off: 'dragPan', cam: [3.638, 7.873, 29.989, -27.502, 0], events: 'movestart zoomstart rotatestart zoomend rotateend moveend', drags: false},
        'with touchZoomRotate off, two fingers pan': {at: 'all', off: 'touchZoomRotate', cam: [2.5, 2.542, 35.028, 0, 0], events: 'movestart dragstart dragend moveend', drags: true},
        // (`held`: each touch move is `defaultPrevented`. The canvas has `touch-action: pinch-zoom` then, and the browser would take the two fingers.)
        'with touchZoomRotate and touchPitch off, two fingers pan': {at: 'all', off: 'touchZoomRotate touchPitch', cam: [2.5, 2.542, 35.028, 0, 0], events: 'movestart dragstart dragend moveend', drags: true, held: true},
        // (A pan on the globe changes the zoom with the latitude. It fired a pair of `zoomstart` and `zoomend` for each touch move. MapLibre GL JS
        // has the same camera and fires no zoom event.)
        'on the globe with touchZoomRotate off, the zoom ends once': {at: 'pan', off: 'touchZoomRotate', from: 5, globe: true, cam: [2.393, -4.073, 36.456, 0, 0], events: 'movestart dragstart zoomstart dragend zoomend moveend', drags: true},
        'with dragPan off, two fingers that keep their distance fire nothing': {at: 'pan', off: 'dragPan', cam: [2.5, 10, 30, 0, 0], events: '', drags: false},
        'touchZoomRotate.disable() during a pinch ends the zoom, and the pan goes on (#5921)': {at: 'all', off: 'touchZoomRotate', from: 7, cam: [3.178, 3.008, 33.952, 0, 0], events: 'movestart dragstart zoomstart zoomend dragend moveend', drags: true},
        'the zoom also ends once when the last step of the zoom and the next move come in one frame (#5921)': {at: 'all', off: 'touchZoomRotate', from: 7, quick: true, cam: [3.178, 3.008, 33.952, 0, 0], events: 'movestart dragstart zoomstart zoomend dragend moveend', drags: true},
        'with touchPitch off, two fingers that move up pan': {at: 'up', off: 'touchPitch', cam: [2.5, 10, 21.965, 0, 0], events: 'movestart dragstart dragend moveend', drags: true},
    };
    const handled = await page.evaluate(async ([renderer, handlers]) => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {}, wait = n => new Promise(f => setTimeout(f, n));
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
        const m = new mod.Map({container: el, renderer, center: [10, 30], zoom: 2.5, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
        await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
        const c = m.getCanvas(), send = (type, id, [x, y]) => c.dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', isPrimary: id === 51, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true}));
        const ways = {
            all: i => { const x = 150 + 5 * i, y = 180 + 4 * i, d = 50 + 5 * i, a = .08 * i; return [[x - d * Math.cos(a), y - d * Math.sin(a)], [x + d * Math.cos(a), y + d * Math.sin(a)]]; },
            up: i => [[150, 260 - 6 * i], [250, 260 - 6 * i]],
            pan: i => [[100 + 9 * i, 180 + 5 * i], [200 + 9 * i, 180 + 5 * i]],
        };
        let log = [];
        for (const type of ['movestart', 'move', 'moveend', 'dragstart', 'drag', 'dragend', 'zoomstart', 'zoomend', 'rotatestart', 'rotateend', 'pitchstart', 'pitchend']) m.on(type, () => log.push(type));
        for (const [name, {at, off, from = 0, quick, globe, cam: want}] of Object.entries(handlers)) {
            const disable = () => { for (const h of off.split(' ')) m[h].disable(); };
            m.setProjection({type: globe ? 'globe' : 'mercator'});
            let held = true;
            for (const h of ['dragPan', 'touchZoomRotate', 'touchPitch']) m[h].enable();
            m.jumpTo({center: [10, 30], zoom: 2.5, bearing: 0, pitch: 0}); await wait(80);
            log = [];
            if (off && !from) disable();
            ways[at](0).forEach((p, k) => send('pointerdown', 51 + k, p));
            for (let i = 1; i <= 12; i++) {
                if (off && i === from) disable();
                ways[at](i).forEach((p, k) => send('pointermove', 51 + k, p));
                const touches = ways[at](i).map(([clientX, clientY], k) => ({identifier: 51 + k, clientX, clientY, target: c}));
                if (c.dispatchEvent(Object.assign(new Event('touchmove', {bubbles: true, cancelable: true}), {touches}))) held = false;
                if (quick && i === from - 1) continue; // (the next move comes in the same frame)
                await new Promise(requestAnimationFrame); await wait(10);
            }
            await wait(300);
            // (The worker reports a step in its next animation frame, which comes late while the GPU process is busy. The page sends each step after a
            // frame of its own, so that only the last step can be missing here: it is awaited, and a step that is lost never comes; #6108.)
            const read = () => [m.getZoom(), m.getCenter().lng, m.getCenter().lat, m.getBearing(), m.getPitch()].map(v => +v.toFixed(3)), rested = performance.now();
            let cam = read();
            while (cam.some((v, i) => Math.abs(v - want[i]) >= 0.01) && performance.now() - rested < 10000) { await wait(20); cam = read(); }
            const waited = Math.round(performance.now() - rested);
            ways[at](12).forEach((p, k) => send('pointerup', 51 + k, p));
            for (let i = 0; i < 100 && log.at(-1) !== 'moveend'; i++) await wait(20);
            const first = log.indexOf('drag');
            out[name] = {cam, waited, held, events: log.filter(t => t !== 'move' && t !== 'drag').join(' '), drags: first >= 0, late: first < 0 || log.lastIndexOf('move', first) >= 0};
        }
        m.remove(); el.remove();
        return out;
    }, [mode, handlers]);
    for (const [name, want] of Object.entries(handlers)) {
        const got = handled[name];
        check(`[${mode}] touch: ${name}${/#/.test(name) ? '' : ' (#5930)'}`, got.cam.every((v, i) => Math.abs(v - want.cam[i]) < 0.01) && got.events === want.events && got.drags === want.drags && got.late && (!want.held || got.held), JSON.stringify(got));
    }
    // #4697: a pinch near a point that the camera follows (`follow` of the description) zooms around the point and keeps the
    // follow: the center is the point in each frame of the pinch and of its zoom inertia, and the map calls no `onFollowEnd`.
    // A pinch far from the point zooms around the fingers and ends the follow, as before. The point drives east at 100 m/s
    // (about 85 px/s at zoom 16), so a camera that stops following is meters off within a frame or two. The error is
    // against the true position at the time of the frame of each report (`cameraAt`), as in the check of #4523.
    // (A page of its own, with a map of 400 × 300 px at the top left: the fingers are in the coordinates of the map.)
    const followPinch = async (near, pause = false) => {
        const p = await browser.newPage({viewport: {width: 600, height: 400}});
        try {
            if (process.env.CPU_THROTTLE) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', {rate: Number(process.env.CPU_THROTTLE)});
            await p.goto(`${origin}/bench`);
            return await p.evaluate(async ([near, renderer, pause]) => {
                const lib = await import('/dist/map-jr-gl.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                const LNG = 10, SPEED = 100, M = 40075016.686 / 360, frame = () => new Promise(r => requestAnimationFrame(r)), wait = ms => new Promise(r => setTimeout(r, ms));
                let T0 = 0, ended = 0, step = 0, endedAt, under;
                // Two fingers 60 px apart spread to 180 px in 12 frames and lift in the frame after the last move, so that the zoom
                // inertia goes on (a loaded runner can lift late, with no inertia). With `pause`, they rest 300 ms first. Near: their midpoint is 20 px from the point at the center. Far: it is at (80, 70).
                // 'slight': two fingers far from the point turn by 11°, below the threshold of each axis, and nothing moves the map.
                const mx = near === true ? 220 : 80, my = near === true ? 160 : 70, at = i => near === 'slight' ? [[mx - 30, my - i / 2], [mx + 30, my + i / 2]] : [[mx - 30 - i * 5, my], [mx + 30 + i * 5, my]];
                const truth = now => LNG + SPEED * (now - T0) / 1000 / M;
                const located = () => ({type: 'Feature', id: 'car', properties: {speed: SPEED, heading: 90}, geometry: {type: 'Point', coordinates: [truth(performance.now()), 0]}});
                const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, renderer, attribution: false, initialView: {center: [LNG, 0], zoom: 16},
                    sources: {car: {type: 'geojson', live: {glide: 1000, extrapolate: 20000}}}, layers: [{id: 'car', type: 'circle', source: 'car'}], data: {car: {type: 'FeatureCollection', features: []}},
                    follow: {source: 'car', id: 'car'}, onFollowEnd: () => { ended++; endedAt ??= step; under ??= host._map.unproject([mx, my]); }});
                await new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('no idle within 20 s')), 20000), off = host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(t); off(); resolve(); } }); if (host.state.get().idle) { clearTimeout(t); resolve(); } });
                T0 = performance.now();
                host.patch({data: {car: located()}});
                // (The blend of `glide` to the path of the point ends after 1 s.)
                await wait(1500);
                const errors = [], times = [], off = host.state.subscribe(s => s.view.center, c => { const at = host._map.cameraAt - Date.now() + performance.now(); times.push(at); errors.push(+(Math.abs(c[0] - truth(at)) * M).toFixed(1)); });
                const c = host._map.getCanvas(), zoom = host.state.get().view.zoom;
                const send = (type, i) => at(i).forEach(([x, y], k) => c.dispatchEvent(new PointerEvent(type, {pointerId: 70 + k, pointerType: 'touch', isPrimary: !k, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true})));
                send('pointerdown', 0);
                for (let i = 1; i <= 12; i++) { await frame(); step = i; send('pointermove', i); }
                await frame();
                if (pause) await wait(300);
                step = 'up'; send('pointerup', 12);
                const reports = errors.length, upAt = performance.now();
                // (Waits for a report whose frame is at least 1 s after the release: a follow that stopped never sends one. A loaded
                // runner delivers a report up to about 1.6 s after its frame, so the check does not read the camera at the time of reading.)
                for (let i = 0; i < 400 && !(times.length && times[times.length - 1] >= upAt + 1000); i++) await wait(50);
                off();
                const late = times.length && times[times.length - 1] >= upAt + 1000 ? errors[errors.length - 1] : null;
                // (The place under the fingers when the follow ends stays under them: the pinch then zooms around the fingers.)
                const v = host.state.get().view, slip = under && host._map.project(under);
                const out = {errors: errors.length, afterUp: errors.length - reports, late, most: Math.max(...errors), last: errors[errors.length - 1], zoomed: +(v.zoom - zoom).toFixed(2), ended, endedAt, slip: slip && +Math.hypot(slip.x - mx, slip.y - my).toFixed(1), renderer: host.state.get().renderer};
                host.destroy(); el.remove();
                return out;
            }, [near, mode, pause]);
        } catch (e) { return {error: String(e)}; } finally { await p.close(); }
    };
    const nearPinch = await followPinch(true), farPinch = await followPinch(false), pausedPinch = await followPinch(true, true), slight = await followPinch('slight');
    // (`late`: the error of the last report, whose frame is at least 1 s after the release, against the point at the time of
    // that frame; null when the follow sent none. The checks do not count frames, which a loaded runner draws fewer of.)
    const keeps = r => r.errors > 0 && r.afterUp > 0 && r.most < 3 && r.late !== null && r.late < 3 && r.zoomed > 1 && r.ended === 0;
    check(`[${mode}] follow: a pinch near the followed point zooms around it, keeps it at the center in each frame and through its zoom inertia, and calls no onFollowEnd (#4697)`,
        keeps(nearPinch), JSON.stringify(nearPinch));
    // A pinch that rests before the release has no zoom inertia. The follow goes on after it, and the page reports each of its
    // frames (#4697: in the merge queue the page dropped them, because the release had silenced the reports of older commands).
    check(`[${mode}] follow: a pinch near the followed point that rests before the release keeps the follow, and the view of the state follows the point after it (#4697)`,
        keeps(pausedPinch), JSON.stringify(pausedPinch));
    check(`[${mode}] follow: two fingers far from the followed point that do not move the map keep the follow (#5894)`,
        slight.errors > 0 && slight.afterUp > 0 && slight.late !== null && slight.late < 3 && slight.zoomed === 0 && slight.ended === 0, JSON.stringify(slight));
    check(`[${mode}] follow: a pinch far from the followed point zooms around the fingers and ends the follow with onFollowEnd (#4697)`,
        farPinch.zoomed > 1 && farPinch.ended === 1 && typeof farPinch.endedAt === 'number' && farPinch.slip < 3 && farPinch.last > 10, JSON.stringify(farPinch));
    // #4698: while the camera follows a moving point, a move that sets no center keeps the follow and happens around the
    // point: the zoom buttons, the compass (a click and a drag), the keys `+`, `-` and Shift with an arrow, and a double click
    // away from the point. An arrow key without Shift pans, and ends the follow. The point drives east at 100 m/s, as in the
    // check of #4697, and each step gives the largest distance between the center and the true position of the point
    // during the step (`most`, meters), the zoom, the bearing and that distance (`late`) in the first report of a frame 1 s or
    // more after the step, and the count of `onFollowEnd`. Each report is measured at the time of its frame (`cameraAt`):
    // a report can reach the page more than a second after its frame on a loaded runner (#4713). A camera that stopped
    // following sends no such report. The checks do not count frames, which a loaded runner draws fewer of.
    const followControls = async () => {
        const p = await browser.newPage({viewport: {width: 600, height: 400}});
        try {
            if (process.env.CPU_THROTTLE) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', {rate: Number(process.env.CPU_THROTTLE)});
            await p.goto(`${origin}/bench`);
            return await p.evaluate(async renderer => {
                const lib = await import('/dist/map-jr-gl.js'), {navigation} = await import('/dist/controls.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                const LNG = 10, SPEED = 100, M = 40075016.686 / 360, wait = ms => new Promise(r => setTimeout(r, ms));
                let T0 = 0, ended = 0, reports = [];
                const truth = now => LNG + SPEED * (now - T0) / 1000 / M;
                const located = () => ({type: 'Feature', id: 'car', properties: {speed: SPEED, heading: 90}, geometry: {type: 'Point', coordinates: [truth(performance.now()), 0]}});
                const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, renderer, attribution: false, initialView: {center: [LNG, 0], zoom: 16},
                    sources: {car: {type: 'geojson', live: {glide: 1000, extrapolate: 20000}}}, layers: [{id: 'car', type: 'circle', source: 'car'}], data: {car: {type: 'FeatureCollection', features: []}},
                    controls: [navigation()], follow: {source: 'car', id: 'car'}, onFollowEnd: () => { ended++; }});
                await new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('no idle within 20 s')), 20000), off = host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(t); off(); resolve(); } }); if (host.state.get().idle) { clearTimeout(t); resolve(); } });
                T0 = performance.now();
                host.patch({data: {car: located()}});
                // (The blend of `glide` to the path of the point ends after 1 s.)
                await wait(1500);
                const off = host.state.subscribe(s => s.view, v => { const at = host._map.cameraAt - Date.now() + performance.now(); reports.push({at, error: Math.abs(v.center[0] - truth(at)) * M, zoom: v.zoom, bearing: v.bearing}); });
                const c = host._map.getCanvas(), button = name => el.querySelector(`.map-jr-ctrl-${name}`), steps = {};
                const key = (k, shiftKey = false) => c.dispatchEvent(new KeyboardEvent('keydown', {key: k, shiftKey, bubbles: true, cancelable: true}));
                const pointer = (target, type, x, y) => target.dispatchEvent(new PointerEvent(type, {pointerId: 9, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true}));
                // (A step waits up to 5 s for a report of a frame 1 s or more after it: the ease takes 300 ms, and a loaded runner
                // can start it late. The step of the arrow key waits for `onFollowEnd` instead.)
                const step = async (name, act, ends = false) => {
                    reports = [];
                    const t = performance.now();
                    await act();
                    let r;
                    for (let i = 0; i < 50 && !(r = reports.find(r => r.at >= t + 1000)) && !(ends && ended); i++) await wait(100);
                    steps[name] = {most: reports.length ? +Math.max(...reports.map(r => r.error)).toFixed(1) : null, reports: reports.length, late: r && +r.error.toFixed(1), zoom: r && +r.zoom.toFixed(2), bearing: r && +r.bearing.toFixed(1), ended};
                };
                await step('zoomIn', () => button('zoom-in').click());
                await step('zoomOut', () => button('zoom-out').click());
                await step('shiftLeft', () => key('ArrowLeft', true));
                await step('compass', () => button('compass').click());
                await step('plus', () => key('+'));
                await step('minus', () => key('-'));
                // (A drag of 50 px to the left on the compass turns the map by 20°: 0.4° a pixel.)
                await step('compassDrag', async () => { const b = button('compass'), r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; pointer(b, 'pointerdown', x, y); for (let i = 1; i <= 5; i++) { await wait(20); pointer(b, 'pointermove', x - i * 10, y); } pointer(b, 'pointerup', x - 50, y); });
                // (A double click at (80, 70), far from the point at the center: the zoom is around the point.)
                await step('dblclick', () => { pointer(c, 'pointerdown', 80, 70); c.dispatchEvent(new MouseEvent('dblclick', {clientX: 80, clientY: 70, bubbles: true, cancelable: true})); pointer(c, 'pointerup', 80, 70); });
                await step('arrow', () => key('ArrowRight'), true);
                off();
                const out = {steps, renderer: host.state.get().renderer};
                host.destroy(); el.remove();
                return out;
            }, mode);
        } catch (e) { return {error: String(e)}; } finally { await p.close(); }
    };
    const fc = await followControls(), fs = fc.steps ?? {}, kept = (s, zoom, bearing) => !!s && s.most < 3 && s.late != null && s.late < 3 && Math.abs(s.zoom - zoom) < 0.02 && Math.abs(s.bearing - bearing) < 0.5 && s.ended === 0;
    check(`[${mode}] follow: the zoom buttons and a click on the compass zoom or turn around the followed point and call no onFollowEnd (#4698)`,
        kept(fs.zoomIn, 17, 0) && kept(fs.zoomOut, 16, 0) && kept(fs.shiftLeft, 16, -15) && kept(fs.compass, 16, 0), JSON.stringify(fc));
    check(`[${mode}] follow: the keys + and - and Shift with an arrow, a drag of the compass and a double click keep the follow around the point, and an arrow key pans and ends it (#4698)`,
        kept(fs.plus, 17, 0) && kept(fs.minus, 16, 0) && kept(fs.compassDrag, 16, 20) && kept(fs.dblclick, 17, 20) && fs.arrow?.ended === 1, JSON.stringify(fc));
    // #5960: a tap of two fingers and the second tap of a double tap that the browser cancels (`pointercancel`) do not zoom, as in MapLibre GL JS.
    // (`touchend` and `touchcancel`: the browser tells the end of the touch with that event only, as Safari on iOS can, #3837. Only Chromium constructs Touch objects.)
    const canceled = await page.evaluate(async ends => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {}, wait = n => new Promise(r => setTimeout(r, n));
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:50px;top:30px;width:300px;height:200px;z-index:99'}));
        const m = new Map({container: el, renderer: window.map.renderer, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [0, 0], zoom: 3, attributionControl: false});
        await new Promise(r => m.once('load', r));
        const send = (type, ...ids) => ids.forEach(id => m.getCanvas().dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', isPrimary: id === 41, clientX: 150 + (id - 41) * 100, clientY: 130, button: 0, buttons: type === 'pointerdown' ? 1 : 0, bubbles: true})));
        const finish = (end, ...ids) => end.startsWith('pointer') ? send(end, ...ids) : m.getCanvas().dispatchEvent(new TouchEvent(end, {touches: [], targetTouches: [], changedTouches: ids.map(identifier => new Touch({identifier, target: m.getCanvas(), clientX: 150, clientY: 130})), bubbles: true, cancelable: true}));
        for (const end of ends) for (const kind of ['two', 'double']) {
            m.jumpTo({zoom: 3}); await wait(600);
            if (kind === 'two') { send('pointerdown', 41, 42); finish(end, 41, 42); } else { send('pointerdown', 41); send('pointerup', 41); send('pointerdown', 41); finish(end, 41); }
            await wait(100);
            for (let i = 0; i < 100 && m.isMoving(); i++) await wait(50);
            out[`${kind} ${end}`] = +m.getZoom().toFixed(3);
        }
        m.remove(); el.remove();
        return out;
    }, ['pointerup', 'pointercancel', ...browserName === 'chromium' ? ['touchend', 'touchcancel'] : []]);
    check(`[${mode}] touch: a tap of two fingers and a double tap that the browser cancels do not zoom (#5960)`,
        Object.entries(canceled).length >= 4 && Object.entries(canceled).every(([k, zoom]) => zoom === (k.endsWith('cancel') ? 3 : k.startsWith('two') ? 2 : 4)), JSON.stringify(canceled));
    // #3837: a touch that ends with touchend and no pointerup or pointercancel (Safari on iOS) does not stay down: the next
    // touch of one finger drags the map and does not pinch against the lost finger. The touch identifiers are the pointer ids
    // as in WebKit, and then other numbers, as in Chromium.
    const lostName = `[${mode}] touch: a finger that lifts with no pointerup does not stay down, and the next one-finger drag pans (#3837)`;
    if (browserName !== 'chromium') skip(lostName, 'the page dispatches TouchEvent with Touch objects, which only Chromium constructs');
    else {
        const lost = await page.evaluate(async () => {
            const c = window.map.getCanvas(), r = c.getBoundingClientRect(), out = [];
            const fingers = (type, ids) => { const list = ids.map(([id, x, y]) => new Touch({identifier: id, target: c, clientX: x, clientY: y})); c.dispatchEvent(new TouchEvent(type, {touches: list, targetTouches: list, changedTouches: list, bubbles: true, cancelable: true})); };
            const still = async () => { await new Promise(res => setTimeout(res, 50)); for (let i = 0; i < 300 && !(window.map.areTilesLoaded() && !window.map.isMoving()); i++) await new Promise(res => setTimeout(res, 50)); };
            for (const shift of [0, -11]) {
                window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14, bearing: 0, pitch: 0});
                await still();
                // A pinch whose second finger lifts with pointerup, and whose first lifts with touchend only.
                window.touch('pointerdown', 11, 450, 350); fingers('touchstart', [[11 + shift, 450, 350]]);
                window.touch('pointerdown', 12, 550, 350); fingers('touchstart', [[11 + shift, 450, 350], [12 + shift, 550, 350]]);
                for (let d = 10; d <= 60; d += 10) { window.touch('pointermove', 11, 450 - d, 350); window.touch('pointermove', 12, 550 + d, 350); await new Promise(res => setTimeout(res, 16)); }
                window.touch('pointerup', 12, 610, 350); fingers('touchend', [[11 + shift, 390, 350]]);
                fingers('touchend', []);
                await still();
                // Then one finger drags 80 pixels down, and stops before it lifts.
                const at = window.map.unproject([500 - r.left, 350 - r.top]), zoom = window.map.getZoom();
                window.touch('pointerdown', 13, 500, 350); fingers('touchstart', [[13 + shift, 500, 350]]);
                for (let y = 360; y <= 430; y += 10) { window.touch('pointermove', 13, 500, y); await new Promise(res => setTimeout(res, 16)); }
                await new Promise(res => setTimeout(res, 250));
                window.touch('pointerup', 13, 500, 430); fingers('touchend', []);
                await still();
                const p = window.map.project(at);
                out.push({zoomed: +(window.map.getZoom() - zoom).toFixed(3), x: +(p.x + r.left).toFixed(1), y: +(p.y + r.top).toFixed(1)});
            }
            return out;
        });
        check(lostName, lost.every(o => Math.abs(o.zoomed) < 0.01 && Math.abs(o.x - 500) < 3 && Math.abs(o.y - 430) < 3), JSON.stringify(lost));
    }
    // #4912: a mouse press at the creation of the map, before its first frame, starts a drag in both entries.
    for (const entry of ['compat', 'main API']) {
        const early = await browser.newPage({viewport: {width: 1000, height: 700}});
        try {
            await early.route('**/early-press.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><div id="m" style="position:absolute;inset:0"></div>'}));
            await early.goto(`${origin}/early-press.html`);
            await early.mouse.move(500, 350);
            await early.evaluate(async ({entry, mode}) => {
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#9cf'}}]};
                if (entry === 'compat') {
                    const lib = await import('/dist/map-jr-gl-maplibre-compat.js');
                    window.lng = () => window.early.getCenter().lng;
                    window.early = new lib.Map({container: 'm', style, center: [0, 0], zoom: 3, renderer: mode, attributionControl: false});
                } else {
                    const lib = await import('/dist/map-jr-gl.js');
                    window.lng = () => window.early.state.get().view.center[0];
                    window.early = lib.createMap('m', {style, initialView: {center: [0, 0], zoom: 3}, renderer: mode, attribution: false});
                }
            }, {entry, mode});
            await early.mouse.down();
            for (let i = 1; i <= 60; i++) { await early.mouse.move(500 - i * 5, 350 - i * 2); await early.waitForTimeout(16); }
            await early.mouse.up();
            const lng = await early.evaluate(() => window.lng());
            check(`[${mode}] ${entry}: a press before the first frame starts a drag`, lng > 1, `the longitude is ${lng}, from 0`);
        } finally { await early.close(); }
    }
    // #4979: the map falls back to the main thread (a browser with no WebGL in a worker, such as WebKit on Linux) while a pointer is
    // down. The canvas is another element then, and the gesture goes on there: the whole movement counts, and the release ends it. The
    // scripts of the workers wait here until the first half of the gesture is done, so that the fall back always comes in the middle.
    if (mode === 'worker') for (const entry of ['compat', 'main API']) for (const kind of ['drag', 'release at once', 'right button', 'Shift box', 'finger', 'pinch']) {
        const name = `[worker] ${entry}: a fall back to the main thread during a gesture keeps it and its release ends it, ${kind} (#4979)`;
        const touch = kind === 'finger' || kind === 'pinch';
        if (touch && browserName !== 'chromium') { skip(name, noCDP); continue; }
        const swap = await browser.newPage({viewport: {width: 1000, height: 700}});
        let open;
        const gate = new Promise(r => { open = r; });
        try {
            if (process.env.CPU_THROTTLE) await (await swap.context().newCDPSession(swap)).send('Emulation.setCPUThrottlingRate', {rate: Number(process.env.CPU_THROTTLE)});
            if (!process.env.NO_WORKER_WEBGL) await noWorkerWebGLOn(swap); // (the variable already does it)
            await swap.route('**/swap.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><style>body{margin:0}</style><div id="m" style="position:absolute;inset:0;touch-action:none"></div>'}));
            await swap.route('**/map-jr-gl-worker.js', async r => { await gate; await r.continue().catch(() => {}); });
            await swap.goto(`${origin}/swap.html`);
            if (await swap.evaluate(() => typeof OffscreenCanvas === 'undefined')) { skip(name, 'no OffscreenCanvas in the page: the map does not start a worker engine'); continue; }
            await swap.evaluate(async entry => {
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#9cf'}}]};
                const s = window.swap = {log: []};
                if (entry === 'compat') {
                    const lib = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const m = s.map = new lib.Map({container: 'm', style, center: [0, 0], zoom: 3, renderer: 'worker', attributionControl: false});
                    for (const type of ['dragstart', 'dragend', 'boxzoomend']) m.on(type, () => s.log.push(type));
                    s.view = () => ({x: m.project([0, 0]).x, zoom: m.getZoom(), bearing: m.getBearing(), moving: m.isMoving()});
                } else {
                    const lib = await import('/dist/map-jr-gl.js');
                    const m = s.map = lib.createMap('m', {style, initialView: {center: [0, 0], zoom: 3}, renderer: 'worker', attribution: false});
                    for (const type of ['dragstart', 'dragend', 'boxzoomend']) m.listen(type, () => s.log.push(type));
                    s.view = () => { const {view, moving} = m.state.get(); return {x: m.project([0, 0]).x, zoom: view.zoom, bearing: view.bearing, moving}; };
                }
                s.canvas = document.querySelector('#m canvas');
            }, entry);
            const cdp = touch && await swap.context().newCDPSession(swap), finger = (type, ...xs) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: xs.map((x, id) => ({x, y: 350, id}))});
            const to = async (a, b) => { for (let i = 1; i <= 5; i++) { const x = a + (b - a) * i / 5; if (touch) await finger('touchMove', x); else await swap.mouse.move(x, kind === 'Shift box' ? 350 + (x - 500) / 2 : 350); await swap.waitForTimeout(16); } };
            if (touch) await finger('touchStart', 500);
            else {
                await swap.mouse.move(500, 350);
                if (kind === 'Shift box') await swap.keyboard.down('Shift');
                await swap.mouse.down({button: kind === 'right button' ? 'right' : 'left'});
            }
            // (A pinch has its second finger after the fall back.)
            if (kind !== 'pinch') await to(500, 550);
            const early = await swap.evaluate(() => document.querySelector('#m canvas') === window.swap.canvas);
            open();
            await swap.waitForFunction(() => document.querySelector('#m canvas') !== window.swap.canvas, null, {polling: 5, timeout: 30000});
            if (kind === 'pinch') {
                await finger('touchStart', 500, 600);
                for (let d = 10; d <= 100; d += 10) { await finger('touchMove', 500 - d / 2, 600 + d / 2); await swap.waitForTimeout(16); }
            } else if (kind !== 'release at once') await to(550, 600);
            // (A pause before the release, so that the drag ends without inertia.)
            if (kind !== 'release at once') await swap.waitForTimeout(300);
            if (touch) await finger('touchEnd'); else await swap.mouse.up({button: kind === 'right button' ? 'right' : 'left'});
            if (kind === 'Shift box') await swap.keyboard.up('Shift');
            const rest = () => swap.waitForFunction(() => { const w = window.swap, v = w.view(), pose = JSON.stringify(v); if (pose !== w.pose) { w.pose = pose; w.at = performance.now(); } return !v.moving && performance.now() - w.at > 500; }, null, {polling: 50, timeout: 20000}).catch(() => {});
            await rest();
            const end = await swap.evaluate(() => window.swap.view());
            // Nothing stays stuck: the pointer moves on with no button down, and the map stays.
            if (!touch) { await swap.mouse.move(300, 200, {steps: 5}); await rest(); }
            const after = await swap.evaluate(() => ({...window.swap.view(), log: window.swap.log.join(), box: document.querySelectorAll('[class*=boxzoom]').length}));
            const still = !after.moving && Math.abs(after.x - end.x) < 0.1 && Math.abs(after.bearing - end.bearing) < 0.1 && Math.abs(after.zoom - end.zoom) < 0.01 && after.box === 0;
            const x = kind === 'release at once' ? 550 : 600;
            const right = kind === 'right button' ? Math.abs(Math.abs(end.bearing) - 80) < 1 && after.log === ''
                : kind === 'Shift box' ? end.zoom > 4 && after.log === 'boxzoomend'
                : kind === 'pinch' ? Math.abs(end.zoom - 4) < 0.15
                : (kind === 'release at once' ? end.x > x - 2 : Math.abs(end.x - x) < 2) && after.log === 'dragstart,dragend';
            check(name, early && still && right, JSON.stringify({early, end, after}));
        } finally { open(); await swap.close(); }
    }

    // #5498: the rates of the zoom gestures: setZoomRate and setWheelZoomRate of scrollZoom, setZoomRate and setZoomThreshold of
    // touchZoomRotate. The same events zoom each library to the same level.
    {
        const run = lib => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:1000'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 6, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}}), out = {}, wait = t => new Promise(r => setTimeout(r, t));
            await new Promise(r => m.once('idle', r));
            const canvas = m.getCanvas(), down = new Map();
            // (MapLibre GL JS listens to touch events, and this library to pointer events. Firefox and WebKit on a desktop have no constructor of Touch, so the touches are plain objects.)
            const touch = (type, points) => {
                if (lib === 'ml') {
                    const list = points.map(([x, y], i) => ({identifier: i, target: canvas, clientX: x, clientY: y}));
                    const all = type === 'touchend' ? [] : list;
                    canvas.dispatchEvent(Object.assign(new Event(type, {bubbles: true, cancelable: true}), {touches: all, targetTouches: all, changedTouches: list}));
                } else points.forEach(([x, y], i) => canvas.dispatchEvent(new PointerEvent({touchstart: 'pointerdown', touchmove: 'pointermove', touchend: 'pointerup'}[type], {pointerId: 20 + i, pointerType: 'touch', isPrimary: !i, clientX: x, clientY: y, button: 0, bubbles: true, cancelable: true})));
            };
            const wheel = deltaY => canvas.dispatchEvent(new WheelEvent('wheel', {deltaY, clientX: 300, clientY: 200, bubbles: true, cancelable: true}));
            const pinch = async () => {
                const at = d => [[300 - d / 2, 200], [300 + d / 2, 200]];
                touch('touchstart', at(200));
                for (const d of [220, 400]) { await wait(40); touch('touchmove', at(d)); }
                await wait(300); touch('touchend', at(400));
            };
            const drag = async () => { touch('touchstart', [[300, 150]]); touch('touchend', [[300, 150]]); touch('touchstart', [[300, 150]]); await wait(40); touch('touchmove', [[300, 214]]); await wait(300); touch('touchend', [[300, 214]]); };
            const zoomOf = async act => {
                m.jumpTo({zoom: 6, center: [0, 0]}); await wait(450);
                await act();
                let last, same = 0;
                for (let i = 0; i < 100 && same < 6; i++) { await wait(50); same = m.getZoom() === last ? same + 1 : 0; last = m.getZoom(); }
                return +last.toFixed(3);
            };
            const notches = () => wheel(-4.000244140625 * 25), pad = () => wheel(-3.5);
            out.before = [await zoomOf(notches), await zoomOf(pad), await zoomOf(pinch), await zoomOf(drag)];
            m.scrollZoom.setWheelZoomRate(1 / 100); out.wheelRate = [await zoomOf(notches), await zoomOf(pad)];
            m.scrollZoom.setZoomRate(1 / 5); out.zoomRate = [await zoomOf(notches), await zoomOf(pad)];
            m.touchZoomRotate.setZoomRate(0.5); out.pinchRate = [await zoomOf(pinch), await zoomOf(drag)];
            m.touchZoomRotate.setZoomRate(); m.touchZoomRotate.setZoomThreshold(0.5); out.threshold = await zoomOf(pinch);
            m.touchZoomRotate.setZoomThreshold(2); out.never = await zoomOf(pinch);
            m.touchZoomRotate.setZoomThreshold(); out.after = await zoomOf(pinch);
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const [ours, ml] = [await run('ours'), await run('ml')], flat = o => Object.values(o).flat();
        check(`[${mode}] maplibre-compat: setZoomRate and setWheelZoomRate of scrollZoom, setZoomRate and setZoomThreshold of touchZoomRotate change the zoom of the gesture as in MapLibre GL JS (#5498)`,
            flat(ours).length === flat(ml).length && flat(ours).every((z, i) => Math.abs(z - flat(ml)[i]) < 0.02) && ml.wheelRate[0] > ml.before[0] + 0.1 && ml.zoomRate[1] > ml.before[1] + 0.1 && ml.pinchRate[0] < 6.6 && ml.never < 6.05, JSON.stringify({ours, ml}));
    }
}

/**
 * A tap and slide with real touches, on a page that scrolls (#5505): the browser took the second touch for a scroll of the page where the map
 * leaves one finger to it (`dragPan` off). The second touch cancels its default, and no other touch does.
 */
async function tapAndSlide(mode) {
    const name = `[${mode}] a tap and slide zooms by 1 for 128 px and does not scroll the page, with and without dragPan, in both entries`;
    if (browserName !== 'chromium') return skip(`${name} (#5505)`, noCDP);
    const context = await browser.newContext({viewport: {width: 400, height: 600}, hasTouch: true}), page = await context.newPage(), out = {};
    try {
        await page.route('**/slide.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><body style="margin:0;height:3000px"><p>Text above the map</p><div id="m" style="width:400px;height:400px"></div><p>Text below the map</p></body>'}));
        const cdp = await context.newCDPSession(page), touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: at.map(([x, y], id) => ({x, y, id}))});
        const rest = () => page.evaluate(async () => { let was, n = 0; for (let i = 0; i < 400 && n < 12; i++) { const now = window.zoom() + ',' + window.busy(); n = now === was && !window.busy() ? n + 1 : 0; was = now; await new Promise(r => setTimeout(r, 25)); } });
        const cases = {plain: {}, 'no dragPan': {dragPan: false}, cooperative: {cooperative: true}, 'no touchZoomRotate': {dragPan: false, touchZoomRotate: false}, listener: {dragPan: false, listener: true}};
        for (const entry of ['main API', 'compat']) for (const [key, o] of Object.entries(cases)) {
            await page.goto(`${origin}/slide.html`);
            await page.evaluate(async ([entry, o, renderer]) => {
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0a0'}}]}, off = {...o.dragPan === false && {dragPan: false}, ...o.touchZoomRotate === false && {touchZoomRotate: false}};
                const log = window.log = [], prevented = window.prevented = [], seen = window.seen = [];
                let on;
                if (entry === 'compat') {
                    const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), m = new Map({container: 'm', style, center: [10, 20], zoom: 3, renderer, cooperativeGestures: !!o.cooperative, ...off});
                    await new Promise(r => m.once('idle', r));
                    on = (t, f) => m.on(t, f); window.zoom = () => m.getZoom(); window.busy = () => m.isMoving();
                } else {
                    const {createMap} = await import('/dist/map-jr-gl.js'), h = createMap(document.querySelector('#m'), {style, renderer, initialView: {center: [10, 20], zoom: 3}, cooperativeGestures: !!o.cooperative, interactive: Object.keys(off).length ? off : true});
                    await h.once('idle');
                    on = (t, f) => h.listen(t, f); window.zoom = () => h.state.get().view.zoom; window.busy = () => h.state.get().moving;
                }
                for (const t of ['zoomstart', 'zoomend', 'click', 'dblclick']) on(t, () => log.push(t));
                on('touchstart', e => { seen.push(e.defaultPrevented); if (o.listener && seen.length > 1) e.preventDefault(); });
                window.addEventListener('touchstart', e => prevented.push(e.defaultPrevented), {passive: true});
            }, [entry, o, mode]);
            await page.evaluate(() => scrollTo(0, 40));
            const top = 210, tap = async () => { await touch('touchStart', [200, top]); await touch('touchEnd'); };
            const read = () => page.evaluate(() => { const r = {zoom: +(window.zoom() - 3).toFixed(2), scroll: Math.round(scrollY), log: window.log.splice(0).join(), prevented: window.prevented.splice(0).join(), seen: window.seen.splice(0).join()}; scrollTo(0, 0); return r; });
            await tap();
            // (The page is 40 pixels down, so that a slide down can scroll it.)
            await touch('touchStart', [200, top]);
            for (let i = 1; i <= 16; i++) { await touch('touchMove', [200, top + i * 8]); await page.waitForTimeout(16); }
            // (A pause before the lift, so that no inertia changes the zoom.)
            await page.waitForTimeout(300);
            await touch('touchEnd'); await rest();
            const got = out[`${entry}, ${key}`] = {slide: await read()};
            if (o.cooperative || o.listener) continue;
            await page.waitForTimeout(600);
            const before = await page.evaluate(() => window.zoom());
            await tap(); await tap(); await rest();
            got.double = await read(); got.double.zoom = +(await page.evaluate(() => window.zoom()) - before).toFixed(2);
            await page.waitForTimeout(600);
            await touch('touchStart', [200, 400]);
            for (let i = 1; i <= 12; i++) { await touch('touchMove', [200, 400 - i * 12]); await page.waitForTimeout(16); }
            await touch('touchEnd'); await rest();
            got.finger = await read();
        }
    } catch (e) { out.error = String(e.message).split('\n')[0]; } finally { await context.close(); }
    const both = (key, ok) => !out.error && ['main API', 'compat'].every(entry => ok(out[`${entry}, ${key}`], entry));
    const slid = s => Math.abs(s.zoom - 1) < 0.05 && s.scroll === 40 && s.log === 'click,zoomstart,zoomend' && s.prevented === 'false,true' && s.seen === 'false,false';
    // (The double tap that zooms has no `dblclick` in the compat entry, as in MapLibre GL JS, #5504.)
    const twice = (d, entry) => Math.abs(d.zoom - 1) < 0.05 && d.scroll === 0 && d.log === (entry === 'compat' ? 'click,zoomstart,zoomend' : 'click,dblclick,zoomstart,zoomend');
    check(`${name} (#5505)`, both('plain', r => slid(r.slide)) && both('no dragPan', r => slid(r.slide)), JSON.stringify(out));
    check(`[${mode}] a double tap keeps its click, its dblclick (in the main API) and its zoom, and one finger scrolls the page without dragPan (#5505)`,
        both('plain', (r, entry) => twice(r.double, entry) && r.finger.scroll === 0) && both('no dragPan', (r, entry) => twice(r.double, entry) && r.finger.scroll > 30 && r.finger.prevented === 'false'), JSON.stringify(out));
    check(`[${mode}] the second touch keeps its default with cooperative gestures, without touchZoomRotate and when a listener takes it, and a tap before a scroll is no double tap (#5505)`,
        ['cooperative', 'no touchZoomRotate', 'listener'].every(k => both(k, r => r.slide.prevented === 'false,false')) && both('listener', r => r.slide.zoom === 0) && both('no touchZoomRotate', (r, entry) => r.slide.zoom === 0 && r.slide.scroll < 40 && twice(r.double, entry)), JSON.stringify(out));
}

/**
 * Real touches on a map of the compat entry and of MapLibre GL JS: the events of a double tap (#5504), and a drag whose first `pointermove`
 * calls `dragPan.disable()` in a listener on the canvas, as terra-draw does for the drag of a feature (#5507).
 */
async function touchAsMapLibre(mode) {
    const names = [`[${mode}] maplibre-compat: a double tap has the events of MapLibre GL JS, also without doubleClickZoom and when a listener takes a touch (#5504)`,
        `[${mode}] maplibre-compat: dragPan.disable() in a pointermove listener of the canvas keeps the map where it is from the first move, and without it the drag pans (#5507)`];
    if (browserName !== 'chromium') return names.forEach(name => skip(name, noCDP));
    const context = await browser.newContext({viewport: {width: 400, height: 400}, hasTouch: true}), page = await context.newPage(), out = {ours: {}, ml: {}};
    try {
        await page.route('**/touch-5504.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><body style="margin:0"><div id="m" style="width:400px;height:400px"></div></body>'}));
        const cdp = await context.newCDPSession(page), touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: at.map(([x, y], id) => ({x, y, id}))});
        const taps = {usual: '', 'no doubleClickZoom': '', 'both taken': '12', 'first taken': '1', 'second taken': '2'};
        for (const lib of ['ours', 'ml']) {
            await page.goto(`${origin}/touch-5504.html`);
            await page.evaluate(async ([lib, renderer]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const m = window.m = new mod.Map({container: 'm', ...lib === 'ours' && {renderer}, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('idle', r));
                window.log = []; window.take = ''; window.off = false; window.times = [];
                let n = 0;
                m.on('touchstart', e => { if (take.includes(++n)) e.preventDefault(); });
                window.fresh = () => { n = 0; log.length = times.length = 0; m.jumpTo({center: [0, 0], zoom: 3}); log.length = 0; };
                for (const t of ['click', 'dblclick', 'movestart', 'dragstart', 'dragend', 'zoomstart', 'zoomend', 'moveend']) m.on(t, () => log.push(t));
                for (const t of ['touchstart', 'touchend']) window.addEventListener(t, () => times.push(performance.now()), {capture: true, passive: true});
                m.getCanvas().addEventListener('pointermove', () => { if (off) m.dragPan.disable(); });
            }, [lib, mode]);
            // (The log is read when it has been the same for half a second.)
            const read = () => page.evaluate(async () => {
                let was, same = 0;
                for (let i = 0; i < 200 && same < 10; i++) { const now = log.join() + m.getZoom() + m.getCenter().lng; same = now === was && !m.isMoving() ? same + 1 : 0; was = now; await new Promise(r => setTimeout(r, 50)); }
                return {log: log.join(), zoom: +m.getZoom().toFixed(2), lng: +m.getCenter().lng.toFixed(1)};
            });
            for (const [name, take] of Object.entries(taps)) for (let attempt = 1; attempt <= 5; attempt++) {
                await page.evaluate(([take, zooms]) => { window.take = take; m.doubleClickZoom[zooms ? 'enable' : 'disable'](); fresh(); }, [take, name !== 'no doubleClickZoom']);
                for (let i = 0; i < 2; i++) { await touch('touchStart', [250, 200]); await touch('touchEnd'); }
                out[lib][name] = await read();
                // (On a loaded machine the taps can be too far apart for a double tap: they are made again.)
                if (await page.evaluate(() => times.length === 4 && times[3] - times[0] < 250)) break;
                out[lib][name].slow = true;
                await page.waitForTimeout(600);
            }
            for (const off of [true, false]) {
                await page.evaluate(off => { window.take = ''; window.off = off; fresh(); }, off);
                await touch('touchStart', [200, 200]);
                for (let i = 1; i <= 8; i++) { await touch('touchMove', [200 + i * 10, 200]); await page.waitForTimeout(16); }
                await page.waitForTimeout(300); await touch('touchEnd');
                out[lib][off ? 'off' : 'pans'] = await read();
                await page.evaluate(() => m.dragPan.enable());
            }
        }
    } catch (e) { out.error = String(e.message).split('\n')[0]; } finally { await context.close(); }
    const {ours, ml} = out, json = JSON.stringify(out), same = k => JSON.stringify(ours[k]) === JSON.stringify(ml[k]);
    check(names[0], !out.error && ['usual', 'no doubleClickZoom', 'both taken', 'first taken', 'second taken'].every(same) && ours.usual.log === 'click,movestart,zoomstart,zoomend,moveend' && ours['no doubleClickZoom'].log === 'click,click,dblclick', json);
    check(names[1], !out.error && same('off') && ours.off.log === '' && ours.off.lng === 0 && ours.pans.lng < -5 && ours.pans.log === 'movestart,dragstart,dragend,moveend', json);
}
