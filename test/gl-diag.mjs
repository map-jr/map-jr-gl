// Diagnostics of WebGL for the macOS Firefox runner (#3008, #3009, #3011). Not for main: a branch of diagnosis only.
// `install(page)` wraps getContext, the draws, the programs and requestAnimationFrame in the page, and in every worker
// that the page starts while it is installed (a blob that runs the hook and then imports the worker file). After each
// frame that drew, it reads gl.getError() and the center pixel of the drawing buffer. `report(page)` returns what the
// page and its workers saw; `uninstall(page)` puts the page back.

function hook(where, patches = []) {
    if (self.__glDiag) return;
    const G = self.__glDiag = {recs: [], where}, light = where.startsWith('light');
    const clock = () => Math.round((performance.timeOrigin + performance.now()) % 1e6);
    // (Whether the thread lives: the frames it asks for and gets, the messages in and out by type, and its errors.)
    const L = G.life = {rafReq: 0, rafFired: 0, lastReq: 0, lastFired: 0, longest: 0, msgIn: {}, msgOut: {}, errs: []};
    const count = (o, e) => { const k = String(e?.type ?? typeof e).slice(0, 20), c = o[k] ??= [0, 0, 0]; if (!c[0]) c[1] = clock(); c[0]++; c[2] = clock(); };
    self.addEventListener('message', e => count(L.msgIn, e.data));
    self.addEventListener('error', e => L.errs.length < 10 && L.errs.push([clock(), String(e.message), e.filename?.slice(-40), e.lineno]));
    self.addEventListener('unhandledrejection', e => L.errs.length < 10 && L.errs.push([clock(), 'rejection', String(e.reason?.stack ?? e.reason).slice(0, 300)]));
    if (where !== 'page' && self.postMessage) { const pm = self.postMessage; self.postMessage = function (m, ...rest) { count(L.msgOut, m); return pm.call(self, m, ...rest); }; }
    const recOf = gl => G.recs.find(r => r.gl === gl);
    const W = self.WebGL2RenderingContext?.prototype, saved = [];
    const wrap = (obj, name, make) => { if (!obj?.[name]) return; const orig = obj[name]; saved.push([obj, name, orig]); obj[name] = make(orig); };
    for (const proto of [self.HTMLCanvasElement?.prototype, self.OffscreenCanvas?.prototype]) wrap(proto, 'getContext', orig => function (type, ...rest) {
        const ctx = orig.call(this, type, ...rest);
        if (ctx && /webgl/.test(type) && !recOf(ctx)) G.recs.push({gl: ctx, type, attrs: rest[0], made: Math.round(performance.now()), draws: 0, frames: 0, drawFrames: 0, errors: {}, programs: [], shaders: [], reads: [], snaps: []});
        return ctx;
    });
    for (const d of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) wrap(W, d, orig => function (...a) { const r = recOf(this); if (r) { r.draws++; const m = cur && vals.get(cur); if (m && r.snaps.length < 24) r.snaps.push({p: r.programs.indexOf(cur), ...m}); } return orig.apply(this, a); });
    wrap(W, 'linkProgram', orig => function (p) { const r = recOf(this); if (r) r.programs.push(p); return orig.call(this, p); });
    // (Patches of the shader text, [from, to], for an experiment; and the uniforms u_clip and u_screen at each draw.)
    wrap(W, 'shaderSource', orig => function (sh, src) { for (const [a, b] of patches) src = src.split(a).join(b); return orig.call(this, sh, src); });
    const names = new WeakMap(), vals = new WeakMap();
    let cur = null;
    wrap(W, 'getUniformLocation', orig => function (p, name) { const l = orig.call(this, p, name); if (l) names.set(l, [p, name]); return l; });
    wrap(W, 'useProgram', orig => function (p) { cur = p; return orig.call(this, p); });
    for (const u of ['uniform4fv', 'uniformMatrix3fv']) wrap(W, u, orig => function (l, ...a) { const n = l && names.get(l); if (n && (n[1] === 'u_clip' || n[1] === 'u_screen')) { const m = vals.get(n[0]) ?? {}; m[n[1]] = Array.from(a[a.length - 1], v => +v.toFixed(3)); vals.set(n[0], m); } return orig.call(this, l, ...a); });
    wrap(W, 'compileShader', orig => function (s) { const r = recOf(this); if (r) r.shaders.push(s); return orig.call(this, s); });
    wrap(self, 'requestAnimationFrame', orig => function (cb) {
        L.rafReq++; L.lastReq = clock();
        return orig.call(self, t => {
            L.rafFired++; L.lastFired = clock();
            const before = G.recs.map(r => r.draws), t0 = performance.now();
            try { cb(t); } catch (err) { L.errs.length < 10 && L.errs.push([clock(), 'frame', String(err?.stack ?? err).slice(0, 400)]); throw err; } finally {
                L.longest = Math.max(L.longest, Math.round(performance.now() - t0));
                (light ? [] : G.recs).forEach((r, i) => {
                    const gl = r.gl;
                    if (gl.isContextLost()) { r.lost = true; return; }
                    r.frames++;
                    if (r.draws === (before[i] ?? 0)) return;
                    r.drawFrames++;
                    for (let k = 0, e; k < 8 && (e = gl.getError()); k++) r.errors[e] = (r.errors[e] || 0) + 1;
                    // (The center and the middles of the quarters of the screen, top-left first; GL rows count from the bottom.)
                    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4), got = [];
                    const fb = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
                    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
                    for (const [x, y] of [[w >> 1, h >> 1], [w >> 2, (3 * h) >> 2], [(3 * w) >> 2, (3 * h) >> 2], [w >> 2, h >> 2], [(3 * w) >> 2, h >> 2]]) { gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); got.push(px.slice(0, 3).join(',')); }
                    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
                    const e2 = gl.getError();
                    r.reads.push([Math.round((performance.timeOrigin + performance.now()) % 1e6), r.draws - (before[i] ?? 0), got.join(' '), e2]);
                    if (r.reads.length > 12) r.reads.shift();
                });
            }
        });
    });
    G.uninstall = () => { for (const [obj, name, orig] of saved.reverse()) obj[name] = orig; delete self.__glDiag; };
    G.params = gl => {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info'), hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT), hpv = gl.getShaderPrecisionFormat(gl.VERTEX_SHADER, gl.HIGH_FLOAT);
        return {renderer: gl.getParameter(gl.RENDERER), vendor: gl.getParameter(gl.VENDOR), unmasked: dbg ? [gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL), gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)] : null,
            maxTexture: gl.getParameter(gl.MAX_TEXTURE_SIZE), highpFrag: hp && [hp.rangeMin, hp.rangeMax, hp.precision], highpVert: hpv && [hpv.rangeMin, hpv.rangeMax, hpv.precision],
            attrs: gl.getContextAttributes(), samples: gl.getParameter(gl.SAMPLES), stencil: gl.getParameter(gl.STENCIL_BITS), depth: gl.getParameter(gl.DEPTH_BITS)};
    };
    /** The parameters of a new context of this thread, for a report after the maps lost theirs. */
    G.fresh = () => {
        try {
            const c = self.OffscreenCanvas ? new OffscreenCanvas(4, 4) : document.createElement('canvas'), gl = c.getContext('webgl2');
            if (!gl) return 'no webgl2';
            const p = G.params(gl); G.recs = G.recs.filter(r => r.gl !== gl); gl.getExtension('WEBGL_lose_context')?.loseContext();
            return p;
        } catch (e) { return String(e); }
    };
    G.report = () => [{life: {...L, now: clock()}}, ...G.recs.map((r, i) => {
        const gl = r.gl, out = {i, type: r.type, made: r.made, lost: gl.isContextLost(), size: [gl.drawingBufferWidth, gl.drawingBufferHeight], draws: r.draws, frames: r.frames, drawFrames: r.drawFrames, errors: r.errors, reads: r.reads, snaps: r.snaps};
        if (out.lost) return out;
        out.params = G.params(gl);
        const progs = r.programs.filter(p => gl.isProgram(p)), shaders = r.shaders.filter(s => gl.isShader(s));
        out.programs = {linked: r.programs.length, alive: progs.length, failed: progs.filter(p => !gl.getProgramParameter(p, gl.LINK_STATUS)).map(p => gl.getProgramInfoLog(p)?.slice(0, 400)),
            logs: [...new Set(progs.map(p => gl.getProgramInfoLog(p)).filter(Boolean))].map(s => s.slice(0, 300)).slice(0, 5)};
        out.shaders = {compiled: r.shaders.length, alive: shaders.length, failed: shaders.filter(s => !gl.getShaderParameter(s, gl.COMPILE_STATUS)).map(s => gl.getShaderInfoLog(s)?.slice(0, 400)),
            logs: [...new Set(shaders.map(s => gl.getShaderInfoLog(s)).filter(Boolean))].map(s => s.slice(0, 300)).slice(0, 5)};
        const left = []; for (let k = 0, e; k < 8 && (e = gl.getError()); k++) left.push(e);
        out.errorsAtReport = left;
        return out;
    })];
    if (where !== 'page' && self.BroadcastChannel) {
        const ch = new BroadcastChannel('gl-diag');
        ch.onmessage = e => { if (e.data === 'report:' + where.replace(/^light-/, '')) try { ch.postMessage({where, report: G.report()}); } catch (err) { ch.postMessage({where, error: String(err)}); } };
    }
}

export async function install(page, patches = []) {
    await page.evaluate(([src, patches]) => {
        // eslint-disable-next-line no-new-func
        const h = new Function('where', 'patches', `(${src})(where, patches)`);
        h('page', patches);
        const id = 'worker-' + Math.random().toString(36).slice(2, 8);
        const Orig = window.Worker;
        const Wrapped = function (url, opts) {
            // (A module worker, as MapLibre GL JS starts, cannot importScripts: it runs as it is.)
            if (opts?.type === 'module') return new Orig(url, opts);
            const abs = new URL(String(url), location.href).href;
            const b = URL.createObjectURL(new Blob([`(${src})(${JSON.stringify(id)}, ${JSON.stringify(patches)});\nimportScripts(${JSON.stringify(abs)});`], {type: 'text/javascript'}));
            return new Orig(b, opts);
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
            return {fresh: self.__glDiag?.fresh(), page: self.__glDiag?.report() ?? null, workers: got};
        };
    }, [hook.toString(), patches]);
}

/** Shader patches for the experiments: no clip by the place on the screen, or the clip by v_tile in its place. */
export const PATCHES = {
    noclip: [['else if (p.x < u_clip.x || p.y < u_clip.y || p.x >= u_clip.z || p.y >= u_clip.w) discard;', 'else {}']],
    vclip: [['if (u_screen[2] == vec3(0.0))', 'if (true)']],
};

/** For a page before it loads: only its workers get the hook, without reads of pixels (`light`). */
export async function installWorkersAtStart(page) {
    await page.addInitScript(src => {
        const id = 'worker-' + Math.random().toString(36).slice(2, 8), Orig = window.Worker;
        const Wrapped = function (url, opts) {
            if (opts?.type === 'module') return new Orig(url, opts);
            const abs = new URL(String(url), location.href).href;
            const w = new Orig(URL.createObjectURL(new Blob([`(${src})(${JSON.stringify('light-' + id)});\nimportScripts(${JSON.stringify(abs)});`], {type: 'text/javascript'})), opts);
            // (The messages between the page and this worker, seen from the page: counts by type and the last 60.)
            const rec = {n: list.length, counts: {}, last: []}, clock = () => Math.round((performance.timeOrigin + performance.now()) % 1e6);
            const log = (dir, m) => { const k = dir + ':' + String(m?.type ?? typeof m).slice(0, 20); rec.counts[k] = (rec.counts[k] || 0) + 1; rec.last.push([clock(), k, m?.type === 'camera' ? [+(+m.lng).toFixed(5), +(+m.lat).toFixed(5), m.moving, m.grab ? 'grab' : ''] : undefined]); if (rec.last.length > 60) rec.last.shift(); };
            list.push(rec);
            w.addEventListener('message', e => log('in', e.data));
            const pm = w.postMessage;
            w.postMessage = function (m, ...rest) { log('out', m); return pm.call(this, m, ...rest); };
            return w;
        };
        const list = window.__workerMsgs = [];
        Wrapped.prototype = Orig.prototype;
        window.Worker = Wrapped;
        window.__glDiagWorkers = async () => {
            const got = [], ch = new BroadcastChannel('gl-diag');
            ch.onmessage = e => got.push(e.data);
            ch.postMessage('report:' + id);
            await new Promise(r => setTimeout(r, 1000));
            ch.close();
            return {now: Math.round((performance.timeOrigin + performance.now()) % 1e6), workers: got};
        };
    }, hook.toString());
}

export async function report(page) {
    return page.evaluate(() => window.__glDiagReport?.() ?? null).catch(e => ({error: String(e)}));
}

export async function uninstall(page) { await page.evaluate(() => self.__glDiag?.uninstall()).catch(() => {}); }

/** Prints one line DIAG with the label and the JSON (the workflow of the branch keeps the whole log). */
export function print(label, value) { console.log(`DIAG  ${label} ${JSON.stringify(value)}`); }
