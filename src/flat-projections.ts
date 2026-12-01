// The check of the flat projections of `addFlatProjection`, which loads on demand at the first call
// (projection-stubs.ts). A projection that passes goes into `flats` of geo.ts, where `flatName` finds it. The code that
// draws it is reproject.ts, which this module imports so that it loads at the same time.
import {flats} from './geo.ts';
import {PROJECTIONS} from './reproject.ts';
import {flatCalls} from './projection-stubs.ts';

/** A flat projection for `addFlatProjection`. */
export interface FlatProjection {
    /** The name, as `projection.type` of the style gives it (`'mollweide'`). It has no colon: a name with a colon is a projection of `addProjection`. */
    name: string;
    /** The longitude from the central meridian `lambda` (-π to π) and the latitude `phi` (-π/2 to π/2), in radians, to `[x, y]` on a sphere of radius 1, y to the north. */
    project(lambda: number, phi: number): number[];
    /**
     * The body of the same function in GLSL ES 3.00: it reads the floats `lambda` and `phi` and returns a `vec2`
     * (`return vec2(lambda * cos(phi), phi);`). It can declare local variables and use loops and the functions of GLSL.
     */
    glsl: string;
}

const PI = Math.PI;
/** The names of the projections that the library has: a flat projection cannot take one. */
const BUILT_IN = ['mercator', 'globe', 'vertical-perspective', 'identity', ...Object.keys(PROJECTIONS)];

/** Whether `project` gives two finite numbers at the points of a grid over the world, the poles and the edges included. */
function finite(project: FlatProjection['project']) {
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
        const r = project(-PI + i * PI / 6, -PI / 2 + j * PI / 12);
        if (!Number.isFinite(r?.[0]) || !Number.isFinite(r?.[1])) return [-180 + i * 30, -90 + j * 15];
    }
}

/** The log of the compiler when `glsl` (with `lambda` and `phi`) does not compile in a function that gives a vec2, as the map compiles it. Undefined without WebGL2. */
function compileError(glsl: string): string | undefined {
    const gl = globalThis.document?.createElement('canvas').getContext('webgl2');
    if (!gl) return;
    const s = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\nvec2 flatOf(float l, float p) { ' + body(glsl) + '\n}\nvoid main() { gl_Position = vec4(flatOf(0.5, 0.5), 0.0, 1.0); }');
    gl.compileShader(s);
    const log = gl.getShaderParameter(s, gl.COMPILE_STATUS) ? undefined : (gl.getShaderInfoLog(s) ?? '').trim() || 'no log';
    gl.deleteShader(s);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return log;
}

/** The body of `flatOf` of reproject.ts, which reads `l` and `p`, for the GLSL of a projection that reads `lambda` and `phi`. */
const body = (glsl: string) => 'float lambda = l, phi = p;\n' + glsl;

/** Checks the calls of `addFlatProjection` that projection-stubs.ts recorded, in their order. */
export function sync() {
    for (const p of flatCalls.splice(0)) {
        const name = p?.name, quoted = JSON.stringify(name);
        if (typeof name != 'string' || !name || name.includes(':') || BUILT_IN.includes(name)) {
            console.error(`[map-jr-gl] E2825 addFlatProjection(): the name ${quoted} is not a name for a flat projection. Give a string without a colon that is not the name of a built-in projection, like "mollweide": a name with a colon is for addProjection().`);
            continue;
        }
        if (flats.has(name)) { console.error(`[map-jr-gl] E12825 addFlatProjection(): a flat projection named ${quoted} is registered already. Use another name.`); continue; }
        if (typeof p.project != 'function' || typeof p.glsl != 'string') {
            console.error(`[map-jr-gl] E22825 addFlatProjection(): the projection ${quoted} needs a function "project" (lambda, phi in radians to [x, y]) and a string "glsl" with the body of the same function in GLSL.`);
            continue;
        }
        let at: number[] | undefined;
        try { at = finite(p.project); } catch (error) {
            console.error(`[map-jr-gl] E52825 addFlatProjection(): project() of the projection ${quoted} threw "${error}". It must give [x, y] for each longitude from -π to π and each latitude from -π/2 to π/2, in radians.`);
            continue;
        }
        if (at) {
            const [longitude, latitude] = at;
            console.error(`[map-jr-gl] E32825 addFlatProjection(): project() of the projection ${quoted} does not give two finite numbers at the longitude ${longitude} and the latitude ${latitude} (degrees). It must give [x, y] for each longitude from -π to π and each latitude from -π/2 to π/2, in radians.`);
            continue;
        }
        const log = compileError(p.glsl);
        if (log) { console.error(`[map-jr-gl] E42825 addFlatProjection(): the GLSL of the projection ${quoted} does not compile: ${log} Write the body of a function that reads the floats lambda and phi and returns a vec2.`); continue; }
        const project = p.project, glsl = body(p.glsl);
        flats.set(name, {f: (l, q) => project(l, q), glsl});
    }
}
