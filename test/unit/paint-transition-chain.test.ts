// A paint value that the page changes in each frame (setPaintProperty in requestAnimationFrame) makes a new transition
// in each frame. A transition that has ended lets go of the value before it, as `prior = null` of MapLibre GL JS does,
// so the values of old frames can be collected. Before, each transition kept the one before it, and the memory grew
// until Safari ended the tab (#4406).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setFlagsFromString} from 'node:v8';
import {runInNewContext} from 'node:vm';
import {compileLayer, transition} from '../../src/style/style.ts';

setFlagsFromString('--expose-gc');
const gc = runInNewContext('gc') as () => void;

const circle = (radius: number) => ({id: 'c', type: 'circle', source: 's', paint: {'circle-radius': radius}}) as any;

test('transition: 1000 changes of a paint value, one in each frame, keep no chain of old values', async () => {
    let now = 0;
    const clock = () => now;
    let was = compileLayer(circle(8))!;
    const first = new WeakRef(was.p.radius);
    for (let i = 1; i <= 1000; i++) {
        now = i * 16;
        const json = circle(8 + i % 16), l = compileLayer(json)!;
        transition(l, json, was, undefined, now, clock);
        // (The engine evaluates the value in each frame that it draws.)
        l.p.radius.eval(0);
        was = l;
    }
    await new Promise(r => setTimeout(r, 0));
    gc();
    assert.equal(first.deref(), undefined, 'the first value is still kept by the transitions after it');
});

test('transition: a transition replaced midway starts from the value that it has reached, as in MapLibre GL JS', () => {
    let now = 0;
    const clock = () => now;
    const a = circle(0), b = circle(100), c = circle(0);
    const la = compileLayer(a)!, lb = compileLayer(b)!;
    // 0 to 100 over 300 ms (the default transition), from 0 ms.
    transition(lb, b, la, undefined, now, clock);
    now = 150;
    const mid = lb.p.radius.eval(0) as number;
    assert.ok(mid > 0 && mid < 100, `the first transition is midway: ${mid}`);
    // At 150 ms the value goes to 0 again: the new transition starts at the value reached, not at 100.
    const lc = compileLayer(c)!;
    transition(lc, c, lb, undefined, now, clock);
    assert.equal(lc.p.radius.eval(0), mid);
    now = 150 + 300;
    assert.equal(lc.p.radius.eval(0), 0);
});
