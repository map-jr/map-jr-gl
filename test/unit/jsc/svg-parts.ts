// `svgParts` keeps its optimized code in JavaScriptCore, as `test/unit/svg-parts-deopt.test.ts` checks for V8 (#3372).
// The case renders the map of that test with the server renderer until JavaScriptCore has compiled `svgParts`, then the
// same map with a fill of #00f (a color of only 0 and 1, #3375) and a fill of `fill-opacity` 0.5 (#3402). JavaScriptCore
// throws the code of `svgParts` away twice on `main` today, after 400 to 600 renders of the same map (#3490, `KNOWN` in run.mjs).
import {renderToSVG} from '../../../src/server.ts';
import {svgParts} from '../../../src/server/svg.ts';
import {check, done, report} from './hooks.ts';

const features = [];
for (let i = 0; i < 6; i++) {
    const y = (i - 3) * 0.5;
    features.push({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-2, y], [2, y + 0.2]]}});
    features.push({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[i - 3, -1], [i - 2.6, -1], [i - 2.6, -0.6], [i - 3, -1]]]}});
}
const style = {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [
    {id: 'fill', type: 'fill', source: 'g', paint: {'fill-color': '#0a0'}},
    {id: 'glass', type: 'fill', source: 'g', paint: {'fill-color': 'rgba(0,170,0,0.5)'}},
    {id: 'line', type: 'line', source: 'g', paint: {'line-color': '#1030c0', 'line-width': 3}},
    {id: 'dash', type: 'line', source: 'g', paint: {'line-color': '#c03010', 'line-width': 2, 'line-dasharray': [2, 1]}},
]};
const blue = {id: 'blue', type: 'fill', source: 'g', paint: {'fill-color': '#00f'}};
const half = {id: 'half', type: 'fill', source: 'g', paint: {'fill-color': '#c03010', 'fill-opacity': 0.5}};
const render = async (...more: object[]) => (await renderToSVG({style: {...style, layers: [...style.layers, ...more]}, center: [0, 0], zoom: 5, width: 300, height: 200} as any)).svg;

const first = await render();
for (let i = 0; i < 1000; i++) check(await render() === first, 'the map renders the same SVG each time');
check(/#0000ff|rgb\(0,0,255\)/.test(await render(blue)), 'the fill of #00f is in the SVG');
check(/data-layer="half" opacity="0\.5"/.test(await render(half)), 'the fill of opacity 0.5 is in the SVG');
for (let i = 0; i < 400; i++) await render(blue, half);
report('svgParts', svgParts);
done();
