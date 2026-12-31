// The checks of cooperativeGestures with the wheel and with one, two and three fingers. test/interact.mjs runs them
// in each renderer, on the page of the demo (see docs/development.md).
import {check, skip, noCDP} from './setup.mjs';
import {browserName} from '../launch.mjs';

export default async function cooperativeGestures({page, mode}) {
    // cooperativeGestures, as in MapLibre GL JS 6.17: a plain wheel and one finger leave the map to the page and show the hint;
    // Ctrl + wheel (⌘ on a Mac) zooms; disable() gives the gestures back.
    if (mode === 'main') {
        const coop = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, cooperativeGestures: true, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [0, 0], zoom: 3});
            console.warn = warn;
            await new Promise(r => m.once('load', r));
            // (The hint comes with the code of cooperativeGestures, which loads on demand (#5729): a wheel before it would reach no handler.)
            for (let i = 0; i < 1000 && !el.querySelector('.maplibregl-cooperative-gesture-screen'); i++) await wait(20);
            await wait(100);
            const c = m.getCanvas(), prevented = [];
            m.on('cooperativegestureprevented', e => prevented.push(e.gestureType));
            const wheel = (ctrlKey, metaKey) => { const e = new WheelEvent('wheel', {deltaY: -100, clientX: 150, clientY: 100, ctrlKey, metaKey, bubbles: true, cancelable: true}); c.dispatchEvent(e); return e.defaultPrevented; };
            const touch = (type, x) => c.dispatchEvent(new PointerEvent(type, {pointerId: 21, pointerType: 'touch', isPrimary: true, clientX: x, clientY: 100, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true}));
            const out = {warnings, enabled: m.cooperativeGestures.isEnabled(), touchAction: c.style.touchAction};
            const z0 = m.getZoom();
            out.plainPrevented = wheel(false, false);
            // (The hint shows at once and fades from 100 ms on, as in MapLibre GL JS.)
            out.hint = el.querySelector('.maplibregl-cooperative-gesture-screen')?.textContent;
            out.hintOpacity = el.querySelector('.maplibregl-cooperative-gesture-screen')?.style.opacity;
            await wait(300);
            out.plainZoom = m.getZoom() - z0;
            const x0 = m.getCenter().lng;
            touch('pointerdown', 150); for (const x of [170, 190, 210, 230]) touch('pointermove', x); touch('pointerup', 230);
            await wait(300);
            out.touchMoved = m.getCenter().lng - x0;
            out.prevented = prevented.join();
            const mac = navigator.userAgent.includes('Mac');
            wheel(!mac, mac);
            await wait(400);
            out.bypassZoom = m.getZoom() - z0;
            m.cooperativeGestures.disable();
            const z1 = m.getZoom();
            wheel(false, false);
            await wait(400);
            out.afterZoom = m.getZoom() - z1;
            out.afterHint = !!el.querySelector('.maplibregl-cooperative-gesture-screen');
            out.afterTouchAction = c.style.touchAction;
            out.afterEnabled = m.cooperativeGestures.isEnabled();
            m.remove(); el.remove();
            return out;
        });
        check('[main] maplibre-compat: cooperativeGestures: a plain wheel and one finger leave the map to the page, fire cooperativegestureprevented and show the hint; Ctrl + wheel zooms; disable() gives the gestures back',
            coop.warnings.length === 0 && coop.enabled && coop.touchAction === 'pan-x pan-y' && !coop.plainPrevented && coop.plainZoom === 0 && /scroll to zoom the map/.test(coop.hint) && coop.hintOpacity === '1' && coop.touchMoved === 0 && coop.prevented.startsWith('wheel_zoom,touch_pan') && coop.bypassZoom > 0.1 && coop.afterZoom > 0.1 && !coop.afterHint && coop.afterTouchAction === 'none' && !coop.afterEnabled, JSON.stringify(coop));
    }
    // #1286: with cooperativeGestures, a move of two fingers cancels the default of `touchmove`, as in MapLibre GL JS,
    // so that the browser does not take the gesture (iOS Safari ends it with pointercancel); one finger does not, so the
    // page scrolls. A two-finger drag keeps moving the map while a finger is over a control or out of the container.
    if (mode === 'main' && browserName === 'chromium') {
        for (const entry of ['host', 'compat']) {
            await page.evaluate(async entry => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:100px;top:100px;width:600px;height:400px;z-index:1000'}));
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
                if (entry === 'host') {
                    const {createMap} = await import('/dist/map-jr-gl.js'), {navigation} = await import('/dist/controls.js');
                    const m = createMap(el, {renderer: 'main', style, initialView: {center: [0, 0], zoom: 3}, cooperativeGestures: true, controls: [navigation()]});
                    await new Promise(r => { const stop = m.state.subscribe(s => { if (s.loaded) { queueMicrotask(() => stop()); r(); } }); });
                    window.coopDrag = {el, lng: () => m.state.get().view.center[0], remove: () => { m.destroy(); el.remove(); }};
                } else {
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style, center: [0, 0], zoom: 3, cooperativeGestures: true});
                    m.addControl(new mod.NavigationControl(), 'top-right');
                    await new Promise(r => m.once('load', r));
                    window.coopDrag = {el, lng: () => m.getCenter().lng, remove: () => { m.remove(); el.remove(); }};
                }
                await new Promise(r => setTimeout(r, 300));
                window.coopDrag.moves = [];
                window.coopDrag.record = e => window.coopDrag.moves.push(e.touches.length + ':' + e.defaultPrevented);
                document.addEventListener('touchmove', window.coopDrag.record);
                // (The hint comes with the code of cooperativeGestures, which loads on demand.)
                while (!el.querySelector('.map-jr-cooperative-gesture-screen')) await new Promise(r => setTimeout(r, 20));
                const hint = el.querySelector('.map-jr-cooperative-gesture-screen');
                new MutationObserver(() => { if (hint.style.opacity === '1') window.coopDrag.hintAt = performance.now(); }).observe(hint, {attributes: true});
            }, entry);
            const cdp = await page.context().newCDPSession(page);
            const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
            const ctrl = await page.evaluate(() => { const r = window.coopDrag.el.querySelector('.map-jr-ctrl').getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + 10}; });
            const out = {};
            // One finger: the default stays (the page scrolls).
            await touch('touchStart', [{id: 0, x: 400, y: 300}]);
            for (let i = 1; i <= 5; i++) await touch('touchMove', [{id: 0, x: 400, y: 300 - i * 4}]);
            await touch('touchEnd');
            out.one = await page.evaluate(() => window.coopDrag.moves.splice(0).join());
            // (Chromium sends a touchstart that comes less than about 90 ms after the hint was drawn during a scroll of the
            // page as uncancelable, and the first touchmove after it too. A hand cannot start a second touch that soon, so
            // the check waits until the hint of the finger has shown and 300 ms have passed; #1679, #1687.)
            await page.waitForFunction(() => window.coopDrag.hintAt && performance.now() - window.coopDrag.hintAt > 300, null, {timeout: 5000});
            for (const [name, target] of [['control', ctrl], ['outside', {x: 850, y: 120}]]) {
                const at = i => { const x = 500 + (target.x - 500) * i / 20, y = 200 + (target.y - 200) * i / 20; return [{id: 0, x, y}, {id: 1, x: x - 100, y: y + 50}]; };
                await touch('touchStart', at(0));
                for (let i = 1; i <= 20; i++) { await touch('touchMove', at(i)); await page.waitForTimeout(16); }
                const before = await page.evaluate(() => window.coopDrag.lng());
                for (let i = 1; i <= 10; i++) { await touch('touchMove', at(20).map(p => ({...p, x: p.x - i * 15}))); await page.waitForTimeout(16); }
                await page.waitForTimeout(100);
                out[name] = await page.evaluate(() => window.coopDrag.lng()) - before;
                await touch('touchEnd');
                await page.waitForTimeout(300);
            }
            out.two = [...new Set(await page.evaluate(() => window.coopDrag.moves.splice(0)))].join();
            await cdp.detach();
            await page.evaluate(() => { document.removeEventListener('touchmove', window.coopDrag.record); window.coopDrag.remove(); window.coopDrag = undefined; });
            check(`[main] ${entry === 'host' ? 'createMap' : 'maplibre-compat'}: cooperativeGestures: a two-finger touchmove is defaultPrevented and a one-finger one is not; a two-finger drag keeps moving the map over a control and out of the container (#1286)`,
                /^(1:false,?)+$/.test(out.one) && out.two === '2:true' && out.control > 1 && out.outside > 1, JSON.stringify(out));
        }
    }
    if (mode === 'main' && browserName !== 'chromium') skip('[main] cooperativeGestures: a two-finger drag over a control and out of the container (#1286)', noCDP);
    // #4001: with cooperativeGestures, a two-finger flick glides when the fingers lift apart (the first lift ends the pan and
    // takes the inertia, as in MapLibre GL JS), and as far as a one-finger flick of the same speed without it, and not farther.
    // The flick moves 20 px every 40 ms for 12 steps (500 px/s, paced to absolute times so that a slow CDP call does not slow it).
    // The glide follows from the times at which the last moves and the release reach the page, and on the macOS runner they come
    // late or in bunches. So only a flick whose last three moves came 15 to 75 ms apart, with a frame at most 60 ms after the last
    // one, counts. When three of eight flicks do not come in time, the check prints SKIP with the times. The times are those of
    // the page, so a flick in time that does not glide fails the check (#4929).
    const flickName = '[main] maplibre-compat: cooperativeGestures: a two-finger flick whose fingers lift 100 ms apart glides, about as far as a one-finger flick of the same speed and not farther (#4001)';
    if (mode === 'main' && browserName !== 'chromium') skip(flickName, noCDP);
    if (mode === 'main' && browserName === 'chromium') {
        const cdp = await page.context().newCDPSession(page);
        const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
        const glide = async (fingers, gap, gated) => {
            await page.evaluate(async gated => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:100px;top:100px;width:600px;height:400px;z-index:1000'}));
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [0, 0], zoom: 3, cooperativeGestures: gated});
                await new Promise(r => m.once('load', r));
                await new Promise(r => setTimeout(r, 600));
                const moves = [];
                window.flick = {m, el, moves};
                document.addEventListener('touchmove', window.flick.move = () => { moves.push(performance.now()); }, true);
                document.addEventListener('touchend', window.flick.up = () => { window.flick.end ??= new Promise(r => requestAnimationFrame(() => r(performance.now()))); }, true);
            }, gated);
            const start = await page.evaluate(() => window.flick.m.getCenter().lng);
            const at = i => fingers === 1 ? [{id: 0, x: 250 + i * 20, y: 300}] : [{id: 0, x: 250 + i * 20, y: 280}, {id: 1, x: 250 + i * 20, y: 320}];
            await touch('touchStart', at(0));
            const t0 = Date.now();
            for (let i = 1; i <= 12; i++) { const wait = t0 + i * 40 - Date.now(); if (wait > 0) await page.waitForTimeout(wait); await touch('touchMove', at(i)); }
            if (fingers === 2) { await touch('touchEnd', [at(12)[1]]); await page.waitForTimeout(gap); }
            await touch('touchEnd');
            await page.waitForTimeout(2000);
            // (The drag is 240 px at zoom 3, where 360 degrees are 4096 px: what the center moved beyond it is the glide.)
            const px = Math.abs(await page.evaluate(() => window.flick.m.getCenter().lng) - start) * 4096 / 360 - 240;
            const times = await page.evaluate(async () => {
                const f = window.flick, last = f.moves.slice(-3), end = await Promise.race([f.end, 0]);
                document.removeEventListener('touchmove', f.move, true); document.removeEventListener('touchend', f.up, true);
                f.m.remove(); f.el.remove(); window.flick = undefined;
                return [last[1] - last[0], last[2] - last[1], end - last[2]].map(Math.round);
            });
            return {px, times, inTime: times[0] >= 15 && times[0] <= 75 && times[1] >= 15 && times[1] <= 75 && times[2] <= 60};
        };
        const mean = async (...args) => {
            const runs = [], seen = [];
            for (let i = 0; i < 8 && runs.length < 3; i++) { const r = await glide(...args); seen.push(r.times.join('/')); if (r.inTime) runs.push(r.px); }
            return {px: runs.reduce((a, b) => a + b, 0) / runs.length, late: runs.length < 3, seen: seen.join(' ')};
        };
        const one = await mean(1, 0, false), two = one.late ? one : await mean(2, 100, true);
        await cdp.detach();
        if (one.late || two.late) skip(flickName, `the touch events of this runner come too late or in bunches for inertia: ms between the last three moves and to the frame after the release ${two.seen} (#4929)`);
        else check(flickName, two.px > 1.5 && two.px < one.px * 1.3 + 1, `one finger ${one.px.toFixed(1)} px, two fingers 100 ms apart ${two.px.toFixed(1)} px (ms ${one.seen}, ${two.seen})`);
    }
    // #3849: with cooperativeGestures, a finger that lands on a control counts toward the two fingers: two fingers, one on
    // the zoom-in button, move the map, and their touchmove is defaultPrevented. One finger that starts on the button
    // does not move the map, and a tap on the button still zooms in. A finger whose control is removed under it is forgotten.
    const onControl = '[main] cooperativeGestures: two fingers, one of them on the zoom-in button, move the map; one finger on the button does not, a tap on it zooms in, and a finger whose control is removed is forgotten (#3849)';
    if (mode === 'main' && browserName !== 'chromium') skip(onControl, noCDP);
    if (mode === 'main' && browserName === 'chromium') {
        for (const entry of ['host', 'compat']) {
            await page.evaluate(async entry => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:100px;top:100px;width:600px;height:400px;z-index:1000'}));
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
                if (entry === 'host') {
                    const {createMap} = await import('/dist/map-jr-gl.js'), {navigation} = await import('/dist/controls.js');
                    const m = createMap(el, {renderer: 'main', style, initialView: {center: [0, 0], zoom: 3}, cooperativeGestures: true, controls: [navigation()]});
                    await new Promise(r => { const stop = m.state.subscribe(s => { if (s.loaded) { queueMicrotask(() => stop()); r(); } }); });
                    window.coopCtrl = {el, view: () => ({lng: m.state.get().view.center[0], zoom: m.state.get().view.zoom}), remove: () => { m.destroy(); el.remove(); }};
                } else {
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style, center: [0, 0], zoom: 3, cooperativeGestures: true});
                    m.addControl(new mod.NavigationControl(), 'top-right');
                    await new Promise(r => m.once('load', r));
                    window.coopCtrl = {el, view: () => ({lng: m.getCenter().lng, zoom: m.getZoom()}), remove: () => { m.remove(); el.remove(); }};
                }
                window.coopCtrl.moves = [];
                window.coopCtrl.record = e => window.coopCtrl.moves.push(e.touches.length + ':' + e.defaultPrevented);
                document.addEventListener('touchmove', window.coopCtrl.record);
                while (!el.querySelector('.map-jr-cooperative-gesture-screen')) await new Promise(r => setTimeout(r, 20));
            }, entry);
            const cdp = await page.context().newCDPSession(page);
            const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
            const btn = await page.evaluate(() => { const r = window.coopCtrl.el.querySelector('.map-jr-ctrl-zoom-in').getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
            const view = () => page.evaluate(() => window.coopCtrl.view());
            const drag = async fingers => {
                const before = await view(), at = i => fingers.map((p, id) => ({id, x: p.x - i * 15, y: p.y + i * 10}));
                await touch('touchStart', at(0));
                for (let i = 1; i <= 10; i++) { await touch('touchMove', at(i)); await page.waitForTimeout(16); }
                await touch('touchEnd');
                await page.waitForTimeout(400);
                const after = await view();
                return +Math.abs(after.lng - before.lng).toFixed(2);
            };
            const out = {};
            out.one = await drag([btn]);
            // (The 150 px of the fingers are 13.18 degrees at zoom 3. The map took them for a tap of two fingers, and the zoom moved the center; #5960.)
            out.two = await drag([btn, {x: btn.x - 120, y: btn.y + 60}]);
            out.twoZoom = (await view()).zoom;
            out.moves = [...new Set(await page.evaluate(() => window.coopCtrl.moves.splice(0)))].join();
            const z = (await view()).zoom;
            await touch('touchStart', [{id: 0, ...btn}]); await touch('touchEnd');
            await page.waitForFunction(z => window.coopCtrl.view().zoom > z + 0.999, z, {timeout: 5000}).catch(() => {});
            out.tap = +((await view()).zoom - z).toFixed(2);
            // A finger on a control that is removed under it, and that lifts outside the container, leaves nothing behind:
            // two fingers on the canvas then pan and do not zoom (the finger stayed aside and joined them as a third).
            await touch('touchStart', [{id: 0, ...btn}]);
            await page.evaluate(() => window.coopCtrl.el.querySelector('.map-jr-ctrl-zoom-in').closest('.map-jr-ctrl').remove());
            await touch('touchMove', [{id: 0, x: btn.x, y: 50}]); await touch('touchEnd');
            const z2 = (await view()).zoom;
            out.removed = await drag([{x: btn.x - 300, y: btn.y + 150}, {x: btn.x - 200, y: btn.y + 150}]);
            out.removedZoom = +Math.abs((await view()).zoom - z2).toFixed(2);
            await cdp.detach();
            await page.evaluate(() => { document.removeEventListener('touchmove', window.coopCtrl.record); window.coopCtrl.remove(); window.coopCtrl = undefined; });
            check(`${onControl} [${entry === 'host' ? 'createMap' : 'maplibre-compat'}]`, out.one === 0 && Math.abs(out.two - 13.18) < 1 && Math.abs(out.twoZoom - 3) < 0.01 && /^(1:false,)*2:true$/.test(out.moves) && Math.abs(out.tap - 1) < 0.01 && out.removed > 5 && out.removedZoom < 0.05, JSON.stringify(out));
        }
    }
    // #1687: with cooperativeGestures, two fingers that move up in parallel move the map and do not tilt it (MapLibre GL JS
    // tilts with three fingers there), and a hand that puts one finger down a moment before the other, and lifts one
    // before the other, sees no hint and fires no cooperativegestureprevented.
    const coopTouch = '[main] maplibre-compat: cooperativeGestures: two fingers that move in parallel pan the map and do not tilt it, and a touch that puts its fingers down or lifts them one after the other shows no hint (#1687)';
    if (mode === 'main' && browserName !== 'chromium') skip(coopTouch, noCDP);
    if (mode === 'main' && browserName === 'chromium') {
        const at = await page.evaluate(async () => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:100px;top:100px;width:600px;height:400px;z-index:1000'}));
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [0, 0], zoom: 3, pitch: 30, cooperativeGestures: true});
            await new Promise(r => m.once('load', r));
            // (The hint comes with the code of cooperativeGestures, which loads on demand.)
            while (!el.querySelector('.map-jr-cooperative-gesture-screen')) await new Promise(r => setTimeout(r, 20));
            const hint = el.querySelector('.map-jr-cooperative-gesture-screen'), c = window.coopTouch = {shown: 0, prevented: 0, canvas: m.getCanvas(), view: () => ({lat: m.getCenter().lat, pitch: m.getPitch()}), remove: () => { m.remove(); el.remove(); }};
            m.on('cooperativegestureprevented', () => c.prevented++);
            new MutationObserver(() => { if (hint.style.opacity === '1') c.shown++; }).observe(hint, {attributes: true});
            const r = el.getBoundingClientRect();
            return {x: r.x, y: r.y};
        });
        const cdp = await page.context().newCDPSession(page);
        const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
        const two = i => [{id: 0, x: at.x + 250, y: at.y + 300 - i * 6}, {id: 1, x: at.x + 350, y: at.y + 310 - i * 6}];
        // Both fingers at once, up in parallel.
        await touch('touchStart', two(0));
        for (let i = 1; i <= 15; i++) { await touch('touchMove', two(i)); await page.waitForTimeout(16); }
        await touch('touchEnd');
        await page.waitForTimeout(500);
        const parallel = await page.evaluate(() => window.coopTouch.view());
        await cdp.detach();
        // One finger first, which moves 5 pixels before the second comes; the second lifts first, and the first moves on.
        // (The map waits 150 ms from the first finger for a second one, by the clock of the page. Through CDP the first
        // three events took three round trips, which on a loaded runner were more than 150 ms, and then the hint was right
        // (#1844, #3017). The fingers are touch pointers of the page here: the first three events come in one task, and
        // each later move in an animation frame.)
        await page.evaluate(async at => {
            const c = window.coopTouch.canvas, frame = () => new Promise(r => requestAnimationFrame(r));
            const two = i => [{id: 0, x: at.x + 250, y: at.y + 300 - i * 6}, {id: 1, x: at.x + 350, y: at.y + 310 - i * 6}];
            const send = (type, p) => c.dispatchEvent(new PointerEvent(type, {pointerId: 50 + p.id, pointerType: 'touch', isPrimary: p.id === 0, clientX: p.x, clientY: p.y, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true}));
            send('pointerdown', two(0)[0]); send('pointermove', {...two(0)[0], y: at.y + 295}); send('pointerdown', two(0)[1]);
            for (let i = 1; i <= 10; i++) { await frame(); for (const p of two(i)) send('pointermove', p); }
            send('pointerup', two(10)[1]);
            for (let i = 1; i <= 3; i++) { await frame(); send('pointermove', {...two(10)[0], y: two(10)[0].y - i * 5}); }
            send('pointerup', {...two(10)[0], y: two(10)[0].y - 15});
        }, at);
        await page.waitForTimeout(500);
        const after = await page.evaluate(() => { const c = window.coopTouch, v = c.view(); c.remove(); window.coopTouch = undefined; return {...v, shown: c.shown, prevented: c.prevented}; });
        check(coopTouch, parallel.lat < -1 && Math.abs(parallel.pitch - 30) < 0.5 && after.lat < parallel.lat - 1 && Math.abs(after.pitch - 30) < 0.5 && after.shown === 0 && after.prevented === 0, JSON.stringify({parallel, after}));
    }
    // #1762: with cooperativeGestures, three fingers that move up or down together tilt the map, as in MapLibre GL JS, also
    // when the third lands after the first two have moved, while two fingers still pan. A quick tap of three fingers does
    // not zoom out.
    for (const entry of ['host', 'compat']) {
        const name = `[main] ${entry === 'host' ? 'createMap' : 'maplibre-compat'}: cooperativeGestures: three fingers that move up or down together tilt the map, also when the third lands late, and a tap of three fingers does not zoom out (#1762)`;
        if (mode === 'main' && browserName !== 'chromium') skip(name, noCDP);
        if (mode !== 'main' || browserName !== 'chromium') continue;
        const at = await page.evaluate(async entry => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:100px;top:100px;width:600px;height:400px;z-index:1000'}));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            if (entry === 'host') {
                const {createMap} = await import('/dist/map-jr-gl.js');
                const m = createMap(el, {renderer: 'main', style, initialView: {center: [0, 0], zoom: 3, pitch: 10}, cooperativeGestures: true});
                await new Promise(r => { const stop = m.state.subscribe(s => { if (s.loaded) { queueMicrotask(() => stop()); r(); } }); });
                window.threeTouch = {view: () => { const v = m.state.get().view; return {lat: v.center[1], zoom: v.zoom, pitch: v.pitch}; }, remove: () => { m.destroy(); el.remove(); }};
            } else {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style, center: [0, 0], zoom: 3, pitch: 10, cooperativeGestures: true});
                await new Promise(r => m.once('load', r));
                window.threeTouch = {view: () => ({lat: m.getCenter().lat, zoom: m.getZoom(), pitch: m.getPitch()}), remove: () => { m.remove(); el.remove(); }};
            }
            // (The gestures wait for the code of cooperativeGestures, which loads on demand with the hint.)
            while (!el.querySelector('.map-jr-cooperative-gesture-screen')) await new Promise(r => setTimeout(r, 20));
            const r = el.getBoundingClientRect();
            return {x: r.x, y: r.y};
        }, entry);
        const cdp = await page.context().newCDPSession(page);
        const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
        const view = () => page.evaluate(() => window.threeTouch.view());
        // Three fingers side by side; `i` steps of 6 pixels up (down when negative), and the first `n` fingers.
        const fingers = (i, n = 3) => [{id: 0, x: at.x + 220, y: at.y + 200 - i * 6}, {id: 1, x: at.x + 300, y: at.y + 190 - i * 6}, {id: 2, x: at.x + 380, y: at.y + 200 - i * 6}].slice(0, n);
        const out = {};
        // Two fingers up together: the map pans and does not tilt.
        await touch('touchStart', fingers(0, 2));
        for (let i = 1; i <= 10; i++) { await touch('touchMove', fingers(i, 2)); await page.waitForTimeout(16); }
        await touch('touchEnd');
        await page.waitForTimeout(500);
        out.two = await view();
        // Three fingers at once, up together: the pitch rises by half of the 60 pixels.
        await touch('touchStart', fingers(0));
        for (let i = 1; i <= 10; i++) { await touch('touchMove', fingers(i)); await page.waitForTimeout(16); }
        await touch('touchEnd');
        await page.waitForTimeout(500);
        out.three = await view();
        // Two fingers that move 6 pixels down before the third lands, then all three down 60 pixels more.
        await touch('touchStart', fingers(0, 2));
        await page.waitForTimeout(30);
        await touch('touchMove', fingers(-1, 2));
        await page.waitForTimeout(30);
        await touch('touchStart', fingers(-1));
        for (let i = 2; i <= 11; i++) { await touch('touchMove', fingers(-i)); await page.waitForTimeout(16); }
        await touch('touchEnd');
        await page.waitForTimeout(500);
        out.late = await view();
        // A quick tap of three fingers, which land and lift one after the other.
        for (const n of [1, 2, 3]) await touch('touchStart', fingers(0, n));
        await page.waitForTimeout(50);
        for (const n of [2, 1]) await touch('touchMove', fingers(0, n));
        await touch('touchEnd');
        await page.waitForTimeout(600);
        out.tap = await view();
        await cdp.detach();
        await page.evaluate(() => { window.threeTouch.remove(); window.threeTouch = undefined; });
        check(name, out.two.lat < -1 && Math.abs(out.two.pitch - 10) < 0.5 && Math.abs(out.three.pitch - 40) < 3 && Math.abs(out.late.pitch - 10) < 3
            && Math.abs(out.tap.zoom - 3) < 0.01 && Math.abs(out.tap.pitch - out.late.pitch) < 0.5, JSON.stringify(out));
    }
}
