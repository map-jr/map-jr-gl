// Unit test for #4931: in a worker, the engine draws a frame only when the GPU has done the frame two before it. Firefox
// queued about 275 frames of a 6 s ease for software GL, and a new map of the page got its context 15 to 20 s after the
// ease had ended. The test stubs the context and `frame()`, and records the frames that the animation frames draw.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine/engine.ts';

const SIGNALED = 37145, UNSIGNALED = 37144;
const engine = () => {
    const gpu = {status: UNSIGNALED, fences: 0, deleted: 0};
    const gl = {SYNC_GPU_COMMANDS_COMPLETE: 37143, SYNC_STATUS: 37140, SIGNALED, isContextLost: () => false,
        fenceSync: () => (gpu.fences++, {}), getSyncParameter: () => gpu.status, deleteSync: () => { gpu.deleted++; }};
    let drawn = 0;
    // (In Node `document` is missing, as in a worker, so the engine of the test uses the fence.)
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

test('gpu fence: an engine on the main thread uses no fence', async () => {
    const {e, gpu, drawn} = engine();
    e.fence = undefined;
    e.repaint(); await frames(2);
    e.repaint(); await frames(2);
    assert.deepEqual([drawn(), gpu.fences], [2, 0]);
});
