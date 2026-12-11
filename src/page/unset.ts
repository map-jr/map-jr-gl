import type {MapDescription} from './host.ts';

/** The fields where `null` removes the value of the style, and is not the same as a missing field. */
type Kept = 'terrain' | 'sky' | 'light' | 'transition';
const KEPT = new Set(['terrain', 'sky', 'light', 'transition']);
/** A description after `unset`: no field is `null`, except `terrain`, `sky`, `light` and `transition`, where `null` removes the value of the style. */
export type Given = {[K in keyof MapDescription]: K extends Kept ? MapDescription[K] : Exclude<MapDescription[K], null>};

/**
 * Removes the fields that are `null`, which means "not set" (#1146), so that the map reads `null` as a missing field.
 * It keeps `null` in `terrain`, `sky`, `light` and `transition`, and it returns the same object when no field is removed.
 */
export function unset(spec: MapDescription): Given {
    let out: Record<string, unknown> | undefined;
    for (const k in spec) if ((spec as unknown as Record<string, unknown>)[k] === null && !KEPT.has(k)) delete (out ??= {...spec})[k];
    return (out ?? spec) as Given;
}
