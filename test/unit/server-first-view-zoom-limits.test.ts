// The first view is drawn at the zoom that the map has when `minZoom` or `maxZoom` allows a zoom outside -2 to 22 (#5184).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView} from '../../src/server.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';

const styleOf = (coordinates: number[], projection?: string) => ({version: 8, ...projection && {projection: {type: projection}},
    sources: {dot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates}}}},
    layers: [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 3, 'circle-color': '#0f0'}}]}) as any;
/** The distance of the point from the middle of an image of 800 by 400 pixels. */
const offset = async (o: object) => {
    const m = /<circle cx="([^"]*)" cy="([^"]*)"/.exec((await renderFirstView({center: [0, 0], width: 800, height: 400, ...o} as any)).html);
    assert.ok(m, 'the point is in the image');
    return Math.hypot(+m[1] - 400, +m[2] - 200);
};

test('renderFirstView draws zoom 23 with maxZoom 24, and zoom 22 without it (#5184)', async () => {
    const tr = new Transform();
    tr.width = 800; tr.height = 400; tr.maxZoom = 24;
    tr.set([0, 0], 23);
    const want = tr.project(0.00003, 0)[0] - 400, view = {style: styleOf([0.00003, 0]), zoom: 23};
    const deep = await offset({...view, maxZoom: 24}), usual = await offset(view);
    assert.ok(Math.abs(deep - want) < 0.5, `${deep} and ${want}`);
    assert.ok(Math.abs(usual - want / 2) < 0.5, `${usual} and ${want / 2}`);
});

test('renderFirstView draws zoom -3 with minZoom -4 on the globe, and zoom -2 without it (#5184)', async () => {
    const style = styleOf([40, 0], 'globe'), view = {style, zoom: -3};
    style.layers[0].minzoom = -4; // (A layer without `minzoom` is drawn from zoom -2 up, in the map too.)
    const far = await offset({...view, minZoom: -4}), usual = await offset(view);
    assert.ok(far > 1 && Math.abs(usual / far - 2) < 0.1, `${usual} and ${far}`);
});
