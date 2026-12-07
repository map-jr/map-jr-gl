// The server render draws the pitch of the view with the projection of the map, so that the live map takes over without a jump (#395).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG, firstViewOptions} from '../../src/server.ts';
import {Transform, mercX, mercY} from '../../src/geo/geo.ts';

const fc = (geometry: object) => ({type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry}]});
const corners = [[-0.004, -0.002], [0.004, -0.002], [0.004, 0.002], [-0.004, 0.002]];
const dots = [[0.002, 0.001], [-0.003, -0.0015]];
const style = {
    version: 8,
    sources: {
        square: {type: 'geojson', data: fc({type: 'Polygon', coordinates: [[...corners, corners[0]]]})},
        dots: {type: 'geojson', data: {type: 'FeatureCollection', features: dots.map(c => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}))}},
        // A line from far ahead of the view to far behind the camera, which the near plane cuts.
        road: {type: 'geojson', data: fc({type: 'LineString', coordinates: [[0.001, 2], [0.001, -2]]})},
    },
    layers: [
        {id: 'fill', type: 'fill', source: 'square', paint: {'fill-color': '#f00'}},
        {id: 'road', type: 'line', source: 'road', paint: {'line-color': '#00f', 'line-width': 2}},
        {id: 'dots', type: 'circle', source: 'dots', paint: {'circle-radius': 5, 'circle-color': '#0f0'}},
    ],
};
const view = {center: [0, 0] as [number, number], zoom: 13.9, bearing: 20, pitch: 60, width: 400, height: 300};
const fetch = async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); };
const tr = new Transform();
tr.width = view.width; tr.height = view.height; tr.set(view.center, view.zoom, view.bearing, view.pitch);

/** The points of each path of the SVG (absolute `M`, then relative `h`, `v` and `l`) in pixels, with the scale of its group. */
function points(d: string, scale: number): number[][][] {
    const rings: number[][][] = [];
    let x = 0, y = 0;
    for (const [, c, a] of d.matchAll(/([Mhvlz])([^Mhvlz]*)/g)) {
        const n = a.trim().split(/[ ,]+/).filter(Boolean).map(Number);
        if (c === 'z') continue;
        if (c === 'M') { [x, y] = n; rings.push([[x * scale, y * scale]]); continue; }
        if (c === 'h') x += n[0]; else if (c === 'v') y += n[0]; else { x += n[0]; y += n[1]; }
        rings.at(-1)!.push([x * scale, y * scale]);
    }
    return rings;
}

const distance = ([ax, ay]: number[], [bx, by]: number[], [px, py]: number[]) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(ax + t * dx - px, ay + t * dy - py);
};

test('renderToSVG draws a fill and circles of a tilted view where the map draws them (#395)', async () => {
    const {svg} = await renderToSVG({style, ...view, fetch});
    // (The square lies on four tiles: a corner is in one of them.)
    const ring = [...svg.matchAll(/<g transform="matrix\(([^)]*)\)"[^>]*><path fill="#ff0000" d="([^"]*)"/g)].flatMap(m => points(m[2], +m[1].split(' ')[0]).flat());
    assert.ok(ring.length, 'the fill is drawn');
    for (const [lng, lat] of corners) {
        const [px, py] = tr.project(lng, lat);
        assert.ok(ring.some(([x, y]) => Math.hypot(x - px, y - py) < 1), `a corner of the fill is at ${px.toFixed(1)}, ${py.toFixed(1)}: ${JSON.stringify(ring)}`);
    }
    const circles = [...svg.matchAll(/<circle cx="([^"]*)" cy="([^"]*)" r="([^"]*)"/g)].map(m => m.slice(1).map(Number));
    assert.equal(circles.length, 2);
    for (const [lng, lat] of dots) {
        const [px, py] = tr.project(lng, lat);
        const near = circles.find(([x, y]) => Math.hypot(x - px, y - py) < 0.5);
        assert.ok(near, `a circle is at ${px.toFixed(1)}, ${py.toFixed(1)}: ${JSON.stringify(circles)}`);
        // circle-pitch-scale "map" (the default): larger nearer the camera, by the camera distance over the depth.
        assert.ok(Math.abs(near[2] - 5 * tr.perspectiveAt(mercX(lng), mercY(lat))) < 0.05, `the radius ${near[2]}`);
    }
});

test('renderToSVG cuts a line of a tilted view at the near plane, and draws the part in view where the map draws it (#395)', async () => {
    const {svg} = await renderToSVG({style, ...view, fetch});
    const layer = svg.slice(svg.indexOf('<g data-layer="road">'), svg.indexOf('<g data-layer="dots">'));
    // (The groups of the tiles have the scale 0.5, and a path that two tiles draw is in <defs>.)
    assert.match(layer, /^<g data-layer="road"><g transform="matrix\(0\.5 0 0 0\.5 0 0\)"/);
    const shared = (id: string) => new RegExp(`<path id="${id}"[^>]* d="([^"]*)"`).exec(svg)![1];
    const all = [...layer.matchAll(/<path [^>]*d="([^"]*)"|<use href="#(\w+)"/g)].flatMap(m => points(m[1] ?? shared(m[2]), 0.5));
    assert.ok(all.length, 'the line is drawn');
    // The near plane is at a tenth of the camera distance, which is 9 times the camera distance times cot(pitch) below the center
    // of the screen. Without the cut, the line reaches behind the camera, where it is drawn above the horizon.
    // The ground ends at the horizon, which is the camera distance times cot(pitch) above the center of the screen.
    const cot = 1 / Math.tan(view.pitch * Math.PI / 180), bottom = tr.height / 2 + 9 * tr.cameraDistance * cot + 1, horizon = tr.height / 2 - tr.cameraDistance * cot;
    for (const [x, y] of all.flat()) assert.ok(Math.abs(x) < 20 * view.height && y > horizon && y < bottom, `a point of the line at ${x}, ${y}`);
    // (The line is drawn in pieces by its width (#2570), and a piece that is wholly below the image is left out, so the line
    // reaches past the bottom of the image and not to the near plane.)
    assert.ok(all.flat().some(([, y]) => y > view.height), 'the line reaches past the bottom of the image');
    // The point of the line at the latitude of the center of the view is on the drawn line.
    const [cx, cy] = tr.project(0.001, 0);
    assert.ok(all.some(line => line.some((p, i) => i && distance(line[i - 1], p, [cx, cy]) < 1)), `the line goes through ${cx}, ${cy}`);
});

// A triangle of a raster tile of a tilted view: its map of the unit square, `t0` or `t1`, the image, and the map of the image to the unit square.
// (A triangle of the last column or row of a tile first draws the image stretched under its neighbor, #3408; the last <use> is
// the image at its place. The clip has a tier after its triangle, `t01`.)
const triangles = (svg: string) => [...svg.matchAll(/<g transform="matrix\(([^)]*)\)" clip-path="url\(#t([01])\d*\)">(?:<use [^>]*\/>)?<use href="#(r\d+)" transform="matrix\(([^)]*)\)"\/><\/g>/g)];

test('renderToSVG draws a raster tile of a tilted view in triangles that meet where the map draws the corners of the tile (#395)', async () => {
    const raster = {version: 8, sources: {r: {type: 'raster', tiles: ['https://example.com/{z}/{x}/{y}.png'], tileSize: 512}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
    const at = {center: [10, 5] as [number, number], zoom: 2.5, bearing: 20, pitch: 50, width: 400, height: 300};
    const {svg} = await renderToSVG({style: raster, ...at, fetch});
    // Each tile is one image in <defs>, which its triangles use.
    const images = [...svg.matchAll(/<image id="(r\d+)" href="https:\/\/example\.com\/\d+\/\d+\/\d+\.png"/g)].map(m => m[1]);
    const pieces = triangles(svg);
    assert.ok(images.length >= 4 && pieces.length >= images.length * 2, `${images.length} images, ${pieces.length} triangles`);
    assert.ok(pieces.every(m => images.includes(m[3])));
    // The corner of the tiles at 0, 0 is the corner of a triangle (the first triangle of a cell starts at its corner).
    const view = new Transform();
    view.width = at.width; view.height = at.height; view.set(at.center, at.zoom, at.bearing, at.pitch);
    const [px, py] = view.project(0, 0);
    const starts = pieces.filter(m => m[2] === '0').map(m => m[1].split(' ').map(Number).slice(4));
    assert.ok(starts.some(([x, y]) => Math.hypot(x - px, y - py) < 0.5), `a triangle starts at ${px}, ${py}`);
});

test('renderToSVG draws a raster tile of a tilted view in as few triangles as keep the image within 4 px of its place (#3347)', async () => {
    const raster = {version: 8, sources: {r: {type: 'raster', tiles: ['https://example.com/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
    const at = {center: [10, 50] as [number, number], zoom: 5, pitch: 50, width: 1280, height: 800};
    const {svg} = await renderToSVG({style: raster, ...at, fetch});
    const tiles = new Map([...svg.matchAll(/<image id="(r\d+)" href="https:\/\/example\.com\/(\d+)\/(\d+)\/(\d+)\.png"/g)].map(m => [m[1], {z: +m[2], x: +m[3], y: +m[4], w: 0, key: ''}]));
    const pieces = triangles(svg);
    // A rasterizer decodes the tile image once for each triangle: 4 by 4 cells of two triangles each were 32 for each tile.
    assert.ok(tiles.size >= 30 && pieces.length >= tiles.size && pieces.length < tiles.size * 8, `${tiles.size} tiles, ${pieces.length} triangles`);
    // Each point of a triangle is drawn within 4 px (and a little for the points between those that the render checks) of where the map projects it.
    const view = new Transform();
    view.width = at.width; view.height = at.height; view.set(at.center, at.zoom, 0, at.pitch);
    let worst = 0;
    for (const [, t, k, id, inner] of pieces) {
        const [a, b, c, d, e, f] = t.split(' ').map(Number), [sx, , , sy, ox, oy] = inner.split(' ').map(Number);
        for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) {
            const [s, r] = k === '0' ? [i / 8, j / 8] : [1 - i / 8, 1 - j / 8];
            // The unit square of the cell back to tile units (a unit of the image in <defs> is 2 tile units).
            const [x, y] = view.projectTile(tiles.get(id)!, (s - ox) / sx * 2, (r - oy) / sy * 2);
            worst = Math.max(worst, Math.hypot(a * s + c * r + e - x, b * s + d * r + f - y));
        }
    }
    assert.ok(worst < 5, `a point is ${worst.toFixed(2)} px from its place`);
});

test('renderToSVG draws each glyph of text along a line of a tilted view in its frame on the ground (#395)', async () => {
    const named = {...style, layers: [{id: 'name', type: 'symbol', source: 'road', layout: {'symbol-placement': 'line', 'text-field': 'Main Street', 'text-size': 14}}]};
    const {svg} = await renderToSVG({style: named, ...view, fetch});
    const glyphs = [...svg.matchAll(/<text transform="matrix\(([^)]*)\)">([^<]*)<\/text>/g)];
    assert.ok(glyphs.length >= 'MainStreet'.length, svg.slice(svg.indexOf('<g font-family')));
    // The perspective of the ground stretches or skews each glyph, so its frame is not a rotation (as `rotate` of SVG text would be).
    for (const [, m] of glyphs) {
        const [a, b, c, d] = m.split(' ').map(Number), along = Math.hypot(a, b), across = Math.hypot(c, d);
        assert.ok(Math.abs(along - across) > 0.05 * across || Math.abs(a * c + b * d) > 0.05 * along * across, m);
    }
});

test('renderToSVG draws a pitch that is not a number as 0 and warns once (#395)', async () => {
    const warnings: string[] = [];
    const warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        for (const pitch of [NaN, 'abc', {}]) {
            const {svg} = await renderToSVG({style, ...view, pitch: pitch as number, fetch});
            assert.match(svg, /<path fill="#ff0000"/, `the fill is drawn with pitch ${String(pitch)}`);
        }
    } finally { console.warn = warn; }
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /^\[map-jr-gl\] E395 .*"pitch".*Pass a number in degrees/);
});

test('firstViewOptions passes the pitch of the description to the render (#2513)', () => {
    assert.equal(firstViewOptions({style, initialView: {center: [0, 0], zoom: 1, pitch: 30}} as any).pitch, 30);
});

test('the render takes maxPitch of the description: a pitch above 60 is drawn up to it, and above it at it (#2564)', async () => {
    assert.equal(firstViewOptions({style, maxPitch: 80, initialView: {center: [0, 0], zoom: 1, pitch: 75}} as any).maxPitch, 80);
    const first = async (pitch: number, maxPitch?: number) => {
        const {svg} = await renderToSVG({style, ...view, pitch, maxPitch, fetch});
        return [...svg.matchAll(/<circle cx="([^"]*)" cy="([^"]*)"/g)].map(m => [+m[1], +m[2]]);
    };
    const expected = (pitch: number) => {
        const t = new Transform();
        t.width = view.width; t.height = view.height; t.maxPitch = 90; t.set(view.center, view.zoom, view.bearing, pitch);
        return dots.map(([lng, lat]) => t.project(lng, lat));
    };
    const same = (got: number[][], want: number[][]) => got.length === want.length && want.every(([px, py]) => got.some(([x, y]) => Math.hypot(x - px, y - py) < 0.5));
    assert.ok(same(await first(75, 80), expected(75)), 'a pitch of 75 with maxPitch 80 is drawn at 75');
    assert.ok(same(await first(75, 70), expected(70)), 'a pitch of 75 with maxPitch 70 is drawn at 70');
    assert.ok(same(await first(75), expected(60)), 'without maxPitch the pitch stops at 60');
});

test('renderToSVG draws a translucent line of several pieces as one group with its opacity, so the pieces are not darker where they meet (#2570)', async () => {
    const color = ['case', ['==', ['get', 'i'], 0], '#ff0000', '#0000ff'];
    const lines = {version: 8, sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features: [0, 1].map(i => ({type: 'Feature', properties: {i}, geometry: {type: 'LineString', coordinates: [[0.001 * i, 2], [0.001 * i, -2]]}}))}}},
        layers: [{id: 'l', type: 'line', source: 'l', paint: {'line-color': color, 'line-width': 12, 'line-opacity': 0.5}, layout: {'line-cap': 'round'}}]};
    const {svg} = await renderToSVG({style: lines, ...view, fetch});
    // (Two colors are two looks, so the opacity is not on the layer: each line is a group of its pieces with the opacity.)
    const groups = [...svg.matchAll(/<g opacity="0\.5">((?:<path [^>]*\/>)+)<\/g>/g)].map(m => m[1]);
    assert.ok(groups.some(g => g.split('<path').length - 1 >= 2), `a group of two or more pieces: ${svg.slice(svg.indexOf('data-layer'), svg.indexOf('data-layer') + 600)}`);
    for (const g of groups) assert.doesNotMatch(g, /stroke-opacity/);
});
