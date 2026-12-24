/** The key of the mark that a map puts on the `center` of each view that it reports (`report` in page/host.ts). `Symbol.for`, because host.ts has its own copy of the key. */
export const MARK: unique symbol = Symbol.for('map-jr-gl.report');

/** A copy of a value without reactive objects. It reads each part, so Vue knows that the caller depends on each part. A key named `__proto__` is copied as an own key (#3594). The mark of a reported view stays on its `center` (#5091). */
export function plain<T>(v: T): T {
    if (Array.isArray(v)) { const a = v.map(plain), mark = (v as any)[MARK]; return (mark ? Object.defineProperty(a, MARK, {value: mark}) : a) as T; }
    if (v && typeof v === 'object') { const o: any = {}; for (const k in v) Object.defineProperty(o, k, {value: plain(v[k]), writable: true, enumerable: true, configurable: true}); return o; }
    return v;
}
