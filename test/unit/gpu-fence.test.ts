// Unit test for #4931: in a worker in Firefox, the engine draws a frame only when the GPU has done the frame two before it. Firefox
// queued about 300 frames of a 6 s ease for software GL, and a new map of the page got its context 14 to 23 s after its
// start. The test stubs the context and `frame()`, and records the frames that the animation frames draw.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine/engine.ts';

const SIGNALED = 37145, UNSIGNALED = 37144;
const engine = () => {
    const gpu = {status: UNSIGNALED, fences: 0, deleted: 0};
    const gl = {SYNC_GPU_COMMANDS_COMPLETE: 37143, SYNC_STATUS: 37140, SIGNALED, isContextLost: () => false,
        fenceSync: () => (gpu.fences++, {}), getSyncParameter: () => gpu.status, deleteSync: () => { gpu.deleted++; }};
    let drawn = 0;
    // (`fence: null` is the state of an engine in a worker in Firefox, which uses the fence.)
    const e = Object.assign(Object.create(Engine.prototype), {scheduled: false, skipPreFrame: false, wants: 0, served: 0, fence: null, fenceAt: 0, renderer: {gl},
        frame(this: any) { this.served = this.wants; this.fenceUp(); drawn++; }});
    return {e, gpu, drawn: () => drawn};
};
// (Without `requestAnimationFrame`, the engine plans a frame with a timer of 16 ms.)
const frames = (n: number) => new Promise(r => setTimeout(r, 20 * n));

test('gpu fence: a worker engine draws no frame while the GPU has not done the frame before, and draws when it has', async () => {
    const {e, gpu, drawn} = engine();
    e.repaint(); await frames(2);
    assert.equal(drawn(), 1, 'the first frame has no fence before it');
    e.repaint(); await frames(4);
    assert.equal(drawn(), 1, 'the second frame waits for the fence of the first one');
    gpu.status = SIGNALED; await frames(2);
    assert.equal(drawn(), 2, 'the frame that waited is drawn when the fence passes');
    assert.equal(gpu.deleted, 1);
});

test('gpu fence: a fence that has not passed after 1 s is dropped, and the map draws on', async () => {
    const {e, drawn} = engine();
    e.repaint(); await frames(2);
    e.fenceAt -= 1000;
    e.repaint(); await frames(2);
    assert.equal(drawn(), 2);
});

test('gpu fence: an engine on the main thread or outside Firefox uses no fence', async () => {
    const {e, gpu, drawn} = engine();
    e.fence = undefined;
    e.repaint(); await frames(2);
    e.repaint(); await frames(2);
    assert.deepEqual([drawn(), gpu.fences], [2, 0]);
});
