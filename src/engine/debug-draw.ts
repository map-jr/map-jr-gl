/**
 * The debug drawing of MapLibre GL JS for the compat entry (#3075): collision boxes and circles (`showCollisionBoxes`),
 * tile borders (`showTileBoundaries`), the padding (`showPadding`) and the overdraw view (`showOverdrawInspector`).
 * It is a part that loads on demand (see parts.ts): a map loads it only when one of these options is turned on. The
 * functions run as methods of the renderer (`GLRenderer` of gl.ts), which calls `begin` before it draws a frame and
 * `end` after.
 */
import {EXTENT} from '../geo/geo.ts';
import {SHADERS, type Scene} from './gl.ts';

/** The switches of the debug drawing, the code of this part, and the boxes that the last placement rejected. */
export interface Debug {
    code: typeof import('./debug-draw.ts');
    showCollisionBoxes?: boolean; showOverdrawInspector?: boolean; showPadding?: boolean; showTileBoundaries?: boolean;
    /** See `rejected` of `placing` in placement.ts. */
    rejected?: number[][];
    /** Whether the programs are linked for the overdraw view (see `overdrawFs`). */
    linked?: boolean;
    buf?: WebGLBuffer; vao?: WebGLVertexArrayObject;
}

// Lines and rings in pixels of the screen, in premultiplied colors. A vertex of a ring has its offset from the center
// of the circle and the radius (`a_ring`): the fragment is drawn where its distance from the center is near the radius,
// as in the program `collisionCircle` of MapLibre GL JS. A vertex of a line has a radius of 0, and all of it is drawn.
/** Adds the program `debug` to `SHADERS` (see `part()`; #3284). */
export const registerShaders = () => { SHADERS.debug = [`L(0) vec2 a_pos; L(1) vec4 a_color; L(2) vec3 a_ring; uniform vec2 u_view; out vec4 v_color; out vec3 v_ring;
void main() { v_color = a_color; v_ring = a_ring; gl_Position = vec4(a_pos / u_view * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0); }`,
`in vec4 v_color; in vec3 v_ring; out vec4 o;
void main() { o = v_color * smoothstep(-0.9, 0.0, -abs(length(v_ring.xy) - v_ring.z)); }`]; };

/**
 * The fragment shader `fs` for the overdraw view: each fragment that it draws is white, which the blend of `begin` adds
 * to the picture as one eighth of white, as `OVERDRAW_INSPECTOR` of MapLibre GL JS does. (Every fragment shader of the
 * renderer writes `o`; one that discards still discards.)
 */
export const overdrawFs = (fs: string) => fs.replace(/void main\s*\(\s*\)/, 'void main0()') + '\nvoid main() { main0(); o = vec4(1.0); }';

/**
 * Before a frame: with the overdraw view, every draw call adds one eighth of white for each fragment (the blend of
 * `colorModeForRenderPass` of MapLibre GL JS), so the calls of the renderer that set another blend do nothing until `end`.
 * The programs are linked again when the view is turned on or off.
 */
export function begin(this: any) {
    const d: Debug = this.debug, gl: WebGL2RenderingContext = this.gl, od = !!d.showOverdrawInspector;
    if (od !== !!d.linked) {
        d.linked = od;
        for (const p of [...Object.values(this.programs), ...Object.values(this.globePrograms)] as {prog: WebGLProgram}[]) gl.deleteProgram(p.prog);
        this.programs = {}; this.globePrograms = {}; this.current = null;
    }
    if (od) {
        const P = Object.getPrototypeOf(gl);
        gl.blendColor(1 / 8, 1 / 8, 1 / 8, 0);
        P.blendFunc.call(gl, gl.CONSTANT_COLOR, gl.ONE);
        Object.assign(gl, {blendFunc() {}, disable: (c: number) => c !== gl.BLEND && P.disable.call(gl, c)});
    }
}

/** After a frame: the blend of the renderer comes back, and the collision boxes, the tile borders and the padding are drawn over the map. */
export function end(this: any, s: Scene) {
    const d: Debug = this.debug, gl: WebGL2RenderingContext = this.gl, tr = s.tr;
    delete (gl as any).blendFunc; delete (gl as any).disable;
    const v: number[] = [], tris: number[] = [];
    const seg = (x0: number, y0: number, x1: number, y1: number, c: number[]) => v.push(x0, y0, ...c, 0, 0, 0, x1, y1, ...c, 0, 0, 0);
    const box = ([x0, y0, x1, y1]: number[], c: number[]) => { seg(x0, y0, x1, y0, c); seg(x1, y0, x1, y1, c); seg(x1, y1, x0, y1, c); seg(x0, y1, x0, y0, c); };
    // (A circle is the square around it, 1.2 times its radius, as in MapLibre GL JS: two triangles.)
    const circle = (b: number[], c: number[]) => {
        const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, r = (b[3] - b[1]) / 2, e = r * 1.2;
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) tris.push(x + i * e, y + j * e, ...c, i * e, j * e, r);
    };
    if (d.showCollisionBoxes) {
        // The colors of MapLibre GL JS: blue for what is placed and red for what a collision rejected.
        const blue = [0, 0, 0.25, 0.25], red = [0.5, 0, 0, 0.5], ring = [0, 0, 0.5, 0.25];
        for (const p of s.labels) {
            // (Text along a line has circles also when it is one glyph, which placement keeps as a box of the glyph: the circle
            // has the height of the box.)
            const along = p.curve || (p.src.angle !== null && !p.src.upright && p.shaped);
            for (const b of p.boxes ?? []) if (along) circle(b, ring); else box(b, blue);
            if (p.iconBox) box(p.iconBox, blue);
        }
        for (const b of d.rejected ?? []) if (b[4] === 1) circle(b, red); else box(b, b[4] ? [0.05, 0, 0, 0.05] : red);
    }
    if (d.showTileBoundaries) {
        // The tiles of one source, as `selectDebugSource` of MapLibre GL JS chooses it: of the sources of the visible layers, one
        // of vector tiles before others, and of those the one with the deepest tiles.
        let best: Scene['items'] extends Map<string, infer T> ? T : never = [], rank = -1;
        for (const L of s.layers) {
            const items = L.source && L.visible && tr.zoom >= L.minzoom && tr.zoom < L.maxzoom ? s.items.get(L.source) : undefined;
            if (!items?.length) continue;
            const r = (/^(raster|hillshade|color-relief)$/.test(L.type) ? 0 : 100) + Math.max(...items.map(it => it.id.z));
            if (r > rank) { rank = r; best = items; }
        }
        const red = [1, 0, 0, 1];
        for (const it of best) {
            const c = [[0, 0], [EXTENT, 0], [EXTENT, EXTENT], [0, EXTENT]].map(([x, y]) => tr.projectTile(it.id, x, y, undefined, [0, 0, 0]));
            for (let i = 0; i < 4; i++) seg(c[i][0], c[i][1], c[(i + 1) % 4][0], c[(i + 1) % 4][1], red);
        }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (v.length || tris.length) {
        this.use('debug', tr);
        if (!d.vao) {
            d.vao = gl.createVertexArray()!; d.buf = gl.createBuffer()!;
            gl.bindVertexArray(d.vao); gl.bindBuffer(gl.ARRAY_BUFFER, d.buf);
            [2, 4, 3].reduce((at, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, at); return at + n * 4; }, 0);
        }
        gl.bindVertexArray(d.vao); gl.bindBuffer(gl.ARRAY_BUFFER, d.buf!);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...v, ...tris]), gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.LINES, 0, v.length / 9);
        gl.drawArrays(gl.TRIANGLES, v.length / 9, tris.length / 9);
    }
    if (d.showPadding) {
        // As in MapLibre GL JS: a line of 3 pixels at each side of the padding (top red, bottom green, left blue, right
        // magenta) and a cyan cross of 20 pixels at the center, drawn by clearing rectangles of the screen.
        const [top, right, bottom, left] = tr.padding, w = tr.width, h = tr.height, k = this.canvas.width / w;
        const rect = (x: number, y: number, rw: number, rh: number, c: number[]) => {
            gl.scissor(x * k, y * k, rw * k, rh * k);
            gl.clearColor(c[0], c[1], c[2], 1);
            gl.clear(gl.COLOR_BUFFER_BIT);
        };
        gl.enable(gl.SCISSOR_TEST);
        rect(0, h - top + 1.5, w, 3, [1, 0, 0]);
        rect(0, bottom + 1.5, w, 3, [0, 1, 0]);
        rect(left - 1.5, 0, 3, h, [0, 0, 1]);
        rect(w - right - 1.5, 0, 3, h, [1, 0, 1]);
        const x = tr.cx, y = h - tr.cy;
        rect(x - 1, y - 10, 2, 20, [0, 1, 1]);
        rect(x - 10, y - 1, 20, 2, [0, 1, 1]);
        gl.disable(gl.SCISSOR_TEST);
    }
}
