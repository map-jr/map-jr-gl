// A stand-in for src/engine/gl.ts: a renderer whose every method, and every method of its WebGL context, does nothing and
// returns undefined, so that the engine starts in Node with no WebGL (test/unit/request-timeout.test.ts).
export const SPRITE_ATLAS = 2048;
export const emptyTile = () => ({labels: Object.create(null), batches: Object.create(null)});
const calls = () => new Proxy({}, {get: (o, k) => k in o ? o[k] : () => undefined});
export class GLRenderer {
    gl = calls();
    // (Every program has linked, so that 3D terrain turns on: see `terrainPart` in src/engine/engine.ts.)
    linked() { return true; }
    constructor() {
        return new Proxy(this, {get: (o, k) => k in o ? o[k] : () => undefined});
    }
}
// (What src/engine/layers-more.ts, the part of the code for pictures, takes from gl.ts.)
export const SHADERS = {}, VS_COMMON = '', FS_CLIP_SCREEN = '', TERRAIN_GLSL = '';
