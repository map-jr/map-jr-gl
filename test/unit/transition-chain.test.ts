// A paint value that the page sets in each frame starts a new transition during the one before. The chain of
// transitions keeps only the ones that have not ended, so its memory stays bounded (#4406: the compat animation example
// set circle-radius 60 times a second, and the engine's heap grew by about 2 MB a second until the tab crashed).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setFlagsFromString} from 'node:v8';
import {runInNewContext} from 'node:vm';
import {compileLayer, transition} from '../../src/style/style.ts';
setFlagsFromString('--expose-gc');
const gc = runInNewContext('gc') as () => void;

test('transition: values set in each frame keep a chain only as long as the transition', async () => {
    let now = 0;
    const clock = () => now;
    const layer = (r: number) => ({id: 'c', type: 'circle', source: 's', paint: {'circle-radius': r}} as any);
    let was = compileLayer(layer(8))!;
    // (The value that the first change set: nothing may keep it once its transition has ended.)
    let first: WeakRef<object> | undefined;
    for (let i = 1; i <= 1000; i++) {
        now = i * 16;
        const json = layer(8 + i % 16), l = compileLayer(json)!;
        transition(l, json, was, undefined, now, clock);
        first ??= new WeakRef(l.p.radius);
        was = l;
    }
    // (A WeakRef keeps its object until the end of the task that made it.)
    await new Promise(r => setImmediate(r));
    gc();
    assert.equal(first!.deref(), undefined, 'the transition of the first change is still kept');
    // The value is still the blend of the transitions: it is between the values that were set.
    const r = was.p.radius.eval(16) as number;
    assert.ok(r >= 8 && r <= 24, String(r));
    now += 300;
    assert.equal(was.p.radius.eval(16), 8 + 1000 % 16);
});
