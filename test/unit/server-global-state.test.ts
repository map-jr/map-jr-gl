// The first view from the server uses the description's global state and color scheme, as the map does (#1426).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderElement, renderToSVG} from '../../src/server.ts';

const style = (name: string, d: string) => ({version: 8, state: {[name]: {default: d}}, sources: {}, layers: [
    {id: 'bg', type: 'background', paint: {'background-color': ['case', ['==', ['global-state', name], 'dark'], '#000000', '#ffffff']}}]});
const view = {center: [0, 0] as [number, number], zoom: 1, width: 100, height: 100, attribution: false as const};

test('renderFirstView and renderElement draw with globalState over the default of the style', async () => {
    assert.match((await renderFirstView({...view, style: style('mode', 'light')})).html, /fill="#ffffff"/);
    assert.match((await renderFirstView({...view, style: style('mode', 'light'), globalState: {mode: 'dark'}})).html, /fill="#000000"/);
    assert.match((await renderFirstView({...view, style: style('mode', 'dark'), globalState: {mode: null}})).html, /fill="#000000"/);
    assert.match(await renderElement({style: style('mode', 'light'), globalState: {mode: 'dark'}, attribution: false}, {width: 100, height: 100}), /fill="#000000"/);
});

test('the color scheme is the global state "color-scheme", unless globalState sets it', async () => {
    assert.match((await renderFirstView({...view, style: style('color-scheme', 'light'), colorScheme: 'dark'})).html, /fill="#000000"/);
    assert.match((await renderFirstView({...view, style: style('color-scheme', 'light'), colorScheme: 'dark', globalState: {'color-scheme': 'light'}})).html, /fill="#ffffff"/);
    // Without `colorScheme` the map sets `color-scheme` to 'light', whatever the default of the style is.
    assert.match((await renderFirstView({...view, style: style('color-scheme', 'dark')})).html, /fill="#ffffff"/);
    assert.match(await renderElement({style: style('color-scheme', 'light'), colorScheme: 'dark', attribution: false}, {width: 100, height: 100}), /fill="#000000"/);
});

// Two renders that run at the same time each read their own global state (#4376): the paint and the filter of a layer,
// and the filter of a GeoJSON source, which the tile builder compiles after an await.
const square = (x: number, k: string) => ({type: 'Feature', properties: {k}, geometry: {type: 'Polygon', coordinates: [[[x, -10], [x + 10, -10], [x + 10, 0], [x, 0], [x, -10]]]}});
const squares = (sourceFilter?: unknown) => ({version: 8, state: {want: {default: 'a'}, color: {default: '#ff0000'}},
    sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: [square(-20, 'a'), square(10, 'b')]}, ...sourceFilter ? {filter: sourceFilter} : {}}},
    layers: [{id: 'f', type: 'fill', source: 's', ...!sourceFilter && {filter: ['==', ['get', 'k'], ['global-state', 'want']]}, paint: {'fill-color': ['global-state', 'color']}}]});
const fetch = async () => new Response(null, {status: 404});
async function alongside(style: unknown, states: Record<string, unknown>[]) {
    const opts = (globalState: Record<string, unknown>) => ({style, fetch, width: 256, height: 256, center: [0, 0], zoom: 1, globalState} as any);
    const alone: string[] = [];
    for (const g of states) alone.push((await renderToSVG(opts(g))).svg);
    const together = (await Promise.all(states.map(g => renderToSVG(opts(g))))).map(r => r.svg);
    assert.notEqual(alone[0], alone[1]);
    assert.deepEqual(together, alone);
}

test('renders at the same time draw the paint and the filter of a layer with their own global state (#4376)', async () => {
    await alongside(squares(), [{want: 'a', color: '#ff0000'}, {want: 'b', color: '#0000ff'}]);
});

test('renders at the same time filter a GeoJSON source with their own global state (#4376)', async () => {
    await alongside(squares(['==', ['get', 'k'], ['global-state', 'want']]), [{want: 'a'}, {want: 'b'}]);
});
