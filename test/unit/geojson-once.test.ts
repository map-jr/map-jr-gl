// GeoJSON data goes to a tile worker as the text of its JSON: a clone of the objects, or the bytes of the text, took the
// page twice as long on a Galaxy S21. Text that the page has written for an engine in a worker is not written again (#878).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PortBackend, serveTiles} from '../../src/tiles/tiles.ts';

// (The page side of a tile worker reads `__DEV__`, which the build defines.)
(globalThis as any).__DEV__ = false;

const data = {type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {a: '東京 é'}, geometry: {type: 'Point', coordinates: [10, 20]}}]};

/** A tile worker, and what the page sends to it. */
const backend = () => {
    const sent: any[] = [];
    const worker: any = {onmessage: null, postMessage: (m: any) => queueMicrotask(() => page.onmessage({data: m}))};
    const page: any = {onmessage: null, postMessage: (m: any) => { sent.push(m); queueMicrotask(() => worker.onmessage({data: m})); }};
    serveTiles(worker);
    return {b: new PortBackend(page), sent: () => sent.filter(m => m.type === 'geojson')};
};
const names = async (b: PortBackend) => ((await b.query('geojson://s/0/0/0', {source: 's', z: 0, x: 0, y: 0, px: 2048 + 10 / 360 * 4096, py: 1820, radius: 4096} as any)) as any[]).map(f => f.properties.a).join();

test('PortBackend sends GeoJSON data as the text of its JSON, and the worker indexes it', async () => {
    const {b, sent} = backend();
    await b.setGeoJSON('s', data, {}, 18);
    assert.equal(sent().length, 1);
    assert.equal(sent()[0].json, JSON.stringify(data));
    assert.equal(sent()[0].data, undefined, 'the object is not cloned');
    assert.equal(await names(b), '東京 é');
});

test('the text that the page has written for an engine in a worker goes on as it is', async () => {
    const {b, sent} = backend(), json = JSON.stringify(data);
    await b.setGeoJSON('s', undefined, {}, 18, json);
    assert.equal(sent()[0].json, json);
    assert.equal(await names(b), '東京 é');
});

test('data that is no object goes as it is, and data that JSON refuses throws before anything is sent', async () => {
    const {b, sent} = backend(), cycle: any = {type: 'FeatureCollection', features: []};
    cycle.self = cycle;
    assert.throws(() => b.setGeoJSON('s', cycle, {}, 18));
    assert.equal(sent().length, 0);
    await b.setGeoJSON('s', undefined, {}, 18);
    assert.deepEqual([sent()[0].json, sent()[0].data], [undefined, undefined]);
});
