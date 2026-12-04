// The server render applies `padding`, `renderWorldCopies`, `maxBounds` and `centerElevation` of the description, as the
// map does at its first frame, so that the picture does not move when the map takes over (#3184).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {firstViewOptions, renderElement, renderToSVG} from '../../src/server.ts';
import {Transform} from '../../src/geo/geo.ts';

const dots = (...points: number[][]) => ({type: 'FeatureCollection', features: points.map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates}}))});
const styleOf = (...points: number[][]) => ({version: 8, sources: {dots: {type: 'geojson', data: dots(...points)}},
    layers: [{id: 'dots', type: 'circle', source: 'dots', paint: {'circle-radius': 3, 'circle-color': '#0f0'}}]});
const fetch = async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); };
/** The centers of the circles of the SVG, in pixels. */
const circles = (svg: string) => [...svg.matchAll(/<circle cx="([^"]*)" cy="([^"]*)"/g)].map(m => [+m[1], +m[2]]);
const near = (a: number[], b: number[], what: string) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5, `${what}: ${a.map(v => v.toFixed(1))} and ${b.map(v => v.toFixed(1))}`);

test('firstViewOptions passes padding, renderWorldCopies, maxBounds and centerElevation of the description (#3184)', () => {
    const o = firstViewOptions({style: styleOf(), padding: {left: 300}, renderWorldCopies: false, maxBounds: [[-10, -10], [10, 10]], centerElevation: 500} as any);
    assert.deepEqual([o.viewPadding, o.renderWorldCopies, o.maxBounds, o.centerElevation], [{left: 300}, false, [[-10, -10], [10, 10]], 500]);
    // (`padding` of the options stays the space around `bounds` of the fit, which is `initialView.fitPadding`.)
    assert.equal(o.padding, undefined);
});

test('the center of the view is in the middle of the part that viewPadding leaves free (#3184)', async () => {
    const {svg} = await renderToSVG({style: styleOf([0, 0]), center: [0, 0], zoom: 3, width: 800, height: 400, viewPadding: {left: 300}, fetch});
    near(circles(svg)[0], [300 + 250, 200], 'the center of the view');
});

test('a fit to bounds fits into the part that viewPadding leaves free, with fitPadding inside it (#3184)', async () => {
    const {svg} = await renderToSVG({style: styleOf([-10, 0], [10, 0]), bounds: [-10, -1, 10, 1], padding: 20, width: 800, height: 400, viewPadding: {left: 300}, fetch});
    const [west, east] = circles(svg).sort((a, b) => a[0] - b[0]);
    near([west[0], 0], [300 + 20, 0], 'the west edge of the box');
    near([east[0], 0], [800 - 20, 0], 'the east edge of the box');
    // renderElement writes the view of the same fit, and draws the box there.
    const element = await renderElement({style: styleOf([-10, 0], [10, 0]), initialView: {bounds: [-10, -1, 10, 1], fitPadding: 20}, padding: {left: 300}, attribution: false} as any, {width: 800, height: 400});
    const xs = circles(element).map(c => c[0]).sort((a, b) => a - b);
    assert.ok(Math.abs(xs[0] - 320) < 0.5 && Math.abs(xs[1] - 780) < 0.5, xs.join());
});

/** Where a Transform that is set up as the map is draws `point`. */
const drawnBy = (setup: (tr: Transform) => void, view: {center: [number, number]; zoom: number; pitch?: number; width: number; height: number}, point: [number, number]) => {
    const tr = new Transform();
    tr.width = view.width; tr.height = view.height;
    setup(tr);
    tr.set(view.center, view.zoom, 0, view.pitch ?? 0);
    return tr.project(...point);
};

test('with renderWorldCopies false, the view stays inside -180 to 180 degrees of longitude (#3184)', async () => {
    const view = {center: [170, 0] as [number, number], zoom: 1, width: 800, height: 400};
    const copies = circles((await renderToSVG({style: styleOf([170, 0]), ...view, fetch})).svg)[0];
    const none = circles((await renderToSVG({style: styleOf([170, 0]), ...view, renderWorldCopies: false, fetch})).svg)[0];
    near(copies, [400, 200], 'with copies, the center');
    near(none, drawnBy(tr => { tr.worldCopies = false; }, view, [170, 0]), 'without copies, the point');
    assert.ok(none[0] > 700, `without copies, the view moves west: ${none}`);
});

test('the view stays inside maxBounds (#3184)', async () => {
    const view = {center: [20, 0] as [number, number], zoom: 5, width: 800, height: 400};
    const {svg} = await renderToSVG({style: styleOf([0, 0]), ...view, maxBounds: [[-10, -10], [10, 10]], fetch});
    const at = drawnBy(tr => { tr.maxBounds = [-10, -10, 10, 10]; }, view, [0, 0]);
    near(circles(svg)[0], at, 'the point');
    // (Without the box, the point is 910 pixels west of the center, outside the view; the east edge of the box keeps it at 345.)
    assert.ok(at[0] > 300 && at[0] < 400, `the view moves west: ${at}`);
});

test('centerElevation lifts the center of the view, and a value that is not a number warns (#3184)', async () => {
    const view = {center: [0, 0] as [number, number], zoom: 14, pitch: 60, width: 800, height: 400}, point: [number, number] = [0, 0.005];
    const {svg} = await renderToSVG({style: styleOf(point), ...view, centerElevation: 2000, fetch});
    const at = drawnBy(tr => { tr.elevation = 2000; }, view, point), flat = drawnBy(() => {}, view, point);
    near(circles(svg)[0], at, 'the point');
    assert.ok(Math.hypot(at[0] - flat[0], at[1] - flat[1]) > 10, `the height moves the point: ${at} and ${flat}`);
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const {svg: bad} = await renderToSVG({style: styleOf(point), ...view, centerElevation: NaN, fetch});
        near(circles(bad)[0], flat, 'a height that is not a number: the point');
    } finally { console.warn = warn; }
    assert.deepEqual(warnings, ['[map-jr-gl] E3184 server render: "centerElevation" is NaN, which is not a number. The center is drawn at sea level. Pass a number of meters, or leave it out.']);
});
