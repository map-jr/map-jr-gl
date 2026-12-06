// Unit tests of the labels that a first view leaves out (#3459): a label with a character that no font has (an unassigned
// code point, a lone surrogate) is left out of `renderFirstView`, with its icon, and `renderToSVG` keeps it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG, renderFirstView} from '../../src/server.ts';

const icon = '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#00ff00"/></svg>';
const style = (name: string) => ({version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [
    {type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [0, 0]}},
]}}}, layers: [
    {id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}},
    {id: 'label', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'name'], 'icon-image': 'dot', 'icon-offset': [0, -20]}, paint: {'text-color': '#ff0000'}},
]});
const options = (name: string) => ({style: style(name), images: {dot: icon}, center: [0, 0] as [number, number], zoom: 2, width: 300, height: 200});
const texts = (svg: string) => [...svg.matchAll(/<text[^>]*>([^<]*)/g)].map(m => m[1]);
const hasIcon = (svg: string) => svg.includes('#00ff00');

test('renderFirstView: a label with an unassigned code point is left out, with its icon (#3459)', async () => {
    for (const name of ['Ab͸c', 'Ab﷐c', 'Ab\uD800c']) {
        const {html} = await renderFirstView(options(name));
        assert.deepEqual(texts(html), [], `the first view draws no text for ${JSON.stringify(name)}`);
        assert.ok(!hasIcon(html), `the first view draws no icon of the label ${JSON.stringify(name)}`);
    }
});

test('renderFirstView: a label of assigned characters is drawn, in any script (#3459)', async () => {
    for (const name of ['Abc', '北京', 'القاهرة']) {
        const {html} = await renderFirstView(options(name));
        assert.equal(texts(html).join(''), name, `the first view draws ${JSON.stringify(name)}`);
        assert.ok(hasIcon(html), `the first view draws the icon of ${JSON.stringify(name)}`);
    }
});

test('renderToSVG keeps a label with an unassigned code point (#3459)', async () => {
    const {svg} = await renderToSVG(options('Ab͸c'));
    assert.equal(texts(svg).join(''), 'Ab͸c');
    assert.ok(hasIcon(svg));
});
