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
    const image = {x: 0, y: 0, width: 16, height: 16, pixelRatio: 1}, big = {...image, width: 640, height: 640};
    const icon = (n: string) => (n === 'big' ? big : image) as never;
    const ids = [0, 1].flatMap(x => [0, 1].map(y => ({z: 1, x, y, w: 0, key: `1/${x}/${y}`})));
    // The names that show, with the icons without text in the buffers of the tiles (`direct`) or placed as labels.
    const show = async (features: object[], projection = 'mercator', pitch = 0, order = 'auto') => {
        const data = prepareGeoJSON({type: 'FeatureCollection', features} as any);
        const style = await resolveStyle({version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}},
            layers: [{id: 's', type: 'symbol', source: 's', layout: {'text-field': ['get', 'n'], 'text-size': 12, 'icon-image': ['case', ['has', 'big'], 'big', 'a'], 'icon-allow-overlap': true, 'symbol-z-order': order}}]} as never);
        const engine: any = new Engine(new EventTarget() as never, {style, width: 800, height: 600, dpr: 1, fontFamily: 'sans-serif', center: [0, 0], zoom: 3} as never, [new LocalBackend()], () => {});
        engine.icon = icon;
        if (projection !== 'mercator') { engine.tr.globe = {...globe, ...projection === 'globe' ? {} : flat(projection)}; engine.tr.globeStops = globeStops(projection); }
        engine.tr.set([0, 0], 3, pitch ? 20 : 0, pitch);
        return (direct: boolean) => {
            const tiles = new Map(ids.map(id => {
                const ir = buildTile(sliceGeoJSON(data, 1, id.x, id.y), 1, engine.layers, false, undefined, undefined, direct);
                return [id.key, {labels: unpackLabels(packLabels(ir.labels)), icons: ir.icons && {s: {src: ir.icons.s}}}] as const;
            }));
            if (direct) assert.ok([...tiles.values()].some(t => t.icons), 'icons are in buffers');
            const items = renderItems(engine.tr, ids, k => tiles.get(k)), of = new Map([['s', items]]) as any;
            const placed = placeLabels(engine.tr, items, engine.layers, new EstimateShaper(), new CollisionGrid(), icon, (L, grid) => engine.reserve(grid, of, L, engine.tr));
            return placed.filter(p => p.shaped).map(p => p.src.text).sort();
        };
    };
    const point = (lon: number, lat: number, properties: object) => ({type: 'Feature', properties, geometry: {type: 'Point', coordinates: [lon, lat]}});
    // (Points in the four tiles of zoom 1, and each fourth has a name.)
    const features = Array.from({length: 400}, (_, i) => point(i * 37.7 % 80 - 40, i * 23.3 % 60 - 30, i % 4 ? {} : {n: 'Name ' + i}));
    for (const projection of ['mercator', 'globe', 'equal-earth']) for (const pitch of [0, 60]) for (const order of ['auto', 'viewport-y']) {
        const names = await show(features, projection, pitch, order), own = names(false);
        assert.ok(own.length > 5, `${own.length} names show`);
        assert.deepEqual(names(true), own, `${projection}, pitch ${pitch}, symbol-z-order ${order}`);
    }
    // (A large icon with its anchor far outside the view, up to the 300 pixels of `placing`, takes its space: it hides a name
    // near that side of the view.)
    const at = (x: number, y: number, properties: object) => point((x - 400) * 360 / 4096, Math.atan(Math.sinh((300 - y) * 2 * Math.PI / 4096)) * 180 / Math.PI, properties);
    for (const out of [210, 290]) for (const [side, x, y, nx, ny] of [['left', -out, 300, 20, 300], ['right', 800 + out, 300, 780, 300], ['top', 400, -out, 400, 20], ['bottom', 400, 600 + out, 400, 580]] as const) {
        const name = at(nx, ny, {n: 'Edge'});
        assert.deepEqual((await show([name]))(false), ['Edge'], `${side}: the name shows alone`);
        const names = await show([at(x, y, {big: true}), name]);
        assert.deepEqual(names(false), [], `${side}, ${out} px: the placed icon hides the name`);
        assert.deepEqual(names(true), [], `${side}, ${out} px: the icon in the buffers hides the name`);
    }
});
