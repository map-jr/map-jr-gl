// Diagnostics for #4050 (not for merge): where the time of the glyph atlas check goes in Firefox on the macOS runner.
import {launch} from './launch.mjs';
const origin = `http://localhost:${process.env.PORT || 8080}`;
const browser = await launch();
const out = s => { const all = String(s); for (let i = 0; i < all.length; i += 520) console.log('PASS  diag4050 ' + all.slice(i, i + 520)); };
for (const round of [1, 2]) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    await page.goto(`${origin}/style.json`);
    try {
        const r = await page.evaluate(async round => {
            const res = {round};
            // Probes: 300 different ideographs each, one font string each, in a canvas of 2D with willReadFrequently as the atlas has.
            const probe = (css, base, read) => {
                const c = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(2048, 256) : document.createElement('canvas')).getContext('2d', {willReadFrequently: read});
                c.font = css;
                let tm = 0, tf = 0;
                for (let i = 0; i < 300; i++) {
                    const ch = String.fromCodePoint(base + i);
                    let t = performance.now(); c.measureText(ch); tm += performance.now() - t;
                    t = performance.now(); c.fillText(ch, (i % 60) * 30, 30 + Math.floor(i / 60) * 30); tf += performance.now() - t;
                }
                return `${Math.round(tm)}/${Math.round(tf)}`;
            };
            const base = 0x8000 + round * 0x1000;
            res.default = probe('400 24px "Open Sans", "Arial Unicode MS", sans-serif', base, true);
            res.sans = probe('400 24px sans-serif', base + 300, true);
            res.pingfang = probe('400 24px "PingFang SC", sans-serif', base + 600, true);
            res.hiragino = probe('400 24px "Hiragino Sans", sans-serif', base + 900, true);
            res.defaultNoRead = probe('400 24px "Open Sans", "Arial Unicode MS", sans-serif', base + 1200, false);
            res.again = probe('400 24px "Open Sans", "Arial Unicode MS", sans-serif', base, true);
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
            res.map = `idle ${host.state.get().idle} at ${Math.round(performance.now() - t0)} ms; measureText ${nm} ${Math.round(tm)} ms; fillText ${nf} ${Math.round(tf)} ms; fonts ${[...fonts].join(' | ')}`;
            host.destroy(); el.remove();
            return res;
        }, round);
        out(JSON.stringify(r));
    } catch (e) { out('round ' + round + ' error ' + String(e.message).split('\n')[0]); }
    await page.close();
}
await browser.close();
