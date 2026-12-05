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
