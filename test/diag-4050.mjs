// Diagnostics for #4050 (not for merge): where the time of the glyph atlas check goes in Firefox on the macOS runner.
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const launch = () => require('playwright').firefox.launch({headless: false, firefoxUserPrefs: {'webgl.force-enabled': true, 'webgl.disable-fail-if-major-performance-caveat': true, 'webgl.enable-webgl2': true, 'gfx.webrender.software': true, 'webgl.sanitize-unmasked-renderer': false, 'webgl.enable-debug-renderer-info': true}});
const origin = `http://localhost:${process.env.PORT || 8080}`;
const browser = await launch();
const out = s => { const all = String(s); for (let i = 0; i < all.length; i += 520) console.log('PASS  diag4050 ' + all.slice(i, i + 520)); };
for (const round of [1, 3]) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    await page.goto(`${origin}/style.json`);
    try {
        const r = await page.evaluate(async round => {
            const res = {round};
            { const gl = document.createElement('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'); res.gl = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) + ' / ' + gl.getParameter(e.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.RENDERER); }
            const glt = {}, P = WebGL2RenderingContext.prototype, finish = P.finish;
            for (const k of Object.getOwnPropertyNames(P)) {
                const d = Object.getOwnPropertyDescriptor(P, k);
                if (typeof d.value !== 'function' || k === 'constructor') continue;
                const f = d.value;
                P[k] = function (...a) { if (k === 'texSubImage2D' || k === 'getProgramParameter' || k === 'drawArrays' || k === 'drawElements') { const w = performance.now(); finish.call(this); const x = glt['wait:' + k] ??= [0, 0]; x[0]++; x[1] += performance.now() - w; } const t = performance.now(); try { return f.apply(this, a); } finally { const x = glt[k] ??= [0, 0]; x[0]++; x[1] += performance.now() - t; } };
            }
            let frames = 0, longest = 0, lastF = performance.now(); (function f() { const n = performance.now(); longest = Math.max(longest, n - lastF); lastF = n; frames++; requestAnimationFrame(f); })();
            // The map of the check, with the time inside measureText and fillText.
            let fonts = new Set(), tm = 0, tf = 0, nm = 0, nf = 0;
            for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
                if (!C) continue;
                const fill = C.prototype.fillText, measure = C.prototype.measureText;
                C.prototype.fillText = function (...a) { fonts.add(this.font); nf++; const t = performance.now(); try { return fill.apply(this, a); } finally { tf += performance.now() - t; } };
                C.prototype.measureText = function (...a) { nm++; const t = performance.now(); try { return measure.apply(this, a); } finally { tm += performance.now() - t; } };
            }
            const lib = await import('/dist/map-jr-gl.dev.js'), features = [];
            for (let i = 0; i < 900; i++) {
                if (round === 3 && i % 5) continue;
                let text = '';
                for (let k = 0; k < 10; k++) text += String.fromCodePoint(0x4E00 + i * 10 + k);
                features.push({type: 'Feature', properties: {t: text}, geometry: {type: 'Point', coordinates: [(i % 25 - 12) * 0.012, (Math.floor(i / 25) - 18) * 0.006]}});
            }
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'symbol', source: 'p', layout: {'text-field': ['get', 't'], 'text-size': 10, 'text-allow-overlap': true, 'text-ignore-placement': true}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
            const t0 = performance.now();
            const host = lib.createMap(el, {style, renderer: 'main', initialView: {center: [0, 0], zoom: 12}, attribution: false});
            const idle = () => new Promise(r => { if (host.state.get().idle) r(true); const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(true); } }); });
            await Promise.race([idle(), new Promise(r => setTimeout(r, 50000))]);
            res.map = `idle ${host.state.get().idle} at ${Math.round(performance.now() - t0)} ms; measureText ${nm} ${Math.round(tm)} ms; fillText ${nf} ${Math.round(tf)} ms; frames ${frames}, longest frame gap ${Math.round(longest)} ms; gl ${Object.entries(glt).sort((a, b) => b[1][1] - a[1][1]).slice(0, 10).map(([k, v]) => `${k} ${v[0]} ${Math.round(v[1])}`).join(', ')}`;
            host.destroy(); el.remove();
            return res;
        }, round);
        out(JSON.stringify(r));
    } catch (e) { out('round ' + round + ' error ' + String(e.message).split('\n')[0]); }
    await page.close();
}
await browser.close();
