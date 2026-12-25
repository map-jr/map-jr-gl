// The server render draws the sky above the horizon of a view with pitch (#3207).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const fetch = async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); };
const style = (sky?: object) => ({version: 8, sources: {}, ...(sky ? {sky} : {}), layers: [{id: 'bg', type: 'background', paint: {'background-color': '#123456'}}]});
const view = {center: [0, 0] as [number, number], zoom: 10, width: 400, height: 300, maxPitch: 85, fetch};

test('a view whose pitch shows the horizon has the gradient from sky-color to horizon-color', async () => {
    const {svg} = await renderToSVG({...view, pitch: 80, style: style({'sky-color': '#ff0000', 'horizon-color': '#0000ff'}) as any});
    const g = svg.match(/<linearGradient id="sky"[^>]*>(.*?)<\/linearGradient>/)![1];
    assert.match(g, /offset="0" stop-color="#0000ff"/);
    assert.match(g, /offset="1" stop-color="#ff0000"/);
    assert.match(svg, /fill="url\(#sky\)"/);
});

test('a view without a horizon, or a style without a sky, has no gradient', async () => {
    assert.doesNotMatch((await renderToSVG({...view, pitch: 40, style: style({'sky-color': '#ff0000'}) as any})).svg, /linearGradient/);
    assert.doesNotMatch((await renderToSVG({...view, pitch: 80, style: style() as any})).svg, /linearGradient/);
});

test('above a pitch of 60 the ground has the fog of the sky, from fog-ground-blend to the far distance (#5251)', async () => {
    const sky = {'fog-color': '#ff0000', 'horizon-color': '#0000ff', 'fog-ground-blend': 0.2, 'horizon-fog-blend': 0.6};
    const fog = async (o: object, spec: object = {}) => {
        const {svg} = await renderToSVG({...view, pitch: 75, style: {...style(sky), ...spec} as any, ...o});
        const m = svg.match(/<linearGradient id="fog" gradientUnits="userSpaceOnUse" x1="([^"]*)" y1="([^"]*)" x2="([^"]*)" y2="([^"]*)">(.*?)<\/linearGradient>/);
        return {svg, line: m?.slice(1, 5).map(Number), stops: [...(m?.[5] ?? '').matchAll(/offset="([^"]*)" stop-color="([^"]*)" stop-opacity="([^"]*)"/g)].map(s => [+s[1], s[2], +s[3]] as const)};
    };
    const {svg, line, stops} = await fog({});
    // (The view is not rolled: the gradient goes straight up, from below the horizon line to near it.)
    assert.ok(line![0] === line![2] && line![1] > line![3], String(line));
    assert.deepEqual([stops[0], stops.at(-1)], [[0, '#ff0000', 0], [1, '#0000ff', 1]]);
    // The opacity is the square of the way, and the color changes only from horizon-fog-blend on, which is half of the way here.
    for (const [t, color, a] of stops) { assert.ok(Math.abs(a - t * t) < 0.001, `${t}: ${a}`); if (t <= 0.5) assert.equal(color, '#ff0000'); }
    assert.ok(stops.some(([t, color]) => t > 0.5 && t < 1 && color !== '#ff0000' && color !== '#0000ff'));
    // A point of the ground at the fog of the start of the gradient: its distance is `fogRange` at fog-ground-blend, as in the shader.
    const {EngineTransform} = await import('../../src/geo/engine-transform.ts'), tr = new EngineTransform();
    tr.width = 400; tr.height = 300; tr.maxPitch = 85; tr.set([0, 0], 10, 0, 75);
    const [near, far] = tr.fogRange(), [mx, my] = tr.screenToMerc(200, line![1]), n = 2 ** 10, depth = tr.projectTile({z: 10, x: 512, y: 512, w: 0, key: ''} as any, (mx * n - 512) * 4096, (my * n - 512) * 4096)[2];
    assert.ok(Math.abs(far / (far - near) * (1 - near / depth) - 0.2) < 0.001);
    // It is over the ground and under a later symbol or circle layer, and in no group of a layer.
    const circle = {sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [style().layers[0], {id: 'c', type: 'circle', source: 'p'}, {id: 'off', type: 'fill', source: 'p', layout: {visibility: 'none'}}]};
    const order = (await fog({}, circle)).svg;
    assert.match(order, /data-layer="bg"><path[^>]*\/><\/g><path [^>]*fill="url\(#fog\)"\/><g data-layer="c">/);
    assert.match(svg, /<\/g><path [^>]*fill="url\(#fog\)"\/><\/svg>$/);
    // From 60 to 70 degrees the fog comes in, and there is none without a sky, with fog-ground-blend 1 or below 60.
    assert.equal((await fog({pitch: 65})).stops.at(-1)![2], 0.5);
    for (const [o, spec] of [[{pitch: 60}, {}], [{}, {sky: undefined}], [{}, {sky: {...sky, 'fog-ground-blend': 1}}]]) assert.equal((await fog(o, spec)).line, undefined);
    // Where the view shows the edge of the world, the fog ends there.
    assert.doesNotMatch(svg, /fog-clip/);
    assert.match((await fog({zoom: 1, center: [0, 60]})).svg, /<clipPath id="fog-clip"><path d="M[^"]*z"\/><\/clipPath>/);
});

// `sky` of the options, as of the description, takes the place of the sky of the style, and `null` removes it (#4136).
test('the option sky replaces the sky of the style, null removes it, and firstViewOptions takes it from the description', async () => {
    const stops = async (o: object) => (await renderToSVG({...view, pitch: 80, ...o} as any)).svg.match(/<linearGradient id="sky"[^>]*>(.*?)<\/linearGradient>/)?.[1];
    assert.match((await stops({style: style({'sky-color': '#ff0000'}), sky: {'sky-color': '#00ff00'}}))!, /offset="1" stop-color="#00ff00"/);
    assert.match((await stops({style: style(), sky: {'sky-color': '#00ff00'}}))!, /offset="1" stop-color="#00ff00"/);
    assert.equal(await stops({style: style({'sky-color': '#ff0000'}), sky: null}), undefined);
    assert.match((await stops({style: style({'sky-color': '#ff0000'})}))!, /offset="1" stop-color="#ff0000"/);
    const {firstViewOptions} = await import('../../src/server.ts');
    const o = firstViewOptions({style: style() as any, sky: {'sky-color': '#00ff00'}, light: null, transition: {duration: 0}});
    assert.deepEqual([o.sky, o.light, 'transition' in o], [{'sky-color': '#00ff00'}, null, false]);
});
