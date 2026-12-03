// An unset fill-outline-color is the fill color (as in MapLibre GL JS), so setting it at run time changes from the fill
// color and not from transparent (#2736; the render test regressions/mapbox-gl-js#6238).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer, transition} from '../../src/style/style.ts';
import {NAMED} from '../../src/style/color-names.ts';
import {useColorNames} from '../../src/style/expr.ts';
useColorNames(NAMED);

test('transition: a fill-outline-color that was unset starts at the fill color', () => {
    const was = {id: 'f', type: 'fill', source: 's', paint: {'fill-color': '#ff0000'}} as any;
    const json = {...was, paint: {'fill-color': '#ff0000', 'fill-outline-color': '#0000ff'}};
    const l = compileLayer(json)!;
    assert.ok(transition(l, json, compileLayer(was)!, undefined, performance.now() + 10000) > 0);
    const c = l.p.outline.eval(0) as number[]; // (before the start of the transition)
    assert.deepEqual(c.slice(0, 3), [1, 0, 0]);
    assert.equal(c[3], 1);
});
