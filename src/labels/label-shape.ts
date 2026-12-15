import type {LabelSrc} from '../tiles/tile.ts';

/**
 * A copy of the label source `l` with every field of `LabelSrc`, in one order, made by one object literal. V8 then gives
 * all label sources one hidden class. A label made by adding fields one by one, as a copy between threads or
 * `Object.assign` makes it, gets a hidden class of its order of fields, and V8 deprecates that class when a field that
 * held only small integers gets a fraction (`text-halo-width` 0 in one layer and 1.5 in the next). The code that reads
 * the label sources (`textQuads`, `placing`) then meets a deprecated class and loses its optimized code (#3400). Here a
 * field written later (`reach`, `path`) exists from the start. Each field is written by its name: a loop over a list of
 * names (`this[k] = l[k]`) took three times as long, about 7 ms for the labels of a dense tile in the frame that the tile
 * arrived in (#4535).
 */
// (The `satisfies` fails the build when a field of `LabelSrc` is missing here: it would be dropped from every label.)
export const labelShape = (l: LabelSrc): LabelSrc => ({
    x: l.x, y: l.y, text: l.text, at: l.at, key: l.key, lift: l.lift, liftAbs: l.liftAbs, reach: l.reach,
    angle: l.angle, len: l.len, path: l.path, pathIndex: l.pathIndex, line: l.line, center: l.center,
    lineSpacing: l.lineSpacing, tpr: l.tpr, ov: l.ov, window: l.window, tz: l.tz, cut: l.cut, sizeMax: l.sizeMax,
    size0: l.size0, size1: l.size1, color: l.color, halo: l.halo, haloWidth: l.haloWidth, haloBlur: l.haloBlur,
    op: l.op, justify: l.justify, rotate: l.rotate, lineHeight: l.lineHeight, font: l.font, maxWidth: l.maxWidth,
    spacing: l.spacing, offset: l.offset, anchor: l.anchor, padding: l.padding, overlap: l.overlap,
    upright: l.upright, flat: l.flat, keepUpright: l.keepUpright, textOptional: l.textOptional, ignore: l.ignore,
    varAnchor: l.varAnchor, radial: l.radial, writing: l.writing, varOffset: l.varOffset, maxAngle: l.maxAngle,
    justifyAuto: l.justifyAuto, icon: l.icon, feat: l.feat
} satisfies Record<keyof LabelSrc, unknown>);
// The first label has no values. V8 then keeps a field of any kind, and a label made later does not deprecate the class
// of the others when its field holds a fraction where theirs held a small integer (`x` of a label at an anchor of a line,
// written by `lineLabels`). A field that started as a small integer would change its kind there (#3400).
labelShape({} as LabelSrc);
/**
 * A copy of the image `i` of a label with every field, in one order, made by one object literal, for the same reason as
 * `labelShape`: the images of the labels that come from a tile worker are made from the values that the images of a layer
 * have alike and the values of each image (see `unpackLabels`), and they get one hidden class.
 */
export const iconShape = (i: Partial<NonNullable<LabelSrc['icon']>>) => ({
    name: i.name, size: i.size, size1: i.size1, opacity: i.opacity, anchor: i.anchor, color: i.color, halo: i.halo,
    haloWidth: i.haloWidth, haloBlur: i.haloBlur, offset: i.offset, rotate: i.rotate, fit: i.fit, fitPad: i.fitPad,
    overlap: i.overlap, ignore: i.ignore, padding: i.padding, optional: i.optional, upright: i.upright, flat: i.flat,
    keepUpright: i.keepUpright, area: i.area
} satisfies Record<keyof NonNullable<LabelSrc['icon']>, unknown>) as NonNullable<LabelSrc['icon']>;
iconShape({});
