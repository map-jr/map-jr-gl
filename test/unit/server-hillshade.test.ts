// The server render draws a `hillshade` layer as one PNG image for each elevation tile, shaded as the map's shaders shade
// it (#3210), and a `color-relief` layer the same way, colored as the map's shader colors it (#647).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync, inflateSync} from 'node:zlib';
import {renderFirstView, renderToSVG} from '../../src/server.ts';
import {shadeTile, reliefTile, encodePNG, tileImage} from '../../src/server/hillshade.ts';
import {compileLayer} from '../../src/style/style.ts';
import {MERCATOR} from '../../src/geo/geo.ts';
import {decodePNG} from '../../src/server/webp.ts';

(globalThis as any).__DEV__ = false;

/** A PNG image of 8-bit RGB pixels without filters. */
function png(width: number, height: number, color: (x: number, y: number) => number[]) {
    const raw = new Uint8Array(height * (width * 3 + 1));
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) raw.set(color(x, y), y * (width * 3 + 1) + 1 + x * 3);
    const crc = (b: Uint8Array) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ 0xedb88320 & -(c & 1); } return ~c >>> 0; };
    const chunk = (type: string, data: Uint8Array) => {
        const out = new Uint8Array(12 + data.length), view = new DataView(out.buffer);
        view.setUint32(0, data.length); out.set(new TextEncoder().encode(type), 4); out.set(data, 8); view.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)));
        return out;
    };
    const head = new Uint8Array(13);
    new DataView(head.buffer).setUint32(0, width); new DataView(head.buffer).setUint32(4, height);
    head[8] = 8; head[9] = 2;
    return Buffer.concat([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]);
}

/** The RGBA pixels of a PNG image that `encodePNG` wrote (gray with alpha or RGBA, the filter "Up"), and its CRCs checked. */
function readPNG(b: Uint8Array) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), w = v.getUint32(16), h = v.getUint32(20), ch = b[25] === 4 ? 2 : 4;
    let o = 8, idat = new Uint8Array();
    while (o < b.length) {
        const len = v.getUint32(o), type = String.fromCharCode(...b.subarray(o + 4, o + 8));
        const crc = (x: Uint8Array) => { let c = ~0; for (const n of x) { c ^= n; for (let k = 0; k < 8; k++) c = c >>> 1 ^ 0xedb88320 & -(c & 1); } return ~c >>> 0; };
        assert.equal(v.getUint32(o + 8 + len), crc(b.subarray(o + 4, o + 8 + len)), `the CRC of ${type}`);
        if (type === 'IDAT') idat = b.slice(o + 8, o + 8 + len);
        o += len + 12;
    }
    const raw = inflateSync(idat), out = new Uint8Array(w * h * 4), stride = w * ch + 1;
    for (let y = 0; y < h; y++) {
        assert.equal(raw[y * stride], 2);
        for (let x = 0; x < w; x++) for (let m = 0; m < 4; m++) {
            const q = (y * w + x) * 4 + m, c = ch === 2 ? (m === 3 ? 1 : 0) : m;
            out[q] = raw[y * stride + 1 + x * ch + c] + (y ? out[q - w * 4] : 0);
        }
    }
    return {w, h, data: out};
}

// An elevation tile (terrarium) of a plane that rises by `rise` meters for each pixel to the east.
const terrarium = (e: number) => { const v = e + 32768; return [Math.floor(v / 256), Math.floor(v) % 256, Math.round(v % 1 * 256) % 256]; };
const plane = (rise: number, size = 16) => { const px = new Uint8Array(size * size * 4); for (let k = 0; k < size * size; k++) px.set([...terrarium(1000 + rise * (k % size)), 255], k * 4); return px; };
/** The image of a tile of 16 pixels, shaded at one pixel for each pixel. */
const shade = (...a: Parameters<typeof shadeTile>) => tileImage(shadeTile(...a), 16, 16, 1).data;
const layer = (paint: object = {}) => compileLayer({id: 'h', type: 'hillshade', source: 'dem', paint} as any)!;

/** The color of the method `standard` of the map's shader for the slope `dx` of a plane that rises to the east, with the defaults. */
function standard(dx: number, z: number, y: number, row: number, size: number) {
    // (The prepare shader: the Sobel sum of a plane is 8 times the rise, over the meters of a pixel; it is kept in 8 bits.)
    const factor = z < 2 ? 0.4 : z < 4.5 ? 0.35 : 0.3, ex = z < 15 ? (z - 15) * factor : 0;
    const stored = Math.round(Math.min(1, Math.max(0, 8 * dx * size / 2 ** (ex + 28.2562 - z) / 8 + 128 / 255)) * 255);
    const n = 2 ** z, lat = (t: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * t))) * 180 / Math.PI, top = lat(y / n), bottom = lat((y + 1) / n);
    const deriv = (stored - 128) / 255 * 8 / Math.cos(((top - bottom) * (1 - (row + 0.5) / size) + bottom) * Math.PI / 180);
    // (The fragment shader, with exaggeration 0.5, the light from 335 degrees, black shadow, white highlight and black accent.)
    const aspect = Math.atan2(0, -deriv), shade = Math.abs(((aspect + 335 * Math.PI / 180) / Math.PI + 1.5) % 2 - 1);
    const slope = Math.atan(0.625 * Math.abs(deriv)), k = Math.sin(slope), accent = 1 - Math.cos(slope);
    const alpha = accent * (1 - k) + k;
    return {gray: shade * k / alpha * 255, alpha: alpha * 255};
}

test('a plane of the elevation tile is shaded as the shader of the map shades it', () => {
    for (const [z, y, rise] of [[12, 1500, 300], [12, 1500, -200], [8, 90, 2000], [5, 11, 2000]]) {
        const px = shade(layer(), z, 0, MERCATOR, z, y, 16, 16, plane(rise), 'terrarium');
        for (const [i, j] of [[5, 2], [8, 8], [10, 13]]) {
            const want = standard(rise, z, y, j, 16), q = (j * 16 + i) * 4;
            assert.ok(Math.abs(px[q + 3] - want.alpha) <= 5, `alpha at ${z}/${y} ${i},${j}: ${px[q + 3]}, the map ${want.alpha}`);
            assert.ok(Math.abs(px[q] - want.gray) <= 5 && px[q] === px[q + 1] && px[q] === px[q + 2], `gray at ${z}/${y} ${i},${j}: ${px[q]}, the map ${want.gray}`);
        }
    }
    // Flat ground has no shade, and a steeper slope is darker or lighter by the side that faces the light.
    assert.equal(shade(layer(), 12, 0, MERCATOR, 12, 1500, 16, 16, plane(0), 'terrarium')[8 * 64 + 35], 0);
    // The light comes from the north-west at 335 degrees: a plane that rises to the east faces it, and one that rises to the west turns away.
    const east = shade(layer(), 12, 0, MERCATOR, 12, 1500, 16, 16, plane(300), 'terrarium'), west = shade(layer(), 12, 0, MERCATOR, 12, 1500, 16, 16, plane(-300), 'terrarium');
    assert.ok(east[8 * 64 + 32] > west[8 * 64 + 32], `${east[8 * 64 + 32]} ${west[8 * 64 + 32]}`);
    // `hillshade-illumination-anchor: viewport` turns the light with the bearing, and `map` does not.
    const turned = (anchor: string) => shade(layer({'hillshade-illumination-anchor': anchor}), 12, 180, MERCATOR, 12, 1500, 16, 16, plane(300), 'terrarium')[8 * 64 + 32];
    assert.equal(turned('map'), east[8 * 64 + 32]);
    assert.equal(turned('viewport'), west[8 * 64 + 32]);
});

test('the PNG image has the pixels of the shading, gray with alpha when every pixel is gray', async () => {
    const gray = shade(layer(), 12, 0, MERCATOR, 12, 1500, 16, 16, plane(300), 'terrarium');
    const one = await encodePNG(16, 16, gray);
    assert.equal(one[25], 4);
    assert.deepEqual(readPNG(one).data, gray);
    const colored = shade(layer({'hillshade-highlight-color': '#ff0', 'hillshade-shadow-color': '#00f', 'hillshade-method': 'multidirectional'}), 12, 0, MERCATOR, 12, 1500, 16, 16, plane(-300), 'terrarium');
    const two = await encodePNG(16, 16, colored);
    assert.equal(two[25], 6);
    assert.deepEqual(readPNG(two).data, colored);
});

const style = (layers: object[], terrain?: object) => ({
    version: 8,
    sources: {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256}},
    layers, ...terrain && {terrain},
});
const view = {center: [10, 46] as [number, number], zoom: 10, width: 300, height: 200};
// A view of two tiles of zoom 11 side by side, a pixel short of each outer edge, so that the image of each is the whole tile (the part of a tile outside the view is not encoded, #3568).
const whole = {center: [10.01953125, 46.01222384063236] as [number, number], zoom: 10, width: 510, height: 254};
const tile = png(16, 16, (x, y) => terrarium(1000 + 30 * Math.sin(x / 2) + 20 * y));
const images = (svg: string) => [...svg.matchAll(/<image[^>]* (?:xlink:)?href="data:image\/png;base64,([^"]+)"/g)].map(m => Buffer.from(m[1], 'base64'));

async function render(options: object) {
    const told: string[] = [], urls: string[] = [], warn = console.warn;
    console.warn = (m: string) => { told.push(m); };
    try {
        const out = await renderToSVG({...view, fetch: (async (u: RequestInfo | URL) => { urls.push(String(u)); return new Response(tile as BodyInit); }) as typeof fetch, ...options} as any);
        return {svg: out.svg, told, urls};
    } finally { console.warn = warn; }
}

test('a hillshade layer is drawn as an image for each elevation tile, without the warning E2434', async () => {
    const {svg, told, urls} = await render({style: style([{id: 'hills', type: 'hillshade', source: 'dem'}]), ...whole});
    assert.deepEqual(told, []);
    assert.deepEqual(urls.sort(), ['https://dem.test/11/1080/728.png', 'https://dem.test/11/1081/728.png']);
    const pngs = images(svg);
    assert.equal(pngs.length, 2);
    // The image of a tile is the shading of its pixels at the zoom of the view.
    // (The image has one more pixel on each side, shaded from the neighbor tile; the pixels inside it, away from the neighbor, are those of the tile.)
    const shaded = shade(layer(), 10, 0, MERCATOR, 11, 728, 16, 16, (await decodePNG(tile)).data, 'terrarium'), got = readPNG(new Uint8Array(pngs[0]));
    assert.equal(got.w, 18);
    for (let y = 2; y < 14; y++) assert.deepEqual(got.data.subarray(((y + 1) * 18 + 3) * 4, ((y + 1) * 18 + 15) * 4), shaded.subarray((y * 16 + 2) * 4, (y * 16 + 14) * 4));
    assert.match(svg, /<g data-layer="hills">/);
});

test('two hillshade layers of one source load each elevation tile once, and each has its own images', async () => {
    const {svg, urls} = await render({style: style([{id: 'a', type: 'hillshade', source: 'dem'}, {id: 'b', type: 'hillshade', source: 'dem', paint: {'hillshade-shadow-color': '#f00'}}])});
    assert.equal(urls.length, 2);
    const pngs = images(svg);
    assert.equal(pngs.length, 4);
    assert.notDeepEqual(pngs[0], pngs[2]);
});

// The stops of a color-relief layer: black at 1000 m, red at half alpha at 1100 m, blue at 1300 m.
const relief = (paint: object = {}) => compileLayer({id: 'r', type: 'color-relief', source: 'dem', paint: {'color-relief-color': ['interpolate', ['linear'], ['elevation'], 1000, '#000', 1100, 'rgba(255, 0, 0, 0.5)', 1300, '#00f'], ...paint}} as any)!;
/** The color (RGBA, premultiplied, 0 to 255) that the map's shader gives the elevation `e` with these stops, times `opacity`. */
function ramp(e: number, opacity = 1) {
    const mix = (a: number[], b: number[], t: number) => a.map((v, m) => (v + (b[m] - v) * t) * opacity);
    return e <= 1000 ? mix([0, 0, 0, 255], [0, 0, 0, 255], 0) : e <= 1100 ? mix([0, 0, 0, 255], [127.5, 0, 0, 127.5], (e - 1000) / 100) : e <= 1300 ? mix([127.5, 0, 0, 127.5], [0, 0, 255, 255], (e - 1100) / 200) : mix([0, 0, 255, 255], [0, 0, 255, 255], 0);
}

test('a color-relief pixel has the linear mix of the colors of the two stops around its elevation, times color-relief-opacity, as in the map', () => {
    for (const opacity of [1, 0.4]) {
        const o = reliefTile(relief({'color-relief-opacity': opacity}), 10, 16, 16, plane(25), 'terrarium');
        for (const i of [0, 2, 5, 9, 15]) {
            const want = ramp(1000 + 25 * i, opacity), q = (3 * 16 + i) * 4;
            for (let m = 0; m < 4; m++) assert.ok(Math.abs(o[q + m] * 255 - want[m]) <= 1, `channel ${m} at ${1000 + 25 * i} m, opacity ${opacity}: ${o[q + m] * 255}, the map ${want[m]}`);
        }
    }
    // (A pixel past the edge is that of the neighbor tile.)
    const edge = reliefTile(relief(), 10, 16, 16, plane(0), 'terrarium', () => plane(0).fill(0).map((_, k) => [...terrarium(1300), 255][k % 4]), 1);
    assert.deepEqual([...edge.subarray(0, 4)].map(v => Math.round(v * 255)), [0, 0, 255, 255]);
    assert.deepEqual([...edge.subarray(18 * 4 + 4, 18 * 4 + 8)].map(v => Math.round(v * 255)), [0, 0, 0, 255]);
});

test('a color-relief layer is drawn as an image for each elevation tile, without the warning E2434, and a heatmap keeps it', async () => {
    const {svg, told, urls} = await render({style: style([{id: 'r', type: 'color-relief', source: 'dem', paint: {'color-relief-opacity': 0.5, 'color-relief-color': ['interpolate', ['linear'], ['elevation'], 1000, '#000', 1100, 'rgba(255, 0, 0, 0.5)', 1300, '#00f']}}]), ...whole});
    assert.deepEqual(told, []);
    assert.deepEqual(urls.sort(), ['https://dem.test/11/1080/728.png', 'https://dem.test/11/1081/728.png']);
    const pngs = images(svg);
    assert.equal(pngs.length, 2);
    assert.match(svg, /<g data-layer="r">/);
    // The image has one more pixel on each side; inside, each pixel has the color of the elevation of the tile there,
    // not premultiplied, in steps of 8 of 255 (tileImage).
    const got = readPNG(new Uint8Array(pngs[0]));
    assert.equal(got.w, 18);
    for (const [x, y] of [[2, 3], [7, 7], [12, 10]]) {
        const want = ramp(1000 + 30 * Math.sin(x / 2) + 20 * y, 0.5), q = ((y + 1) * 18 + x + 1) * 4, a = want[3];
        const color = [...[0, 1, 2].map(m => want[m] / a * 255), a];
        for (let m = 0; m < 4; m++) assert.ok(Math.abs(got.data[q + m] - color[m]) <= 5, `channel ${m} at ${x},${y}: ${got.data[q + m]}, the map ${color[m]}`);
    }
    const heat = await render({style: {...style([{id: 'heat', type: 'heatmap', source: 'p'}]), sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}}});
    assert.match(heat.told.join('\n'), /E2434 server render: the layer "heat" is not drawn, because the server render does not draw heatmap layers/);
});

test('"simplify" of a color-relief layer is the size of a colored pixel in pixels of the view', async () => {
    // (A tile of 16 pixels covers 256 pixels of the view: 32 pixels of the view are 2 pixels of the tile, and the image has
    // 8 pixels for the tile and one on each side.)
    const one = images((await render({style: style([{id: 'r', type: 'color-relief', source: 'dem', paint: {'color-relief-color': ['interpolate', ['linear'], ['elevation'], 1000, '#000', 1300, '#00f']}}]), ...whole, overrides: {r: {simplify: 32}}})).svg);
    assert.equal(readPNG(new Uint8Array(one[0])).w, 10);
});

test('with 3D terrain on the same source, the hillshade is drawn on the ground from the tiles of the ground', async () => {
    const {svg, told, urls} = await render({style: style([{id: 'hills', type: 'hillshade', source: 'dem'}], {source: 'dem', exaggeration: 1}), pitch: 40});
    assert.deepEqual(told, []);
    // (Each tile is requested once, for the ground and the hillshade.)
    assert.equal(new Set(urls).size, urls.length);
    // (The server draws the tiles on the ground into one image of the view, #3637.)
    assert.equal(images(svg).length, 1);
    assert.match(svg, /<image xlink:href="data:image\/png;base64,[^"]+" width="300" height="200"/);
});

test('an elevation tile of a hillshade follows the rule of a raster tile: 404 is empty, another status rejects', async () => {
    const hills = style([{id: 'hills', type: 'hillshade', source: 'dem'}]);
    const missing = await renderToSVG({...view, style: hills, fetch: (async () => new Response(null, {status: 404})) as typeof fetch} as any);
    assert.equal(images(missing.svg).length, 0);
    await assert.rejects(renderToSVG({...view, style: hills, fetch: (async () => new Response('no', {status: 500})) as typeof fetch} as any), /E1163/);
});

test('"simplify" of a hillshade layer is the size of a shaded pixel in pixels of the view, and the edges of the image stay those of the tile', async () => {
    const big = png(256, 256, (x, y) => terrarium(1000 + 30 * Math.sin(x / 9) + 20 * Math.cos(y / 7)));
    const sized = async (simplify?: number) => {
        const out = await renderToSVG({...whole, style: style([{id: 'hills', type: 'hillshade', source: 'dem'}]), ...simplify && {overrides: {hills: {simplify}}}, fetch: (async () => new Response(big as BodyInit)) as typeof fetch} as any);
        return images(out.svg).map(b => readPNG(new Uint8Array(b)));
    };
    // (A tile of zoom 11 covers 256 pixels of the view at zoom 10. The image has one more pixel on each side, shaded from the
    // neighbor tile, so it is (256 + 2 f) / f pixels wide, rounded up.)
    const [one] = await sized(), [two] = await sized(2), [three] = await sized(3), [four] = await sized(4);
    // (The default of renderToSVG is 1, full detail.)
    assert.equal(one.w, 258);
    assert.equal(two.w, 130);
    assert.equal(three.w, 88);
    assert.equal(four.w, 66);
    assert.ok(four.data.length * 8 < one.data.length);
    // The default of renderFirstView is 3, because its bytes are in the page (the owner's decision in #3210), and a simplify
    // of the layer applies there too.
    const first = async (overrides?: object) => images((await renderFirstView({...whole, style: style([{id: 'hills', type: 'hillshade', source: 'dem'}]), overrides, fetch: (async () => new Response(big as BodyInit)) as typeof fetch} as any)).html).map(b => readPNG(new Uint8Array(b)).w);
    assert.deepEqual([...new Set(await first())], [88]);
    assert.deepEqual([...new Set(await first({hills: {simplify: 1}}))], [258]);
    // `simplify` at the root of the style is for fills and lines, and leaves the shaded pixels of a hillshade as they are (#3711):
    // with `firstView` (#4577), the hillshade keeps the default 3 of a first view, also with a root `simplify` of 4 or of `firstView`.
    const rooted = async (root: object | undefined, firstView: unknown) => images((await renderToSVG({...whole, style: {...style([{id: 'hills', type: 'hillshade', source: 'dem'}]), ...(root && {metadata: {'map-jr:first-view': root}})}, firstView, fetch: (async () => new Response(big as BodyInit)) as typeof fetch} as any)).svg).map(b => readPNG(new Uint8Array(b)).w);
    assert.deepEqual([...new Set(await rooted(undefined, true))], [88]);
    assert.deepEqual([...new Set(await rooted({simplify: 4}, true))], [88]);
    assert.deepEqual([...new Set(await rooted(undefined, {simplify: 1}))], [88]);
    assert.deepEqual(await rooted({simplify: 4}, undefined), [258, 258]);
    // Each pixel is the mean of a square of 4 by 4 pixels of the tile, on a grid that starts at the edge of the tile. (The
    // pixels at the edges also have the slopes of the neighbor tile, so the comparison leaves them out.)
    const inner = tileImage(shadeTile(layer(), 10, 0, MERCATOR, 11, 728, 256, 256, (await decodePNG(big)).data, 'terrarium'), 256, 256, 4).data;
    for (let y = 2; y < 62; y++) assert.deepEqual(four.data.subarray(((y + 1) * 66 + 3) * 4, ((y + 1) * 66 + 63) * 4), inner.subarray((y * 64 + 2) * 4, (y * 64 + 62) * 4), `row ${y}`);
});

test('"hidden" in overrides leaves a hillshade layer out with no request and no warning', async () => {
    const {svg, told, urls} = await render({style: style([{id: 'hills', type: 'hillshade', source: 'dem'}]), overrides: {hills: {hidden: true}}});
    assert.deepEqual([told, urls, images(svg).length], [[], [], 0]);
});

test('a hillshade requests no elevation tile outside the "bounds" of its source, and draws no image there (#3679)', async () => {
    const bounded = (bounds: number[], terrain?: object) => { const s = style([{id: 'hills', type: 'hillshade', source: 'dem'}], terrain); return {...s, sources: {dem: {...s.sources.dem, bounds}}}; };
    for (const terrain of [undefined, {source: 'dem', exaggeration: 1}]) {
        const away = await render({style: bounded([-120, -10, -110, 0], terrain), ...terrain && {pitch: 40}});
        assert.deepEqual([away.urls, images(away.svg).length], [[], 0], `terrain: ${!!terrain}`);
    }
    // Bounds that hold the view change nothing, and bounds that hold one of the two tiles of the view load only that tile.
    assert.deepEqual((await render({style: bounded([9, 45, 11, 47]), ...whole})).urls.sort(), ['https://dem.test/11/1080/728.png', 'https://dem.test/11/1081/728.png']);
    const half = await render({style: bounded([9, 45, 10.01, 47]), ...whole});
    assert.deepEqual([half.urls, images(half.svg).length], [['https://dem.test/11/1080/728.png'], 1]);
});

test('in a view without bearing, the hillshade tiles meet on whole pixels, so that no light line shows between them', async () => {
    // (At a fractional zoom and center, the edges of the tiles fall between pixels. A clip edge there is drawn part covered on
    // both sides, which showed a light line along each edge of the tiles of a hillshade, whose images cannot overlap.)
    const {svg} = await render({style: style([{id: 'hills', type: 'hillshade', source: 'dem'}]), zoom: 10.37, center: [10.0123, 46.0456], width: 700, height: 500});
    const clips = new Map([...svg.matchAll(/<clipPath id="(c\d+)"><rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"\/><\/clipPath>/g)].map(m => [m[1], m.slice(2).map(Number)]));
    const boxes = [...svg.matchAll(/<g transform="matrix\(([^)]*)\)" clip-path="url\(#(c\d+)\)"><image /g)].map(m => {
        const [a, , , d, e, f] = m[1].split(' ').map(Number), [x, y, w, h] = clips.get(m[2])!;
        return [a * x + e, d * y + f, a * (x + w) + e, d * (y + h) + f];
    });
    assert.ok(boxes.length >= 6, `${boxes.length} tiles`);
    for (const b of boxes) for (const v of b) assert.ok(Math.abs(v - Math.round(v)) < 1e-3, `an edge at ${v}`);
    // Each tile meets its neighbors edge to edge: the tiles cover the view with no gap and no overlap.
    const area = boxes.reduce((s, [x0, y0, x1, y1]) => s + (x1 - x0) * (y1 - y0), 0);
    const x0 = Math.min(...boxes.map(b => b[0])), y0 = Math.min(...boxes.map(b => b[1])), x1 = Math.max(...boxes.map(b => b[2])), y1 = Math.max(...boxes.map(b => b[3]));
    assert.ok(Math.abs(area - (x1 - x0) * (y1 - y0)) < 1, `${area} of ${(x1 - x0) * (y1 - y0)}`);
});

test('with a simplify that does not divide the tile, the shading goes on across the edge of the tile without a jump', async () => {
    // A relief of ridges from north to south, continuous over the tiles: the height is a function of the x of the world.
    // (With `simplify: 3`, an image that ended at the edge of the tile was smoothed against itself on each side, so the
    // shading jumped by a whole pixel of the image, 3 pixels of the view, at the edge.)
    const ridges = (async (u: RequestInfo | URL) => {
        const x = +/\/\d+\/(\d+)\/\d+\.png$/.exec(String(u))![1];
        return new Response(png(256, 256, i => terrarium(1000 + 400 * Math.sin(2 * Math.PI * (x * 256 + i) / 50))) as BodyInit);
    }) as typeof fetch;
    const out = await renderToSVG({...view, style: style([{id: 'hills', type: 'hillshade', source: 'dem'}]), overrides: {hills: {simplify: 3}}, fetch: ridges} as any);
    const tiles = [...out.svg.matchAll(/<g transform="matrix\(([^)]*)\)" clip-path="url\(#c\d+\)"><image xlink:href="data:image\/png;base64,([^"]+)"(?: x="([-\d.]+)" y="[-\d.]+")? width="([\d.]+)"/g)].map(m => {
        const [a, , , , e] = m[1].split(' ').map(Number);
        return {a, e, x: +(m[3] ?? 0), width: +m[4], png: readPNG(new Uint8Array(Buffer.from(m[2], 'base64')))};
    });
    assert.equal(tiles.length, 2);
    tiles.sort((p, q) => p.e - q.e);
    // The alpha of the middle row at the x of the view `x`, as a viewer smooths the image: between the centers of its pixels.
    const at = (t: typeof tiles[0], x: number) => {
        // (A viewer repeats the last pixel of an image past its edge.)
        const u = ((x - t.e) / t.a - t.x) / t.width * t.png.w - 0.5, i = Math.floor(u), r = u - i, row = 44 * t.png.w, px = (k: number) => t.png.data[(row + Math.max(0, Math.min(t.png.w - 1, k))) * 4 + 3];
        return px(i) * (1 - r) + px(i + 1) * r;
    };
    const edge = tiles[1].e, step = Math.max(...Array.from({length: 60}, (_, k) => Math.abs(at(tiles[0], edge - 70 + k) - at(tiles[0], edge - 69 + k))));
    // Across the edge, the alpha changes by no more than between two pixels inside the tile.
    assert.ok(Math.abs(at(tiles[0], edge - 0.5) - at(tiles[1], edge + 0.5)) <= step, `${at(tiles[0], edge - 0.5)} | ${at(tiles[1], edge + 0.5)}, step ${step}`);
});

test('an overzoomed hillshade tile has an image of only the part that the view shows (#3568)', async () => {
    // A tile of zoom 10 at zoom 14 spans 4096 pixels of the view, and the view has 300 by 200.
    const big = png(512, 512, (x, y) => terrarium(1000 + 30 * Math.sin(x / 9) + 20 * Math.cos(y / 7)));
    const hills = {...style([{id: 'hills', type: 'hillshade', source: 'dem'}]), sources: {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 10}}};
    const out = await renderToSVG({...view, zoom: 14, style: hills, fetch: (async () => new Response(big as BodyInit)) as typeof fetch} as any);
    const sizes = images(out.svg).map(b => readPNG(new Uint8Array(b)));
    assert.ok(sizes.length > 0);
    // (The whole tile is 514 by 514 pixels. The view needs about 40 by 30 of them, and the image has a border.)
    for (const {w, h} of sizes) assert.ok(w * h < 2 * view.width * view.height, `${w} by ${h}`);
    // The pixels of a part are those that the whole tile has there.
    const px = (await decodePNG(big)).data, whole = shadeTile(layer(), 14, 0, MERCATOR, 10, 300, 512, 512, px, 'terrarium', undefined, 2);
    const part = shadeTile(layer(), 14, 0, MERCATOR, 10, 300, 512, 512, px, 'terrarium', undefined, 2, [100, 60, 40, 30]);
    for (let j = 0; j < 34; j++) assert.deepEqual(part.subarray(j * 44 * 4, (j + 1) * 44 * 4), whole.subarray(((60 + j) * 516 + 100) * 4, ((60 + j) * 516 + 144) * 4), `row ${j}`);
});

test('a hillshade tile that the view does not show gets no image (#3574)', async () => {
    // A view of 512 by 256 pixels at zoom 11 on the middle of the tile 11/1080/728: its sides are the edges of the tiles of
    // zoom 12 at x 2159 to 2161, and the render also has the tiles 2162 next to its right side, of which it shows nothing.
    const n = 2 ** 11, center = [1080.5 / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * 728.5 / n))) * 180 / Math.PI];
    const big = png(256, 256, (x, y) => terrarium(1000 + 30 * Math.sin(x / 9) + 20 * Math.cos(y / 7)));
    const out = await renderToSVG({center, zoom: 11, width: 512, height: 256, style: style([{id: 'hills', type: 'hillshade', source: 'dem'}]), fetch: (async () => new Response(big as BodyInit)) as typeof fetch} as any);
    const sizes = images(out.svg).map(b => readPNG(new Uint8Array(b)));
    // (The view shows the whole width of the four tiles at x 2160 and 2161, and half of their height. Each image has one more
    // pixel on each side.)
    assert.deepEqual(sizes.map(({w, h}) => `${w} by ${h}`), Array(4).fill('258 by 131'));
});

test('in a tilted view, the image of the view does not sample past the part of an overzoomed tile that the server shades (#3637)', async () => {
    // Each pixel of the elevation tile has its own height, so each shaded pixel is a block of a few pixels of the view with
    // `resampling: 'nearest'`. A pixel of the view that samples past the part of the tile that the server shades repeats the
    // pixel at the edge of the image: near the camera, a column of the view then kept one color over 100 px and more.
    const noise = png(512, 512, (x, y) => terrarium(1000 + ((x * 7919 + y * 104729) ^ (x * y * 31)) % 97 * 3));
    const dem = {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 10}};
    for (const [zoom, bearing] of [[13.5, 0], [13.5, 15], [14, 15]]) {
        const hills = {...style([{id: 'hills', type: 'hillshade', source: 'dem', paint: {resampling: 'nearest'}}]), sources: dem};
        const svg = (await renderToSVG({center: [7.2, 46], zoom, pitch: 50, bearing, width: 600, height: 400, style: hills, fetch: (async () => new Response(noise as BodyInit)) as typeof fetch} as any)).svg;
        const {w, h, data} = readPNG(new Uint8Array(images(svg)[0])), at = (x: number, y: number) => new DataView(data.buffer).getUint32((y * w + x) * 4);
        let longest = 0;
        for (let x = 0; x < w; x++) for (let y = 0, run = 0; y < h; y++) { run = y && at(x, y) === at(x, y - 1) && data[(y * w + x) * 4 + 3] ? run + 1 : 1; longest = Math.max(longest, run); }
        assert.ok(longest < 60, `zoom ${zoom}, bearing ${bearing}: a column keeps one color over ${longest} px`);
    }
});

test('in a tilted view and on 3D terrain, an overzoomed hillshade tile has an image of only the part that the view shows (#3573)', async () => {
    // The tile of zoom 10 of the test above, at zoom 14: the view has 300 by 200 pixels and the whole tile is 514 by 514.
    const big = png(512, 512, (x, y) => terrarium(1000 + 30 * Math.sin(x / 9) + 20 * Math.cos(y / 7)));
    const dem = {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 10}};
    for (const [pitch, terrain] of [[1, false], [20, false], [0, true], [20, true]] as const) {
        const hills = {...style([{id: 'hills', type: 'hillshade', source: 'dem'}], terrain ? {source: 'dem', exaggeration: 1} : undefined), sources: dem};
        const out = await renderToSVG({...view, zoom: 14, pitch, style: hills, fetch: (async () => new Response(big as BodyInit)) as typeof fetch} as any);
        const sizes = images(out.svg).map(b => readPNG(new Uint8Array(b))), name = `pitch ${pitch}${terrain ? ' on 3D terrain' : ''}`;
        assert.ok(sizes.length > 0, name);
        for (const {w, h} of sizes) assert.ok(w * h < 2 * view.width * view.height, `${name}: ${w} by ${h}`);
    }
});

test('in a tilted view over an overzoomed hillshade tile, the cells that reach past the near plane are cut there and drawn (#3648)', async () => {
    // At zoom 14 a cell of the tile of zoom 10 is about 1000 px wide, and from pitch 30 on the cells under the camera reach
    // past the near plane: the view had no hillshade there.
    const big = png(512, 512, (x, y) => terrarium(1000 + 20 * x + 10 * y));
    const dem = {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 10}};
    for (const [pitch, terrain] of [[45, false], [60, false], [45, true]] as const) {
        const hills = {...style([{id: 'hills', type: 'hillshade', source: 'dem'}], terrain ? {source: 'dem', exaggeration: 1} : undefined), sources: dem};
        const svg = (await renderToSVG({...view, zoom: 14, pitch, bearing: 15, style: hills, fetch: (async () => new Response(big as BodyInit)) as typeof fetch} as any)).svg;
        const m = /<image xlink:href="data:image\/png;base64,([^"]+)"([^>]*)>/.exec(svg)!, name = `pitch ${pitch}${terrain ? ' on 3D terrain' : ''}`;
        const {w, h, data} = readPNG(new Uint8Array(Buffer.from(m[1], 'base64'))), [x, y] = ['x', 'y'].map(k => +(new RegExp(` ${k}="([\\d.]+)"`).exec(m[2])?.[1] ?? 0));
        // (Each pixel of the lower half of the view is in the image and has alpha.)
        let shaded = 0;
        for (let j = view.height / 2; j < view.height; j++) for (let i = 0; i < view.width; i++) if (i >= x && j >= y && i < x + w && j < y + h && data[((j - y) * w + i - x) * 4 + 3]) shaded++;
        assert.equal(shaded, view.width * view.height / 2, name);
    }
});
