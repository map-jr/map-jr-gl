// Diagnostics of WebGL for #3009 on the macOS Firefox runner. Not for main: branch diag/3009-fill-tile only.
// `install(page, {variant})` wraps getContext, the draws and requestAnimationFrame in the page and in every classic worker
// that the page starts while it is installed (a blob that runs the hook and then imports the worker file). The engine
// (src/engine/gl.ts, on this branch) calls `self.__diag3009(info)` with the tiles of each fill and line layer, each batch
// that it leaves out of the view, and each batch just before it draws it; the next draw calls carry that tag, and the
// hook records for them the GL state, the element buffer and, with the variant `probe`, the indices, the vertices
// through the tile matrix, the colors of the vertices and the pixels before and after the draw.
//
// Variants (one map each, the fill of the check alone):
//   state     records the state only (getParameter): the least change of timing.
//   probe     reads back the buffers (getBufferSubData) and the pixels around each tagged draw.
//   nostencil disables STENCIL_TEST before each tagged draw.     nodepth   disables DEPTH_TEST before each tagged draw.
//   noscissor disables SCISSOR_TEST before each tagged draw.
//   reupload  reads each buffer of the tagged draw back and uploads it again (bufferData) before the draw (and probes).
//   nocull    makes the engine draw each batch whole, without the ranges of the cells in the view (`inView`).
//   noclip    the fill fragment shader without the discard by u_clip and u_screen (FS_CLIP_SCREEN).
//   const     the fill fragment shader writes opaque magenta and does nothing else.
//   clipshift the clip of FS_CLIP_SCREEN with p and u_clip relative to the corner of the tile (u_clip.xy): each tile compares against 0 to 4096.
//   clipshow  no discard: red and green = where p falls in u_clip (0.25 low edge, 0.75 high edge), blue = 1 where the clip would discard.
//   show1..show15 the fill with a_color and a_color1 as varyings of their own and a fragment shader that shows one group
//             of the inputs of the color, encoded with NaN 255, +Inf 250, -Inf 5 and x = lo + (byte - 20) / 210 * (hi - lo):
//             see DIAG_SHOW in src/engine/gl.ts for the groups and the ranges. show15 is the color of the fill with alpha 1
//             (magenta when it has a NaN).
//   tri       (1) every draw call of the frames, tagged or not, with its program, call, count and the pixel at
//             [150,25] (GL rows from the bottom; the middle of the bottom-right quarter) before and after it: the line `seq`;
//             (2) the positions that the GPU's vertex shader of the fill gives the vertices of each tile (transform feedback
//             of gl_Position, with the uniforms of the draw), against the clip coordinates that JS computes from the
//             tile matrix: the line `tf`; (3) at the report, triangles drawn with a program of its own (gl_Position = the
//             attribute, opaque green, the canvas cleared to black first) in the default framebuffer and in a framebuffer
//             object of the same size: the two triangles of each tile with the clip coordinates of JS (`js`, w as the
//             engine has it, and `jsw1`, divided by w), with those of the transform feedback (`tf`) and clamped to
//             [-1.5, 1.5] (`clamp`); and a rectangle from -0.2 to s in each quarter (signs of x and y), for s of 1.2 to 20, with
//             w 1 and w 150 (`q`). Each result is 4 bits, one per quarter middle (top-left, top-right, bottom-left,
//             bottom-right), 1 where the pixel is green: the line `tri`.
//   (Every tagged fill draw records each active uniform of its program, `uni`. The shader variants also probe, as `probe` does. The first tagged fill draw logs the program source and the precisions: the line `shader`.)

function hook(where, opts = {}) {
    if (self.__glDiag) return;
    const V = opts.variant || 'state', probe = ['probe', 'tri', 'reupload', 'noclip', 'const', 'clipshift', 'clipshow'].includes(V) || V.startsWith('show');
    // (`tid` tells the threads apart: the render worker of a map that was destroyed can still answer the report.)
    const G = self.__glDiag = {recs: [], where, variant: V, ev: [], draws: new Map(), untagged: {}, seq: [], vaos: [], tf: {}, tiles: {}, frame: 0, progs: [], tid: Math.random().toString(36).slice(2, 6)};
    const recOf = gl => G.recs.find(r => r.gl === gl);
    const W = self.WebGL2RenderingContext?.prototype, saved = [];
    const wrap = (obj, name, make) => { if (!obj?.[name]) return; const orig = obj[name]; saved.push([obj, name, orig]); obj[name] = make(orig); };
    for (const proto of [self.HTMLCanvasElement?.prototype, self.OffscreenCanvas?.prototype]) wrap(proto, 'getContext', orig => function (type, ...rest) {
        const ctx = orig.call(this, type, ...rest);
        if (ctx && /webgl/.test(type) && !recOf(ctx)) G.recs.push({gl: ctx, draws: 0, frames: 0, errors: {}});
        return ctx;
    });
    let tag = null;
    self.__diag3009 = info => {
        if (info.items || info.outsideView) { if (G.ev.length < 400) G.ev.push({f: G.frame, ...info}); return; }
        tag = {...info, k: 0};
    };
    if (V === 'nocull') self.__diag3009nocull = true;
    // (The engine of this branch takes another fragment shader for the fill: see DIAG_FS in src/engine/gl.ts.)
    if (['noclip', 'const', 'clipshift', 'clipshow'].includes(V)) self.__diag3009fs = V;
    if (/^show\d+$/.test(V)) self.__diag3009fs = 'show:' + V.slice(4);
    // (Every active uniform of the program in use as the GPU has it, by its name in the build: the line `shader` has the
    // declarations, from which the source name of each follows.)
    const uniformsOf = gl => {
        const prog = gl.getParameter(gl.CURRENT_PROGRAM), out = {};
        for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) {
            const info = gl.getActiveUniform(prog, i), v = gl.getUniform(prog, gl.getUniformLocation(prog, info.name));
            out[info.name] = v != null && typeof v === 'object' ? Array.from(v, x => typeof x === 'number' ? +x.toPrecision(7) : x) : v;
        }
        return out;
    };
    // The source of the program of the first tagged fill draw (as the page gave it, after HEAD and the defines), its logs,
    // and the precision of the shaders of the context.
    const shaderOf = gl => {
        const prog = gl.getParameter(gl.CURRENT_PROGRAM), sh = (prog && gl.getAttachedShaders(prog)) || [];
        const pf = (st, t) => { const f = gl.getShaderPrecisionFormat(st, t); return f && [f.rangeMin, f.rangeMax, f.precision]; };
        const out = {prec: {fsHighFloat: pf(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT), fsHighInt: pf(gl.FRAGMENT_SHADER, gl.HIGH_INT), fsMediumFloat: pf(gl.FRAGMENT_SHADER, gl.MEDIUM_FLOAT), vsHighFloat: pf(gl.VERTEX_SHADER, gl.HIGH_FLOAT)},
            link: gl.getProgramParameter(prog, gl.LINK_STATUS), progLog: gl.getProgramInfoLog(prog)?.slice(0, 300)};
        for (const s of sh) {
            const fs = gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER, src = gl.getShaderSource(s) ?? '';
            // (The fragment shader whole, up to 1,600 characters; the vertex shader from its last 1,000, where main is.)
            out[fs ? 'fs' : 'vs'] = fs ? src.slice(0, 1600) : src.slice(-1000);
            out[fs ? 'fsLog' : 'vsLog'] = gl.getShaderInfoLog(s)?.slice(0, 300);
        }
        return out;
    };
    const r3 = v => typeof v === 'number' ? +v.toFixed(3) : v;
    // (The GL state that decides whether a fragment of the draw reaches the drawing buffer.)
    const stateOf = gl => {
        const P = n => gl.getParameter(n), on = n => gl.isEnabled(n);
        return {
            fb: P(gl.DRAW_FRAMEBUFFER_BINDING) ? 'fbo' : 'default', vp: Array.from(P(gl.VIEWPORT)), dbuf: [gl.drawingBufferWidth, gl.drawingBufferHeight],
            stencil: on(gl.STENCIL_TEST) ? [P(gl.STENCIL_FUNC), P(gl.STENCIL_REF), P(gl.STENCIL_VALUE_MASK), P(gl.STENCIL_WRITEMASK), P(gl.STENCIL_BACK_FUNC), P(gl.STENCIL_BACK_REF)] : 0,
            depth: on(gl.DEPTH_TEST) ? [P(gl.DEPTH_FUNC), P(gl.DEPTH_WRITEMASK), Array.from(P(gl.DEPTH_RANGE))] : 0,
            scissor: on(gl.SCISSOR_TEST) ? Array.from(P(gl.SCISSOR_BOX)) : 0,
            cull: on(gl.CULL_FACE) ? [P(gl.CULL_FACE_MODE), P(gl.FRONT_FACE)] : 0, discard: on(gl.RASTERIZER_DISCARD) ? 1 : 0,
            blend: on(gl.BLEND) ? [P(gl.BLEND_SRC_RGB), P(gl.BLEND_DST_RGB), P(gl.BLEND_SRC_ALPHA), P(gl.BLEND_DST_ALPHA), P(gl.BLEND_EQUATION_RGB)] : 0,
            colorMask: P(gl.COLOR_WRITEMASK).map(Number).join(''), polyOffset: on(gl.POLYGON_OFFSET_FILL) ? 1 : 0, sampleCov: on(gl.SAMPLE_COVERAGE) ? 1 : 0, a2c: on(gl.SAMPLE_ALPHA_TO_COVERAGE) ? 1 : 0,
            prog: G.progs.indexOf(P(gl.CURRENT_PROGRAM)), vao: !!P(gl.VERTEX_ARRAY_BINDING),
        };
    };
    wrap(W, 'createVertexArray', orig => function () { const v = orig.call(this); G.vaos.push(v); return v; });
    wrap(W, 'linkProgram', orig => function (p) { if (!G.progs.includes(p)) G.progs.push(p); return orig.call(this, p); });
    const bufSize = (gl, buf) => { const prev = gl.getParameter(gl.ARRAY_BUFFER_BINDING); gl.bindBuffer(gl.ARRAY_BUFFER, buf); const s = gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE); gl.bindBuffer(gl.ARRAY_BUFFER, prev); return s; };
    // (The whole content of the buffer bound at `target`, or of `buf` bound to ARRAY_BUFFER for the read; at most 4 MB.)
    const readBuf = (gl, target, buf) => {
        const prev = target === gl.ARRAY_BUFFER ? gl.getParameter(gl.ARRAY_BUFFER_BINDING) : null;
        if (buf) gl.bindBuffer(target, buf);
        const size = gl.getBufferParameter(target, gl.BUFFER_SIZE), u8 = new Uint8Array(Math.min(size, 4 << 20));
        try { gl.getBufferSubData(target, 0, u8); } catch (e) { u8.err = String(e); }
        if (buf) gl.bindBuffer(target, prev);
        return {size, u8};
    };
    const attrib = (gl, loc) => {
        const A = n => gl.getVertexAttrib(loc, n);
        return {on: A(gl.VERTEX_ATTRIB_ARRAY_ENABLED), buf: A(gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING), size: A(gl.VERTEX_ATTRIB_ARRAY_SIZE), type: A(gl.VERTEX_ATTRIB_ARRAY_TYPE),
            stride: A(gl.VERTEX_ATTRIB_ARRAY_STRIDE), off: gl.getVertexAttribOffset(loc, gl.VERTEX_ATTRIB_ARRAY_POINTER), cur: Array.from(A(gl.CURRENT_VERTEX_ATTRIB), r3)};
    };
    const px = (gl, x, y) => { const a = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, a); return a.join(','); };
    // gl_Position of the vertices 0..nv-1 as the vertex shader of the current program computes them on the GPU: a program
    // with the same vertex shader, linked for transform feedback, with the uniforms of the current program, drawn as points
    // with RASTERIZER_DISCARD on the bound vertex array. The state that it changes is put back.
    const feedback = (gl, nv) => {
        const prog = gl.getParameter(gl.CURRENT_PROGRAM), vs = gl.getAttachedShaders(prog).find(s => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.VERTEX_SHADER);
        const src = gl.getShaderSource(vs);
        let tp = G.tfProg?.src === src ? G.tfProg.p : null;
        if (!tp) {
            tp = gl.createProgram();
            const v = gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(v, src); gl.compileShader(v);
            const f = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(f, '#version 300 es\nprecision highp float; out vec4 o; void main() { o = vec4(1.0); }'); gl.compileShader(f);
            gl.attachShader(tp, v); gl.attachShader(tp, f); gl.transformFeedbackVaryings(tp, ['gl_Position'], gl.INTERLEAVED_ATTRIBS); gl.linkProgram(tp);
            if (!gl.getProgramParameter(tp, gl.LINK_STATUS)) return 'link: ' + gl.getProgramInfoLog(tp);
            G.tfProg = {src, p: tp};
        }
        gl.useProgram(tp);
        for (let i = 0, n = gl.getProgramParameter(tp, gl.ACTIVE_UNIFORMS); i < n; i++) {
            const info = gl.getActiveUniform(tp, i), from = gl.getUniformLocation(prog, info.name), to = gl.getUniformLocation(tp, info.name);
            if (!from || !to) continue;
            const val = gl.getUniform(prog, from), T = info.type;
            if (T === gl.FLOAT_MAT4) gl.uniformMatrix4fv(to, false, val); else if (T === gl.FLOAT_MAT3) gl.uniformMatrix3fv(to, false, val);
            else if (T === gl.FLOAT_VEC4) gl.uniform4fv(to, val); else if (T === gl.FLOAT_VEC3) gl.uniform3fv(to, val); else if (T === gl.FLOAT_VEC2) gl.uniform2fv(to, val);
            else if (T === gl.FLOAT) gl.uniform1f(to, val); else if (T === gl.INT || T === gl.BOOL || T === gl.SAMPLER_2D) gl.uniform1i(to, +val);
        }
        const out = gl.createBuffer(), prevTF = gl.getParameter(gl.TRANSFORM_FEEDBACK_BUFFER_BINDING);
        gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out); gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, nv * 16, gl.STREAM_READ);
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out);
        gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); RAW.drawArrays.call(gl, gl.POINTS, 0, nv); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD);
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
        const f32 = new Float32Array(nv * 4); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out); gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, f32);
        gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, prevTF); gl.deleteBuffer(out);
        gl.useProgram(prog);
        const err = gl.getError();
        return Array.from({length: nv}, (_, i) => Array.from(f32.subarray(i * 4, i * 4 + 4), x => +x.toPrecision(6))).concat(err ? [['err', err]] : []);
    };
    // The test of (3) of the variant `tri`, at the report: triangles of a program of its own in the default framebuffer
    // and in a framebuffer object, each on a canvas cleared to black, with a bit for each quarter middle that is green.
    const triTest = gl => {
        const P = n => gl.getParameter(n), keep = {prog: P(gl.CURRENT_PROGRAM), vao: P(gl.VERTEX_ARRAY_BINDING), ab: P(gl.ARRAY_BUFFER_BINDING), fb: P(gl.FRAMEBUFFER_BINDING), cc: P(gl.COLOR_CLEAR_VALUE), vp: P(gl.VIEWPORT), blend: gl.isEnabled(gl.BLEND), sc: gl.isEnabled(gl.SCISSOR_TEST)};
        const p = gl.createProgram(), sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); };
        sh(gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0) in vec4 a; void main() { gl_Position = a; }');
        sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 o; void main() { o = vec4(0.0, 1.0, 0.0, 1.0); }');
        gl.linkProgram(p); gl.useProgram(p);
        const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1);
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, mids = [[w >> 2, (3 * h) >> 2], [(3 * w) >> 2, (3 * h) >> 2], [w >> 2, h >> 2], [(3 * w) >> 2, h >> 2]];
        const run = verts => {
            gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts.flat()), gl.STREAM_DRAW); RAW.drawArrays.call(gl, gl.TRIANGLES, 0, verts.length);
            return mids.map(([x, y]) => { const a = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, a); return a[1] > 128 && a[0] < 128 ? 1 : 0; }).join('');
        };
        const cases = [];
        for (const [key, t] of Object.entries(G.tiles)) {
            cases.push([`js ${key}`, t.tri], [`jsw1 ${key}`, t.tri.map(v => [v[0] / v[3], v[1] / v[3], v[2] / v[3], 1])]);
            cases.push([`clamp ${key}`, t.tri.map(v => [Math.max(-1.5, Math.min(1.5, v[0] / v[3])), Math.max(-1.5, Math.min(1.5, v[1] / v[3])), v[2] / v[3], 1])]);
            if (t.tf) cases.push([`tf ${key}`, t.tf]);
        }
        for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) for (const s of [1.2, 2, 3, 5.15, 8, 20]) for (const cw of [1, 150]) {
            const c = (x, y) => [x * sx * cw, y * sy * cw, 0.69 * cw, cw], a = -0.2;
            cases.push([`q ${sx > 0 ? '+' : '-'}${sy > 0 ? '+' : '-'} ${s} w${cw}`, [c(a, a), c(s, a), c(s, s), c(a, a), c(s, s), c(a, s)]]);
        }
        const out = {};
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
        out.fb = cases.map(([name, v]) => `${name}:${run(v)}`);
        const fbo = gl.createFramebuffer(), rb = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
        out.fbo = cases.map(([name, v]) => `${name}:${run(v)}`);
        out.err = gl.getError();
        gl.bindFramebuffer(gl.FRAMEBUFFER, keep.fb); gl.deleteFramebuffer(fbo); gl.deleteRenderbuffer(rb);
        gl.useProgram(keep.prog); gl.bindVertexArray(keep.vao); gl.bindBuffer(gl.ARRAY_BUFFER, keep.ab); gl.deleteVertexArray(vao); gl.deleteBuffer(buf); gl.deleteProgram(p);
        gl.clearColor(...keep.cc); gl.viewport(...keep.vp); if (keep.blend) gl.enable(gl.BLEND); if (keep.sc) gl.enable(gl.SCISSOR_TEST);
        return out;
    };
    const before = (gl, mode, count, type, offset) => {
        const t = tag, d = {f: G.frame, k: t.k, mode, count, type, offset, state: stateOf(gl)};
        if (t.type === 'fill') try { d.uni = uniformsOf(gl); } catch (e) { d.uni = String(e); }
        if (t.type === 'fill' && !G.shader) try { G.shader = shaderOf(gl); } catch (e) { G.shader = {error: String(e)}; }
        const eb = gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
        d.eb = eb ? gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER, gl.BUFFER_SIZE) : null;
        const bpi = type === gl.UNSIGNED_INT ? 4 : type === gl.UNSIGNED_SHORT ? 2 : 1;
        d.overflow = eb && offset + count * bpi > d.eb ? 1 : 0;
        const a0 = attrib(gl, 0), a1 = attrib(gl, 1), a12 = attrib(gl, 12);
        d.a0 = {on: a0.on, size: a0.size, type: a0.type, stride: a0.stride, off: a0.off, vb: a0.buf ? bufSize(gl, a0.buf) : null};
        d.a1 = {on: a1.on, vb: a1.buf ? bufSize(gl, a1.buf) : null, cur: a1.cur}; d.a12 = {on: a12.on, vb: a12.buf ? bufSize(gl, a12.buf) : null, cur: a12.cur};
        if (!probe || !eb) return d;
        // The indices of the draw, the vertices that they name through the tile matrix of the engine, and the colors.
        const E = readBuf(gl, gl.ELEMENT_ARRAY_BUFFER), I = bpi === 4 ? new Uint32Array(E.u8.buffer, 0, E.u8.length >> 2) : new Uint16Array(E.u8.buffer, 0, E.u8.length >> 1);
        const from = offset / bpi, idx = I.subarray(from, Math.min(I.length, from + count));
        let lo = Infinity, hi = -1; for (const i of idx) { if (i < lo) lo = i; if (i > hi) hi = i; }
        d.idx = {err: E.u8.err, n: idx.length, lo, hi, head: Array.from(idx.subarray(0, 6))};
        const P0 = readBuf(gl, gl.ARRAY_BUFFER, a0.buf), comp = a0.type === gl.FLOAT ? 4 : 2, stride = a0.stride || a0.size * comp;
        const dv = new DataView(P0.u8.buffer), nv = Math.floor((P0.u8.length - a0.off) / stride);
        const get = (i, c) => a0.type === gl.FLOAT ? dv.getFloat32(a0.off + i * stride + c * 4, true) : dv.getInt16(a0.off + i * stride + c * 2, true);
        const m = t.m;
        let bx = [Infinity, Infinity, -Infinity, -Infinity], nb = [Infinity, Infinity, -Infinity, -Infinity], area = 0, bad = 0, wbad = 0;
        const ndc = i => {
            const x = get(i, 0), y = get(i, 1); bx = [Math.min(bx[0], x), Math.min(bx[1], y), Math.max(bx[2], x), Math.max(bx[3], y)];
            const cw = m[3] * x + m[7] * y + m[15], X = (m[0] * x + m[4] * y + m[12]) / cw, Y = (m[1] * x + m[5] * y + m[13]) / cw; if (!(cw > 0)) wbad++;
            nb = [Math.min(nb[0], X), Math.min(nb[1], Y), Math.max(nb[2], X), Math.max(nb[3], Y)]; return [X, Y];
        };
        for (let k = 0; k + 2 < idx.length; k += 3) {
            if (idx[k] >= nv || idx[k + 1] >= nv || idx[k + 2] >= nv) { bad++; continue; }
            const [p, q, r] = [ndc(idx[k]), ndc(idx[k + 1]), ndc(idx[k + 2])];
            // (The sum over whole triangles, signed, in NDC units: the parts outside the clip square are not cut away.)
            area += ((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2;
        }
        d.pos = {err: P0.u8.err, vb: P0.size, nv, beyond: bad, wbad, tile: bx.map(v => +v.toFixed(1)), ndc: nb.map(v => +v.toFixed(4)), area: +area.toFixed(4), first: [0, 1, 2].filter(i => i < idx.length && idx[i] < nv).map(i => [get(idx[i], 0), get(idx[i], 1)])};
        if (V === 'tri' && t.type === 'fill') {
            // (The clip coordinates of the vertices of the two triangles as JS computes them; kept for the test at the report.)
            const tri = Array.from(idx.subarray(0, 6), i => [0, 1, 2, 3].map(r => m[r] * get(i, 0) + m[4 + r] * get(i, 1) + m[12 + r]));
            const key = t.id.join('/');
            try { G.tf[key] = {f: G.frame, js: Array.from({length: nv}, (_, i) => [0, 1, 2, 3].map(r => +(m[r] * get(i, 0) + m[4 + r] * get(i, 1) + m[12 + r]).toPrecision(6))), gpu: feedback(gl, nv)}; } catch (e) { G.tf[key] = {error: String(e)}; }
            const tfv = G.tf[key].gpu;
            G.tiles[key] = {tri, tf: Array.isArray(tfv) ? Array.from(idx.subarray(0, 6), i => tfv[i]) : null};
        }
        for (const [name, a] of [['c1', a1], ['c12', a12]]) {
            if (!a.on || !a.buf) continue;
            const C = readBuf(gl, gl.ARRAY_BUFFER, a.buf), cs = a.stride || a.size;
            let amin = 255, amax = 0;
            for (const i of idx) { const o = a.off + i * cs; if (o + 3 < C.u8.length) { amin = Math.min(amin, C.u8[o + 3]); amax = Math.max(amax, C.u8[o + 3]); } }
            const o0 = a.off + (idx[0] ?? 0) * cs;
            d[name] = {err: C.u8.err, size: C.size, first: Array.from(C.u8.subarray(o0, o0 + 4)), amin, amax};
        }
        if (V === 'reupload') {
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, E.u8, gl.STATIC_DRAW);
            const prev = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
            for (const a of [a0, a1, a12]) if (a.on && a.buf) { const B = readBuf(gl, gl.ARRAY_BUFFER, a.buf); gl.bindBuffer(gl.ARRAY_BUFFER, a.buf); gl.bufferData(gl.ARRAY_BUFFER, B.u8, gl.STATIC_DRAW); }
            gl.bindBuffer(gl.ARRAY_BUFFER, prev);
            d.reuploaded = 1;
        }
        // The pixels of the current framebuffer at the middle of the NDC box of the draw (clamped to the screen) and at the
        // middle of each quarter (GL rows count from the bottom), before the draw; `px1` reads them after it.
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const cx = Math.max(0, Math.min(w - 1, Math.round(((Math.max(-1, nb[0]) + Math.min(1, nb[2])) / 2 + 1) / 2 * w)));
        const cy = Math.max(0, Math.min(h - 1, Math.round(((Math.max(-1, nb[1]) + Math.min(1, nb[3])) / 2 + 1) / 2 * h)));
        d.at = [[cx, cy], [w >> 2, (3 * h) >> 2], [(3 * w) >> 2, (3 * h) >> 2], [w >> 2, h >> 2], [(3 * w) >> 2, h >> 2]];
        d.px0 = d.at.map(([x, y]) => px(gl, x, y)).join(' ');
        return d;
    };
    // (The draws of the page's own, unwrapped: the tests of the variant `tri` draw with them.)
    const RAW = {drawArrays: W?.drawArrays};
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) wrap(W, name, orig => function (...a) {
        const r = recOf(this);
        if (r) r.draws++;
        if (!r || !tag) {
            const p = r ? G.progs.indexOf(this.getParameter(this.CURRENT_PROGRAM)) : -2; G.untagged[p] = (G.untagged[p] || 0) + 1;
            if (!r || V !== 'tri') return orig.apply(this, a);
            const s = {f: G.frame, p, call: name, n: /Elements/.test(name) ? a[name === 'drawRangeElements' ? 3 : 1] : a[2], vao: G.vaos.indexOf(this.getParameter(this.VERTEX_ARRAY_BINDING)), px0: px(this, 150, 25)};
            const out = orig.apply(this, a);
            s.px1 = px(this, 150, 25); G.seq.push(s); if (G.seq.length > 120) G.seq.shift();
            return out;
        }
        const gl = this, isEl = /Elements/.test(name), rng = name === 'drawRangeElements';
        const d = before(gl, a[0], isEl ? a[rng ? 3 : 1] : a[2], isEl ? a[rng ? 4 : 2] : null, isEl ? a[rng ? 5 : 3] : a[1]);
        d.call = name;
        const undo = [];
        for (const [v, cap] of [['nostencil', gl.STENCIL_TEST], ['nodepth', gl.DEPTH_TEST], ['noscissor', gl.SCISSOR_TEST]]) if (V === v && gl.isEnabled(cap)) { gl.disable(cap); undo.push(cap); }
        for (let k = 0; k < 8 && gl.getError(); k++) { /* (errors before the draw are not this draw's) */ }
        const s = V === 'tri' ? {f: G.frame, p: d.state.prog, call: name, n: d.count, vao: G.vaos.indexOf(gl.getParameter(gl.VERTEX_ARRAY_BINDING)), tile: tag.id.join('/'), px0: px(gl, 150, 25)} : null;
        const out = orig.apply(this, a);
        if (s) { s.px1 = px(gl, 150, 25); G.seq.push(s); if (G.seq.length > 120) G.seq.shift(); }
        d.err = gl.getError();
        if (d.at) d.px1 = d.at.map(([x, y]) => px(gl, x, y)).join(' ');
        for (const cap of undo) gl.enable(cap);
        const t = tag, key = `${t.layer}|${t.id.join('/')}|${t.k}`, old = G.draws.get(key);
        G.draws.set(key, {n: (old?.n ?? 0) + 1, firstF: old?.firstF ?? G.frame, tag: old?.tag ?? {layer: t.layer, type: t.type, id: t.id, ranges: t.ranges, count: t.count, indexType: t.indexType, color: t.color, m: t.m, clip: t.clip, itClip: t.itClip, screen: t.screen, ct: t.ct, first: t.first}, last: d});
        t.k++;
        if (t.k >= t.left) tag = null;
        return out;
    });
    wrap(self, 'requestAnimationFrame', orig => function (cb) {
        return orig.call(self, ts => {
            G.frame++;
            const n0 = G.recs.map(r => r.draws);
            try { cb(ts); } finally {
                G.recs.forEach((r, i) => {
                    if (r.gl.isContextLost()) { r.lost = true; return; }
                    r.frames++;
                    if (r.draws === n0[i]) return;
                    for (let k = 0, e; k < 8 && (e = r.gl.getError()); k++) r.errors[e] = (r.errors[e] || 0) + 1;
                });
            }
        });
    });
    G.uninstall = () => { for (const [obj, name, orig] of saved.reverse()) obj[name] = orig; delete self.__glDiag; delete self.__diag3009; delete self.__diag3009nocull; delete self.__diag3009fs; };
    G.report = () => {
        const live = G.recs.filter(r => !r.gl.isContextLost()), gl = live[live.length - 1]?.gl, dbg = gl?.getExtension('WEBGL_debug_renderer_info');
        return {where: where + '.' + G.tid, variant: V, frames: G.frame, gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null,
            ctx: G.recs.map(r => ({draws: r.draws, frames: r.frames, errors: r.errors, lost: !!r.lost, stencilBits: r.lost ? null : r.gl.getParameter(r.gl.STENCIL_BITS), aa: r.lost ? null : r.gl.getContextAttributes()?.antialias})),
            untagged: G.untagged, shader: G.shader, ev: G.ev.slice(-60), draws: [...G.draws.entries()].map(([key, v]) => ({key, ...v})),
            ...V === 'tri' ? {seq: G.seq, tf: G.tf, tri: (() => { try { return gl && triTest(gl); } catch (e) { return {error: String(e)}; } })()} : {}};
    };
    if (where !== 'page' && self.BroadcastChannel) {
        const ch = new BroadcastChannel('gl-diag');
        ch.onmessage = e => { if (e.data === 'report:' + where) try { ch.postMessage({where, report: G.report()}); } catch (err) { ch.postMessage({where, error: String(err)}); } };
    }
}

export async function install(page, opts = {}) {
    await page.evaluate(([src, opts]) => {
        // eslint-disable-next-line no-new-func
        const h = new Function('where', 'opts', `(${src})(where, opts)`);
        h('page', opts);
        const id = 'worker-' + Math.random().toString(36).slice(2, 8);
        const Orig = window.Worker;
        const Wrapped = function (url, o) {
            if (o?.type === 'module') return new Orig(url, o);
            const abs = new URL(String(url), location.href).href;
            const b = URL.createObjectURL(new Blob([`(${src})(${JSON.stringify(id)}, ${JSON.stringify(opts)});\nimportScripts(${JSON.stringify(abs)});`], {type: 'text/javascript'}));
            return new Orig(b, o);
        };
        Wrapped.prototype = Orig.prototype;
        window.Worker = Wrapped;
        const un = self.__glDiag.uninstall;
        self.__glDiag.uninstall = () => { window.Worker = Orig; delete window.__glDiagReport; un(); };
        // (In the page: call it before a map is destroyed, since its render worker ends with it.)
        window.__glDiagReport = async () => {
            const got = [];
            if (self.BroadcastChannel) {
                const ch = new BroadcastChannel('gl-diag');
                ch.onmessage = e => got.push(e.data);
                ch.postMessage('report:' + id);
                await new Promise(r => setTimeout(r, 400));
                ch.close();
            }
            return {page: self.__glDiag?.report() ?? null, workers: got};
        };
    }, [hook.toString(), opts]);
}

export async function uninstall(page) { await page.evaluate(() => self.__glDiag?.uninstall()).catch(() => {}); }

export const VARIANTS = ['tri', 'state', 'probe', 'nostencil', 'nodepth', 'noscissor', 'reupload', 'nocull', 'noclip', 'const', 'clipshift', 'clipshow', ...Array.from({length: 15}, (_, i) => 'show' + (i + 1))];

/** Prints the report of one map as lines `DIAG #3009 <label> …`, each under 4,000 characters. */
export function print(label, r) {
    const line = (what, v) => { let s = JSON.stringify(v); if (s.length > 3800) s = s.slice(0, 3800) + '…(cut)'; console.log(`DIAG #3009 ${label} ${what} ${s}`); };
    if (!r || r.error) return line('error', r?.error ?? 'no report');
    line('image', {image: r.image, corners: r.corners});
    for (const rep of [r.gl?.page, ...(r.gl?.workers ?? []).map(w => w.report ?? {where: w.where, error: w.error})]) {
        if (!rep) continue;
        // (Only the thread that drew the map: the page with the main renderer, the render worker with the worker renderer.)
        if (!rep.draws?.length && !rep.ev?.length && !rep.error) continue;
        line(`${rep.where} summary`, {variant: rep.variant, frames: rep.frames, gpu: rep.gpu, ctx: rep.ctx, untagged: rep.untagged, error: rep.error});
        // (The tiles of each frame repeat: one line for the last list of tiles of each layer, and each batch left out.)
        const lastItems = {};
        for (const e of rep.ev ?? []) if (e.items) lastItems[e.layer] = e;
        if (rep.shader) line(`${rep.where} shader`, rep.shader);
        line(`${rep.where} items`, Object.values(lastItems));
        const skips = (rep.ev ?? []).filter(e => e.outsideView);
        if (skips.length) line(`${rep.where} skipped`, skips.slice(-20));
        for (const d of rep.draws ?? []) line(`${rep.where} draw`, d);
        // (The variant `tri`: the draws of the last two frames, then the transform feedback of each tile, then the triangle tests.)
        if (rep.seq) { const f0 = Math.max(...rep.seq.map(s => s.f)) - 1; for (let i = 0, S = rep.seq.filter(s => s.f >= f0); i < S.length; i += 20) line(`${rep.where} seq`, S.slice(i, i + 20)); }
        for (const [key, v] of Object.entries(rep.tf ?? {})) line(`${rep.where} tf ${key}`, v);
        if (rep.tri) for (const fb of ['fb', 'fbo']) line(`${rep.where} tri ${fb}`, rep.tri.error ?? rep.tri[fb]);
    }
}
