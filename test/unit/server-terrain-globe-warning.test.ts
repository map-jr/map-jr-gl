// The server render draws the flat projections in Mercator, and says so once per process (#3208). It draws the globe
// (#3216, test/unit/server-globe.test.ts) and 3D terrain (#3212, test/unit/server-terrain.test.ts), with no warning.
// The test runner runs this file in a process of its own, so the order of the checks matters.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderToSVG} from '../../src/server.ts';

const view = {width: 10, height: 10, center: [0, 0] as [number, number], zoom: 2, pitch: 50};
const dem = {type: 'raster-dem', tiles: ['https://example.com/{z}/{x}/{y}.png']};
const style = (more: object = {}) => ({version: 8, sources: {dem}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}], ...more}) as any;

async function warnings(render: () => Promise<unknown>) {
    const told: string[] = [], warn = console.warn;
    console.warn = (m: string) => { told.push(m); };
    try { await render(); } finally { console.warn = warn; }
    return told;
}

test('a projection that the server draws in Mercator warns once per process with E13208 and its name', async () => {
    // (The globe comes first: a warning for it would use the one warning of the process.)
    for (const run of [() => renderToSVG({...view, style: style({projection: {type: 'globe'}})}),
        () => renderToSVG({...view, style: style({projection: {type: 'vertical-perspective'}})}),
        () => renderFirstView({...view, style: style(), projection: {type: 'globe'}}),
        () => renderToSVG({...view, style: style({projection: {type: 'globe'}}), zoom: 12}),
        () => renderToSVG({...view, style: style({projection: {type: 'equal-earth'}}), zoom: 8}),
        () => renderToSVG({...view, style: style({projection: {type: 'mercator'}})}),
        () => renderFirstView({...view, style: style({projection: {type: 'globe'}}), projection: {type: 'mercator'}})]) assert.deepEqual(await warnings(run), []);
    const told = await warnings(() => renderFirstView({...view, style: style({projection: {type: 'equal-earth'}}), colorScheme: 'auto'}));
    assert.equal(told.length, 1, told.join('\n'));
    assert.match(told[0], /^\[map-jr-gl\] E13208 server render: the server render draws the projection "equal-earth" as a flat Mercator map, .* This warning is written once\./);
    assert.deepEqual(await warnings(() => renderToSVG({...view, style: style({projection: {type: 'globe'}})})), []);
});

test('a visible fill-extrusion layer with a height warns once per process with E3194', async () => {
    const ext = (paint: object, more: object = {}) => style({layers: [{id: 'x', type: 'fill-extrusion', source: 'g', paint, ...more}], sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}});
    for (const s of [ext({}), ext({'fill-extrusion-height': 0}), ext({'fill-extrusion-height': 30}, {layout: {visibility: 'none'}})]) assert.deepEqual(await warnings(() => renderToSVG({...view, style: s})), []);
    const told = await warnings(() => renderToSVG({...view, style: ext({'fill-extrusion-height': 30})}));
    assert.equal(told.length, 1, told.join('\n'));
    assert.match(told[0], /^\[map-jr-gl\] E3194 server render: .*fill-extrusion layer as its flat footprint/);
    assert.deepEqual(await warnings(() => renderToSVG({...view, style: ext({'fill-extrusion-height': 30})})), []);
});

test('a visible fill-extrusion layer with a roof shape other than flat warns once per process with E23814', async () => {
    const ext = (layout: object) => style({layers: [{id: 'x', type: 'fill-extrusion', source: 'g', layout}], sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}});
    const roofs = async (s: object) => (await warnings(() => renderToSVG({...view, style: s}))).filter(w => w.includes('E23814'));
    for (const s of [ext({}), ext({'fill-extrusion-roof-shape': 'flat'}), ext({visibility: 'none', 'fill-extrusion-roof-shape': 'gabled'})]) assert.deepEqual(await roofs(s), []);
    const told = await roofs(ext({'fill-extrusion-roof-shape': 'gabled'}));
    assert.equal(told.length, 1, told.join('\n'));
    assert.match(told[0], /^\[map-jr-gl\] E23814 server render: the layer "x" sets "fill-extrusion-roof-shape"/);
    assert.deepEqual(await roofs(ext({'fill-extrusion-roof-shape': 'gabled'})), []);
});
