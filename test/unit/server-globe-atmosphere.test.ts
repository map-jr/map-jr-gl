// Unit tests for the atmosphere of the globe in the server renderer (#3364): the map adds the light of the atmosphere
// to the colors under it, and its light ends at an edge across the globe.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const fetch = async () => new Response(null, {status: 404});
/** The SVG of a globe with a `sky`, as the fixtures projection/globe/atmosphere/… of MapLibre GL JS have it. */
async function globe(zoom: number, blend: unknown, light: Record<string, unknown>) {
    const style = {version: 8, projection: {type: 'globe'}, sky: {'atmosphere-blend': blend}, light, sources: {},
        layers: [{id: 'background', type: 'background', paint: {'background-color': 'white'}}]};
    return (await renderToSVG({style, fetch, width: 512, height: 512, center: [0, 0], zoom} as any)).svg as string;
}
/** The opacity of each stop of the gradient `id`, by its offset. */
function stops(svg: string, id: string): Map<number, number> {
    const body = new RegExp(`<radialGradient id="[^"]*?${id}">(.*?)</radialGradient>`).exec(svg)?.[1];
    assert.ok(body, `the SVG has the gradient ${id}`);
    return new Map([...body.matchAll(/offset="([\d.]+)"[^>]*?(?:stop-opacity="([\d.]+)")?\/>/g)].map(m => [+m[1], m[2] ? +m[2] : 1]));
}

test('the light of the atmosphere is added to the map, above its alpha, as the map adds it', async () => {
    // (projection/globe/atmosphere/atmosphere-blend/interpolate-to-1: the map adds about 0.55 of light at the middle of
    // the globe and darkens the map by 0.11; one gradient drawn over the map could not add more light than its opacity.)
    const svg = await globe(4, ['interpolate', ['linear'], ['zoom'], 0, 1, 4, 1, 6, 0], {anchor: 'map', position: [1.5, 0, 180]});
    assert.match(svg, /fill="url\(#[^"]*atmosphere-l\)"[^>]*style="mix-blend-mode:plus-lighter"/);
    const dark = stops(svg, 'atmosphere').get(0)!, light = stops(svg, 'atmosphere-l').get(0)!;
    assert.ok(Math.abs(dark - 0.112) < 0.01, `the darkening at the middle is ${dark}`);
    assert.ok(light > 0.5, `the light at the middle is ${light}`);
});

test('the atmosphere has no light on the side of the globe away from the sun, as in the map', async () => {
    // (projection/globe/atmosphere/ligth-position-viewport: the sun is to the right, and the map has no atmosphere on the left half.)
    const svg = await globe(1, 1, {anchor: 'viewport', position: [1.5, 90, 90]});
    assert.equal(svg.match(/<clipPath id="[^"]*atmosphere(-b)?-c">/g)?.length, 2);
    const sun = stops(svg, 'atmosphere-l').get(0.6)!, night = stops(svg, 'atmosphere-b-l').get(0.6)!;
    assert.ok(sun > 0.3, `the light on the side of the sun is ${sun}`);
    assert.ok(night < 0.01, `the light on the side away from the sun is ${night}`);
});

test('the atmosphere is drawn over the layers below the first symbol layer and under the layers from it on, as in the map (#4097)', async () => {
    const square = {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]};
    const style = {version: 8, projection: {type: 'globe'}, sky: {'atmosphere-blend': 1}, sources: {s: {type: 'geojson', data: square}},
        layers: [{id: 'background', type: 'background', paint: {'background-color': 'white'}},
            {id: 'labels', type: 'symbol', source: 's', layout: {'text-field': 'A'}},
            {id: 'above', type: 'fill', source: 's', paint: {'fill-color': 'red'}}]};
    const svg = (await renderToSVG({style, fetch, width: 512, height: 512, center: [0, 0], zoom: 1} as any)).svg as string;
    const air = svg.search(/fill="url\(#[^"]*atmosphere/), below = svg.indexOf('data-layer="background"'), above = svg.indexOf('data-layer="above"');
    assert.ok(air > 0 && below >= 0 && above > 0, JSON.stringify({air, below, above}));
    assert.ok(below < air && air < above, `the atmosphere is at ${air}, the layer below at ${below} and the layer above at ${above}`);
});

test('the atmosphere is over all layers when the style has no visible symbol layer, and under the first visible one (#4097)', async () => {
    const square = {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]};
    const at = async (layers: unknown[]) => {
        const style = {version: 8, projection: {type: 'globe'}, sky: {'atmosphere-blend': 1}, sources: {s: {type: 'geojson', data: square}},
            layers: [{id: 'background', type: 'background', paint: {'background-color': 'white'}}, ...layers]};
        const svg = (await renderToSVG({style, fetch, width: 512, height: 512, center: [0, 0], zoom: 1} as any)).svg as string;
        return {air: svg.search(/fill="url\(#[^"]*atmosphere/), top: svg.indexOf('data-layer="top"')};
    };
    const top = {id: 'top', type: 'fill', source: 's', paint: {'fill-color': 'red'}};
    const none = await at([top]);
    assert.ok(none.top > 0 && none.air > none.top, `no symbol layer: the atmosphere is at ${none.air}, the layer at ${none.top}`);
    const hidden = await at([{id: 'hid', type: 'symbol', source: 's', layout: {'text-field': 'A', visibility: 'none'}}, top]);
    assert.ok(hidden.top > 0 && hidden.air > hidden.top, `a hidden symbol layer: the atmosphere is at ${hidden.air}, the layer at ${hidden.top}`);
});

test('a visible symbol layer with no labels does not move the atmosphere: it goes under the first symbol layer with labels (#4097)', async () => {
    const square = {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]};
    const style = {version: 8, projection: {type: 'globe'}, sky: {'atmosphere-blend': 1}, sources: {s: {type: 'geojson', data: square}, e: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}},
        layers: [{id: 'background', type: 'background', paint: {'background-color': 'white'}},
            {id: 'empty', type: 'symbol', source: 'e', layout: {'text-field': 'A'}},
            {id: 'mid', type: 'fill', source: 's', paint: {'fill-color': 'red'}},
            {id: 'labels', type: 'symbol', source: 's', layout: {'text-field': 'A'}}]};
    const svg = (await renderToSVG({style, fetch, width: 512, height: 512, center: [0, 0], zoom: 1} as any)).svg as string;
    const air = svg.search(/fill="url\(#[^"]*atmosphere/), mid = svg.indexOf('data-layer="mid"');
    assert.ok(mid > 0 && air > 0 && mid < air, `the atmosphere is at ${air} and the fill under the labels at ${mid}`);
});

test('a render reads its own global state when another render runs at the same time (#4376)', async () => {
    // (sky/atmosphere-blend/global-state: the global state of the style sets the blend to 0, so the SVG has no atmosphere.
    // Its sky was compiled after the requests, with the global state of the render that had started last.)
    const style = {version: 8, projection: {type: 'globe'}, state: {blend: {default: 0}}, sky: {'atmosphere-blend': ['global-state', 'blend']}, sources: {},
        layers: [{id: 'background', type: 'background', paint: {'background-color': 'white'}}]};
    const other = {version: 8, sources: {}, layers: [{id: 'background', type: 'background', paint: {'background-color': 'red'}}]};
    const [{svg}] = await Promise.all([renderToSVG({style, fetch, width: 256, height: 256, center: [0, 0], zoom: 1} as any), renderToSVG({style: other, fetch, width: 256, height: 256, center: [0, 0], zoom: 1} as any)]);
    assert.doesNotMatch(svg, /atmosphere/);
});
