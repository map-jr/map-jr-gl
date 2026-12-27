// The part of the handling of a style that the engine, the workers and the server need and the page does not. (`style.ts` exports it, and `resolve.ts` must not: the page script contains what that file imports; #2861.)
import {httpError} from '../tiles/requests.ts';
import {MAX_JSON_BYTES, readJSON} from '../tiles/bounds.ts';
import type {ResolvedStyle, Sprite, SpriteIcon} from './resolve.ts';

/** Loads a sprite sheet's index. `image` is the URL of its PNG; the caller decides how to load pixels. */
export async function loadSprite(url: string, highDensity: boolean, fetchFn: typeof fetch = (...a) => fetch(...a)): Promise<Sprite> {
    const base = url + (highDensity ? '@2x' : '');
    const res = await fetchFn(base + '.json');
    if (!res.ok) throw httpError('sprite', base + '.json', res.status);
    const icons: Record<string, SpriteIcon> = Object.create(null);
    // (An icon that is not an object with numbers is left out, and the other icons of the sprite are used; #4070.)
    const json = await readJSON(res, MAX_JSON_BYTES, 'sprite', base + '.json');
    for (const [name, i] of Object.entries(json && typeof json === 'object' ? json : {}) as [string, SpriteIcon][]) if (i && typeof i === 'object' && [i.x, i.y, i.width, i.height].every(Number.isFinite)) icons[name] = i;
    let width = 0, height = 0;
    for (const i of Object.values(icons)) { width = Math.max(width, i.x + i.width); height = Math.max(height, i.y + i.height); }
    return {icons, image: base + '.png', width, height};
}

/** The name of the property of `geometrySeed` of each vector source that has one, for the tile builders. */
export function geometrySeeds(style: ResolvedStyle): Record<string, string> {
    return Object.fromEntries(Object.entries(style.sources).filter(([, s]) => s.seed).map(([name, s]) => [name, s.seed!]));
}

/** The `promoteId` of each vector source that has one, for the tile builders. */
export function promoteIds(style: ResolvedStyle): Record<string, string | Record<string, string>> {
    return Object.fromEntries(Object.entries(style.sources).filter(([, s]) => s.promoteId != null).map(([name, s]) => [name, s.promoteId!]));
}
/** The vector sources with `encoding: 'mlt'`, whose tiles are MapLibre Tiles (#1436). */
export const mltSources = (style: ResolvedStyle) => Object.keys(style.sources).filter(name => style.sources[name].mlt);
