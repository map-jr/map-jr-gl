// The server render draws neither 3D terrain nor the globe, and says so once for each render (#3208).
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

test('a render with terrain of the style or of the options warns once with E3208', async () => {
    for (const run of [() => renderToSVG({...view, style: style({terrain: {source: 'dem'}})}), () => renderToSVG({...view, style: style(), terrain: {source: 'dem'}}),
        () => renderFirstView({...view, style: style({terrain: {source: 'dem'}}), colorScheme: 'auto'})]) {
        const told = await warnings(run);
        assert.equal(told.length, 1, told.join('\n'));
        assert.match(told[0], /^\[map-jr-gl\] E3208 server render: the render does not draw 3D terrain.*pass terrain: null/);
    }
    assert.deepEqual(await warnings(() => renderToSVG({...view, style: style({terrain: {source: 'dem'}}), terrain: null})), []);
    assert.deepEqual(await warnings(() => renderToSVG({...view, style: style()})), []);
});

test('a render of the globe warns once with E13208, and Mercator or a zoom above the globe does not', async () => {
    for (const [run, fix] of [[() => renderToSVG({...view, style: style({projection: {type: 'globe'}})}), /a style with projection: \{type: "mercator"\}/],
        [() => renderToSVG({...view, style: style({projection: {type: 'vertical-perspective'}}), zoom: 14}), /a style with projection/],
        [() => renderFirstView({...view, style: style(), projection: {type: 'globe'}, colorScheme: 'auto'}), /, pass projection: \{type: "mercator"\}\.$/]] as const) {
        const told = await warnings(run);
        assert.equal(told.length, 1, told.join('\n'));
        assert.match(told[0], /^\[map-jr-gl\] E13208 server render: the render does not draw the globe/);
        assert.match(told[0], fix);
    }
    for (const run of [() => renderToSVG({...view, style: style({projection: {type: 'globe'}}), zoom: 12}),
        () => renderToSVG({...view, style: style({projection: {type: 'mercator'}})}),
        () => renderFirstView({...view, style: style({projection: {type: 'globe'}}), projection: {type: 'mercator'}})]) assert.deepEqual(await warnings(run), []);
});
