// Diagnosis of #3008 on the macOS Firefox runner (branch diag/3008-runner-checks only, not for main).
// DIAG_3008_K=<odd K> makes every WebGL vertex shader of the page and of its classic workers (the library's and MapLibre
// GL JS's, and a custom layer's) scale gl_Position.xy by 1/K, and makes every viewport K times larger around the same
// center. A vertex lands on the same pixel as before (window x = (ndc/K + 1) * K*w/2 + x - (K-1)*w/2 = (ndc + 1) * w/2 + x),
// so what is on screen does not change, but clip coordinates up to K times past the canvas are now inside the clip volume:
// the GPU clips no triangle that reaches up to K times past the viewport. On #3009 the runner dropped triangles that
// reached to about ±5 in NDC and drew them when clamped to ±1.5. K=1 installs the wrap of the workers only (a control).
// The hook logs one console line `D3008 …` per thread (the viewports and whether one was larger than MAX_VIEWPORT_DIMS).

function hook(K, where) {
    if (self.__d3008) return;
    const st = self.__d3008 = {K, where, shaders: 0, vp: 0, clamped: 0, max: null, big: [0, 0]};
    let logged = false;
    const log = () => { if (logged) return; logged = true; setTimeout(() => console.log('D3008 ' + JSON.stringify(st)), 3000); };
    if (K === 1) return;
    const inv = (1 / K).toPrecision(9), dims = new WeakMap();
    for (const C of [self.WebGLRenderingContext, self.WebGL2RenderingContext]) {
        const P = C?.prototype;
        if (!P) continue;
        const ss = P.shaderSource, vp = P.viewport;
        P.shaderSource = function (sh, src) {
            try {
                const re = /\bvoid\s+main\s*\(\s*(?:void)?\s*\)/;
                if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.VERTEX_SHADER && re.test(src)) {
                    src = src.replace(re, 'void main_d3008()') + `\nvoid main() { main_d3008(); gl_Position.xy *= ${inv}; }\n`;
                    st.shaders++;
                }
            } catch (e) { st.error = String(e); }
            return ss.call(this, sh, src);
        };
        P.viewport = function (x, y, w, h) {
            let m = dims.get(this);
            if (!m) { const d = this.getParameter(this.MAX_VIEWPORT_DIMS); if (!d) return vp.call(this, x, y, w, h); dims.set(this, m = Array.from(d)); }
            st.max = m; st.vp++;
            const W = w * K, H = h * K;
            if (W > m[0] || H > m[1]) st.clamped++;
            if (W > st.big[0]) st.big = [W, H];
            log();
            return vp.call(this, x - (K - 1) / 2 * w, y - (K - 1) / 2 * h, W, H);
        };
    }
}

/** The init script for a page: the hook in the page and in each classic worker that the page starts. */
export function initScript(K) {
    return `(() => {
const hook = ${hook.toString()};
hook(${K}, 'page');
const Orig = self.Worker;
if (!Orig) return;
const Wrapped = function (url, o) {
    if (o && o.type === 'module') return new Orig(url, o);
    const abs = new URL(String(url), location.href).href;
    const b = URL.createObjectURL(new Blob(['(' + hook.toString() + ')(${K}, "worker");\\nimportScripts(' + JSON.stringify(abs) + ');'], {type: 'text/javascript'}));
    return new Orig(b, o);
};
Wrapped.prototype = Orig.prototype;
self.Worker = Wrapped;
})();`;
}

/** Installs the hook in every page that `browser.newPage` and `browser.newContext` make, when DIAG_3008_K is set and not 0. */
export function patchBrowser(browser) {
    const K = Number(process.env.DIAG_3008_K || 0);
    if (!K) return;
    const script = initScript(K);
    const watch = page => page.on('console', m => { if (m.text().startsWith('D3008 ')) console.log('DIAG #3008 ' + m.text().slice(6)); });
    const newPage = browser.newPage.bind(browser), newContext = browser.newContext.bind(browser);
    browser.newPage = async (...a) => { const p = await newPage(...a); await p.addInitScript(script); watch(p); return p; };
    browser.newContext = async (...a) => { const c = await newContext(...a); await c.addInitScript(script); c.on('page', watch); return c; };
}
