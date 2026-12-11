// The server render draws the conic projections `albers` and `lambert-conformal-conic` in Mercator, and says so once
// per process with E13208, as it does for `equal-earth` (#4107). The test runner runs this file in a process of its own.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

test('a conic projection that the server draws in Mercator warns once per process with E13208 and its name', async () => {
    const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}], projection: {type: 'lambert-conformal-conic', center: [-96, 38], parallels: [33, 45]}} as any;
    const told: string[] = [], warn = console.warn;
    console.warn = (m: string) => { told.push(m); };
    try {
        await renderToSVG({width: 10, height: 10, center: [-96, 38], zoom: 2, style});
        await renderToSVG({width: 10, height: 10, center: [-96, 38], zoom: 2, style: {...style, projection: {type: 'albers'}}});
    } finally { console.warn = warn; }
    assert.equal(told.length, 1, told.join('\n'));
    assert.match(told[0], /^\[map-jr-gl\] E13208 server render: the server render draws the projection "lambert-conformal-conic" as a flat Mercator map, /);
});
