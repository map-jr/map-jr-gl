// MapLibre GL JS 6.21.0 bundles the style specification 27.0.0, in which `fill-extrusion-layer-opacity` is gone and the
// `fill-extrusion-roof-*` properties (added in 27.1.0) do not exist yet. Its validator reports each of them as an unknown property,
// so the development build does the same (#3794).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

for (const [group, name] of [['paint', 'fill-extrusion-layer-opacity'], ['layout', 'fill-extrusion-roof-shape'], ['layout', 'fill-extrusion-roof-direction'],
    ['paint', 'fill-extrusion-roof-color'], ['paint', 'fill-extrusion-roof-height']]) {
    test(`${name}: the main API reports an unknown property, once for each layer`, () => {
        const warnings: string[] = [], warn = console.warn;
        console.warn = (m: string) => { warnings.push(m); };
        try {
            const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
            const style = {layers: [{id: 'a', type: 'fill-extrusion', source: 's', [group]: {[name]: 1}}]};
            check(c, 4, style);
            check(c, 4, style);
        } finally { console.warn = warn; }
        assert.equal(warnings.length, 1, warnings.join('\n'));
        assert.match(warnings[0], new RegExp(`^\\[map-jr-gl\\] E1139 .*"${name}".*no such property in the style specification`));
    });
}
