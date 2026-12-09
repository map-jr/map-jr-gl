// The web APIs that the cases need and that the `jsc` shell does not have. `run.mjs` injects this file into each bundle.
globalThis.TextDecoder ??= class {
    decode(b) {
        if (!b) return '';
        const u = b instanceof Uint8Array ? b : new Uint8Array(b.buffer ?? b, b.byteOffset ?? 0, b.byteLength);
        let s = '';
        for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
        try { return decodeURIComponent(escape(s)); } catch { return s; }
    }
};
globalThis.TextEncoder ??= class {
    encode(s = '') {
        const u = unescape(encodeURIComponent(s)), a = new Uint8Array(u.length);
        for (let i = 0; i < u.length; i++) a[i] = u.charCodeAt(i);
        return a;
    }
};
// eslint-disable-next-line no-undef
globalThis.console ??= {log: print, info: print, warn: print, error: print, debug() {}};
// A structured clone of what the cases send between threads: plain objects (fields in their order), arrays, typed
// arrays, Map and Set.
globalThis.structuredClone ??= function clone(v) {
    if (v === null || typeof v !== 'object') return v;
    if (ArrayBuffer.isView(v)) return v.slice();
    if (v instanceof ArrayBuffer) return v.slice(0);
    if (Array.isArray(v)) return v.map(clone);
    if (v instanceof Map) return new Map([...v].map(([k, x]) => [clone(k), clone(x)]));
    if (v instanceof Set) return new Set([...v].map(clone));
    const o = {};
    for (const k of Object.keys(v)) o[k] = clone(v[k]);
    return o;
};
