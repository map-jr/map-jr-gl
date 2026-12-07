/**
 * One form of a filter for each of the forms that styles write for one meaning, so that the server render can compare
 * filters (#3680): the conditions of `all` and `any` in any order, repeated or nested in an `all` or `any` of the same
 * kind, a `match` of one value to `true` and `false` and the `==` of that value, and no filter, `true` and `["all"]`.
 * Two filters of other forms stay apart, even where they mean the same.
 */
export function filterForm(f: unknown): unknown {
    if (f == null || f === true) return true;
    if (!Array.isArray(f)) return f;
    const [op, ...a] = f;
    if (op === 'all' || op === 'any') {
        const all = op === 'all', terms = new Set<string>();
        for (const t of a.map(filterForm)) for (const u of Array.isArray(t) && t[0] === op ? t.slice(1) : [t]) if (!all || u !== true) terms.add(JSON.stringify(u));
        const sorted = [...terms].sort().map(t => JSON.parse(t));
        return all && !sorted.length ? true : sorted.length === 1 ? sorted[0] : [op, ...sorted];
    }
    // (Only for an input that is an expression: `["==", "class", "rail"]` is the legacy form, which reads the property.)
    if (op === 'match' && Array.isArray(a[0]) && a.length === 4 && a[2] === true && a[3] === false && (!Array.isArray(a[1]) || a[1].length === 1)) return ['==', a[0], [a[1]].flat()[0]];
    return f;
}
