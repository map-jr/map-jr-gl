// The constant name of an SVG image, or of an image of `resolveImage`, is drawn as a pattern (#5167).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG, renderFirstView} from '../../src/server.ts';

(globalThis as any).__DEV__ = false;

const hatch = '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><circle cx="4" cy="4" r="3" fill="red"/></svg>';
const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}};
const layers = [
    {id: 'background-pattern', type: 'background', paint: {'background-pattern': 'hatch'}},
    {id: 'fill-pattern', type: 'fill', source: 'g', paint: {'fill-pattern': 'hatch'}},
    {id: 'fill-extrusion-pattern', type: 'fill-extrusion', source: 'g', paint: {'fill-extrusion-pattern': 'hatch', 'fill-extrusion-height': 100000}}
];
const options = (layer: object, extra: object) => ({style: {version: 8, sources: {g: {type: 'geojson', data: square}}, layers: [layer]} as any, center: [0, 0] as [number, number], zoom: 2, width: 100, height: 100, attribution: false as const, ...extra});
const sources = {
    'SVG markup': {images: {hatch}},
    'the URL of an SVG file': {images: {hatch: 'https://x.test/hatch.svg'}, fetch: (async () => new Response(hatch, {headers: {'content-type': 'image/svg+xml'}})) as unknown as typeof fetch},
    'resolveImage': {resolveImage: () => ({svg: hatch, width: 8, height: 8})}
};

for (const layer of layers) for (const [source, extra] of Object.entries(sources)) {
    test(`a constant ${layer.id} that names ${source} is drawn`, async () => {
        const {svg} = await renderToSVG(options(layer, extra));
        assert.match(svg, /<symbol id="i0"[^>]*><circle[^>]*fill="red"/);
        assert.match(svg, /<pattern id="p0"[^>]*><use xlink:href="#i0"/);
        assert.match(svg, /url\(#p0\)/);
    });
}

test('a first view with a nonce draws an SVG pattern with no style attribute', async () => {
    const {markup} = await renderFirstView({...options(layers[1], sources['SVG markup']), nonce: 'abc'} as any);
    assert.match(markup, /<pattern /);
    assert.doesNotMatch(markup, /\sstyle=/);
});
