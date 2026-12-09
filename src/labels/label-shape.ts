import type {LabelSrc} from '../tiles/tile.ts';

/** Every field of `LabelSrc`, in the order of `labelShape`. */
const FIELDS = ['x', 'y', 'text', 'at', 'key', 'lift', 'liftAbs', 'reach', 'angle', 'len', 'path', 'pathIndex', 'line', 'center', 'lineSpacing', 'tpr', 'ov', 'window', 'tz', 'cut', 'sizeMax', 'size0', 'size1', 'color', 'halo', 'haloWidth', 'haloBlur', 'op', 'justify', 'rotate', 'lineHeight', 'font', 'maxWidth', 'spacing', 'offset', 'anchor', 'padding', 'overlap', 'upright', 'flat', 'keepUpright', 'textOptional', 'ignore', 'varAnchor', 'radial', 'writing', 'varOffset', 'maxAngle', 'justifyAuto', 'icon', 'feat'] as const satisfies readonly (keyof LabelSrc)[];
// (A field of `LabelSrc` that is not in `FIELDS` would be dropped from every label: the build fails on it here.)
const everyField: Exclude<keyof LabelSrc, typeof FIELDS[number]> extends never ? true : false = true;
void everyField;

/**
 * A copy of the label source `l` with every field of `LabelSrc`, in one order, made by one constructor. V8 then gives
 * all label sources one hidden class. A label made by adding fields one by one, as a copy between threads or
 * `Object.assign` makes it, gets a hidden class of its order of fields, and V8 deprecates that class when a field that
 * held only small integers gets a fraction (`text-halo-width` 0 in one layer and 1.5 in the next). The code that reads
 * the label sources (`textQuads`, `placing`) then meets a deprecated class and loses its optimized code (#3400). Here a
 * field changes its kind at most once, on the first labels, and a field written later (`reach`, `path`) exists from the
 * start.
 */
class Shaped {
    constructor(l: LabelSrc) { for (const k of FIELDS) (this as any)[k] = (l as any)[k]; }
}
export const labelShape = (l: LabelSrc) => new Shaped(l) as unknown as LabelSrc;
