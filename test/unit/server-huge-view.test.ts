// Unit tests for a huge or not finite view in the server renderer (#3557).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG, renderFirstView, renderToImage} from '../../src/server.ts';

const style = {version: 8, sources: {v: {type: 'vector', tiles: ['https://example.com/{z}/{x}/{y}.pbf']}}, layers: [{id: 'a', type: 'fill', source: 'v', 'source-layer': 'l'}]};
// (A 404 with a body leaves a timer of 30 s of the request running until the body is read.)
const fetch = async () => new Response(null, {status: 404});
const rasteriser = {render: async () => new Uint8Array()};
const calls = [
    ['renderToSVG', (o: any) => renderToSVG(o)],
    ['renderFirstView', (o: any) => renderFirstView(o)],
    ['renderToImage', (o: any) => renderToImage({rasteriser, ...o})],
] as const;
// (A loop that never ends blocks the event loop, so the timer cannot stop it: `node --test --test-timeout` does.)
const within = <T>(p: Promise<T>, ms = 5000) => Promise.race([p, new Promise<never>((_, r) => setTimeout(() => r(new Error('hangs')), ms).unref())]);

for (const [name, call] of calls) {
    test(`${name}: a center of 1e20 or 1e300 degrees returns`, async () => {
        for (const lng of [1e20, -1e20, 1e300]) assert.ok(await within(call({style, fetch, width: 256, height: 256, center: [lng, 0], zoom: 3})));
    });
    test(`${name}: a center, a zoom or bounds that is not finite rejects with a message`, async () => {
        const base = {style, fetch, width: 64, height: 64};
        await assert.rejects(call({...base, center: [Infinity, 0], zoom: 3}), /E3557 server render: "center" is \[null,0\].*center: \[-74\.0065, 40\.7085\]/);
        await assert.rejects(call({...base, center: [0, NaN], zoom: 3}), /E3557.*"center"/);
        await assert.rejects(call({...base, center: {lng: NaN, lat: 0}, zoom: 3}), /E3557.*"center"/);
        await assert.rejects(call({...base, center: [0, 0], zoom: NaN}), /E3557 server render: "zoom" is NaN/);
        await assert.rejects(call({...base, center: [0, 0], zoom: Infinity}), /E3557.*"zoom"/);
        await assert.rejects(call({...base, bounds: [-1, -1, Infinity, 1]}), /E3557.*"bounds"/);
    });
    test(`${name}: a bearing or a roll that is not finite rejects with a message (#3571)`, async () => {
        const base = {style, fetch, width: 64, height: 64, center: [0, 0], zoom: 3};
        for (const name of ['bearing', 'roll']) for (const v of [NaN, Infinity, -Infinity]) await assert.rejects(call({...base, [name]: v}), new RegExp(`E3557 server render: "${name}" is ${v}, which is not a finite number\\. Pass an angle in degrees, for example ${name}: 30`));
        assert.ok(await call({...base, bearing: 30, roll: 10}));
    });
    test(`${name}: bounds of 1e20 degrees return`, async () => {
        await within(call({style, fetch, width: 128, height: 128, bounds: [-1e20, -1e20, 1e20, 1e20]}));
        await within(call({style, fetch, width: 128, height: 128, bounds: [1e20, 0, 1e20 + 1e5, 1]}));
    });
}
