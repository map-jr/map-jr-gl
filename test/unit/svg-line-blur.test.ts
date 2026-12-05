// The server renderer draws `line-blur` with a blur filter and warns about `circle-blur`, which it does not draw (#3192).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const line = (blur: unknown) => ({id: 'l', type: 'line', source: 'l', filter: ['==', ['geometry-type'], 'LineString'], paint: {'line-color': '#000', 'line-width': 4, ...(blur === undefined ? {} : {'line-blur': blur})}});
const render = async (layers: unknown[]) => (await renderToSVG({center: [0, 0], zoom: 1, width: 400, height: 200, style: {version: 8,
    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features: [
        {type: 'Feature', properties: {b: 0}, geometry: {type: 'LineString', coordinates: [[-90, 0], [90, 0]]}},
        {type: 'Feature', properties: {b: 6}, geometry: {type: 'LineString', coordinates: [[-90, 30], [90, 30]]}},
        {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]}}}, layers} as never})).svg;
const warnings = async (fn: () => Promise<unknown>) => {
    const w: string[] = [], old = console.warn;
    console.warn = (m: string) => { w.push(m); };
    try { await fn(); } finally { console.warn = old; }
    return w;
};

test('line-blur gives the lines a blur filter, from a constant and from a zoom expression', async () => {
    const plain = await render([line(undefined)]), blurred = await render([line(4)]), zoomed = await render([line(['interpolate', ['linear'], ['zoom'], 0, 0, 2, 16])]);
    assert.ok(!plain.includes('<filter'));
    assert.notEqual(blurred, plain);
    assert.match(blurred, /<filter id="f0"[^>]*><feGaussianBlur stdDeviation="1.6"\/>/);
    assert.ok(blurred.includes('filter="url(#f0)"'));
    assert.match(zoomed, /stdDeviation="3.2"/);
});

test('a line-blur that differs between features warns once for each render and uses the first feature', async () => {
    let out = '';
    const w = await warnings(async () => { out = await render([line(['get', 'b'])]); });
    assert.equal(w.filter(m => m.includes('E3306') && m.includes('"l"')).length, 1, w.join('\n'));
    assert.ok(!out.includes('<filter'));
});

test('circle-blur warns once for each layer that has it', async () => {
    const c = (id: string, blur: unknown) => ({id, type: 'circle', source: 'l', filter: ['==', ['geometry-type'], 'Point'], paint: {'circle-radius': 5, 'circle-blur': blur}});
    const w = await warnings(() => render([c('a', 1), c('b', ['get', 'b']), c('c', 0)]));
    const e = w.filter(m => m.includes('E3192'));
    assert.equal(e.length, 2, w.join('\n'));
    assert.ok(e[0].includes('circle-blur') && e[0].includes('"a"') && e[1].includes('"b"'));
});
