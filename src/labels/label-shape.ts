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
    x: l.x, y: l.y, text: l.text, at: l.at, key: l.key, after: l.after, lift: l.lift, liftAbs: l.liftAbs, reach: l.reach,
    angle: l.angle, len: l.len, path: l.path, pathIndex: l.pathIndex, spot: l.spot, globePath: l.globePath, line: l.line, center: l.center,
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
// written by `lineLabels`). A field that started as a small integer would change its kind there (#3400). `labelShape`
// keeps the first label: V8 13 (Node 24) collects the class of a label that nothing references, and the next label then
// gets a new class whose fields take the kind of their first values (#4754).
(labelShape as any).k = labelShape({} as LabelSrc);
