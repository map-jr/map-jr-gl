// A GeoJSON source with data that cannot be read must not leave an unhandled rejection in the server render (#4282).
// A null part leaves out only its feature, with the warning E4280 (#4280), so the source warns without its name.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

for (const [what, data] of [['a Polygon with a null ring', {type: 'Polygon', coordinates: [null]}], ['a LineString with a null position', {type: 'LineString', coordinates: [[0, 0], null]}]] as const) {
    test(`a GeoJSON source with ${what} warns once and the render resolves with the other layers (#4282)`, async () => {
        const style = {version: 8, sources: {bad: {type: 'geojson', data}, good: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}}},
            layers: [{id: 'bad', type: 'fill', source: 'bad'}, {id: 'good', type: 'fill', source: 'good', paint: {'fill-color': '#ff0000'}}]};
        const rejections: unknown[] = [], on = (e: unknown) => { rejections.push(e); };
        process.on('unhandledRejection', on);
        const warnings: string[] = [], warn = console.warn;
        console.warn = (m: string) => { warnings.push(m); };
        let svg = '';
        try {
            ({svg} = await renderToSVG({style, center: [0, 0], zoom: 3, width: 200, height: 200} as never));
            await new Promise(r => setTimeout(r, 50));
        } finally { console.warn = warn; process.off('unhandledRejection', on); }
        assert.deepEqual(rejections, []);
        // (`warnOnce` keeps what it has warned in the process, so the second case can find the warning already given.)
        assert.ok(warnings.length <= 1 && warnings.every(w => /^\[map-jr-gl\] E4280 /.test(w)), warnings.join('\n'));
        assert.match(svg, /#ff0000|rgb\(255, ?0, ?0\)/i);
    });
}
