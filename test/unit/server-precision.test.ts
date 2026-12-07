// Unit tests for `precision` (#3668): the points of fills and lines are whole numbers on a grid of `precision` pixels of the
// render, whatever the scale at which a tile is drawn. The default is 1 pixel in a first view, and 0.25 in renderToSVG and
// renderToImage.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG, renderFirstView, renderToImage} from '../../src/server.ts';

// A line and a ring with points at a third of a pixel at zoom 10, so that each grid gives other numbers.
const px = 360 / 512 / 2 ** 10;
const line = Array.from({length: 30}, (_, i) => [(-80 + i * 5.37) * px, (i % 3) * 7.31 * px]);
const ring = [[-50.3, -60.1], [40.7, -55.6], [30.2, -20.9], [-45.8, -25.4], [-50.3, -60.1]].map(([x, y]) => [x * px, y * px]);
const style = {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [
    {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: line}},
    {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [ring]}},
]}}}, layers: [
    {id: 'fill', type: 'fill', source: 'g', filter: ['==', ['geometry-type'], 'Polygon'], paint: {'fill-color': '#ff0000'}},
    {id: 'line', type: 'line', source: 'g', filter: ['==', ['geometry-type'], 'LineString'], paint: {'line-color': '#0000ff', 'line-width': 1}},
]};

/**
 * The scale (pixels for one path unit) of each group of the layer `id`, from its `matrix`, and the numbers of the `d` of its
 * paths. A point of the path is a multiple of the scale in pixels: the scale is the step of the grid.
 */
const groups = (svg: string, id: string) => {
    const layer = new RegExp(`<g data-layer="${id}"[^>]*>([\\s\\S]*?)</g></g>`).exec(svg)?.[1] ?? '';
    return [...layer.matchAll(/<g transform="matrix\(([^ ]+) ([^ ]+) [^)]*\)"[^>]*>([\s\S]*?)(?=<\/g>)/g)].map(m => ({
        scale: Math.hypot(+m[1], +m[2]),
        // (The path data of a line that two tiles share is in <defs>, and the group draws it with <use>.)
        numbers: [...m[3].matchAll(/\bd="([^"]*)"|<use href="#([^"]+)"/g)].map(d => d[1] ?? new RegExp(`<path id="${d[2]}"[^>]* d="([^"]*)"`).exec(svg)![1])
            .flatMap(d => d.match(/-?[\d.]+/g) ?? []),
    }));
};
const check = (svg: string, step: number, what: string) => {
    for (const id of ['fill', 'line']) {
        const gs = groups(svg, id);
        assert.ok(gs.length > 0 && gs.every(g => g.numbers.length > 4), `${what}: the layer ${id} has paths`);
        for (const g of gs) {
            assert.ok(Math.abs(g.scale - step) < 1e-6, `${what}: a path unit of ${id} is ${step} px, not ${g.scale}`);
            assert.ok(g.numbers.every(n => /^-?\d+$/.test(n)), `${what}: the path data of ${id} has whole numbers only: ${g.numbers.join(' ')}`);
        }
    }
};

// Zoom 10.4: the tiles of zoom 10 are drawn larger than at their own zoom, where the old path units were coarser.
const view = {style, center: [0, 0] as [number, number], zoom: 10.4, width: 300, height: 300};

test('precision: a first view writes its paths on a grid of 1 pixel, renderToSVG on one of 0.25 pixel (#3668)', async () => {
    check((await renderFirstView(view)).html, 1, 'renderFirstView');
    check((await renderToSVG(view)).svg, 0.25, 'renderToSVG');
    // (The old grid was 0.25 pixel at the zoom of the tiles, and 0.33 pixel at zoom 10.4, where the tiles of zoom 10 are drawn larger.)
    check((await renderToSVG({...view, zoom: 10})).svg, 0.25, 'renderToSVG at the zoom of the tiles');
});

test('precision: the option sets the step, a bearing keeps it, and a view with pitch rounds on the screen (#3668)', async () => {
    check((await renderFirstView({...view, precision: 0.25})).html, 0.25, 'renderFirstView with precision 0.25');
    check((await renderToSVG({...view, precision: 2})).svg, 2, 'renderToSVG with precision 2');
    check((await renderFirstView({...view, bearing: 30})).html, 1, 'renderFirstView with a bearing');
    // A view with pitch keeps the step of 0.5 pixel of renderToSVG on the screen, and a first view rounds to 1 pixel there too.
    check((await renderToSVG({...view, pitch: 40})).svg, 0.5, 'renderToSVG with pitch');
    check((await renderFirstView({...view, pitch: 40})).html, 1, 'renderFirstView with pitch');
    // A coarser grid writes fewer characters.
    const len = async (precision: number) => (await renderToSVG({...view, precision})).svg.length;
    assert.ok(await len(1) < await len(0.25), 'precision 1 writes a shorter SVG than precision 0.25');
});

test('precision: renderToImage rounds to a quarter of a CSS pixel, and takes the option (#3668)', async () => {
    let svg = '';
    const rasteriser = {render: async (html: string) => { svg = html; return new Uint8Array(1); }};
    await renderToImage({...view, rasteriser, pixelRatio: 2});
    check(svg, 0.25, 'renderToImage with pixelRatio 2');
    await renderToImage({...view, rasteriser, precision: 0.5});
    check(svg, 0.5, 'renderToImage with precision 0.5');
});

test('precision: a value outside 0.01 to 10 rejects with E3668 (#3668)', async () => {
    for (const precision of [0, -1, 20, NaN, '1' as unknown as number]) {
        await assert.rejects(renderToSVG({...view, precision}), /E3668 server render: "precision" is .*Pass a step in pixels from 0\.01 to 10/);
    }
});
