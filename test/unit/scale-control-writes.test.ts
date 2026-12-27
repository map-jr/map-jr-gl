import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ScaleControl} from '../../src/controls/controls-more.ts';
import {Transform} from '../../src/geo/geo.ts';

// The scale bar writes to its element only when it looks different: each write makes the browser lay out and paint the
// controls in that frame (#5067).

/** A map with a camera, and an element that counts what is written to it. */
function bar(options = {}) {
    let writes = 0, text = '';
    const css: Record<string, string> = {};
    const style = new Proxy({setProperty: (k: string, v: string) => { writes++; css[k] = v; }}, {set: (_, k, v) => { writes++; css[k as string] = v; return true; }});
    const el = {style, className: '', get textContent() { return text; }, set textContent(v: string) { writes++; text = v; }, remove() {}};
    const tr = Object.assign(new Transform(), {width: 800, height: 600, lng: -73.98, lat: 40.75, zoom: 15.6}), listeners: (() => void)[] = [];
    const R = Math.PI / 180, map = {
        getContainer: () => ({clientWidth: tr.width, clientHeight: tr.height}), on: (type: string, f: () => void) => { if (type === 'move') listeners.push(f); }, off() {},
        project: (p: {lng: number; lat: number}) => { const [x, y] = tr.project(p.lng, p.lat); return {x, y}; },
        unproject: ([x, y]: [number, number]) => { const [lng, lat] = tr.unproject(x, y); return {lng, lat, distanceTo: (o: {lng: number; lat: number}) => 6371008.8 * Math.acos(Math.min(1, Math.sin(lat * R) * Math.sin(o.lat * R) + Math.cos(lat * R) * Math.cos(o.lat * R) * Math.cos((o.lng - lng) * R)))}; },
    };
    const page = globalThis as {document?: unknown; requestAnimationFrame?: unknown; ResizeObserver?: unknown}, before = page.document;
    page.document = {createElement: () => el};
    page.requestAnimationFrame = () => 0;
    page.ResizeObserver = class { observe() {} disconnect() {} };
    const control = new ScaleControl(options);
    try { control.onAdd(map as never); } finally { page.document = before; }
    return {control, tr, css, el, move: () => { writes = 0; for (const f of listeners) f(); return writes; }};
}

test('scale bar: a pan writes nothing while the bar looks the same', () => {
    const {tr, css, el, move} = bar();
    assert.match(el.textContent, /^\d+\u00a0m$/);
    // (The width that is written is exact, as in MapLibre GL JS: only the decision to write rounds it.)
    assert.match(css.width, /^\d+\.\d{3,}px$/);
    assert.equal(css['--map-jr-scale'], css.width);
    let writes = 0;
    for (let i = 0; i < 240; i++) { tr.lng += 0.0001; tr.lat += 0.00005; writes += move(); }
    // (The length can pass one step of a tenth of a pixel in this pan: one time the width, the property and the text.)
    assert.ok(writes <= 3, `${writes} writes in 240 frames`);
});

test('scale bar: a zoom, another latitude and another unit change the bar', () => {
    const {control, tr, css, el, move} = bar();
    const [width, text] = [css.width, el.textContent];
    tr.zoom += 0.1;
    assert.equal(move(), 3);
    assert.notEqual(css.width, width);
    assert.equal(el.textContent, text);
    const w2 = css.width;
    tr.lat = 44;
    assert.equal(move(), 3);
    assert.notEqual(css.width, w2);
    control.setUnit('imperial');
    assert.match(el.textContent, /^\d+\u00a0ft$/);
});
