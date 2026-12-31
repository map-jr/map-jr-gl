// The checks of interactive: false, Ctrl + drag, global state, two maps, sources and styles that fail, loaded(),
// style.load, the events of a source, the results of setData. test/interact.mjs runs them in each renderer, on the
// page of the demo (see docs/development.md).
import {origin, check} from './setup.mjs';

export default async function styleAndErrors({page, mode, errors}) {
    // #196: with `interactive: false`, the handlers are off, a drag does nothing, and `enable()` on a handler turns it on,
    // as in MapLibre GL JS. #253: the map still fires `click`, `mousemove` and the events of a layer.
    {
        await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.niEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:1000'}));
            const m = window.niMap = new mod.Map({container: el, renderer: mode, attributionControl: false, interactive: false, center: [0, 0], zoom: 2, style: {version: 8, sources: {sq: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-30, -30], [30, -30], [30, 30], [-30, 30], [-30, -30]]]}}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'sq', type: 'fill', source: 'sq', paint: {'fill-color': '#00f'}}]}});
            const seen = window.niSeen = [];
            for (const t of ['click', 'mousemove']) m.on(t, () => seen.includes(t) || seen.push(t));
            m.on('click', 'sq', e => seen.includes('click sq') || seen.push(e.features?.length ? 'click sq' : 'click sq, no features'));
            await new Promise(r => m.once('load', r));
            await new Promise(r => { m.once('idle', r); setTimeout(r, 2000); });
        }, mode);
        await page.mouse.move(190, 140); await page.mouse.move(200, 150); await page.mouse.click(200, 150);
        await page.waitForFunction(() => window.niSeen.includes('click sq'), null, {timeout: 3000, polling: 50}).catch(() => {});
        const seen = await page.evaluate(() => window.niSeen.slice().sort());
        const pose = () => page.evaluate(() => { const c = window.niMap.getCenter(); return [c.lng, c.lat, window.niMap.getZoom()]; });
        const drag = async () => { await page.mouse.move(200, 150); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(200 + i * 10, 150, {steps: 1}); await page.mouse.up(); await page.waitForTimeout(600); };
        const off = await page.evaluate(() => ['dragPan', 'scrollZoom', 'doubleClickZoom', 'dragRotate', 'touchZoomRotate', 'touchPitch', 'keyboard', 'boxZoom'].filter(k => window.niMap[k].isEnabled()));
        const p0 = await pose();
        await drag(); await page.mouse.wheel(0, -400); await page.waitForTimeout(600);
        const pOff = await pose();
        await page.evaluate(() => { window.niMap.dragPan.enable(); window.niMap.scrollZoom.enable(); });
        await drag();
        await page.waitForFunction(x => window.niMap.getCenter().lng !== x, pOff[0], {timeout: 5000, polling: 50}).catch(() => {});
        const pDrag = await pose();
        await page.mouse.move(200, 150); await page.mouse.wheel(0, -400);
        await page.waitForFunction(z => window.niMap.getZoom() > z, pDrag[2], {timeout: 5000, polling: 50}).catch(() => {});
        await page.waitForTimeout(300);
        const pWheel = await pose();
        await page.evaluate(() => { window.niMap.remove(); window.niEl.remove(); });
        check(`[${mode}] interactive: false turns the handlers off, and enable() on dragPan and scrollZoom turns them on (#196)`,
            off.length === 0 && pOff.join() === p0.join() && pDrag[0] !== p0[0] && pWheel[2] > pDrag[2], JSON.stringify({off, p0, pOff, pDrag, pWheel}));
        check(`[${mode}] interactive: false still fires click, mousemove and the click of a layer (#253)`, seen.join() === 'click,click sq,mousemove', JSON.stringify(seen));
    }
    // #2764: a drag with Ctrl held pans the map when `dragRotate` is off, and rotates it when `dragRotate` is on, as in MapLibre GL JS.
    {
        await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.ctEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:1000'}));
            const m = window.ctMap = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 2, dragRotate: false, style: {version: 8, sources: {}, layers: []}});
            await new Promise(r => m.once('load', r));
        }, mode);
        const pose = () => page.evaluate(() => { const c = window.ctMap.getCenter(); return [c.lng, window.ctMap.getBearing()]; });
        const ctrlDrag = async () => {
            await page.mouse.move(200, 150); await page.keyboard.down('Control'); await page.mouse.down();
            for (let i = 1; i <= 8; i++) await page.mouse.move(200 + i * 10, 150, {steps: 1});
            await page.mouse.up(); await page.keyboard.up('Control'); await page.waitForTimeout(600);
        };
        const p0 = await pose();
        await ctrlDrag();
        await page.waitForFunction(x => window.ctMap.getCenter().lng !== x, p0[0], {timeout: 5000, polling: 50}).catch(() => {});
        const pPan = await pose();
        await page.evaluate(() => window.ctMap.dragRotate.enable());
        await ctrlDrag();
        const pRot = await pose();
        await page.evaluate(() => { window.ctMap.remove(); window.ctEl.remove(); });
        check(`[${mode}] compat: Ctrl + drag pans when dragRotate is disabled and rotates when it is enabled (#2764)`,
            pPan[0] !== p0[0] && pPan[1] === 0 && pRot[1] !== 0, JSON.stringify({p0, pPan, pRot}));
    }
    // #998: a `visibility` that is an expression of the global state hides a hillshade layer and a line layer together, as the Elevation style of map-jr-styles does. The
    // raster-dem source requests no tiles and the line is not found by a query until setGlobalStateProperty shows them.
    {
        const vis = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:1000'}));
            const urls = [], line = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-30, 0], [30, 0]]}};
            const map = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1,
                transformRequest: url => { if (url.includes('no-such-dem-998')) urls.push(url); return {url}; },
                style: {version: 8, state: {relief: {default: false}},
                    sources: {dem: {type: 'raster-dem', tiles: [location.origin + '/no-such-dem-998/{z}/{x}/{y}.png'], tileSize: 256}, g: {type: 'geojson', data: line}},
                    layers: [{id: 'relief', type: 'hillshade', source: 'dem', layout: {visibility: ['case', ['global-state', 'relief'], 'visible', 'none']}},
                        {id: 'line', type: 'line', source: 'g', layout: {visibility: ['case', ['global-state', 'relief'], 'visible', 'none']}, paint: {'line-width': 10}}]}});
            const idle = () => new Promise(r => { map.once('idle', r); setTimeout(r, 5000); });
            await idle();
            await new Promise(r => setTimeout(r, 300));
            const out = {hidden: urls.length, foundHidden: (await map.queryRenderedFeatures([100, 75], {layers: ['line']})).length};
            map.setGlobalStateProperty('relief', true);
            await idle();
            for (let i = 0; i < 50 && !urls.length; i++) await new Promise(r => setTimeout(r, 100));
            out.shown = urls.length > 0;
            out.found = (await map.queryRenderedFeatures([100, 75], {layers: ['line']})).length;
            map.remove(); el.remove();
            return out;
        }, mode).catch(e => ({error: String(e)}));
        check(`[${mode}] visibility: an expression of the global state hides a hillshade and a line layer, loads no DEM tiles, and setGlobalStateProperty shows them (#998)`,
            vis.hidden === 0 && vis.foundHidden === 0 && vis.shown && vis.found > 0, JSON.stringify(vis));
    }
    // #3991: the option globalState of new Map() sets the global state, and setStyle sets it again (or sets the value of its own options).
    {
        const gs = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:1000'}));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}]};
            const map = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style, globalState: {a: 7}});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 10000); });
            const out = {first: map.getGlobalState().a};
            map.setStyle({...style});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 5000); });
            out.again = map.getGlobalState().a;
            map.setStyle({...style}, {globalState: {a: 9}});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 5000); });
            out.option = map.getGlobalState().a;
            map.remove(); el.remove();
            return out;
        }, mode).catch(e => ({error: String(e)}));
        check(`[${mode}] compat: globalState of new Map() and of setStyle sets the global state (#3991)`,
            gs.first === 7 && gs.again === 7 && gs.option === 9, JSON.stringify(gs));
    }
    // #3995: getGlobalState() returns the default of the style in the same task as setGlobalStateProperty(name, null), as MapLibre GL JS does.
    {
        const gs = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:1000'}));
            const map = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1,
                style: {version: 8, state: {a: {default: 2}}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': ['case', ['==', ['global-state', 'a'], 2], '#f00', '#00f']}}]}});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 10000); });
            map.setGlobalStateProperty('a', 5);
            await new Promise(r => { map.once('idle', r); setTimeout(r, 5000); });
            map.setGlobalStateProperty('a', null);
            const out = {now: map.getGlobalState().a};
            await new Promise(r => { map.once('idle', r); setTimeout(r, 5000); });
            out.later = map.getGlobalState().a;
            map.remove(); el.remove();
            return out;
        }, mode).catch(e => ({error: String(e)}));
        check(`[${mode}] compat: getGlobalState() returns the default of the style straight after setGlobalStateProperty(name, null) (#3995)`,
            gs.now === 2 && gs.later === 2, JSON.stringify(gs));
    }
    // #4076: setGlobalStateProperty("__proto__", value) sets a value like any other name, and does not change the prototype of the state.
    {
        const gs = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:1000'}));
            const map = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1,
                style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}]}});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 10000); });
            map.setGlobalStateProperty('__proto__', {x: 1});
            const state = map.getGlobalState(), out = {own: Object.hasOwn(state, '__proto__'), x: state.__proto__?.x, inherited: state.x};
            map.remove(); el.remove();
            return out;
        }, mode).catch(e => ({error: String(e)}));
        check(`[${mode}] compat: setGlobalStateProperty("__proto__", value) sets a value of that name (#4076)`,
            gs.own === true && gs.x === 1 && gs.inherited === undefined, JSON.stringify(gs));
    }
    // Two maps on one page with the same source name: each has its own feature state and its own global state.
    {
        const clip = id => page.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return {x: r.left + r.width / 2 - 2, y: r.top + r.height / 2 - 2, width: 4, height: 4}; }, id);
        await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const square = {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}};
            // Feature state "on" gives blue; the global state "tone" gives the colour without it.
            const style = () => ({version: 8, state: {tone: {default: '#ff0000'}}, sources: {g: {type: 'geojson', data: square}},
                layers: [{id: 'fill', type: 'fill', source: 'g', paint: {'fill-color': ['case', ['boolean', ['feature-state', 'on'], false], '#0000ff', ['to-color', ['global-state', 'tone']]]}}]});
            window.pair = ['pair-a', 'pair-b'].map((id, i) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {id, style: `position:fixed;left:${i * 220}px;top:0;width:200px;height:150px;z-index:1000`}));
                return new mod.Map({container: el, style: style(), renderer: mode, attributionControl: false, center: [0, 0], zoom: 1});
            });
            await Promise.all(window.pair.map(m => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "two maps with the same source name keep their own feature state and"')), 30000); })));
            const [a, b] = window.pair, idle = m => new Promise(r => { m.once('idle', r); setTimeout(r, 4000); });
            b.setFeatureState({source: 'g', id: 1}, {on: true});
            b.setGlobalStateProperty('tone', '#00ff00');
            await idle(b);
            // A zoom makes map A build its tiles again, in the tile workers that also built the tiles of map B.
            a.jumpTo({zoom: 2.2});
            await idle(a);
            b.removeFeatureState({source: 'g', id: 1});
            await idle(b);
            await new Promise(r => setTimeout(r, 500));
        }, mode);
        const colour = async id => {
            const shot = await page.screenshot({clip: await clip(id)});
            return page.evaluate(async b64 => { const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()); const c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(img, 1, 1, 1, 1, 0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join(); }, shot.toString('base64'));
        };
        const two = {a: await colour('pair-a'), b: await colour('pair-b'), stateA: await page.evaluate(() => JSON.stringify(window.pair[0].getFeatureState({source: 'g', id: 1})))};
        await page.evaluate(() => { for (const m of window.pair) { const el = m.getContainer(); m.remove(); el.remove(); } });
        check(`[${mode}] two maps with the same source name keep their own feature state and global state`, two.a === '255,0,0' && two.b === '0,255,0' && two.stateA === '{}', JSON.stringify(two));
    }
    // A string id of a GeoJSON feature stays in the queries of the compat entry, a string of digits becomes the number as in
    // MapLibre GL JS, and feature state takes a string id (#528).
    {
        const textId = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const square = {type: 'Feature', id: 'square-a', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:1000'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [square, {...square, id: '12', geometry: {type: 'Point', coordinates: [60, 0]}}]}}},
                layers: [{id: 'fill', type: 'fill', source: 'g', paint: {'fill-color': ['case', ['boolean', ['feature-state', 'on'], false], '#0000ff', '#ff0000']}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            const rendered = (await m.queryRenderedFeatures([100, 75], {layers: ['fill']})).map(f => f.id), source = (await m.querySourceFeatures('g')).map(f => f.id);
            m.setFeatureState({source: 'g', id: 'square-a'}, {on: true});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 4000); });
            const state = (await m.queryRenderedFeatures([100, 75], {layers: ['fill']}))[0]?.state;
            m.remove(); el.remove();
            return {rendered, source: [...new Set(source.map(id => JSON.stringify(id)))].sort(), state};
        }, mode);
        check(`[${mode}] queryRenderedFeatures and querySourceFeatures give the string id of a GeoJSON feature and the number for a string of digits, and setFeatureState takes a string id (#528)`,
            textId.rendered.join() === 'square-a' && textId.source.join() === '"square-a",12' && textId.state?.on === true, JSON.stringify(textId));
    }
    // A source or a style that fails: the map reports it with an `error` event and goes on with the rest.
    {
        const errorsBefore = errors.length;
        const failed = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            // (A map that never starts does not answer a query: the test must not wait for ever.)
            // (A query that loses the race is rejected by remove() at the end; its rejection is handled here, #787.)
            const count = query => Promise.race([query.then(found => found.length, () => -2), wait(4000).then(() => -1)]);
            const make = style => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const m = new mod.Map({container: el, style, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1}), seen = [];
                for (const type of ['error', 'load', 'style.load']) m.on(type, e => seen.push(type === 'error' ? 'error: ' + (e.error?.message ?? e.error) : type));
                return {m, el, seen};
            };
            const rejections = [], onRejection = e => rejections.push(String(e.reason?.message ?? e.reason));
            addEventListener('unhandledrejection', onRejection);
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}};
            const good = {version: 8, sources: {g: {type: 'geojson', data: square}}, layers: [{id: 'bg', type: 'background'}, {id: 'fill', type: 'fill', source: 'g'}]};
            const out = {};
            // 1. One good source and one whose TileJSON is not there.
            const a = make({...good, sources: {...good.sources, gone: {type: 'vector', url: '/no-such-tilejson.json'}}, layers: [...good.layers, {id: 'lost', type: 'line', source: 'gone', 'source-layer': 'x'}]});
            await wait(2500);
            out.oneSource = {seen: a.seen, loaded: a.m.loaded(), drawn: await count(a.m.queryRenderedFeatures({layers: ['fill']}))};
            // 2. A first style that fails, then a good style.
            const b = make('/no-such-style.json');
            await wait(1200);
            const firstError = b.seen.join();
            b.m.setStyle(good);
            await wait(2000);
            out.afterFailure = {firstError, seen: b.seen.slice(1), loaded: b.m.loaded(), styleLoaded: b.m.isStyleLoaded()};
            // 3. setStyle with a URL that fails: an `error` event, a promise that is not rejected, and the map keeps its style.
            const c = make(good);
            await wait(1500);
            const before = c.seen.length;
            let rejected = false;
            await Promise.race([c.m.setStyle('/no-such-style.json').catch(() => { rejected = true; }), wait(4000)]);
            await wait(500);
            out.badStyle = {seen: c.seen.slice(before), rejected, kept: !!c.m.getLayer('fill')};
            // 4. A source with no tiles and no url: one `error`, and later changes of the style work.
            const errorsBefore = c.seen.length;
            c.m.addSource('bad', {type: 'vector'});
            await wait(500);
            c.m.addLayer({id: 'later', type: 'fill', source: 'g', paint: {'fill-color': '#f00'}});
            c.m.setPaintProperty('fill', 'fill-color', '#00f');
            await wait(1500);
            out.badSource = {seen: c.seen.slice(errorsBefore), later: await count(c.m.queryRenderedFeatures({layers: ['later']}))};
            // 5. Queries that nobody awaits, then remove(): as in MapLibre, whose queries are synchronous, the page hears of no rejection (#787).
            const before5 = rejections.length;
            c.m.queryRenderedFeatures({layers: ['fill']}); c.m.querySourceFeatures('g'); c.m.queryRenderedFeatures([10, 10]);
            for (const x of [a, b, c]) { x.m.remove(); x.el.remove(); }
            await wait(300);
            out.forgotten = rejections.slice(before5);
            removeEventListener('unhandledrejection', onRejection);
            return {...out, rejections};
        }, mode);
        check(`[${mode}] a source that fails: one error with the URL, the other layers are drawn and load fires`,
            failed.oneSource.seen.filter(s => s.startsWith('error')).length === 1 && failed.oneSource.seen[0].includes('/no-such-tilejson.json') && failed.oneSource.seen.includes('load') && failed.oneSource.loaded && failed.oneSource.drawn > 0, JSON.stringify(failed.oneSource));
        check(`[${mode}] a first style that fails says the URL and the status, and setStyle with a good style then loads the map`,
            /^error: \[map-jr-gl\] E63 https:\/\/map-jr\.org\/e\/63 style="\/no-such-style\.json" status=404$/.test(failed.afterFailure.firstError) && failed.afterFailure.seen.includes('load') && failed.afterFailure.loaded && failed.afterFailure.styleLoaded, JSON.stringify(failed.afterFailure));
        check(`[${mode}] setStyle with a URL that fails: an error event, no rejected promise, and the map keeps its style`,
            failed.badStyle.seen.length === 1 && /^error: \[map-jr-gl\] E63 \S+ style="\S*no-such-style\.json" status=404$/.test(failed.badStyle.seen[0]) && !failed.badStyle.rejected && failed.badStyle.kept && !failed.rejections.length, JSON.stringify({...failed.badStyle, rejections: failed.rejections}));
        check(`[${mode}] addSource with no tiles and no url: one error that names the source, and later changes of the style work`,
            failed.badSource.seen.length === 1 && failed.badSource.seen[0] === 'error: [map-jr-gl] E10063 https://map-jr.org/e/10063 source="bad"' && failed.badSource.later > 0, JSON.stringify(failed.badSource));
        check(`[${mode}] maplibre-compat: remove() with queries that nobody awaits gives no unhandled rejection (#787)`, failed.forgotten.length === 0, failed.forgotten.join(' | '));
        // (The browser writes its own line to the console for each 404 that this test asks for.)
        for (let i = errors.length; i-- > errorsBefore;) if (errors[i].startsWith('Failed to load resource')) errors.splice(i, 1);
    }
    // A style that is not a style (#539): an `error` event that says what is missing, no error of the page, and the map
    // works with the next style. Each style is given as an object and as the answer of a URL.
    {
        const errorsBefore = errors.length;
        const out = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const thrown = [], onError = e => thrown.push(String(e.reason?.message ?? e.message));
            addEventListener('unhandledrejection', onError); addEventListener('error', onError);
            const good = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const bad = {noLayers: {version: 8, sources: {}}, layersNotAList: {version: 8, sources: {}, layers: {bg: {type: 'background'}}}, notAnObject: 42};
            const url = style => 'data:application/json,' + encodeURIComponent(JSON.stringify(style)), results = {};
            const run = async (name, style) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'})), seen = [];
                let m, made = '';
                try { m = new mod.Map({container: el, style, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1}); } catch (e) { made = String(e.message); }
                if (m) {
                    for (const type of ['error', 'load']) m.on(type, e => seen.push(type === 'error' ? 'error: ' + (e.error?.message ?? e.error) : type));
                    await wait(700);
                    const first = seen.join(' | ');
                    // The next style loads the map, and a later style that is not a style leaves that style in place.
                    m.setStyle(good);
                    for (let i = 0; i < 40 && !seen.includes('load'); i++) await wait(100);
                    const loaded = seen.includes('load'), before = seen.length;
                    m.setStyle(style);
                    await wait(700);
                    results[name] = {first, loaded, second: seen.slice(before).join(' | '), kept: !!m.getLayer('bg')};
                    m.remove();
                } else results[name] = {made};
                el.remove();
            };
            for (const [name, style] of Object.entries(bad)) { await run(name, style); await run(name + 'URL', url(style)); }
            // (A style with no "sources" has no source: its layers without a source are drawn.)
            await run('noSources', {version: 8, layers: good.layers});
            removeEventListener('unhandledrejection', onError); removeEventListener('error', onError);
            return {results, thrown};
        }, mode);
        const said = /^error: \[map-jr-gl\] E539 https:\/\/map-jr\.org\/e\/539$/;
        for (const [name, r] of Object.entries(out.results)) {
            if (name === 'noSources') check(`[${mode}] a style with no "sources" loads without an error`, r.first === 'load' && r.loaded && r.second === '', JSON.stringify(r));
            else check(`[${mode}] a style that is not a style (${name}): one error event that names "layers", then setStyle with a good style loads the map and the map keeps it`,
                said.test(r.first) && !r.first.includes(' | ') && r.loaded && said.test(r.second) && !r.second.includes(' | ') && r.kept, JSON.stringify(r));
        }
        check(`[${mode}] a style that is not a style gives no error of the page`, !out.thrown.length && errors.length === errorsBefore, JSON.stringify({thrown: out.thrown, page: errors.slice(errorsBefore)}));
    }
    // setStyle() while the URL of the first style has not answered: the new style loads at once, and the late answer of the first URL changes nothing (#5679).
    // The first URL answers only once the second style is there, or once the map is removed, so no time is measured.
    {
        const errorsBefore = errors.length;
        const out = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms)), real = window.fetch, out = {};
            const style = (name, center) => ({version: 8, name, center, zoom: 3, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}), next = style('next', [50, 10]);
            const answers = {ok: () => new Response(JSON.stringify(style('slow', [30, 20]))), missing: () => new Response('', {status: 404}), broken: () => new Response('{"version": 8}')};
            const loud = [], log = console.error;
            console.error = (...a) => { loud.push(a.join(' ')); };
            try {
                for (const answer in answers) for (const [how, act] of Object.entries({
                    object: m => m.setStyle(next), url: m => m.setStyle('/next-5679.json'), whole: m => m.setStyle(next, {diff: false}),
                    three: m => { m.setStyle('/slow-5679.json?2'); m.setStyle(next); }, remove: m => m.remove(),
                })) {
                    const held = [];
                    window.fetch = async (u, init) => { const at = String(u.url ?? u); if (at.endsWith('/next-5679.json')) return new Response(JSON.stringify(next)); if (!at.includes('/slow-5679.json')) return real.call(window, u, init); return new Promise(r => held.push({signal: init?.signal, answer: () => r(answers[answer]())})); };
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'})), seen = [];
                    const m = new mod.Map({container: el, style: '/slow-5679.json', renderer: mode, attributionControl: false});
                    for (const type of ['error', 'style.load', 'load']) m.on(type, e => seen.push(type === 'error' ? 'error: ' + e.error?.message : type));
                    await wait(50);
                    const loaded = Promise.race([new Promise(r => m.once('idle', () => r('idle'))), wait(15000).then(() => 'no idle in 15 s')]);
                    act(m);
                    const removed = how === 'remove', r = [removed ? 'removed' : await loaded, held.every(h => h.signal?.aborted)];
                    for (const h of held) h.answer();
                    await wait(200);
                    if (!removed) { const {lng, lat} = m.getCenter(); r.push(m.getStyle()?.name, lng.toFixed(1), lat.toFixed(1)); m.remove(); }
                    out[`${answer} ${how}`] = [...r, ...seen].join();
                    el.remove();
                }
            } finally { window.fetch = real; console.error = log; }
            return {out, loud};
        }, mode);
        const wrong = Object.entries(out.out).filter(([name, r]) => r !== (name.endsWith('remove') ? 'removed,true' : 'idle,true,next,50.0,10.0,style.load,load'));
        check(`[${mode}] maplibre-compat: setStyle() or remove() while the first style URL has not answered ends that request, the new style loads at once, and the late answer changes nothing (#5679)`,
            Object.keys(out.out).length === 15 && !wrong.length && !out.loud.length && errors.length === errorsBefore, JSON.stringify({wrong, loud: out.loud, page: errors.slice(errorsBefore)}));
    }
    // A container under a CSS transform (#189): the map takes the layout size, as MapLibre does, and event.point is in
    // element pixels. One container is scaled itself, the other sits in a scaled parent.
    {
        for (const where of ['self', 'parent']) {
            const out = await page.evaluate(async ({mode, where}) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const wrap = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:400px;height:300px;transform-origin:0 0;z-index:99' + (where === 'parent' ? ';transform:scale(0.5)' : '')}));
                const el = wrap.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:300px;transform-origin:0 0' + (where === 'self' ? ';transform:scale(0.5)' : '')}));
                const m = window.scaledMap = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('load', r));
                window.scaledClicks = []; m.on('click', e => window.scaledClicks.push(e.point));
                const p = m.project([0, 0]), c = m.getCanvas();
                return {p: [p.x, p.y], buffer: [c.width / devicePixelRatio, c.height / devicePixelRatio]};
            }, {mode, where});
            // The screen point (100, 75) is element point (200, 150), the centre.
            await page.mouse.click(100, 75);
            await new Promise(r => setTimeout(r, 400));
            const click = await page.evaluate(() => { const c = window.scaledClicks[0]; const el = window.scaledMap.getContainer(); window.scaledMap.remove(); el.parentElement.remove(); return c && [c.x, c.y]; });
            check(`[${mode}] a container scaled by CSS (${where}) keeps its layout size, and event.point is in element pixels`,
                Math.abs(out.p[0] - 200) < 0.5 && Math.abs(out.p[1] - 150) < 0.5 && Math.abs(out.buffer[0] - 400) < 1.5 && Math.abs(out.buffer[1] - 300) < 1.5 && click && Math.abs(click[0] - 200) < 1.5 && Math.abs(click[1] - 150) < 1.5, JSON.stringify({...out, click}));
        }
    }
    // loaded() is false from setStyle or a style edit until the next idle, as in MapLibre (#190).
    {
        const got = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const style = n => ({version: 8, sources: {}, layers: Array.from({length: n}, (_, i) => ({id: 'bg' + i, type: 'background'}))});
            const m = new mod.Map({container: el, style: style(1), renderer: mode, attributionControl: false, center: [0, 0], zoom: 1});
            const idle = () => Promise.race([new Promise(r => m.once('idle', r)), new Promise(r => setTimeout(r, 5000))]);
            await new Promise(r => m.once('load', r)); if (!m.loaded()) await idle();
            const out = {start: m.loaded()};
            m.setLayoutProperty('bg0', 'visibility', 'none');
            out.afterEdit = m.loaded();
            await idle(); out.editIdle = m.loaded();
            const styledata = new Promise(r => m.once('styledata', () => r(m.loaded())));
            m.setStyle(style(2));
            out.afterSetStyle = m.loaded();
            out.onStyledata = await styledata;
            await idle(); out.styleIdle = m.loaded();
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] loaded() is false after a style edit and after setStyle until idle`,
            got.start && !got.afterEdit && got.editIdle && !got.afterSetStyle && !got.onStyledata && got.styleIdle, JSON.stringify(got));
    }
    // The events of setStyle are those of MapLibre GL JS 6.17 (served at /ml/): with `diff` (the default), the same style
    // fires nothing and a changed style (a paint value, another sprite) fires `style.load` once; `diff: false` fires it
    // for the same style. A listener of `style.load` that calls setStyle with what it already gave, as
    // @mapbox/mapbox-gl-language does, stops after one more load (#743).
    {
        // (A sprite of one pixel.)
        await page.route(/\/test-sprite-743\//, r => r.request().url().endsWith('.json') ? r.fulfill({contentType: 'application/json', body: '{"a": {"x": 0, "y": 0, "width": 1, "height": 1, "pixelRatio": 1}}'})
            : r.fulfill({contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64')}));
        const run = (lib, mode) => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const style = (colour, sprite) => ({version: 8, ...sprite ? {sprite} : {}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': colour}}]});
            const m = new mod.Map({container: el, style: style('#fff'), ...lib === 'ml' ? {} : {renderer: mode}, attributionControl: false, center: [0, 0], zoom: 1});
            await new Promise(r => m.once('load', r));
            let loads = 0;
            m.on('style.load', () => loads++);
            const step = async f => { loads = 0; f(); await wait(1000); return loads; };
            const out = {};
            out.same = await step(() => m.setStyle(style('#fff')));
            out.paint = await step(() => m.setStyle(style('#f00')));
            out.sprite = await step(() => m.setStyle(style('#f00', location.origin + '/test-sprite-743/s')));
            out.whole = await step(() => m.setStyle(style('#f00', location.origin + '/test-sprite-743/s'), {diff: false}));
            const again = () => m.setStyle(style('#00f'));
            m.on('style.load', again);
            out.listener = await step(() => m.setStyle(style('#0f0'), {diff: false}));
            m.off('style.load', again);
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        // (The two runs have a map of their own each, and they run at the same time.)
        const [ours, ml] = await Promise.all([run('ours', mode), mode === 'main' ? run('ml', mode) : {same: 0, paint: 1, sprite: 1, whole: 1, listener: 2}]);
        check(`[${mode}] compat: the style.load events of setStyle are those of MapLibre GL JS (the same style, a paint change, another sprite, diff: false, setStyle in a listener of style.load) (#743)`,
            JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, maplibre: ml}));
    }
    // The attribution names a source only while one of its layers is visible, also when a `visibility` expression of
    // the global state hides the layers, and it follows a change of that state, as in MapLibre GL JS 6.17 (#1032).
    {
        const run = (lib, mode) => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const style = {version: 8, state: {relief: {default: false}}, sources: {g: {type: 'geojson', attribution: 'Relief-1032', data: {type: 'FeatureCollection', features: []}}},
                layers: [{id: 'c', type: 'circle', source: 'g', layout: {visibility: ['case', ['global-state', 'relief'], 'visible', 'none']}}]};
            const m = new mod.Map({container: el, style, ...lib === 'ml' ? {} : {renderer: mode}, attributionControl: {compact: false}, center: [0, 0], zoom: 1});
            await new Promise(r => m.once('load', r));
            const text = () => !!el.querySelector('.maplibregl-ctrl-attrib')?.textContent.includes('Relief-1032');
            const out = [];
            await wait(500); out.push(text());
            m.setGlobalStateProperty('relief', true); await wait(1000); out.push(text());
            m.setGlobalStateProperty('relief', false); await wait(1000); out.push(text());
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        // (MapLibre GL JS 6.17 keeps the source in the attribution after the state hides its layers again, until a
        // source changes: this library drops it, so only the first two steps are compared, see docs/development/maplibre-behavior.md.)
        // (The two runs have a map of their own each, and they run at the same time.)
        const [ours, ml] = await Promise.all([run('ours', mode), mode === 'main' ? run('ml', mode) : [false, true, true]]);
        check(`[${mode}] compat: the attribution follows a visibility expression of the global state, as in MapLibre GL JS, and drops the source when the state hides it again (#1032)`,
            JSON.stringify(ours) === JSON.stringify([...ml.slice(0, 2), false]) && JSON.stringify(ml.slice(0, 2)) === '[false,true]', JSON.stringify({ours, maplibre: ml}));
    }
    // A source of the compat entry is an `Evented`, as in MapLibre GL JS 6.17: `getSource(id).on` gets the `dataloading`
    // and `data` events of that source after `setData` (one `data` for each `sourcedata` of the map with its ID), `off`
    // removes a listener, and a failed tile or GeoJSON URL fires `error` on its source (#1720).
    {
        await page.route(/\/no-such-1720\//, r => r.fulfill({status: 500, body: ''}));
        const run = (lib, mode) => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const point = x => ({type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [x, 0]}}]});
            const m = new mod.Map({container: el, style: {version: 8, sources: {g: {type: 'geojson', data: point(0)}}, layers: [{id: 'c', type: 'circle', source: 'g'}]}, ...lib === 'ml' ? {} : {renderer: mode}, center: [0, 0], zoom: 1});
            await new Promise(r => m.once('load', r));
            const g = m.getSource('g'), seen = new Set(), removed = [];
            const methods = ['on', 'once', 'off', 'fire'].every(k => typeof g[k] === 'function');
            if (!methods) { m.remove(); el.remove(); return {methods}; }
            let own = 0, onMap = 0;
            g.on('data', () => { own++; seen.add('data'); });
            g.on('dataloading', () => seen.add('dataloading'));
            const gone = () => removed.push(1);
            g.on('data', gone); g.off('data', gone);
            m.on('sourcedata', e => { if (e.sourceId === 'g') onMap++; });
            g.setData(point(10));
            await wait(1000);
            const errors = {r: 0, u: 0};
            m.addSource('r', {type: 'raster', tiles: [location.origin + '/no-such-1720/{z}/{x}/{y}.png'], tileSize: 256});
            m.getSource('r').on('error', e => { if (e.error) errors.r++; });
            m.addLayer({id: 'r', type: 'raster', source: 'r'});
            m.addSource('u', {type: 'geojson', data: location.origin + '/no-such-1720/u.json'});
            m.getSource('u').on('error', e => { if (e.error) errors.u++; });
            m.addLayer({id: 'u', type: 'circle', source: 'u'});
            m.on('error', () => {});
            await wait(2000);
            m.remove(); el.remove();
            return {methods, seen: [...seen].sort(), removed: removed.length, same: own > 0 && own === onMap, errors: {r: errors.r > 0, u: errors.u > 0}};
        }, [lib, mode]);
        // (The two runs have a map of their own each, and they run at the same time.)
        const [ours, ml] = await Promise.all([run('ours', mode), run('ml', mode)]);
        check(`[${mode}] compat: a source has on, once, off and fire, and gets its own dataloading, data and error events, as in MapLibre GL JS (#1720)`,
            JSON.stringify(ours) === JSON.stringify(ml) && ours.methods && ours.same && ours.seen.length === 2 && ours.errors.r && ours.errors.u, JSON.stringify({ours, maplibre: ml}));
    }
    // A request that fails with an HTTP status gives an `AJAXError` with `status` and `url` in the `error` event of the
    // compat entry, as in MapLibre GL JS 6.17, for a style, a TileJSON, a sprite and a tile, and in the promise
    // of `loadImage`. A tile of the worker renderer has to keep the fields across `postMessage` (#1921).
    {
        await page.route(/\/no-such-1921\//, r => r.fulfill({status: r.request().url().includes('/tile/') ? 500 : 404, body: ''}));
        const run = (lib, mode) => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const base = location.origin + '/no-such-1921/', out = {};
            const make = style => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const m = new mod.Map({container: el, style, ...lib === 'ml' ? {} : {renderer: mode}, center: [0, 0], zoom: 1}), seen = [];
                m.on('error', e => seen.push(e.error));
                return {m, el, seen};
            };
            const pick = e => e && {ajax: e instanceof mod.AJAXError, status: e.status, url: e.url, text: typeof e.statusText};
            const cases = {
                style: base + 'style.json',
                tilejson: {version: 8, sources: {s: {type: 'raster', url: base + 'tiles.json'}}, layers: [{id: 'r', type: 'raster', source: 's'}]},
                tile: {version: 8, sources: {s: {type: 'raster', tiles: [base + 'tile/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 's'}]},
                sprite: {version: 8, sprite: base + 'sprite', sources: {}, layers: [{id: 'bg', type: 'background'}]},
            };
            for (const [name, style] of Object.entries(cases)) {
                const {m, el, seen} = make(style);
                await wait(2500);
                out[name] = pick(seen.find(e => e && typeof e.status == 'number'));
                m.remove(); el.remove();
            }
            const {m, el} = make({version: 8, sources: {}, layers: []});
            await new Promise(r => m.once('load', r));
            out.loadImage = pick(await m.loadImage(base + 'a.png').then(() => null, e => e));
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        // (The two runs have a map of their own each, and they run at the same time.)
        const [ours, ml] = await Promise.all([run('ours', mode), run('ml', mode)]);
        // (MapLibre GL JS asks for the JSON file and the image of a sprite at the same time, and the URL of its error is
        // that of the one that fails first, #5975. This library reports the JSON file.)
        const sprite = origin + '/no-such-1921/sprite';
        const url = k => k === 'tile' ? ours[k].url.startsWith(origin) : k === 'sprite' ? ours[k].url === sprite + '.json' && [sprite + '.json', sprite + '.png'].includes(ml[k]?.url) : ours[k].url === ml[k]?.url;
        check(`[${mode}] compat: a request that fails with an HTTP status gives an AJAXError with status and url, for a style, TileJSON, sprite, tile and loadImage, as in MapLibre GL JS (#1921)`,
            ['style', 'tilejson', 'tile', 'sprite', 'loadImage'].every(k => ours[k]?.ajax && ours[k].status === ml[k]?.status && url(k) && ours[k].text === 'string'), JSON.stringify({ours, maplibre: ml}));
    }
    // A tile server that answers 500 for every tile: the map fires one `error` for each tile, as MapLibre GL JS 6.17
    // does, and the retries of this library add none (#2007). A vector and a raster source.
    {
        const hits = {};
        await page.route(/\/no-such-2007\//, r => { const u = new URL(r.request().url()); hits[u.searchParams.get('lib')] ??= new Set(); hits[u.searchParams.get('lib')].add(u.pathname); r.fulfill({status: 500, body: ''}); });
        const run = (lib, mode) => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const url = kind => location.origin + '/no-such-2007/' + kind + '/{z}/{x}/{y}?lib=' + lib + mode;
            const m = new mod.Map({container: el, style: {version: 8, sources: {v: {type: 'vector', tiles: [url('v')]}, r: {type: 'raster', tiles: [url('r')], tileSize: 256}},
                layers: [{id: 'r', type: 'raster', source: 'r'}, {id: 'v', type: 'fill', source: 'v', 'source-layer': 'x'}]}, ...lib === 'ml' ? {} : {renderer: mode}, center: [0, 0], zoom: 2});
            let errors = 0;
            m.on('error', () => errors++);
            await new Promise(r => setTimeout(r, 5000));
            m.remove(); el.remove();
            return errors;
        }, [lib, mode]);
        // (The two runs have a map of their own each, and they run at the same time.)
        const [ours, ml] = await Promise.all([run('ours', mode), run('ml', mode)]), tiles = hits['ours' + mode]?.size ?? 0, mlTiles = hits['ml' + mode]?.size ?? 0;
        check(`[${mode}] compat: a tile server that answers 500 gives one error event for each tile, as in MapLibre GL JS (#2007)`,
            tiles > 4 && ours === tiles && ml === mlTiles, JSON.stringify({ours, tiles, maplibre: ml, mlTiles}));
    }
    // After `setData`, the compat map and the source fire `sourcedata`/`data` with `sourceDataType: 'metadata'`
    // (`isSourceLoaded: true`) and then `'content'` (`isSourceLoaded: false`), as MapLibre GL JS 6.17 does. The event
    // on the source has no `sourceId`, and `sourcedataloading` has `isSourceLoaded: false` (#2005).
    {
        const run = (lib, mode) => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const point = x => ({type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [x, 0]}}]});
            const m = new mod.Map({container: el, style: {version: 8, sources: {g: {type: 'geojson', data: point(0)}}, layers: [{id: 'c', type: 'circle', source: 'g'}]}, ...lib === 'ml' ? {} : {renderer: mode}, center: [0, 0], zoom: 1});
            await new Promise(r => m.once('load', r));
            // (The first `idle` fires in the same call as `load`, so a `once('idle')` added after this `await` would wait for ever, in both libraries. A short wait lets the events of the first load end.)
            await new Promise(r => setTimeout(r, 500));
            const log = [];
            for (const t of ['sourcedataloading', 'sourcedata', 'data']) m.on(t, e => { if (e.sourceId === 'g' && !e.tile) log.push(['map', t, e.sourceDataType ?? null, e.isSourceLoaded]); });
            m.getSource('g').on('data', e => { if (!e.tile) log.push(['source', 'data', e.sourceDataType ?? null, 'sourceId' in e]); });
            m.getSource('g').setData(point(10));
            // (Waits for the event that it compares: `content` on the map's `data`.)
            await Promise.race([new Promise(r => m.on('data', e => { if (e.sourceDataType === 'content') r(); })), new Promise(r => setTimeout(r, 5000))]);
            m.remove(); el.remove();
            return log.filter(l => l[1] === 'sourcedataloading' || l[2]);
        }, [lib, mode]);
        // (The two runs have a map of their own each, and they run at the same time.)
        const [ours, ml] = await Promise.all([run('ours', mode), run('ml', mode)]);
        check(`[${mode}] compat: after setData, sourcedata fires with sourceDataType metadata and then content, on the map and on the source, as in MapLibre GL JS (#2005)`,
            ours.length === 7 && JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, maplibre: ml}));
    }
    // A GeoJSON source whose URL fails (404) is requested, and fires `error`, as often as in MapLibre GL JS 6.17: one time,
    // and not again after a paint change or a setStyle (with `diff`) that keeps the source. `diff: false` loads it again.
    // A second map with the same style object gets its own `error` (#809). MapLibre GL JS in WebKit requests the
    // source again more than 1 s after `diff: false`, so that step waits 4 s (#931).
    {
        await page.route(/\/no-such-809\//, r => { globalThis.asked809++; return r.fulfill({status: 404, body: ''}); });
        const run = (lib, mode) => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const style = colour => ({version: 8, sources: {bad: {type: 'geojson', data: location.origin + '/no-such-809/a.geojson'}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': colour}}, {id: 'c', type: 'circle', source: 'bad'}]});
            const first = style('#fff'), errors = [0, 0], maps = [];
            for (const i of [0, 1]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const m = new mod.Map({container: el, style: first, ...lib === 'ml' ? {} : {renderer: mode}, attributionControl: false, center: [0, 0], zoom: 1});
                m.on('error', () => errors[i]++);
                maps.push(m);
                await wait(1500);
            }
            const [m] = maps, out = {start: [await window.asked809(), ...errors]};
            const step = async (name, f) => { f(); await wait(name === 'noDiff' ? 4000 : 1000); out[name] = [await window.asked809(), ...errors]; };
            await step('paint', () => m.setPaintProperty('bg', 'background-color', '#eee'));
            await step('sameObject', () => m.setStyle(first));
            await step('newStyle', () => m.setStyle(style('#f00')));
            await step('noDiff', () => m.setStyle(style('#f00'), {diff: false}));
            for (const x of maps) { x.getContainer().remove(); x.remove(); }
            return out;
        }, [lib, mode]);
        if (!await page.evaluate(() => !!window.asked809)) await page.exposeFunction('asked809', () => globalThis.asked809);
        const once = async (lib, mode) => { globalThis.asked809 = 0; return run(lib, mode); };
        const ours = await once('ours', mode), ml = mode === 'main' ? await once('ml', mode) : {start: [2, 1, 1], paint: [2, 1, 1], sameObject: [2, 1, 1], newStyle: [2, 1, 1], noDiff: [3, 2, 1]};
        await page.unroute(/\/no-such-809\//);
        check(`[${mode}] compat: a GeoJSON source that fails is requested and fires error as in MapLibre GL JS after a paint change and setStyle (#809)`,
            JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, maplibre: ml}));
    }
    // A source with no "tiles" and no "url" gives an `error` to each map that uses the same style object, one time (#855).
    {
        const errors = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const style = {version: 8, sources: {none: {type: 'vector'}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, counts = [0, 0], maps = [];
            for (const i of [0, 1]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const m = new mod.Map({container: el, style, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1});
                m.on('error', e => { if (/^\[map-jr-gl\] E10063 /.test(e.error?.message)) counts[i]++; });
                maps.push(m);
                await new Promise(r => m.once('load', r));
            }
            maps[0].setPaintProperty('bg', 'background-color', '#eee');
            await wait(500);
            for (const m of maps) { m.getContainer().remove(); m.remove(); }
            return counts;
        }, mode);
        check(`[${mode}] compat: a source with no tiles and no url gives one error to each map that shares the style object (#855)`, JSON.stringify(errors) === '[1,1]', JSON.stringify(errors));
    }
    // A filter with ["zoom"] on a tile that is over-zoomed past the source's maxzoom sees the over-zoomed zoom, as in
    // MapLibre GL JS 6.17 (`overscaledZ`): at zoom 16 on a source that stops at 14, [">=", ["zoom"], 15] passes (#991).
    {
        const run = (lib, mode) => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-0.01, -0.01], [0.01, -0.01], [0.01, 0.01], [-0.01, 0.01], [-0.01, -0.01]]]}};
            const layer = (id, z) => ({id, type: 'fill', source: 'g', filter: ['>=', ['zoom'], z], paint: {'fill-color': '#f00'}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer: mode}, attributionControl: false, center: [0, 0], zoom: 16,
                style: {version: 8, sources: {g: {type: 'geojson', data: square, maxzoom: 14}}, layers: [layer('z15', 15), layer('z17', 17)]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            const out = {};
            for (const at of [16, 14.5]) {
                m.jumpTo({zoom: at});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 4000); });
                await wait(300);
                const found = await m.queryRenderedFeatures([100, 75]);
                out[at] = [...new Set([...found].map(f => f.layer.id))].sort().join() || 'none';
            }
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const ours = await run('ours', mode), ml = mode === 'main' ? await run('ml', mode) : {16: 'z15', 14.5: 'none'};
        check(`[${mode}] compat: a filter with ["zoom"] on an over-zoomed tile sees the over-zoomed zoom, as in MapLibre GL JS (#991)`,
            JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, maplibre: ml}));
    }
    // A layer with maxzoom 16 on a tile that was built over-zoomed at 16 shows in the first frame after a zoom-out to 15.5,
    // while the tile waits to be built again for the new zoom (#994). (The main renderer only: the canvas is read in the
    // frame itself, and `toBlob` would wait for the map to be idle.)
    if (mode === 'main') {
        const shown = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-0.01, -0.01], [0.01, -0.01], [0.01, 0.01], [-0.01, 0.01], [-0.01, -0.01]]]}};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            // (The layer "under" keeps the tile in use at zoom 16, so that it is built there.)
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 16, style: {version: 8, sources: {g: {type: 'geojson', data: square, maxzoom: 14}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'under', type: 'fill', source: 'g', paint: {'fill-color': '#00f'}}, {id: 'f', type: 'fill', source: 'g', maxzoom: 16, paint: {'fill-color': '#f00'}}]}});
            const pad = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
            const middle = () => { const c = m.getCanvas(); pad.drawImage(c, c.width / 2, c.height / 2, 1, 1, 0, 0, 1, 1); return [...pad.getImageData(0, 0, 1, 1).data].slice(0, 3).join(); };
            const at16 = await new Promise(r => { m.once('idle', () => r(middle())); setTimeout(() => r('no idle'), 8000); });
            const frame = new Promise(r => { m.once('render', () => r({zoom: m.getZoom(), px: middle()})); setTimeout(() => r('no frame'), 4000); });
            m.jumpTo({zoom: 15.5});
            const after = await frame;
            m.remove(); el.remove();
            return {at16, after};
        });
        check('[main] compat: a layer with maxzoom 16 shows in the first frame of a zoom-out from 16 to 15.5 on an over-zoomed tile (#994)',
            shown.at16 === '0,0,255' && shown.after.zoom === 15.5 && shown.after.px === '255,0,0', JSON.stringify(shown));
    }
    // The kept network result of a source: new data at the same URL stays after a change of the style, and two maps
    // that are given the same source object both load it.
    {
        const square = JSON.stringify({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}});
        let body = square;
        await page.route('**/test-kept.json', async r => { await new Promise(res => setTimeout(res, 150)); r.fulfill({contentType: 'application/json', body}); });
        // A request with "?slow" is answered late with the square, the others at once with no features. (A newer setData
        // aborts the older request, so that request may never arrive here.)
        await page.route('**/test-order.json*', async r => {
            const slow = r.request().url().endsWith('?slow');
            await new Promise(res => setTimeout(res, slow ? 900 : 20));
            r.fulfill({contentType: 'application/json', body: slow ? square : JSON.stringify({type: 'FeatureCollection', features: []})});
        });
        const kept = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const idle = m => new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 6000); });
            const count = m => Promise.race([m.queryRenderedFeatures({layers: ['fill']}).then(f => f.length), wait(4000).then(() => -1)]);
            const make = sources => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                return new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            };
            const a = window.keptMap = make({g: {type: 'geojson', data: '/test-kept.json'}});
            await new Promise(r => a.once('load', r));
            a.addLayer({id: 'fill', type: 'fill', source: 'g'});
            await idle(a);
            window.keptFirst = await count(a);
            // Two other maps get one source object.
            const shared = {type: 'geojson', data: '/test-kept.json'}, pair = [make({}), make({})];
            await Promise.all(pair.map(m => new Promise(r => m.once('load', r))));
            for (const m of pair) { m.addSource('g', shared); m.addLayer({id: 'fill', type: 'fill', source: 'g'}); }
            const idles = await Promise.all(pair.map(idle));
            const two = {idles, drawn: await Promise.all(pair.map(count))};
            for (const m of pair) { const el = m.getContainer(); m.remove(); el.remove(); }
            return two;
        }, mode);
        body = JSON.stringify({type: 'FeatureCollection', features: []});
        const after = await page.evaluate(async () => {
            const a = window.keptMap, wait = ms => new Promise(r => setTimeout(r, ms));
            const idle = () => new Promise(r => { a.once('idle', () => r(true)); setTimeout(() => r(false), 6000); });
            const count = () => Promise.race([a.queryRenderedFeatures({layers: ['fill']}).then(f => f.length), wait(4000).then(() => -1)]);
            a.getSource('g').setData('/test-kept.json');
            await wait(600); await idle();
            const fresh = await count();
            // A change of another layer and a zoom: the map must not go back to the data that it had first.
            a.setPaintProperty('bg', 'background-color', '#eee');
            a.jumpTo({zoom: 2.5});
            await wait(600); await idle();
            const later = await count();
            // Two calls of setData: the data of the later call stays, also when the earlier call is answered after it.
            a.getSource('g').setData('/test-order.json?slow');
            a.getSource('g').setData('/test-order.json');
            await wait(1800);
            const sameURL = await count();
            const none = {type: 'FeatureCollection', features: []};
            a.getSource('g').setData('/test-order.json?slow');
            a.getSource('g').setData(none);
            await wait(1800);
            const order = {sameURL, object: await count(), data: a.getSource('g').data === none};
            a.setPaintProperty('bg', 'background-color', '#ddd');
            await wait(600);
            order.afterStyle = await count();
            const el = a.getContainer(); a.remove(); el.remove();
            return {first: window.keptFirst, fresh, later, order};
        });
        await page.unroute('**/test-kept.json');
        await page.unroute('**/test-order.json*');
        check(`[${mode}] two setData calls: the later one stays when the earlier one is answered after it`,
            after.order.sameURL === 0 && after.order.object === 0 && after.order.data && after.order.afterStyle === 0, JSON.stringify(after.order));
        check(`[${mode}] setData with the same URL: the new data stays after a change of the style and a zoom`, after.first > 0 && after.fresh === 0 && after.later === 0, JSON.stringify(after));
        check(`[${mode}] two maps that are given one source object both load it`, kept.idles.every(Boolean) && kept.drawn.every(n => n > 0), JSON.stringify(kept));
    }
}
