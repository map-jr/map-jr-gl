// `renderToSVG` writes the references of `<use>` and `<image>` as `xlink:href`, the only name that Inkscape 1.2 reads (#5515).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderToSVG} from '../../src/server.ts';

const icon = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><path d="M0 0h20v20H0z" fill="#c00"/></svg>';
const style = {
    version: 8,
    sources: {
        r: {type: 'raster', tiles: ['https://raster.test/{z}/{x}/{y}.png'], tileSize: 256},
        l: {type: 'geojson', data: {type: 'LineString', coordinates: [[-20, 0], [20, 10]]}},
        p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}},
    },
    layers: [
        {id: 'r', type: 'raster', source: 'r'},
        {id: 'casing', type: 'line', source: 'l', paint: {'line-width': 6, 'line-color': '#000'}},
        {id: 'road', type: 'line', source: 'l', paint: {'line-width': 4, 'line-color': '#fff'}},
        {id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': 'pin', 'text-field': 'a href="b"', 'text-anchor': 'top'}},
    ],
};
const options = {style, center: [0, 0], zoom: 2, width: 300, height: 200, images: {pin: icon}} as never;

test('the raster tiles, the roads and the icons of renderToSVG have xlink:href, with its namespace once (#5515)', async () => {
    const {svg} = await renderToSVG(options), tags = svg.match(/<(?:use|image)\b[^>]*>/g) ?? [];
    assert.ok(tags.some(t => t.startsWith('<image')) && tags.filter(t => t.startsWith('<use')).length >= 3, tags.join('\n'));
    for (const tag of tags) assert.match(tag, / xlink:href="[^"]+"/);
    assert.doesNotMatch(svg, / href="/);
    assert.equal(svg.split('xmlns:xlink="http://www.w3.org/1999/xlink"').length, 2);
    assert.match(svg, /^<svg [^>]*xmlns:xlink=/);
    assert.match(svg, />a href=&#34;b&#34;</, 'the text of a label stays');
});

test('an SVG with no reference has no namespace of xlink, and a first view keeps href (#5515)', async () => {
    const plain = await renderToSVG({style: {version: 8, sources: {}, layers: [{id: 'b', type: 'background'}]}, center: [0, 0], zoom: 2, width: 300, height: 200} as never);
    assert.doesNotMatch(plain.svg, /xlink/);
    assert.doesNotMatch((await renderFirstView(options)).html, /xlink/);
});
