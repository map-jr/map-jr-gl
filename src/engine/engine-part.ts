// The part `engine` of the worker (#3969): the renderer, which only the engine worker loads, while the style and the first
// tiles load. A tile worker does not load it. The modules that the tile workers also use are not in it: it reads them from
// `MapJrWorker`, the global of the worker file (see build.mjs). Its exports go onto `MapJrWorker` in the engine worker, for
// the parts that the engine loads later (globe, layers, query, debug, dem); build.mjs stops when one of them imports a
// name of the engine that is not exported here.
export {Engine} from './engine.ts';
export {SHADERS, VS_COMMON, FS_CLIP_SCREEN, TERRAIN_GLSL, lightOnMap, opaque, skyValues} from './gl.ts';
export {boxAround, flatSize, groundSteps, liftOf, lineCircles, padBy, perspective, quadBox, renderItems, stretchAt} from '../labels/placement.ts';
