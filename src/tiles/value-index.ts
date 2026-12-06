// The features of a source layer by the values of a property that the filter of a style layer names: the tile builder
// then runs the filter of such a layer only for the features with these values.
import {isExpressionFilter} from '../style/expr.ts';

/** A property and the values of it that a filter wants (see `filterOnly`). */
export interface Only { key: string; values: (string | number | boolean)[] }
/** The places of the features of a source layer, by the layer, a property and its value (see `places`). */
export type ValueIndex = Map<object, Map<string, Map<unknown, Uint32Array>>>;

const NONE = new Uint32Array(0);

/**
 * A property of which a feature must have one of a few values to pass the filter, when the filter says so plainly:
 * `["==", key, value]` or `["in", key, ...values]`, the same of an expression with `["get", key]`, a `match` on
 * `["get", key]` that gives `true` for some values and `false` for the others, or an `all` with one of these. The
 * tile builder then runs the filter only for the features with these values (see `buildTile`): the layers of the
 * roads of a street map each want one or two classes of thousands of features. Null for any other filter.
 */
export function filterOnly(filter: any): Only | null {
    if (!Array.isArray(filter)) return null;
    const expression = isExpressionFilter(filter);
    const plain = (v: unknown): v is string | number | boolean => typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number' && isFinite(v);
    const got = (e: any): string | null => Array.isArray(e) && e.length === 2 && e[0] === 'get' && typeof e[1] === 'string' ? e[1] : null;
    const walk = (f: any, depth: number): Only | null => {
        if (!Array.isArray(f) || depth > 4) return null;
        const op = f[0];
        if (op === 'all') {
            let best: ReturnType<typeof walk> = null;
            for (let i = 1; i < f.length; i++) { const o = walk(f[i], depth + 1); if (o && (!best || o.values.length < best.values.length)) best = o; }
            return best;
        }
        let key: string | null = null, values: unknown[] = [];
        if (!expression) {
            if (typeof f[1] !== 'string' || f[1][0] === '$') return null;
            if (op === '==' && f.length === 3 || op === 'in' && f.length > 2) key = f[1], values = f.slice(2);
        } else if (op === '==' && f.length === 3) {
            const a = got(f[1]), b = got(f[2]);
            if (a !== null && b === null) key = a, values = [f[2]]; else if (b !== null && a === null) key = b, values = [f[1]];
        } else if (op === 'in' && f.length === 3 && Array.isArray(f[2]) && f[2].length === 2 && f[2][0] === 'literal' && Array.isArray(f[2][1])) key = got(f[1]), values = f[2][1];
        else if (op === 'match' && f.length >= 5 && f.length % 2 === 1 && f[f.length - 1] === false) {
            key = got(f[1]);
            for (let i = 2; i + 1 < f.length; i += 2) {
                if (f[i + 1] === false) continue;
                if (f[i + 1] !== true) return null;
                // (One value after the other, and no more than the index takes: a style can name any number of labels.)
                for (const v of Array.isArray(f[i]) ? f[i] : [f[i]]) { if (values.length > 16) return null; values.push(v); }
            }
        }
        if (key === null || !values.length || values.length > 16 || !values.every(plain)) return null;
        return {key, values: [...new Set(values as (string | number | boolean)[])]};
    };
    return walk(filter, 0);
}

/**
 * The places of the features of a source layer that have one of the values of `only`, in the order of the tile. A
 * layer whose filter wants some values of a property runs its filter for these features only. (Each of about 25
 * layers of roads ran its filter for every road of the tile.) `byValue` is of one build of a tile.
 */
export function places(byValue: ValueIndex, vl: {features: {properties: Record<string, unknown>}[]}, only: Only): Uint32Array {
    let keys = byValue.get(vl);
    if (!keys) byValue.set(vl, keys = new Map());
    let index = keys.get(only.key);
    if (!index) {
        // (The places of all the values are one array, in the order of the values and then of the tile, and each value has
        // its part of it, not a list of its own that grows by `push`, #3362.)
        const fs = vl.features, slots = new Map<unknown, number>(), slot = new Uint32Array(fs.length), at: number[] = [];
        // (Not the literal `[0]`, which JavaScriptCore makes a copy-on-write array: its first `push` threw away the optimized code, #3480.)
        at.push(0);
        for (let i = 0; i < fs.length; i++) {
            const v = fs[i].properties[only.key];
            let s = slots.get(v);
            if (s === undefined) { slots.set(v, s = at.length - 1); at.push(0); }
            slot[i] = s; at[s + 1]++;
        }
        for (let s = 1; s < at.length; s++) at[s] += at[s - 1];
        const all = new Uint32Array(fs.length), next = at.slice();
        for (let i = 0; i < fs.length; i++) all[next[slot[i]]++] = i;
        keys.set(only.key, index = new Map());
        for (const [v, s] of slots) index.set(v, all.subarray(at[s], at[s + 1]));
    }
    if (only.values.length === 1) return index.get(only.values[0]) ?? NONE;
    let n = 0;
    for (const v of only.values) n += index.get(v)?.length ?? 0;
    const out = new Uint32Array(n);
    n = 0;
    for (const v of only.values) { const list = index.get(v); if (list) { out.set(list, n); n += list.length; } }
    return out.sort();
}
