/** The hash and the paths of the images of `<MapJrImage>`, for the component (src/nuxt-image.ts) and the Nitro plugin (src/nuxt-image-server.ts). */

/** What the component registers for its hash: the description and the image options that the route renders. */
export interface ImageEntry {
    description: Record<string, unknown>;
    width: number;
    height: number;
    format: 'jpeg' | 'png' | 'webp';
    quality: number;
    pixelRatios: number[];
    /** The prop `first-view`, as `firstView` of `renderToImage` (#4577). It is absent when it is `false`, so that it does not change the hash. */
    firstView?: true | Record<string, unknown>;
}

/**
 * The JSON of a value with the keys of each object sorted and the fields that are `null` or `undefined` left out, except `sky`,
 * `light`, `terrain` and `transition` of the description of an entry (`entry.description`): `null` removes that of the style (#4157, #4266). `at` says that `v` is an entry or its description.
 * A value that is inside itself is written as `^` and its depth, which is no JSON, so it is like no other value (#5642). `path` has the values around `v`.
 */
export const stable = (v: unknown, at?: 'entry' | 'description', path: unknown[] = []): string => {
    if (!v || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
    const depth = path.indexOf(v);
    if (depth >= 0) return '^' + depth;
    path.push(v);
    const json = Array.isArray(v) ? `[${v.map(x => stable(x, undefined, path)).join(',')}]`
        : `{${Object.keys(v).sort().filter(k => (v as any)[k] != null || (v as any)[k] === null && at === 'description' && (k === 'sky' || k === 'light' || k === 'terrain' || k === 'transition')).map(k => JSON.stringify(k) + ':' + stable((v as any)[k], k === 'description' && at === 'entry' ? 'description' : undefined, path)).join(',')}}`;
    path.pop();
    return json;
};

/**
 * The key of an entry: the first 128 bits of the SHA-256 of its JSON, as 32 hexadecimal digits (#4082). The server computes the key
 * of each entry that it registers, so that a request cannot register an entry under the key of another one. In a page that is not
 * a secure context, the browser has no `crypto.subtle`, and the key is `''`, which the route does not know.
 */
export async function imageKey(entry: ImageEntry): Promise<string> {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return '';
    const hash = new Uint8Array(await subtle.digest('SHA-256', new TextEncoder().encode(stable(entry, 'entry'))));
    return [...hash.subarray(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** The path of the image of `key` at `ratio`, under the `baseURL` of the application: `/_map-jr/<hash>.jpg`, `/_map-jr/<hash>-2x.jpg`. */
export const imagePath = (key: string, format: string, ratio: number) => `/_map-jr/${key}${ratio === 1 ? '' : `-${ratio}x`}.${format === 'jpeg' ? 'jpg' : format}`;
