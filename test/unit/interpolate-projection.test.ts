// An `interpolate` between two projections gives the transition {from, to, transition} between stops, as
// `ProjectionDefinition.interpolate` of MapLibre GL JS does, and the name of a projection at or past a stop (#3119).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileProp} from '../../src/style/expr.ts';

test('interpolate between two projections gives the transition', () => {
    const p = compileProp(['interpolate', ['linear'], ['zoom'], 0, 'vertical-perspective', 10, 'mercator'], 'raw', 'mercator');
    const f: any = {type: 1, properties: {}};
    assert.deepEqual(p.eval(5, f), {from: 'vertical-perspective', to: 'mercator', transition: 0.5});
    assert.equal(p.eval(0, f), 'vertical-perspective');
    assert.equal(p.eval(12, f), 'mercator');
});

test("a legacy function with string stops keeps stepping", () => {
    const p = compileProp({type: "interval", stops: [[0, "0"], [10, "1"]]}, "string", "x");
    assert.equal(p.eval(5, {type: 1, properties: {}} as any), "0");
});
