// `svgParts` stays in its optimized code once V8 has compiled it (#3372). Arrays made by `map` are packed when the
// function runs in the interpreter and holey when it runs optimized. The optimized code checked the kind of such arrays
// (the hex text of a color, the corners of the view of a tile, the dash pattern of a line, the matrix of a tile), met the
// other kind and was thrown away: 4 times in 6 server renders of OpenFreeMap Liberty. The test compiles `svgParts` after
// renders in the interpreter and renders the same map again with the compiled code: a fill, a line and a dashed line,
// flat, and a fill with a color of alpha 0.5. A render adds a fill of #00f: a color of only 0 and 1 was an array of small
// integers to V8, and the compiled code left once for the first one (#3375). A last render adds a fill of `fill-opacity`
// 0.5: the opacity of every layer before it was 1, a small integer to V8, and the compiled code left once (#3402).
// The optimized code and the feedback of `svgParts` hold the maps (hidden classes) of the objects of a render weakly. A
// full garbage collection between two renders, when no object of the last render is alive, drops these maps, and the
// compiled code leaves at its first property read with "Insufficient type feedback". The collection runs at a time that
// depends on the load of the machine: under 8 runs at once on 4 cores, 7 of 80 runs lost the code this way (#4819). So
// each attempt runs in a new process, where every color and opacity above is the first of its process, and an attempt
// that lost the code is repeated when a full collection ran during it. A fault of the code itself fails every attempt.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {GCProfiler, setFlagsFromString} from 'node:v8';
import {renderToSVG} from '../../src/server.ts';
import {svgParts} from '../../src/server/svg.ts';

setFlagsFromString('--allow-natives-syntax');
const native = (call: string) => new Function('f', `return %${call}(f)`) as (f: unknown) => number;
const prepare = native('PrepareFunctionForOptimization'), optimizeNext = native('OptimizeFunctionOnNextCall'), status = native('GetOptimizationStatus');
// (The bit `kTurboFanned` of V8's OptimizationStatus.)
const TURBOFANNED = 1 << 6;

// One attempt, in the process that the test starts: it prints the check that lost the optimized code, if one did, and the
// number of full garbage collections during the attempt.
async function attempt() {
    const features = [];
    for (let i = 0; i < 6; i++) {
        const y = (i - 3) * 0.5;
        features.push({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-2, y], [2, y + 0.2]]}});
        features.push({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[i - 3, -1], [i - 2.6, -1], [i - 2.6, -0.6], [i - 3, -1]]]}});
    }
    // (A fill layer fills a line as a ring too (#5216), whose box overlaps the polygons: each feature then has a path of its own.)
    const filter = ['==', ['geometry-type'], 'Polygon'];
    const style = {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [
        {id: 'fill', type: 'fill', source: 'g', filter, paint: {'fill-color': '#0a0'}},
        {id: 'glass', type: 'fill', source: 'g', filter, paint: {'fill-color': 'rgba(0,170,0,0.5)'}},
        {id: 'line', type: 'line', source: 'g', paint: {'line-color': '#1030c0', 'line-width': 3}},
        {id: 'dash', type: 'line', source: 'g', paint: {'line-color': '#c03010', 'line-width': 2, 'line-dasharray': [2, 1]}},
    ]};
    const blue = {id: 'blue', type: 'fill', source: 'g', filter, paint: {'fill-color': '#00f'}};
    const half = {id: 'half', type: 'fill', source: 'g', filter, paint: {'fill-color': '#c03010', 'fill-opacity': 0.5}};
    const render = async (...more: object[]) => (await renderToSVG({style: {...style, layers: [...style.layers, ...more]}, center: [0, 0], zoom: 5, width: 300, height: 200})).svg;
    const gc = new GCProfiler();
    gc.start();
    let lost: string | undefined;
    const check = (message: string) => { if (!lost && !(status(svgParts) & TURBOFANNED)) lost = message; };
    prepare(svgParts);
    const first = await render();
    for (let i = 0; i < 2; i++) await render();
    optimizeNext(svgParts);
    assert.equal(await render(), first);
    check('the optimized code of svgParts writes the frame');
    for (let i = 0; i < 3; i++) await render();
    check('the optimized code of svgParts writes the frame again');
    // A color that the compiled code has not met before: the first #00f of the process.
    assert.match(await render(blue), /#0000ff|rgb\(0,0,255\)/);
    check('the optimized code of svgParts keeps its place for a color of 0 and 1');
    // The first layer of the process whose opacity is not a whole number.
    assert.match(await render(half), /data-layer="half" opacity="0\.5"/);
    check('the optimized code of svgParts keeps its place for a fill-opacity of 0.5');
    const fullGCs = gc.stop()!.statistics.filter(s => s.gcType === 'MarkSweepCompact').length;
    console.log(JSON.stringify({lost, fullGCs}));
}

const ATTEMPT = 'MAP_JR_SVG_PARTS_ATTEMPT';
if (process.env[ATTEMPT]) await attempt();
else test('svgParts: the optimized code survives the frames that it was compiled for', () => {
    for (let n = 1; ; n++) {
        const run = spawnSync(process.execPath, ['--experimental-transform-types', '--no-warnings', fileURLToPath(import.meta.url)], {env: {...process.env, [ATTEMPT]: String(n)}, encoding: 'utf8'});
        assert.equal(run.status, 0, `attempt ${n} stopped:\n${run.stdout}${run.stderr}`);
        const {lost, fullGCs} = JSON.parse(run.stdout.trim().split('\n').at(-1)!) as {lost?: string; fullGCs: number};
        if (!lost) return;
        assert.ok(fullGCs > 0 && n < 5, `${lost} (attempt ${n} of 5; full garbage collections during it: ${fullGCs})`);
    }
});

if (!process.env[ATTEMPT]) test('parseColor: every color is an array of doubles, whatever its channels (#3375)', async () => {
    const {parseColor} = await import('../../src/style/expr.ts');
    const isDouble = native('HasDoubleElements'), isSmi = native('HasSmiElements');
    const colors = ['#00f', '#fff', '#0000ff', 'transparent', 'rgba(0,0,255,1)', 'rgb(0 0 0)', 'hsl(0, 0%, 0%)', 'red', '#0a0', 'oklch(0.5 0.1 20)'];
    for (const c of colors) {
        const v = parseColor(c)!;
        assert.ok(isDouble(v) && !isSmi(v), `${c} is an array of doubles`);
    }
    assert.deepEqual(parseColor('#00f'), [0, 0, 1, 1]);
    assert.deepEqual(parseColor('transparent'), [0, 0, 0, 0]);
    assert.deepEqual(parseColor('#0a0')!.map(x => +x.toFixed(3)), [0, 0.667, 0, 1]);
});
