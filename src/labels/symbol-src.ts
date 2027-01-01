// The parts of the label of a symbol feature that do not depend on its geometry (see `LabelSrc`): its text, its image and
// the values of its layer for it. The tile builder (`buildTile` in src/tiles/tile.ts) and the live points of the part
// `animate` (src/engine/animate.ts, #4357) make their labels with it, so that a symbol of a live point has the same
// values as one of a tile. (This file is not imported by the engine, so that its code stays in the part `animate` there.)
import {fontKey, type CompiledLayer} from '../style/style.ts';
import {IMAGE_CLOSE, IMAGE_IN_TEXT, IMAGE_OPEN, IMAGE_OR, own, textOf, type Feature, type Prop, type RGBA} from '../style/expr.ts';
import {VARIANT, variantName} from '../style/markers.ts';
import {justification, overlaps, type LabelSrc} from '../tiles/tile.ts';
import {radialOffset} from './placement.ts';

/** A letter of a cursive script (Arabic, Syriac, Mongolian, ...) turns `text-letter-spacing` off for the whole label, also for the Latin letters in it, as in MapLibre GL JS (#1791). Only the letters of the basic plane count. */
const CURSIVE = /(?![\u{10000}-\u{10ffff}])[\p{sc=Arab}\p{sc=Syrc}\p{sc=Nkoo}\p{sc=Mand}\p{sc=Mong}\p{sc=Phag}]/u;

/** `parts.map(each).join(sep)` without the array of `map`: the arrays of `map` are packed or holey to V8 by whether the
 * caller runs optimized, and `buildTile` left its optimized code at `join` when it met the other kind (#3361). */
const mapJoin = (parts: string[], each: (part: string, i: number) => string, sep: string) => {
    let out = '';
    for (let i = 0; i < parts.length; i++) out += (i ? sep : '') + each(parts[i], i);
    return out;
};

/**
 * The text without the whitespace around it, and with the empty lines at its start and at its end, which MapLibre GL JS
 * keeps (it trims each line and not the text; #6053). Text with only whitespace is empty. A line break at the very end
 * adds no line, and whitespace after it does: `wrap` in text.ts drops the empty line after a last line break, so the
 * result keeps one more line break than it has empty lines.
 */
function keepEmptyLines(text: string): string {
    const t = text.trim();
    if (!t) return t;
    const breaks = (s: string) => s.replace(/[^\n]/g, ''), after = text.slice(text.trimEnd().length), end = breaks(after) + (!after || after.endsWith('\n') ? '' : '\n');
    return breaks(text.slice(0, text.length - text.trimStart().length)) + t + (end === '\n' ? '' : end);
}

/** `text-writing-mode` as the modes to try in turn (1 vertical, 0 horizontal), or undefined when it has no `vertical`. */
const vertical = (modes: unknown) => Array.isArray(modes) && modes.includes('vertical') ? [...new Set(modes.map(m => +(m === 'vertical')))] : undefined;

/** The fields of a `LabelSrc` that `symbolSrc` gives. */
export type SymbolSrc = Omit<LabelSrc, 'x' | 'y' | 'at' | 'angle' | 'len'>;

/**
 * The text, the image and the values of the symbol layer `p` for the feature `f`, or null when the feature has neither
 * text nor image. The values are found at the zoom `zl`, and the sizes at `zs` and at the next zoom `z1`. `along`: the
 * placement is not `point`. `where` names the layer in a warning, and `templates` has the slots of the SVG templates.
 */
export function symbolSrc(p: CompiledLayer['p'], f: Feature, zl: number, zs: number, z1: number, along: boolean, where: string, templates?: Record<string, string[]>): SymbolSrc | null {
    // A `{name}` token stands for a property of the feature only in a constant and in a zoom function, as in
    // MapLibre GL JS. The result of a property function or of an expression keeps its braces.
    const tokens = (q: Prop, x: unknown) => { const v = textOf(x, where); return (q.tokens ? v.replace(/\{([^}]+)\}/g, (_, k) => textOf(own(f.properties, k), where, true)) : v); };
    let text = keepEmptyLines(tokens(p.field, p.field.eval(zl, f)));
    // An image that is an SVG template: the name gets the value of each slot of the template, from `params` of
    // the `image` expression, or else from the property of the feature that has the name of the slot.
    // (`coalesce` gives several names: each one is made in this way.)
    const icon = textOf(p.icon.eval(zl, f), where, true), iconName = mapJoin(icon.split(IMAGE_OR), n => variantName(n.includes(VARIANT) ? n : tokens(p.icon, n).trim(), templates, f.properties), IMAGE_OR);
    // (The same for the images inside `format` text.)
    if (templates && text.includes(IMAGE_OPEN)) text = text.replace(IMAGE_IN_TEXT, (_, n) => IMAGE_OPEN + variantName(n, templates, f.properties) + IMAGE_CLOSE);
    if (!text && !iconName) return null;
    const tt = p.transform.eval(zl, f);
    if (tt === 'uppercase' || tt === 'lowercase') {
        // (Image names inside the text and the style marks of `format` sections are left as they are: #4253.)
        const change = (t: string) => tt === 'uppercase' ? t.toUpperCase() : t.toLowerCase();
        text = mapJoin(text.split(/(\ue000[^\ue001]*\ue001|\ue002[^\ue003]*\ue003)/), (part, i) => i % 2 ? part : change(part), '');
    }
    // An opacity or a size that is the same for the whole layer is found again when labels are placed, at the zoom
    // of the map: a tile is shown at zooms other than its own. Only a value for each feature is kept here.
    const color = p.color.eval(zl, f) as RGBA, op = p.opacity.dd ? p.opacity.eval(zl, f) : 1, haloColor = p.haloColor.eval(zl, f) as RGBA;
    // `text-rotation-alignment` and `icon-rotation-alignment`: `auto` is `map` along a line and `viewport` at a point.
    // (The flag is named for the usual case at a point: the symbol stays upright when the map turns.)
    const turns = (alignment: unknown) => along ? alignment === 'viewport' : alignment !== 'map';
    // `text-pitch-alignment` and `icon-pitch-alignment`: `auto` is `map` when the rotation alignment is `map`, and
    // else `viewport`, as in MapLibre GL JS (`viewport-glyph` along a line too; #2914).
    const flat = (pitch: unknown, alignment: unknown) => pitch === 'map' || (pitch !== 'viewport' && alignment !== 'viewport-glyph' && !turns(alignment));
    // Text that follows its line: as in MapLibre GL JS, a list of anchors turns `text-offset` off (#5546), and
    // the rows are centered whatever `text-justify` is (#5556).
    const upright = turns(p.textAlign.eval(zl, f)), follows = along && !upright, varAnchor = p.varAnchor.eval(zl, f), varOffset = p.varOffset.eval(zl, f), list = varAnchor || varOffset, radial = p.radial.eval(zl, f), anchor = p.anchor.eval(zl, f);
    return {
        // (Text that follows its line loses its empty lines at the start and at the end: `followLine` in placement.ts
        // takes the glyphs and the width of its first and last row, which an empty row does not have.)
        text: follows ? text.trim() : text, size0: p.size.eval(zs, f), size1: p.size.eval(z1, f), op,
        color: [color[0], color[1], color[2], color[3] * op] as RGBA,
        halo: [haloColor[0], haloColor[1], haloColor[2], haloColor[3] * op] as RGBA, haloWidth: p.haloWidth.eval(zl, f), haloBlur: p.haloBlur.eval(zl, f), rotate: p.rotate.eval(zl, f) * Math.PI / 180, justify: follows ? 0 : justification(p.justify.eval(zl, f), anchor), font: fontKey(p.font.eval(zl, f)),
        maxWidth: p.maxWidth.eval(zl, f), spacing: CURSIVE.test(text) ? 0 : p.spacing.eval(zl, f), offset: follows && list ? [0, 0] : radial && !list ? radialOffset(anchor, radial) : p.offset.eval(zl, f), anchor,
        padding: p.padding.eval(zl, f), overlap: overlaps(p.overlapMode.eval(zl, f), p.overlap.eval(zl, f)), lineHeight: p.lineHeight.eval(zl, f),
        upright, flat: flat(p.textPitch.eval(zl, f), p.textAlign.eval(zl, f)), keepUpright: p.keepUpright.eval(zl, f) !== false, textOptional: !!p.textOptional.eval(zl, f), ignore: !!p.ignore.eval(zl, f),
        varAnchor, radial, writing: along ? undefined : vertical(p.writing.eval(zl, f)), varOffset, maxAngle: p.maxAngle.eval(zl, f), justifyAuto: p.justify.eval(zl, f) === 'auto',
        icon: iconName ? {
            name: iconName, size: p.iconSize.eval(zs, f), size1: p.iconSize.eval(z1, f), opacity: p.iconOpacity.dd ? p.iconOpacity.eval(zl, f) : 1, anchor: p.iconAnchor.eval(zl, f), color: p.iconColor.eval(zl, f), halo: p.iconHalo.eval(zl, f), haloWidth: p.iconHaloWidth.eval(zl, f), haloBlur: p.iconHaloBlur.eval(zl, f), offset: p.iconOffset.eval(zl, f), rotate: p.iconRotate.eval(zl, f),
            fit: p.iconFit.eval(zl, f), fitPad: p.iconFitPad.eval(zl, f), overlap: overlaps(p.iconOverlapMode.eval(zl, f), p.iconOverlap.eval(zl, f)), ignore: !!p.iconIgnore.eval(zl, f), padding: p.iconPadding.eval(zl, f),
            optional: !!p.iconOptional.eval(zl, f), upright: turns(p.iconAlign.eval(zl, f)), flat: flat(p.iconPitch.eval(zl, f), p.iconAlign.eval(zl, f)), keepUpright: p.iconKeepUpright.eval(zl, f) === true, area: f.type !== 1 || undefined,
        } : undefined,
    } as SymbolSrc;
}
