// Unit tests for raster layers on image, video and canvas sources in the server render (#3179).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const corners = [[-10, 10], [10, 10], [10, -10], [-10, -10]];
const styleWith = (source: object) => ({
    version: 8,
    sources: {pic: source},
    layers: [
        {id: 'paper', type: 'background', paint: {'background-color': '#123456'}},
        {id: 'photo', type: 'raster', source: 'pic', paint: {'raster-opacity': 0.5}},
    ],
});
const base = {center: [0, 0] as [number, number], zoom: 2, width: 400, height: 300, fetch: async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); }};

async function render(o: any): Promise<{svg: string; warnings: string[]}> {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (...a: unknown[]) => { warnings.push(a.join(' ')); };
    try { return {svg: (await renderToSVG(o)).svg, warnings}; } finally { console.warn = warn; }
}

test('a raster layer on an image source draws the image at its coordinates, and the other layers', async () => {
    const {svg, warnings} = await render({...base, style: styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: corners})});
    assert.deepEqual(warnings, []);
    assert.match(svg, /fill="#123456"/);
    const m = /<image xlink:href="https:\/\/example\.com\/photo\.png" width="1" height="1" preserveAspectRatio="none" transform="matrix\(([^)]*)\)"\/>/.exec(svg);
    assert.ok(m, svg);
    // (The raster-opacity is in the color matrix of the layer, #3358.)
    assert.match(svg, /<feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0.5 0"\/>/);
    // At zoom 2 the world is 2048 px wide: 20 degrees of longitude are 113.78 px, centered on the middle of the 400 by 300 view.
    const [a, b, c, d, e, f] = m[1].split(' ').map(Number);
    assert.ok(Math.abs(a - 113.78) < 0.02 && b === 0 && c === 0 && d > 113 && d < 116, m[1]);
    assert.ok(Math.abs(e - (200 - 56.89)) < 0.02 && Math.abs(f + d / 2 - 150) < 0.02, m[1]);
});

test('an image source across the antimeridian is drawn at the copy of the world nearest the center', async () => {
    const {svg} = await render({...base, center: [179, 0], style: styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: corners.map(([x, y]) => [x - 180, y])})});
    // The first corner (190 W, the same as 170 E) is 9 degrees west of the center: 51.2 px left of the middle.
    const e = Number(/transform="matrix\(\S+ \S+ \S+ \S+ (\S+)/.exec(svg)?.[1]);
    assert.ok(Math.abs(e - (200 - 51.2)) < 0.02, String(e));
});

test('an image source is drawn in each copy of the world that the view shows, as the map draws it', async () => {
    const matrices = (svg: string) => [...svg.matchAll(/<image xlink:href="https:\/\/example\.com\/photo\.png"[^>]*matrix\(([^)]*)\)/g)].map(m => m[1].split(' ').map(Number));
    // An image of the whole world, at a center of 0: at zoom 1 the world is 1024 px wide, from -312 to 712 px in a view 400 px wide.
    const world = await render({...base, zoom: 1, style: styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: [[-180, 80], [180, 80], [180, -80], [-180, -80]]})});
    assert.deepEqual(matrices(world.svg).map(([a, , , , e]) => [a, e]), [[1024, -312]]);
    // At zoom 0 the world is 512 px wide, and a view 1500 px wide shows three copies of it.
    const wide = await render({...base, zoom: 0, width: 1500, style: styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: corners})});
    assert.deepEqual(matrices(wide.svg).map(m => Math.round(m[4])), [224, 736, 1248]);
});

test('with inlineImages, an image source whose image answers 404 or 204 is left out with the warning E3203, and the render continues (#3203)', async () => {
    for (const status of [404, 204]) {
        const fetch = async () => new Response(null, {status});
        const {svg, warnings} = await render({...base, fetch, inlineImages: true, style: styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: corners})});
        assert.deepEqual(warnings, ['[map-jr-gl] E3203 server render: the image source "pic" is not drawn, because the request for https://example.com/photo.png found no image (HTTP 404 or 204). Check the "url" of the source.']);
        assert.match(svg, /fill="#123456"/);
        assert.doesNotMatch(svg, /<image/);
    }
});

test('with inlineImages, an image source whose image answers another error status rejects the render, as a tile does', async () => {
    const fetch = async () => new Response('', {status: 500});
    await assert.rejects(render({...base, fetch, inlineImages: true, style: styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: corners})}), /E1163 .*https:\/\/example\.com\/photo\.png failed: HTTP 500/);
});

test('with inlineImages, the image of an image source is a data URI', async () => {
    const fetch = async () => new Response(new Uint8Array([1, 2, 3]), {headers: {'content-type': 'image/png'}});
    const {svg} = await render({...base, fetch, inlineImages: true, style: styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: corners})});
    assert.match(svg, /<image xlink:href="data:image\/png;base64,AQID"/);
});

test('an image source on the globe is drawn in cells on the globe, as the map draws it (#3365)', async () => {
    // The fixture projection/globe/image: an image of the whole world (turned upside down) from 80 S to 80 N, in a view 64 by 256 px.
    const {svg, warnings} = await render({center: [0, 45], zoom: 0.5, width: 64, height: 256, fetch: base.fetch, style: {...styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: [[-270, -80], [90, -80], [90, 80], [-270, 80]]}), projection: {type: 'globe'}}});
    assert.deepEqual(warnings, []);
    // The image is in <defs> with the unit of a cell (16 cells across the world, 14 from 80 S to 80 N), and each cell in front of
    // the horizon is two triangles.
    assert.match(svg, /<image id="r\d+" xlink:href="https:\/\/example\.com\/photo\.png" width="16" height="1[34]" preserveAspectRatio="none"\/>/);
    // (The first triangle of a cell, clip `t0`, has its first corner as the translation of its map.)
    const corners = [...svg.matchAll(/<g transform="matrix\(([^)]*)\)" clip-path="url\(#t0\)"><use xlink:href="#r\d+"/g)].map(m => m[1].split(' ').map(Number).slice(4));
    assert.ok(corners.length > 50, String(corners.length));
    // The cells reach the left, right and bottom edges of the globe, which fills the view from side to side.
    const xs = corners.map(c => c[0]), ys = corners.map(c => c[1]);
    assert.ok(Math.min(...xs) < 2 && Math.max(...xs) > 62 && Math.max(...ys) > 230, `${Math.min(...xs)} ${Math.max(...xs)} ${Math.max(...ys)}`);
});

test('an image source on the globe whose corners are not a parallelogram in Mercator is left out with the warning E2434', async () => {
    const {svg, warnings} = await render({...base, zoom: 1, style: {...styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: [[-10, 10], [10, 10], [20, -10], [-10, -10]]}), projection: {type: 'globe'}}});
    assert.equal(warnings.length, 1, warnings.join('\n'));
    assert.match(warnings[0], /E2434 .*"photo".*does not draw image sources whose corners are not a parallelogram in Mercator\./);
    assert.doesNotMatch(svg, /example\.com/);
});

test('an image source in a view with pitch is drawn in the cells of the tiles of the view that it reaches (#3608)', async () => {
    // At zoom 2 a tile has cells of 11.25 degrees, and the image (20 by 20 degrees about the point 0, 0) reaches 2 by 2 of them.
    const {svg, warnings} = await render({...base, pitch: 50, style: styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: corners})});
    assert.deepEqual(warnings, []);
    assert.match(svg, /<image id="r\d+" xlink:href="https:\/\/example\.com\/photo\.png" width="1" height="1" preserveAspectRatio="none"\/>/);
    assert.equal([...svg.matchAll(/clip-path="url\(#t[01]\)"><use xlink:href="#r\d+"/g)].length, 8);
    // A large image at a high zoom has the cells of the tiles of the view only: 8 by 8 cells, 128 triangles, for each tile.
    const big = await render({...base, zoom: 12, pitch: 50, style: styleWith({type: 'image', url: 'https://example.com/photo.png', coordinates: corners})});
    assert.deepEqual(big.warnings, []);
    const n = [...big.svg.matchAll(/clip-path="url\(#t[01]\)"><use xlink:href="#r\d+"/g)].length;
    assert.ok(n >= 2 * 128 && n % 128 === 0 && n <= 20 * 128, String(n));
});

test('a video source, a canvas source and an image source whose corners are not a parallelogram are left out with the warning E2434', async () => {
    const cases: [object, object, RegExp][] = [
        [{type: 'video', urls: ['https://example.com/clip.mp4'], coordinates: corners}, {}, /does not draw video sources\./],
        [{type: 'canvas', canvas: 'c', coordinates: corners}, {}, /does not draw canvas sources\./],
        [{type: 'image', url: 'https://example.com/photo.png', coordinates: [[-10, 10], [10, 10], [20, -10], [-10, -10]]}, {pitch: 50}, /does not draw image sources whose corners are not a parallelogram in Mercator\./],
    ];
    for (const [source, view, kind] of cases) {
        const {svg, warnings} = await render({...base, ...view, style: styleWith(source)});
        assert.equal(warnings.length, 1, warnings.join('\n'));
        assert.match(warnings[0], /^\[map-jr-gl\] E2434 server render: the layer "photo" is not drawn/);
        assert.match(warnings[0], kind);
        assert.match(svg, /fill="#123456"/);
        assert.doesNotMatch(svg, /example\.com/);
    }
});
