// The icons without text that the tiles have in buffers take their space among the labels in the order of the features (#5719), as
// the icons that are placed as labels do: the same names show either way.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import * as globe from '../../src/geo/globe.ts';
import {globeStops} from '../../src/geo/geo.ts';
import {of as flat} from '../../src/geo/reproject.ts';

// The engine starts in Node with a renderer that does nothing (see request-timeout.test.ts).
const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };

test('icons in the buffers of the tiles hide the same names as icons that are placed among the labels (#5719)', async () => {
    globalThis.requestAnimationFrame ??= (() => 0) as never;
    const {Engine} = await import('../../src/engine/engine.ts');
    const {resolveStyle} = await import('../../src/style/resolve.ts');
    const {LocalBackend} = await import('../../src/tiles/tiles.ts');
    const {EstimateShaper} = await import('../../src/labels/text.ts');
    const {buildTile, packLabels, unpackLabels} = await import('../../src/tiles/tile.ts');
    const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const {CollisionGrid, placeLabels, renderItems} = await import('../../src/labels/placement.ts');
    const image = {x: 0, y: 0, width: 16, height: 16, pixelRatio: 1};
    // (Points in the four tiles of zoom 1, and each fourth has a name.)
    const features = Array.from({length: 400}, (_, i) => ({type: 'Feature', properties: i % 4 ? {} : {n: 'Name ' + i}, geometry: {type: 'Point', coordinates: [i * 37.7 % 80 - 40, i * 23.3 % 60 - 30]}}));
    const data = prepareGeoJSON({type: 'FeatureCollection', features} as any);
    const ids = [0, 1].flatMap(x => [0, 1].map(y => ({z: 1, x, y, w: 0, key: `1/${x}/${y}`})));
    for (const projection of ['mercator', 'globe', 'equal-earth']) for (const pitch of [0, 60]) for (const order of ['auto', 'viewport-y']) {
        const style = await resolveStyle({version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}},
            layers: [{id: 's', type: 'symbol', source: 's', layout: {'text-field': ['get', 'n'], 'text-size': 12, 'icon-image': 'a', 'icon-allow-overlap': true, 'symbol-z-order': order}}]} as never);
        const engine: any = new Engine(new EventTarget() as never, {style, width: 800, height: 600, dpr: 1, fontFamily: 'sans-serif', center: [0, 0], zoom: 3} as never, [new LocalBackend()], () => {});
        engine.icon = () => image;
        if (projection !== 'mercator') { engine.tr.globe = {...globe, ...projection === 'globe' ? {} : flat(projection)}; engine.tr.globeStops = globeStops(projection); }
        engine.tr.set([0, 0], 3, 20, pitch);
        const names = (direct: boolean) => {
            const tiles = new Map(ids.map(id => {
                const ir = buildTile(sliceGeoJSON(data, 1, id.x, id.y), 1, engine.layers, false, undefined, undefined, direct);
                assert.equal(!!ir.icons, direct);
                return [id.key, {labels: unpackLabels(packLabels(ir.labels)), icons: ir.icons && {s: {src: ir.icons.s}}}] as const;
            }));
            const items = renderItems(engine.tr, ids, k => tiles.get(k)), of = new Map([['s', items]]) as any;
            const placed = placeLabels(engine.tr, items, engine.layers, new EstimateShaper(), new CollisionGrid(), () => image as never, (L, grid) => engine.reserve(grid, of, L, engine.tr));
            return placed.filter(p => p.shaped).map(p => p.src.text).sort();
        };
        const own = names(false);
        assert.ok(own.length > 5, `${own.length} names show`);
        assert.deepEqual(names(true), own, `${projection}, pitch ${pitch}, symbol-z-order ${order}`);
    }
});
