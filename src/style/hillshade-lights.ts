// The lights of a `hillshade` layer, which the map's shader (src/engine/layers-more.ts) and the shading of the server
// render (src/server/hillshade.ts) both take.
import {SPEC, LIGHT_PROPS} from './style.ts';
import {parseColor, warnOnce, type Prop} from './expr.ts';

/** The most lights that a `hillshade` layer with the method `multidirectional` draws. */
export const LIGHTS = 8;
const HILLSHADE_METHODS = ['standard', 'combined', 'igor', 'multidirectional', 'basic'];
/**
 * The lights of a `hillshade` layer at a zoom, as the `hillshade` program takes them. `method` is 0 for `standard`,
 * 1 for `combined`, 2 for `igor` and 3 for `basic` and `multidirectional`. `sun` has the direction (with `bearing`
 * added) and the altitude of each light in radians, and `shadow` and `highlight` have a premultiplied color for each.
 * As in MapLibre GL JS, only `multidirectional` has more than one light, and a list that is shorter than the longest
 * list repeats its last value.
 */
export function hillshadeLights(p: Record<string, Prop>, zoom: number, bearing: number): {method: number; n: number; sun: number[]; shadow: number[]; highlight: number[]} {
    const name = p.method.eval(zoom), spec = SPEC.hillshade;
    let method = HILLSHADE_METHODS.indexOf(name);
    if (method < 0) { warnOnce(`E569 hillshade-method: ${JSON.stringify(name)} is not a method, and the layer uses "standard". Write "standard", "basic", "combined", "igor" or "multidirectional".`); method = 0; }
    const [direction, altitude, shadow, highlight]: any[][] = LIGHT_PROPS.map((k, i) => {
        const v = p[k].eval(zoom), def = spec[k][2], list: any[] = Array.isArray(v) && (i < 2 || typeof v[0] !== 'number') ? v : [v];
        return (list.length ? list : [def]).map(x => i < 2 ? (typeof x === 'number' && !isNaN(x) ? x : def) * Math.PI / 180
            : Array.isArray(x) && x.length === 4 && typeof x[0] === 'number' ? x : (typeof x === 'string' && parseColor(x)) || parseColor(def));
    });
    let n = method === 3 ? Math.max(direction.length, altitude.length, shadow.length, highlight.length) : 1;
    if (n > LIGHTS) { warnOnce(`E10569 hillshade: a layer has ${n} lights, and the layer draws the first ${LIGHTS}. Give lists of at most ${LIGHTS} values.`); n = LIGHTS; }
    const out = {method: Math.min(method, 3), n, sun: [] as number[], shadow: [] as number[], highlight: [] as number[]};
    for (let i = 0; i < n; i++) {
        const at = (a: any[]) => a[Math.min(i, a.length - 1)];
        out.sun.push(at(direction) + bearing, at(altitude));
        for (const [to, c] of [[out.shadow, at(shadow)], [out.highlight, at(highlight)]] as [number[], number[]][]) to.push(c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]);
    }
    return out;
}
