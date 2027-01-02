// Checks that run one scenario with MapLibre GL JS (served at /ml/) and with the compat entry, and compare the results.
// test/interact.mjs runs them in each renderer (see docs/development.md).
import {check, origin} from './setup.mjs';
import {solidPNG} from '../png.mjs';

/**
 * Runs `scenario` (a function of the page that gets `{L, lib, ready, wait}`) with MapLibre GL JS and with the compat entry in the renderer
 * `mode`, and returns the two results. `ready(options)` makes a map of 400 x 300 pixels with a gray background and waits for its `load`.
 *
 * A scenario with many cases takes more than one `evaluate`, so that each of them ends in time on a loaded runner (#5816): with
 * `parts`, the scenario runs that many times, runs only the cases of `mine(cases)` each time, and returns an object. The result
 * has the entries of all runs, or what a run threw.
 */
const beside = async (page, mode, scenario, parts = 1) => {
    const out = {};
    for (const lib of ['ml', mode]) for (let part = 0; part < parts; part++) {
        const name = lib === 'ml' ? 'maplibre' : 'compat', got = await page.evaluate(async ([lib, code, part, parts]) => {
            const L = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') L.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const made = [], wait = ms => new Promise(r => setTimeout(r, ms));
            const ready = async (options = {}, early) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const m = new L.Map({container: el, ...lib !== 'ml' && {renderer: lib}, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}]}, ...options});
                made.push([m, el]);
                early?.(m); // (calls before the style is there)
                await new Promise((r, no) => { m.once('load', r); setTimeout(() => no(Error(`${lib}: the map did not load`)), 20000); });
                return m;
            };
            const mine = cases => Object.entries(cases).filter((_, i) => i % parts === part);
            try { return await (0, eval)(`(${code})`)({L, lib, ready, wait, mine}); }
            catch (e) { return `threw ${e.message}`; }
            finally { for (const [m, el] of made) { try { m.remove(); } catch {} el.remove(); } }
        }, [lib, String(scenario), part, parts]);
        out[name] = parts === 1 || typeof got === 'string' ? got : typeof out[name] === 'string' ? out[name] : {...out[name], ...got};
    }
    return out;
};

const same = (r, ok = true) => ok && JSON.stringify(r.maplibre) === JSON.stringify(r.compat);

export default async function besideMapLibre({page, mode}) {
    // #5800: on a turned or tilted flat map, a query of a rectangle gives the fills and lines that the rectangle touches, not those of the
    // box around its ground. The answer at once and the answer of the map agree.
    {
        const r = await beside(page, mode, async ({ready, wait, lib}) => {
            const squares = [], out = {};
            for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
                const x = i * 4, y = j * 4;
                squares.push({type: 'Feature', id: squares.length + 1, properties: {}, geometry: {type: 'Polygon', coordinates: [[[x - 1, y - 1], [x + 1, y - 1], [x + 1, y + 1], [x - 1, y + 1], [x - 1, y - 1]]]}});
            }
            const lines = {type: 'FeatureCollection', features: squares.filter((_, i) => !(i % 7)).map(f => ({...f, geometry: {type: 'LineString', coordinates: f.geometry.coordinates[0].slice(0, 3)}}))};
            const m = await ready({style: {version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: squares}}, l: {type: 'geojson', data: lines}}, layers: [
                {id: 'f', type: 'fill', source: 's'}, {id: 'moved', type: 'fill', source: 's', paint: {'fill-translate': [15, 0], 'fill-opacity': 0.3}},
                {id: 'w', type: 'line', source: 'l', paint: {'line-width': 20, 'line-offset': 10}}]}});
            const boxes = {all: [[0, 0], [400, 300]], part: [[150, 100], [250, 200]], top: [[50, 0], [200, 160]], thin: [[120, 40], [120, 260]], point: [130, 170]};
            for (const [bearing, pitch] of [[30, 0], [45, 60], [90, 80]]) {
                m.jumpTo({bearing, pitch});
                await new Promise(done => { m.once('idle', done); setTimeout(done, 20000); });
                for (const [name, box] of Object.entries(boxes)) {
                    const ids = found => ['f', 'moved', 'w'].map(id => [...new Set(found.filter(f => f.layer.id === id).map(f => f.id))].sort((a, b) => a - b).join()).join('/');
                    const answer = m.queryRenderedFeatures(box);
                    const drawn = ids(await answer);
                    out[`${bearing} ${pitch} ${name}`] = drawn;
                    // (The compat entry has some answers at once: they are the same.)
                    if (lib !== 'ml' && answer.length && ids(answer) !== drawn) out[`${bearing} ${pitch} ${name} at once`] = ids(answer);
                }
            }
            return out;
        });
        const wrong = typeof r.compat === 'string' || typeof r.maplibre === 'string' ? [r.compat, r.maplibre] : Object.keys({...r.maplibre, ...r.compat}).filter(k => r.maplibre[k] !== r.compat[k]).map(k => `${k}: ${r.compat[k]} (MapLibre GL JS ${r.maplibre[k]})`);
        check(`${mode}: a rectangle on a turned or tilted map finds the fills and lines that MapLibre GL JS finds (#5800)`, !wrong.length, wrong.slice(0, 6).join('; '));
    }
    // #5801: with 3D terrain, a point finds the fill that is drawn there, also near the bottom of the screen and when mountains are higher
    // than the camera, and a point in the sky finds nothing. The first views are compared with MapLibre GL JS, and each view with the picture.
    {
        const r = await beside(page, mode, async ({L, ready, lib}) => {
            const proto = 'valley' + lib, c = Object.assign(document.createElement('canvas'), {width: 64, height: 64}), g = c.getContext('2d'), out = {};
            L.addProtocol(proto, async p => {
                const [z, x, y] = p.url.split('://')[1].split('/').map(Number), img = g.createImageData(64, 64);
                for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
                    const lng = (x + (i + 0.5) / 64) / 2 ** z * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + (j + 0.5) / 64) / 2 ** z))) * 180 / Math.PI;
                    const v = Math.round(1500 - 900 * Math.cos(lng * 60) * Math.cos(lat * 60) + 32768), k = (j * 64 + i) * 4;
                    img.data[k] = v >> 8; img.data[k + 1] = v & 255; img.data[k + 3] = 255;
                }
                g.putImageData(img, 0, 0);
                return {data: await (await fetch(c.toDataURL())).arrayBuffer()};
            });
            const m = await ready({maxPitch: 85, zoom: 12.5, style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [proto + '://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 64, maxzoom: 11},
                s: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-5, -5], [5, -5], [5, 5], [-5, 5], [-5, -5]]]}}}, terrain: {source: 'dem'}, layers: [{id: 'f', type: 'fill', source: 's', paint: {'fill-color': '#f00'}}]}});
            const compared = [[1, 12.5, 30, 0], [3, 12.5, 60, 0], [3, 13, 60, 40], [1, 11, 80, 0]], others = [[3, 11, 80, 0], [3, 14.5, 60, 0], [3, 14.5, 80, 0], [1, 14.5, 80, 40]], wrong = [];
            for (const at of lib === 'ml' ? compared : [...compared, ...others]) {
                const [exaggeration, zoom, pitch, bearing] = at;
                m.setTerrain({source: 'dem', exaggeration});
                m.jumpTo({zoom, pitch, bearing});
                await new Promise(done => { m.once('idle', done); setTimeout(done, 20000); });
                const view = `exaggeration ${exaggeration}, zoom ${zoom}, pitch ${pitch}, bearing ${bearing}`, k = Object.assign(document.createElement('canvas'), {width: 400, height: 300}).getContext('2d', {willReadFrequently: true});
                await new Promise(done => { m.once('render', () => { k.drawImage(m.getCanvas(), 0, 0, 400, 300); done(); }); m.triggerRepaint(); });
                let found = '';
                for (const y of [10, 40, 100, 150, 200, 250, 280, 295]) for (const x of [5, 80, 200, 330, 394]) {
                    const hit = (await m.queryRenderedFeatures([x, y])).length > 0;
                    found += +hit;
                    // (Red is the fill, and the sky is empty. A point at the edge of a mountain or at the horizon is not compared with the picture.)
                    const drawn = [...k.getImageData(x - 3, y - 3, 7, 7).data].filter((_, i) => i % 4 === 0).map(v => v > 100);
                    if (lib !== 'ml' && drawn.every(v => v !== hit)) wrong.push(`${view}: ${x},${y} found ${hit}`);
                }
                if (compared.includes(at)) out[view] = found;
            }
            return lib === 'ml' ? out : {...out, wrong};
        });
        const {wrong, ...compat} = r.compat;
        check(`${mode}: 3D terrain: each point of the screen finds the fill that is drawn there, as in MapLibre GL JS (#5801)`, same({...r, compat}) && !wrong?.length && Object.keys(compat).length === 4, JSON.stringify(r));
    }
    // #5481: `animate: false` moves the camera during the call, whatever `duration` says, and each method takes it.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready(), out = {}, o = {animate: false, duration: 700};
            const calls = {
                easeTo: () => m.easeTo({center: [10, 5], zoom: 4, ...o}), flyTo: () => m.flyTo({center: [30, 0], zoom: 5, ...o}),
                fitBounds: () => m.fitBounds([[-10, -5], [20, 15]], o), linear: () => m.fitBounds([[-20, -5], [20, 15]], {...o, linear: true}),
                panTo: () => m.panTo([5, 5], o), panBy: () => m.panBy([50, 20], o), zoomTo: () => m.zoomTo(6, o), zoomIn: () => m.zoomIn(o), zoomOut: () => m.zoomOut(o),
                rotateTo: () => m.rotateTo(40, o), resetNorth: () => m.resetNorth(o), around: () => m.easeTo({zoom: 5, around: [6, 6], ...o}),
            };
            for (const name in calls) {
                let ended = 0;
                m.once('moveend', () => ended++);
                calls[name]();
                out[name] = [ended, m.isMoving(), ...[m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing()].map(v => +v.toFixed(3) + 0)];
                m.stop();
            }
            return out;
        });
        check(`[${mode}] maplibre-compat: animate: false moves the camera during the call, as in MapLibre GL JS (#5481)`, same(r, r.maplibre.flyTo?.[0] === 1), JSON.stringify(r));
    }

    // #5817: the answer at once of a tilted map finds the fills and lines at the point, also when the question has a circle layer.
    {
        const r = await beside(page, mode, async ({lib, ready, wait}) => {
            const area = {type: 'Feature', id: 2, properties: {}, geometry: {type: 'Polygon', coordinates: [[[5, 15], [15, 15], [15, 25], [5, 25], [5, 15]]]}};
            const spot = {type: 'Feature', id: 1, properties: {r: 20}, geometry: {type: 'Point', coordinates: [4, 20]}}, out = {};
            const only = type => ['==', ['geometry-type'], type], circle = (id, align, radius) => ({id, type: 'circle', source: 's', filter: only('Point'), paint: {'circle-radius': radius, 'circle-pitch-alignment': align}});
            const m = await ready({center: [4, 20], style: {version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: [spot, area]}}},
                layers: [circle('map', 'map', 20), circle('own', 'map', ['get', 'r']), {id: 'fill', type: 'fill', source: 's', filter: only('Polygon')}, {id: 'line', type: 'line', source: 's', filter: only('Polygon'), paint: {'line-width': 2}}, circle('viewport', 'viewport', 20)]}});
            for (const pitch of [30, 60]) {
                m.jumpTo({pitch, bearing: 25});
                for (let i = 0; i < 200 && !(m.areTilesLoaded() && [...m.queryRenderedFeatures(m.project([4, 20]), {layers: ['map']})].length); i++) await wait(50);
                await wait(200);
                // (The fill starts at 5°, about 11 pixels from the first place, and the third is in it.)
                for (const [place, lng] of Object.entries({beside: 4, near: 4.6, inside: 6})) for (const layers of [['map', 'fill', 'line'], ['fill', 'line', 'viewport'], ['fill', 'own'], ['fill', 'line']]) for (const pad of [0, 2]) {
                    const p = m.project([lng, 20]), asked = m.queryRenderedFeatures(pad ? [[p.x - pad, p.y - pad], [p.x + pad, p.y + pad]] : p, {layers});
                    const names = found => [...found].map(f => `${f.layer.id}${f.id}`).sort().join(' '), now = names(asked), all = lib === 'ml' ? now : names(await asked);
                    out[`${pitch} ${place} ${layers} ${pad}`] = now === all ? now : `at once: ${now}; awaited: ${all}`;
                }
            }
            return out;
        });
        const m = r.maplibre, differ = Object.keys(m).filter(k => m[k] !== r.compat[k]);
        check(`[${mode}] maplibre-compat: a query of a circle layer and a fill layer on a tilted map does not find a fill beside the point (#5817)`, same(r, m['60 beside map,fill,line 0'] === 'map1' && m['60 inside fill,line 0'] === 'fill2'), differ.length || typeof m === 'string' ? JSON.stringify(differ.length ? differ.map(k => [k, m[k], r.compat[k]]) : r) : `${Object.keys(m).length} queries`);
    }

    // #5482: the events of a move by the user have `originalEvent`, the way pages tell it from a move by code.
    {
        const r = await beside(page, mode, async ({L, ready, wait}) => {
            const m = await ready({pitch: 20}), c = m.getCanvas(), out = {};
            m.addControl(new L.NavigationControl());
            let seen = {};
            for (const type of ['movestart', 'move', 'moveend', 'zoomstart', 'zoom', 'zoomend', 'rotatestart', 'rotate', 'rotateend', 'pitchstart', 'pitch', 'pitchend']) m.on(type, e => (seen[type] ??= new Set()).add(e.originalEvent instanceof Event));
            const mouse = (type, x, y, o) => {
                const init = {clientX: x, clientY: y, bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, ...o};
                c.dispatchEvent(new PointerEvent(type.replace('mouse', 'pointer'), init)); c.dispatchEvent(new MouseEvent(type, init));
            };
            const drag = async o => {
                mouse('mousedown', 100, 200, {...o, buttons: o.button ? 2 : 1});
                for (let i = 1; i <= 6; i++) { mouse('mousemove', 100 + i * 10, 200 - i * 10, {...o, button: -1, buttons: o.button ? 2 : 1}); await wait(30); }
                await wait(200);
                mouse('mouseup', 160, 140, {...o, buttons: 0});
            };
            const key = k => c.dispatchEvent(new KeyboardEvent('keydown', {key: k, code: k, keyCode: {ArrowLeft: 37, '+': 187}[k], bubbles: true}));
            const click = name => m.getContainer().querySelector(`.maplibregl-ctrl-${name}`).click();
            const wheel = () => c.dispatchEvent(new WheelEvent('wheel', {deltaY: -100.006103515625, clientX: 200, clientY: 150, bubbles: true, cancelable: true}));
            const acts = {
                drag: () => drag({button: 0}), turn: () => drag({button: 2}), box: () => drag({button: 0, shiftKey: true}), wheel,
                doubleClick: () => c.dispatchEvent(new MouseEvent('dblclick', {clientX: 200, clientY: 150, bubbles: true, cancelable: true})),
                arrow: () => key('ArrowLeft'), plus: () => key('+'), zoomButton: () => click('zoom-in'), compass: () => click('compass'),
                easeTo: () => m.easeTo({zoom: 4, duration: 100}), jumpTo: () => m.jumpTo({zoom: 4}),
                // A camera call of the page from a listener of the user's input is a move by code.
                click: () => { m.once('dblclick', e => { e.preventDefault(); m.easeTo({zoom: 5, duration: 100}); }); acts.doubleClick(); },
            };
            let late = 0;
            for (const name in acts) {
                m.setMaxZoom(22); m.jumpTo({center: [0, 0], zoom: 3, bearing: 30, pitch: 20});
                await wait(100);
                seen = {};
                await acts[name]();
                // (The `moveend` of the act can come seconds late on a loaded runner (#5796). After two acts without one, a map gets less time, so that the run ends.)
                for (const end = Date.now() + (late < 2 ? 10000 : 2000); Date.now() < end && !(seen.moveend && !m.isMoving());) await wait(50);
                await wait(150);
                if (!seen.moveend) late++;
                out[name] = Object.fromEntries(Object.entries(seen).sort().map(([type, set]) => [type, [...set].join()]));
            }
            return out;
        });
        // (Which axes move is not compared here: only whether the events of an act have the field. An act of which MapLibre GL JS gives
        // no `moveend` is no reading of MapLibre GL JS (#5796): this library is judged by the list below, as in each other act.)
        const user = ['drag', 'turn', 'box', 'wheel', 'doubleClick', 'arrow', 'plus', 'zoomButton', 'compass'], code = ['easeTo', 'jumpTo', 'click'];
        const silent = lib => [...user, ...code].filter(name => !r[lib]?.[name]?.moveend);
        const bad = (lib, name) => [...new Set(Object.values(r[lib]?.[name] ?? {}))].join() !== String(user.includes(name));
        const wrong = names => names.filter(name => bad('compat', name) || (r.maplibre[name]?.moveend && bad('maplibre', name)));
        const [unread, mute, differ] = [silent('maplibre'), silent('compat'), wrong([...user, ...code])];
        check(`[${mode}] maplibre-compat: the events of a move by the user have originalEvent, and those of a move by code have none (#5482)${unread.length ? ` (MapLibre GL JS gave no moveend for: ${unread.join(', ')})` : ''}`,
            !mute.length && !differ.length, JSON.stringify({noMoveendHere: mute, wrongOriginalEvent: differ, ...r}));
    }

    // #5483: a side that `padding` leaves out keeps its value, in a jump, an ease and a flight.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready(), out = [], at = () => { const p = m.project(m.getCenter()), {top, right, bottom, left} = m.getPadding(); out.push([top, right, bottom, left, Math.round(p.x), Math.round(p.y)].join()); };
            const end = f => new Promise(r => { m.once('moveend', r); f(); });
            m.setPadding({left: 100}); at();
            m.jumpTo({padding: {top: 40}}); at();
            m.easeTo({padding: {right: 60}, duration: 0}); at();
            await end(() => m.easeTo({padding: {left: 20, bottom: 30}, duration: 50})); at();
            await end(() => m.flyTo({padding: {top: 0}, zoom: 4, duration: 50})); at();
            m.setPadding({top: 0, right: 0, bottom: 0, left: 0}); at();
            return out;
        });
        check(`[${mode}] maplibre-compat: a side that padding leaves out keeps its value, as in MapLibre GL JS (#5483)`, same(r, r.maplibre[1] === '40,0,0,100,250,170'), JSON.stringify(r));
        // In the main API the padding of the description is the whole padding, also on a map with plugins (a map of the compat entry).
        const whole = await page.evaluate(async renderer => {
            const {createMap} = await import('/dist/map-jr-gl.js'), {plugin} = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
            for (const plugins of [undefined, [plugin(() => {})]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
                const d = {style: {version: 8, sources: {}, layers: []}, renderer, plugins, padding: {left: 100}}, map = createMap(el, d);
                await new Promise(r => { const off = map.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); });
                map.update({...d, padding: {top: 40}});
                const p = map.project(map.state.get().view.center);
                out.push([Math.round(p.x), Math.round(p.y)].join());
                map.destroy(); el.remove();
            }
            return out;
        }, mode).catch(e => [e.message]);
        check(`[${mode}] main API: a new padding of the description replaces the old one, with and without plugins (#5483)`, whole.join('|') === '200,170|200,170', JSON.stringify(whole));
    }

    // #5484: a function that is added twice for a type is called once, also on a marker, and `off` removes what `on` and `once` added.
    {
        const r = await beside(page, mode, async ({L, ready}) => {
            const m = await ready(), marker = new L.Marker().setLngLat([0, 0]).addTo(m), out = {};
            for (const [name, target] of [['map', m], ['marker', marker]]) {
                let n = 0;
                const f = () => n++, calls = () => { n = 0; target.fire('own'); return n; };
                const first = target.on('own', f); target.on('own', f);
                const twice = calls(); target.off('own', f);
                const off = calls(); target.on('own', f); target.once('own', f);
                const both = [calls(), calls()]; target.once('own', f); target.off('own', f);
                const offBoth = calls(); target.once('own', f); target.once('own', f);
                const onceTwice = [calls(), calls()]; target.on('own', f); first.unsubscribe();
                out[name] = {twice, off, both, offBoth, onceTwice, unsubscribed: calls()};
            }
            // (For layers both stay, as there. MapLibre GL JS has a listener of its own for `click`, so `listens` tells nothing there.)
            const g = () => {};
            m.on('click', 'bg', g); m.on('click', 'bg', g); m.once('click', 'bg', g);
            out.layers = [0, 1, 2].map(() => { m.off('click', 'bg', g); return m.listens('click'); });
            return out;
        });
        const layers = String(r.compat.layers);
        delete r.maplibre.layers; delete r.compat.layers;
        check(`[${mode}] maplibre-compat: a listener that is added twice is called once, and off() removes also what once() added (#5484)`, same(r, r.maplibre.map?.twice === 1 && layers === 'true,true,false'), JSON.stringify(r));
    }

    // #5485: the page can change its object after `addLayer`, `addSource` and `setStyle`, and use it for the next layer.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready(), layer = {id: 'a', type: 'circle', source: 'p', paint: {'circle-radius': 3}, layout: {}}, source = {type: 'geojson', data: {type: 'FeatureCollection', features: []}};
            m.addSource('p', source); source.data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]}; m.addSource('q', source);
            for (const id of ['a', 'b', 'c']) { layer.id = id; layer.paint['circle-radius'] += 1; m.addLayer(layer); }
            const inline = {id: 'd', type: 'circle', source}; m.addLayer(inline); inline.id = 'e'; m.addLayer(inline);
            const out = [m.getLayersOrder(), ['a', 'b', 'c'].map(id => m.getPaintProperty(id, 'circle-radius')), m.getStyle().sources.p.data.features.length, typeof inline.source];
            const style = {version: 8, sources: {}, layers: [{id: 'x', type: 'background'}]}, loaded = new Promise(r => m.once('style.load', r));
            m.setStyle(style, {diff: false}); await loaded; style.layers[0].id = 'y'; style.layers.push({id: 'z', type: 'background'});
            return [...out, m.getLayersOrder()];
        });
        check(`[${mode}] maplibre-compat: addLayer, addSource and setStyle keep a copy, so the page can use its object again (#5485)`, same(r, r.maplibre[0]?.join() === 'bg,a,b,c,d,e'), JSON.stringify(r));
    }

    // #5486: new data from a URL that does not load gives one `error` event of the source, and the map keeps the old data and becomes idle.
    {
        const missing = `${origin}/no-such-file.geojson`;
        await page.route(missing, route => route.fulfill({status: 404, body: 'none', headers: {'access-control-allow-origin': '*'}}));
        const r = await beside(page, mode, async ({ready, wait}) => {
            const url = location.origin + '/no-such-file.geojson', m = await ready(), errors = [], rejected = [], onReject = e => { e.preventDefault(); rejected.push(String(e.reason)); };
            m.addSource('p', {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}});
            m.addLayer({id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}});
            await new Promise(r => m.once('idle', r));
            m.on('error', e => errors.push([e.sourceId, e.error.status, e.error instanceof Error]));
            addEventListener('unhandledrejection', onReject);
            m.getSource('p').setData(url);
            for (let i = 0; i < 80 && !errors.length; i++) await wait(50);
            for (let i = 0; i < 160 && !m.loaded(); i++) await wait(50);
            const out = [errors, m.loaded(), m.isSourceLoaded('p'), (await m.queryRenderedFeatures([200, 150], {layers: ['p']})).length];
            await wait(50);
            removeEventListener('unhandledrejection', onReject);
            return [...out, rejected];
        });
        check(`[${mode}] maplibre-compat: setData() with a URL that does not load fires one error and the map keeps its data (#5486)`, same(r, r.maplibre[0]?.[0]?.[1] === 404), JSON.stringify(r));
        // The main API: `data` with a URL. The error goes to `onError`.
        const main = await page.evaluate(async renderer => {
            const {createMap} = await import('/dist/map-jr-gl.js'), errors = [], rejected = [], onReject = e => { e.preventDefault(); rejected.push(String(e.reason)); };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            addEventListener('unhandledrejection', onReject);
            const d = {renderer, onError: e => errors.push(e.message ?? e.error?.message), style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'p', type: 'circle', source: 'p'}]}}, map = createMap(el, d);
            const idle = () => new Promise(r => { if (map.state.get().idle) return r(true); const off = map.state.subscribe(s => s.idle, v => { if (v) { off(); r(true); } }); setTimeout(() => { off(); r(false); }, 8000); });
            await idle();
            map.update({...d, data: {p: location.origin + '/no-such-file.geojson'}});
            for (let i = 0; i < 80 && !errors.length && !rejected.length; i++) await new Promise(r => setTimeout(r, 50));
            const idled = await idle();
            removeEventListener('unhandledrejection', onReject);
            map.destroy(); el.remove();
            return {errors, rejected, idled};
        }, mode).catch(e => ({errors: [e.message]}));
        check(`[${mode}] main API: a URL in data that does not load calls onError once, and the map becomes idle (#5486)`, main.errors.length === 1 && main.errors[0].includes('HTTP 404') && !main.rejected?.length && main.idled, JSON.stringify(main));
        await page.unroute(missing);
    }

    // #5745: a URL that fails leaves the source with the data that it had: while the first style still loads, right after `addSource`, with a change of
    // the style before the answer, and when the data before it is a URL that has not answered yet.
    {
        const answers = `${origin}/no-such-5745-*`, cors = {'access-control-allow-origin': '*'}, asked = {};
        await page.route(answers, async route => {
            const [, name, ms] = /5745-(\w+)-(\d+)/.exec(route.request().url());
            asked[name] = (asked[name] ?? 0) + 1;
            await new Promise(r => setTimeout(r, +ms));
            const features = Array.from({length: +name.slice(2) || 0}, () => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}));
            await route.fulfill(name.startsWith('bad') ? {status: 404, body: 'none', headers: cors} : {status: 200, contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features}), headers: cors}).catch(() => {}); // (the page aborts the request of an older call)
        });
        const r = await beside(page, mode, async ({ready, wait}) => {
            const url = name => `${location.origin}/no-such-5745-${name}`, one = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]};
            const layer = {id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}}, bg = {id: 'bg', type: 'background'}, out = {};
            const run = async (name, first, calls, how, more) => {
                const p = {type: 'geojson', data: first, ...more}, set = m => { for (const c of calls) m.getSource('p').setData(url(c)); };
                let loads = 0, failed = 0;
                const watch = m => { m.on('load', () => loads++); m.on('error', () => failed++); };
                let m;
                if (how === 'early') m = await ready({style: {version: 8, sources: {p, slow: {type: 'geojson', data: url('ok1-500')}}, layers: [bg, layer]}}, async m => { watch(m); while (!m.getSource('p')) await wait(5); set(m); });
                else {
                    m = await ready({}, watch); m.addSource('p', p); m.addLayer(layer);
                    if (how !== 'added') await new Promise(r => m.once('idle', r));
                    // (A listener of `error` sets a URL that fails too.)
                    if (how === 'fallback') m.once('error', () => m.getSource('p').setData(url('bad2-20')));
                    set(m);
                    // (The source is removed and added again while its requests are on the way: nothing of the source before is left.)
                    if (how === 'removed') { m.removeLayer('p'); m.removeSource('p'); m.addSource('p', {type: 'geojson', data: url(calls.at(-1))}); m.addLayer(layer); m.getSource('p').setData(url(calls.at(-1))); }
                    if (how === 'layer') m.addLayer({...layer, id: 'q'});
                }
                for (let i = 0; i < 200 && !failed; i++) await wait(50);
                for (let i = 0; i < 200 && !m.loaded(); i++) await wait(50);
                const count = async id => { const f = await m.queryRenderedFeatures([200, 150], {layers: [id]}); return f[0]?.properties.point_count ?? f.length; }, had = await count('p');
                // (A change of the style sends the data of the source again.)
                m.addLayer({...layer, id: 'z'});
                await new Promise(r => m.once('idle', r));
                out[name] = [had, await count('z'), loads, failed, m.loaded()];
            };
            const two = {type: 'FeatureCollection', features: [one.features[0], one.features[0]]};
            await run('early, object', one, ['bad-50'], 'early');
            await run('early, URL', url('ok1-200'), ['bad-20'], 'early');
            await run('early, cluster', two, ['bad-50'], 'early', {cluster: true});
            await run('added, object', one, ['bad-50'], 'added');
            await run('added, URL', url('ok1-200'), ['bad-20'], 'added');
            await run('loaded, new layer', one, ['bad-200'], 'layer');
            await run('loaded, the second fails', one, ['ok2-100', 'bad-20'], 'loaded');
            await run('loaded, the fallback fails too', one, ['bad1-20'], 'fallback');
            await run('removed and added again', one, ['ok3-2000', 'bad3-300'], 'removed');
            return out;
        });
        // (MapLibre GL JS clusters two points into one circle: `point_count`.)
        const want = {'early, object': 1, 'early, URL': 1, 'early, cluster': 2, 'added, object': 1, 'added, URL': 1, 'loaded, new layer': 1, 'loaded, the second fails': 2, 'loaded, the fallback fails too': 1, 'removed and added again': 0};
        // (Each URL that fails is one error and one request: `bad1` is asked once by each library.)
        const ok = out => Object.entries(want).every(([name, n]) => String(out?.[name]) === String([n, n, 1, name === 'loaded, the fallback fails too' ? 2 : 1, true])) && asked.bad1 === 2;
        // (Only the data: the first `idle` of MapLibre GL JS after `addLayer` can come before the new layer has its tiles.)
        const reference = Object.entries(want).every(([name, n]) => r.maplibre?.[name]?.[0] === n);
        check(`[${mode}] maplibre-compat: setData() with a URL that fails leaves the source with its data, before and after load (#5745)`, ok(r.compat) && reference, JSON.stringify({...r, asked}));
        // The main API: `data` changes to a URL that fails before the style has loaded, together with a new layer.
        const main = await page.evaluate(async renderer => {
            const {createMap} = await import('/dist/map-jr-gl.js'), errors = [], el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            const url = name => `${location.origin}/no-such-5745-${name}`, p = {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}};
            const layer = {id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}}, style = {version: 8, sources: {p, slow: {type: 'geojson', data: url('ok1-500')}}, layers: [layer]};
            const d = {renderer, initialView: {center: [0, 0], zoom: 3}, onError: e => errors.push(e.message ?? e.error?.message), style}, map = createMap(el, d);
            const settled = async n => { for (let i = 0; i < 200 && !(errors.length >= n && map.state.get().idle); i++) await new Promise(r => setTimeout(r, 50)); return (await map.queryFeatures({x: 200, y: 150}, {layers: ['p']})).length; };
            await new Promise(r => setTimeout(r, 50));
            map.update({...d, data: {p: url('bad-50')}});
            const early = await settled(1);
            map.update({...d, data: {p: url('bad-60')}, style: {...style, layers: [layer, {...layer, id: 'q'}]}});
            const late = await settled(2), idle = map.state.get().idle;
            map.destroy(); el.remove();
            return {early, late, idle, errors};
        }, mode).catch(e => ({errors: [e.message]}));
        check(`[${mode}] main API: a URL in data that fails leaves the source with its data, before and after load (#5745)`, main.early === 1 && main.late === 1 && main.idle && main.errors.every(e => e.includes('HTTP 404')), JSON.stringify(main));
        await page.unroute(answers);
    }

    // #5763: the queries and the cluster methods read the data that the map has for a URL: no second request, also from a server that forbids the cache.
    {
        const answers = `${origin}/no-such-kept-*`, asked = {};
        // (A URL: `<library><case><letter>-<ms>`. `x` answers 404. `B` has five points and the others three. A second answer of a URL has other names.)
        await page.route(answers, async route => {
            const [, name, ms] = /kept-(\w+)-(\d+)/.exec(route.request().url());
            const nth = asked[name] = (asked[name] ?? 0) + 1;
            await new Promise(r => setTimeout(r, +ms));
            const features = Array.from({length: name.includes('B') ? 5 : 3}, (_, i) => ({type: 'Feature', id: i + 1, properties: {name: `${name.replace(/^(ml|our)/, '')}-${nth}-${i}`}, geometry: {type: 'Point', coordinates: [i * 0.01, 0]}}));
            const headers = {'access-control-allow-origin': '*', 'cache-control': 'no-store'};
            await route.fulfill(name.includes('x') ? {status: 404, body: 'none', headers} : {status: 200, contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features}), headers}).catch(() => {});
        });
        const r = await beside(page, mode, async ({lib, ready, wait}) => {
            const url = name => `${location.origin}/no-such-kept-${lib === 'ml' ? 'ml' : 'our'}${name}`;
            const source = name => ({type: 'geojson', data: url(name), cluster: true, clusterRadius: 100});
            const layer = {id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}}, out = {};
            // (MapLibre GL JS asks for no frame after the error of a source, and fires `load` only in a frame: with none pending,
            // `load` does not come, #5898. The map of this library has to fire it by itself.)
            const make = name => ready({zoom: 2, style: {version: 8, sources: {p: source(name)}, layers: [layer]}}, m => { m.on('error', () => { if (lib === 'ml') m.triggerRepaint(); }); });
            const settle = async m => { for (let i = 0; i < 100 && !(m.loaded() && m.areTilesLoaded()); i++) await wait(50); await wait(300); };
            const names = found => [...new Set(found.map(f => f.properties.cluster ? `cluster${f.properties.point_count}` : f.properties.name))].sort().join();
            const or = async fn => { try { return await fn(); } catch { return 'rejects'; } };
            const ask = async m => {
                // (A first question loads the code for queries.)
                m.querySourceFeatures('p'); await wait(200);
                const now = names([...m.querySourceFeatures('p')]), found = await m.querySourceFeatures('p');
                const s = m.getSource('p'), id = found.find(f => f.properties.cluster)?.properties.cluster_id ?? 1;
                return [now, names(found), names([...m.queryRenderedFeatures()]), await or(async () => names(await s.getClusterLeaves(id, 10, 0))),
                    await or(async () => (await s.getClusterChildren(id)).length), await or(() => s.getClusterExpansionZoom(id))];
            };
            const set = async (m, name) => { m.getSource('p').setData(url(name)); await wait(100); await settle(m); };
            const run = async (name, data, steps) => { const m = await make(data); await settle(m); await steps?.(m); await settle(m); out[name] = await ask(m); return m; };
            await run('style', 'A1-0');
            await run('setData', 'A2-0', m => set(m, 'B2-0'));
            await run('failed after good', 'A3-0', async m => { await set(m, 'B3-0'); await set(m, 'x3-0'); });
            await run('failed first', 'x4-0');
            await run('failed first, then setData fails', 'x5-0', m => set(m, 'x5b-0'));
            await run('failed first, then setData', 'x6-0', m => set(m, 'B6-0'));
            await run('updateData', 'A7-0', m => m.getSource('p').updateData({add: [{type: 'Feature', id: 9, properties: {name: 'added'}, geometry: {type: 'Point', coordinates: [0, 0.01]}}]}));
            await run('one of two maps', 'A8-0');
            await run('two of two maps', 'A8-0');
            await run('removed and added', 'A9-0', m => { m.removeLayer('p'); m.removeSource('p'); m.addSource('p', source('A9-0')); m.addLayer(layer); });
            // (The clusters of the first answer are built, and the same URL then gives other names.)
            await run('the same URL again', 'A11-0', async m => { await ask(m); await set(m, 'A11-0'); });
            // (The answer of the new URL comes after the questions.)
            const m = await run('before a slow setData', 'A10-0');
            m.getSource('p').setData(url('B10-20000'));
            await wait(100);
            out['while setData loads'] = await ask(m);
            return out;
        });
        const requests = lib => JSON.stringify(Object.entries(asked).filter(([name]) => name.startsWith(lib)).map(([name, n]) => [name.slice(lib.length), n]).sort());
        const off = Object.keys(r.maplibre ?? {}).filter(k => JSON.stringify(r.maplibre[k]) !== JSON.stringify(r.compat[k]));
        check(`[${mode}] maplibre-compat: querySourceFeatures() and the cluster methods read the data that the map has for a URL, as MapLibre GL JS does, with no second request (#5763)`,
            Object.keys(r.maplibre ?? {}).length === 13 && !off.length && requests('our') === requests('ml') && asked.ourA1 === 1 && asked.ourB2 === 1, JSON.stringify({off: off.map(k => [k, r.maplibre[k], r.compat[k]]), r: typeof r.compat === 'string' ? r : undefined, ml: requests('ml'), our: requests('our')}));
        const main = await page.evaluate(async renderer => {
            const {createMap} = await import('/dist/map-jr-gl.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            const url = name => `${location.origin}/no-such-kept-${name}`, wait = ms => new Promise(r => setTimeout(r, ms));
            const d = {renderer, initialView: {center: [0, 0], zoom: 2}, onError: () => {}, style: {version: 8, sources: {p: {type: 'geojson', data: url('mainA-0'), cluster: true, clusterRadius: 100}}, layers: [{id: 'p', type: 'circle', source: 'p'}]}};
            const map = createMap(el, d);
            const ask = async () => {
                await wait(300);
                for (let i = 0; i < 100 && !map.state.get().idle; i++) await wait(50);
                const [f] = await map.queryFeatures({x: 200, y: 150});
                return (await map.clusterLeaves('p', f.properties.cluster_id)).map(f => f.properties.name).join();
            };
            const style = await ask();
            map.update({...d, data: {p: url('mainx-0')}});
            const failed = await ask();
            map.destroy(); el.remove();
            return [style, failed];
        }, mode).catch(e => [e.message]);
        check(`[${mode}] main API: clusterLeaves() reads the data of a URL with no second request, also after a URL that failed (#5763)`,
            main.join() === [1, 2].map(() => 'mainA-1-0,mainA-1-1,mainA-1-2').join() && asked.mainA === 1 && asked.mainx === 1, JSON.stringify({main, asked}));
        await page.unroute(answers);
    }

    // #5851: getData() and getBounds() wait for the request that the map makes for a URL, and make none of their own.
    {
        const answers = `${origin}/no-such-given-*`, asked = {};
        // (A URL: `<library><case><letter>-<ms>`. `x` answers 404. The points of `B` are farther east. A second answer of a URL has another name.
        // The answers that a call must come before are slow, for a loaded runner.)
        await page.route(answers, async route => {
            const [, name, ms] = /given-(\w+)-(\d+)/.exec(route.request().url());
            const nth = asked[name] = (asked[name] ?? 0) + 1;
            await new Promise(r => setTimeout(r, +ms));
            const feature = {type: 'Feature', id: 1, properties: {name: `${name.replace(/^(ml|our)/, '')}-${nth}`}, geometry: {type: 'LineString', coordinates: [[0, 0], [name.includes('B') ? 20 : 10, 5]]}};
            const headers = {'access-control-allow-origin': '*', 'cache-control': 'no-store'};
            await route.fulfill(name.includes('x') ? {status: 404, body: 'none', headers} : {status: 200, contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: [feature]}), headers}).catch(() => {});
        });
        const r = await beside(page, mode, async ({lib, ready, wait}) => {
            const url = name => `${location.origin}/no-such-given-${lib === 'ml' ? 'ml' : 'our'}${name}`, out = {};
            const point = (id, x) => ({type: 'Feature', id, properties: {name: `p${id}`}, geometry: {type: 'Point', coordinates: [x, 0]}});
            const source = data => ({type: 'geojson', data}), layer = {id: 'p', type: 'line', source: 'p'};
            // (`waits`: no answer in 20 s, the time that a map can take to load. MapLibre GL JS waits for ever after a URL that failed, so only the compat entry has such cases.)
            const settled = p => Promise.race([p, wait(20000).then(() => 'waits')]).catch(e => e.status ?? e.name);
            const ask = s => settled(Promise.all([s.getData().then(d => d.features.map(f => f.properties.name).join()), s.getBounds().then(b => b.toArray().join())]).then(a => a.join(' ')));
            const run = async (name, data, steps) => {
                let early;
                const m = await ready({style: {version: 8, sources: {p: source(data)}, layers: [layer]}}, m => { m.on('error', () => {}); early = (async () => { while (!m.getSource('p')) await wait(5); return steps(m.getSource('p'), m); })(); });
                out[name] = await early;
                m.remove();
            };
            const loaded = async m => { for (let i = 0; i < 200 && !m.isSourceLoaded('p'); i++) await wait(50); };
            const old = {type: 'FeatureCollection', features: [point(1, 1), point(2, 2)]};
            const cases = {
                'while the URL loads': [url('A1-300'), async s => { const first = ask(s); await wait(100); return [await first, await ask(s)]; }],
                'after it loaded': [url('A2-0'), async (s, m) => { await loaded(m); return [await ask(s), await ask(s)]; }],
                'while setData() loads': [old, s => { s.setData(url('A3-300')); return ask(s); }],
                'setData() with another URL': [url('A4-1500'), async s => { const first = ask(s); await wait(100); s.setData(url('B4-400')); return [await ask(s), await first]; }],
                'two calls of setData()': [old, async s => { s.setData(url('A5-1500')); const first = ask(s); await wait(100); s.setData(url('B5-400')); return [await first, await ask(s)]; }],
                'then an object': [url('A6-1500'), async s => { const first = ask(s); await wait(100); s.setData(old); return first; }],
                'updateData() after the call': [url('A7-300'), async s => { const first = ask(s); s.updateData({add: [point(9, 30)]}); return first; }],
                'updateData() before the call': [url('A8-300'), async s => { s.updateData({add: [point(9, 30)]}); await wait(50); return ask(s); }],
                'in the task of addSource()': [old, (s, m) => { m.addSource('q', source(url('A9-100'))); return ask(m.getSource('q')); }],
            };
            if (lib !== 'ml') Object.assign(cases, {
                'failed': [url('x20-100'), async (s, m) => { const first = ask(s); await loaded(m); await wait(300); return [await first, await ask(s), await ask(s)]; }],
                'setData() fails': [old, async s => { const done = s.setData(url('x21-200')), first = ask(s); await done; return [await first, await ask(s)]; }],
                'failed, then setData() during the wait': [url('x22-1500'), async s => { const first = ask(s); await wait(100); s.setData(url('B22-500')); return first; }],
                'removed source': [url('A23-1500'), async (s, m) => { const first = ask(s); await wait(100); m.removeLayer('p'); m.removeSource('p'); return first; }],
                'removed source of setData()': [old, async (s, m) => { s.setData(url('A24-1500')); const first = ask(s); await wait(100); m.removeLayer('p'); m.removeSource('p'); return first; }],
                'removed and added': [url('A25-1500'), async (s, m) => { const first = ask(s); await wait(100); m.removeLayer('p'); m.removeSource('p'); m.addSource('p', source(url('B25-300'))); return first; }],
                'two maps': [old, async (s, m) => {
                    const other = await ready(), both = [m, other].map(x => { x.addSource('q', source(url('A29-4000'))); return ask(x.getSource('q')); });
                    await wait(100);
                    other.remove();
                    return Promise.all(both);
                }],
                'the same URL again': [old, async s => { s.setData(url('A26-1500')); const first = ask(s); await wait(100); s.setData(url('A26-1500')); return first; }],
            });
            // (Five maps at a time: a browser has 16 WebGL contexts.)
            for (const all = Object.entries(cases); all.length;) await Promise.all(all.splice(0, 5).map(([name, [data, steps]]) => run(name, data, steps)));
            // (The first call comes from a listener, before the style has asked for the URL.)
            let first;
            await ready({style: {version: 8, sources: {p: source(url('A10-100'))}, layers: [layer]}}, m => m.on('sourcedataloading', () => { first ??= ask(m.getSource('p')); }));
            out['in a listener of sourcedataloading'] = await first;
            const remove = async (name, set) => {
                const m = await ready({style: {version: 8, sources: {p: source(old)}, layers: [layer]}});
                if (set) m.getSource('p').setData(url(name)); else m.addSource('q', source(url(name)));
                const first = ask(m.getSource(set ? 'p' : 'q'));
                await wait(100);
                m.remove();
                out[set ? 'removed map of setData()' : 'removed map'] = await first;
            };
            if (lib !== 'ml') await Promise.all([remove('A27-4000'), remove('A28-4000', true)]);
            return out;
        });
        const a = name => `${name}-1 0,0,10,5`, b = name => `${name}-1 0,0,20,5`, kept = 'p1,p2 1,0,2,0', {maplibre: ml, compat: our} = r;
        // (MapLibre GL JS draws the diff of an `updateData()` before the call in a second step, and gives the data without it.)
        const diff = 'updateData() before the call', off = Object.keys(ml).filter(k => k !== diff && JSON.stringify(ml[k]) !== JSON.stringify(our[k]));
        // (Two requests: the same URL again, and one for each of the two maps. MapLibre GL JS can leave out the request of a URL that is replaced early.)
        const twice = Object.entries(asked).filter(([name, n]) => n !== (/^ourA2[69]/.test(name) ? 2 : 1));
        check(`[${mode}] maplibre-compat: getData() and getBounds() wait for the request of a GeoJSON URL and give the newest data, as MapLibre GL JS does, with no second request (#5851)`,
            Object.keys(ml).length === 10 && !off.length && ml[diff] === a('A8') && our[diff] === 'A8-1,p9 0,0,30,5' && !twice.length, JSON.stringify({off: off.map(k => [k, ml[k], our[k]]), diff: [ml[diff], our[diff]], twice}));
        const want = {
            'failed': [404, 404, 404], 'setData() fails': [kept, kept], 'failed, then setData() during the wait': b('B22'),
            'removed source': a('A23'), 'removed source of setData()': a('A24'), 'removed and added': b('B25'),
            'two maps': [a('A29'), 'AbortError'], 'the same URL again': 'A26-2 0,0,10,5', 'removed map': 'AbortError', 'removed map of setData()': kept,
        };
        const wrong = Object.keys(want).filter(k => JSON.stringify(our[k]) !== JSON.stringify(want[k]));
        check(`[${mode}] maplibre-compat: getData() and getBounds() settle after a URL that failed and when the source or the map is removed, with no second request (#5851)`, !wrong.length && !twice.length, JSON.stringify({wrong: wrong.map(k => [k, our[k]]), twice}));
        // The main API: two maps with one source object share the request, and one of them is removed while it runs.
        const main = await page.evaluate(async renderer => {
            const {createMap} = await import('/dist/map-jr-gl.js'), {custom} = await import('/dist/controls.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const style = {version: 8, sources: {}, layers: []}, sources = {p: {type: 'geojson', data: `${location.origin}/no-such-given-mainA-1000`}}, layers = [{id: 'p', type: 'line', source: 'p'}];
            const both = [0, 1].map(() => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'})), made = {el};
                made.map = createMap(el, {renderer, style, sources, layers, initialView: {center: [0, 0], zoom: 3}, onError: () => {}, controls: [custom({key: 'c', onAdd(m) { made.m = m; return document.createElement('div'); }, onRemove() {}})]});
                return made;
            });
            const asked = both.map(async ({m}, i) => {
                while (!m.getSource('p')) await wait(5);
                const answer = m.getSource('p').getData();
                await wait(100);
                if (i) both[i].map.destroy();
                return (await answer).features[0].properties.name;
            });
            const names = await Promise.all(asked.map(p => Promise.race([p, wait(20000).then(() => 'waits')]).catch(e => e.name)));
            both[0].map.destroy();
            for (const {el} of both) el.remove();
            return names.join();
        }, mode).catch(e => e.message);
        check(`[${mode}] main API: getData() on two maps with one source object uses the one request, also when one map is removed (#5851)`, main === 'mainA-1,mainA-1' && asked.mainA === 1, JSON.stringify({main, asked: asked.mainA}));
        await page.unroute(answers);
    }

    // updateData() on a source whose data is a URL. A URL answers one time and then with 404, so that a second request for it shows.
    {
        const answers = `${origin}/no-such-diff-*`, asked = {};
        await page.route(answers, async route => {
            const [, name, count, ms] = /diff-(\w+?)(\d)-(\d+)/.exec(route.request().url()), again = asked[name];
            const gone = name.startsWith('late') ? !again : again || count === '0'; // (`late…` answers 404 first, and then its features)
            asked[name] = (again ?? 0) + 1;
            await new Promise(r => setTimeout(r, +ms));
            const features = Array.from({length: +count}, (_, i) => ({type: 'Feature', id: i + 1, properties: {name: `url${i + 1}`}, geometry: {type: 'Point', coordinates: [0, 0]}}));
            const cors = {'access-control-allow-origin': '*'};
            await route.fulfill(gone ? {status: 404, body: 'none', headers: cors} : {status: 200, contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features}), headers: cors}).catch(() => {}); // (the page aborts the request of an older call)
        });
        // Runs each case `[first data, calls, the names drawn at the end, options]` and gives the names and the number of errors.
        const diffs = cases => beside(page, mode, `async ({lib, ready, wait}) => {
            const cases = (${cases})({
                url: name => location.origin + '/no-such-diff-' + (lib === 'ml' ? 'ml' : 'our') + name, wait,
                dot: (id, name = 'new' + id) => ({type: 'Feature', id, properties: {name}, geometry: {type: 'Point', coordinates: [0, 0]}}),
                all: (...features) => ({type: 'FeatureCollection', features}),
            }), layer = {id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}}, out = {};
            for (const [name, [data, calls, want, {early, ...more} = {}]] of Object.entries(cases)) {
                let errors = 0, ran;
                const start = async m => { while (!m.getSource('p')) await wait(5); await calls(m.getSource('p'), m); };
                const m = await ready({style: {version: 8, sources: {p: {type: 'geojson', data, ...more}}, layers: [layer]}}, m => { m.on('error', () => errors++); if (early) ran = start(m); });
                await (ran ?? start(m));
                let drawn;
                for (let i = 0; i < 100 && drawn !== want; i++) { await wait(50); drawn = (await m.queryRenderedFeatures([200, 150], {layers: ['p']})).map(f => f.properties.point_count ?? f.properties.name).sort().join(); }
                out[name] = [drawn, errors];
                if (drawn !== want) out[name].push('not ' + want);
                m.remove();
            }
            return out;
        }`);
        const once = r => JSON.stringify({...r, asked}), single = () => Object.values(asked).every(n => n === 1);

        // #5762: after a URL that failed, the diff applies to the data that the source still has.
        const failed = await diffs(({url, wait, dot, all}) => {
            const old = all(dot(1, 'old1'), dot(2, 'old2'));
            return {
                failed: [old, async s => { await s.setData(url('A0-20')); await s.updateData({add: [dot(8)], remove: [1]}); await s.updateData({add: [dot(9)]}); }, 'new8,new9,old2'],
                cluster: [old, async s => { await s.setData(url('B0-20')); await s.updateData({add: [dot(9)]}); }, '3', {cluster: true}],
                loaded: [url('C2-20'), async s => { await s.updateData({add: [dot(9)]}); }, 'new9,url1,url2'],
            };
        });
        check(`[${mode}] maplibre-compat: updateData() after a setData() with a URL that failed changes the data that the source has, with no second request (#5762)`,
            same(failed, failed.maplibre.failed?.join() === 'new8,new9,old2,1') && single(), once(failed));
        // #5766: diffs that come while a URL loads are drawn with its data, or with the data from before when it fails.
        const during = await diffs(({url, wait, dot, all}) => {
            const old = all(dot(1, 'old1'), dot(2, 'old2')), nine = {add: [dot(9)]};
            return {
                several: [old, async s => { s.setData(url('D2-200')); s.updateData(nine); await wait(50); s.updateData({remove: [1]}); await s.updateData({update: [{id: 9, addOrUpdateProperties: [{key: 'name', value: 'changed'}]}]}); }, 'changed,url2'],
                removeAll: [old, async s => { s.setData(url('E2-200')); await s.updateData({removeAll: true, ...nine}); }, 'new9'],
                'a second URL': [old, async s => { s.setData(url('F2-200')); s.updateData(nine); await wait(50); s.setData(url('G3-200')); await s.updateData({add: [dot(8)]}); }, 'new8,url1,url2,url3'],
                'then an object': [old, async s => { s.setData(url('H2-200')); s.updateData(nine); await wait(50); s.setData(all(dot(5))); await s.updateData({add: [dot(8)]}); }, 'new5,new8'],
                cluster: [old, async s => { s.setData(url('I2-200')); await s.updateData(nine); }, '3', {cluster: true}],
                fails: [old, async s => { s.setData(url('J0-200')); await s.updateData(nine); }, 'new9,old1,old2'],
                'the first URL': [url('K2-300'), s => s.updateData(nine), 'new9,url1,url2', {early: true}],
            };
        });
        check(`[${mode}] maplibre-compat: updateData() during a setData() with a URL is drawn with the data of the URL, with no second request (#5766)`,
            same(during, during.maplibre.several?.join() === 'changed,url2,0') && single(), once(during));
        // The call comes in the same task as the one that makes the source, so the style has not asked for the URL yet.
        const sameTask = await diffs(({url, dot, all}) => {
            const old = all(dot(1, 'old1'), dot(2, 'old2')), nine = {add: [dot(9)]};
            const source = data => ({type: 'geojson', data}), layer = {id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}};
            const added = (name, listen) => async (s, m) => {
                m.removeLayer('p'); m.removeSource('p');
                let done;
                const update = () => done ??= m.getSource('p').updateData(nine);
                if (listen) m.on('sourcedataloading', e => { if (e.sourceId === 'p' && m.getSource('p')) update(); });
                m.addSource('p', source(url(name))); m.addLayer(layer);
                await update();
            };
            return {
                addSource: [old, added('N2-100'), 'new9,url1,url2'],
                'a listener of addSource': [old, added('O2-100', true), 'new9,url1,url2'],
                setStyle: [old, async (s, m) => { m.setStyle({version: 8, sources: {p: source(url('P2-100'))}, layers: [layer]}); await m.getSource('p').updateData(nine); }, 'new9,url1,url2'],
            };
        });
        check(`[${mode}] maplibre-compat: updateData() in the task of addSource() or setStyle() uses the request of the style (#5766)`,
            same(sameTask, sameTask.maplibre.addSource?.join() === 'new9,url1,url2,0') && single(), once(sameTask));
        // The engine starts again during the request: after a lost context, or in a worker for the first custom layer.
        // (Where no worker can draw, the map of the worker renderer is on the main thread too, and a custom layer starts nothing: #5819.)
        // (The last one has no updateData(): when its URL fails, the source keeps the data that it had, #5767.)
        const restarted = await page.evaluate(async renderer => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms)), out = [];
            const dot = id => ({type: 'Feature', id, properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}});
            for (const [url, want, nine = true] of [['L2', '1,2,9'], ['M0', '5,9'], ['N0', '5', false]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
                const m = new Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {p: {type: 'geojson', data: dot(5)}}, layers: [{id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}}]}});
                let errors = 0, drawn;
                m.on('error', () => errors++);
                await new Promise(r => m.once('idle', r));
                const before = m.getCanvas();
                m.getSource('p').setData(`${location.origin}/no-such-diff-again${url}-600`);
                // (Without updateData(), the case waits for the failure, so that the data is read after it.)
                const done = nine ? m.getSource('p').updateData({add: [dot(9)]}) : new Promise(r => m.once('error', r));
                if (m.renderer === 'main') before.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); else m.addLayer({id: 'c', type: 'custom', render() {}});
                await done;
                for (let i = 0; i < 200 && (drawn !== want || m.getCanvas() === before); i++) { await wait(50); drawn = (await m.queryRenderedFeatures([200, 150], {layers: ['p']})).map(f => f.id).sort().join(); }
                out.push([drawn, errors, m.getCanvas() !== before].join());
                m.remove(); el.remove();
            }
            return out;
        }, mode).catch(e => [e.message]);
        check(`[${mode}] maplibre-compat: updateData() during a setData() with a URL is drawn when the engine starts again before the answer, and the old data stays when the URL fails (#5766, #5767)`,
            restarted.join(' ') === '1,2,9,0,true 5,9,1,true 5,1,true' && single(), JSON.stringify({restarted, asked}));
        // The main API: a source that a control of custom() gets, on two maps with the same calls and other diffs.
        const main = await page.evaluate(async renderer => {
            const {createMap} = await import('/dist/map-jr-gl.js'), {custom} = await import('/dist/controls.js');
            const dot = id => ({type: 'Feature', id, properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}});
            return Promise.all([7, 8].map(async id => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'})), errors = [];
                let m;
                const map = createMap(el, {renderer, initialView: {center: [0, 0], zoom: 3}, onError: e => errors.push(e.message), controls: [custom({key: 'c', onAdd(given) { m = given; return document.createElement('div'); }, onRemove() {}})],
                    style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}}]}});
                await map.once('idle');
                m.getSource('p').setData(`${location.origin}/no-such-diff-main${id === 7 ? "A" : "B"}2-200`);
                await m.getSource('p').updateData({add: [dot(id)]});
                let drawn;
                for (let i = 0; i < 100 && drawn !== `1,2,${id}`; i++) { await new Promise(r => setTimeout(r, 50)); drawn = (await map.queryFeatures({x: 200, y: 150}, {layers: ['p']})).map(f => f.id).sort().join(); }
                map.destroy(); el.remove();
                return [drawn, ...errors].join();
            }));
        }, mode).catch(e => [e.message]);
        check(`[${mode}] main API: updateData() during a setData() with a URL is drawn with the data of the URL, on two maps (#5766)`, main.join(' ') === '1,2,7 1,2,8' && single(), JSON.stringify({main, asked}));
        // A first URL that failed is asked for again when the engine starts again.
        const again = await page.evaluate(async renderer => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            const m = new Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {p: {type: 'geojson', data: `${location.origin}/no-such-diff-late${renderer}2-20`}}, layers: [{id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}}]}});
            try {
                let errors = 0, drawn;
                m.on('error', () => errors++);
                await new Promise(r => m.once('idle', r));
                const before = m.getCanvas();
                if (m.renderer === 'main') before.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); else m.addLayer({id: 'c', type: 'custom', render() {}});
                for (let i = 0; i < 200 && (drawn !== '1,2' || m.getCanvas() === before); i++) { await wait(50); drawn = (await m.queryRenderedFeatures([200, 150], {layers: ['p']})).map(f => f.id).sort().join(); }
                return [drawn, errors, m.getCanvas() !== before].join();
            } finally { m.remove(); el.remove(); }
        }, mode).catch(e => e.message);
        check(`[${mode}] maplibre-compat: a restart asks again for a first URL that failed`, again === '1,2,1,true' && asked[`late${mode}`] === 2, JSON.stringify({again, asked}));
        await page.unroute(answers);
    }

    // #5492: with `offset` and no center, the place at that distance from the center of the view stays there.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready(), out = {}, end = f => new Promise(r => { m.once('moveend', r); f(); });
            const calls = {
                zoomTo: d => m.zoomTo(5, {offset: [100, 0], ...d}), rotateTo: d => m.rotateTo(60, {offset: [100, 50], ...d}), easeTo: d => m.easeTo({zoom: 4, bearing: 20, offset: [-80, 40], ...d}),
                padded: d => m.easeTo({zoom: 4, padding: {left: 60}, offset: [50, 0], ...d}), flyTo: d => m.flyTo({zoom: 5, offset: [100, 30], ...d}), center: d => m.easeTo({center: [10, 5], offset: [50, 20], ...d}), none: d => m.zoomTo(4, {offset: [0, 0], ...d}),
            };
            for (const pitch of [0, 50, 'globe']) for (const name in calls) for (const duration of [0, 60]) {
                // (On the globe only the ends of an ease and a flight: MapLibre GL JS puts the old center at the offset point in an ease there.)
                if (pitch === 'globe') { if (!/easeTo|flyTo/.test(name)) continue; if (m.getProjection()?.type !== 'globe') { m.setProjection({type: 'globe'}); await new Promise(r => m.once('idle', r)); } }
                m.jumpTo({center: [3, 2], zoom: 3, bearing: 0, pitch: +pitch || 0, padding: {top: 0, right: 0, bottom: 0, left: 0}});
                await end(() => calls[name]({duration}));
                out[`${name} ${pitch} ${duration}`] = [m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing()];
            }
            return out;
        });
        // (Within 0.01 degrees, a fraction of a pixel at these zooms.)
        const off = Object.keys(r.maplibre).filter(k => r.maplibre[k].some((v, i) => !(Math.abs(v - r.compat[k]?.[i]) < (k.includes('globe') ? 0.1 : 0.01))));
        check(`[${mode}] maplibre-compat: offset without a center keeps the place at the offset, as in MapLibre GL JS (#5492)`, Math.abs(r.maplibre['zoomTo 0 60']?.[0] - 3) > 5 && !off.length, JSON.stringify(off.length ? off.map(k => [k, r.maplibre[k], r.compat[k]]) : r.maplibre['zoomTo 0 60']));
    }

    // #6156: in an ease with a center and a zoom, the center goes ahead of a zoom in and stays behind a zoom out. The easing stays at one part of
    // the way, so that the first `move` has the camera of that part at any speed of the runner.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready(), out = {}, ends = {in: 3.5, 'a little in': 2.5, out: 1, 'a little out': 1.5, 'no zoom': undefined};
            for (const type of ['mercator', 'globe']) {
                if (type === 'globe') { m.setProjection({type}); await new Promise(r => m.once('idle', r)); }
                for (const name in ends) for (const part of [0.3, 0.7]) {
                    m.jumpTo({center: [0, 0], zoom: 2});
                    await new Promise(r => { m.once('move', r); m.easeTo({center: [30, 20], ...ends[name] && {zoom: ends[name]}, duration: 5000, easing: t => t < 1 ? part : 1}); });
                    out[`${type} ${name} ${part}`] = [m.getCenter().lng, m.getCenter().lat, m.getZoom()];
                    m.stop();
                }
            }
            return out;
        });
        const keys = Object.keys(r.maplibre), off = keys.filter(k => r.maplibre[k].some((v, i) => !(Math.abs(v - r.compat[k]?.[i]) < 0.01)));
        check(`[${mode}] maplibre-compat: easeTo with a center and a zoom has the path of MapLibre GL JS, flat and on the globe (#6156)`, keys.length === 20 && r.maplibre['mercator in 0.3'][0] > 14 && r.maplibre['globe out 0.3'][0] < 7 && !off.length,
            JSON.stringify(off.length ? off.map(k => [k, r.maplibre[k], r.compat[k]]) : r.maplibre['mercator in 0.3']));
    }

    // #5321: small differences that pages and wrappers read.
    {
        const png = `${origin}/beside-5321.png`;
        await page.route(png, route => route.fulfill({status: 200, body: solidPNG(4, [255, 0, 0]), contentType: 'image/png', headers: {'access-control-allow-origin': '*'}}));
        const r = await beside(page, mode, async ({L, ready, wait}) => {
            const m = await ready(), out = {}, b = new L.LngLatBounds([[1, 2], [3, 4]]), end = f => new Promise(r => { m.once('moveend', r); f(); });
            out.bounds = [b._sw.lng, b._ne.lat, JSON.stringify(b), typeof m.getBounds()._sw.lng, JSON.stringify(new L.LngLatBounds())];
            // The axes that an animation changes are on in its `movestart`, and each start and end fires once.
            const moves = {zoomTo: () => m.zoomTo(4, {duration: 50}), rotateTo: () => m.rotateTo(40, {duration: 50}), flyTo: () => m.flyTo({center: [9, 9], duration: 50}), pitch: () => m.easeTo({pitch: 30, bearing: 0, duration: 50}), panTo: () => m.panTo([1, 1], {duration: 50})};
            const lengths = ['easeTo', 'flyTo', 'panTo', 'panBy', 'zoomTo', 'zoomIn', 'zoomOut', 'rotateTo', 'resetNorth', 'resetNorthPitch', 'snapToNorth', 'fitBounds', 'fitScreenCoordinates', 'jumpTo', 'setPadding'];
            out.lengths = lengths.map(name => `${name} ${m[name].length}`).join();
            const seen = [], types = ['movestart', 'zoomstart', 'rotatestart', 'pitchstart', 'moveend'], hear = e => seen.push([e.type, m.isMoving(), m.isZooming(), m.isRotating()].join());
            for (const type of types) m.on(type, hear);
            for (const name in moves) { seen.length = 0; await end(moves[name]); await wait(50); out[name] = seen.join(' '); }
            // A listener of a start event can start another animation, stop or jump: each start event fires once, and the animation that it
            // ends has not moved the camera, also when the listener is slow (#5747).
            out.replaced = [];
            const busy = ms => { for (const t = performance.now(); performance.now() - t < ms;); }, turn = () => m.rotateTo(20, {duration: 50});
            for (const [type, ms, act] of [['movestart', 0, turn], ['movestart', 30, turn], ['zoomstart', 30, turn], ['movestart', 30, () => m.stop()], ['movestart', 30, () => m.jumpTo({center: [2, 2]})]]) {
                m.jumpTo({center: [1, 1], zoom: 4, bearing: 0}); await wait(50);
                seen.length = 0;
                m.once(type, () => { busy(ms); act(); });
                m.zoomTo(5, {duration: 50});
                for (let i = 0; i < 400 && m.isMoving(); i++) await wait(25);
                await wait(50);
                out.replaced.push([seen.map(s => s.split(',')[0]).filter(s => /^(zoom|rotate)start/.test(s)).join(), m.getZoom(), Math.round(m.getBearing()), Math.round(m.getCenter().lng)]);
            }
            for (const type of types) m.off(type, hear);
            // The methods of an image source return the source.
            const box = [[-5, 5], [5, 5], [5, -5], [-5, -5]];
            m.addSource('i', {type: 'image', url: location.origin + '/beside-5321.png', coordinates: box});
            const s = m.getSource('i');
            out.image = [s.setCoordinates(box) === s, s.updateImage({url: location.origin + '/beside-5321.png'}) === s, s.updateImage({url: location.origin + '/beside-5321.png'}).setCoordinates(box) === s];
            out.terrain = (() => { try { m.setTerrain({source: 'none'}); return 'no error'; } catch { return ['threw', m.getTerrain()]; } })();
            // `remove()` takes the camera out of the fragment and leaves the rest.
            const before = location.href;
            out.hash = [];
            for (const [hash, start] of [[true, '#3/10/20'], [true, ''], ['map', '#a=1&map=3/10/20&b=2'], ['map', '#map=3/10/20'], [false, '#keep']]) {
                history.replaceState(history.state, '', location.pathname + location.search + start);
                const h = await ready({hash}), zoom = h.getZoom();
                h.jumpTo({zoom: 4}); await wait(500);
                const during = location.hash; h.remove();
                out.hash.push([zoom, during, location.hash]);
            }
            history.replaceState(history.state, '', before);
            return out;
        });
        for (const key of Object.keys(r.maplibre)) if (JSON.stringify(r.maplibre[key]) === JSON.stringify(r.compat[key])) { delete r.compat[key]; if (key !== 'bounds') delete r.maplibre[key]; }
        check(`[${mode}] maplibre-compat: LngLatBounds has _sw and _ne, an animation is zooming or rotating in its movestart, remove() clears the hash, the methods of an image source return it, setTerrain() refuses an unknown source, and an animation that a listener of its start replaces does not move the camera (#5321, #5747)`,
            r.maplibre.bounds?.[0] === 1 && !Object.keys(r.compat).length && Object.keys(r.maplibre).length === 1, JSON.stringify(r));
        await page.unroute(png);
    }
    // #5846: the events of eases and jumps wait in one queue. An ease that a listener starts, stops or replaces ends with its own `moveend`, the
    // new one has its own `movestart` and its own `eventData`, and a listener that MapLibre GL JS runs a few times runs as often here.
    {
        const r = await beside(page, mode, async ({ready, wait, mine}) => {
            const d = {duration: 50}, zero = {duration: 0}, busy = ms => { for (const t = performance.now(); performance.now() - t < ms;); };
            const zoom = (o = d) => m => m.zoomTo(4, o, {tag: 'A'}), all = (o = d) => m => m.easeTo({center: [1, 2], zoom: 4, bearing: 10, pitch: 15, ...o}, {tag: 'A'});
            const turn = (o = d) => m => m.rotateTo(40, o, {tag: 'B'}), pan = (o = d) => m => m.panTo([6, 2], o, {tag: 'C'}), jump = m => m.jumpTo({zoom: 5, pitch: 10}, {tag: 'J'}), stop = m => m.stop();
            const guard = (is, o) => m => { if (!m[is]()) m.easeTo({zoom: 5, ...o}); };
            // [the first call, the event whose listener makes the second call, that call, how often]
            const cases = {
                'zoom, turn in movestart': [zoom(), 'movestart', turn()], 'turn at once': [zoom(), 'movestart', turn(zero)], 'jump in movestart': [zoom(), 'movestart', jump], 'stop in movestart': [zoom(), 'movestart', stop],
                'fly in zoomstart': [zoom(), 'zoomstart', m => m.flyTo({center: [4, 2], zoom: 5, ...d}, {tag: 'F'})], 'no eventData': [zoom(), 'movestart', m => m.rotateTo(40, d)],
                'all, turn in rotatestart': [all(), 'rotatestart', turn()], 'pan in pitchstart': [all(), 'pitchstart', pan()], 'zoom in pitchstart': [all(), 'pitchstart', zoom()],
                'turn in move': [zoom(), 'move', turn()], 'stop in move': [all(), 'move', stop], 'jump in move': [all(), 'move', jump],
                'turn in zoomend': [all(), 'zoomend', turn()], 'turn in moveend': [zoom(), 'moveend', turn()], 'jump in moveend': [zoom(), 'moveend', jump],
                'no duration, turn in movestart': [all(zero), 'movestart', turn()], 'no duration, turn in move': [all(zero), 'move', turn(zero)], 'no duration, stop in zoomstart': [all(zero), 'zoomstart', stop], 'animate false': [all({animate: false}), 'rotatestart', pan({animate: false})],
                'jump, turn in movestart': [jump, 'movestart', turn()], 'jump, jump in move': [jump, 'move', m => m.jumpTo({bearing: 5}, {tag: 'K'})],
                'two calls': [zoom(), 'movestart', m => { turn()(m); pan()(m); }], 'turn and stop': [zoom(), 'movestart', m => { turn()(m); m.stop(); }],
                'in each movestart': [zoom(), 'movestart', (m, i) => m.easeTo({zoom: 3 + i / 10, bearing: i, ...d}), 4], noMoveStart: [zoom(), 'movestart', m => m.easeTo({bearing: 20, noMoveStart: true, ...d}), 9], easeId: [zoom(), 'movestart', m => m.easeTo({bearing: 20, easeId: 'x', ...d}), 9],
                'isMoving() is true': [all(zero), 'movestart', guard('isMoving', zero), 9], 'isZooming() is true': [all({animate: false}), 'movestart', guard('isZooming', zero), 9],
                // (The camera does not move with the ease that the listener of its `movestart` replaces, also in the worker renderer.)
                'an ease in moveend that is replaced': [pan(), 'moveend', (m, i) => { if (i < 2) { m.once('movestart', () => { busy(30); turn()(m); }); zoom()(m); } }, 9],
            };
            const types = ['move', 'zoom', 'rotate', 'pitch'].flatMap(a => [a + 'start', a, a + 'end']), frame = /^(move|zoom|rotate|pitch)[A-Z]?$/, todo = mine(cases), out = {};
            const run = async m => {
                for (let c; (c = todo.shift());) {
                    const [name, [first, on, then, times = 1]] = c, log = [], after = [];
                    m.stop(); m.jumpTo({center: [0, 0], zoom: 3, bearing: 0, pitch: 0}); await wait(60);
                    let n = 0;
                    const act = () => { if (n < times) { n++; log.push('<'); then(m, n); log.push('>'); } }, hear = e => log.push(e.type + (e.tag ?? '')), last = e => after.push(e.type + (e.tag ?? ''));
                    // (The listeners after the one that makes the call hear the same order.)
                    for (const t of types) m.on(t, hear);
                    m.on(on, act);
                    for (const t of types) m.on(t, last);
                    first(m); log.push('returned');
                    for (let i = 0; i < 600 && m.isMoving(); i++) await wait(25);
                    await wait(80);
                    for (const t of types) { m.off(t, hear); m.off(t, last); }
                    m.off(on, act);
                    // (The number of frames differs from run to run: the events of the frames in a row are one entry.)
                    const short = list => { const r = []; let set; for (const e of list) if (frame.test(e)) { if (!set) r.push(set = []); if (!set.includes(e)) set.push(e); } else { set = undefined; r.push(e); } return r.map(e => Array.isArray(e) ? e.join('+') : e).join(' '); };
                    // (The place where a listener of `move` stops an ease depends on the time.)
                    const view = [m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing(), m.getPitch()].map(v => +v.toFixed(3) + 0), moving = [m.isMoving(), m.isZooming(), m.isRotating()].map(Number).join('');
                    out[name] = [short(log), short(after), moving, on === 'move' && !name.startsWith('no duration') && !name.startsWith('jump,') ? '' : view.join()];
                }
            };
            await Promise.all([run(await ready()), run(await ready()), run(await ready())]);
            return out;
        }, 3);
        const wrong = Object.keys(r.maplibre).filter(k => JSON.stringify(r.maplibre[k]) !== JSON.stringify(r.compat[k]));
        check(`[${mode}] maplibre-compat: a camera call in a listener of an ease or a jump fires its events after the end of that movement, with its own eventData (#5846)`,
            Object.keys(r.maplibre).length === 29 && !wrong.length, typeof r.maplibre === 'string' || typeof r.compat === 'string' ? JSON.stringify(r) : JSON.stringify(wrong.slice(0, 4).map(k => [k, r.maplibre[k], r.compat[k]])));
    }
    // #5846: the events of a gesture do not wait, so a jump in the `moveend` of a drag fires its own `moveend` during the call. A page that
    // ignores the `moveend` of its own jump with a variable would jump without end otherwise.
    {
        const seen = {};
        for (const lib of ['ml', mode]) {
            await page.evaluate(async lib => {
                const L = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') L.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const m = new L.Map({container: el, ...lib !== 'ml' && {renderer: lib}, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('load', r));
                const log = [];
                let own = false;
                m.on('moveend', () => { log.push(own); if (own || log.length > 9) return; own = true; m.jumpTo({center: [5, 5]}); own = false; });
                window.dragged = {m, el, log};
            }, lib);
            await page.mouse.move(200, 150); await page.mouse.down();
            for (let i = 1; i < 6; i++) await page.mouse.move(200 + 10 * i, 150);
            await page.waitForTimeout(400); // (no inertia)
            await page.mouse.up();
            seen[lib] = await page.evaluate(async () => {
                const {m, el, log} = window.dragged;
                for (let i = 0; i < 400 && !log.length; i++) await new Promise(r => setTimeout(r, 25));
                await new Promise(r => setTimeout(r, 100));
                m.remove(); el.remove();
                return log.join();
            });
        }
        check(`[${mode}] maplibre-compat: a jump in the moveend of a drag fires its moveend during the call (#5846)`, seen.ml === 'false,true' && seen[mode] === seen.ml, JSON.stringify(seen));
    }
    // #5846: a camera call in a listener of another call, while a drag or a turn with the right button is held. `stop()` and `jumpTo` cancel the
    // ease that the listener has started, and that ease gets its end events after its start events.
    {
        const seen = {}, ease = "m.easeTo({bearing: 30, duration: 60}, {tag: 'B'});", jump = ease + "m.jumpTo({bearing: -20}, {tag: 'C'})", A = {jump: "m.jumpTo({zoom: 4}, {tag: 'A'})", ease: "m.easeTo({zoom: 4, duration: 60}, {tag: 'A'})", zero: "m.easeTo({zoom: 4, duration: 0}, {tag: 'A'})"};
        // [the button, the first call, the event whose listener makes the other calls, those calls]
        const cases = [
            ['left', 'jump', 'moveend', ease + 'm.stop()'], ['left', 'jump', 'moveend', jump], ['left', 'jump', 'zoomstart', ease + 'm.stop()'], ['left', 'ease', 'movestart', jump], ['left', 'ease', 'move', 'm.stop()'], ['left', 'zero', 'zoomstart', jump],
            ['left', 'jump', 'moveend', ease + "m.flyTo({zoom: 4.5, bearing: -20, duration: 60}, {tag: 'C'})"], ['left', 'ease', 'movestart', ease + "m.easeTo({pitch: 20, duration: 60}, {tag: 'C'})"],
            ['right', 'jump', 'moveend', ease + 'm.stop()'], ['right', 'jump', 'moveend', jump], ['right', 'ease', 'movestart', ease + "m.easeTo({pitch: 20, duration: 60}, {tag: 'C'})"],
        ];
        for (const lib of ['ml', mode]) {
            await page.evaluate(async lib => {
                const L = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') L.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const m = new L.Map({container: el, ...lib !== 'ml' && {renderer: lib}, attributionControl: false, center: [0, 0], zoom: 3, bearingSnap: 0, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('load', r));
                const held = window.held = {m, el, log: [], until: async f => { for (let i = 0; i < 600 && !f(); i++) await new Promise(r => setTimeout(r, 25)); await new Promise(r => setTimeout(r, 150)); return f(); }};
                // (The events of the frames of the gesture have no tag, and their number differs from run to run.)
                for (const t of ['move', 'zoom', 'rotate', 'pitch', 'drag'].flatMap(a => [a + 'start', a, a + 'end'])) m.on(t, e => {
                    const name = t + (e.tag ?? '');
                    if (e.tag ? !/^(move|zoom|rotate|pitch).$/.test(name) || !held.log.includes(name) : /end$/.test(t)) held.log.push(name);
                    if (e.tag && held.act?.[0] === t) { const f = held.act[1]; held.act = undefined; held.log.push('<'); f(m); held.log.push('>'); }
                });
            }, lib);
            seen[lib] = [];
            for (const [button, first, on, then] of cases) {
                await page.evaluate(async () => { const {m, until} = held; m.stop(); m.jumpTo({zoom: 3, bearing: 0, pitch: 0}); await until(() => true); held.moved = false; m.once('move', () => { held.moved = true; }); });
                await page.mouse.move(200, 180); await page.mouse.down({button});
                for (let i = 1; i < 5; i++) await page.mouse.move(200 + 8 * i, 180);
                await page.evaluate(([on, then, first]) => held.until(() => held.moved).then(() => { held.log.length = 0; held.act = [on, Function('m', then)]; Function('m', first)(held.m); }), [on, then, A[first]]);
                // (Each call fires one `moveend`.)
                const camera = await page.evaluate(async n => { const {m, log, until} = held; log.push(await until(() => log.filter(e => /^moveend./.test(e)).length >= n) ? 'release' : 'timed out'); return [m.getZoom(), m.getBearing(), m.getPitch()].map(v => +v.toFixed(1) + 0); }, 1 + then.split('tag').length - 1);
                await page.mouse.up({button});
                const log = await page.evaluate(async stopped => { const {log, until} = held; await until(() => stopped || log.at(-1) === 'moveend'); return log.join(' '); }, then.includes('stop'));
                // (The zoom at which a listener of `move` stops the ease depends on the time.)
                seen[lib].push(log + ' ' + (on === 'move' ? camera.slice(1) : camera));
                if (log.includes('timed out')) break;
            }
            await page.evaluate(() => { held.m.remove(); held.el.remove(); });
        }
        const wrong = cases.map((c, i) => [...c, seen.ml[i], seen[mode][i]]).filter(c => c[4] !== c[5]);
        check(`[${mode}] maplibre-compat: a camera call in a listener while a drag or a turn is held cancels the ease of that listener, and the events have the order of MapLibre GL JS (#5846)`,
            !wrong.length && seen.ml[0].endsWith('< dragend > movestartB rotatestartB rotateendB moveendB release 4,0,0'), JSON.stringify(wrong.length ? wrong.slice(0, 4) : seen.ml[0]));
    }

    // #5484: a listener that calls `once` for its own type adds a function that hears the same event, so it runs each time.
    {
        const r = await beside(page, mode, async ({L, ready}) => {
            const m = await ready(), marker = new L.Marker().setLngLat([0, 0]).addTo(m), out = [];
            for (const target of [m, marker]) {
                const log = [], fn = () => log.push('once'), again = () => { log.push('again'); if (log.length < 6) target.once('two', again); };
                target.once('one', fn); target.on('one', () => { log.push('on'); target.once('one', fn); });
                for (let i = 0; i < 4; i++) target.fire('one');
                out.push(log.splice(0).join());
                target.once('two', again);
                for (let i = 0; i < 3; i++) target.fire('two');
                out.push(log.join());
            }
            return out;
        });
        check(`[${mode}] maplibre-compat: once() from a listener of the same type runs for each event, after the listeners of on() (#5484)`, same(r, r.maplibre[0]?.split(',').filter(n => n === 'once').length === 4), JSON.stringify(r));
    }

    // #5563: `metadata` of a layer keeps its functions, and one that refers to itself adds the layer.
    {
        const r = await beside(page, mode, async ({ready, wait}) => {
            const m = await ready(), errors = [], metadata = {fn: () => 7}, own = {n: 1, fn: () => 8}, paint = {'background-opacity': 0.5};
            own.own = own;
            // (MapLibre GL JS cannot send a function to its workers, and rejects a promise that no code can catch.)
            const quiet = e => e.preventDefault();
            addEventListener('unhandledrejection', quiet);
            m.on('error', e => errors.push(e.error.message));
            m.addLayer({id: 'a', type: 'background', metadata, paint}); m.addLayer({id: 'b', type: 'background', metadata: own, paint});
            paint['background-opacity'] = 1;
            await wait(200);
            m.setPaintProperty('b', 'background-opacity', 0.25);
            await wait(200);
            removeEventListener('unhandledrejection', quiet);
            return [errors, m.getLayer('a').metadata?.fn?.(), m.getLayer('b')?.metadata.own.own.n, m.getPaintProperty('a', 'background-opacity'), m.getPaintProperty('b', 'background-opacity'), m.getLayersOrder()];
        });
        check(`[${mode}] maplibre-compat: addLayer keeps a function in metadata, and takes metadata that refers to itself (#5563)`, same(r, r.maplibre[1] === 7), JSON.stringify(r));
    }

    // #5579: a layer of a source with a `metadata` that refers to itself is drawn, also after the first marker has moved the map to the main thread
    // (with 'auto', the renderer of a map that has a marker), and it keeps its `metadata` with the functions.
    {
        const r = await page.evaluate(async renderer => {
            const L = await import('/dist/map-jr-gl-maplibre-compat.js'), errors = [], metadata = {fn: () => 7};
            metadata.own = metadata;
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:99'}));
            const m = new L.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {s: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            const failed = e => errors.push(String(e.error?.message ?? e.message)), until = async ok => { for (const end = performance.now() + 20000; !ok() && performance.now() < end;) await new Promise(r => setTimeout(r, 50)); return ok(); };
            m.on('error', failed); addEventListener('error', failed);
            const color = async () => {
                const b = await createImageBitmap(await Promise.race([m.toBlob(), new Promise((_, no) => setTimeout(() => no(Error('toBlob() gave no image')), 20000))])), c = document.createElement('canvas').getContext('2d');
                c.canvas.width = b.width; c.canvas.height = b.height; c.drawImage(b, 0, 0);
                return [...c.getImageData(b.width >> 1, b.height >> 1, 1, 1).data].join();
            };
            try {
                await until(() => m.loaded());
                m.addLayer({id: 'dot', type: 'circle', source: 's', metadata, paint: {'circle-radius': 20, 'circle-color': '#f00'}});
                const before = await color();
                new L.Marker().setLngLat([30, 0]).addTo(m);
                const moved = await until(() => m.renderer === 'main'), after = await color(), kept = m.getLayer('dot')?.metadata;
                return {before, moved, after, marker: !!el.querySelector('.maplibregl-marker'), kept: [kept?.fn?.(), kept?.own?.own?.fn?.()], errors};
            } finally { removeEventListener('error', failed); m.remove(); el.remove(); }
        }, mode === 'worker' ? 'auto' : mode).catch(e => ({error: String(e)}));
        check(`[${mode}] maplibre-compat: a layer with a metadata that refers to itself is drawn, also after the first marker, and keeps it (#5579)`,
            JSON.stringify(r) === '{"before":"255,0,0,255","moved":true,"after":"255,0,0,255","marker":true,"kept":[7,7],"errors":[]}', JSON.stringify(r));
    }

    // #5564: the scale has the height that it has in MapLibre GL JS, on a page with the style sheet of MapLibre GL JS.
    {
        const r = await beside(page, mode, async ({L, ready, wait}) => {
            const css = document.head.appendChild(Object.assign(document.createElement('link'), {rel: 'stylesheet', href: '/ml/maplibre-gl.css'})), own = Object.assign(document.createElement('style'), {textContent: '.maplibregl-ctrl-scale{line-height:30px}'});
            try {
                await new Promise((r, no) => { css.onload = r; css.onerror = () => no(Error('no style sheet')); });
                const m = await ready();
                m.addControl(new L.ScaleControl());
                await wait(200);
                const scale = m.getContainer().querySelector('.maplibregl-ctrl-scale'), height = scale.offsetHeight;
                css.after(own); // (a rule of the page wins)
                return [height, scale.offsetHeight];
            } finally { css.remove(); own.remove(); }
        });
        check(`[${mode}] maplibre-compat: the scale is as high as in MapLibre GL JS with its style sheet, and a line height of the page counts (#5564)`, same(r, r.maplibre[1] > r.maplibre[0]), JSON.stringify(r));
    }

    // #5485: a layer can be an instance of a class with getters, or inherit its fields.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready();
            m.addSource('p', {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}});
            class Dots { constructor(id) { this.id = id; } type = 'circle'; source = 'p'; get paint() { return {'circle-radius': 7}; } get minzoom() { return 1; } }
            const base = {type: 'circle', source: 'p', paint: Object.create({'circle-radius': 8})};
            m.addLayer(new Dots('getter')); m.addLayer(Object.assign(Object.create(base), {id: 'inherits'}));
            return [...['getter', 'inherits'].map(id => [m.getLayer(id)?.type, m.getLayer(id)?.source, m.getPaintProperty(id, 'circle-radius') ?? null]), m.getLayer('getter').minzoom, m.getLayersOrder()];
        });
        check(`[${mode}] maplibre-compat: addLayer reads the getters and the inherited fields of the layer (#5485)`, same(r, r.maplibre[0]?.[2] === 7), JSON.stringify(r));
    }

    // #5321: `setPadding(null)` keeps the padding.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready();
            m.setPadding({left: 40}); m.setPadding(null); m.jumpTo({padding: null, zoom: 4});
            const {top, right, bottom, left} = m.getPadding();
            return [top, right, bottom, left, m.getZoom()];
        });
        check(`[${mode}] maplibre-compat: setPadding(null) keeps the padding, as in MapLibre GL JS (#5321)`, same(r, r.maplibre[3] === 40), JSON.stringify(r));
    }

    // #5321: a smallest zoom above the largest one throws, and the limits stay.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready({minZoom: 2, maxZoom: 6}), out = [];
            for (const [name, z] of [['setMaxZoom', 1], ['setMaxZoom', 2], ['setMinZoom', 3], ['setMaxZoom', null], ['setMinZoom', 4], ['setMinZoom', 23], ['setMinZoom', -3], ['setMinZoom', null]]) {
                let threw = false;
                try { m[name](z); } catch { threw = true; }
                out.push([name, z, threw, m.getMinZoom(), m.getMaxZoom()].join());
            }
            return out;
        });
        check(`[${mode}] maplibre-compat: setMaxZoom() below the smallest zoom and setMinZoom() above the largest throw (#5321)`, same(r, r.maplibre[0] === 'setMaxZoom,1,true,2,6'), JSON.stringify(r));
    }

    // #5321: a new largest zoom during an animation limits its end.
    {
        const r = await beside(page, mode, async ({ready, wait}) => {
            const m = await ready(), out = [];
            for (const move of [() => m.zoomTo(8, {duration: 600}), () => m.flyTo({center: [5, 5], zoom: 8, duration: 600}), () => m.zoomTo(1, {duration: 600})]) {
                m.setMinZoom(null); m.setMaxZoom(null); m.jumpTo({center: [0, 0], zoom: 4});
                const end = new Promise(r => m.once('moveend', r));
                move(); await wait(100); m.setMaxZoom(5); m.setMinZoom(3); await end;
                out.push(m.getZoom());
            }
            return out;
        });
        check(`[${mode}] maplibre-compat: setMaxZoom() and setMinZoom() during an animation limit its end (#5321)`, same(r, r.maplibre.join() === '5,5,3'), JSON.stringify(r));
    }

    // #5321: a place that an animation keeps under its pixel stays there when a new largest zoom ends it early.
    {
        const r = await beside(page, mode, async ({ready, wait}) => {
            const m = await ready();
            m.setMaxZoom(null); m.jumpTo({center: [0, 0], zoom: 4});
            const at = m.project([15, 10]), end = new Promise(r => m.once('moveend', r));
            m.zoomTo(9, {around: [15, 10], duration: 600}); await wait(80); m.setMaxZoom(6); await end;
            const p = m.project([15, 10]);
            return [m.getZoom(), Math.round(p.x - at.x), Math.round(p.y - at.y)];
        });
        // (On a busy machine MapLibre GL JS can end with the place off its pixel, when the limit comes between two frames of its move, so only its zoom counts.)
        check(`[${mode}] maplibre-compat: setMaxZoom() during a zoom around a place keeps the place under its pixel (#5321)`, Object.entries(r).every(([lib, v]) => v[0] === 6 && (lib === 'maplibre' || !v[1] && !v[2])), JSON.stringify(r));
    }
    // #5321: `padding: null` of fitBounds() is no padding.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready();
            m.setMaxZoom(null); m.fitBounds([[-10, -10], [10, 10]], {padding: null, animate: false});
            return [+m.getZoom().toFixed(3), +m.getCenter().lng.toFixed(3)];
        });
        check(`[${mode}] maplibre-compat: fitBounds() with padding: null fits with no padding (#5321)`, same(r, r.maplibre[0] > 0), JSON.stringify(r));
    }

    // #5321: in the first end event of an animation, no axis moves any more.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready(), out = [];
            for (const type of ['zoomend', 'rotateend', 'pitchend', 'moveend']) m.on(type, () => out.push([type, m.isMoving(), m.isZooming(), m.isRotating()].join()));
            const end = new Promise(r => m.once('moveend', r));
            m.easeTo({zoom: 4, bearing: 30, pitch: 20, duration: 60}); await end;
            return out;
        });
        check(`[${mode}] maplibre-compat: isZooming() and isRotating() are false in each end event of an animation (#5321)`, same(r, r.maplibre.length === 4), JSON.stringify(r));
    }

    // #5534: moveLayer() with a `beforeId` that the style does not have, or with the layer itself, keeps the order.
    {
        const r = await beside(page, mode, async ({ready, wait}) => {
            const m = await ready(), out = [], order = () => m.getLayersOrder().join();
            let errors = 0;
            m.on('error', () => errors++);
            for (const id of ['a', 'b', 'c']) m.addLayer({id, type: 'background', paint: {'background-opacity': 0}});
            for (const args of [['c', 'nope'], ['b', 'b'], ['nope'], ['a', 'c'], ['c', 'a'], ['b'], ['bg', 'b']]) { m.moveLayer(...args); await wait(20); out.push([args.join(), order(), errors]); }
            return out;
        });
        check(`[${mode}] maplibre-compat: moveLayer() with an unknown beforeId, or its own id, keeps the layer (#5534)`, same(r, r.maplibre[1]?.[1] === 'bg,a,b,c' && r.maplibre[1][2] === 1), JSON.stringify(r));
    }

    // #5536: a map whose camera nobody has set takes the camera of the next style.
    {
        const r = await beside(page, mode, async ({ready, wait}) => {
            const out = {}, layers = [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}], empty = {version: 8, sources: {}, layers};
            const second = {...empty, layers: [{...layers[0], id: 'other'}], center: [30, 20], zoom: 3, bearing: 30, pitch: 40}, none = {center: undefined, zoom: undefined, style: empty};
            const cases = {
                diff: [none], noDiff: [none, , {diff: false}], options: [{...none, center: [5, 5], zoom: 2}], zoomOption: [{...none, zoom: 1}],
                call: [none, m => m.jumpTo({center: [5, 5], zoom: 2})], bearingCall: [none, m => m.setBearing(20)], firstStyle: [{...none, style: {...empty, center: [8, 8], zoom: 2}}],
            };
            for (const name in cases) {
                const [options, before, how] = cases[name], m = await ready(options), at = () => [m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing(), m.getPitch()].map(v => +v.toFixed(3) + 0).join();
                before?.(m);
                const loaded = new Promise(r => m.once('style.load', () => r(at())));
                m.setStyle(second, how);
                const first = await loaded;
                // A third style does not move the map again.
                const again = new Promise(r => m.once('style.load', r));
                m.setStyle({...empty, center: [-50, 0], zoom: 5}); await again; await wait(100);
                out[name] = [first, at()];
            }
            return out;
        });
        check(`[${mode}] maplibre-compat: setStyle() takes the camera of the new style while nothing has set the camera (#5536)`, same(r, r.maplibre.diff?.join('|') === '30,20,3,30,40|30,20,3,30,40'), JSON.stringify(r));
    }

    // #5551: a camera or padding call counts also when the map is back at the default.
    {
        const r = await beside(page, mode, async ({ready, wait}) => {
            const out = {}, layers = [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}], empty = {version: 8, sources: {}, layers};
            const second = {...empty, center: [30, 20], zoom: 3, bearing: 30, pitch: 40}, none = {center: undefined, zoom: undefined, style: empty};
            const at = m => [m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing(), m.getPitch(), m.getPadding().top].map(v => +v.toFixed(3) + 0).join();
            const after = {
                movedBack: m => { m.jumpTo({center: [1, 2]}); m.jumpTo({center: [0, 0]}); }, turnedBack: m => { m.setBearing(20); m.setBearing(0); },
                padding: m => m.setPadding({top: 20}), paddingBack: m => { m.setPadding({top: 20}); m.setPadding({top: 0}); },
                noChange: m => { m.jumpTo({center: [0, 0], zoom: 0}); m.setPadding({top: 0, bottom: 0, left: 0, right: 0}); },
            };
            // (A resize that only the limits of the zoom answer is no camera call: the map is higher than the world at zoom 0.)
            const tall = (m, ...heights) => { for (const h of heights) { m.getContainer().style.height = h + 'px'; m.resize(); } };
            after.resized = m => tall(m, 1200, 300);
            after.limited = async m => { m.setMinZoom(2); await wait(300); };
            for (const name in after) {
                const m = await ready(none);
                await after[name](m);
                const loaded = new Promise(r => m.once('style.load', r));
                m.setStyle(second, {diff: false}); await loaded; await wait(100);
                out[name] = at(m);
            }
            const early = await ready({...none, style: second}, m => tall(m, 600, 500));
            await wait(500);
            out.resizedEarly = at(early);
            return out;
        });
        check(`[${mode}] maplibre-compat: setStyle() keeps a camera that a call set, also back at the default, as in MapLibre GL JS (#5551)`,
            same(r, r.maplibre.movedBack === '0,0,0,0,0,0' && r.maplibre.noChange === '30,20,3,30,40,0' && r.maplibre.resized === '30,20,3,30,40,0' && r.maplibre.resizedEarly === '30,20,3,30,40,0' && r.maplibre.limited === '30,20,3,30,40,0'), JSON.stringify(r));
    }

    // #5552: a call before the first style keeps its camera, and the style gives none.
    {
        const r = await beside(page, mode, async ({ready, wait}) => {
            const out = {}, layers = [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}], empty = {version: 8, sources: {}, layers};
            const second = {...empty, center: [30, 20], zoom: 3, bearing: 30, pitch: 40}, none = {center: undefined, zoom: undefined, style: empty};
            const at = m => [m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing(), m.getPitch(), m.getPadding().top].map(v => +v.toFixed(3) + 0).join();
            const early = {
                jumpTo: [{...none, style: second}, m => m.jumpTo({center: [1, 2]})], setPadding: [{...none, style: second}, m => m.setPadding({top: 20})],
                back: [{...none, style: second}, m => { m.jumpTo({center: [1, 2]}); m.jumpTo({center: [0, 0]}); }],
                setStyleJumpTo: [{...none, style: undefined}, m => { m.setStyle(second); m.jumpTo({center: [1, 2]}); }], setStyle: [{...none, style: undefined}, m => m.setStyle(second)],
            };
            for (const name in early) {
                const m = await ready(...early[name]);
                await wait(500);
                out[name] = at(m);
            }
            return out;
        });
        check(`[${mode}] maplibre-compat: the first style gives no camera after a call that set it, as in MapLibre GL JS (#5552)`,
            same(r, r.maplibre.jumpTo === '1,2,0,0,0,0' && r.maplibre.setStyle === '30,20,3,30,40,0'), JSON.stringify(r));
    }

    // #5605, #5606, #5619, #5625: which calls give the map a camera that a style then leaves alone.
    {
        const slow = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}], center: [30, 20], zoom: 3, bearing: 30, pitch: 40};
        await page.route('**/slow-camera-style.json', async route => { await new Promise(r => setTimeout(r, 400)); await route.fulfill({json: slow}); });
        const r = await beside(page, mode, async ({ready, wait, mine}) => {
            const layers = [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}], empty = {version: 8, sources: {}, layers};
            const second = {...empty, center: [30, 20], zoom: 3, bearing: 30, pitch: 40}, none = {center: undefined, zoom: undefined, style: empty}, first = {...none, style: second};
            const other = {...empty, layers: [{...layers[0], paint: {'background-color': '#cdc'}}], center: [30, 20], zoom: 3}, third = {...other, center: [50, 40], layers: [{...layers[0], paint: {'background-color': '#ddf'}}]};
            const ease = m => m.easeTo({center: [1, 2], zoom: 1, duration: 400, essential: true}), whole = {diff: false};
            const at = m => [m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing(), m.getPitch(), m.getPadding().top].map(v => +v.toFixed(3) + 0).join();
            // (Each case: the options, the calls before the first style, and the calls after `load`.)
            const cases = {
                easeFirst: [first, ease], flyFirst: [first, m => m.flyTo({center: [1, 2], zoom: 1, duration: 400, essential: true})],
                easeSlow: [{...none, style: '/slow-camera-style.json'}, ease], easeSameSlow: [{...none, style: '/slow-camera-style.json'}, m => m.easeTo({center: [0, 0], zoom: 0, duration: 400, essential: true})],
                easeAfter: [none, , m => { m.setStyle(second, whole); ease(m); }], easeBefore: [none, , m => { ease(m); m.setStyle(second, whole); }],
                // (With the default `diff`, MapLibre GL JS changes a loaded style during the call. A key of a layer that it does not know makes it load the style as a whole.)
                diffEase: [none, , m => { m.setStyle(other); ease(m); }], diffFly: [none, , m => { m.setStyle(other); m.flyTo({center: [1, 2], zoom: 1, duration: 400, essential: true}); }],
                diffFit: [none, , m => { m.setStyle(other); m.fitBounds([[-10, -10], [10, 10]], {duration: 400, essential: true}); }], diffTwice: [none, , m => { m.setStyle(third); m.setStyle(other); ease(m); }],
                wholeThenDiff: [none, , m => { m.setStyle(third, whole); m.setStyle(other); ease(m); }], noDiff: [none, , m => { m.setStyle({...other, layers: [{...layers[0], slot: 'x'}]}); ease(m); }],
                easeStyleLess: [none, , async m => { m.setStyle({...empty}); ease(m); await wait(1000); m.jumpTo({center: [0, 0], zoom: 0}); m.setStyle(second, whole); }],
                sameZoom: [first, m => m.jumpTo({zoom: 0})], sameZoomSlow: [{...none, style: '/slow-camera-style.json'}, m => m.jumpTo({zoom: 0})], sameCenter: [first, m => m.jumpTo({center: [0, 0]})],
                fovFirst: [first, m => m.setVerticalFieldOfView(50)], fov: [none, , m => { m.setVerticalFieldOfView(50); m.setStyle(second, whole); }],
                sameFov: [none, , m => { m.setVerticalFieldOfView(m.getVerticalFieldOfView()); m.setStyle(second, whole); }],
                paddingTop: [first, m => m.setPadding({top: 0})], paddingLater: [none, , m => { m.setPadding({top: 0}); m.setStyle(second, whole); }],
                paddingAll: [first, m => m.setPadding({top: 0, bottom: 0, left: 0, right: 0})],
            };
            const out = {};
            for (const [name, [options, early, later]] of mine(cases)) {
                const m = await ready(options, early);
                if (later) { let loads = 0; m.on('style.load', () => loads++); await later(m); for (let i = 0; i < 200 && !loads; i++) await wait(50); }
                // (At rest: no movement for 300 ms.)
                for (let i = 0, still = 0; i < 200 && still < 6; i++) { await wait(50); still = m.isMoving() ? 0 : still + 1; }
                out[name] = at(m);
            }
            return out;
        }, 3);
        await page.unroute('**/slow-camera-style.json');
        const agree = (...cases) => cases.every(([name, want]) => r.maplibre[name] === want && r.compat[name] === want), of = '30,20,3,30,40,0', page0 = '0,0,0,0,0,0', eased = '1,2,1,0,0,0';
        const says = (...names) => JSON.stringify(names.map(n => [n, r.maplibre[n], r.compat[n]]));
        check(`[${mode}] maplibre-compat: a style object ends an ease that starts after it in the same frame, and another ease keeps its camera, as in MapLibre GL JS (#5605)`,
            agree(['easeFirst', of], ['flyFirst', of], ['easeSlow', eased], ['easeSameSlow', page0], ['easeAfter', of], ['easeBefore', eased], ['easeStyleLess', page0]), says('easeFirst', 'flyFirst', 'easeSlow', 'easeSameSlow', 'easeAfter', 'easeBefore', 'easeStyleLess'));
        check(`[${mode}] maplibre-compat: an ease in the same task after setStyle() with the default diff keeps its camera, and a style that loads as a whole ends it, as in MapLibre GL JS (#5605)`,
            agree(['diffEase', eased], ['diffFly', eased], ['diffTwice', eased], ['wholeThenDiff', '30,20,3,0,0,0'], ['noDiff', '30,20,3,0,0,0']) && r.maplibre.diffFit === r.compat.diffFit && r.compat.diffFit.startsWith('0,0,'), says('diffEase', 'diffFly', 'diffFit', 'diffTwice', 'wholeThenDiff', 'noDiff'));
        // (MapLibre GL JS throws for `padding: null`.)
        const nothing = await page.evaluate(async ([renderer, of]) => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [], wait = ms => new Promise(r => setTimeout(r, ms));
            for (const call of ['easeTo', 'flyTo']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const layers = [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}], m = new Map({container: el, renderer, attributionControl: false, style: {version: 8, sources: {}, layers}});
                await m.once('load');
                m[call]({padding: null, duration: 400, essential: true});
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); // (a frame of the ease)
                for (let i = 0; i < 200 && m.isMoving(); i++) await wait(50);
                const loaded = m.once('style.load');
                m.setStyle({version: 8, sources: {}, layers, ...of}, {diff: false});
                await loaded; await wait(100);
                out.push([m.getCenter().lng, m.getCenter().lat, m.getZoom()].map(v => +v.toFixed(3) + 0).join());
                m.remove(); el.remove();
            }
            return out;
        }, [mode, {center: [30, 20], zoom: 3}]);
        check(`[${mode}] maplibre-compat: easeTo() and flyTo() with padding: null leave the camera to the next style (#5605)`, nothing.every(v => v === '30,20,3'), JSON.stringify(nothing));
        check(`[${mode}] maplibre-compat: a jumpTo() that changes nothing before the first style leaves the camera to the style, as in MapLibre GL JS (#5606)`,
            agree(['sameZoom', of], ['sameZoomSlow', of], ['sameCenter', of]), says('sameZoom', 'sameZoomSlow', 'sameCenter'));
        check(`[${mode}] maplibre-compat: setVerticalFieldOfView() counts as a camera of the page, as in MapLibre GL JS (#5619)`, agree(['fovFirst', page0], ['fov', page0], ['sameFov', of]), says('fovFirst', 'fov', 'sameFov'));
        check(`[${mode}] maplibre-compat: setPadding() with one side counts as a camera of the page, as in MapLibre GL JS (#5625)`, agree(['paddingTop', page0], ['paddingLater', page0], ['paddingAll', of]), says('paddingTop', 'paddingLater', 'paddingAll'));
    }

    // #5647, #5623, #5624: when a map takes the camera of a style.
    {
        const r = await beside(page, mode, async ({L, lib, wait, mine}) => {
            const frame = () => new Promise(r => requestAnimationFrame(r)), real = window.fetch;
            const style = (color, camera) => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': color}}], ...camera}), whole = {diff: false};
            const none = style('#ccc'), first = style('#ccc', {center: [30, 20], zoom: 3, bearing: 30, pitch: 40}), next = style('#cdc', {center: [50, 20], zoom: 5, bearing: 30, pitch: 40});
            const ease = (m, o = {center: [-30, 10], zoom: 3}) => m.easeTo({...o, duration: 300, essential: true});
            const wheel = m => { const r = m.getCanvas().getBoundingClientRect(); m.getCanvas().dispatchEvent(new WheelEvent('wheel', {deltaY: -120.00732421875, clientX: r.x + 200, clientY: r.y + 150, bubbles: true, cancelable: true})); };
            // (The style of the URL answers when the case says so.)
            let answer; const url = new URL('/camera-of-style.json', location.href).href;
            // (Both libraries read the answer in microtasks: `easeWithAnswer` needs the style before the next frame, and a
            // frame between the answer and a body that takes a task ends MapLibre GL JS at the ease instead (#5731).)
            window.fetch = async (u, ...rest) => {
                const at = String(u.url ?? u); if (!at.startsWith(url)) return real.call(window, u, ...rest);
                await new Promise(r => answer = r);
                const data = at === url ? next : {...next, projection: {type: 'globe'}}, bytes = new TextEncoder().encode(JSON.stringify(data));
                const res = new Response(new ReadableStream({start(c) { c.enqueue(bytes); c.close(); }}), {headers: {'content-type': 'application/json'}});
                res.json = async () => data; // (MapLibre GL JS calls this; this library reads the stream.)
                return res;
            };
            const asked = async () => { for (let i = 0; i < 400 && !answer; i++) await wait(25); };
            // (Each case: the first style, the calls before it has loaded, and the calls after `load`.)
            const cases = {
                easeThenDiff: [none, , m => { ease(m); m.setStyle(next); }], diffThenZoom: [none, , m => { m.setStyle(next); ease(m, {zoom: 3}); }], diffAtOnce: [none, , m => { m.setStyle(next); return m.getZoom(); }],
                twoDiffs: [none, , m => { m.setStyle(next); m.setStyle(first); }], pageThenGlobe: [none, , m => { m.jumpTo({center: [5, 5], zoom: 1}); m.setStyle({...next, projection: {type: 'globe'}}); }],
                globe: [none, , m => { m.setStyle(style('#cdc', {center: [0, 60], zoom: 0.5, projection: {type: 'globe'}})); }],
                replaced: [first, async m => { m.setStyle(url); await asked(); await frame(); await frame(); answer(); }], replacedEase: [first, async m => { m.setStyle(url); ease(m); await asked(); await frame(); await frame(); answer(); }],
                replacedByGlobe: [first, async m => { m.setStyle(url + '?globe'); await asked(); await frame(); await frame(); answer(); }],
                objectReplaces: [url, async m => { m.setStyle(next); await wait(200); await frame(); m.jumpTo({center: [1, 2]}); answer?.(); }], // (MapLibre GL JS does not send the first request.)
                replacedWhole: [first, async m => { m.setStyle(url, whole); await asked(); await frame(); await frame(); answer(); }],
                easeWithAnswer: [none, , async m => { m.setStyle(url); await asked(); await frame(); ease(m); answer(); }], easeBeforeAnswer: [none, , async m => { m.setStyle(url); await asked(); ease(m); for (let i = 0; i < 4; i++) await frame(); answer(); }],
                paddingNumber: [first, m => m.setPadding(0)], jumpPadding: [first, m => m.jumpTo({padding: 0})],
                earlyFly: [none, m => m.flyTo({center: [-30, 10], zoom: 3, duration: 600, essential: true})], earlyEase: [none, m => ease(m)],
                wheelFirst: [first, wheel], wheelFrame: [none, , async m => { wheel(m); await frame(); m.setStyle(next); }], wheelFrameWhole: [none, , async m => { wheel(m); await frame(); m.setStyle(next, whole); }],
                wheelThenDiff: [none, , m => { wheel(m); m.setStyle(next); }], diffThenWheel: [none, , m => { m.setStyle(next); wheel(m); }],
                refused: [{version: 8, sources: {}, center: [30, 20], zoom: 3}, async m => { await frame(); await frame(); await wait(100); m.setStyle(next); }],
            };
            // (A camera call of the page in a listener, during a style with a projection whose code loads later.)
            const inListener = (type, call, isUrl) => [none, , async m => {
                const done = new Promise(r => m.once('style.load', r));
                m.once(type, () => m[call]({center: [-50, 10], zoom: 1, duration: 300, essential: true}));
                m.setStyle(isUrl ? url + '?globe' : {...next, projection: {type: 'globe'}});
                if (isUrl) { await asked(); answer(); }
                await done;
            }];
            for (const type of ['movestart', 'move', 'moveend', 'zoomend', 'styledata']) for (const call of ['jumpTo', 'easeTo']) for (const isUrl of [false, true]) {
                const name = `${type} ${call}${isUrl ? ' url' : ''}`;
                cases[name] = inListener(type, call, isUrl);
            }
            const out = {};
            try {
                for (const [name, [given, early, later]] of mine(cases)) {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                    answer = undefined;
                    const m = new L.Map({container: el, ...lib !== 'ml' && {renderer: lib}, attributionControl: false, style: given}), loaded = new Promise((r, no) => { m.once('load', r); setTimeout(() => no(Error(`${name}: the map did not load`)), 20000); });
                    m.on('error', () => {}); // (of the style that is refused)
                    await early?.(m); await loaded;
                    const now = await later?.(m);
                    // (At rest: no movement for 400 ms.)
                    for (let i = 0, still = 0; i < 200 && still < 8; i++) { await wait(50); still = m.isMoving() ? 0 : still + 1; }
                    out[name] = [m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing(), m.getPitch(), ...now === undefined ? [] : [now]].map(v => +v.toFixed(2) + 0).join();
                    m.remove(); el.remove();
                }
            } finally { window.fetch = real; }
            return out;
        }, 3);
        const agree = (...cases) => cases.every(([name, want]) => r.maplibre[name] === want && r.compat[name] === want), says = (...names) => [r.maplibre, r.compat].find(o => typeof o === 'string') ?? JSON.stringify(names.map(n => [n, r.maplibre[n], r.compat[n]]));
        const of = '30,20,3,30,40', to = '50,20,5,30,40', page0 = '0,0,0,0,0', eased = '-30,10,3,0,0';
        check(`[${mode}] maplibre-compat: setStyle() with diff takes the camera of a style object during the call, as in MapLibre GL JS (#5647)`,
            agree(['easeThenDiff', to], ['diffThenZoom', '50,20,3,30,40'], ['diffAtOnce', to + ',5'], ['twoDiffs', to], ['globe', '0,60,0.5,0,0'], ['pageThenGlobe', '5,5,1,0,0']), says('easeThenDiff', 'diffThenZoom', 'diffAtOnce', 'twoDiffs', 'globe', 'pageThenGlobe'));
        check(`[${mode}] maplibre-compat: a style from a URL gives its camera with the answer, and a style object of the same frame gives its camera first, as in MapLibre GL JS (#5647)`,
            agree(['replaced', of], ['replacedEase', of], ['replacedByGlobe', of], ['replacedWhole', to], ['objectReplaces', '1,2,5,30,40'], ['easeWithAnswer', to], ['easeBeforeAnswer', eased]), says('replaced', 'replacedEase', 'replacedByGlobe', 'replacedWhole', 'objectReplaces', 'easeWithAnswer', 'easeBeforeAnswer'));
        const listened = Object.keys(r.maplibre).filter(name => /^(move|zoom|style)/.test(name)), mine = '-50,10,1,30,40';
        check(`[${mode}] maplibre-compat: a camera call in a listener during setStyle() wins over the camera of the style, also with a projection that loads later, as in MapLibre GL JS (#5647)`,
            listened.length === 20 && agree(...listened.map(name => [name, mine])), says(...listened.filter(name => !agree([name, mine]))));
        check(`[${mode}] maplibre-compat: a first style that the map refuses gives no camera, and the next style gives its own, as in MapLibre GL JS (#5647)`, agree(['refused', to]), says('refused'));
        // (Unlike MapLibre GL JS, which stops them when the style loads: the decision of #5634.)
        check(`[${mode}] maplibre-compat: a flyTo() and an easeTo() before a first style without a camera run to their end (#5634)`, r.compat.earlyFly === eased && r.compat.earlyEase === eased, says('earlyFly', 'earlyEase'));
        check(`[${mode}] maplibre-compat: a padding that is a number counts as a camera of the page, as in MapLibre GL JS (#5647)`, agree(['paddingNumber', page0], ['jumpPadding', page0]), says('paddingNumber', 'jumpPadding'));
        check(`[${mode}] maplibre-compat: a style that comes a frame after a wheel event keeps the zoom of the user, as in MapLibre GL JS (#5623)`, agree(['wheelFrame', '0,0,0.18,0,0'], ['wheelFrameWhole', '0,0,0.18,0,0']), says('wheelFrame', 'wheelFrameWhole'));
        check(`[${mode}] maplibre-compat: a wheel zoom goes on from the camera of a style that comes during it, also of the first style, as in MapLibre GL JS (#5624)`,
            agree(['wheelFirst', '30,20,3.18,30,40'], ['wheelThenDiff', '50,20,5.18,30,40'], ['diffThenWheel', '50,20,5.18,30,40']), says('wheelFirst', 'wheelThenDiff', 'diffThenWheel'));
    }

    // #5580: the scale takes the height of the style sheet of MapLibre GL JS also when that loads while the map rests.
    {
        const r = await beside(page, mode, async ({L, ready, wait}) => {
            const m = await ready();
            m.addControl(new L.ScaleControl());
            await wait(500);
            const css = document.head.appendChild(Object.assign(document.createElement('link'), {rel: 'stylesheet', href: '/ml/maplibre-gl.css'}));
            try {
                await new Promise((r, no) => { css.onload = r; css.onerror = () => no(Error('no style sheet')); });
                await wait(500);
                const scale = m.getContainer().querySelector('.maplibregl-ctrl-scale'), height = scale.offsetHeight;
                // A zoom, which changes the length of the bar in each frame, asks for no style.
                const real = window.getComputedStyle;
                let asked = 0;
                window.getComputedStyle = (el, pseudo) => { if (el === scale) asked++; return real(el, pseudo); };
                try {
                    const done = new Promise(r => m.once('moveend', r));
                    m.easeTo({zoom: 6, duration: 1000, essential: true});
                    await done; await wait(500);
                } finally { window.getComputedStyle = real; }
                return [height, asked];
            } finally { css.remove(); }
        });
        check(`[${mode}] maplibre-compat: the scale is as high as in MapLibre GL JS when its style sheet loads late, and a zoom asks for no style (#5580)`, same(r, r.maplibre[0] > 15), JSON.stringify(r));
    }

    // #5544: of two features with one id in `add` of updateData(), the last one counts.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready(), out = [], dot = (v, x, n) => ({type: 'Feature', id: v, properties: {v, n}, geometry: {type: 'Point', coordinates: [x, 0]}});
            for (const promoteId of [undefined, 'v']) {
                const id = `s${promoteId}`, source = {type: 'geojson', data: {type: 'FeatureCollection', features: [dot(1, -15, 'a'), dot(2, -10, 'b')]}, ...promoteId && {promoteId}};
                m.addSource(id, source); m.addLayer({id, type: 'circle', source: id, paint: {'circle-radius': 5}});
                await new Promise(r => m.once('idle', r));
                m.getSource(id).updateData({add: [dot(7, 0, 'c'), dot(8, 5, 'd'), dot(7, 10, 'e')]});
                await new Promise(r => m.once('idle', r));
                out.push(m.queryRenderedFeatures({layers: [id]}).map(f => [f.properties.n, f.id].join()).sort().join(' '));
            }
            return out;
        });
        check(`[${mode}] maplibre-compat: updateData() with one id twice in add keeps the last feature (#5544)`, same(r, r.maplibre[0] === 'a,1 b,2 d,8 e,7'), JSON.stringify(r));
    }
}
