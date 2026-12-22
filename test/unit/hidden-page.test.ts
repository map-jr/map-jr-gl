// Unit test for #4915: an engine that the page pauses (the page is hidden) and that has reported `idle` plans no frame for
// new data, and the end of the pause plans one frame for all of it. A command that is not data ends the rest until the next
// `idle`. A `ping` of the watch does not: no `idle` follows it, and a loop of `animations` would then draw on.
// The test stubs `frame()` and counts its calls.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine/engine.ts';

const engine = () => {
    const count = {frames: 0};
    const e = Object.assign(Object.create(Engine.prototype), {
        canvas: {width: 1, height: 1}, tr: {}, scheduled: false, wants: 0, served: 0, drew: true, shots: [], paused: false, rest: true, wasIdle: true,
        frame(this: {served: number; wants: number}) { this.served = this.wants; count.frames++; },
    });
    return {e, count};
};
// (Without `requestAnimationFrame`, the engine plans a frame with a timer of 16 ms.)
const nextFrame = () => new Promise(r => setTimeout(r, 40));

test('hidden page: a paused engine at rest draws no frame for data, and one frame when the pause ends', async () => {
    const {e, count} = engine();
    e.command({type: 'pause', on: true});
    for (let i = 0; i < 3; i++) { e.command({type: 'repaint'}); await nextFrame(); }
    assert.equal(count.frames, 0);
    e.command({type: 'pause', on: false});
    await nextFrame();
    assert.equal(count.frames, 1);
});

test('hidden page: the end of a pause without new data draws no frame and keeps the map idle', async () => {
    const {e, count} = engine();
    e.command({type: 'pause', on: true});
    e.command({type: 'pause', on: false});
    await nextFrame();
    assert.equal(count.frames, 0);
    assert.equal(e.wasIdle, true);
});

test('hidden page: a command that is not data is drawn while the engine is paused', async () => {
    const {e, count} = engine();
    e.command({type: 'pause', on: true});
    e.command({type: 'snapshot', id: 1, mime: 'image/png'});
    await nextFrame();
    assert.equal(count.frames, 1);
});

test('hidden page: a ping while a frame is planned does not end the rest', async () => {
    const {e, count} = engine();
    e.command({type: 'repaint'}); // (as a loop, which always has a frame planned)
    e.command({type: 'ping', n: 1});
    e.command({type: 'pause', on: true});
    await nextFrame();
    assert.equal(count.frames, 1); // (the frame that was planned)
    e.repaint(); // (the next frame of the loop)
    await nextFrame();
    assert.equal(count.frames, 1);
});
