// The images in metadata['map-jr:images'] of a style for the compat entry (#759). The page loads this file only for a style that has the key.
import {styleImages} from '../style/style-images.ts';

type Add = (name: string, source: any, options: object) => Promise<unknown>;
/**
 * Adds the templates of the style at once, and gives a function that adds another image of the style when a layer asks
 * for it. That function returns `false` for a name that the style does not have, and `true` for a name that it has,
 * also when the map has that image already. `names` gets the names of the images that came from the style; an image that the page added (not in `names`) wins. `map.hasImage` must not count the icons of the sprites: an image of the style wins over a sprite icon (#1199). `live` is false once a newer style came. `base` is the URL of the style.
 */
export function compatImages(map: {hasImage(name: string): boolean; removeImage(name: string): void; given(name: string): [unknown, object] | undefined; fire: Function}, style: any, names: Set<string>, live: () => boolean, add: Add, base?: string) {
    const fault = (message: string) => { if (live()) map.fire('error', {error: new Error(message)}); }, now = new Set<string>();
    const from = styleImages(style, fault, now, base);
    const put = (name: string) => {
        if (map.hasImage(name) && !names.has(name)) return;
        const v = from[name], spec = typeof v === 'object' ? v : null;
        names.add(name);
        return add(name, spec ? spec.image : v, spec ?? {}).catch(() => fault(`[map-jr-gl] E121 the style: the image "${name}" did not load. Give an SVG document or the URL of an image that the page can read.`));
    };
    // (`names` has the images of the style before: one that this style has too stays, and gets the new picture if that is another one.)
    for (const name of [...names]) if (Object.hasOwn(from, name)) now.add(name); else map.removeImage(name);
    for (const name of now) {
        const v = from[name], spec = typeof v === 'object' ? v : null, old = names.has(name) && map.given(name);
        if (!old || old[0] !== (spec ? spec.image : v) || JSON.stringify(old[1]) !== JSON.stringify(spec ?? {})) put(name);
    }
    // (A name of the style counts as given also when the map has its image: a tile built before this file loaded asks
    // for it, and the resolver of the page must not get it; #3025.)
    return (name: string) => {
        if (!Object.hasOwn(from, name)) return false;
        if (!map.hasImage(name)) put(name);
        return true;
    };
}
