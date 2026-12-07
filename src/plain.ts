/** A copy of a value without reactive objects. It reads each part, so Vue knows that the caller depends on each part. A key named `__proto__` is copied as an own key (#3594). */
export function plain<T>(v: T): T {
    if (Array.isArray(v)) return v.map(plain) as T;
    if (v && typeof v === 'object') { const o: any = {}; for (const k in v) Object.defineProperty(o, k, {value: plain(v[k]), writable: true, enumerable: true, configurable: true}); return o; }
    return v;
}
