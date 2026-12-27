import type {Map} from './map.ts';
import {httpError} from '../tiles/requests.ts';

/** The largest picture, in bytes, that an SVG image (a template or a marker) takes into itself (#4073). */
const EMBED_LIMIT = 10 * 1048576;
/** The pictures of each map, by URL. */
const pictures = new WeakMap<Map, globalThis.Map<string, Promise<string>>>();
// (It runs with a map as `this`, as the functions of shot.ts do: the build shortens the private names of `this.name` only.)
/** Replaces `<image href="https://...">` inside an SVG with the picture's data, fetched once per URL. */
export async function embedImages(this: any, svg: string): Promise<string> {
    const embedded = pictures.get(this) ?? pictures.set(this, new globalThis.Map()).get(this)!;
    const urls = [...new Set([...svg.matchAll(/<image\b[^>]*?\bhref\s*=\s*["'](https?:[^"']+|\/[^"']+)["']/g)].map(m => m[1]))];
    for (const url of urls) {
        let data = embedded.get(url)!;
        if (!data) {
            // (The URL can come from a feature, through a slot: it goes through `transformRequest` and the protocols with the
            // kind `Image`, and a picture above the limit is not read, #4073.)
            data = this.fetchAs('Image')(url.replace(/&#38;|&amp;/g, '&')).then(async (res: Response) => {
                if (!res.ok) throw httpError('marker image', url, res.status);
                const megabytes = EMBED_LIMIT / 1048576, tooLarge = () => new Error(`[map-jr-gl] E14073 The picture ${url} in an SVG image is larger than ${megabytes} MB, so it is left out. Give a smaller picture.`);
                if (+(res.headers.get('content-length') ?? 0) > EMBED_LIMIT) { res.body?.cancel(); throw tooLarge(); }
                const blob = await res.blob();
                if (blob.size > EMBED_LIMIT) throw tooLarge();
                return new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result as string); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });
            });
            embedded.set(url, data);
            // (The URL can come from data, through a slot of a template: the list has a limit.)
            if (embedded.size > 200) embedded.delete(embedded.keys().next().value!);
        }
        svg = svg.split(url).join(await data.catch(error => { this.fire('error', {error}); return ''; }));
    }
    return svg;
}
