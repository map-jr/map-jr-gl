// The images in metadata['map-jr:images'] of a style for the compat entry (#759). The page loads this file only for a style that has the key.
import {styleImages} from '../style/style-images.ts';

type Add = (name: string, source: any, options: object) => Promise<unknown>;
/**
 * Adds the templates of the style at once, and gives a function that adds another image of the style when a layer asks
 * for it. That function returns `false` for a name that the style does not have, and `true` for a name that it has,
 * also when the map has that image already. It answers when the image has loaded or failed, because the map fires `styleimagemissing` for a name that has no image then (#5813). `names` gets the names of the images that came from the style; an image that the page added (not in `names`) wins. `map.hasImage` must not count the icons of the sprites: an image of the style wins over a sprite icon (#1199). `gone` is true for a name that the page removed: it counts as a name that the style does not have (#5860). `live` is false once a newer style came. `base` is the URL of the style.
 */
export function compatImages(map: {hasImage(name: string): boolean; coming(name: string): Promise<unknown> | undefined; gone(name: string): boolean; held(): string[]; restore(name: string, source: unknown, options: object): boolean; removeImage(name: string): void; fire: Function}, style: any, names: Set<string>, live: () => boolean, add: Add, base?: string) {
    const fault = (message: string) => { if (live()) map.fire('error', {error: new Error(message)}); }, now = new Set<string>();
    // (An image that did not load is not loaded again for this style: one message, also for a name that is added at once and then asked for, #5718.)
    const from = styleImages(style, fault, now, base), failed = new Set<string>();
    const put = (name: string) => {
        if (map.hasImage(name) || failed.has(name)) return;
        const v = from[name], spec = typeof v === 'object' ? v : null, source = spec ? spec.image : v, options = spec ?? {};
        names.add(name);
        if (map.restore(name, source, options)) return;
        return add(name, source, options).catch(() => { failed.add(name); fault(`[map-jr-gl] E121 the style: the image "${name}" did not load. Give an SVG document or the URL of an image that the page can read.`); if (live() && !map.hasImage(name)) map.removeImage(name); });
    };
    // (Images that the style before had and this one has too are given now, so that the picture is not without them. One that
    // this style lists and that is left out goes.)
    for (const name of map.held()) if (Object.hasOwn(from, name)) now.add(name); else map.removeImage(name);
    for (const name of now) put(name);
    // (A name of the style counts as given also when the map has its image: a tile built before this file loaded asks
    // for it, and the resolver of the page must not get it; #3025.)
    return async (name: string) => {
        if (!Object.hasOwn(from, name)) return false;
        // (An image that is on its way, of the page or of the style. When it fails, the image of the style takes its place.)
        for (let image; image = map.coming(name);) await image;
        if (live() && !map.hasImage(name) && !map.gone(name)) await put(name);
        // (A newer style asks for its own names: the question of this one gets no answer, and no event.)
        return live() ? map.hasImage(name) || !map.gone(name) : new Promise<never>(() => {});
    };
}
