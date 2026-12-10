/** The hash and the paths of the images of `<MapJrImage>`, for the component (src/nuxt-image.ts) and the Nitro plugin (src/nuxt-image-server.ts). */

/** What the component registers for its hash: the description and the image options that the route renders. */
export interface ImageEntry {
    description: Record<string, unknown>;
    width: number;
    height: number;
    format: 'jpeg' | 'png' | 'webp';
    quality: number;
    pixelRatios: number[];
}

/** The JSON of a value with the keys of each object sorted and the fields that are `null` or `undefined` left out. */
export const stable = (v: unknown): string => Array.isArray(v) ? `[${v.map(stable).join(',')}]`
    : v && typeof v === 'object' ? `{${Object.keys(v).sort().filter(k => (v as any)[k] != null).map(k => JSON.stringify(k) + ':' + stable((v as any)[k])).join(',')}}`
    : JSON.stringify(v) ?? 'null';

/** A hash of 64 bits as 16 hexadecimal digits: two 32-bit hashes of the text (FNV-1a and a multiply-xorshift). */
export function imageKey(entry: ImageEntry): string {
    const s = stable(entry);
    let a = 0x811c9dc5, b = 0x9747b28c;
    for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        a = Math.imul(a ^ c, 16777619);
        b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 15;
    }
    return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

/** The path of the image of `key` at `ratio`, under the `baseURL` of the application: `/_map-jr/<hash>.jpg`, `/_map-jr/<hash>-2x.jpg`. */
export const imagePath = (key: string, format: string, ratio: number) => `/_map-jr/${key}${ratio === 1 ? '' : `-${ratio}x`}.${format === 'jpeg' ? 'jpg' : format}`;
