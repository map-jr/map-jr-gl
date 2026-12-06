// `svgParts` stays in its optimized code once V8 has compiled it (#3372). Arrays made by `map` are packed when the
// function runs in the interpreter and holey when it runs optimized. The optimized code checked the kind of such arrays
// (the hex text of a color, the corners of the view of a tile, the dash pattern of a line, the matrix of a tile), met the
// other kind and was thrown away: 4 times in 6 server renders of OpenFreeMap Liberty. The test compiles `svgParts` after
// renders in the interpreter and renders the same map again with the compiled code: a fill, a line and a dashed line,
// flat. (Each color has a channel between 0 and 1: a color of only 0 and 1, such as #00f, is an array of small integers
// to V8, and the first one of a kind that the compiled code has not seen also makes it leave once.)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setFlagsFromString} from 'node:v8';
import {renderToSVG} from '../../src/server.ts';
import {svgParts} from '../../src/server/svg.ts';

setFlagsFromString('--allow-natives-syntax');
const native = (call: string) => new Function('f', `return %${call}(f)`) as (f: unknown) => number;
const prepare = native('PrepareFunctionForOptimization'), optimizeNext = native('OptimizeFunctionOnNextCall'), status = native('GetOptimizationStatus');
// (The bit `kTurboFanned` of V8's OptimizationStatus.)
const TURBOFANNED = 1 << 6;

test('svgParts: the optimized code survives the frames that it was compiled for', async () => {
    const features = [];
    for (let i = 0; i < 6; i++) {
        const y = (i - 3) * 0.5;
        features.push({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-2, y], [2, y + 0.2]]}});
        features.push({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[i - 3, -1], [i - 2.6, -1], [i - 2.6, -0.6], [i - 3, -1]]]}});
    }
    const style = {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [
        {id: 'fill', type: 'fill', source: 'g', paint: {'fill-color': '#0a0'}},
        {id: 'line', type: 'line', source: 'g', paint: {'line-color': '#1030c0', 'line-width': 3}},
        {id: 'dash', type: 'line', source: 'g', paint: {'line-color': '#c03010', 'line-width': 2, 'line-dasharray': [2, 1]}},
    ]};
    const render = async () => (await renderToSVG({style, center: [0, 0], zoom: 5, width: 300, height: 200, attribution: false})).svg;
    prepare(svgParts);
    const first = await render();
    for (let i = 0; i < 2; i++) await render();
    optimizeNext(svgParts);
    assert.equal(await render(), first);
    assert.ok(status(svgParts) & TURBOFANNED, 'the optimized code of svgParts writes the frame');
    for (let i = 0; i < 3; i++) await render();
    assert.ok(status(svgParts) & TURBOFANNED, 'the optimized code of svgParts writes the frame again');
});
