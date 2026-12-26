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
        numbers: [...m[3].matchAll(/\bd="([^"]*)"|<use (?:xlink:)?href="#([^"]+)"/g)].map(d => d[1] ?? new RegExp(`<path id="${d[2]}"[^>]* d="([^"]*)"`).exec(svg)![1])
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

// `precision` of a layer and of the style (#3711): `overrides`, then the option of the render, then `map-jr:first-view` of the layer,
// then `map-jr:first-view` at the root of the style, then the default of the function.
const styled = (root?: object, fill?: object, lineSSR?: object) => ({...style, ...(root && {metadata: {'map-jr:first-view': root}}),
    layers: style.layers.map(l => {
        const own = l.id === 'fill' ? fill : lineSSR;
        return own ? {...l, metadata: {'map-jr:first-view': own}} : l;
    })});
/** Each group of the layer `id` has the step `step` and whole numbers. */
// (`firstView: true` applies `map-jr:first-view` of the style in `renderToSVG` (#4577).)
const checkLayer = (svg: string, id: string, step: number, what: string) => {
    const gs = groups(svg, id);
    assert.ok(gs.length > 0 && gs.every(g => g.numbers.length > 4), `${what}: the layer ${id} has paths`);
    for (const g of gs) {
        assert.ok(Math.abs(g.scale - step) < 1e-6, `${what}: a path unit of ${id} is ${step} px, not ${g.scale}`);
        assert.ok(g.numbers.every(n => /^-?\d+$/.test(n)), `${what}: the path data of ${id} has whole numbers only`);
    }
};
/** The widths in pixels of the clips of the groups of the layer `id` in a view without pitch: the width of the rectangle times the step of the group. */
const clipWidths = (svg: string, id: string) => {
    const layer = new RegExp(`<g data-layer="${id}"[^>]*>([\\s\\S]*?)</g></g>`).exec(svg)?.[1] ?? '';
    return [...layer.matchAll(/<g transform="matrix\(([^ ]+) ([^ ]+) [^)]*\)" clip-path="url\(#([^)]+)\)"/g)].map(m => {
        const w = +new RegExp(`<clipPath id="${m[3]}"><rect [^>]*width="([^"]+)"`).exec(svg)![1];
        return w * Math.hypot(+m[1], +m[2]);
    });
};

test('precision: a style sets it at its root and for a layer, and the option of the render comes first (#3711)', async () => {
    const root = {precision: 2};
    check((await renderToSVG({...view, firstView: true, style: styled(root)})).svg, 2, 'renderToSVG with a root precision of 2');
    check((await renderFirstView({...view, style: styled(root)})).html, 2, 'renderFirstView with a root precision of 2');
    // The value of the layer comes before the value of the style, and the other layer keeps the value of the style.
    let svg = (await renderToSVG({...view, firstView: true, style: styled(root, undefined, {precision: 0.5})})).svg;
    checkLayer(svg, 'line', 0.5, 'a line of precision 0.5 under a root of 2');
    checkLayer(svg, 'fill', 2, 'a fill under a root of 2');
    // The clip of each tile is in the path units of its layer: a tile of zoom 10 at zoom 10.4 is 512 * 2^0.4 pixels wide, and
    // the clip of an opaque layer reaches one pixel more (`wideClip` of svg.ts).
    for (const id of ['line', 'fill']) {
        const ws = clipWidths(svg, id);
        assert.ok(ws.length > 0 && ws.every(w => Math.abs(w - 512 * 2 ** 0.4 - 1) < 0.01), `the clips of ${id} are ${ws.join(', ')} px wide`);
    }
    // Without a root, the other layer has the default of the function.
    svg = (await renderToSVG({...view, firstView: true, style: styled(undefined, undefined, {precision: 1})})).svg;
    checkLayer(svg, 'line', 1, 'renderToSVG: a line of precision 1');
    checkLayer(svg, 'fill', 0.25, 'renderToSVG: a fill without precision');
    // `overrides` comes before the metadata of the layer.
    svg = (await renderToSVG({...view, firstView: true, style: styled(root, {precision: 0.5}), overrides: {fill: {precision: 1}}})).svg;
    checkLayer(svg, 'fill', 1, 'overrides before the metadata');
    checkLayer(svg, 'line', 2, 'the root without overrides');
    // `overrides: false` ignores the root too.
    check((await renderToSVG({...view, firstView: true, style: styled(root, {precision: 0.5}), overrides: false})).svg, 0.25, 'overrides: false');
    // In a view with pitch a layer rounds on the screen to its own step, and the other layer to the default of 0.5.
    svg = (await renderToSVG({...view, firstView: true, pitch: 40, style: styled(undefined, {precision: 2})})).svg;
    checkLayer(svg, 'fill', 2, 'a fill of precision 2 with pitch');
    checkLayer(svg, 'line', 0.5, 'a line without precision with pitch');
});

test('precision: the order is overrides, the option of the render, the layer, the root of the style, the default (#3711)', async () => {
    // 1. `overrides` of a layer comes before the option of the render, which the other layer keeps.
    let svg = (await renderToSVG({...view, firstView: true, style: styled(), overrides: {fill: {precision: 1}}, precision: 2})).svg;
    checkLayer(svg, 'fill', 1, 'overrides before the option');
    checkLayer(svg, 'line', 2, 'the option without overrides');
    svg = (await renderFirstView({...view, style: styled({precision: 0.5}, {precision: 0.5}), overrides: {line: {precision: 1}}, precision: 2})).html;
    checkLayer(svg, 'line', 1, 'renderFirstView: overrides before the option');
    checkLayer(svg, 'fill', 2, 'renderFirstView: the option before the layer and the root');
    // 2. The option of the render comes before `map-jr:first-view` of the layer.
    svg = (await renderToSVG({...view, firstView: true, style: styled(undefined, {precision: 0.5}), precision: 2})).svg;
    checkLayer(svg, 'fill', 2, 'the option before the layer');
    // 3. `map-jr:first-view` of the layer comes before the root of the style.
    svg = (await renderToSVG({...view, firstView: true, style: styled({precision: 2}, {precision: 0.5})})).svg;
    checkLayer(svg, 'fill', 0.5, 'the layer before the root');
    checkLayer(svg, 'line', 2, 'the root');
    // 4. The root of the style comes before the default of the function.
    check((await renderFirstView({...view, style: styled({precision: 0.5})})).html, 0.5, 'the root before the default');
});

test('precision: a line and its casing of another precision share no path (#3711)', async () => {
    const casing = {id: 'casing', type: 'line', source: 'g', filter: ['==', ['geometry-type'], 'LineString'], paint: {'line-color': '#000000', 'line-width': 3}};
    const two = (ssr?: object) => ({...style, layers: [style.layers[0], casing, {...style.layers[1], ...(ssr && {metadata: {'map-jr:first-view': ssr}})}]});
    assert.match((await renderToSVG({...view, firstView: true, style: two()})).svg, /<use xlink:href=/, 'a line and its casing of one precision share their path');
    const svg = (await renderToSVG({...view, firstView: true, style: two({precision: 1})})).svg;
    assert.doesNotMatch(svg, /<use xlink:href=/, 'a line and its casing of another precision share no path');
    checkLayer(svg, 'casing', 0.25, 'the casing');
    checkLayer(svg, 'line', 1, 'the line of precision 1');
});

test('precision: a line and its casing that draw with one step join as one group, wherever the step comes from (#3711)', async () => {
    // Two lines that meet at their ends with a turn of 40°: the round caps of the line join them and the butt caps of the casing
    // do not, so the two layers join as the casing allows and share one path only when they are in one group.
    const q = 360 / 512 / 2 ** 12, a = [[-80 * q, 0], [0, 0]], b = [[0, 0], [60 * Math.cos(0.7) * q, 60 * Math.sin(0.7) * q]];
    const two = (ssr?: object, root?: object) => ({version: 8, ...(root && {metadata: {'map-jr:first-view': root}}), sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [a, b].map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}}))}}}, layers: [
        {id: 'casing', type: 'line', source: 'g', ...(ssr && {metadata: {'map-jr:first-view': ssr}}), layout: {'line-cap': 'butt'}, paint: {'line-color': '#000000', 'line-width': 8}},
        {id: 'line', type: 'line', source: 'g', layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': '#ffffff', 'line-width': 4}}]});
    const at = {center: [0, 0] as [number, number], zoom: 12, width: 300, height: 300};
    assert.match((await renderFirstView({...at, style: two({minSize: 0.5})})).html, /<use href=/, 'one group without a step of its own');
    assert.match((await renderFirstView({...at, style: two({minSize: 0.5}), precision: 1})).html, /<use href=/, 'the option, and a casing with minSize');
    assert.match((await renderFirstView({...at, style: two({precision: 2}), precision: 2})).html, /<use href=/, 'the option, and a casing of the same step');
    assert.match((await renderFirstView({...at, style: two({minSize: 0.5}, {precision: 2})})).html, /<use href=/, 'the root, and a casing with minSize');
    assert.match((await renderFirstView({...at, style: two({precision: 1})})).html, /<use href=/, 'the default of renderFirstView, and a casing of 1');
    assert.match((await renderToSVG({...at, firstView: true, style: two({precision: 0.25})})).svg, /<use xlink:href=/, 'the default of renderToSVG, and a casing of 0.25');
    assert.doesNotMatch((await renderFirstView({...at, style: two({precision: 2})})).html, /<use href=/, 'a casing of another step');
});

test('precision: an unknown key or a bad value of map-jr:first-view warns in the same words at the root and in a layer (#3711)', async () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        // The bad values are ignored: the layers have the default of renderToSVG.
        check((await renderToSVG({...view, firstView: true, style: styled({precison: 2, precision: '2'}, {precison: 1, precision: 20})})).svg, 0.25, 'bad values');
    } finally { console.warn = warn; }
    const layerKeys = '"hidden", "filter", "minzoom", "maxzoom", "paint", "layout", "simplify", "minSize", "precision"';
    for (const [where, keys] of [['metadata["map-jr:first-view"] of the style', '"precision", "simplify", "minSize", "tileZoomOffset"'], ['metadata["map-jr:first-view"] of the layer "fill"', layerKeys]]) {
        const text = `[map-jr-gl] E3711 server render: ${where} has the key "precison", which the server render does not read, so it has no effect. Did you mean "precision"? Write one of ${keys}.`;
        assert.ok(warnings.includes(text), `${where}: ${warnings.join('\n')}`);
    }
    assert.ok(warnings.includes('[map-jr-gl] E13711 server render: "precision" in metadata["map-jr:first-view"] of the style is the string "2", so the render ignores it. Write a step in pixels from 0.01 to 10, for example "precision": 0.5.'), warnings.join('\n'));
    assert.ok(warnings.includes('[map-jr-gl] E13711 server render: "precision" in metadata["map-jr:first-view"] of the layer "fill" is 20, so the render ignores it. Write a step in pixels from 0.01 to 10, for example "precision": 0.5.'), warnings.join('\n'));
});

test('precision: a map-jr:first-view that is no object warns and is ignored, at the root, in a layer and in overrides (#3711)', async () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        for (const [value, text] of [['precision', 'the string "precision"'], [5, '5'], [null, 'null'], [['a'], 'an array of 1 values'], [true, 'true']] as const) {
            warnings.length = 0;
            const s = {...style, metadata: {'map-jr:first-view': value}, layers: [{...style.layers[0], metadata: {'map-jr:first-view': value}}, style.layers[1]]};
            check((await renderToSVG({...view, firstView: true, style: s, overrides: {line: value as object}})).svg, 0.25, `map-jr:first-view ${text}`);
            const at = (where: string) => `[map-jr-gl] E23711 server render: ${where} is ${text}, so the render ignores it. Write an object, for example {"precision": 2}.`;
            assert.deepEqual(warnings, [at('metadata["map-jr:first-view"] of the style'), at('metadata["map-jr:first-view"] of the layer "fill"'), at('overrides["line"]')]);
        }
    } finally { console.warn = warn; }
});

test('precision: the warnings of map-jr:first-view are once for each place and key in a render, at most 20, and short (#3711)', async () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        // 300 layers with the same 50 unknown keys: one warning for each key of a layer, and at most 20 in all.
        const ssr = Object.fromEntries(Array.from({length: 50}, (_, i) => ['k' + i, 1]));
        const many = {version: 8, sources: {}, layers: Array.from({length: 300}, (_, i) => ({id: 'l' + i, type: 'background', metadata: {'map-jr:first-view': ssr}, paint: {'background-color': '#ffffff'}}))};
        await renderToSVG({...view, firstView: true, style: many});
        assert.equal(warnings.length, 20, `${warnings.length} warnings`);
        assert.equal(new Set(warnings.map(w => /key "(\w+)"/.exec(w)![1])).size, 20, 'each key warns once');
        // Two layers with one unknown key: one warning, which names the first layer.
        warnings.length = 0;
        await renderToSVG({...view, firstView: true, style: {...many, layers: many.layers.slice(0, 2).map(l => ({...l, metadata: {'map-jr:first-view': {precison: 1}}}))}});
        assert.deepEqual(warnings.map(w => w.slice(0, 87)), ['[map-jr-gl] E3711 server render: metadata["map-jr:first-view"] of the layer "l0" has th']);
        // A long key and a long id of a layer are cut to 40 characters, and a long key gets no suggestion.
        warnings.length = 0;
        const long = 'precision' + 'x'.repeat(1e5), id = 'i'.repeat(1e5);
        await renderToSVG({...view, firstView: true, style: {version: 8, sources: {}, metadata: {'map-jr:first-view': {[long]: 1}}, layers: [{id, type: 'background', metadata: {'map-jr:first-view': {[long]: 1}}}]}});
        assert.equal(warnings.length, 2, warnings.join('\n'));
        assert.ok(warnings.every(w => w.length < 400 && !w.includes('Did you mean')), warnings.join('\n'));
    } finally { console.warn = warn; }
});
