// The checks of the events of camera calls and gestures as in MapLibre GL JS (stop, easeTo, drag, pinch, resize,
// jumpTo, roll), and drag pan and wheel zoom of the demo map. test/interact.mjs runs them in each renderer, on the
// page of the demo (see docs/development.md).
import {browser, origin, check, skip, noCDP, settle} from './setup.mjs';
import {browserName} from '../launch.mjs';

export default async function cameraEvents({page, mode, workerCan}) {
    {
        // A listener that calls stop() during a gesture ends it: each start event has its end event, and one `moveend` comes after the listeners. The events
        // are those of MapLibre GL JS (ran next to it in Chromium; #5922). This includes the wheel (#5887).
        // `ease`: the listener then starts an animation, which has a start and an end of its own. 'jump': it calls jumpTo() and not stop().
        for (const [gesture, type, want, ease, late] of [
            ['zoom', 'zoomstart', 'movestart zoomstart [ zoomend ] moveend'], ['zoom', 'move', 'movestart zoomstart move [ zoomend ] moveend'],
            ['tilt', 'pitchstart', 'movestart pitchstart [ pitchend ] moveend'], ['mouse', 'move', 'movestart dragstart move [ dragend ] moveend'],
            ['wheel', 'zoomstart', 'movestart zoomstart [ zoomend ] moveend'], ['wheel', 'move', 'movestart zoomstart move [ zoomend ] moveend'],
            // (MapLibre GL JS goes on with the zoom of the wheel after jumpTo(), and fires `zoomend` at its end.)
            ['wheel', 'move', 'movestart zoomstart move [ zoomend moveend movestart move rotatestart rotateend moveend ]', 'jump'],
            ['zoom', 'zoomstart', 'movestart zoomstart [ zoomend movestart zoomstart ] moveend zoomend moveend', true], ['tilt', 'pitchstart', 'movestart pitchstart [ pitchend movestart zoomstart ] moveend zoomend moveend', true],
            ['mouse', 'move', 'movestart dragstart move [ dragend movestart zoomstart ] moveend zoomend moveend', true],
            // (`late`: the fingers move once more just before the call. The engine has that move and the page has no report of it, #6081.)
            ['tilt', 'pitchstart', 'movestart pitchstart [ pitchend movestart zoomstart ] moveend zoomend moveend', true, true],
        ]) {
            const r = await page.evaluate(async ([renderer, gesture, type, ease, late]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                const m = new mod.Map({container: el, renderer, center: [10, 30], zoom: 2.5, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('idle', r));
                const log = [], c = m.getCanvas(), wait = ms => new Promise(r => setTimeout(r, ms));
                for (const t of ['movestart', 'move', 'moveend', 'dragstart', 'dragend', 'zoomstart', 'zoomend', 'rotatestart', 'rotateend', 'pitchstart', 'pitchend']) m.on(t, () => log.push(t));
                let i = 1;
                m.once(type, () => { if (late) send('pointermove', ++i); log.push('['); if (ease === 'jump') m.jumpTo({bearing: 10}); else m.stop(); if (ease === true) m.easeTo({center: [20, 35], zoom: 3, duration: 200}); log.push(']'); });
                const at = {zoom: i => [[150 - 5 * i, 200], [250 + 5 * i, 200]], tilt: i => [[150, 260 - 6 * i], [250, 260 - 6 * i]], mouse: i => [[150 + 6 * i, 150]]}[gesture];
                const send = (type, i) => at(i).forEach(([x, y], k) => c.dispatchEvent(new PointerEvent(type, {pointerId: 11 + k, pointerType: gesture === 'mouse' ? 'mouse' : 'touch', isPrimary: !k, clientX: x, clientY: y, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true})));
                if (at) { send('pointerdown', 0); for (; i <= 10; i++) { send('pointermove', i); await new Promise(requestAnimationFrame); await wait(10); } send('pointerup', 10); }
                else c.dispatchEvent(new WheelEvent('wheel', {deltaY: -100, clientX: 150, clientY: 150, bubbles: true, cancelable: true}));
                await wait(600);
                // (A tilt fires drag events too, which MapLibre GL JS does not, #5930.)
                const out = {log: log.filter((t, i) => (gesture !== 'tilt' || !t.startsWith('drag')) && !(ease === true && t === 'move' && log.indexOf(']') < i && log.includes(']'))).join(' '), moving: m.isMoving(), zooming: m.isZooming()};
                m.remove(); el.remove();
                return out;
            }, [mode, gesture, type, ease, late]);
            // (The wheel can go on with a second movement after the call, as in MapLibre GL JS.)
            check(`[${mode}] maplibre-compat: ${ease === 'jump' ? 'jumpTo()' : ease ? 'stop() and easeTo()' : 'stop()'} in a ${type} listener of ${{zoom: 'a pinch', tilt: 'a tilt with two fingers', mouse: 'a drag', wheel: 'a wheel zoom'}[gesture]} fires the end events${ease ? ' of both movements' : ''}${late ? ', with a move on its way' : ''} (${gesture === 'wheel' ? '#5887' : late ? '#6081' : '#5922'})`,
                (gesture === 'wheel' ? r.log.startsWith(want) && !/zoomstart(?!.*zoomend)/.test(r.log) : r.log === want) && !r.moving && !r.zooming, JSON.stringify(r));
        }
        // stop() and easeTo() during an ease, outside a gesture: the zoom that follows starts no rotate or pitch, and the map does not step back. The page is
        // busy before the call, so the worker is some frames ahead of it. Repeated until it was (#6081), where the browser draws in a worker.
        const ahead = await page.evaluate(async ([renderer, inWorker]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), tries = [];
            for (let n = 0; n < 8 && !(tries.at(-1)?.on > 0); n++) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                const m = new mod.Map({container: el, renderer, center: [10, 30], zoom: 2.5, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('idle', r));
                m.easeTo({bearing: 90, pitch: 40, duration: 3000});
                while (m.getBearing() < 5) await new Promise(r => m.once('move', r));
                for (const t = performance.now(); performance.now() - t < 120;);
                const log = [], at = m.getBearing();
                for (const t of ['movestart', 'moveend', 'zoomstart', 'zoomend', 'rotatestart', 'rotateend', 'pitchstart', 'pitchend']) m.on(t, () => log.push(t));
                m.stop(); m.easeTo({zoom: 3, duration: 200});
                await new Promise(r => m.once('idle', r));
                tries.push({log: log.join(' '), on: m.getBearing() - at});
                m.remove(); el.remove();
                if (!inWorker) break;
            }
            return tries;
        }, [mode, mode === 'worker' && workerCan]);
        check(`[${mode}] maplibre-compat: stop() and easeTo({zoom}) during a turn by easeTo() fires the events of a zoom, and the map does not step back (#6081)`,
            ahead.every(t => t.log === 'rotateend pitchend moveend movestart zoomstart zoomend moveend') && (mode === 'main' || !workerCan || ahead.at(-1).on > 0), JSON.stringify(ahead));
        // remove() after stop() in a listener of a wheel zoom does not lose the `moveend`, as in MapLibre GL JS (#5887).
        const removed = lib => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 30], zoom: 2.5, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('idle', r));
            const log = [];
            for (const t of ['movestart', 'moveend', 'zoomstart', 'zoomend']) m.on(t, () => log.push(t));
            m.once('move', () => { m.stop(); m.remove(); });
            m.getCanvas().dispatchEvent(new WheelEvent('wheel', {deltaY: -100, clientX: 150, clientY: 150, bubbles: true, cancelable: true}));
            await new Promise(r => setTimeout(r, 800));
            el.remove();
            return log.join(' ');
        }, [lib, mode]).catch(e => String(e));
        const removedOurs = await removed('ours'), removedMl = await removed('ml');
        check(`[${mode}] maplibre-compat: stop() and remove() in a move listener of a wheel zoom keep the moveend, as in MapLibre GL JS (#5887)`,
            removedOurs === removedMl && removedMl === 'movestart zoomstart zoomend moveend', JSON.stringify({removedOurs, removedMl}));
        // stop() during an easeTo ends the movement inside the call, with moveend and no move, as in MapLibre GL JS (#2393).
        const stopOrder = lib => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const log = [];
            for (const t of ['movestart', 'move', 'moveend']) m.on(t, () => { if (log.at(-1) !== t || (t !== 'move' && t !== 'zoom')) log.push(t); });
            m.easeTo({center: [20, 50], duration: 2000});
            await new Promise(r => setTimeout(r, 500));
            log.push('|stop'); m.stop(); log.push('|stopret');
            await new Promise(r => setTimeout(r, 500));
            m.remove(); el.remove();
            return log.slice(log.indexOf('|stop')).join(' ');
        }, [lib, mode]).catch(e => String(e));
        const stopOurs = await stopOrder('ours'), stopMl = await stopOrder('ml');
        check(`[${mode}] stop() during an easeTo fires moveend inside the call and no move after it, as in MapLibre GL JS (#2393)`,
            stopOurs === stopMl && stopMl === '|stop moveend |stopret', JSON.stringify({stopOurs, stopMl}));
        // An easeTo or flyTo during a running ease ends the old movement and starts the new one inside the call, as in MapLibre GL JS (#2392).
        const easeOrder = (lib, second) => page.evaluate(async ([lib, renderer, second]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const log = [];
            for (const t of ['movestart', 'move', 'moveend']) m.on(t, () => { if (log.at(-1) !== t || (t !== 'move' && t !== 'zoom')) log.push(t); });
            m.easeTo({center: [20, 50], duration: 2000});
            await new Promise(r => setTimeout(r, 500));
            log.push('|call2'); m[second]({center: [30, 55], duration: 1000}); log.push('|ret2');
            await new Promise(r => setTimeout(r, 1500));
            m.remove(); el.remove();
            return log.slice(log.indexOf('|call2')).join(' ');
        }, [lib, mode, second]).catch(e => String(e));
        for (const second of ['easeTo', 'flyTo']) {
            const ours = await easeOrder('ours', second), ml = await easeOrder('ml', second);
            check(`[${mode}] ${second} during an easeTo fires moveend and movestart inside the call, as in MapLibre GL JS (#2392)`,
                ours === ml && ml.startsWith('|call2 moveend movestart |ret2'), JSON.stringify({ours, ml}));
        }
        // An easeTo or flyTo during a drag fires movestart inside the call, and the drag goes on: the ease fires moveend, and
        // the release fires dragend and a second moveend, as in MapLibre GL JS (#2469). The zoom events fire in the call too (#2474).
        const dragEase = (lib, second, early) => page.evaluate(async ([lib, renderer, second, early]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const log = [], c = m.getCanvas(), frame = () => new Promise(r => requestAnimationFrame(() => r()));
            for (const t of ['movestart', 'zoomstart', 'dragstart', 'dragend', 'move', 'zoom', 'zoomend', 'moveend']) m.on(t, () => { if (log.at(-1) !== t || (t !== 'move' && t !== 'zoom')) log.push(t); });
            const send = (type, [x, y]) => {
                const o = {bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window};
                c.dispatchEvent(lib === 'ml' ? new MouseEvent(type.replace('pointer', 'mouse'), o) : new PointerEvent(type, o));
            };
            send('pointerdown', [100, 100]); await frame();
            for (let i = 1; i < 8; i++) { send('pointermove', [100 + i * 8, 100]); await frame(); }
            await new Promise(r => setTimeout(r, 200));
            log.push('|call'); m[second]({center: [30, 55], zoom: 6, duration: early ? 3000 : 300}); log.push('|ret');
            // (`early`: the pointer lifts while the ease still runs.)
            // (It waits for the first `zoom` of the ease, not for a time: the report of the engine can come late. When the ease
            // has ended by then, the attempt is void and the caller tries again.)
            if (early) {
                for (let i = 0; i < 200 && !log.slice(log.indexOf('|call')).includes('zoom'); i++) await new Promise(r => setTimeout(r, 25));
                if (log.slice(log.indexOf('|call')).includes('moveend')) { m.remove(); el.remove(); return 'RETRY'; }
            } else for (let i = 0; i < 100 && !log.slice(log.indexOf('|call')).includes('moveend'); i++) await new Promise(r => setTimeout(r, 50));
            await new Promise(r => setTimeout(r, 100));
            send('pointerup', [200, 120]);
            if (early) for (let i = 0; i < 200 && log.slice(log.indexOf('|call')).filter(t => t === 'moveend').length < 2; i++) await new Promise(r => setTimeout(r, 25));
            else await new Promise(r => setTimeout(r, 600));
            m.remove(); el.remove();
            // (The number of frames differs between runs: a run of `move zoom` counts once.)
            return log.slice(log.indexOf('|call')).join(' ').replace(/(move zoom)( move zoom)*/g, '$1');
        }, [lib, mode, second, early]).catch(e => String(e));
        for (const second of ['easeTo', 'flyTo']) {
            const ours = await dragEase('ours', second), ml = await dragEase('ml', second);
            check(`[${mode}] ${second} during a drag fires movestart inside the call and moveend, dragend and moveend after it, as in MapLibre GL JS (#2469)`,
                ours === ml && ml === '|call movestart zoomstart |ret move zoom zoomend moveend dragend moveend', JSON.stringify({ours, ml}));
            // The release during the ease fires the `moveend` of the drag, and the ease goes on without a second `movestart`.
            const attempt = async lib => { let out; for (let i = 0; i < 4 && (i === 0 || out === 'RETRY'); i++) out = await dragEase(lib, second, true); return out; };
            const earlyOurs = await attempt('ours'), earlyMl = await attempt('ml');
            check(`[${mode}] ${second} during a drag, released while it runs, fires dragend and moveend and then the rest of the ease with no second movestart, as in MapLibre GL JS (#2469)`,
                earlyOurs === earlyMl && earlyMl === '|call movestart zoomstart |ret move zoom dragend moveend move zoom zoomend moveend', JSON.stringify({earlyOurs, earlyMl}));
        }
        // A drag that starts right after the press that stops a movement: the movement ends with its events before `movestart` of the drag, as in
        // MapLibre GL JS (ran next to it in Chromium; #6001). `gap` is the time from the press to the first move; 0 is the same task.
        // (The same for a turn and tilt with the right button, #6024.)
        for (const [kind, end] of [['flyTo', 'zoomend moveend'], ['easeTo', 'zoomend moveend'], ['fling', 'moveend']]) for (const turn of [false, true]) {
            const r = await page.evaluate(async ([renderer, kind, turn]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 5, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('idle', r));
                const log = [], out = [], c = m.getCanvas(), wait = ms => new Promise(r => setTimeout(r, ms));
                const until = async (f, ms) => { for (const t = performance.now(); !f() && performance.now() - t < ms;) await wait(5); return f(); };
                for (const t of ['movestart', 'moveend', 'dragstart', 'dragend', 'zoomstart', 'zoomend', 'rotatestart', 'rotateend', 'pitchstart', 'pitchend']) m.on(t, () => log.push(t));
                const send = (type, x, y, b = 0) => c.dispatchEvent(new PointerEvent('pointer' + type, {pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: type === 'move' ? -1 : b, buttons: type === 'up' ? 0 : b || 1, bubbles: true, cancelable: true}));
                const button = turn ? 2 : 0, last = turn ? 'rotateend' : 'dragend';
                for (const gap of [0, 8, 0, 8]) {
                    // (The movement must still run at the press: a fling can end before it on a busy machine, and is then thrown again.)
                    let runs = false;
                    for (let i = 0; i < 8 && !runs; i++) {
                        m.stop(); m.jumpTo({center: [0, 0], zoom: 5, bearing: 0, pitch: 20}); await wait(100); log.length = 0;
                        if (kind !== 'fling') m[kind]({center: [10, 5], zoom: 6, duration: 20000});
                        else { send('down', 100, 200); for (let k = 1; k <= 6; k++) { send('move', 100 + 30 * k, 200); await wait(12); } send('up', 280, 200); }
                        let moves = 0; const count = () => { moves++; };
                        m.on('move', count); await until(() => moves > 3, 3000); m.off('move', count);
                        runs = m.isMoving() && !log.includes('moveend');
                    }
                    if (!runs) { out.push('no movement at the press'); continue; }
                    log.length = 0;
                    send('down', 250, 200, button); if (gap) await wait(gap);
                    for (let k = 1; k <= 6; k++) { send('move', 250 - 8 * k, 200 + 4 * k, button); await wait(16); }
                    await wait(200); send('up', 202, 224, button);
                    await until(() => log.includes(last) && log.lastIndexOf('moveend') > log.indexOf(last) && !m.isMoving(), 8000); await wait(100);
                    out.push(log.join(' '));
                }
                m.remove(); el.remove();
                return out;
            }, [mode, kind, turn]).catch(e => [String(e)]);
            const events = turn ? ' movestart rotatestart pitchstart rotateend pitchend moveend' : ' movestart dragstart dragend moveend';
            check(`[${mode}] a ${turn ? 'turn' : 'drag'} right after the press that stops ${kind === 'fling' ? 'a fling' : kind} has a movestart and a moveend of its own, as in MapLibre GL JS (${turn ? '#6024' : '#6001'})`,
                r.length === 4 && r.every(l => l === end + events), JSON.stringify(r));
        }
        // A turn or a tilt with the mouse starts where the pointer is 3 px from the press, and its first step has the whole way from there, as in
        // MapLibre GL JS (#6042). Each case is the button, Ctrl, and the places of the pointer from the press.
        {
            const turns = lib => page.evaluate(async ([lib, renderer]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('idle', r));
                const log = [], out = {}, c = m.getCanvas(), wait = ms => new Promise(r => setTimeout(r, ms));
                for (const t of ['movestart', 'moveend', 'rotatestart', 'rotateend', 'pitchstart', 'pitchend', 'click']) m.on(t, () => log.push(t));
                const send = (type, [x, y], button, ctrlKey) => {
                    const o = {bubbles: true, cancelable: true, clientX: 200 + x, clientY: 250 + y, button: type === 'move' ? -1 : button, buttons: type === 'up' ? 0 : button || 1, ctrlKey, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window};
                    c.dispatchEvent(lib === 'ml' ? new MouseEvent('mouse' + type, {...o, button: Math.max(0, o.button)}) : new PointerEvent('pointer' + type, o));
                    if (type === 'up' && !button && lib === 'ml') c.dispatchEvent(new MouseEvent('click', o));
                };
                for (const [name, button, ctrl, ...at] of [['2 px', 2, false, [2, 0]], ['2 px up', 2, false, [0, -2]], ['there and back', 2, false, [2, 0], [0, 2], [0, 0]], ['3 px', 2, false, [3, 0]],
                    ['3 px up', 2, false, [0, -3]], ['in steps', 2, false, [1, 0], [2, 0], [3, 0], [10, 4]], ['Ctrl, 2 px', 0, true, [2, 0]], ['Ctrl, 3 px', 0, true, [3, 0]]]) {
                    m.jumpTo({bearing: 40, pitch: 20}); await wait(100); log.length = 0;
                    send('down', [0, 0], button, ctrl);
                    for (const p of at) { send('move', p, button, ctrl); await wait(30); }
                    // (A pause before the release, so that the turn has no inertia. The `moveend` of a turn can come late on a loaded machine.)
                    await wait(250); send('up', at.at(-1), button, ctrl);
                    for (let i = 0; i < 400 && !log.includes('moveend') && at.some(p => Math.hypot(...p) >= 3); i++) await wait(20);
                    await wait(150);
                    out[name] = [m.getBearing().toFixed(1), m.getPitch().toFixed(1), ...log].join(' ');
                }
                m.remove(); el.remove();
                return out;
            }, [lib, mode]).catch(e => String(e));
            const ours = await turns('ours'), ml = await turns('ml');
            check(`[${mode}] a turn and a tilt with the mouse start 3 px from the press, with the whole way from there, as in MapLibre GL JS (#6042)`,
                JSON.stringify(ours) === JSON.stringify(ml) && ml['2 px'] === '40.0 20.0' && ml['3 px'] === '42.4 20.0 movestart rotatestart rotateend moveend', JSON.stringify({ours, ml}));
        }
        // `contextmenu` comes once, after `mouseup`, and not for a press that turned the map or that a listener took, as in MapLibre GL JS (ran next to
        // it in Chromium; #6043). The browser sends the DOM event at the press on Linux and macOS, and after the release on Windows. The key for the
        // menu (no button, no pointer) and a long press on a touch screen fire it at once. The layer `f` covers the map.
        // Each event counts for the case that sent its DOM event, also when it comes late (#6148): the compat entry can wait
        // up to 1.1 s for the features before `contextmenu` (#5059).
        for (const entry of ['compat', 'main API']) {
            const at = x => `contextmenu@${x}` + (entry === 'compat' ? ' layer1' : ''), want = {click: 'mouseup ' + at(200), 'click on Windows': 'mouseup ' + at(200), '2 px': 'mouseup ' + at(200), '2 px on Windows': 'mouseup ' + at(202),
                turn: 'mouseup', 'turn on Windows': 'mouseup', 'key after a turn': at(150), 'click after a turn': 'mouseup ' + at(200), taken: 'mouseup', 'taken on Windows': 'mouseup', 'long press': at(200), prevented: true};
            const r = await page.evaluate(async ([entry, renderer, want]) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                const world = {type: 'Polygon', coordinates: [[[-90, -60], [90, -60], [90, 60], [-90, 60], [-90, -60]]]}, logs = {}, out = {}, wait = ms => new Promise(r => setTimeout(r, ms));
                let name;
                const log = (e, text) => (logs[e.originalEvent?.case ?? 'an event that no case sent'] ??= []).push(text);
                const style = {version: 8, sources: {f: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: world}}}, layers: [{id: 'f', type: 'fill', source: 'f'}]}, compat = entry === 'compat';
                let m, block = false;
                if (compat) { m = new (await import('/dist/map-jr-gl-maplibre-compat.js')).Map({container: el, renderer, center: [0, 0], zoom: 3, attributionControl: false, style}); m.on('contextmenu', 'f', e => log(e, 'layer' + e.features.length)); }
                else m = (await import('/dist/map-jr-gl.js')).createMap(el, {style, renderer, attribution: false, initialView: {center: [0, 0], zoom: 3}});
                const on = (t, f) => compat ? m.on(t, f) : m.listen(t, f);
                await m.once('idle');
                for (const t of ['mouseup', 'contextmenu']) on(t, e => log(e, t + (t === 'contextmenu' ? '@' + Math.round(e.point.x) : '')));
                on('mousedown', e => { if (block) e.preventDefault(); });
                const c = el.querySelector('canvas'), prevented = [];
                const send = (type, x, button, more) => c.dispatchEvent(Object.assign(new PointerEvent(type, {bubbles: true, cancelable: true, clientX: x, clientY: 250, button, buttons: type === 'pointerup' ? 0 : 2, pointerId: 1, pointerType: 'mouse', isPrimary: true, ...more}), {case: name}));
                const menu = (x, button = 2, more) => prevented.push(!send('contextmenu', x, button, more));
                const click = (late, to = 200) => { send('pointerdown', 200, 2); if (!late) menu(200); if (to !== 200) send('pointermove', to, -1); send('pointerup', to, 2); if (late) menu(to); };
                // (A case waits until it has as many entries as it expects, for 5 s at most, and then for more that should not come.)
                const arrived = async () => { for (const end = performance.now() + 5000; (logs[name]?.length ?? 0) < want[name].split(' ').length && performance.now() < end;) await wait(20); };
                const run = async (n, act) => { name = n; out[n] = ''; act(); await arrived(); await wait(500); };
                await run('click', () => click(false)); await run('click on Windows', () => click(true));
                await run('2 px', () => click(false, 202)); await run('2 px on Windows', () => click(true, 202));
                await run('turn', () => click(false, 240)); await run('turn on Windows', () => click(true, 240));
                await run('key after a turn', () => menu(150, -1));
                await run('click after a turn', () => click(true));
                block = true; await run('taken', () => click(false)); await run('taken on Windows', () => click(true)); block = false;
                // (The long press counts only what came before the finger lifted.)
                const touch = {pointerType: 'touch', pointerId: 2}; name = 'long press'; out[name] = ''; send('pointerdown', 200, 0, touch); menu(200, 0, touch); await arrived();
                const held = (logs[name] ?? []).join(' '); send('pointerup', 200, 0, touch); await wait(500);
                for (const n of new Set([...Object.keys(out), ...Object.keys(logs)])) out[n] = logs[n]?.join(' ') ?? '';
                out['long press'] = held;
                out.prevented = prevented.length === 11 && prevented.every(Boolean);
                if (compat) m.remove(); else m.destroy(); el.remove();
                return out;
            }, [entry, mode, want]).catch(e => ({error: String(e)}));
            check(`[${mode}] ${entry}: contextmenu comes once after mouseup, and not for a press that turns the map (#6043)`, JSON.stringify(r) === JSON.stringify(want), JSON.stringify(r));
        }
        // A drag on the globe changes the zoom with the latitude, so that the globe keeps its size. As in MapLibre GL JS, the compat entry fires only the
        // events of the drag and of the move (#6060). The main API tells the page of the zoom. (Real mouse input, and a pause before the release, so that
        // the drag has no inertia.)
        {
            const open = (lib, globe) => page.evaluate(async ([lib, renderer, globe]) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                const view = {center: [10, 30], zoom: 2.5}, style = {version: 8, ...globe && {projection: {type: 'globe'}}, sources: {}, layers: [{id: 'bg', type: 'background'}]}, log = [];
                let m, on, place, ease = () => m.easeTo({zoom: 3.5, duration: 1500});
                if (lib === 'main API') {
                    m = (await import('/dist/map-jr-gl.js')).createMap(el, {style, renderer, attribution: false, initialView: view});
                    ease = () => { m.moveTo({zoom: 3.5, duration: 1500}); };
                    on = (t, f) => m.listen(t, f); place = () => { const v = m.state.get().view; return [v.center[1], v.zoom]; };
                } else {
                    const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                    if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                    m = new mod.Map({container: el, renderer, attributionControl: false, style, ...view});
                    on = (t, f) => m.on(t, f); place = () => [m.getCenter().lat, m.getZoom()];
                }
                await new Promise(r => { on('idle', r); });
                for (const t of ['movestart', 'moveend', 'zoomstart', 'zoom', 'zoomend', 'dragstart', 'dragend', 'rotatestart', 'rotateend']) on(t, () => { if (log.at(-1) !== t) log.push(t); });
                window.dragLog = {log, place, ease, m, on, stopMap: () => m.stop(), repaint: () => m.triggerRepaint(), end: () => { if (m.remove) m.remove(); else m.destroy(); el.remove(); return [...place.at ?? [], log.join(' ')]; }};
            }, [lib, mode, globe]);
            const logged = type => page.waitForFunction(t => window.dragLog.log.includes(t), type, {timeout: 8000, polling: 20}).then(() => true, () => false);
            const pull = async () => { await page.mouse.move(200, 150); await page.mouse.down(); for (let i = 1; i <= 10; i++) { await page.mouse.move(200, 150 + 8 * i); await page.waitForTimeout(16); } return logged('dragstart'); };
            const drop = async () => {
                await page.waitForTimeout(300); await page.mouse.up(); await logged('moveend'); await page.waitForTimeout(150);
                return page.evaluate(() => { const d = window.dragLog; d.place.at = d.place().map(v => v.toFixed(2)); return d.end(); });
            };
            const turned = async lib => { await open(lib, true); await pull(); return drop(); };
            const ours = await turned('ours'), ml = await turned('ml'), api = await turned('main API');
            check(`[${mode}] a drag on the globe to another latitude fires no zoom events, as in MapLibre GL JS, and the main API fires them (#6060)`,
                ours + '' === ml + '' && ml[2] === 'movestart dragstart dragend moveend' && ml[1] < 2.45 && api[1] === ml[1] && /zoomstart zoom .*zoomend/.test(api[2]), JSON.stringify({ours, ml, api}));
            // The same for a pan of the globe with an arrow key, which keeps the zoom (#6071). A wheel zoom during that pan fires its events.
            for (const wheel of [false, true]) {
                const keyed = async lib => {
                    await open(lib, true); await page.mouse.move(200, 150);
                    await page.evaluate(() => [...document.querySelectorAll('canvas')].at(-1).focus());
                    await page.keyboard.press('ArrowUp');
                    if (wheel) await page.mouse.wheel(0, -200);
                    await logged(wheel ? 'zoomend' : 'moveend');
                    return drop();
                };
                const ours = await keyed('ours'), ml = await keyed('ml'), api = wheel ? [] : await keyed('main API');
                // (Whether the pan has ended before the zoom begins depends on the time.)
                check(`[${mode}] ${wheel ? 'a wheel zoom during ' : ''}a pan of the globe with an arrow key fires ${wheel ? 'its' : 'no'} zoom events, as in MapLibre GL JS${wheel ? '' : ', and the main API fires them'} (#6071)`,
                    wheel ? [ours, ml].every(r => /^movestart (moveend movestart )?zoomstart zoom zoomend moveend$/.test(r[2])) : ours + '' === ml + '' && ml[2] === 'movestart moveend' && ml[0] > 35 && api[2] === 'movestart zoomstart zoom zoomend moveend', JSON.stringify({ours, ml, api}));
            }
            // Each arrow key pans the globe to the center of MapLibre GL JS, which turns the old center to the point 100 px beside the middle of the map (#6078).
            for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
                const panned = async lib => {
                    await open(lib, true);
                    await page.evaluate(() => [...document.querySelectorAll('canvas')].at(-1).focus());
                    await page.keyboard.press(key);
                    await logged('moveend');
                    return page.evaluate(() => { const d = window.dragLog, at = d.m.getCenter ? d.m.getCenter().toArray() : d.m.state.get().view.center; d.end(); return [...at]; });
                };
                const ours = await panned('ours'), ml = await panned('ml'), api = await panned('main API');
                check(`[${mode}] ${key} pans the globe to the center of MapLibre GL JS (#6078)`,
                    Math.hypot(ml[0] - 10, ml[1] - 30) > 5 && [ours, api].every(r => r.every((v, i) => Math.abs(v - ml[i]) < 1e-4)), JSON.stringify({ours, ml, api}));
            }
            // A press with the right button lets an ease go on until the pointer has moved 3 px, and a turn then ends the ease before its own movement, as in
            // MapLibre GL JS (#6061). (An ease that ended before the press, on a loaded machine, runs again.)
            for (const turns of [false, true]) {
                const pressed = async lib => {
                    for (let i = 0; ; i++) {
                        await open(lib, false); await page.mouse.move(200, 150);
                        await page.evaluate(() => { const d = window.dragLog; window.addEventListener('pointerdown', () => d.log.push('press'), {capture: true, once: true}); d.ease(); });
                        await logged('zoom');
                        await page.mouse.down({button: 'right'});
                        for (const x of turns ? [202, 220, 240] : [202]) await page.mouse.move(x, 150);
                        // (A pause before the release, so that the turn has no inertia.)
                        if (turns) { await logged('rotatestart'); await page.waitForTimeout(300); }
                        await page.mouse.up({button: 'right'});
                        await page.waitForFunction(last => { const {log} = window.dragLog; return log.at(-1) === 'moveend' && log.includes(last); }, turns ? 'rotateend' : 'moveend', {timeout: 8000, polling: 20}).catch(() => {});
                        await page.waitForTimeout(150);
                        const [log, zoom] = await page.evaluate(() => { const d = window.dragLog, zoom = d.place()[1]; return [d.end().at(-1), zoom]; });
                        if (i === 4 || !(log.indexOf('moveend') < log.indexOf('press'))) return log.replace(/ zoom\b/g, '') + (zoom < 3.499 ? ', stopped' : ', arrived');
                    }
                };
                const ours = await pressed('ours'), ml = await pressed('ml'), api = await pressed('main API');
                check(`[${mode}] a press with the right button during an ease ${turns ? 'that turns the map ends the ease first' : 'lets it go on'}, as in MapLibre GL JS (#6061)`,
                    ours === ml && api === ml && ml === 'movestart zoomstart press zoomend moveend' + (turns ? ' movestart rotatestart rotateend moveend, stopped' : ', arrived'), JSON.stringify({ours, ml, api}));
            }
            // A drag that moves nothing in MapLibre GL JS leaves the map where it is, and an ease goes on during it: the middle button (#6075), and the left one while `dragPan` is off (#6076). (An ease that
            // ended before the press, on a loaded machine, runs again.)
            for (const kind of ['middle', 'left']) {
                const still = async (lib, eases) => {
                    for (let i = 0; ; i++) {
                        await open(lib, false); await page.mouse.move(200, 150);
                        await page.evaluate(([kind, eases]) => {
                            const d = window.dragLog;
                            if (kind === 'left') (d.m._map ?? d.m).dragPan.disable();
                            window.addEventListener('pointerdown', () => d.log.push('press'), {capture: true, once: true});
                            if (eases) d.ease();
                        }, [kind, eases]);
                        if (eases) await logged('zoom');
                        await page.mouse.down({button: kind});
                        for (const x of [210, 230, 250]) { await page.mouse.move(x, x - 20); await page.waitForTimeout(16); }
                        await page.mouse.up({button: kind});
                        if (eases) await logged('moveend');
                        await page.waitForTimeout(150);
                        const r = await page.evaluate(() => { const d = window.dragLog, at = d.place().map(v => v.toFixed(2)) + ' '; return at + d.end().at(-1).replace(/ zoom\b/g, ''); });
                        if (i === 4 || !(r.indexOf('moveend') > 0 && r.indexOf('moveend') < r.indexOf('press'))) return r;
                    }
                };
                for (const eases of [false, true]) {
                    const ours = await still('ours', eases), ml = await still('ml', eases), api = await still('main API', eases);
                    check(`[${mode}] a drag with the ${kind} button${kind === 'left' ? ' while dragPan is off' : ''} ${eases ? 'lets an ease go on' : 'moves nothing'}, as in MapLibre GL JS (${kind === 'left' ? '#6076' : '#6075'})`,
                        ours === ml && api === ml && ml === (eases ? '30.00,3.50 movestart zoomstart press zoomend moveend' : '30.00,2.50 press'), JSON.stringify({ours, ml, api}));
                }
            }
            // A drag ends when the left button lifts, also while another button stays down, as in MapLibre GL JS, and the pointer then moves nothing (#6075). The
            // browser sends a move and no `pointerup` for that release. (A pause before it, so that the drag has no inertia.)
            for (const [first, other] of [['left', 'middle'], ['left', 'right'], ['middle', 'left']]) {
                const chorded = async lib => {
                    await open(lib, false); await page.mouse.move(200, 150);
                    await page.evaluate(() => { const d = window.dragLog; d.on('idle', () => d.log.push('idle')); });
                    const state = () => page.evaluate(() => { const d = window.dragLog; return {at: d.place().map(v => v.toFixed(2)).join(), moving: d.m.isMoving ? d.m.isMoving() : d.m.state.get().moving, log: d.log.filter(t => !/^(zoom|rotate|idle)/.test(t)).join(' '), idle: d.log.lastIndexOf('idle') > d.log.lastIndexOf('moveend')}; });
                    const move = async (from, to) => { for (let v = from + 20; v <= to; v += 20) { await page.mouse.move(200 + v, 150 - v); await page.waitForTimeout(16); } };
                    await page.mouse.down({button: first});
                    if (first !== 'left') await page.mouse.down({button: 'left'});
                    await move(0, 60); await page.waitForTimeout(300);
                    if (first === 'left') await page.mouse.down({button: other});
                    await page.mouse.up({button: 'left'});
                    await logged('moveend'); await page.waitForTimeout(150);
                    const lifted = await state();
                    await move(60, 140); await page.waitForTimeout(150);
                    const moved = await state();
                    await page.mouse.up({button: first === 'left' ? other : first});
                    // (MapLibre GL JS turns the map with the right button that stays down, which leaves the center and the zoom.)
                    await page.waitForFunction(() => { const {log} = window.dragLog; return log.lastIndexOf('idle') > log.lastIndexOf('moveend'); }, null, {timeout: 8000, polling: 20}).catch(() => {});
                    await page.waitForTimeout(150);
                    const end = await state();
                    await page.evaluate(() => window.dragLog.end());
                    // (The turn of MapLibre GL JS has a movement of its own after that of the drag.)
                    for (const s of [moved, end]) if (lib === 'ml' && other === 'right') { s.log = s.log.slice(0, lifted.log.length); s.moving = false; }
                    return [lifted, moved, end];
                };
                const ours = await chorded('ours'), ml = await chorded('ml'), api = await chorded('main API');
                const rest = r => r.every(s => s.at === r[0].at && !s.moving && s.log === 'movestart dragstart dragend moveend') && r[2].idle;
                check(`[${mode}] a drag ${first === 'left' ? `with the ${other} button pressed during it` : `begun while the ${first} button is down`} ends when the left button lifts, as in MapLibre GL JS (#6075)`,
                    rest(ml) && [ours, api].every(r => rest(r) && r[0].at === ml[0].at), JSON.stringify({ours, ml, api}));
            }
            // A turn with the right button ends when another button is pressed during it and the two are released in either order (#6083). The browser sends a
            // move of no length for the other button.
            for (const first of ['left', 'right']) {
                const turned = async lib => {
                    await open(lib, false); await page.mouse.move(150, 150);
                    await page.evaluate(() => { const d = window.dragLog; d.on('idle', () => d.log.push('idle')); });
                    const move = async from => { for (let v = from; v < from + 80; v += 20) { await page.mouse.move(150 + v, 150 + v / 4); await page.waitForTimeout(16); } };
                    await page.mouse.down({button: 'right'}); await page.mouse.down();
                    await move(20); await page.mouse.up({button: first});
                    await move(100); await page.mouse.up({button: first === 'left' ? 'right' : 'left'});
                    const rests = await page.waitForFunction(() => { const {log, m} = window.dragLog; return log.includes('moveend') && log.lastIndexOf('idle') > log.lastIndexOf('moveend') && !(m._map ?? m).isMoving(); }, null, {timeout: 4000, polling: 20}).then(() => true, () => false);
                    return page.evaluate(rests => { const log = window.dragLog.end().at(-1), count = t => log.split(t).length; return {rests: rests && count('movestart') === count('moveend') && count('rotatestart') > 1 && count('rotatestart') === count('rotateend'), log}; }, rests);
                };
                const ours = await turned('ours'), ml = await turned('ml'), api = await turned('main API');
                check(`[${mode}] a turn during which the left button was pressed comes to rest when the ${first} button is released first, as in MapLibre GL JS (#6083)`,
                    [ours, ml, api].every(r => r.rests), JSON.stringify({ours, ml, api}));
            }
            // A second button of the mouse that goes down or up while the first one is down fires the events of MapLibre GL JS (#6103, #6132, #6134, #6137). The browser sends a
            // `pointermove` for it. Each step is a button with + or - (L, M, R), a place to move to, a pause, so that the drag has no inertia, or the event to wait for.
            // (`boxzoomstart` is left out: it comes at the press here, and in MapLibre GL JS at the first move.)
            const buttonNames = {L: 'left', M: 'middle', R: 'right'};
            const secondButton = async (lib, steps, zoomButton, prevent) => {
                await open(lib, false); await page.mouse.move(200, 200);
                await page.evaluate(async ([lib, zoomButton, prevent]) => {
                    const d = window.dragLog, el = document.body.lastElementChild;
                    if (zoomButton) { d.m.addControl(new (await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js')).NavigationControl()); Object.assign(el.querySelector('[class*=zoom-in]').style, {position: 'fixed', left: '300px', top: '100px', width: '30px', height: '30px'}); }
                    d.log.length = 0;
                    for (const t of ['mousedown', 'mouseup', 'click', 'contextmenu', 'boxzoomcancel']) d.on(t, e => { const {button} = e.originalEvent ?? e; d.log.push(t + (/^mouse/.test(t) ? button : '')); if (prevent && t === 'mousedown' && button === 1) e.preventDefault(); });
                }, [lib, zoomButton, prevent]);
                for (const s of steps.split(' ')) {
                    if (s === 'pause') await page.waitForTimeout(300);
                    else if (s === 'moveend') await logged(s);
                    else if (s.startsWith('Shift')) await page.keyboard[s.endsWith('+') ? 'down' : 'up']('Shift');
                    else if (buttonNames[s[0]]) await page.mouse[s[1] === '+' ? 'down' : 'up']({button: buttonNames[s[0]]});
                    else await page.mouse.move(...s.split(',').map(Number), {steps: 4});
                }
                if (/dragstart/.test(await page.evaluate(() => window.dragLog.log.join()))) await logged('moveend');
                await page.waitForTimeout(150);
                return page.evaluate(() => window.dragLog.end().at(-1));
            };
            for (const [issue, what, steps, want] of [
                ['#6103', 'a left click while the middle button is down', 'M+ L+ L- M-', 'mousedown1 mousedown0 mouseup0 click mouseup1'],
                ['#6103', 'a left drag that returns to its start while the middle button is down', 'M+ L+ 250,200 200,200 pause L- moveend M-', 'mousedown1 mousedown0 movestart dragstart mouseup0 dragend moveend mouseup1'],
                ['#6103', 'two left clicks 40 px apart while the middle button is down', 'M+ L+ L- 240,200 L+ L- M-', 'mousedown1 mousedown0 mouseup0 click mousedown0 mouseup0 click mouseup1'],
                ['#6103', 'a click with Shift while the middle button is down', 'M+ Shift+ L+ L- Shift- M-', 'mousedown1 mousedown0 mouseup0 boxzoomcancel mouseup1'],
                ['#6132', 'a middle click while the left button is down', 'L+ M+ M- L-', 'mousedown0 mousedown1 mouseup1 mouseup0'],
                ['#6132', 'the middle button first down and first up', 'M+ L+ M- L-', 'mousedown1 mousedown0 mouseup1 mouseup0'],
                ['#6132', 'the right button first down and first up', 'R+ L+ R- L-', 'mousedown2 mousedown0 mouseup2 mouseup0'],
                ['#6134', 'a left click while the right button is down', 'R+ L+ L- R-', 'mousedown2 mousedown0 mouseup0 click mouseup2'],
                ['#6134', 'a right click while the middle button is down', 'M+ R+ R- M-', 'mousedown1 mousedown2 mouseup2 contextmenu mouseup1'],
                ['#6134', 'a middle click during a drag', 'L+ 250,200 M+ M- 290,200 pause L-', 'mousedown0 movestart dragstart mousedown1 mouseup1 mouseup0 dragend moveend'],
                ['#6137', 'a left press of 1 px after a move with the middle button', 'M+ 240,200 L+ 241,200 L- M-', 'mousedown1 mousedown0 mouseup0 click mouseup1'],
            ]) {
                const r = {};
                for (const lib of ['ours', 'ml', 'main API']) r[lib] = (await secondButton(lib, steps));
                check(`[${mode}] ${what} fires the events of MapLibre GL JS (${issue})`, Object.values(r).every(log => log === want), JSON.stringify(r));
            }
            // (A listener that prevents each press of the middle button ends the drag: MapLibre GL JS ends it at the press, and this library when the left button lifts.)
            const stops = {};
            for (const lib of ['ours', 'ml', 'main API']) stops[lib] = await secondButton(lib, 'L+ 250,200 pause M+ M- pause L-', false, true);
            check(`[${mode}] a drag ends when a listener prevents the press of a second button (#6134)`, Object.values(stops).every(log => log.split('dragend').length === 2 && log.split('moveend').length === 2 && log.includes('mousedown1')), JSON.stringify(stops));
            // (A second button and the state of the first one, found in the review of #6162. `cover` is an element over the map from 300,100 to 330,130. `prevent` and `stop` name events whose listener calls
            // `preventDefault()` or `stop()`. Each synthetic step is the type of an event, its `button` and `buttons`, its place and its `pointerType`.)
            const withState = async (lib, steps, {cover, prevent, stop, turnOff}) => {
                await open(lib, false); await page.mouse.move(200, 200);
                await page.evaluate(([cover, prevent, stop, turnOff]) => {
                    const d = window.dragLog, map = d.m._map ?? d.m;
                    if (cover) document.body.lastElementChild.append(Object.assign(document.createElement('div'), {style: 'position:absolute;left:300px;top:100px;width:30px;height:30px;z-index:9'}));
                    if (turnOff) map.dragRotate.disable();
                    d.log.length = 0;
                    for (const t of ['mousedown', 'mouseup', 'contextmenu']) d.on(t, e => {
                        const name = t + (t === 'contextmenu' ? '' : (e.originalEvent ?? e).button);
                        d.log.push(name);
                        if (name === prevent) e.preventDefault();
                        if (name === stop) map.stop();
                    });
                }, [cover, prevent, stop, turnOff]);
                for (const s of steps.split(' ')) {
                    if (s === 'pause') await page.waitForTimeout(300);
                    else if (s === 'moveend') await logged(s);
                    else if (buttonNames[s[0]]) await page.mouse[s[1] === '+' ? 'down' : 'up']({button: buttonNames[s[0]]});
                    else if (s.startsWith('pointer')) await page.evaluate(([type, button, buttons, x, pointerType = 'mouse']) => {
                        const c = [...document.querySelectorAll('canvas')].at(-1);
                        c.dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true, pointerId: 1, pointerType, isPrimary: true, button: +button, buttons: +buttons, clientX: +x, clientY: 200}));
                    }, s.split(':'));
                    else await page.mouse.move(...s.split(',').map(Number), {steps: 4});
                }
                if (/movestart/.test(await page.evaluate(() => window.dragLog.log.join()))) await logged('moveend');
                await page.waitForTimeout(150);
                return page.evaluate(() => window.dragLog.end().at(-1));
            };
            // (`ml`: what MapLibre GL JS fires, where it differs: it reads `mouseup` on the map only, or reads no pointer events.)
            for (const [what, steps, options, want, ml = want] of [
                ['a drag whose left button lifts on an element, where the right one went down, ends there', 'L+ 260,150 310,110 pause R+ L- moveend 260,200 R-', {cover: true},
                    'mousedown0 movestart dragstart mouseup0 dragend moveend mouseup2', 'mousedown0 movestart dragstart dragend moveend mouseup2'],
                ['a drag whose left button lifts on the map, after the right one went down on an element, ends there', 'L+ 260,150 310,110 pause R+ 260,200 pause L- moveend 300,230 R-', {cover: true},
                    'mousedown0 movestart dragstart mouseup0 dragend moveend mouseup2'],
                ['a right click on an element while the middle button is down opens no menu of the map', 'M+ 310,110 R+ R- M-', {cover: true}, 'mousedown1 mouseup1', 'mousedown1'],
                ['the left button pans while the right one is down and dragRotate is off', 'L+ R+ 260,220 pause R- L-', {turnOff: true}, 'mousedown0 mousedown2 movestart dragstart mouseup2 mouseup0 dragend moveend'],
                ['the left button pans after the right one went down while dragRotate is off', 'R+ L+ 260,220 pause L- moveend R-', {turnOff: true}, 'mousedown2 mousedown0 movestart dragstart mouseup0 dragend moveend mouseup2'],
                ['a left button whose press a listener took moves nothing after a right click', 'L+ 250,220 R+ R- 300,240 pause L-', {prevent: 'mousedown0'}, 'mousedown0 mousedown2 mouseup2 contextmenu mouseup0'],
                ...['mousedown2', 'mouseup2'].map(stop => [`stop() in the ${stop.slice(0, -1)} of the right button does not end the drag of the left one`, 'L+ 250,220 pause R+ R- 280,220 pause L-', {stop},
                    'mousedown0 movestart dragstart mousedown2 mouseup2 mouseup0 dragend moveend']),
                ['a synthetic right drag whose moves name the left button turns the map', 'pointerdown:2:0:200 pointermove:0:1:230 pointermove:0:1:260 pause pointerup:2:0:260', {}, 'mousedown2 movestart rotatestart mouseup2 rotateend moveend', null],
                ['a pen with its second button moves nothing while dragRotate is off', 'pointerdown:2:2:200:pen pointermove:-1:2:230:pen pointermove:-1:2:260:pen pause pointerup:2:0:260:pen', {turnOff: true}, 'mousedown2 mouseup2', null],
            ]) {
                const r = {};
                for (const lib of ['ours', 'main API', ...ml ? ['ml'] : []]) r[lib] = await withState(lib, steps, options);
                check(`[${mode}] ${what} (#6162)`, Object.entries(r).every(([lib, log]) => log === (lib === 'ml' ? ml : want)), JSON.stringify(r));
            }
            const onZoom = [await secondButton('ours', 'M+ 315,115 L+ L- M-', true), await secondButton('ml', 'M+ 315,115 L+ L- M-', true)];
            check(`[${mode}] a left click on a zoom button while the middle button is down fires no click of the map, as in MapLibre GL JS (#6103)`,
                onZoom.every(log => log.startsWith('mousedown1') && !/mousedown0|click/.test(log)), JSON.stringify(onZoom));
            // A quick click ends an ease before `mouseup` and `click`, as in MapLibre GL JS (#6077). The page is busy before it, so the worker is a frame
            // ahead: the camera at `moveend` is the one that stays. (MapLibre GL JS reads the mouse events, and this library the pointer events.)
            const clicked = async lib => {
                for (let i = 0; ; i++) {
                    await open(lib, false);
                    await page.evaluate(() => { const d = window.dragLog; for (const t of ['mousedown', 'mouseup', 'click']) d.on(t, () => d.log.push(t)); d.on('moveend', () => { d.ended = d.place() + ''; }); d.ease(); });
                    await logged('zoom');
                    const r = await page.evaluate(async () => {
                        const d = window.dragLog, c = [...document.querySelectorAll('canvas')].at(-1), at = performance.now();
                        while (performance.now() - at < 100);
                        for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) c.dispatchEvent(new (type.startsWith('p') ? PointerEvent : MouseEvent)(type, {bubbles: true, cancelable: true, clientX: 200, clientY: 150, button: 0, buttons: type.endsWith('down') ? 1 : 0, ...type.startsWith('p') && {pointerId: 1, pointerType: 'mouse', isPrimary: true}}));
                        await new Promise(r => setTimeout(r, 800));
                        const stays = d.place() + '' === d.ended;
                        return d.end().at(-1).replace(/ zoom\b/g, '') + (stays ? '' : ', moved after moveend');
                    });
                    if (i === 4 || !(r.indexOf('moveend') < r.indexOf('mousedown'))) return r;
                }
            };
            const clickOurs = await clicked('ours'), clickMl = await clicked('ml'), clickApi = await clicked('main API');
            check(`[${mode}] a quick click during an ease ends it before mouseup and click, as in MapLibre GL JS (#6077)`,
                clickOurs === clickMl && clickApi === clickMl && clickMl === 'movestart zoomstart mousedown zoomend moveend mouseup click', JSON.stringify({clickOurs, clickMl, clickApi}));
            // remove() in a listener of the press that stops an ease: the movement still ends, with its events, as in MapLibre GL JS (#6102). (An ease that ended
            // before the press, on a loaded machine, runs again.)
            const removedAt = async lib => {
                for (let i = 0; ; i++) {
                    await open(lib, false); await page.mouse.move(200, 150);
                    await page.evaluate(() => { const d = window.dragLog; d.on('mousedown', () => { d.log.push('press'); if (d.m.remove) d.m.remove(); else d.m.destroy(); }); d.ease(); });
                    await logged('zoom');
                    await page.mouse.down(); await page.waitForTimeout(50); await page.mouse.up(); await page.waitForTimeout(100);
                    const r = await page.evaluate(() => { const {log, m} = window.dragLog; for (const el of document.querySelectorAll('div[style*="z-index: 99"], div[style*="z-index:99"]')) el.remove(); return log.join(' ').replace(/ zoom\b/g, '') + ((m._map ?? m).isMoving() ? ', moving' : ''); });
                    if (i === 4 || !(r.indexOf('moveend') > 0 && r.indexOf('moveend') < r.indexOf('press'))) return r;
                }
            };
            const goneOurs = await removedAt('ours'), goneMl = await removedAt('ml'), goneApi = await removedAt('main API');
            check(`[${mode}] remove() in a mousedown listener during an ease fires zoomend and moveend, as in MapLibre GL JS (#6102)`,
                goneOurs === goneMl && goneApi === goneMl && goneMl === 'movestart zoomstart press zoomend moveend', JSON.stringify({goneOurs, goneMl, goneApi}));
            // Over 3D terrain the center comes to the ground after that `moveend`, and a marker stays on its place. (The ease does not follow the hills.)
            // A tile that arrives, a repaint or a second click before that is no second movement (#6131).
            const landed = await page.evaluate(async renderer => {
                const {Map, Marker, addProtocol, removeProtocol} = await import('/dist/map-jr-gl-maplibre-compat.js');
                const tile = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), x = tile.getContext('2d'), d = x.createImageData(256, 256);
                for (let i = 0; i < 65536; i++) { const h = 32768 + Math.round(1000 + 1500 * Math.sin(i % 256 / 40) ** 2); d.data.set([h >> 8, h & 255, 0, 255], i * 4); }
                x.putImageData(d, 0, 0);
                const data = await (await new Promise(r => tile.toBlob(r))).arrayBuffer();
                addProtocol('slope6077', async () => ({data: data.slice(0)}));
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'})), dot = Object.assign(document.createElement('div'), {style: 'width:10px;height:10px'});
                const m = new Map({container: el, renderer, center: [10, 46], zoom: 11, pitch: 50, attributionControl: false, style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['slope6077://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, maxzoom: 12}}, terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('idle', r));
                new Marker({element: dot}).setLngLat([10.03, 46]).addTo(m);
                let height, ends = 0;
                m.on('moveend', () => { height ??= m.getCenterElevation(); ends++; });
                m.easeTo({center: [10.2, 46], duration: 1500, easing: t => t});
                await new Promise(r => m.on('move', () => { if (m.getCenter().lng > 10.09) r(); }));
                for (const [type, buttons] of [['pointerdown', 1], ['pointerup', 0], ['pointerdown', 1], ['pointerup', 0]]) m.getCanvas().dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true, clientX: 200, clientY: 200, button: 0, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true}));
                m.triggerRepaint();
                await new Promise(r => setTimeout(r, 800));
                const at = dot.getBoundingClientRect(), to = m.project([10.03, 46]), out = {off: Math.hypot(at.x + 5 - to.x, at.y + 5 - to.y), rose: m.getCenterElevation() - height, lng: m.getCenter().lng, ends};
                m.remove(); el.remove(); removeProtocol('slope6077');
                return out;
            }, mode);
            check(`[${mode}] a quick click that ends an ease over 3D terrain fires one moveend and keeps a marker on its place (#6077, #6131)`, landed.ends === 1 && landed.off < 1.5 && Math.abs(landed.rose) > 100 && landed.lng < 10.19, JSON.stringify(landed));
            // A drag that stays down after its wheel zoom keeps the `idle` that the map waited with, and `stop()` in that `zoomend` ends the movement (#6044).
            // For the `idle` check, the wait of 200 ms is made longer and a repaint during it gives the `idle` that the map holds.
            const held = async (lib, stop) => {
                await open(lib, false);
                await page.evaluate(stop => { const {log, on, stopMap} = window.dragLog; on('idle', () => log.push('idle')); if (stop) on('zoomend', stopMap); }, stop);
                await pull();
                if (!stop) await page.evaluate(() => { const set = window.setTimeout; window.setTimeout = (f, ms, ...a) => set(f, ms === 200 ? 2000 : ms, ...a); window.restoreTimeout = () => { window.setTimeout = set; }; });
                await page.mouse.wheel(0, -200);
                if (!stop) { await page.waitForTimeout(1300); await page.evaluate(() => window.dragLog.repaint()); }
                await logged('zoomend');
                await page.evaluate(() => window.restoreTimeout?.());
                await page.waitForTimeout(500);
                await page.mouse.up();
                if (!stop) await page.waitForFunction(() => { const {log} = window.dragLog, i = log.indexOf('moveend'); return i >= 0 && log.indexOf('idle', i) > 0; }, null, {timeout: 4000, polling: 50}).catch(() => {});
                else await page.waitForTimeout(800);
                return page.evaluate(() => window.dragLog.end().at(-1).replace(/ zoom\b/g, ''));
            };
            const rests = await held('ours', false), stopped = await held('ours', true), stoppedMl = await held('ml', true);
            check(`[${mode}] an idle follows the moveend of a drag whose wheel zoom ended while the button was down (#6044)`, /zoomend .*moveend.* idle/.test(rests), rests);
            check(`[${mode}] stop() in the zoomend of a wheel zoom during a drag fires one moveend, as in MapLibre GL JS (#6044)`,
                [stopped, stoppedMl].every(r => r.split('moveend').length === 2 && /zoomend .*dragend .*moveend/.test(r)), JSON.stringify({stopped, stoppedMl}));
            // A press with the right button right after a drag stops the fling that has not started, and the movement ends with one `moveend`. A fling
            // that has started goes on (#6061). `at once`: before the frame that sends the fling. `sent`: in that frame, before a report of it.
            // One with the middle button always lets the fling go on (#6075), and one with the left button always stops it (#6077).
            for (const [name, button] of [['right', 2], ['middle', 1], ['left', 0]]) for (const when of ['at once', 'sent', 'started']) {
                const goesOn = button === 1 || button === 2 && when === 'started';
                const flung = async lib => {
                    await open(lib, false);
                    return page.evaluate(async ([when, button]) => {
                        const d = window.dragLog, c = [...document.querySelectorAll('canvas')].at(-1), frame = () => new Promise(requestAnimationFrame), wait = ms => new Promise(r => setTimeout(r, ms));
                        const send = (type, x, button, buttons) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true, clientX: x, clientY: 200, button, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true}));
                        send('pointerdown', 80, 0, 1);
                        for (let i = 1; i <= 8; i++) { send('pointermove', 80 + 30 * i, -1, 1); await frame(); await wait(10); }
                        const lng = () => (d.m._map ?? d.m).getCenter().lng; // (the state of the main API is a frame behind)
                        send('pointerup', 320, 0, 0);
                        const released = lng();
                        if (when === 'sent') await frame();
                        if (when === 'started') for (let n = 0; n < 300 && Math.abs(lng() - released) < 0.5; n++) await frame();
                        const at = lng();
                        send('pointerdown', 320, button, [1, 4, 2][button]); send('pointerup', 320, button, 0);
                        await wait(2500);
                        const went = Math.abs(lng() - at), log = d.end().at(-1);
                        return {ends: log.split('moveend').length - 1, moveendLast: log.endsWith('moveend'), goesOn: went > 0.3};
                    }, [when, button]);
                };
                const ours = await flung('ours'), api = await flung('main API');
                check(`[${mode}] a press with the ${name} button ${when === 'started' ? 'during a fling' : `right after a drag (${when})`} ${goesOn ? 'lets the fling go on' : 'ends the movement'} with one moveend (${['#6077', '#6075', '#6061'][button]})`,
                    [ours, api].every(r => r.ends === 1 && r.moveendLast && r.goesOn === goesOn), JSON.stringify({ours, api}));
            }
            // stop() after the release of a drag ends the movement with one `moveend`, and no fling follows, also when the fling has not started or the page
            // has no report of it (#6089). `at once`: in the task of the release. (The main API has no stop(): this is the one of its inner map.)
            for (const after of ['at once', 0, 5, 20, 50]) {
                const halted = async lib => {
                    await open(lib, false);
                    return page.evaluate(async after => {
                        const d = window.dragLog, m = d.m._map ?? d.m, c = [...document.querySelectorAll('canvas')].at(-1), wait = ms => new Promise(r => setTimeout(r, ms));
                        d.on('idle', () => d.log.push('idle'));
                        const send = (type, x, button, buttons) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true, clientX: x, clientY: 200, button, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true}));
                        send('pointerdown', 80, 0, 1);
                        for (let i = 1; i <= 8; i++) { send('pointermove', 80 + 30 * i, -1, 1); await new Promise(requestAnimationFrame); await wait(10); }
                        send('pointerup', 320, 0, 0);
                        if (after !== 'at once') await wait(after);
                        const at = m.getCenter().lng;
                        m.stop();
                        await wait(1200);
                        // (A later call stops a fling that runs, and the worker can be a frame ahead of the page.)
                        const stays = after !== 'at once' || Math.abs(m.getCenter().lng - at) < 0.01, moving = m.isMoving(), log = d.end().at(-1);
                        return {stays, moving, log};
                    }, after);
                };
                const ours = await halted('ours'), api = await halted('main API');
                check(`[${mode}] stop() ${after === 'at once' ? after : `${after} ms`} after the release of a drag ends the movement with one moveend (#6089)`,
                    [ours, api].every(r => r.stays && !r.moving && r.log.split('moveend').length === 2 && r.log.split('movestart').length === 2 && /moveend.* idle$/.test(r.log)), JSON.stringify({ours, api}));
            }
            // A wheel zoom that a drag begins in, or that begins in a drag, ends during the drag, as in MapLibre GL JS (#6044). `moving`: the drag begins while the
            // zoom moves. `arrived`: it begins after the zoom reached its end, and before `zoomend`. (A loaded machine can be too late for that: then again.)
            for (const globe of [false, true]) for (const when of ['moving', 'arrived', 'in the drag']) {
                const wheeled = async lib => {
                    for (let i = 0; ; i++) {
                        await open(lib, globe);
                        if (when === 'in the drag') await pull(); else await page.mouse.move(200, 150);
                        await page.mouse.wheel(0, -200);
                        await logged('zoom');
                        if (when === 'arrived') await page.evaluate(async () => { const zoom = () => window.dragLog.place()[1]; for (let z, n = 0; n < 3; n = z === (z = zoom()) ? n + 1 : 0) await new Promise(requestAnimationFrame); });
                        if (when !== 'in the drag') await pull();
                        await logged('zoomend');
                        const r = (await drop())[2].replace(/ zoom\b/g, '');
                        if (i === 7 || r.indexOf('dragstart') < r.indexOf('zoomend')) return r;
                    }
                };
                const ours = await wheeled('ours'), ml = await wheeled('ml');
                check(`[${mode}] a wheel zoom ends during a drag${globe ? ' on the globe' : ''} (${when}), as in MapLibre GL JS (#6044)`,
                    ours === ml && ml === (when === 'in the drag' ? 'movestart dragstart zoomstart' : 'movestart zoomstart dragstart') + ' zoomend dragend moveend', JSON.stringify({ours, ml}));
            }
        }
        // During a gesture, stop() ends the gesture, and jumpTo() or a second easeTo() ends the ease that runs, as in MapLibre
        // GL JS (#2529). A pinch fires drag events only when its center moves, and the end of an ease during it does not end
        // its zoom (#2530). Each case ends with the map at rest and `idle`. (The gesture is held by real input: a mouse, and
        // two fingers of CDP touch. Only Chromium has CDP, and in Firefox and WebKit the session stopped the checks after it, #775.)
        if (browserName !== 'chromium') skip(`[${mode}] a gesture that stop(), jumpTo() or easeTo() ends fires the events of MapLibre GL JS (#2529, #2530)`, noCDP);
        else {
            const cdp = await page.context().newCDPSession(page);
            const setup = lib => page.evaluate(async ([lib, renderer]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                const m = window.gestureMap = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('load', r));
                const log = window.gestureLog = [];
                for (const t of ['movestart', 'zoomstart', 'rotatestart', 'dragstart', 'drag', 'dragend', 'move', 'zoom', 'zoomend', 'rotateend', 'moveend', 'idle']) m.on(t, () => { if (log.at(-1) !== t || !['move', 'zoom', 'drag'].includes(t)) log.push(t); });
            }, [lib, mode]);
            const mark = s => page.evaluate(s => window.gestureLog.push(s), s);
            const call = (s, f) => page.evaluate(([s, f]) => { window.gestureLog.push('|' + s); new Function('m', f)(window.gestureMap); window.gestureLog.push('|ret'); }, [s, f]);
            // Waits until the log after the last mark `from` has `n` events `type`.
            const until = (type, n = 1, from = '|ret') => page.waitForFunction(([type, n, from]) => { const l = window.gestureLog; return l.slice(l.lastIndexOf(from)).filter(t => t === type).length >= n; }, [type, n, from], {timeout: 8000, polling: 20}).catch(() => {});
            const frames = n => page.evaluate(n => new Promise(r => { const f = () => --n ? requestAnimationFrame(f) : r(); requestAnimationFrame(f); }), n);
            // After the release: the map at rest, then `idle` after a repaint. A run of `move zoom` or `move drag` counts
            // once, because the number of frames differs between runs and libraries; `drag` stays in the log.
            const done = async () => {
                await page.waitForFunction(() => { const m = window.gestureMap, l = window.gestureLog; if (m.isMoving() || l.length !== window.gestureSeen) { window.gestureSeen = l.length; window.gestureQuiet = performance.now(); } return performance.now() - window.gestureQuiet > 300; }, null, {timeout: 8000, polling: 20}).catch(() => {});
                await page.evaluate(() => { window.gestureLog.push('|rest'); window.gestureMap.triggerRepaint(); });
                await until('idle', 1, '|rest');
                return page.evaluate(() => {
                    const m = window.gestureMap, l = window.gestureLog, rest = [m.isMoving(), m.isZooming(), m.isRotating()].some(Boolean) ? ' NOT AT REST' : '';
                    const idle = l.slice(l.indexOf('|rest')).includes('idle') ? ' idle' : ' NO IDLE';
                    const out = l.slice(l.indexOf('|a'), l.indexOf('|rest')).filter(t => t !== 'idle').join(' ');
                    m.getContainer().remove(); m.remove();
                    return out.replace(/\b(move( drag)? zoom( drag)?|move drag)( \1)*\b/g, '$1') + idle + rest;
                });
            };
            const press = async () => {
                await page.mouse.move(100, 100); await page.mouse.down();
                for (let i = 1; i < 8; i++) { await page.mouse.move(100 + i * 8, 100); await frames(1); }
            };
            const mouse = async (lib, second, ease = true) => {
                await setup(lib);
                await press();
                await frames(10);
                if (ease) { await call('a', 'm.easeTo({center: [30, 55], zoom: 6, duration: 3000})'); await until('zoom'); }
                else await mark('|a');
                await call('b', second);
                if (second.startsWith('m.easeTo')) await until('moveend'); else await frames(10);
                await mark('|up'); await page.mouse.up();
                // (The `drag` events of the mouse are not what this compares: the worker renderer fires one with a later report.)
                return (await done()).replace(/ drag\b/g, '');
            };
            const fingers = (d, x = 0) => [{x: 200 - d + x, y: 200, id: 1}, {x: 200 + d + x, y: 200, id: 2}];
            const pinch = async (lib, {ease, stop, pan, release, then, fast, lift, drag, slow} = {}) => {
                await setup(lib);
                // (A loaded machine can run a frame of the engine between two messages that the page sent in one task. Here the
                // page holds each message to the engine worker 50 ms after the one before it, so that a frame comes between them.)
                if (slow) await page.evaluate(() => {
                    const post = Worker.prototype.postMessage; let last = 0;
                    Worker.prototype.postMessage = function (m, t) {
                        if (!m?.type || m.role) return post.call(this, m, t);
                        last = Math.max(performance.now(), last + 50); setTimeout(() => post.call(this, m, t), last - performance.now());
                    };
                    window.gestureMap.once('remove', () => { Worker.prototype.postMessage = post; });
                });
                await mark('|a');
                await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: fingers(40)});
                for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: fingers(fast ? 20 * 1.2 ** i : 40 + i * 5, pan ? i * 4 : 0)}); await frames(1); }
                await until('zoom', 1, '|a');
                // (The fingers rest before the next step, so that the release has no zoom inertia and the reports of the
                // worker renderer have caught up. A fast pinch is released while it moves, once the camera has the zoom of the
                // last move: the worker renderer reports it a few frames later, and MapLibre GL JS has it in that frame.)
                if (!fast) await frames(30);
                else await page.waitForFunction(z => Math.abs(window.gestureMap.getZoom() - z) < 1e-3, 4 + Math.log2(20 * 1.2 ** 10 / 40), {timeout: 8000, polling: 'raf'}).catch(() => {});
                if (ease) { await call('b', `m.easeTo({center: [12, 46], duration: ${release ? 2000 : 300}})`); await (release || stop ? until('move') : until('moveend')); }
                if (stop) await call('s', 'm.stop()');
                // (One finger lifts, and the other stays down for a while: the pinch ends at the first lift, #2651. A pinch whose
                // center moved ends its zoom there, and its drag goes on until the last finger lifts. CDP lifts the finger that the list names.)
                if (lift) { await mark('|up1'); await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: [fingers(fast ? 20 * 1.2 ** 10 : 90, pan ? 40 : 0)[0]]}); await until(pan ? 'zoomend' : 'moveend', 1, '|up1'); await frames(10); }
                // (The finger that stays down then drags the map by itself, as in MapLibre GL JS.)
                if (drag) { await mark('|drag'); for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{...fingers(90)[1], x: fingers(90)[1].x + i * 6}]}); await frames(1); } await frames(10); }
                await mark('|up'); await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
                if (!then) return done();
                // (The release ends the ease with its own `moveend`, before the end events of the pinch, #2605.)
                await until('moveend', 2, '|up'); await mark('|then'); await press(); await mark('|up'); await page.mouse.up();
                const out = await done();
                // (On the worker renderer the last report of the drag can come after `dragend`, with a `move`, also on a drag alone.)
                return out.replace('dragend move moveend', 'dragend moveend');
            };
            const cases = [
                ['stop() during an ease in a drag', l => mouse(l, 'm.stop()')],
                ['stop() during a drag', l => mouse(l, 'm.stop()', false)],
                ['jumpTo() during an ease in a drag', l => mouse(l, 'm.jumpTo({center: [0, 0]})')],
                // (The second ease has no zoom: a late report of the first ease starts no zoom again after the call, #3908.)
                ['a second easeTo() during an ease in a drag', l => mouse(l, 'm.easeTo({center: [40, 50], duration: 500})'), log => /\|b [^|]*\|ret [^|]*\|up/.test(log) && !/\|b [^|]*\|ret [^|]*\bzoom/.test(log)],
                ['a pinch whose center stays', l => pinch(l), log => !/\bdrag/.test(log)],
                // (This library tests the center once a frame, after both fingers moved: where `dragstart` and `drag` fall among
                // `move` and `zoom` differs, so the comparison leaves them out and the test asks for them in each log.)
                ['a pinch whose center moves', l => pinch(l, {pan: true}), log => /dragstart .*drag .*dragend/.test(log), log => log.replace(/ drag(start)?\b/g, '').replace(/\b(move zoom)( move zoom)*\b/g, '$1')],
                // (The zoom inertia of a pinch depends on the frames of the run, so the log leaves it out: the zoom that goes on after
                // the release, `zoomend zoomstart move zoom` and then its `zoomend`, counts as the `zoomend` of the release. Its
                // numbers are in test/unit/zoom-inertia.test.ts, #2606. The center of the fingers stays, and this library fires no
                // drag events. In about one run of 15 Chromium splits a touch move into one event for each finger, and MapLibre
                // GL JS, which averages the moves of each event, pans and fires them: its log leaves them out.)
                ['a pinch released while it zooms fast', l => pinch(l, {fast: true}).then(log => l === 'ml' ? log.replace(/ drag(start|end)?\b/g, '').replace(/\b(move zoom)( move zoom)*\b/g, '$1') : log), log => !/movestart.*movestart|\bdrag/.test(log), log => log.replace(/zoomend zoomstart( move zoom)* zoomend/, 'zoomend')],
                ['a pinch whose fingers lift one at a time', l => pinch(l, {lift: true}), log => /\|up1 zoomend moveend \|up idle$/.test(log)],
                ['a pinch whose center moves, with fingers that lift one at a time', l => pinch(l, {pan: true, lift: true}), log => /\|up1 zoomend \|up dragend (move )?moveend idle$/.test(log), log => log.replace(/ drag(start)?\b/g, '').replace(/\b(move zoom)( move zoom)*\b/g, '$1').replace('dragend move moveend', 'dragend moveend')],
                ['a pinch whose fingers lift one at a time, with a drag of the last finger', l => pinch(l, {lift: true, drag: true}), log => /\|up1 zoomend moveend \|drag movestart dragstart move drag( move drag)* \|up dragend (move )?moveend idle$/.test(log), log => log.replace(/drag( move drag)* \|up/, 'drag |up').replace('dragend move moveend', 'dragend moveend')],
                // (When Chromium splits a touch move of this case, MapLibre GL JS pans, and its touch pan holds the gesture until
                // the last finger lifts: its `moveend` comes after `|up`, with no zoom inertia, and leaving out its drag events
                // does not make that log comparable. MapLibre GL JS then runs the gesture again, up to three times, while its raw
                // log has `dragstart`. This library is never run again; #2729.)
                ['a pinch whose first finger lifts while it zooms fast', l => (async () => { let log; for (let i = 0; i < 4 && (!i || l === 'ml' && /\bdragstart\b/.test(log)); i++) log = await pinch(l, {fast: true, lift: true}); return log; })().then(log => l === 'ml' ? log.replace(/ drag(start|end)?\b/g, '').replace(/\b(move zoom)( move zoom)*\b/g, '$1') : log), log => /\|up1 zoomend( zoomstart move zoom zoomend)? moveend \|up idle$/.test(log), log => log.replace(/zoomend zoomstart( move zoom)* zoomend/, 'zoomend')],
                ['an easeTo() during a pinch', l => pinch(l, {ease: true})],
                ['stop() during a pinch', l => pinch(l, {stop: true})],
                ['stop() during an easeTo() in a pinch', l => pinch(l, {ease: true, stop: true})],
                ['a pinch released during its easeTo(), then a drag', l => pinch(l, {ease: true, release: true, then: true})],
            ];
            // The pan, the zoom and the turn of one move of a pinch reach the camera together: `zoomstart` comes before the first
            // `move`, as in MapLibre GL JS, also when a frame of the engine comes between two messages of the page (#3942).
            if (mode === 'worker') {
                const log = await pinch('ours', {pan: true, slow: true}).catch(e => String(e));
                check(`[${mode}] a pinch whose center moves fires zoomstart before its first move when the engine runs a frame between two messages (#3942)`, /^\|a movestart zoomstart move\b/.test(log.replace(/ drag(start)?\b/g, '')), log);
            }
            // A listener of `movestart` or `zoomstart` that throws during a pinch does not hold the commands of the map: a later
            // jumpTo() moves the camera (#3942).
            {
                await setup('ours');
                await page.evaluate(() => { const m = window.gestureMap; m.on('error', () => {}); for (const t of ['movestart', 'zoomstart', 'move']) m.on(t, () => { throw new Error('listener'); }); });
                await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: fingers(40)});
                for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: fingers(40 + i * 5, i * 4)}); await frames(1); }
                await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
                const zoom = await page.evaluate(async () => {
                    const m = window.gestureMap; await new Promise(r => setTimeout(r, 300));
                    m.jumpTo({zoom: 2}); await new Promise(r => m.once('idle', r));
                    const z = m.getZoom(); m.getContainer().remove(); m.remove(); return z;
                });
                check(`[${mode}] a pinch whose listeners of movestart and zoomstart throw leaves the map working: a later jumpTo() moves the camera (#3942)`, Math.abs(zoom - 2) < 1e-6, String(zoom));
            }
            for (const [name, run, also = () => true, same = log => log] of cases) {
                const ours = await run('ours').catch(e => String(e)), ml = await run('ml').catch(e => String(e));
                check(`[${mode}] ${name} fires the events of MapLibre GL JS and ends at rest with idle (#2529, #2530)`, same(ours) === same(ml) && also(ours) && also(ml) && !ml.includes('NOT AT REST') && ml.endsWith(' idle'), JSON.stringify({ours, ml}));
            }
            // A pinch released while it turns goes on turning around the center of the fingers, and one released while its center
            // moves goes on moving (#2650). The gesture gives each move one frame and releases on the frame after the last move,
            // so that the library has its samples of the last 160 ms. The inertia is what the camera changes after the release.
            // (The size of the inertia against MapLibre GL JS is in test/unit/pinch-inertia.test.ts, and not here: it depends on
            // the frames of each library.) The point of the map under the fingers is the point that the turn goes around.
            // (The fingers are touch pointers of the page, and each move and the release are sent in an animation frame. With
            // CDP each move took two round trips to the browser: on a loaded runner the moves came more than 80 ms apart, the
            // last 160 ms had one sample, and the release had no inertia, as the formula of MapLibre GL JS says; #3017.)
            // `span` is the time from the sample of the last move but one to the frame after the release, where the library measures the
            // inertia: samples older than 160 ms do not count there, as in MapLibre GL JS, so a pinch with a longer span has none.
            // The macOS runner draws frames that far apart. Such a pinch is made again, up to four times, and when each one is too
            // slow the check prints SKIP with the span. That depends on the times of the page only, never on the result (#4929).
            // A turn also needs a speed of 60 degrees per second (see `turnInertia`): moves of 4 degrees have it up to 66 ms.
            const flick = async (turn, pan, pause) => {
                await setup('ours');
                const before = await page.evaluate(async ([turn, pan, pause]) => {
                    const m = window.gestureMap, c = m.getCanvas(), frame = () => new Promise(r => requestAnimationFrame(r));
                    const at = i => { const a = i * turn * Math.PI / 180, x = 160 + i * pan; return [{x: x - 60 * Math.cos(a), y: 200 - 60 * Math.sin(a), id: 1}, {x: x + 60 * Math.cos(a), y: 200 + 60 * Math.sin(a), id: 2}]; };
                    const send = (type, i) => { for (const p of at(i)) c.dispatchEvent(new PointerEvent(type, {pointerId: 40 + p.id, pointerType: 'touch', isPrimary: p.id === 1, clientX: p.x, clientY: p.y, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true})); };
                    let sample;
                    send('pointerdown', 0);
                    for (let i = 1; i <= 20; i++) { await frame(); sample = performance.now(); send('pointermove', i); }
                    if (pause) await new Promise(r => setTimeout(r, 400)); await frame();
                    const center = m.getCenter(), out = [m.getBearing(), center.lng, center.lat];
                    window.flickPoint = m.unproject([160 + 20 * pan, 200]);
                    send('pointerup', 20);
                    await frame();
                    window.flickSpan = Math.round(performance.now() - sample);
                    return out;
                }, [turn, pan, pause]);
                await page.waitForFunction(() => { const m = window.gestureMap, s = JSON.stringify([m.getBearing(), m.getCenter()]); if (m.isMoving() || s !== window.flickSeen) { window.flickSeen = s; window.flickQuiet = performance.now(); } return performance.now() - window.flickQuiet > 300; }, null, {timeout: 8000, polling: 20}).catch(() => {});
                return page.evaluate(([before, x, y]) => { const m = window.gestureMap, c = m.getCenter(), p = m.project(window.flickPoint), out = {gesture: [before[0], before[1] - 10], inertia: [m.getBearing() - before[0], c.lng - before[1], c.lat - before[2]], center: [c.lng - 10, c.lat - 45], slip: Math.hypot(p.x - x, p.y - y), span: window.flickSpan}; m.getContainer().remove(); m.remove(); return out; }, [before, 160 + 20 * pan, 200]);
            };
            const longest = turn => turn ? Math.min(150, Math.abs(turn) * 1000 / 60 - 1) : 150, inTime = (r, turn) => !(r.span > longest(turn));
            const fastFlick = async (turn, pan) => { let r; for (let i = 0; i < 4 && !(r && inTime(r, turn)); i++) r = await flick(turn, pan, false).catch(e => ({error: String(e)})); return r; };
            const checkFlick = (name, turn, fast, ok, detail) => inTime(fast, turn) ? check(name, ok, detail) : skip(name, `the frames of this runner are too far apart for inertia: ${fast.span} ms from the last move but one to the frame after the release, and at most ${Math.floor(longest(turn))} ms give inertia (#4929)`);
            {
                const fast = await fastFlick(4, 0), still = await flick(4, 0, true).catch(e => ({error: String(e)}));
                checkFlick(`[${mode}] a pinch released while it turns goes on turning in its direction, around the fingers, and one released after a pause does not (#2650)`, 4, fast, fast.inertia?.[0] * fast.gesture[0] > 0.1 && fast.slip < 3 && Math.abs(still.inertia?.[0]) < 0.05, JSON.stringify({fast, still}));
            }
            {
                // A turn of two fingers 40 px from the center of the map keeps the place under the fingers: the center of the map
                // moves, and the point under the middle of the fingers stays where it was (#2678). The fingers are released after a pause.
                const turned = await flick(4, 0, true).catch(e => ({error: String(e)}));
                check(`[${mode}] a pinch that turns moves the center of the map around the fingers and not around its own center (#2678)`, Math.hypot(...(turned.center || [0, 0])) > 0.5 && turned.slip < 3, JSON.stringify(turned));
            }
            {
                // Each axis of a pinch starts at its own threshold, measured from the start of the gesture, and the move that crosses
                // it applies its own change, as in MapLibre GL JS (#2679, #2680). The fingers rest before they lift, so that no inertia
                // changes the result. A pure turn does not zoom, and a slow turn loses the same part of its first 25 px of arc.
                const slow = async (lib, steps, turn, grow) => {
                    await setup(lib);
                    const at = i => { const a = i * turn * Math.PI / 180, d = 60 * (1 + grow) ** i; return [{x: 200 - d * Math.cos(a), y: 200 - d * Math.sin(a), id: 1}, {x: 200 + d * Math.cos(a), y: 200 + d * Math.sin(a), id: 2}]; };
                    await page.evaluate(() => { window.zoomEvents = 0; window.gestureMap.on('zoom', () => window.zoomEvents++); });
                    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: at(0)});
                    for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: at(i)}); await frames(1); }
                    await page.waitForTimeout(400);
                    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
                    await page.waitForFunction(() => { const m = window.gestureMap, s = JSON.stringify([m.getBearing(), m.getZoom()]); if (m.isMoving() || s !== window.slowSeen) { window.slowSeen = s; window.slowQuiet = performance.now(); } return performance.now() - window.slowQuiet > 300; }, null, {timeout: 8000, polling: 20}).catch(() => {});
                    return page.evaluate(() => { const m = window.gestureMap, c = m.project([10, 45]), out = {bearing: m.getBearing(), zoom: m.getZoom(), zoomEvents: window.zoomEvents, slip: Math.hypot(c.x - 200, c.y - 200)}; m.getContainer().remove(); m.remove(); return out; });
                };
                const near = (a, b, tol) => Math.abs(a - b) <= tol;
                const ours = await slow('ours', 20, 4, 0).catch(e => ({error: String(e)})), ml = await slow('ml', 20, 4, 0).catch(e => ({error: String(e)}));
                check(`[${mode}] a pure pinch turn of 20 steps of 4 degrees turns as far as in MapLibre GL JS and fires no zoom event (#2679, #2680)`, near(ours.bearing, ml.bearing, 0.5) && Math.abs(ml.bearing) > 40 && ours.zoomEvents === ml.zoomEvents && ours.zoom === ml.zoom, JSON.stringify({ours, ml}));
                const z = await slow('ours', 20, 0, 0.012).catch(e => ({error: String(e)})), zml = await slow('ml', 20, 0, 0.012).catch(e => ({error: String(e)}));
                check(`[${mode}] a slow pinch zoom of 20 steps of 1.2 percent starts at 0.1 zoom levels and ends at the zoom of MapLibre GL JS (#2680)`, near(z.zoom, zml.zoom, 0.01) && zml.zoom > 4.2 && near(z.bearing, 0, 0.01) && near(zml.bearing, 0, 0.01), JSON.stringify({z, zml}));
                // A pinch and a turn around the center of the map keep the center where it is, as MapLibre GL JS does (`slip` is
                // 0 there): the fingers of one touch move arrive one at a time here, and the first of them must not move it (#3547).
                // (The check does not ask for the `slip` of MapLibre GL JS: in some runs Chromium splits its touch move too.)
                const zt = await slow('ours', 20, 3, 0.03).catch(e => ({error: String(e)})), ztml = await slow('ml', 20, 3, 0.03).catch(e => ({error: String(e)}));
                check(`[${mode}] a pinch and a pure turn around the center of the map keep the center within 0.5 px, as in MapLibre GL JS (#3547)`, ours.slip < 0.5 && zt.slip < 0.5 && zt.zoom > 4.5 && Math.abs(zt.bearing) > 30 && near(zt.zoom, ztml.zoom, 0.01) && near(zt.bearing, ztml.bearing, 0.5), JSON.stringify({turn: [ours.slip, ml.slip], pinch: {zt, ztml}}));
            }
            {
                const fast = await fastFlick(0, 5), still = await flick(0, 5, true).catch(e => ({error: String(e)}));
                checkFlick(`[${mode}] a pinch released while its center moves goes on moving in its direction, and one released after a pause does not (#2650)`, 0, fast, fast.inertia?.[1] * fast.gesture[1] > 0.005 && Math.abs(fast.inertia[0]) < 1e-6 && Math.abs(still.inertia?.[1]) < 1e-3, JSON.stringify({fast, still}));
            }
            // A pinch around a point away from the center of an Equal Earth map keeps the place under the middle of the fingers
            // there, through the gesture and its inertia, at zoom 2 and at zoom 6 (in the change to Mercator; #2810). CDP sends
            // each finger of a touch move as its own pointer event, as a phone does: the move of the first finger moves the center
            // of the fingers, and the move of the second brings it back. Each view that the map reports during the pinch, and
            // during a zoom by a drag after a double tap, follows from the one before and leads to the one after: no frame shows
            // another view (#2809).
            const zoomAt = async (zoom, gesture) => {
                await page.evaluate(async ([renderer, zoom]) => {
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                    const m = window.gestureMap = new mod.Map({container: el, renderer, center: [10, 30], zoom, attributionControl: false, style: {version: 8, projection: {type: 'equal-earth'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                    await new Promise(r => m.once('idle', r));
                    const at = window.zoomPlace = m.unproject([280, 140]), views = window.zoomViews = [];
                    m.on('move', () => { const p = m.project(at); views.push([m.getZoom(), p.x, p.y]); });
                }, [mode, zoom]);
                const f = d => [{x: 280 - d, y: 140, id: 1}, {x: 280 + d, y: 140, id: 2}];
                if (gesture === 'drag') {
                    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 280, y: 140, id: 1}]}); await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
                    await page.waitForTimeout(80);
                    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 280, y: 140, id: 1}]});
                    for (let i = 1; i <= 15; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 280, y: 140 + i * 8, id: 1}]}); await frames(1); }
                } else {
                    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: f(30)});
                    for (let i = 1; i <= 15; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: f(30 + i * 6)}); await frames(1); }
                    if (gesture === 'pinch') await page.waitForTimeout(400);
                }
                await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
                await page.waitForFunction(() => { const m = window.gestureMap, s = JSON.stringify([m.getZoom(), m.getCenter()]); if (m.isMoving() || s !== window.zoomSeen) { window.zoomSeen = s; window.zoomQuiet = performance.now(); } return performance.now() - window.zoomQuiet > 300; }, null, {timeout: 8000, polling: 20}).catch(() => {});
                return page.evaluate(() => {
                    const m = window.gestureMap, p = m.project(window.zoomPlace), v = window.zoomViews;
                    // The distance between two views: the zoom, and the place of the point in hundreds of pixels.
                    const d = (a, b) => Math.abs(a[0] - b[0]) + Math.hypot(a[1] - b[1], a[2] - b[2]) / 100;
                    let flash = 0;
                    for (let i = 1; i < v.length - 1; i++) flash = Math.max(flash, Math.min(d(v[i], v[i - 1]), d(v[i], v[i + 1])) - d(v[i - 1], v[i + 1]));
                    const out = {zoom: +m.getZoom().toFixed(3), slip: +Math.hypot(p.x - 280, p.y - 140).toFixed(1), frames: v.length, flash: +flash.toFixed(3)};
                    m.getContainer().remove(); m.remove();
                    return out;
                });
            };
            for (const zoom of [2, 6]) {
                const still = await zoomAt(zoom, 'pinch').catch(e => ({error: String(e)})), fast = await zoomAt(zoom, 'fast').catch(e => ({error: String(e)})), drag = await zoomAt(zoom, 'drag').catch(e => ({error: String(e)}));
                check(`[${mode}] a pinch of an Equal Earth map at zoom ${zoom} keeps the place under the fingers there, through its inertia (#2810)`, still.zoom > zoom + 1 && still.slip < 3 && fast.zoom > zoom + 1 && fast.slip < 3, JSON.stringify({still, fast}));
                // The inertia of a pinch released while it moves goes on from the zoom that the engine has, which an Equal Earth map
                // keeps below the sum of the zooms of the moves (3.89 against 4.0), and it adds a few hundredths at most (#2812).
                check(`[${mode}] the inertia of a pinch of an Equal Earth map at zoom ${zoom} goes on from the zoom of the map and does not jump to the sum of the moves (#2812)`, Math.abs(fast.zoom - still.zoom) < 0.05, JSON.stringify({still, fast}));
                check(`[${mode}] a pinch and a drag zoom of an Equal Earth map at zoom ${zoom} show no frame of another view (#2809)`, [still, fast, drag].every(r => r.frames > 5 && r.flash < 0.3) && drag.zoom > zoom + 0.5, JSON.stringify({still, fast, drag}));
            }
            // A pinch out to the minimum zoom, around a place at the latitude 60 that leaves the world as it shrinks, moves that place
            // toward the clamped position in small steps. A point outside the world has no place: zooming about the point of the edge
            // that `unproject` gives turned the center by up to half a turn at each step, and the place jumped by 15 to 87 px from
            // one frame to the next (#2813). At a pitch of 40 the same holds: `unproject` finds a place inside the world there too (#2924).
            for (const pitch of [0, 40]) {
                const at = await page.evaluate(async ([renderer, pitch]) => {
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                    const m = window.shrinkMap = new mod.Map({container: el, renderer, center: [10, 30], zoom: 0, pitch, attributionControl: false, style: {version: 8, projection: {type: 'equal-earth'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                    await new Promise(r => m.once('idle', r));
                    const p = m.project([10, 60]), place = m.unproject([p.x, p.y]), views = window.shrinkViews = [];
                    m.on('move', () => { const q = m.project(place); views.push([q.x, q.y, m.getCenter().lng]); });
                    return [p.x, p.y];
                }, [mode, pitch]).catch(e => ({error: String(e)}));
                if (Array.isArray(at)) {
                    const f = d => [{x: at[0] - d, y: at[1], id: 1}, {x: at[0] + d, y: at[1], id: 2}];
                    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: f(80)});
                    for (let i = 1; i <= 30; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: f(80 - i * 2)}); await frames(1); }
                    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
                }
                const shrunk = Array.isArray(at) ? await page.evaluate(() => {
                    const m = window.shrinkMap, v = window.shrinkViews;
                    let step = 0, turn = 0;
                    for (let i = 1; i < v.length; i++) { step = Math.max(step, Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1])); turn = Math.max(turn, Math.abs(v[i][2] - v[0][2])); }
                    const out = {zoom: +m.getZoom().toFixed(2), frames: v.length, step: +step.toFixed(1), turn: +turn.toFixed(1)};
                    m.getContainer().remove(); m.remove(); return out;
                }) : at;
                check(`[${mode}] a pinch out of an Equal Earth map at pitch ${pitch} to the minimum zoom, around a place that leaves the world, moves the place in small steps and does not turn the map (#2813, #2924)`, shrunk.zoom <= -1.5 && shrunk.frames > 10 && shrunk.step < 6 && shrunk.turn < 20, JSON.stringify(shrunk));
            }
        }
        // resize() fires movestart, move, resize and moveend inside the call, also for an unchanged size, and the observer of
        // the container fires them once more after a change of the size, as in MapLibre GL JS (#2395).
        const resizeOrder = lib => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            await new Promise(r => setTimeout(r, 500));
            const log = [];
            for (const t of ['movestart', 'move', 'resize', 'moveend']) m.on(t, () => log.push(t));
            log.push('|same'); m.resize(); log.push('|ret');
            await new Promise(r => setTimeout(r, 500));
            log.push('|width'); el.style.width = '300px'; m.resize(); log.push('|ret');
            await new Promise(r => setTimeout(r, 800));
            m.remove(); el.remove();
            return log.join(' ');
        }, [lib, mode]).catch(e => String(e));
        const resizeOurs = await resizeOrder('ours'), resizeMl = await resizeOrder('ml');
        check(`[${mode}] resize() fires movestart, move, resize and moveend inside the call, as in MapLibre GL JS (#2395)`,
            resizeOurs === resizeMl && resizeMl.startsWith('|same movestart move resize moveend |ret |width movestart move resize moveend |ret'), JSON.stringify({resizeOurs, resizeMl}));
        // easeTo with `around` and no duration is a jump: one move, all events inside the call, and the same view as MapLibre GL JS (#2394).
        const aroundJump = lib => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const log = [];
            for (const t of ['movestart', 'zoomstart', 'move', 'zoom', 'zoomend', 'moveend']) m.on(t, () => log.push(t));
            m.easeTo({zoom: 5, duration: 0, around: m.unproject([100, 100])});
            const sync = log.join(' '), c = m.getCenter(), z = m.getZoom();
            await new Promise(r => setTimeout(r, 800));
            m.remove(); el.remove();
            return sync + ' ' + JSON.stringify([z, +c.lng.toFixed(3), +c.lat.toFixed(3)]) + ' ' + log.length;
        }, [lib, mode]).catch(e => String(e));
        const aroundOurs = await aroundJump('ours'), aroundMl = await aroundJump('ml');
        check(`[${mode}] easeTo with around and duration 0 fires its events once, inside the call, as in MapLibre GL JS (#2394)`,
            aroundOurs === aroundMl && aroundMl.startsWith('movestart zoomstart move zoom zoomend moveend [') && aroundMl.endsWith(' 6'), JSON.stringify({aroundOurs, aroundMl}));
        // `around` of easeTo is a position (any form of LngLatLike), not a point of the screen, and flyTo ignores it:
        // the center after the move is the one of MapLibre GL JS (#2424).
        const aroundAt = (lib, how, pg = page) => pg.evaluate(async ([lib, renderer, how]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const done = new Promise(r => m.once('moveend', r));
            if (how === 'ease') m.easeTo({zoom: 5, duration: 0, around: [20, 20]});
            else if (how === 'easeAnimated') m.easeTo({zoom: 5, duration: 200, around: {lng: 20, lat: 20}});
            else if (how === 'fly') m.flyTo({zoom: 5, duration: 200, around: [20, 20], essential: true}); // (a flight ignores `around`)
            else m.flyTo({zoom: 5, around: [20, 20]}); // (with reduced motion, flyTo is an easeTo, which reads `around`)
            await done;
            const c = m.getCenter(), z = m.getZoom();
            m.remove(); el.remove();
            return [+z.toFixed(3), +c.lng.toFixed(2), +c.lat.toFixed(2)];
        }, [lib, mode, how]).catch(e => String(e));
        for (const how of ['ease', 'easeAnimated', 'fly', 'flyReduced']) {
            // (MapLibre GL JS reads the preference when its module loads, so the reduced-motion case has a page of its own.)
            const pg = how === 'flyReduced' ? await browser.newPage({reducedMotion: 'reduce'}) : page;
            if (pg !== page) { await pg.goto(`${origin}/?renderer=${mode}`); await pg.waitForFunction(() => window.mapLoaded, null, {timeout: 30000}); }
            const [o, ml] = [await aroundAt('ours', how, pg), await aroundAt('ml', how, pg)];
            if (pg !== page) await pg.close();
            check(`[${mode}] ${how} with around as a position (flyTo ignores it) ends at the center of MapLibre GL JS (#2424)`,
                Array.isArray(o) && Array.isArray(ml) && o.every((v, i) => Math.abs(v - ml[i]) < 0.02), JSON.stringify({o, ml}));
        }
        // An easeTo or flyTo with no movement running fires movestart inside the call, also right after a jumpTo and for an
        // ease that leaves the view as it is, and the movement does not end before the animation, as in MapLibre GL JS (#2451).
        const firstEase = (lib, scenario) => page.evaluate(async ([lib, renderer, scenario]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            await new Promise(r => setTimeout(r, 300));
            const log = [];
            for (const t of ['movestart', 'move', 'moveend']) m.on(t, () => { if (log.at(-1) !== t || (t !== 'move' && t !== 'zoom')) log.push(t); });
            if (scenario === 'afterJump') m.jumpTo({center: [12, 46]});
            log.push('|call');
            if (scenario === 'flyTo') m.flyTo({center: [20, 50], duration: 600});
            else m.easeTo({center: scenario === 'noop' ? m.getCenter() : [20, 50], duration: scenario === 'noop' ? 300 : 600});
            log.push('|ret');
            await new Promise(r => setTimeout(r, 1200));
            const out = log.slice(log.indexOf('|call')).join(' ');
            m.remove(); el.remove();
            return out;
        }, [lib, mode, scenario]).catch(e => String(e));
        for (const scenario of ['easeTo', 'flyTo', 'afterJump', 'noop']) {
            const ours = await firstEase('ours', scenario), ml = await firstEase('ml', scenario);
            check(`[${mode}] ${scenario} with no movement running fires movestart inside the call, as in MapLibre GL JS (#2451)`,
                ours === ml && ml === '|call movestart |ret move moveend', JSON.stringify({ours, ml}));
        }
        // A drag pan on a flat map: a marker stays on its point in every frame (the pan reaches the camera with the move,
        // #479), and the events come in the order of MapLibre GL JS: movestart, dragstart, then move before each drag.
        const flatDrag = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const log = []; for (const t of ['movestart', 'move', 'moveend', 'dragstart', 'drag', 'dragend']) m.on(t, () => { if (log.at(-1) !== t || (t !== 'move' && t !== 'zoom')) log.push(t); });
            const marker = new mod.Marker().setLngLat([10, 45]).addTo(m).getElement();
            const c = m.getCanvas(), frame = () => new Promise(r => requestAnimationFrame(() => r()));
            const send = (type, [x, y]) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, pointerId: 1, pointerType: 'mouse', isPrimary: true}));
            const x0 = marker.getBoundingClientRect().left, lag = [];
            send('pointerdown', [200, 200]); await frame();
            for (let i = 1; i <= 10; i++) { send('pointermove', [200 + i * 6 - 3, 200]); send('pointermove', [200 + i * 6, 200]); await frame(); lag.push(Math.round(marker.getBoundingClientRect().left - x0 - i * 6)); }
            // (A pause before the release, so that the drag ends without inertia.)
            await new Promise(r => setTimeout(r, 300));
            const before = marker.getBoundingClientRect().left;
            send('pointerup', [260, 200]);
            await new Promise(r => { m.once('moveend', r); setTimeout(r, 2000); });
            const jump = Math.round(marker.getBoundingClientRect().left - before);
            m.remove(); el.remove();
            return {lag, jump, order: log.join(' ')};
        }, mode).catch(e => ({error: String(e)}));
        check(`[${mode}] a drag pan: the events come as in MapLibre GL JS (movestart, dragstart, move before each drag) (#479)`,
            // (The worker renderer can report the last move after the release, when its frame comes later.)
            (mode === 'main' ? /^movestart dragstart (move drag )+dragend moveend$/ : /^movestart dragstart (move drag )+dragend (move )?moveend$/).test(flatDrag.order ?? ''), JSON.stringify(flatDrag));
        if (mode === 'main') check(`[${mode}] a drag pan: a marker stays on its point in every frame and does not jump at the release (#479)`,
            // (The first 3 px of a drag do not pan, so the marker stays that far behind the pointer from the start.)
            flatDrag.lag?.every(v => Math.abs(v - flatDrag.lag[0]) <= 1) && Math.abs(flatDrag.jump) <= 3, JSON.stringify(flatDrag));
        // A `drag` listener that calls jumpTo: the drag goes on from the new camera, and the map ends where MapLibre GL JS
        // (served at /ml/) ends. With the worker renderer the ground that the drag held before the jump put the camera
        // back at the release (#2140).
        const jump2140 = {};
        for (const lib of ['ml', 'compat']) {
            await page.evaluate(async ([lib, renderer]) => {
                const mod = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const m = window.m2140 = new mod.Map({container: el, renderer, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                m.on('drag', () => m.jumpTo({center: [10, 45]}));
                m.once('dragend', () => { window.at2140 = +m.getCenter().lng.toFixed(3); });
            }, [lib, mode]);
            await page.mouse.move(100, 150); await page.mouse.down();
            for (let i = 1; i <= 8; i++) { await page.waitForTimeout(40); await page.mouse.move(100 + i * 10, 150); }
            // (A pause before the release, so that the drag ends without inertia.)
            await page.waitForTimeout(300); await page.mouse.up();
            jump2140[lib] = await page.evaluate(async () => {
                const m = window.m2140;
                await new Promise(r => { m.once('moveend', r); setTimeout(r, 2000); });
                const c = m.getCenter(), el = m.getContainer(); m.remove(); el.remove();
                return [window.at2140, +c.lng.toFixed(3), +c.lat.toFixed(3)];
            });
        }
        // (The longitude at `dragend`, and the center at the end.)
        check(`[${mode}] a drag pan: a jumpTo from a drag listener moves the map as in MapLibre GL JS (#2140)`,
            jump2140.ml && jump2140.compat && jump2140.ml.every((v, i) => Math.abs(v - jump2140.compat[i]) < 0.01), JSON.stringify(jump2140));
    }

    // The browser delivers a pointer move to the point where it was sent, also in the lowest row of a page of the suite
    // (1000 x 700). Headed Firefox on a screen of 1024 x 768 (the macOS runner, before .github/workflows/browsers.yml
    // raised its resolution) showed 592 of the 700 px, and the first move of a page to its lowest row reached the page
    // higher by the hidden part (#4254). The sizes of the window go into the detail.
    {
        const own = await browser.newPage({viewport: {width: 1000, height: 700}});
        await own.setContent('<body style="margin:0">');
        await own.evaluate(() => { window.seen = []; addEventListener('pointermove', e => window.seen.push(`${e.clientX},${e.clientY}`), true); });
        const sent = ['500,699', '5,699', '500,5'];
        for (const [i, at] of sent.entries()) {
            await own.mouse.move(...at.split(',').map(Number));
            await own.waitForFunction(n => window.seen.length >= n, i + 1, {timeout: 3000}).catch(() => {});
        }
        const seen = await own.evaluate(() => ({seen: window.seen, window: [outerWidth, outerHeight], inner: [innerWidth, innerHeight], screen: [screen.width, screen.height, screen.availHeight]}));
        await own.close();
        check(`[${mode}] a pointer move to the lowest row of a page of 1000 x 700 px reaches the page there (#4254)`, seen.seen.join(' ') === sent.join(' '), JSON.stringify({sent, ...seen}));
    }

    // Drag pan: the point under the cursor should follow it.
    const before = await page.evaluate(() => { window.dragEvents = []; for (const t of ['dragstart', 'drag', 'dragend']) window.map.on(t, e => window.dragEvents.push(t + (e.originalEvent ? '' : '!'))); return window.map.getCenter(); });
    await page.mouse.move(500, 350); await page.mouse.down(); await page.mouse.move(400, 300, {steps: 8}); await page.mouse.up();
    await page.waitForFunction(b => window.map.getCenter().lng !== b.lng, before, {timeout: 5000}).catch(() => {}); // the drag has reached the page
    await settle(page);
    const after = await page.evaluate(() => window.map.getCenter());
    const dragEvents = await page.evaluate(() => window.dragEvents);
    check(`[${mode}] a drag fires dragstart, drag and dragend once each in order, with originalEvent`, dragEvents[0] === 'dragstart' && dragEvents.at(-1) === 'dragend' && dragEvents.filter(t => t === 'drag').length === dragEvents.length - 2 && dragEvents.length > 2, dragEvents.join(' '));
    check(`[${mode}] drag pans east and south`, after.lng > before.lng && after.lat < before.lat, `Δlng=${(after.lng - before.lng).toFixed(5)} Δlat=${(after.lat - before.lat).toFixed(5)}`);

    // Wheel zoom keeps the location under the cursor fixed.
    const anchor = await page.evaluate(() => window.map.unproject({x: 700, y: 200}));
    // (What the browser reports for the wheel is kept: browsers differ here, and a failure then explains itself.)
    await page.evaluate(() => { window.wheels = []; window.map.on('wheel', e => window.wheels.push([e.point.x, e.point.y, e.originalEvent.deltaY, e.originalEvent.deltaMode, e.originalEvent.ctrlKey].join('/'))); });
    await page.mouse.move(700, 200);
    const beforeWheel = await page.evaluate(a => { const q = window.map.project(a); return `${q.x.toFixed(0)},${q.y.toFixed(0)} moving=${window.map.isMoving()}`; }, anchor);
    await page.mouse.wheel(0, -500);
    await page.waitForFunction(() => window.map.getZoom() > 14.31, null, {timeout: 10000}).catch(() => {}); // the zoom has started
    await settle(page);
    const z = await page.evaluate(() => window.map.getZoom());
    const p = await page.evaluate(a => window.map.project(a), anchor);
    check(`[${mode}] wheel zooms in around cursor`, z > 14.6 && Math.hypot(p.x - 700, p.y - 200) < 1.5, `zoom=${z.toFixed(2)} drift=${Math.hypot(p.x - 700, p.y - 200).toFixed(2)}px at ${p.x.toFixed(0)},${p.y.toFixed(0)}; before the wheel the place was at ${beforeWheel}; wheel events (x/y/deltaY/mode/ctrl): ${(await page.evaluate(() => window.wheels.slice(0, 4))).join(' ')}`);

    // A drag that ends with a very small movement gives a glide that is over in less than one frame. The map must
    // still report the end of the movement.
    await page.mouse.move(500, 350); await page.mouse.down(); await page.mouse.move(470, 340, {steps: 4}); await page.waitForTimeout(120);
    await page.mouse.move(470.6, 340); await page.mouse.move(471.2, 340); await page.mouse.up();
    const ended = await page.waitForFunction(() => !window.map.isMoving(), null, {timeout: 4000}).then(() => true, () => false);
    check(`[${mode}] a drag with a very short glide ends (isMoving is false again)`, ended);
    await settle(page);

    // Read-after-write is immediate even when the engine lives in a worker.
    const sync = await page.evaluate(() => { window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14.3, bearing: 0}); return [window.map.getZoom(), window.map.getCenter().lng]; });
    check(`[${mode}] jumpTo is readable synchronously`, sync[0] === 14.3 && sync[1] === -74.0065);
    await page.waitForTimeout(800);

    // A camera call with duration 0 is a jump (#193), and jumps fire zoom, rotate and pitch (#192), as in MapLibre GL JS.
    const instant = await page.evaluate(async () => {
        const m = window.map, seen = [], on = t => m.on(t, () => seen.push(t));
        ['zoom', 'rotate', 'pitch'].forEach(on);
        m.easeTo({center: [-74.0, 40.71], zoom: 13, duration: 0});
        const now = m.getZoom();
        m.jumpTo({padding: {left: 0}});
        m.fitBounds([[-74.02, 40.70], [-74.0, 40.72]], {duration: 0});
        const fit = m.getZoom();
        await new Promise(r => setTimeout(r, 600));
        const kept = m.getZoom();
        seen.length = 0;
        m.jumpTo({zoom: 14.3, bearing: 10, pitch: 10});
        // Wait for the events themselves (#714): with the engine in a worker they can arrive late on a loaded runner.
        for (const end = performance.now() + 5000; !['zoom', 'rotate', 'pitch'].every(t => seen.includes(t)) && performance.now() < end;) await new Promise(r => setTimeout(r, 20));
        const events = [...new Set(seen)];
        m.jumpTo({bearing: 0, pitch: 0});
        await new Promise(r => setTimeout(r, 400));
        return {now, fit, kept, events};
    });
    check(`[${mode}] easeTo and fitBounds with duration 0 apply at once and survive a following jumpTo`, instant.now === 13 && instant.fit > 13 && Math.abs(instant.kept - instant.fit) < 1e-9, JSON.stringify(instant));
    check(`[${mode}] jumpTo fires zoom, rotate and pitch`, ['zoom', 'rotate', 'pitch'].every(t => instant.events.includes(t)), instant.events.join(' '));
    // #2340: as in MapLibre GL JS (served at /ml/), jumpTo, setZoom and easeTo with duration 0 fire their events during
    // the call and in its order, the engine's later report of the same jump fires no second `move`, and a jumpTo during an
    // easeTo ends the ease with its end events first. (The messages of the engine's worker wait 300 ms while `hold` is set,
    // so that its reports come after the calls; the main renderer reports in a later frame.)
    const jumpEvents = lib => page.evaluate(async ([lib, mode]) => {
        const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
        if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
        const d = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage');
        let hold = false;
        Object.defineProperty(Worker.prototype, 'onmessage', {configurable: true, get: d.get, set(f) { d.set.call(this, f && (e => hold ? setTimeout(() => f(e), 300) : f(e))); }});
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
        const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#123'}}]}});
        // (Bounded: a wait that never ends would stop the suite.)
        const loaded = await Promise.race([new Promise(r => m.once('load', () => r(true))), new Promise(r => setTimeout(() => r(false), 15000))]);
        Object.defineProperty(Worker.prototype, 'onmessage', d);
        const wait = ms => new Promise(r => setTimeout(r, ms)), log = [];
        for (const a of ['move', 'zoom', 'rotate', 'pitch']) for (const s of ['start', '', 'end']) m.on(a + s, e => log.push(a + s + ':' + e.tag));
        hold = true;
        m.jumpTo({center: [10, 10], zoom: 3, bearing: 20}, {tag: 'a'}); log.push('|a');
        m.setZoom(4, {tag: 'b'}); log.push('|b');
        m.easeTo({zoom: 5, pitch: 10, duration: 0}, {tag: 'c'}); log.push('|c');
        await wait(1000); log.push('|late');
        hold = false;
        m.easeTo({zoom: 7, duration: 1500}, {tag: 'e'});
        await wait(500);
        m.jumpTo({zoom: 3}, {tag: 'j'}); log.push('|j', 'moving:' + m.isMoving());
        await wait(1500); log.push('|end');
        m.remove(); el.remove();
        // (The frames of the ease fire `move` and `zoom` a different number of times in each library.)
        return (loaded ? '' : 'no load ') + log.filter(s => s !== 'move:e' && s !== 'zoom:e').join(' ');
    }, [lib, mode]);
    const jumpOurs = await jumpEvents('ours'), jumpMl = await jumpEvents('ml');
    check(`[${mode}] maplibre-compat: jumpTo, setZoom and easeTo with duration 0 fire their events during the call, once and in the order of MapLibre GL JS, also during an easeTo (#2340)`,
        jumpOurs.includes('moveend:a |a') && jumpOurs === jumpMl, JSON.stringify({ours: jumpOurs, ml: jumpMl}));
    // #5882: as in MapLibre GL JS, a flight with no duration to another center fires the events of the zoom, also at the same zoom. One to the same
    // center does not, and neither does one that reduced motion turns into an `easeTo`.
    const flights = async lib => {
        const fly = (reduced, globe) => page.evaluate(async ([lib, renderer, reduced, globe]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, attributionControl: false, style: {version: 8, ...globe && {projection: {type: 'globe'}}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const out = {}, log = [], center = [5, 5];
            for (const a of ['move', 'zoom', 'rotate', 'pitch']) for (const s of ['start', '', 'end']) m.on(a + s, () => log.push(a + s));
            const cases = reduced ? {'reduced motion': {center, duration: 0}, essential: {center, duration: 0, essential: true}}
                : {center: {center, zoom: 4, duration: 0}, animate: {center, animate: false}, turn: {center, bearing: 20, duration: 0}, 'same center': {center: [0, 0], zoom: 4, duration: 0}, bearing: {bearing: 20, duration: 0}, zoom: {zoom: 5, duration: 0}};
            for (const [name, o] of Object.entries(cases)) {
                m.jumpTo({center: [0, 0], zoom: 4, bearing: 0}); log.length = 0;
                m.flyTo(o); log.push('|'); await new Promise(r => setTimeout(r, 150));
                out[name + (globe ? ' on the globe' : '')] = log.join(' ');
            }
            m.remove(); el.remove();
            return out;
        }, [lib, mode, reduced, globe]);
        const out = {...await fly(false, false), ...await fly(false, true)};
        // (Not `null` at the end: it brings back the setting of the system, which asks for less motion on some CI runners, for every check after this one; #2326.)
        await page.emulateMedia({reducedMotion: 'reduce'});
        try { return {...out, ...await fly(true, false)}; } finally { await page.emulateMedia({reducedMotion: 'no-preference'}); }
    };
    const flightsOurs = await flights('ours'), flightsMl = await flights('ml');
    check(`[${mode}] maplibre-compat: flyTo with no duration to another center fires the events of the zoom, as in MapLibre GL JS (#5882)`,
        JSON.stringify(flightsOurs) === JSON.stringify(flightsMl) && flightsMl.center === 'movestart zoomstart move zoom zoomend moveend |' && flightsMl['reduced motion'] === 'movestart move moveend |', JSON.stringify({ours: flightsOurs, ml: flightsMl}));
    // #1708: setRoll, the option roll of jumpTo and easeTo and the root `roll` of the style turn the camera as in MapLibre
    // GL JS (served at /ml/): the same events, getRoll, the same project and unproject at a pitch, and the end of an ease.
    const rollOf = lib => page.evaluate(async ([lib, mode]) => {
        const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
        if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
        const m = new mod.Map({container: el, renderer: mode, attributionControl: false, style: {version: 8, center: [5, 40], zoom: 10, roll: 20, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#123'}}]}});
        const loaded = await Promise.race([new Promise(r => m.once('load', () => r(true))), new Promise(r => setTimeout(() => r(false), 15000))]);
        const out = {loaded, style: m.getRoll()}, log = [], round = v => Math.round(v * 1e3) / 1e3;
        for (const a of ['move', 'roll']) for (const s of ['start', '', 'end']) m.on(a + s, e => log.push(a + s + ':' + e.tag));
        m.setRoll(30, {tag: 'a'});
        out.events = log.join(' ');
        m.jumpTo({pitch: 50, bearing: 10, roll: 190});
        out.jumped = m.getRoll();
        out.project = [m.project([5.02, 40.01]), m.project([4.99, 39.99])].map(p => [round(p.x), round(p.y)]);
        out.unproject = [m.unproject([20, 150]), m.unproject([250, 120])].map(p => [round(p.lng * 1e3), round(p.lat * 1e3)]);
        await new Promise(r => { m.once('moveend', r); m.easeTo({roll: -100, duration: 300}); });
        out.eased = m.getRoll(); out.moving = m.isMoving();
        m.remove(); el.remove();
        return out;
    }, [lib, mode]);
    const rollOurs = await rollOf('ours'), rollMl = await rollOf('ml');
    check(`[${mode}] maplibre-compat: setRoll, the roll of jumpTo and easeTo and of the style turn the camera as in MapLibre GL JS (#1708)`,
        rollOurs.loaded && rollOurs.events.includes('rollend:a') && JSON.stringify(rollOurs) === JSON.stringify(rollMl), JSON.stringify({ours: rollOurs, ml: rollMl}));
    // #2340: a jumpTo during a pinch, while the reports of the worker come late, leaves `movestart` and `moveend` in pairs
    // (the pinch's late reports still fire their own `move`; its release did not fire a `moveend` with no `movestart`).
    if (mode === 'worker' && browserName === 'chromium') {
        const pinch = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const d = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage');
            let hold = false;
            Object.defineProperty(Worker.prototype, 'onmessage', {configurable: true, get: d.get, set(f) { d.set.call(this, f && (e => hold ? setTimeout(() => f(e), 150) : f(e))); }});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'pinch2340', style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:99999'}));
            const m = window.pinchMap = new mod.Map({container: el, renderer: 'worker', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#123'}}]}});
            await Promise.race([new Promise(r => m.once('load', r)), new Promise(r => setTimeout(r, 15000))]);
            Object.defineProperty(Worker.prototype, 'onmessage', d);
            await new Promise(r => setTimeout(r, 300));
            window.pinchLog = [];
            for (const t of ['movestart', 'move', 'moveend']) m.on(t, () => window.pinchLog.push(t));
            hold = true;
        });
        const cdp = await page.context().newCDPSession(page);
        const fingers = i => [0, 1].map(k => ({id: k, x: 300 + (k ? 1 : -1) * (50 + i * 8), y: 200}));
        await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: fingers(0)});
        for (let i = 1; i <= 5; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: fingers(i)}); await page.waitForTimeout(20); }
        await page.evaluate(() => window.pinchMap.jumpTo({zoom: 5}));
        for (let i = 6; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: fingers(i)}); await page.waitForTimeout(20); }
        await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
        await page.waitForTimeout(1500);
        const seen = await page.evaluate(() => { const log = window.pinchLog, m = window.pinchMap; let open = 0, bad = 0; for (const t of log) { if (t === 'movestart') open++; else if (t === 'moveend' && open-- <= 0) { bad++; open = 0; } } const r = {log: log.join(), open, bad, moving: m.isMoving(), starts: log.filter(t => t === 'movestart').length, ends: log.filter(t => t === 'moveend').length}; m.remove(); document.getElementById('pinch2340').remove(); return r; });
        check(`[${mode}] maplibre-compat: a jumpTo during a pinch with late reports keeps movestart and moveend in pairs (#2340)`, seen.bad === 0 && seen.open === 0 && seen.starts === seen.ends && seen.starts >= 2 && !seen.moving, JSON.stringify(seen));
    }

    // #2397: one pinch fires one `movestart` and one `moveend`, also when the reports of the worker come 300 ms late
    // (a late report after the release started a movement of its own, with its own pair).
    if (mode === 'worker' && browserName === 'chromium') {
        await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const d = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage');
            let hold = false;
            Object.defineProperty(Worker.prototype, 'onmessage', {configurable: true, get: d.get, set(f) { d.set.call(this, f && (e => hold ? setTimeout(() => f(e), 300) : f(e))); }});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'pinch2397', style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:99999'}));
            const m = window.pinchMap2397 = new mod.Map({container: el, renderer: 'worker', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#123'}}]}});
            await Promise.race([new Promise(r => m.once('load', r)), new Promise(r => setTimeout(r, 15000))]);
            Object.defineProperty(Worker.prototype, 'onmessage', d);
            await new Promise(r => setTimeout(r, 300));
            window.pinchLog2397 = [];
            for (const t of ['movestart', 'moveend']) m.on(t, () => window.pinchLog2397.push(t));
            hold = true;
        });
        const cdp = await page.context().newCDPSession(page);
        const fingers = i => [0, 1].map(k => ({id: k, x: 300 + (k ? 1 : -1) * (50 + i * 8), y: 200}));
        await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: fingers(0)});
        for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: fingers(i)}); await page.waitForTimeout(20); }
        await page.waitForTimeout(150); // (a pause before the release: no inertia, and the reports are still on their way)
        await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
        const seen = await page.waitForFunction(() => { const m = window.pinchMap2397; return !m.isMoving() && window.pinchLog2397.length >= 2 && (window.stable2397 = (window.stable2397 || 0) + 1) > 40 ? {log: window.pinchLog2397.join(), zoom: m.getZoom()} : (m.isMoving() && (window.stable2397 = 0), false); }, null, {polling: 50, timeout: 15000}).then(h => h.jsonValue()).catch(() => ({log: 'timeout'}));
        await page.evaluate(() => { window.pinchMap2397.remove(); document.getElementById('pinch2397').remove(); });
        check(`[${mode}] maplibre-compat: a pinch with late reports fires one movestart and one moveend (#2397)`, seen.log === 'movestart,moveend' && seen.zoom > 2.5, JSON.stringify(seen));
    }
}
