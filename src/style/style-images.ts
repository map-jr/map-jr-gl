// The images of a style in metadata['map-jr:images'] (#495). The page loads this file only for a style that has the key.
/** The key of the metadata of a style that carries images (see "images" in docs/reference/description.md). */
export const STYLE_IMAGES = 'map-jr:images';
/**
 * The bounds for the images of a style, which comes from another party: the number of images, and the length of the text of one.
 * The page draws an image when a layer asks for it (#628), so the number bounds what one view can ask for. The texture
 * of the images is full after 961 icons of 21 CSS pixels at a pixel ratio of 3 (measured for #610), so 500 of them leave
 * about half of it for the images that an application adds. The owner chose 500 on 2026-11-17.
 */
const MAX_STYLE_IMAGES = 500, MAX_STYLE_IMAGE = 200_000;
/** `url` joined to `base`; a text that is no URL stays as it is. */
const resolved = (url: string, base: string) => { try { return new URL(url, base).href; } catch { return url; } };
/**
 * The images in `metadata['map-jr:images']` of a style: an SVG document or the URL of an image, as text, or an object
 * with such a text as `image`. An image that breaks a bound, or an SVG that refers to another file, is left out, and
 * `fault` gets a message for it. The page draws an image when a layer asks for it. `now` gets the names of the images
 * that the map must have at once: the SVG templates (an SVG with a `{{slot}}`). The URL of an image is resolved against `base`, the URL of the style (#2830).
 */
export function styleImages(style: any, fault: (message: string) => void, now?: Set<string>, base?: string): Record<string, string | {image: string; width?: number; height?: number}> {
    const given = style?.metadata?.[STYLE_IMAGES], out: Record<string, any> = {};
    if (given == null) return out;
    if (typeof given !== 'object' || Array.isArray(given)) { fault(`[map-jr-gl] E10495 the style: metadata["${STYLE_IMAGES}"] is not an object of images by name, and the map uses none of them. Write {"name": "<svg ...>"}.`); return out; }
    let n = 0;
    for (const name in given) {
        const v = given[name], text = typeof v === 'string' ? v : v && typeof v === 'object' ? v.image : undefined;
        const why = ++n > MAX_STYLE_IMAGES ? `the style has more than ${MAX_STYLE_IMAGES} images`
            : typeof text !== 'string' ? 'the value is not a text, or an object with a text as "image"'
            : text.length > MAX_STYLE_IMAGE ? `the text is longer than ${MAX_STYLE_IMAGE} characters`
            : text.trimStart().startsWith('<') && /(\bhref\s*=|\burl\()(?![\s"']*(#|data:))/i.test(text) ? 'the SVG refers to another file' : '';
        if (why) fault(`[map-jr-gl] E20495 the style: the image "${name}" of metadata["${STYLE_IMAGES}"] is left out, because ${why}. Give an SVG document without references to other files, or the URL of an image.`);
        else {
            const url = base && !/^\s*(<|data:)/i.test(text) ? resolved(text, base) : text;
            out[name] = typeof v === 'string' ? url : {...v, image: url};
            // (A template must be known before the tiles are built, because a tile names the variants that it needs. It is not drawn here.)
            if (text.includes('{{')) now?.add(name);
        }
    }
    return out;
}
