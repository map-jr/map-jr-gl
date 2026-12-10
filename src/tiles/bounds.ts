// Bounds on what the map holds of a file from another party (#4068): the bytes of a response, and the pixels of a
// decoded image. A file above a bound fails alone, with a message that names it; the map goes on without it.
import {requestError} from './requests.ts';

/** The most bytes of a tile (vector or image), as it arrives, after the browser has removed the `Content-Encoding`. */
export const MAX_TILE_BYTES = 32 << 20;
/** The most bytes of a style or a TileJSON file. */
export const MAX_JSON_BYTES = 32 << 20;
/** The most bytes of a GeoJSON file. (A browser cannot hold a much longer text: V8 stops at about 512 MB.) */
export const MAX_GEOJSON_BYTES = 500_000_000;
/** The most pixels of a decoded tile image (`raster`, `raster-dem`): 4096 x 4096. */
export const MAX_TILE_PIXELS = 1 << 24;
/** The most pixels of another image (a sprite sheet, an `image` source, an image of `addImage`): 8192 x 8192. */
export const MAX_IMAGE_PIXELS = 1 << 26;

const tooLarge = (what: string, url: string, reason: string) => Object.assign(requestError(what, url, `${reason}. The map goes on without it. Make the file smaller.`), {final: true});

/**
 * The body of `res`, read with a running total: above `max` bytes the read is canceled and the promise rejects. A
 * `Content-Length` above `max` rejects before anything is read.
 */
export async function readBody(res: Response, max: number, what: string, url: string): Promise<Uint8Array> {
    const over = () => tooLarge(what, url, `the response has more than ${max} bytes`);
    if (+(res.headers?.get('content-length') ?? 0) > max) { res.body?.cancel().catch(() => {}); throw over(); }
    const reader = res.body?.getReader();
    // (A response without a stream: the body of `new Response()` with nothing, or an object of a test.)
    if (!reader) { const b = new Uint8Array(await res.arrayBuffer()); if (b.length > max) throw over(); return b; }
    const parts: Uint8Array[] = [];
    let n = 0;
    for (let r; !(r = await reader.read()).done;) {
        if ((n += r.value.length) > max) { reader.cancel().catch(() => {}); throw over(); }
        parts.push(r.value);
    }
    if (parts.length === 1) return parts[0];
    const out = new Uint8Array(n);
    n = 0;
    for (const p of parts) out.set(p, n), n += p.length;
    return out;
}

/** The error for a body of `what` at `url` that is not JSON. It has no byte of the body, which `JSON.parse` would quote (#4073). */
export const notJSON = (what: string, url: string, cause: unknown): Error => new Error(`[map-jr-gl] E4073 the ${what} ${url} is not JSON. Check that the URL gives the ${what} and not a page of HTML or an error.`, {cause});

/** The body of `res` as JSON, read as `readBody` reads it. A body that is not JSON rejects with `notJSON`. */
export const readJSON = async (res: Response, max: number, what: string, url: string): Promise<any> => {
    const body = await readBody(res, max, what, url);
    try { return JSON.parse(new TextDecoder().decode(body)); } catch (e) { throw notJSON(what, url, e); }
};

/**
 * Throws when an image of `width` x `height` has more than `max` pixels, or a side longer than `side` (the
 * `MAX_TEXTURE_SIZE` of the GPU, where it is known).
 */
export function checkImage(width: number, height: number, max: number, what: string, url: string, side = Infinity) {
    if (width * height > max || width > side || height > side) throw tooLarge(what, url, `the image has ${width} x ${height} pixels, more than ${width > side || height > side ? `${side} on a side (MAX_TEXTURE_SIZE of the GPU)` : `${max} pixels`}`);
}

/** Throws when an encoded image (by its header) or a decoded one has more than `max` pixels, before it is decoded. */
export function checkEncoded(image: Uint8Array | ImageBitmap, max: number, what: string, url: string) {
    const size = 'length' in image ? imageSize(image) : [image.width, image.height];
    if (size) checkImage(size[0], size[1], max, what, url);
}

/**
 * The size of an encoded PNG, JPEG, GIF or WebP image, read from its header, so that an image above a bound is not
 * decoded. Another format, or a header that is cut, gives `undefined`.
 */
export function imageSize(b: Uint8Array): [number, number] | undefined {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = b.length, u32 = (i: number) => v.getUint32(i), u16 = (i: number, le?: boolean) => v.getUint16(i, le);
    if (n >= 24 && u32(0) === 0x89504e47) return [u32(16), u32(20)];
    if (n >= 10 && u32(0) === 0x47494638) return [u16(6, true), u16(8, true)];
    if (n >= 32 && u32(0) === 0x52494646 && u32(8) === 0x57454250) {
        const chunk = u32(12);
        if (chunk === 0x56503820) return [u16(26, true) & 0x3fff, u16(28, true) & 0x3fff]; // VP8
        if (chunk === 0x5650384c) { const bits = v.getUint32(21, true); return [(bits & 0x3fff) + 1, (bits >> 14 & 0x3fff) + 1]; } // VP8L
        if (chunk === 0x56503858) return [(v.getUint32(24, true) & 0xffffff) + 1, (v.getUint32(27, true) & 0xffffff) + 1]; // VP8X
        return;
    }
    if (n >= 4 && u16(0) === 0xffd8) {
        // The markers of a JPEG file, up to the frame header (SOF0 to SOF15, without DHT, JPG and DAC).
        for (let i = 2; i + 9 <= n && b[i] === 0xff;) {
            const m = b[i + 1];
            if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [u16(i + 7), u16(i + 5)];
            i += m === 0xd8 || m >= 0xd0 && m <= 0xd7 || m === 0x01 ? 2 : 2 + u16(i + 2);
        }
    }
}
