// Checks that run one scenario with MapLibre GL JS (served at /ml/) and with the compat entry, and compare the results.
// test/interact.mjs runs them in each renderer (see docs/development.md).
import {check} from './setup.mjs';

/**
 * Runs `scenario` (a function of the page that gets `{L, ready, wait}`) with MapLibre GL JS and with the compat entry in the renderer
 * `mode`, and returns the two results. `ready(options)` makes a map of 400 x 300 pixels with a gray background and waits for its `load`.
 */
const beside = async (page, mode, scenario) => {
    const out = {};
    for (const lib of ['ml', mode]) {
        out[lib === 'ml' ? 'maplibre' : 'compat'] = await page.evaluate(async ([lib, code]) => {
            const L = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') L.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const made = [], wait = ms => new Promise(r => setTimeout(r, ms));
            const ready = async (options = {}) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const m = new L.Map({container: el, ...lib !== 'ml' && {renderer: lib}, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}]}, ...options});
                made.push([m, el]);
                await new Promise((r, no) => { m.once('load', r); setTimeout(() => no(Error(`${lib}: the map did not load`)), 20000); });
                return m;
            };
            try { return await (0, eval)(`(${code})`)({L, ready, wait}); }
            catch (e) { return `threw ${e.message}`; }
            finally { for (const [m, el] of made) { try { m.remove(); } catch {} el.remove(); } }
        }, [lib, String(scenario)]);
    }
    return out;
};

const same = (r, ok = true) => ok && JSON.stringify(r.maplibre) === JSON.stringify(r.compat);

export default async function besideMapLibre({page, mode}) {
    // #5481: `animate: false` moves the camera during the call, whatever `duration` says, and each method takes it.
    {
        const r = await beside(page, mode, async ({ready}) => {
            const m = await ready(), out = {}, o = {animate: false, duration: 700};
            const calls = {
                easeTo: () => m.easeTo({center: [10, 5], zoom: 4, ...o}), flyTo: () => m.flyTo({center: [30, 0], zoom: 5, ...o}),
                fitBounds: () => m.fitBounds([[-10, -5], [20, 15]], o), linear: () => m.fitBounds([[-20, -5], [20, 15]], {...o, linear: true}),
                panTo: () => m.panTo([5, 5], o), panBy: () => m.panBy([50, 20], o), zoomTo: () => m.zoomTo(6, o), zoomIn: () => m.zoomIn(o), zoomOut: () => m.zoomOut(o),
                rotateTo: () => m.rotateTo(40, o), resetNorth: () => m.resetNorth(o), around: () => m.easeTo({zoom: 5, around: [6, 6], ...o}),
            };
            for (const name in calls) {
                let ended = 0;
                m.once('moveend', () => ended++);
                calls[name]();
                out[name] = [ended, m.isMoving(), ...[m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing()].map(v => +v.toFixed(3) + 0)];
                m.stop();
            }
            return out;
        });
        check(`[${mode}] maplibre-compat: animate: false moves the camera during the call, as in MapLibre GL JS (#5481)`, same(r, r.maplibre.flyTo?.[0] === 1), JSON.stringify(r));
    }
}
