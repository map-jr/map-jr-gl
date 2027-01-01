// The fields `sources`, `layers` and `terrain` of the description add to the style at the root, with no `extend` (#497).
import {test} from 'node:test';
import assert from 'node:assert/strict';
(globalThis as any).__DEV__ = true;
const {extended} = await import('../../src/style/described.ts');
const {renderToSVG} = await import('../../src/server.ts');

const style = {version: 8, sources: {a: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'bg', type: 'background'}, {id: 'top', type: 'background'}], terrain: {source: 'a'}};

test('layers are added, sources are merged by key, a terrain of null removes that of the style, and no terrain keeps it (#1104)', () => {
    const s = extended(style, {sources: {b: {type: 'geojson', data: 'x'}}, layers: [{id: 'mid', type: 'background', before: 'top'}, {id: 'last', type: 'background'}], terrain: null});
    assert.deepEqual(s.layers.map((l: {id: string}) => l.id), ['bg', 'mid', 'top', 'last']);
    assert.deepEqual(Object.keys(s.sources), ['a', 'b']);
    assert.equal(s.terrain, undefined);
    assert.deepEqual(extended(style, {layers: []}).terrain, {source: 'a'});
    assert.deepEqual(extended(style, {terrain: undefined}).terrain, {source: 'a'});
    assert.deepEqual(extended(style, {terrain: {source: 'b'}}).terrain, {source: 'b'});
});

test('a layer with the id of a style layer replaces it in its place, or goes below its "before" (#5367)', () => {
    const ids = (layers: any[]) => extended({...style, layers: [{id: 'a', type: 'line'}, {id: 'b', type: 'fill'}, {id: 's', type: 'symbol'}, {id: 't', type: 'symbol'}]}, {layers}).layers.map((l: {id: string; type: string}) => l.id + ':' + l.type).join();
    assert.equal(ids([{id: 'b', type: 'circle'}]), 'a:line,b:circle,s:symbol,t:symbol');
    assert.equal(ids([{id: 'b', type: 'circle', before: 'a'}]), 'b:circle,a:line,s:symbol,t:symbol');
    assert.equal(ids([{id: 'b', type: 'circle', before: 'none'}]), 'a:line,s:symbol,t:symbol,b:circle');
});

test('before: {type} is the first layer of the style of that type, on the server too (#5410)', async () => {
    const layers = [{id: 'a', type: 'line'}, {id: 's', type: 'symbol'}, {id: 't', type: 'symbol'}];
    const ids = (own: any[]) => extended({...style, layers}, {layers: own}).layers.map((l: {id: string}) => l.id).join();
    const own = (id: string, type = 'symbol') => ({id, type: 'line', before: {type}});
    assert.equal(ids([own('x'), own('y')]), 'a,x,y,s,t');
    assert.equal(ids([own('x', 'heatmap')]), 'a,s,t,x');
    // (A symbol layer of the description is no layer of the style, and one that replaces a layer of the style is.)
    assert.equal(ids([{id: 'mine', type: 'symbol', before: 'a'}, {id: 's', type: 'circle'}, own('x')]), 'mine,a,x,s,t');
    const area = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}};
    const fill = (id: string, color: string) => ({id, type: 'fill', source: 'a', paint: {'fill-color': color}});
    const {svg} = await renderToSVG({style: {version: 8, sources: {a: {type: 'geojson', data: area}}, layers: [fill('one', '#111111'), {id: 'c', ref: 'one', paint: {'fill-color': '#222222'}}, {id: 'two', type: 'line', source: 'a', paint: {'line-color': '#333333'}}]},
        center: [0, 0], zoom: 2, width: 100, height: 100, attribution: false, layers: [{...fill('mine', '#444444'), before: {type: 'line'}}, {id: 'one', type: 'background', paint: {'background-color': '#555555'}}]} as any);
    const at = ['#555555', '#222222', '#444444', '#333333'].map(c => svg.indexOf(c));
    assert.ok(at.every((x, i) => x >= 0 && (!i || x > at[i - 1])) && !svg.includes('#111111'), at.join() + svg.slice(0, 500));
});

test('the server renders the root fields sources and layers', async () => {
    const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}};
    const {svg} = await renderToSVG({style: {version: 8, sources: {}, layers: []}, center: [0, 0], zoom: 2, width: 100, height: 100, attribution: false,
        sources: {own: {type: 'geojson', data: square}}, layers: [{id: 'own', type: 'fill', source: 'own', paint: {'fill-color': '#123456'}}]} as any);
    assert.ok(svg.includes('#123456'), svg.slice(0, 300));
});

test('a sprite of the description is added to the sprites of the style and replaces one with the same id (#495)', () => {
    const add = [{id: 'pins', url: 'https://x.test/pins'}];
    assert.deepEqual(extended({...style, sprite: 'https://x.test/base'}, {sprite: add}).sprite, [{id: 'default', url: 'https://x.test/base'}, ...add]);
    assert.deepEqual(extended({...style, sprite: [{id: 'pins', url: 'old'}, {id: 'b', url: 'b'}]}, {sprite: add}).sprite, [{id: 'b', url: 'b'}, ...add]);
    assert.deepEqual(extended(style, {sprite: add}).sprite, add);
    assert.equal(extended({...style, sprite: 'https://x.test/base'}, {sprite: []}).sprite, 'https://x.test/base');
});

test('the server draws an icon of a sprite of the description as id:name, from its own sheet (#495)', async () => {
    const sheet = (name: string) => ({[name]: {x: 0, y: 0, width: 10, height: 10, pixelRatio: 1}});
    const fetch = (async (url: string) => {
        if (url.endsWith('base.json')) return Response.json(sheet('dot'));
        if (url.endsWith('pins.json')) return Response.json(sheet('box'));
        return new Response(new Uint8Array([1]), {headers: {'content-type': 'image/png'}});
    }) as unknown as typeof globalThis.fetch;
    const point = (x: number) => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [x, 0]}});
    const layer = (id: string, icon: string) => ({id, type: 'symbol', source: id, layout: {'icon-image': icon, 'icon-allow-overlap': true}});
    const {svg} = await renderToSVG({style: {version: 8, sprite: 'https://x.test/base', sources: {}, layers: []}, center: [0, 0], zoom: 2, width: 200, height: 100, attribution: false, fetch,
        sprite: [{id: 'pins', url: 'https://x.test/pins'}],
        sources: {a: {type: 'geojson', data: point(-20)}, b: {type: 'geojson', data: point(20)}},
        layers: [layer('a', 'dot'), layer('b', 'pins:box')]} as any);
    assert.match(svg, /<image id="sprite" xlink:href="https:\/\/x\.test\/base\.png"/);
    assert.match(svg, /<image id="sprite-1" xlink:href="https:\/\/x\.test\/pins\.png"/);
    assert.match(svg, /<use xlink:href="#sprite-1"\/>/);
});
