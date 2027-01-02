import {type Mat, type TileID, EXTENT, tileOrder} from '../geo/geo.ts';
import {type EngineTransform as Transform} from '../geo/engine-transform.ts';
import {mapTranslate, type CompiledLayer, type SpriteIcon} from '../style/style.ts';
import {anchors as lineAnchors, boxOf, justification, hypot, withRings, type LabelSrc} from '../tiles/tile.ts';
import {BASELINE, EM, UPRIGHT, lineMiddle, type Shaped, type ShapedLine, type Shaper} from './text.ts';
import {CollisionGrid} from './collision.ts';
import {labelShape} from './label-shape.ts';
import {geo, sizeT, type Feature, type Prop} from '../style/expr.ts';

/** One tile (or part of one) scheduled for drawing this frame. */
export interface RenderItem<T> {
    id: TileID;
    /** Image sources: the picture's corners in this tile's units (x, y pairs, clockwise from top left). */
    corners?: number[];
    matrix: Mat;
    /** The same mapping with perspective, for the GPU. */
    matrix4: Float32Array;
    /** Pixels per tile unit. */
    scale: number;
    /** Visible sub-rectangle in tile units; smaller than the full tile when a parent stands in for a missing child. */
    clip: [number, number, number, number];
    tile: T;
    /** A raster tile that fades in (`raster-fade-duration`): when it arrived (`performance.now()`). */
    born?: number;
    /** A tile that stands in below a raster tile that fades in: drawn only by a raster layer whose fade is not 0. */
    under?: boolean;
}

export interface PlacedIcon {
    /** Center, size and rotation on screen. */
    x: number; y: number; w: number; h: number; angle: number;
    /**
     * The image in the sprite sheet or in the texture of images (its place and size in pixels). It is the image of the map
     * and not a copy, so that the icon follows its image when the texture is packed again before the next placement (#3676).
     * `gone`: the map no longer has this image (removeImage, or addImage of the same name), and the icon is not drawn (#3857).
     */
    img: Pick<SpriteIcon, 'x' | 'y' | 'width' | 'height' | 'pixelRatio' | 'stretchX' | 'stretchY'> & {gone?: true};
    /** For stretchable icons: (source pixel, screen pixel) pairs along each axis, measured from the icon's left/top edge. */
    gx?: number[]; gy?: number[];
    /** The `icon-opacity` of the feature (1 when it is the same for the layer: the page draws that one at the zoom of the map). */
    opacity: number;
    /** The size of one pixel of the image on the screen, in pixels of the screen, for the halo of a distance-field icon. */
    k: number;
    /** An icon that lies on the ground of a tilted map: see `Placed.frame`. Its angle is then the angle of the first pair. */
    frame?: number[];
    /**
     * An icon on the ground of the globe: the Mercator position of its center, the Mercator steps of one pixel of the
     * icon across and down (x, y pairs) and the Mercator position of its anchor (moved by `icon-translate`) when placed,
     * from which the engine projects its corners (`corners`).
     */
    merc?: number[];
    /** An icon on the ground of the globe in this frame: see `groundCorners`. It takes the place of `frame` in drawing. */
    corners?: Float64Array;
    /** Drawn without the perspective ratio (see `CompiledLayer.fixedSize`). */
    fixedSize?: boolean;
    /** The `icon-translate` and `icon-translate-anchor` of the placement (see `moveLabel`), or undefined for an icon that moves with its text. */
    tt?: unknown[];
    /** How far `tt` moved the icon on the screen when placed (see `moveLabel`). */
    move?: [number, number];
    /** For an icon that `icon-translate` moved on a tilted map: the distance of its translated anchor from the camera when placed (see `moveLabel`). */
    depth?: number;
    /** As `Placed.east`, for the icon: `icon-translate` can move it to another place than its text, with another angle (#5902). */
    east?: number;
    /**
     * For an icon that lies on the ground when the map is tilted: its angle from the x axis of the tile (of an upright icon, from that of the
     * screen), the shift of its text to an anchor of a list in the axes of the text and its own offset in the axes of the icon, as x, y pairs
     * in pixels on the ground without the perspective, and the factor of its size when placed. `moveLabel` takes them through the ground in each frame.
     */
    lay?: number[];
    /** Set for distance-field icons, which are drawn in this color. */
    color?: number[];
    /** True for images added at runtime (drawn from the dynamic atlas) rather than the style's sprite sheet. */
    custom?: boolean;
    name: string;
}
/**
 * A box that a collision rejected, for `showCollisionBoxes` of the compat entry (#3075). `kind` is 1 for a circle of text
 * along a line (`box` is the box around the circle), 2 for the first box of text with several anchors (which MapLibre GL JS
 * draws faintly), and 0 for another box. `icon` is set for the box of an icon. The debug drawing groups the boxes by layer
 * and tile, as MapLibre GL JS draws them (#4609): `after` is the key of the label of the same layer and tile that the
 * placement placed last before this box, and is not set when there is none.
 */
export interface Rejected { box: number[]; kind: number; icon?: boolean; layer: string; tile: TileID; after?: string }
export interface Placed {
    /** Center of the text block in screen pixels. */
    x: number; y: number;
    angle: number; size: number; shaped: Shaped | null; src: LabelSrc; icon?: PlacedIcon;
    /** Line alignment chosen at placement (`text-justify: auto` with a list of anchors); otherwise the label's own. */
    justify?: number;
    /** The anchor of `text-variable-anchor` (or `text-variable-anchor-offset`) that the placement chose. */
    anchor?: string;
    /** The `text-opacity` of the layer at the zoom of the map (1 when it is a value for each feature, which is in the colors). */
    alpha?: number;
    /** Text following a line: for each glyph, where its baseline starts relative to the label's anchor, and its rotation (x, y, angle triples). */
    curve?: number[];
    /** Text following a line that `text-keep-upright` turned over, or that `text-anchor` puts above or below the line, or that `text-rotate` turns, or whose first or last row is not its longest: a query finds it at other circles than `boxes` (see `drawn` of `followLine`). */
    over?: boolean;
    /** With `over`, those circles at the camera of this placement, once a query has asked for them (see `labelBoxes` in engine-query.ts). */
    drawn?: Placed['boxes'];
    /** The glyphs of `curve` stay upright on the screen (`text-rotation-alignment: viewport-glyph`): their angle, and on the ground their axes of `ground`, stay as placed when the map turns. Also set for an icon on a line without text, which does not turn with the line then. */
    glyphsUp?: boolean;
    /**
     * Text following a line on a tilted map lies on the ground. For each glyph: the length on the screen of one pixel of
     * text along the line, and the direction on the screen of one pixel of text across it (scale, x, y triples). The
     * scale is 0 for a glyph behind the horizon of the globe, which is not drawn.
     */
    ground?: number[];
    /**
     * With `ground`, for each glyph: the second order of the ground in pixels of the glyph from its origin, as x, y pairs
     * on the screen for x², x times y and y² (six numbers; see `glyphSecond` in globe.ts).
     */
    second?: number[];
    /** Text on the ground along a line whose anchor was behind the horizon of the globe at placement (#2686). */
    behind?: boolean;
    /**
     * The icon of `src`, when it is drawn at any distance, as in MapLibre GL JS (`alwaysShowIcon`): `icon-overlap` is `always`, and so is
     * `text-overlap`, or the text is optional, or no label of the layer in the tile has text (#5753). See `tooFar`.
     */
    stays?: LabelSrc['icon'] | false;
    /**
     * Text at a point that lies on the ground of a tilted map (`text-pitch-alignment`): where one pixel along the text
     * and one pixel down the text go on the screen (two x, y pairs). It takes the place of `angle`.
     */
    frame?: number[];
    /**
     * For text at a point that lies on the ground when the map is tilted: the offset of its center from the anchor on the ground (x, y),
     * without the perspective, and the factor of its size when placed. `moveLabel` takes the offset through the ground in each frame.
     */
    lay?: number[];
    /**
     * Text of a layer with `icon-offset`: drawn without the perspective ratio, as in MapLibre GL JS, while its collision
     * box and the box that queries find keep the ratio (see `CompiledLayer.fixedSize`). Along a line (`curve`) the glyphs
     * keep their places on the line, which have the ratio, and only each glyph drops it.
     */
    fixedSize?: boolean;
    /** The `text-translate` and `text-translate-anchor` of the placement, for text that it moved (see `moveLabel`). */
    tt?: unknown[];
    /** How far `tt` moved the text on the screen when placed (see `moveLabel`). */
    move?: [number, number];
    /** Identity that survives between placements (and between a tile and its parent), for fading. */
    key: string;
    /** The id of the symbol layer of the label, so that its text is drawn in the place of that layer. */
    layer: string;
    tile: TileID;
    /** Where the label's map anchor was on screen when placed, so it can be moved with the map between placements. */
    ax: number; ay: number;
    /** The distance of the anchor from the camera when placed (see `moveLabel`). */
    depth: number;
    /**
     * The `camOf` of the placement: `moveLabel` takes the perspective of the placement off with it. The camera of the frame can be flat,
     * or have another field of view, and gives another perspective at the same distance (#5855).
     */
    cam: number;
    /** For text at a point that `text-translate` moved on a tilted map: the distance of its translated anchor from the camera when placed (see `moveLabel`). */
    tdepth?: number;
    /** For a label along a line: the direction of the line on the screen at the anchor when placed (see `lineDir`, `moveLabel`). */
    line?: number;
    /** For text at a point that turns with the map and faces the screen: its `eastAngle` when placed, at its translated anchor (see `moveLabel`). */
    east?: number;
    /** For text that follows its line: its size without the perspective ratio, to lay it along the line again in each frame (see `moveLabel`). */
    follow?: number;
    /** For a symbol of a layer whose `text-size` or `icon-size` depends on the zoom: what gives it the size of each frame (see `moveLabel`, #5857). */
    grows?: Grows;
    /** On the copy that is drawn: the `view` of `moveLabel` for which its text along a line was laid out. */
    view?: number;
    opacity: number;
    /**
     * The collision boxes of the text in pixels of the screen at the placement (one box, or the box of each circle of text
     * along a line), and the collision box of the icon, also when the layer ignores placement. A query tests the boxes that a
     * placement at its own camera makes, as MapLibre GL JS tests its collision boxes (see `labelBoxes` in engine-query.ts, #2586, #5858).
     */
    boxes?: number[][];
    iconBox?: number[];
}

/** The `text-size` and the `icon-size` of the layer `L` at the zoom of the last `at`, for the labels of a tile of the zoom `z`. */
class Sizes {
    private zoom = NaN; private t = 0; private ti = 0; private px = 0; private ipx = 0;
    constructor(private L: CompiledLayer, private z: number) {}
    /** (The zoom is the same for all labels of a frame, so the expressions run once for each frame.) */
    at(zoom: number) {
        const {size, iconSize} = this.L.p;
        // (How far each size for each feature is from the zoom of the tile to the next zoom: see `sizeT`.)
        if (zoom !== this.zoom) { this.zoom = zoom; this.t = sizeT(size, this.z, zoom); this.ti = sizeT(iconSize, this.z, zoom); if (!size.dd) this.px = size.eval(zoom); if (!iconSize.dd) this.ipx = iconSize.eval(zoom); }
        return this;
    }
    // (A size that is the same for the layer is found at the zoom of the map. A size for each feature is known at two levels only, and is mixed between them.)
    text(l: LabelSrc): number { return (this.L.p.size.dd ? l.size0 + (l.size1 - l.size0) * this.t : this.px) || NO_SIZE; }
    icon(l: LabelSrc): number { const ic = l.icon; return !ic ? 0 : this.L.p.iconSize.dd ? ic.size + (ic.size1 - ic.size) * this.ti : this.ipx; }
}
/**
 * `px` and `sz` are the `text-size` and the `icon-size` of the placement. `still` is the part of the shift to an anchor of a list that is
 * `text-padding` and does not grow, in the axes and the pixels of `Placed.lay`. `fit` is for an icon that does not grow evenly, because
 * `icon-text-fit` fits it or its size was 0: its place from its anchor before it turns, its size and its `k`, for text that is `r` times as
 * large and an `icon-size` of `sz`, with the perspective of the placement.
 */
interface Grows { sizes: Sizes; px: number; sz: number; still: [number, number]; fit?: (r: number, sz: number) => IconSpot }

/**
 * Whether a label whose anchor is at the distance `depth` from the camera is too far away to be drawn. On a tilted map
 * a label farther than 5 times the camera distance is hidden, as with perspectiveRatioCutoff of MapLibre GL JS (a perspective
 * ratio of 0.6), and so is one behind the camera or beyond the far plane (`far`, from `depthRange`). The ground ends at the far plane, where the horizon is drawn: at a pitch of 85
 * degrees that is at about 1.2 times the camera distance, so without the far plane labels showed in the sky (#924).
 * An icon that `stays` (see `Placed.stays`) is hidden only behind the camera and, when it lies on the ground, beyond the far
 * plane: one that faces the screen is not cut there in MapLibre GL JS, nor are the icons that the tiles have in buffers.
 */
export const tooFar = (tr: Transform, depth: number, far: number, stays?: Placed['stays'], l?: LabelSrc) => !!(tr.pitch || l && tilts(tr, l)) && !(depth > 0 && (stays || depth <= 5 * tr.cameraDistance) && (tr.globeness > 0 || depth <= far || stays && !stays.flat));
/**
 * Whether the perspective changes the size of the label `l` (or of each label): on a tilted map, on the globe also at pitch 0,
 * because the sphere away from the center is farther from the camera (#2201), and on a flat map at pitch 0 for a label that
 * `symbol-height-offset` takes nearer to the camera or away from it (#6070).
 */
const tilts = (tr: Transform, l?: LabelSrc) => !!tr.pitch || tr.globeness > 0 || l?.lift !== undefined;
/** The factor of the perspective for the size of the label `l` at a distance `depth` from the camera, as in `placeLabels` (see `tilts`). */
export const perspective = (tr: Transform, depth: number, l?: LabelSrc) => ratioAt(camOf(tr, l), depth);
/** The distance of the camera from the center, or 0 when labels have no perspective (see `perspective`): the `cam` of a placement and of `ratioAt`. */
const camOf = (tr: Transform, l?: LabelSrc) => tilts(tr, l) ? tr.cameraDistance : 0;
/** `perspective` with the camera `cam` of `camOf`. */
const ratioAt = (cam: number, depth: number) => cam && depth > 0 ? Math.min(4, 0.5 + 0.5 * cam / depth) : 1;
/**
 * The size of a symbol that lies on the ground, at the distance `depth`, in pixels of the ground for each pixel of its
 * size. As in MapLibre GL JS a far symbol is larger on the ground, by half of what the perspective takes away. On the
 * globe this is so also at pitch 0, because the sphere away from the center is farther from the camera (#2012).
 */
export const flatSize = (tr: Transform, depth: number, l?: LabelSrc) => tilts(tr, l) && depth > 0 ? Math.min(4, 0.5 + 0.5 * depth / tr.cameraDistance) : 1;
/**
 * Where one pixel on the ground at the point (x, y) of the tile goes on the screen, in the direction `angle` (radians
 * clockwise from the x axis of the tile) and at a right angle to it: two x, y pairs.
 */
/**
 * The height of the ground at (x, y) of the tile, for the points of a frame on the ground: they take the height of
 * the frame's own point. (With the height of 3D terrain at each point, a step of a few meters across a steep slope
 * went up or down the slope, and text on the ground was mirrored, #1535.)
 */
const heightAt = (tr: Transform, it: RenderItem<unknown>, x: number, y: number) => {
    const n = 2 ** it.id.z;
    return tr.heightAt ? tr.heightAt((it.id.x + x / EXTENT) / n, (it.id.y + y / EXTENT) / n) : undefined;
};
/**
 * The height in meters of the anchor of the label `l` of the tile `id` with `symbol-height-offset` or
 * `symbol-height-anchor` `absolute`, and with 3D terrain in Mercator also on the ground, or undefined for a label on the
 * ground otherwise. As in MapLibre GL JS (`getSymbolElevation`), the offset is above the ground (3D terrain or 0) with
 * the anchor `ground`, and above 0 with `absolute`. The ground is read from the elevation tiles that MapLibre GL JS reads
 * for the tile of the label, which are coarser for a far tile than those at the center (#4843).
 */
export const liftOf = (tr: Transform, id: TileID, l: LabelSrc) => {
    const n = 2 ** id.z, ground = () => tr.heightAt!((id.x + l.x / EXTENT) / n, (id.y + l.y / EXTENT) / n, undefined, id.z);
    if (l.lift === undefined) return tr.heightAt && !tr.globeness ? ground() : undefined;
    return l.lift + (!l.liftAbs && tr.heightAt ? ground() : 0);
};
/**
 * With 3D terrain: the opacity that the ground leaves the label `p` whose anchor is `depth` from the camera (see
 * `EngineTransform.seen`, #4588). It is 1 without terrain and on the globe.
 */
export const seenOf = (tr: Transform, p: Placed, depth: number) => {
    if (!tr.heightAt || tr.globeness) return 1;
    const n = 2 ** p.tile.z;
    return tr.seen((p.tile.x + p.tile.w * n + p.src.x / EXTENT) / n, (p.tile.y + p.src.y / EXTENT) / n, liftOf(tr, p.tile, p.src), depth);
};
/** How much longer a step at the row `y` of the tile is on the globe than in Mercator: see `groundFrame`. */
const globeStep = (tr: Transform, it: RenderItem<unknown>, y: number) =>
    1 + tr.globeness * (Math.cosh(Math.PI * (1 - 2 * (it.id.y + y / EXTENT) / 2 ** it.id.z)) * Math.cos(Math.min(Math.abs(tr.lat), 85.051129) * Math.PI / 180) - 1);
/**
 * In a flat projection of reproject.ts, which is not conformal, the shape of the plane at the Mercator position
 * (mx, my), mixed with Mercator by the globeness, as [a, b, c, d] by rows (see `stretch` of reproject.ts). Undefined in
 * Mercator and on the globe.
 */
export const stretchAt = (tr: Transform, mx: number, my: number) => {
    const g = tr.globeness, A = g ? tr.globe!.stretch?.(tr, mx, my) : undefined;
    return A && [1 - g + g * A[0], g * A[1], g * A[2], 1 - g + g * A[3]];
};
/** `stretchAt` at the point (x, y) of the tile of `it`. */
const stretchIn = (tr: Transform, it: RenderItem<unknown>, x: number, y: number) => {
    const n = 2 ** it.id.z;
    return stretchAt(tr, (it.id.x + x / EXTENT) / n, (it.id.y + y / EXTENT) / n);
};
/**
 * The steps in the tile for one pixel of a symbol on the ground, along the unit direction (c, s) of the tile and across
 * it: [ux, uy, vx, vy]. They are (c, s) and (-s, c), or with the shape `m` of `stretchAt`, steps whose images on the
 * plane are as long as (c, s) is on the sphere and at a right angle, so that the symbol keeps its shape and its size on
 * the sphere, as on the globe (#2775). The step along keeps its direction.
 */
export const groundSteps = (m: number[] | undefined, c: number, s: number): number[] => {
    const x = m ? m[0] * c + m[1] * s : 0, y = m ? m[2] * c + m[3] * s : 0, det = m ? m[0] * m[3] - m[1] * m[2] : 0, k = 1 / Math.hypot(x, y);
    // (Across: the image of the step along on the plane, turned by a right angle and taken back through `m`.)
    return m && det > 0 ? [c * k, s * k, -(m[3] * y + m[1] * x) / det * k, (m[2] * y + m[0] * x) / det * k] : [c, s, -s, c];
};
/** The steps of `groundFrame`, as u, v pairs: the two of the first order, then those of the second. */
const STEPS = [1, 0, 0, 1, -1, 0, 0, -1, 1, 1];
/** The points that `groundFrame` projects and their places on the screen. Each call writes them before it reads them. */
const STEP_XY = new Float64Array(10), STEP_OUT = new Float64Array(15);
function groundFrame(tr: Transform, it: RenderItem<unknown>, x: number, y: number, ax: number, ay: number, angle: number, lift?: number): number[] {
    // On the globe a step in the tile is shorter on the sphere by the cosine of the latitude: as in MapLibre GL JS
    // (`getPitchedTextCorrection`), the step grows by the cosine at the center over that at (x, y), mixed by the globeness.
    const e = 16, d = e / it.scale * globeStep(tr, it, y), [ux, uy, wx, wy] = groundSteps(stretchIn(tr, it, x, y), Math.cos(angle), Math.sin(angle)), m = lift ?? heightAt(tr, it, x, y);
    // (The points go into scratch lists and are projected in one call: a frame calls this for each symbol on the ground, see `moveLabel`.)
    const second = !!(tr.globeness || tr.pitch), count = second ? 5 : 2;
    for (let i = 0; i < count; i++) {
        const u = STEPS[i * 2], v = STEPS[i * 2 + 1];
        STEP_XY[i * 2] = x + (u * ux + v * wx) * d; STEP_XY[i * 2 + 1] = y + (u * uy + v * wy) * d;
    }
    tr.projectPoints(it.id, STEP_XY, count, STEP_OUT, m);
    const fx = STEP_OUT[0], fy = STEP_OUT[1], qx = STEP_OUT[3], qy = STEP_OUT[4];
    const f = [(fx - ax) / e, (fy - ay) / e, (qx - ax) / e, (qy - ay) / e];
    if (!second) return f;
    // On the globe each corner of a symbol goes through the sphere at its own place, as in MapLibre GL JS (#2194), and on
    // a pitched map through the perspective, as MapLibre GL JS projects each vertex of a symbol on the map (#1736): the
    // frame has a second order, three pairs for x², xy and y² (in pixels of the symbol), from steps on both sides.
    // (The first order is then the mean of both sides.)
    const bx = STEP_OUT[6], by = STEP_OUT[7], vx = STEP_OUT[9], vy = STEP_OUT[10], dx = STEP_OUT[12], dy = STEP_OUT[13], e2 = e * e;
    f[0] = (fx - bx) / 2 / e; f[1] = (fy - by) / 2 / e; f[2] = (qx - vx) / 2 / e; f[3] = (qy - vy) / 2 / e;
    f.push((fx + bx - 2 * ax) / 2 / e2, (fy + by - 2 * ay) / 2 / e2, (dx - fx - qx + ax) / e2, (dy - fy - qy + ay) / e2, (qx + vx - 2 * ax) / 2 / e2, (qy + vy - 2 * ay) / 2 / e2);
    return f;
}
/**
 * The frame `f` of a symbol moved to the point (u, v) of the symbol, in its pixels from the anchor: the frame whose
 * first order is that of `f` at (u, v), and where (u, v) goes on the screen from the anchor. A frame without a second
 * order (`groundFrame` off the globe) is the same at every point.
 */
export const frameAt = (f: number[], u: number, v: number): [number[], number, number] => {
    const x = u * f[0] + v * f[2], y = u * f[1] + v * f[3];
    if (f.length < 10 || !u && !v) return [f, x, y];
    return [[f[0] + 2 * f[4] * u + f[6] * v, f[1] + 2 * f[5] * u + f[7] * v, f[2] + f[6] * u + 2 * f[8] * v, f[3] + f[7] * u + 2 * f[9] * v, f[4], f[5], f[6], f[7], f[8], f[9]],
        x + f[4] * u * u + f[6] * u * v + f[8] * v * v, y + f[5] * u * u + f[7] * u * v + f[9] * v * v];
};
/**
 * The bound on the screen of a symbol on the ground of `w` by `h` pixels that is centered at (x, y) with the frame `f`
 * there, as in MapLibre GL JS's `_projectCollisionBox`. The padding `pad` is in pixels of the ground and is added to the
 * box before it goes through the frame, as MapLibre GL JS adds it in tile units (#2592). With a second order (on the
 * globe) the bound has the corners and the middles of the sides where they are drawn.
 */
export function quadBox(f: number[], x: number, y: number, w: number, h: number, pad: number | readonly number[], cut?: Cut): Box {
    const [t, r, b, l] = typeof pad === 'number' ? [pad, pad, pad, pad] : pad;
    const us = [-w / 2 - l, (r - l) / 2, w / 2 + r], vs = [-h / 2 - t, (b - t) / 2, h / 2 + b];
    // With `cut`, its first two numbers are the center from the anchor on the ground: the sides from the anchor are cut to
    // whole tile units (see `Cut`).
    if (cut) {
        const [gx, gy, u] = cut;
        us[0] = units(gx + us[0], u) - gx; us[2] = units(gx + us[2], u) - gx; us[1] = (us[0] + us[2]) / 2;
        vs[0] = units(gy + vs[0], u) - gy; vs[2] = units(gy + vs[2], u) - gy; vs[1] = (vs[0] + vs[2]) / 2;
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [u, v] of [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]]) {
        const [, px, py] = frameAt(f, us[u], vs[v]);
        x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
    }
    return [x + x0, y + y0, x + x1, y + y1];
}
/**
 * The padding `pad` (one number or [top, right, bottom, left]) times `k`. As in MapLibre GL JS, `text-padding` and
 * `icon-padding` grow with the symbol: on the screen by the perspective ratio, and on the ground by `flatSize` (#2592).
 */
export const padBy = (pad: number | readonly number[], k: number) => k === 1 ? pad : typeof pad === 'number' ? pad * k : pad.map(v => v * k);

/**
 * A `*-translate` (`t`: the value and its anchor) as an offset on the screen from the anchor (ax, ay) of the point (x, y)
 * of the tile `id`. The point is moved by tile units and projected again, as in MapLibre GL JS, so the offset shrinks
 * with the distance on a pitched map and follows the curve of the sphere on the globe (#2021).
 */
function translateAt(tr: Transform, id: TileID, l: LabelSrc, ax: number, ay: number, t: unknown[]): [number, number] {
    const q = translatedTile(tr, id, l, t);
    if (!q) return NO_MOVE;
    const p = tr.projectTile(id, q[0], q[1], liftOf(tr, id, l));
    return [p[0] - ax, p[1] - ay];
}
/** The point of the tile `id` where a `*-translate` (`t`) moves the anchor of the label `l`, or null when it does not move it. */
function translatedTile(tr: Transform, id: TileID, l: LabelSrc, t: unknown[]): [number, number] | null {
    const m = mapTranslate(t[0], t[1], tr.bearing), k = 2 ** id.z * EXTENT / tr.worldSize;
    return m[0] || m[1] ? [l.x + m[0] * k, l.y + m[1] * k] : null;
}
/** The direction on the screen of the line of the label `l` of the tile `id` at its anchor (ax, ay), from a point 64 units of the tile along the line. */
const lineDir = (tr: Transform, id: TileID, l: LabelSrc, ax: number, ay: number, pt?: [number, number, number]) => {
    const b = tr.projectTile(id, l.x + Math.cos(l.angle!) * 64, l.y + Math.sin(l.angle!) * 64, undefined, pt);
    return Math.atan2(b[1] - ay, b[0] - ax);
};
/**
 * The angle on the screen of a symbol at the point (x, y) of the tile `id` that is aligned with the map and faces the screen. As in
 * MapLibre GL JS (`u_rotate_symbol` of its shaders, `_projectCollisionBox`), it is the direction of a step to the east at that point,
 * which is not the turn of the map when the map is tilted (#5495).
 */
export const eastAngle = (tr: Transform, id: TileID, x: number, y: number, lift?: number) => {
    if (!tr.pitch && !tr.globeness) return -tr.turn * Math.PI / 180;
    const [ax, ay] = tr.projectTile(id, x, y, lift);
    return eastFrom(tr, id, x, y, ax, ay, lift);
};
/** The `eastAngle` at the point (x, y) of the tile `id`, which is at (ax, ay) on the screen. */
const eastFrom = (tr: Transform, id: TileID, x: number, y: number, ax: number, ay: number, lift?: number) => {
    if (!tr.pitch && !tr.globeness) return -tr.turn * Math.PI / 180;
    const b = tr.projectTile(id, x + 1, y, lift, STEP);
    return Math.atan2(b[1] - ay, b[0] - ax);
};
/** No offset, from `translateAt`: a label is drawn in each frame, and most have no translate. Never written. */
const NO_MOVE: [number, number] = [0, 0];
/** The points that `movedAnchor` and `eastFrom` project into, so that a frame makes no array. Each use overwrites them. */
const AT: [number, number, number] = [0, 0, 0], STEP: [number, number, number] = [0, 0, 0];
/** As `translatedTile`, also for no translate. */
const movedTile = (tr: Transform, id: TileID, l: LabelSrc, t: unknown[] | undefined) => t && translates(t[0]) ? translatedTile(tr, id, l, t) : null;
/** The anchor of the label `l` moved to the point `q` of its tile (see `movedTile`), on the screen and with its distance from the camera, or null without `q`. */
const movedAnchor = (tr: Transform, id: TileID, l: LabelSrc, q: [number, number] | null) => q && tr.projectTile(id, q[0], q[1], liftOf(tr, id, l), AT);
/**
 * Whether the translate `t` moves the anchor of the label `l` behind the camera, where its projected point is mirrored.
 * MapLibre GL JS does not place or draw such a symbol (`perspectiveRatioCutoff`, and the clipping of its shaders).
 */
const behindCamera = (tr: Transform, id: TileID, l: LabelSrc, t: unknown[]) => (movedAnchor(tr, id, l, movedTile(tr, id, l, t))?.[2] ?? 1) <= 0;
/** The Mercator position of the anchor (x, y) of the tile of `it` and of a point (ox, oy) pixels from it on the ground, and the steps of a pixel: see `PlacedIcon.merc`. */
function mercOf(tr: Transform, it: RenderItem<unknown>, x: number, y: number, angle: number, ox: number, oy: number): number[] {
    // (A pixel of the icon is that many units of the tile along `angle`, as in `groundFrame`.)
    // (In a flat projection the steps keep the shape of the icon: see `groundSteps`.)
    const n = 2 ** it.id.z, k = globeStep(tr, it, y) / it.scale / EXTENT / n, mx = (it.id.x + x / EXTENT) / n, my = (it.id.y + y / EXTENT) / n;
    const [ux, uy, vx, vy] = groundSteps(stretchIn(tr, it, x, y), Math.cos(angle), Math.sin(angle)).map(v => v * k);
    return [mx + ox * ux + oy * vx, my + ox * uy + oy * vy, ux, uy, vx, vy, mx, my];
}
/**
 * Moves the drawn copy `d` of the placed label `p` with the camera between placements: its anchor is now at (ax, ay)
 * and at the distance `depth` from the camera, and the map has turned by `turn` radians since the placement.
 * On a tilted map a label that comes nearer to the camera grows and one that goes away shrinks, in each frame, as at
 * its next placement (#914): without that its size changed in a step at each placement while the map panned. Text at
 * a point and an icon that lie on the ground take their offset and their shape through the ground of this frame, as a
 * placement does (see `lay`): an offset that was turned and scaled on the screen was off its place (#5680, #5809).
 * A label along a line turns on the screen as its line does there, and text that follows its line is laid along the
 * line again with `followLine` (in the lists of `F`), as MapLibre GL JS does in each frame (`updateLineLabels`). On a
 * tilted map a line on the screen does not turn by the turn of the map: a label turned by that turn left its line and
 * came back to it at the next placement, which made it see-saw while the map rotated (#3981).
 * `now` has the `text-translate` and the `icon-translate` of the layer in this frame, each with its anchor. Each moves what is
 * drawn by its offset at the camera of this frame, also in a transition, as MapLibre GL JS applies them when it draws (#5662). The
 * boxes for collisions keep the translate of the placement until the next one, as in MapLibre GL JS (#2478).
 * A size that depends on the zoom is the one at the zoom of this frame (`evaluateSizeForZoom` in MapLibre GL JS, #5857).
 * Returns whether the text of the copy is turned.
 */
export function moveLabel(tr: Transform, p: Placed, d: Placed, ax: number, ay: number, depth: number, turn: number, turned: boolean, now: (unknown[] | undefined)[] = [], F?: LineLists, view?: number): boolean {
    // (A label along a line or on the ground, in a frame with the view of the frame that laid it out: nothing in it has changed, so it keeps
    // its shape and does not project its line again. The engine gives a new `view` when the camera, the size of the map,
    // the globe, the turn of the placement or the layers change.)
    const grounds = p.follow || p.lay || p.icon?.lay;
    if (view !== undefined && grounds && d.view === view) return turned;
    const grow = perspective(tr, depth, p.src) / ratioAt(p.cam, p.depth);
    // (`r` and `ri`: how many times as large the style makes the text and the icon now. `fitted`: the icon where it does not grow evenly.)
    const G = p.grows, sizes = G?.sizes.at(tr.zoom), r = G ? sizes!.text(p.src) / G.px : 1, sz = G ? sizes!.icon(p.src) : 0, ri = G && !G.fit && G.sz ? sz / G.sz : 1;
    const fitted = G?.fit && (r !== 1 || sz !== G.sz) ? G.fit(r, sz) : undefined, sx0 = G ? G.still[0] * (1 - r) : 0, sy0 = G ? G.still[1] * (1 - r) : 0;
    // (Text that `text-translate` moved takes the perspective at its translated anchor, with the translate of this frame,
    // as at its placement (see `tdepth`): `td` and `pd` are its distances from the camera now and when placed.)
    // (One projection of the translated anchor gives that distance and the offset of the translate, `tx` and `ty`.)
    const tq = movedTile(tr, p.tile, p.src, p.tt && (now[0] ?? p.tt)), px = tq ? tq[0] : p.src.x, py = tq ? tq[1] : p.src.y;
    const m = movedAnchor(tr, p.tile, p.src, tq), tx = m ? m[0] - ax : 0, ty = m ? m[1] - ay : 0, hidden = !!m && m[2] <= 0;
    let td = depth, pd = p.depth, tg = grow;
    if (p.tdepth !== undefined || !p.follow && m) { td = m ? m[2] : depth; pd = p.tdepth ?? pd; tg = perspective(tr, td, p.src) / ratioAt(p.cam, pd); }
    const far = td > 0 ? pd / td : 1, k = r * (p.fixedSize ? p.ground ? far : 1
        : p.ground ? flatSize(tr, td, p.src) / flatSize(tr, pd, p.src) * far : tg);
    d.size = p.size * k;
    // (`st`: the turn on the screen, which is the turn of the line for a label along a line, and of the east at a point: at the
    // translated anchor, as at its placement. A frame on the ground turns by the turn of the map, `turn`. `east`: the angle of the east now.)
    let st = turn, east: number | undefined;
    if (p.line !== undefined) { const a = lineDir(tr, p.tile, p.src, ax, ay) - p.line; st = Math.atan2(Math.sin(a), Math.cos(a)); }
    else if (p.east !== undefined) st = (east = eastFrom(tr, p.tile, px, py, ax + tx, ay + ty, liftOf(tr, p.tile, p.src))) - p.east;
    // (The places of the glyphs of text along a line keep the ratio, also where the glyphs are drawn at another size:
    // on the ground, and in a layer with `icon-offset`. Each glyph keeps its start point near its place, a fraction
    // of a pixel off until the next placement.)
    const kc = p.curve ? r * (p.ground ? far / tg : tg) : k;
    const turns = !!(st || turn), rotate = turns && (!p.src.upright || (!p.shaped && !!p.icon && !p.src.icon!.upright));
    const sc = rotate ? Math.cos(st) : 1, ss = rotate ? Math.sin(st) : 0;
    const tc = sc * k, ts = ss * k;
    // (The offset of the translate is not a part of the label, which turns and grows: it is taken off and added as it is now.)
    const was = p.move ?? NO_MOVE, ox = p.x - p.ax - was[0], oy = p.y - p.ay - was[1];
    // (In a layer with `icon-offset`, the text keeps its size, and its shift to an anchor of a list has the perspective ratio,
    // as at its placement: `o` is the factor of that shift, and `k` of another offset.)
    const shifted = p.fixedSize && p.anchor, o = shifted ? k * tg : k, os = rotate ? ss * o : 0, oc = rotate ? sc * o : o;
    d.x = ax + ox * oc - oy * os + tx; d.y = ay + ox * os + oy * oc + ty; d.angle = p.angle + (rotate ? st : 0);
    if (sx0 || sy0) { const e = perspective(tr, td, p.src), c = Math.cos(d.angle) * e, s = Math.sin(d.angle) * e; d.x += sx0 * c - sy0 * s; d.y += sx0 * s + sy0 * c; }
    // (Text and an icon on the ground, as `placing` puts them there. A map without a tilt has no frames, but one that was tilted at the
    // placement keeps them until the next one. `near`: the shift to an anchor of a list has the perspective ratio of the screen, see `dk`.)
    const tilted = tilts(tr, p.src), near = tilted ? 0.5 + 0.5 * tr.cameraDistance / depth : 1, north = -tr.turn * Math.PI / 180;
    const lay = tilted || p.frame ? p.lay : undefined, ilay = tilted || p.icon?.frame ? p.icon?.lay : undefined;
    const on = lay || ilay ? {id: p.tile, scale: tr.tileScale(p.tile.z)} as RenderItem<unknown> : undefined, lift = on && liftOf(tr, p.tile, p.src);
    const frameHere = (x: number, y: number, ax: number, ay: number, a: number) => { if (tilted) return groundFrame(tr, on!, x, y, ax, ay, a, lift); const c = Math.cos(a + north), s = Math.sin(a + north); return [c, s, -s, c]; };
    // (The frame of the text, which its icon takes when it has the same point, the same place on the screen and the same angle: most do.)
    let textFrame: number[] | undefined, textX = 0, textY = 0, textAngle = 0;
    if (lay) {
        textX = ax + tx; textY = ay + ty; textAngle = p.src.rotate - (p.src.upright ? north : 0);
        const g = flatSize(tr, td, p.src), s = p.anchor ? near : g, f = textFrame = frameHere(px, py, textX, textY, textAngle);
        const [frame, x, y] = frameAt(f, (lay[0] * r + sx0) * s, (lay[1] * r + sy0) * s), u = p.fixedSize && !p.anchor ? g : 1;
        d.x = ax + tx + x / u; d.y = ay + ty + y / u; d.frame = frame; d.angle = Math.atan2(frame[1], frame[0]); d.size = p.size * r * (p.fixedSize ? 1 : g / lay[2]);
    } else if (p.lay) d.frame = undefined;
    const curve = p.curve, ground = p.ground, dc = d.curve, dg = d.ground, sh = p.shaped;
    // (Text that follows its line: its size and the shape of its glyphs as at a placement in this frame. Where the text
    // does not fit its line in this frame, or a glyph is behind the horizon, the copy has no text in this frame, as MapLibre
    // GL JS hides the glyphs (`updateLineLabels`, `notEnoughRoom`; #3994). Its icon stays.)
    const l = p.src, persp = perspective(tr, depth, l), flat = !!(tr.pitch || tr.globeness) && l.flat, fit = flat ? persp * (p.fixedSize ? 1 : flatSize(tr, depth)) : p.fixedSize ? 1 / persp : 1;
    const size = (p.follow ?? 0) * r * persp, s = size / EM;
    const it = F?.it;
    if (it) { it.id = p.tile; it.scale = tr.tileScale(p.tile.z); }
    const along = p.follow && F && sh, c = along ? followLine(tr, it as RenderItem<unknown>, l, sh, s, ax, ay, Math.max(0, sh.width * s), flat ? s / persp / persp : 0, fit, !!p.glyphsUp, F, 0) : null;
    if (along) d.shaped = c && (c.col && sh.column || sh);
    if (c) {
        // (Into the arrays of the copy, so that a frame makes none.)
        const nc = c.nc!, dcv = d.curve && d.curve.length === nc ? d.curve : (d.curve = new Array(nc));
        for (let i = 0; i < nc; i++) dcv[i] = c.curve[i];
        if (c.ground) { const ng = c.ng!, dgr = d.ground && d.ground.length === ng ? d.ground : (d.ground = new Array(ng)); for (let i = 0; i < ng; i++) dgr[i] = c.ground[i]; } else d.ground = undefined;
        if (c.second) { const ns = c.ng! * 2, dsc = d.second && d.second.length === ns ? d.second : (d.second = new Array(ns)); for (let i = 0; i < ns; i++) dsc[i] = c.second[i]; } else d.second = undefined;
        d.size = (flat ? size / persp / persp : size) * fit; }
    else {
        // (Ground text: the size above gives the length of the glyphs, and the triples of `ground` only their direction.)
        const cc = sc * kc, cs = ss * kc;
        if (curve && dc) for (let i = 0; i < curve.length; i += 3) { const cx = curve[i], cy = curve[i + 1]; dc[i] = cx * cc - cy * cs; dc[i + 1] = cx * cs + cy * cc; dc[i + 2] = curve[i + 2] + (rotate && !p.glyphsUp ? st : 0); }
        if (ground && dg && (rotate || turned)) for (let i = 0; i < ground.length; i += 3) { const cx = ground[i + 1], cy = ground[i + 2], tg = p.glyphsUp ? 0 : ss, cg = p.glyphsUp ? 1 : sc; dg[i] = ground[i]; dg[i + 1] = cx * cg - cy * tg; dg[i + 2] = cx * tg + cy * cg; }
        // (The second order of the ground turns as the steps do.)
        if (p.second && d.second && (rotate || turned)) for (let i = 0; i < p.second.length; i += 2) { const cx = p.second[i], cy = p.second[i + 1]; d.second[i] = cx * sc - cy * ss; d.second[i + 1] = cx * ss + cy * sc; }
    }
    // (Text that `text-translate` moved behind the camera has no size in this frame.)
    if (hidden) d.size = 0;
    if (view !== undefined && grounds) d.view = view;
    if (p.icon && d.icon) {
        // (The icon's offset from the anchor grows as the icon does, which is not as its text does: see `fixedSize`.)
        // (An icon that `icon-translate` moved takes the perspective at its translated anchor, as text does above: `di` and
        // `pi` are its distances from the camera now and when placed.)
        const iw = p.icon.tt ? p.icon.move ?? NO_MOVE : was, ix = p.icon.x - p.ax - iw[0], iy = p.icon.y - p.ay - iw[1];
        let di = depth, pi = p.depth, ir = grow;
        const iq = movedTile(tr, p.tile, p.src, now[1] ?? p.icon.tt), im = movedAnchor(tr, p.tile, p.src, iq);
        if (im || p.icon.depth !== undefined) { di = im ? im[2] : depth; pi = p.icon.depth ?? pi; ir = perspective(tr, di, p.src) / ratioAt(p.cam, pi); }
        // (An icon behind the camera, or one in text that is there, has no size in this frame.)
        const ig = di <= 0 || hidden && !p.icon.tt ? 0 : ilay ? (p.icon.fixedSize ? 1 : flatSize(tr, di, p.src)) / ilay[5] : p.icon.fixedSize ? 1 : ir;
        const mx = !p.icon.tt ? tx : im ? im[0] - ax : 0, my = !p.icon.tt ? ty : im ? im[1] - ay : 0;
        // (`own`: whether the icon turns. It turns by its own alignment, which can differ from that of its text (#5649). In a layer whose text or
        // glyphs are upright on a line it does not turn with the line, but one with `icon-pitch-alignment: map` turns with the map, as at its placement.
        // `si`: its turn, which at a point is that of the east at its own translated anchor. Most icons have the point of their text.)
        const c0 = p.src.icon!, own = !c0.upright && !((p.src.upright || p.glyphsUp) && p.line !== undefined && !c0.flat), atx = iq ? iq[0] : p.src.x, aty = iq ? iq[1] : p.src.y;
        const si = !own ? 0 : p.icon.east === undefined ? st : (east !== undefined && atx === px && aty === py ? east : eastFrom(tr, p.tile, atx, aty, im ? im[0] : ax, im ? im[1] : ay, liftOf(tr, p.tile, p.src))) - p.icon.east;
        // (An icon that moves with its text goes with the shift of the text, and its own offset has the size and the turn of the icon.)
        const pc = fitted ? Math.cos(p.icon.angle) : 0, ps = fitted ? Math.sin(p.icon.angle) : 0, gr = ig * ri;
        const follows = !p.icon.tt, ic = si ? Math.cos(si) : 1, is = si ? Math.sin(si) : 0, ex = (fitted ? fitted.ix * pc - fitted.iy * ps : follows ? ix - ox : ix) * gr, ey = (fitted ? fitted.ix * ps + fitted.iy * pc : follows ? iy - oy : iy) * gr, sx = follows ? d.x - ax - tx : 0, sy = follows ? d.y - ay - ty : 0;
        d.icon.x = ax + ex * ic - ey * is + sx + mx; d.icon.y = ay + ex * is + ey * ic + sy + my; d.icon.angle = p.icon.angle + si;
        if (ilay) {
            const qx = follows ? px : atx, qy = follows ? py : aty, a = ilay[0] - (p.src.icon!.upright ? north : 0), g = p.icon.fixedSize ? 1 : flatSize(tr, di, p.src);
            const back = a - p.src.rotate + (p.src.upright ? north : 0), c = Math.cos(back) * near, s = Math.sin(back) * near;
            const hx = ilay[1] * r + (ilay[1] && sx0), hy = ilay[2] * r + (ilay[2] && sy0), u = hx * c + hy * s + (fitted ? fitted.ix / ilay[5] : ilay[3] * ri) * g, v = hy * c - hx * s + (fitted ? fitted.iy / ilay[5] : ilay[4] * ri) * g;
            // (On the globe the icon is drawn between its corners, which are made from `merc` and `depth`: see `groundCorners`.)
            if (tr.globeness) { d.icon.merc = mercOf(tr, on!, qx, qy, a, u, v); d.icon.depth = di; }
            else { const same = !!textFrame && qx === px && qy === py && ax + mx === textX && ay + my === textY && a === textAngle, [frame, x, y] = frameAt(same ? textFrame! : frameHere(qx, qy, ax + mx, ay + my, a), u, v); d.icon.x = ax + mx + x; d.icon.y = ay + my + y; d.icon.frame = frame; d.icon.angle = Math.atan2(frame[1], frame[0]); }
        } else if (p.icon.lay) d.icon.frame = undefined;
        d.icon.w = (fitted ? fitted.iw : p.icon.w) * gr; d.icon.h = (fitted ? fitted.ih : p.icon.h) * gr;
        // (Only for a size by zoom: the width of the halo of an icon follows its size, see `PlacedIcon.k`.)
        if (G) d.icon.k = (fitted ? fitted.k! : p.icon.k) * gr;
        // (A stretched icon: the odd entries of its pairs are screen pixels.)
        d.icon.gx = stretch(fitted ? fitted.gx : p.icon.gx, d.icon.gx, gr); d.icon.gy = stretch(fitted ? fitted.gy : p.icon.gy, d.icon.gy, gr);
    }
    return rotate;
}
/**
 * The pairs of a stretched icon (`PlacedIcon.gx`, `gy`) of `from`, with the screen pixels (the odd entries) times `k`. They are written into
 * `to`, the pairs of the last frame of the same icon. It has none after a frame in which the icon had no size: the pairs are new then.
 */
function stretch(from: number[] | undefined, to: number[] | undefined, k: number) {
    if (!from) return;
    to ??= from.slice();
    for (let i = 1; i < from.length; i += 2) to[i] = from[i] * k;
    return to;
}
/**
 * The border of the quad of an icon on the ground of the globe, as fractions of its width and its height: one pixel of
 * the image on each side of a plain icon, and none for a stretched one or one with a distance field. MapLibre GL JS draws
 * a plain icon on a quad that reaches one pixel beyond the image (`getIconQuads`), and on the globe each corner of that
 * quad goes through the sphere: near the horizon, where an icon is seen edge on, the larger quad gives the drawn icon
 * another shape (#2575). (The engine draws the border transparent: see `iconQuads` in gl.ts, which takes the same border.)
 */
export const groundBorder = (i: PlacedIcon) => i.gx || i.gy || i.color ? [0, 0] : [1 / i.img.width, 1 / i.img.height];
/**
 * Sizes one axis of an icon so that its content range [c0, c1] (image pixels) becomes `target` screen pixels long,
 * growing only the stretch zones. Returns the icon's length, where its content starts, the cut points, and `scale`.
 * When `target` is shorter than the parts of the content that do not stretch, the stretch zones get no length and the
 * content keeps the length of those parts: `scale` (1 or more) is how much longer than `target` it is. MapLibre GL JS
 * does this with `minFontScaleX` and `minFontScaleY` of `getIconQuads`, which scale the box about the anchor (#1772).
 * MapLibre GL JS stores that factor times `icon-size` in 16 bits, 8 of them for the fraction, and an infinite one as 0. So for a `target`
 * of 0, and here for each that needs a factor of 256 or more (`tiny`, as for text of size 0), the box is not scaled and the content is
 * centered on it: the factor also applies to `icon-offset`, and moved the icon off the map (#5910).
 * With `out`, the cut points of an earlier call for the same image, the new ones are written into it.
 */
export function fitAxis(size: number, zones: [number, number][] | undefined, c0: number, c1: number, target: number, unit: number, out?: number[]) {
    // (An image without stretch zones stretches as a whole. This runs for each fitted icon in each placement.)
    if (!zones?.length && c0 >= 0 && c0 < c1 && c1 <= size) { const k = Math.max(0, target / unit / (c1 - c0)) * unit; const cuts = out ?? [0, 0, size, 0]; cuts[3] = size * k; return {len: size * k, off: c0 * k, cuts, scale: 1}; }
    const z = zones?.length ? zones : [[0, size] as [number, number]];
    let a = axes.get(z);
    if (a?.size !== size || a.c0 !== c0 || a.c1 !== c1) axes.set(z, a = axisOf(size, z, c0, c1));
    const sIn = a.inside, fixed = (c1 - c0 - sIn) * unit, short = sIn > 0 && target >= 0 && fixed > target, tiny = short && fixed >= target * 256, scale = short && !tiny ? fixed / target : 1;
    const k = sIn > 0 ? Math.max(0, (target * scale / unit - (c1 - c0 - sIn)) / sIn) : 1;
    const map = (p: number, st: number) => (p - st + st * k) * unit, cuts = out ?? a.cuts.slice();
    for (let i = 0; i < cuts.length; i += 2) cuts[i + 1] = map(cuts[i], a.cuts[i + 1]);
    return {len: map(size, a.all), off: map(c0, a.before) + (tiny ? (fixed - target) / 2 : 0), cuts, scale};
}
/**
 * What `fitAxis` needs of the stretch zones `z` of an image, whatever the size of the icon is: the stretch in the content, before it and in the
 * whole image, and each cut point with the stretch before it. It is kept for the zones, because a fitted icon is fitted in each frame of a zoom.
 */
const axes = new WeakMap<[number, number][], ReturnType<typeof axisOf>>();
function axisOf(size: number, z: [number, number][], c0: number, c1: number) {
    const stretchIn = (a: number, b: number) => z.reduce((sum, [s, e]) => sum + Math.max(0, Math.min(b, e) - Math.max(a, s)), 0);
    // (The cuts take the stretch before each of them in one pass over the starts and ends of the zones, in order: a sum
    // over the zones for each cut took 50 s for 64,000 zones; #4069.)
    const ends = z.flatMap(([s, e]) => e > Math.max(0, s) ? [[Math.max(0, s), 1], [e, -1]] : []).sort((a, b) => a[0] - b[0]);
    const cuts: number[] = [];
    let st = 0, at = 0, open = 0, i = 0;
    for (const p of [...new Set([0, ...z.flat(), size])].sort((a, b) => a - b)) {
        for (; i < ends.length && ends[i][0] <= p; i++) { st += open * (ends[i][0] - at); at = ends[i][0]; open += ends[i][1]; }
        cuts.push(p, st + open * Math.max(0, p - at));
    }
    return {size, c0, c1, inside: stretchIn(c0, c1), before: stretchIn(0, c0), all: stretchIn(0, size), cuts};
}

export type IconLookup = (name: string) => (SpriteIcon & {custom?: boolean}) | undefined;

export {CollisionGrid};


type Box = [number, number, number, number];
/**
 * The anchor of a collision box on the screen (x, y) and the pixels of one tile unit there (for `boxAround`), or the
 * center of the box from its anchor on the ground and the pixels of one tile unit on the ground (for `quadBox`). MapLibre
 * GL JS stores the sides of a collision box from its anchor as whole tile units (Int16 in `CollisionBoxArray`, cut
 * toward 0 from the size in `CollisionFeature`): a tile unit is 1/16 pixel at the size of the layout, times the
 * over-scaling of the tile, and the box is up to that much smaller on each side (#4579).
 */
type Cut = readonly [number, number, number];
/** `v` pixels cut toward 0 to whole units of `u` pixels (a tiny margin keeps a whole unit that rounding left just below). */
const units = (v: number, u: number) => Math.trunc(v / u + (v < 0 ? -1e-6 : 1e-6)) * u;
/** A circle of the grid: its bound and its radius (see `CollisionGrid`). */
type Circle = [number, number, number, number, number];
/**
 * `pad` is one number for every side, or [top, right, bottom, left] (`icon-padding`). As in MapLibre GL JS, the padding
 * is added before the box is turned by `angle`. With `out`, the box is written into it and it is returned.
 */
export function boxAround(x: number, y: number, w: number, h: number, angle: number, pad: number | readonly number[], turn = 0, out?: Box, cut?: Cut): Box {
    const one = typeof pad === 'number', t = one ? pad : pad[0], r = one ? pad : pad[1], b = one ? pad : pad[2], l = one ? pad : pad[3];
    const c = Math.cos(angle), s = Math.sin(angle), ox = (r - l) / 2, oy = (b - t) / 2;
    // `turn` is the part of `angle` that comes from the bearing when `text-rotation-alignment` is `map`. As in MapLibre
    // GL JS, the box at the rotation of the symbol (`angle - turn`) is taken first, and that box is turned by the bearing (#2037).
    const c1 = Math.abs(turn ? Math.cos(angle - turn) : c), s1 = Math.abs(turn ? Math.sin(angle - turn) : s), ct = turn ? Math.abs(Math.cos(turn)) : 1, st = turn ? Math.abs(Math.sin(turn)) : 0;
    let w1 = (w + l + r) * c1 + (h + t + b) * s1, h1 = (w + l + r) * s1 + (h + t + b) * c1;
    x += ox * c - oy * s; y += ox * s + oy * c;
    if (cut) {
        // The sides of the box before the turn, from the anchor, cut to whole tile units (see `Cut`).
        const [ax, ay, u] = cut, tc = Math.cos(turn), ts = Math.sin(turn), ex = (x - ax) * tc + (y - ay) * ts, ey = (y - ay) * tc - (x - ax) * ts;
        const x0 = units(ex - w1 / 2, u), x1 = units(ex + w1 / 2, u), y0 = units(ey - h1 / 2, u), y1 = units(ey + h1 / 2, u), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        w1 = x1 - x0; h1 = y1 - y0; x = ax + mx * tc - my * ts; y = ay + mx * ts + my * tc;
    }
    const hw = (w1 * ct + h1 * st) / 2, hh = (w1 * st + h1 * ct) / 2;
    if (!out) return [x - hw, y - hh, x + hw, y + hh];
    out[0] = x - hw; out[1] = y - hh; out[2] = x + hw; out[3] = y + hh;
    return out;
}

/**
 * The anchors of the point labels placed so far in a layer, by text, in a grid of cells of 16 pixels for the test of
 * 1 pixel between point labels. A test reads only the cells that its circle touches, so a text that repeats many times
 * stays cheap (#332). (Labels along lines are kept apart only in the tile, by half of `symbol-spacing`, as in MapLibre GL JS.)
 */
class SameText {
    private grid = new Map<string, Map<number, number[]>>();
    clear() { this.grid.clear(); }
    add(text: string, x: number, y: number, item: number) {
        let cells = this.grid.get(text);
        if (!cells) this.grid.set(text, cells = new Map());
        const k = Math.floor(x / 16) * 65536 + Math.floor(y / 16), c = cells.get(k);
        if (c) c.push(x, y, item); else cells.set(k, [x, y, item]);
    }
    /** Whether a label with this text is closer than `r` pixels (at most 16), leaving out those of item `skip`. */
    near(text: string, x: number, y: number, r: number, skip: number) {
        const cells = this.grid.get(text);
        if (!cells) return false;
        for (let cx = Math.floor((x - r) / 16); cx <= Math.floor((x + r) / 16); cx++)
            for (let cy = Math.floor((y - r) / 16); cy <= Math.floor((y + r) / 16); cy++) {
                const c = cells.get(cx * 65536 + cy);
                if (c) for (let i = 0; i < c.length; i += 3) if (c[i + 2] !== skip && Math.hypot(c[i] - x, c[i + 1] - y) < r) return true;
            }
        return false;
    }
}

/**
 * Chooses which labels and icons to show. Layers later in the style win, matching MapLibre's priority order.
 * Runs fully from scratch each call; it is cheap enough for the label counts of a single viewport.
 */
/** The distance on each axis for a radial offset: a corner anchor shares it between both. */
const rx_ = (anchor: string, r: number) => anchor.includes('-') ? r / Math.SQRT2 : r;

/**
 * A line cut to a square (`x0`, `y0` and the side `size`), as MapLibre GL JS does before it places labels along it: the
 * parts that are inside. The points where the line is cut are rounded to `1 / grid` of a tile unit.
 */
function clipLine(c: number[], x0 = 0, y0 = 0, size = EXTENT, grid = 1): number[][] {
    const out: number[][] = [], r = (v: number) => Math.round(v * grid) / grid;
    let cur: number[] | null = null;
    for (let i = 0; i + 3 < c.length; i += 2) {
        const ax = c[i], ay = c[i + 1], dx = c[i + 2] - ax, dy = c[i + 3] - ay;
        let t0 = 0, t1 = 1;
        for (const [p, q] of [[-dx, ax - x0], [dx, x0 + size - ax], [-dy, ay - y0], [dy, y0 + size - ay]]) {
            if (!p) { if (q < 0) t1 = -1; continue; }
            const t = q / p;
            if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
        }
        if (t0 > t1) { cur = null; continue; }
        // (A point of the line keeps its place: rounded, the turns along the line differ from those of MapLibre GL JS, and
        // `text-max-angle` drops labels that it places, #1017.)
        if (!cur || t0 > 0) out.push(cur = t0 > 0 ? [r(ax + dx * t0), r(ay + dy * t0)] : [ax, ay]);
        if (t1 < 1) cur.push(r(ax + dx * t1), r(ay + dy * t1)); else cur.push(c[i + 2], c[i + 3]);
        if (t1 < 1) cur = null;
    }
    return out;
}

/**
 * The squares of the tile `id` that are in view and that MapLibre GL JS lays its labels out in: a tile that is shown at a
 * deeper zoom is cut into tiles of a deeper zoom first (`zoomLevelsToOverscale`, 4 below the `maxZoom` of the map), each
 * of which places its anchors from its own edges. MapLibre GL JS builds only the tiles of that zoom that are in view, and
 * so does this. `k` squares a side; each square is `x * k + y`.
 */
function squaresInView(tr: Transform, id: TileID, k: number, cover: Map<number, TileID[]>): number[] {
    if (k === 1) return [0];
    const z = id.z + Math.log2(k), out = new Set<number>();
    let tiles = cover.get(z);
    if (!tiles) cover.set(z, tiles = tr.tileCover(z, z));
    for (const t of tiles) {
        if (t.w !== id.w) continue;
        // (A tile of the cover that is coarser than the squares, while the map zooms out, holds several of them.)
        const d = z - t.z, m = 2 ** Math.max(0, d), x = d >= 0 ? t.x * m - id.x * k : Math.floor(t.x / 2 ** -d) - id.x * k, y = d >= 0 ? t.y * m - id.y * k : Math.floor(t.y / 2 ** -d) - id.y * k;
        for (let i = Math.max(0, x); i < Math.min(k, x + m); i++) for (let j = Math.max(0, y); j < Math.min(k, y + m); j++) out.add(i * k + j);
    }
    // (In the order in which MapLibre GL JS places the tiles: x, then y (#1738).)
    return [...out].sort((a, b) => a - b);
}

/**
 * How many times a tile of the line label `l` is smaller on the screen than a tile of the level `level`: on the globe
 * this library loads tiles of a lower level than MapLibre GL JS (see `covering` in globe.ts), and MapLibre GL JS lays out
 * the anchors in tiles of the level of the map (#2078). 1 without a level, or for a tile of that level or deeper.
 */
const lift = (l: LabelSrc, level?: number) => level === undefined || l.tz === undefined ? 1 : 2 ** Math.max(0, level - l.tz - Math.log2(l.ov!));
/** How many squares a side `squaresInView` cuts the tile of the line label `l` into (`f`: see `lift`). MapLibre GL JS slices an over-zoomed tile of a vector source only (`LabelSrc.cut`): a GeoJSON tile keeps its whole over-scaling (#3086). */
const squares = (l: LabelSrc, maxZoom: number, f = 1) => l.tz === undefined ? 1 : Math.min((l.cut ? l.ov! : 1) * f, 2 ** Math.max(0, Math.floor(maxZoom) - 4 - l.tz));

/** The most labels that the anchors along the lines of one tile layer make. Tiles come from other parties, and a line of many short turns with a small `symbol-spacing` could otherwise make millions. */
export const MAX_LINE_ANCHORS = 20000;

/**
 * The anchors along one line (`symbol-placement: line`), by the method of MapLibre GL JS (`getAnchors`, `resample` and
 * `checkMaxAngle`): from an offset, every `symbol-spacing`, inside the tile, where the whole label fits on the line and
 * the line turns by no more than `maxAngle` (radians) within any stretch of `window` under it. A line that ends in the
 * square and has no such place tries once more from its middle. At most `most` distances. The square (`x0`, `y0`, the side
 * `size`) is the tile, or the part of it that MapLibre GL JS makes a tile of its own (see `squaresInView`); `ov` is the
 * over-scaling of that square. With `center` (`symbol-placement: line-center`, `getCenterAnchor` of MapLibre GL JS), only
 * the middle of the line is tried, and only the test of the fit and the angle applies.
 */
function anchorDistances(c: number[], spacing: number, length: number, glyph: number, ov: number, window: number, maxAngle: number, most: number, x0 = 0, y0 = 0, size = EXTENT, center = false): number[] {
    const n = c.length / 2, seg = [0];
    for (let i = 1; i < n; i++) seg.push(seg[i - 1] + Math.hypot(c[i * 2] - c[i * 2 - 2], c[i * 2 + 1] - c[i * 2 - 1]));
    const total = seg[n - 1], sx = c[0], sy = c[1];
    // A line that comes in over the edge of the square continues from the next one, and keeps the rhythm of the spacing.
    const continued = sx === x0 || sx === x0 + size || sy === y0 || sy === y0 + size;
    // A long label keeps at least a quarter of the spacing free between it and the next.
    if (spacing - length < spacing / 4) spacing = length + spacing / 4;
    // (The turn at each inner point of the line.)
    const turn = (i: number) => {
        const t = Math.atan2(c[i * 2 + 1] - c[i * 2 - 1], c[i * 2] - c[i * 2 - 2]) - Math.atan2(c[i * 2 + 3] - c[i * 2 + 1], c[i * 2 + 2] - c[i * 2]);
        return Math.abs((t + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
    };
    const resample = (from: number) => {
        const out: number[] = [];
        // (The distances grow, so the segment of the anchor and the first point under the label only move forward.)
        let k = 1, first = 1;
        for (let d = from; d < total && out.length < most; d += spacing) {
            if (d - length / 2 < 0 || d + length / 2 > total) continue;
            while (k < n - 1 && seg[k] < d) k++;
            const t = seg[k] > seg[k - 1] ? (d - seg[k - 1]) / (seg[k] - seg[k - 1]) : 0;
            const x = c[k * 2 - 2] + (c[k * 2] - c[k * 2 - 2]) * t, y = c[k * 2 - 1] + (c[k * 2 + 1] - c[k * 2 - 1]) * t;
            if (x < x0 || x >= x0 + size || y < y0 || y >= y0 + size) continue;
            if (window) {
                while (first < n - 1 && seg[first] - d <= -length / 2) first++;
                const corners: [number, number][] = [];
                let sum = 0, bent = false;
                for (let i = first; i < n - 1 && seg[i] - d < length / 2 && !bent; i++) {
                    const at = seg[i] - d, a = turn(i);
                    corners.push([at, a]); sum += a;
                    while (at - corners[0][0] > window) sum -= corners.shift()![1];
                    bent = sum > maxAngle;
                }
                if (bent) continue;
            }
            out.push(d);
        }
        return out;
    };
    if (center) { spacing = Infinity; return resample(total / 2); }
    const ds = resample(continued ? spacing / 2 * ov % spacing : (length / 2 + glyph * 2) * ov % spacing);
    return ds.length || continued ? ds : resample(total / 2);
}

/** Whether the box around the line `c` reaches into the tile. */
const touchesTile = (c: number[]) => { const [minX, minY, maxX, maxY] = boxOf(c); return maxX >= 0 && minX <= EXTENT && maxY >= 0 && minY <= EXTENT; };

/**
 * The lines of the line labels (`symbol-placement: line`) of a tile in each square of `inView` (see `squaresInView`; `k`
 * squares a side), as MapLibre GL JS has them when it lays out its anchors, with the number of their square, for each label.
 * MapLibre GL JS makes each square a tile of its own and cuts the lines of each feature to it with a buffer of 1/32 of its side
 * (`sliceVectorTileLayer`). Then it joins the lines with the same text that meet end to end (`mergeLines`). A joined line
 * belongs to the first feature in the square that has a part of it, and keeps the place of that feature in the order of the
 * placement (#4583). A tile that is not cut (`k` 1) keeps its lines whole, and they are joined over the whole tile.
 */
function squareLines(labels: LabelSrc[], k: number, inView: Iterable<number>): Map<LabelSrc, [number, number[]][]> {
    const out = new Map<LabelSrc, [number, number[]][]>(), size = EXTENT / k, pad = k > 1 ? size / 32 : 0;
    const lines = labels.filter(l => l.line && !l.center), box = k > 1 ? lines.map(l => boxOf(l.line!)) : [];
    for (const sq of inView) {
        const x0 = Math.floor(sq / k) * size - pad, y0 = sq % k * size - pad, side = size + 2 * pad;
        const runs: {l: LabelSrc; c: number[]}[] = [], starts = new Map<string, typeof runs[0]>(), ends = new Map<string, typeof runs[0]>();
        lines.forEach((l, i) => {
            const [minX, minY, maxX, maxY] = box[i] ?? [];
            // (A tile that is not cut keeps the lines in its buffer: they are joined too.)
            if (k > 1 && (maxX < x0 || minX > x0 + side || maxY < y0 || minY > y0 + side)) return;
            for (const c of k > 1 ? clipLine(l.line!, x0, y0, side, k) : [l.line!]) {
                const run = {l, c};
                runs.push(run);
                if (!l.text || c.length < 4) continue;
                // (A line is joined to the line that ends where it starts and to the line that starts where it ends: the one
                // that came first keeps its place.)
                const n = c.length, from = `${l.text}|${c[0]},${c[1]}`, to = `${l.text}|${c[n - 2]},${c[n - 1]}`;
                const before = ends.get(from), after = starts.get(to);
                if (before && after && before !== after) {
                    before.c = before.c.concat(c.slice(2), after.c.slice(2));
                    ends.delete(from); starts.delete(to);
                    const an = after.c.length;
                    ends.set(`${l.text}|${after.c[an - 2]},${after.c[an - 1]}`, before);
                    run.c = after.c = [];
                } else if (before) {
                    before.c = before.c.concat(c.slice(2));
                    ends.delete(from); ends.set(to, before);
                    run.c = [];
                } else if (after) {
                    after.c = c.concat(after.c.slice(2));
                    starts.delete(to); starts.set(from, after);
                    run.c = [];
                } else { starts.set(from, run); ends.set(to, run); }
            }
        });
        for (const {l, c} of runs) if (c.length) {
            const list = out.get(l);
            if (list) list.push([sq, c]); else out.set(l, [[sq, c]]);
        }
    }
    return out;
}

/**
 * The keys of each label (see `labelKey`), for the layer and the tile that it was last placed in. (The cache holds no state
 * of a map: its key is a label of a tile, which belongs to one map.)
 */
const labelKeys = new WeakMap<LabelSrc, {layer: string; x: number; y: number; z: number; w: number; point?: string; line?: string}>();
/**
 * The key of the label `l` of the layer `layer` in the tile `id` (`Placed.key`), which stays the same from one placement
 * to the next. Text that follows its line (`line`) has no name of an icon in its key. The text of a key is made once for
 * each label: the placement of a moving map asks for it for each label in each frame (#3380).
 */
function labelKey(layer: string, l: LabelSrc, id: TileID, line: boolean): string {
    let k = labelKeys.get(l);
    if (!k || k.layer !== layer || k.x !== id.x || k.y !== id.y || k.z !== id.z || k.w !== id.w) labelKeys.set(l, k = {layer, x: id.x, y: id.y, z: id.z, w: id.w});
    const n = 2 ** id.z, q = 2 ** 22, at = () => `${Math.round((id.x + l.x / EXTENT) / n * q)},${Math.round((id.y + l.y / EXTENT) / n * q)},${id.w}`;
    return line ? k.line ??= `${layer}|${l.text}||${at()}` : k.point ??= `${layer}|${l.text}|${l.icon?.name ?? ''}|${at()}`;
}
/**
 * The labels at the anchors of the line labels of one tile layer, for one shaper (one map), with the `generation` of
 * the shaper that they were found at. `final` is false while a glyph file or an icon was missing.
 */
const alongLine = new WeakMap<LabelSrc[], {shaper: Shaper; generation: number; maxZoom: number; level?: number; inView: string; reach: number; final: boolean; out: LabelSrc[];
    /** A run that `pause` stopped: the index of the next label, and what the run had found before it. */
    next?: number; seen?: Map<string, Map<number, number[]>>; made?: number; joined?: Map<LabelSrc, [number, number[]][]>}>();
/**
 * The labels of a tile with each line label (`LabelSrc.line`) made into one label at each of its anchors. The anchors
 * need the width of the label, which is known only here: a label whose glyph file is on its way has none yet, and is
 * placed when the file has arrived (the engine places the labels again then). The result is kept until the shaper has
 * new glyphs or images. (The cache holds no state of a map: its key is the label array of a tile, which belongs to one
 * map, and the entry names its shaper.) `maxZoom` is the `maxZoom` of the map, which decides into which squares
 * MapLibre GL JS cuts an over-zoomed tile (see `squaresInView`). On the globe, `level` is the level of the tiles that
 * MapLibre GL JS shows at the zoom of the map: a tile of a lower level is cut into squares of that level, each with the
 * spacing of a tile of its own, so that `symbol-spacing` is as wide on the screen as in MapLibre GL JS. `row` is the y
 * of the tile, on the globe only (see the path of each anchor below). `unit` is the pixels on the screen of a unit of
 * the tile at the zoom of the map (`it.scale`). With `pause`, the run stops when `pause` says so, after a label, and gives
 * undefined: the next call with the same arguments goes on from there. (Shaping the line labels of a dense tile, as at
 * Cairo, takes about 100 ms on a phone, which a moving map must not spend in one frame.)
 */
export function lineLabels(labels: LabelSrc[], shaper: Shaper, icons?: IconLookup, maxZoom = 22, view?: (k: number) => number[], level?: number, row?: number, unit?: number, pause?: () => boolean): LabelSrc[] | undefined {
    if (!labels.some(l => l.line)) return labels;
    const generation = shaper.generation ?? 0;
    let done = alongLine.get(labels);
    // (The squares in view of the first line label; the same for every label of the tile. The tile cover of the globe
    // has no tiles of the level of a lifted tile, so all of its squares are taken.)
    const first = labels.find(l => l.line)!, f0 = lift(first, level), k0 = squares(first, maxZoom, f0), shown = view && k0 > 1 && f0 === 1 ? view(k0) : null, inView = shown ? shown.join() : '';
    // (A tile that is shown at a zoom below its own, as the tile cover of a pitch above about 60 degrees takes near the
    // camera, has its text that many times longer in the tile: the path of each anchor grows by the next power of 2,
    // which keeps the result in the cache while the map zooms (#2662).)
    const reach = unit ? 2 ** Math.max(0, Math.ceil(Math.log2(first.ov! / (8 * unit)) - 1e-9)) : 1;
    const same = done && done.shaper === shaper && done.generation === generation && done.maxZoom === maxZoom && done.level === level && done.inView === inView && done.reach === reach;
    if (same && done!.final && done!.next === undefined) return done!.out;
    const go = same && done!.next !== undefined ? done! : undefined, from = go?.next ?? 0;
    const out: LabelSrc[] = go?.out ?? [], seen = go?.seen ?? new Map<string, Map<number, number[]>>();
    let final = go?.final ?? true, made = go?.made ?? 0;
    const joined = go?.joined ?? squareLines(labels, k0, shown ?? Array.from({length: k0 * k0}, (_, i) => i));
    for (let n = from; n < labels.length; n++) {
        const l = labels[n];
        if (!l.line) { out.push(l); continue; }
        if (pause && n > from && pause()) { alongLine.set(labels, {shaper, generation, maxZoom, level, inView, reach, final, out, next: n, seen, made, joined}); return undefined; }
        const shaped = l.text ? shaper.shape(l.text, l.font, 1e3, l.spacing, l.lineHeight, l.size0, l.size0) : null;
        if (shaped?.wait) { final = false; continue; }
        const meta = l.icon ? icons?.(l.icon.name) : undefined;
        if (l.icon && !meta) final = false;
        // An image in the text that the map does not have yet gives the text the width of a placeholder: placed again when it arrives (#3457).
        if (shaped?.images && icons && shaped.images.some(name => !icons(name))) final = false;
        // Text that can stand in a column has the length of the column, as MapLibre GL JS takes its vertical shaping for the
        // anchors (`getAnchors`). (While the column waits for the part of vertical text or a glyph file, its label waits in
        // `placing`, and the anchors are found again when it has arrived, which changes `generation`.) Text without
        // punctuation has the glyphs of its horizontal text in the column, and its length needs no part (#4731). In text with
        // more than one line or with sections (`format`), each line is a column, and the longest one is the length (#4772):
        // `column` measures it with the vertical form of the punctuation (#4795), and `columnsLength` without punctuation.
        const column = l.keepUpright ? shaper.vertical?.(l.text, l.font, -1, l.spacing, l.lineHeight, l.size0, l.size0) : null;
        const width = column ? column.width : l.keepUpright && shaped ? columnsLength(shaped, l.spacing) : shaped?.width;
        // As in MapLibre GL JS, the wider of text and icon, scaled as text of `text-size` at zoom 18 (`sizeMax`). (A tile of a
        // lower level on the globe has `f` times as many pixels in a tile unit: see `lift`.)
        const f = lift(l, level), spacing = l.lineSpacing! / f, scale = l.tpr! / f * l.sizeMax! / EM, length = Math.max(width ?? 0, meta ? meta.width / meta.pixelRatio : 0) * scale;
        // An over-zoomed tile is cut into squares as in MapLibre GL JS: `k` a side, each with the over-scaling `ov / k`.
        // (A `line-center` label has one anchor on the whole line of the tile, as in MapLibre GL JS: no squares.)
        // (The lines of a `line` label in each square: see `squareLines`. The squares of every label of the tile are the same.)
        const center = !!l.center, ov = l.ov! * f, k = center ? 1 : k0, size = EXTENT / k;
        // (A `line-center` label whose line does not reach into the tile has no anchor.)
        if (center && !touchesTile(l.line)) continue;
        for (const [sq, c] of center ? [[0, l.line] as [number, number[]]] : joined.get(l) ?? []) {
            const x0 = Math.floor(sq / k) * size, y0 = sq % k * size;
            // As in MapLibre GL JS, the same text is not repeated within half of `symbol-spacing` in the square (looked up in a grid of that size).
            // (MapLibre GL JS does not test `line-center` labels in this way.)
            const repeat = Math.max(1, spacing / 2), tk = center ? '' : l.text && l.text + '\0' + sq, cells = tk ? seen.get(tk) ?? new Map<number, number[]>() : null;
            if (cells) seen.set(tk, cells);
            for (const part of center ? [c] : clipLine(c, x0, y0, size, k)) {
                if (made >= MAX_LINE_ANCHORS) break;
                const ds = anchorDistances(part, spacing, length, EM * scale, ov / k, l.text ? 0.6 * EM * scale : 0, l.maxAngle * Math.PI / 180, MAX_LINE_ANCHORS - made, x0, y0, size, center);
                if (!ds.length) continue;
                // The path of each anchor has the length of its text in the tile, with 8 tile units a pixel (`window`, times
                // `reach`). On the globe a tile unit is shorter on the sphere by the cosine of its latitude, so text near a pole
                // needs more of the line than that (#2508). The path grows by 1 / cos of the latitude of the part nearest a pole,
                // which is enough for any center of the map.
                // Text with a `text-anchor` left or right has its whole length on one side of the anchor. Text that faces the screen
                // follows the whole line, as in MapLibre GL JS: on a tilted map its length covers many times as much of the ground
                // (#5676). Its labels share the line, and each frame takes the stretch that it needs (see `stretchOf`).
                let win = l.window! && (l.flat ? l.window! * reach * (side(l.anchor, 1, false) ? 2 : 1) : Infinity);
                if (row !== undefined && win) {
                    let far = 0;
                    for (let i = 1; i < part.length; i += 2) far = Math.max(far, Math.abs(1 - 2 * (row + part[i] / EXTENT) / 2 ** l.tz!));
                    win *= Math.cosh(Math.PI * far);
                }
                const found = lineAnchors(part, win, ds, center ? l.ov : k);
                for (const a of found) {
                    if (cells) {
                        const cx = Math.floor(a[0] / repeat), cy = Math.floor(a[1] / repeat);
                        let close = false;
                        for (let i = -1; i <= 1 && !close; i++) for (let j = -1; j <= 1 && !close; j++) {
                            const near = cells.get((cx + i) * 65536 + cy + j);
                            if (near) for (let m = 0; m < near.length && !close; m += 2) close = Math.hypot(near[m] - a[0], near[m + 1] - a[1]) < repeat;
                        }
                        if (close) continue;
                        const key = cx * 65536 + cy, list = cells.get(key);
                        if (list) list.push(a[0], a[1]); else cells.set(key, [a[0], a[1]]);
                    }
                    const one = labelShape(l);
                    one.x = a[0]; one.y = a[1]; one.angle = a[2]; one.len = a[3]; one.line = undefined; one.globePath = undefined;
                    if (a.length > 4) { one.pathIndex = a[4]; one.path = found.line ?? a.slice(5); }
                    if (found.line) one.spot = [a[5], a[6]];
                    out.push(one);
                    made++;
                }
            }
        }
    }
    // MapLibre GL JS places each square as a tile of its own, in the order of the squares, and the features in each (#4583):
    // the labels go in that order, and not feature by feature over all squares. (The sort keeps the order in a square.)
    if (k0 > 1) {
        const sq = (l: LabelSrc) => Math.min(k0 - 1, Math.max(0, Math.floor(l.x * k0 / EXTENT))) * k0 + Math.min(k0 - 1, Math.max(0, Math.floor(l.y * k0 / EXTENT)));
        out.sort((a, b) => sq(a) - sq(b));
    }
    alongLine.set(labels, {shaper, generation, maxZoom, level, inView, reach, final, out});
    return out;
}

/**
 * Whether the boxes of a point label whose anchor is `ox` and `oy` pixels outside the grown view cannot reach into it (#1047):
 * its text by `LabelSrc.reach` at `size` (in pixels) with `pad` (`text-padding`), and its icon (`meta`; `k`, the perspective
 * ratio). With `shaped`, the reach of the text is found first and kept with the label.
 */
function outOfReach(l: LabelSrc, ox: number, oy: number, size: number, pad: number, north: number, meta: SpriteIcon | undefined, k: number, gen?: number, shaped?: Shaped, vshaped?: Shaped | null): boolean {
    if (shaped) {
        // (In ems, across and down: the offsets, the baseline shift, and the whole text, which is the most that a box can reach
        // on one side of the anchor.)
        let e = Math.abs(l.offset[0]) + Math.abs(l.offset[1]) + (l.radial > 0 ? l.radial : 0) + 7 / 24;
        for (const o of l.varOffset ?? []) if (typeof o !== 'string') e = Math.max(e, Math.abs(o[0]) + Math.abs(o[1]) + 7 / 24);
        l.reach = [e + Math.max(shaped.width, vshaped?.width ?? 0, 0) / EM, e + Math.max(shaped.height, vshaped?.height ?? 0) / EM, gen];
    }
    // (Indexed reads and loops: this runs for each label near the view in each frame of a moving map, #3380.)
    const ic = meta && l.icon, x = l.reach![0], y = l.reach![1], t = l.rotate || !l.upright && north;
    let px = 2 * pad;
    if (ic) {
        let e = 0, most = -Infinity;
        for (let i = 0; i < ic.offset.length; i++) e += Math.abs(ic.offset[i]);
        for (let i = 0; i < ic.fitPad.length; i++) e += Math.abs(ic.fitPad[i]);
        for (let i = 0; i < ic.padding.length; i++) most = Math.max(most, ic.padding[i]);
        px += k * (Math.max(ic.size, ic.size1) * ((meta.width + meta.height) / meta.pixelRatio + e) + most);
    }
    return ox > (t ? x + y : x) * size + px || oy > (t ? x + y : y) * size + px;
}

/**
 * The size in pixels that stands for a `text-size` of 0. As in MapLibre GL JS, such text is placed and nothing of it is drawn: its
 * box is `text-padding` around the anchor, which keeps the label where `icon-optional` allows it without its icon, and
 * takes that space (#5716). It is above 0 because the box can have the size of another zoom (see `K` in `placing`), and so small
 * that `units` cuts nothing off the padding for it.
 */
const NO_SIZE = 1e-10;
const PAUSE_EVERY = 4;
/** How far past the level of its `minzoom` a moving camera zooms before a symbol layer shows (see `low` of `placing`; #3057). */
const MINZOOM_WAIT = 0.25;
/** Whether the symbol layer `L` waits at `zoom` while the camera moves, with `low` of `placing`. */
export const waits = (L: CompiledLayer, zoom: number, low?: number) => {
    const level = Math.floor(L.minzoom);
    return low !== undefined && low < level && zoom < level + MINZOOM_WAIT;
};

/**
 * The label that `placing` places now, for the helpers of its icon below (`iconAt`, `laidOut`, `groundBox`, `fittedBox`,
 * `screenBox`, `turnTo`). One object for each run of `placing`, whose fields change from label to label. (The helpers were closures
 * in the loop of the labels, which made a context and up to nine functions for each label in each frame of a moving map, #3380.)
 */
class IconInput {
    constructor(readonly tr: Transform, readonly north: number) {}
    it!: RenderItem<unknown>;
    l!: LabelSrc;
    meta!: SpriteIcon;
    /**
     * The anchor on the screen, the offset of `icon-translate`, and the distance of the anchor from the camera. For an icon
     * that `icon-translate` moves on a tilted map, `depth` is that of its translated anchor `q` in the tile.
     */
    ax = 0; ay = 0; move = NO_MOVE; depth = 0; q: [number, number] | null = null;
    /** See `liftOf`. */
    lift: number | undefined = undefined;
    /** The size of the icon, and the `icon-size` of the style alone, which `icon-text-fit-padding` does not follow (see `iconAt`). */
    isize = 0; sz = 1;
    /** The label has the anchors of `text-variable-anchor` (or `text-variable-anchor-offset`): see `iconAt`. */
    centered = false;
    /** `icon-padding` for a box on the ground (see `padBy`). */
    gpad: number | readonly number[] | undefined = undefined;
    /** The pixels of a tile unit at the size of the layout (see `Cut`). */
    unit = 0;
    /** The place of the icon in the last collision box of `screenBox`. */
    spot!: IconSpot;
}
/** Where the icon of a label goes and its size (see `iconAt`). `k` is that of `PlacedIcon`, for `Grows.fit` only. */
interface IconSpot { ix: number; iy: number; iw: number; ih: number; gx?: number[]; gy?: number[]; k?: number }

/** The anchors of a label that has no `text-variable-anchor`, and the boxes of text along a line that takes no space. Never written. */
const NO_ANCHORS: readonly string[] = [], NO_CIRCLES: readonly Circle[] = [];
/**
 * How far text that is `size` pixels wide (or high, with `y`) moves from its anchor `a` (a value of `text-anchor`) so
 * that that part of it is on the point, `r` pixels farther.
 */
const away = (a: string, size: number, r: number, y: boolean) => a.includes(y ? 'top' : 'left') ? size / 2 + r : a.includes(y ? 'bottom' : 'right') ? -size / 2 - r : 0;
/** `r` in the direction of the anchor `a` across (or down, with `y`). */
const side = (a: string, r: number, y: boolean) => a.includes(y ? 'top' : 'left') ? r : a.includes(y ? 'bottom' : 'right') ? -r : 0;
/**
 * The offset in ems that `text-radial-offset` (`r`) gives to text with the fixed `text-anchor` `a`, at a point and along a line, in
 * place of `text-offset`: as at an anchor of `text-variable-anchor`, also with the 7/24 em of the baseline at a top or bottom
 * anchor (`evaluateVariableOffset` in MapLibre GL JS, #2699, #5583).
 */
export const radialOffset = (a: string, r: number): [number, number] => { r = rx_(a, Math.max(0, r)); return [side(a, r, false), side(a, r, true) - side(a, 7 / 24, true)]; };
/**
 * Adds the candidates of `text-variable-anchor` (or `text-variable-anchor-offset`) of the label `l`, for text of `w` by
 * `h` pixels at `size`, to `anchors` and to `cand` (x, y pairs) after the first `n`, and returns their number then.
 * Each has its own offset: given with the anchor, pushed out from the point by the radial offset, or `text-offset`
 * turned to point away from the anchor.
 */
function variableAnchors(l: LabelSrc, anchors: string[], cand: number[], n: number, w: number, h: number, pad: number, size: number): number {
    // (As in MapLibre GL JS, the shift is half of the box around the text turned by `text-rotate` (#5537).)
    const c = Math.abs(Math.cos(l.rotate)), s = Math.abs(Math.sin(l.rotate)), across = w * c + h * s;
    h = w * s + h * c; w = across; pad *= c + s;
    if (l.varOffset?.length) {
        for (let i = 0; i + 1 < l.varOffset.length; i += 2) { const o = l.varOffset[i + 1] as [number, number]; n = addAnchor(anchors, cand, n, l.varOffset[i] as string, o[0], o[1], w, h, pad, size); }
    } else for (const a of l.varAnchor!) {
        // (As in MapLibre GL JS, a `text-radial-offset` that is set, also 0, replaces `text-offset`: an unset one is NaN.)
        if (l.radial === l.radial) { const r = rx_(a, Math.max(0, l.radial)); n = addAnchor(anchors, cand, n, a, side(a, r, false), side(a, r, true), w, h, pad, size); }
        else n = addAnchor(anchors, cand, n, a, side(a, Math.abs(l.offset[0]), false), side(a, Math.abs(l.offset[1]), true), w, h, pad, size);
    }
    return n;
}
/**
 * One candidate of `variableAnchors`. As in MapLibre GL JS (`calculateVariableLayoutShift`), the shift away from the anchor
 * is half of the padded box, so the text stands `text-padding` farther from the anchor (#1779). MapLibre GL JS also
 * moves text at a top or bottom anchor 7/24 em towards the point (`baselineOffset`), to allow for the space above the letters.
 */
function addAnchor(anchors: string[], cand: number[], n: number, a: string, ox: number, oy: number, w: number, h: number, pad: number, size: number): number {
    const near = a.includes('top') ? -7 / 24 : a.includes('bottom') ? 7 / 24 : 0;
    anchors.push(a);
    cand[n * 2] = away(a, w, pad, false) + ox * size; cand[n * 2 + 1] = away(a, h, pad, true) + (oy + near) * size;
    return n + 1;
}
/** Turns the first `n` pairs of `a` by the angle `by`. */
function turnAll(a: number[], n: number, by: number) {
    const c = Math.cos(by), sn = Math.sin(by);
    for (let i = 0; i < n * 2; i += 2) { const x = a[i], y = a[i + 1]; a[i] = x * c - y * sn; a[i + 1] = x * sn + y * c; }
}
/** Whether a box of `boxes` hits a box of `grid`. */
const hitsAny = (grid: CollisionGrid, boxes: readonly number[][], cooperative: boolean) => {
    for (let i = 0; i < boxes.length; i++) if (grid.hitsBox(boxes[i], cooperative)) return true;
    return false;
};

/**
 * Where a label of the lowest layer of a unit was placed (see `inUnits`), for the same label in the other layers of the unit: `i` is
 * the candidate of the text (-1 for text that follows its line, and for no text), and `boxes` and `icon` are the boxes of the text
 * and of the icon that were placed.
 */
interface Twin { i: number; boxes: Placed['boxes']; icon: Box | null }
/** The labels of a tile that are placed one after another, with the same labels of the lowest layer of the unit (`of`). */
interface Run { it: RenderItem<{labels: Record<string, LabelSrc[]>; icons?: Record<string, unknown>; z?: number; cut?: true}>; labels: LabelSrc[]; no: number; of?: (LabelSrc | undefined)[] }
/** For the labels of a layer of a unit in one tile: the labels `all` that they were compared with, and the result (see `sameLabels`). */
const samePlaces = new WeakMap<LabelSrc[], {all: LabelSrc[]; of: Run['of']}>();
/**
 * For each label of `list`, the same label (the feature and its point) in `all`, the list of the lowest layer of the unit. The two
 * lists differ where the paint puts icons of one layer only into the buffers of the tile (see `batchedLayer`), and for one placement
 * where a glyph file arrives between the two layers. The result is kept, so that a placement of a moving map does not compare again.
 */
function sameLabels(all: LabelSrc[], list: LabelSrc[]): Run['of'] {
    const known = samePlaces.get(list);
    if (known?.all === all) return known.of;
    let of: Run['of'] = all;
    if (all.length !== list.length || all.some((l, i) => l.at !== list[i].at || l.x !== list[i].x || l.y !== list[i].y)) {
        const left = new Map<string, LabelSrc[]>(), key = (l: LabelSrc) => l.at + ' ' + l.x + ' ' + l.y;
        // (Two labels of one feature can have the same point: they keep their order.)
        for (const l of [...all].reverse()) { const same = left.get(key(l)); if (same) same.push(l); else left.set(key(l), [l]); }
        of = list.map(l => left.get(key(l))?.pop());
    }
    samePlaces.set(list, {all, of});
    return of;
}
/** A run for each label of `runs`, for a sort of the labels over all tiles. */
const single = (runs: Run[]) => runs.flatMap(r => r.labels.map((l, i): Run => ({it: r.it, labels: [l], no: r.no, of: r.of && [r.of[i]]})));
/**
 * The symbol layers in the order of their placement, from the top down, each with the layer whose labels it repeats. As in MapLibre
 * GL JS, which has one bucket for the layers with the same source, filter, zoom range and layout, such layers are one unit: the
 * lowest of them is placed in its turn, and the others draw the same labels at the same places, each with its own `*-translate`,
 * and take no more space (#5638, #5654).
 */
function inUnits(layers: CompiledLayer[]): [CompiledLayer, CompiledLayer?][] {
    const units = new Map<string, CompiledLayer[]>();
    for (const L of layers) if (L.type === 'symbol') { const u = units.get(L.group!); if (u) u.push(L); else units.set(L.group!, [L]); }
    return layers.flatMap(L => { const u = L.type === 'symbol' ? units.get(L.group!)! : []; return u[0] === L ? [u] : []; }).reverse().flatMap(u => u.map((L, i): [CompiledLayer, CompiledLayer?] => i ? [L, u[0]] : [L]));
}

/**
 * Where the icon of the label of `S` goes and its size, for text of `w` by `h` pixels centered at (tx, ty), with the size
 * `isize` of the icon. With `out`, the result of an earlier call for the same icon, the new one is written into it. (`w` and `h` are the size of the text, and `isize` of the icon; on the ground both have their size there.)
 */
function iconAt(S: IconInput, fit: string, tx: number, ty: number, w: number, h: number, isize: number, out?: IconSpot): IconSpot {
    const ic = S.l.icon!, meta = S.meta, ax = S.ax, ay = S.ay;
    let iw = meta.width / meta.pixelRatio * isize, ih = meta.height / meta.pixelRatio * isize;
    // The anchor names the part of the icon that sits on the point.
    let ix = ax + ic.offset[0] * isize + away(ic.anchor, iw, 0, false);
    let iy = ay + ic.offset[1] * isize + away(ic.anchor, ih, 0, true);
    let gx: number[] | undefined, gy: number[] | undefined;
    const c = meta.content;
    // (At an `icon-size` of 0 the icon has no size to fit, and its text shows without it: #5769.)
    if (isize && (fit !== 'none' || c && ic.fit !== 'none')) {
        // Stretch the icon around the text, e.g. a road shield around its number. Only the image's
        // stretch ranges grow; its content box ends up around the padded text. As in MapLibre, the
        // icon's own anchor is not used: an axis that is not fitted has the size of the icon, centered on the text. The
        // content box fills that size too, and the size and place of the icon where there is no text (#5540).
        const unit = isize / meta.pixelRatio;
        // (The icon is fitted to its text at any `icon-size` above 0, also from 0.01 to 0.03, where MapLibre GL JS
        // draws almost none: #5769.)
        // (A negative `icon-text-fit-padding` that is larger than the text gives `cw` and `ch` below 0, and an image
        // without `stretchX` and `stretchY` gets no length from `fitAxis`: it is not drawn. MapLibre GL JS does not bound
        // the box in `fitIconToText` and draws it mirrored. Here a box with no room holds no icon: #5779.)
        // The box the content must fill, from the point of the layout: the anchor, or the center of the text for
        // `text-variable-anchor`, which MapLibre GL JS lays out at the center.
        const bx = S.centered ? tx : ax, by = S.centered ? ty : ay;
        let left = ix - bx - iw / 2, top = iy - by - ih / 2, cw = iw, ch = ih;
        if (fit !== 'none') {
            const q = ic.fitPad, pt = q[0] * isize / S.sz, pr = q[1] * isize / S.sz, pb = q[2] * isize / S.sz, pl = q[3] * isize / S.sz;
            left = tx - bx + ic.offset[0] * isize - (fit === 'height' ? iw / 2 : w / 2 + pl);
            top = ty - by + ic.offset[1] * isize - (fit === 'width' ? ih / 2 : h / 2 + pt);
            if (fit !== 'height') cw = w + pl + pr;
            if (fit !== 'width') ch = h + pt + pb;
        }
        if (c) {
            // Sprites can ask for the content box to keep its shape, or to grow only.
            const ratio = (c[2] - c[0]) / (c[3] - c[1]), fw = meta.textFitWidth, fh = meta.textFitHeight;
            if (fh === 'proportional') {
                if (fw === 'proportional' || (fw === 'stretchOnly' && cw / ch < ratio)) { const n = Math.ceil(ch * ratio); left *= n / cw; cw = n; }
            } else if (fw === 'proportional' && fh === 'stretchOnly' && ratio !== 0 && cw / ch > ratio) { const n = Math.ceil(cw / ratio); top *= n / ch; ch = n; }
        }
        // (A content box that is longer than the fitted box grows about the point of the layout.)
        const [x0, y0, x1, y1] = c ?? [0, 0, meta.width, meta.height], f = fitAxis(meta.width, meta.stretchX, x0, x1, cw, unit, out?.gx), g = fitAxis(meta.height, meta.stretchY, y0, y1, ch, unit, out?.gy);
        iw = f.len; ix = bx + left * f.scale - f.off + iw / 2; gx = f.cuts;
        ih = g.len; iy = by + top * g.scale - g.off + ih / 2; gy = g.cuts;
    }
    ix += S.move[0]; iy += S.move[1];
    if (!out) return {ix, iy, iw, ih, gx, gy};
    out.ix = ix; out.iy = iy; out.iw = iw; out.ih = ih; out.gx = gx; out.gy = gy;
    return out;
}
/**
 * `iconAt` for an icon with the size of `S` that is fitted to text of `w` by `h` pixels whose center in the layout is (cx, cy) from the
 * anchor, in axes that are turned back by `back` from those of the icon. As in MapLibre GL JS, the icon has its place from the layout,
 * before `text-rotate` or a map turns the text, and `turnTo` turns that place with the icon (#5639, #5649, #5778).
 */
function laidOut(S: IconInput, fit: string, back: number, cx: number, cy: number, w: number, h: number, out?: IconSpot): IconSpot {
    const c = Math.cos(back), s = Math.sin(back);
    return iconAt(S, fit, S.ax + cx * c + cy * s, S.ay + cy * c - cx * s, w, h, S.isize, out);
}
/**
 * The collision box of an icon that is fitted to text on the screen (see `laidOut`), at (sx, sy) from the anchor, the shift to an anchor
 * of a list. As in MapLibre GL JS it turns by `icon-rotate` and, by `turn`, with the map when the text does, whatever the icon does. The
 * columns of vertical text (`up`) are fitted before they turn a quarter clockwise, and the icon turns with them. `k`: the pixels of a tile unit (see `Cut`).
 */
function screenBox(S: IconInput, fit: string, up: boolean, cx: number, cy: number, sx: number, sy: number, w: number, h: number, turn: number, pad: number | readonly number[], k: number): Box {
    const q = up ? Math.PI / 2 : 0, f = S.spot = laidOut(S, fit, q, cx, cy, up ? h : w, up ? w : h), a = S.l.icon!.rotate * Math.PI / 180 + q + turn, c = Math.cos(a), s = Math.sin(a);
    const X = S.ax + S.move[0], Y = S.ay + S.move[1], x = f.ix - X, y = f.iy - Y;
    return boxAround(X + sx + x * c - y * s, Y + sy + x * s + y * c, f.iw, f.ih, a, pad, turn, undefined, [X + sx, Y + sy, k]);
}
/**
 * The box on the ground of an icon of `bw` by `bh` pixels on the ground whose center is (`dx`, `dy`) from the anchor
 * before `icon-rotate`. As in MapLibre GL JS, `icon-padding` is added on the ground (times `flatSize`), the box turns
 * by `icon-rotate` and goes through the ground at the anchor, and it turns with the map when `text-rotation-alignment`
 * is `map`. (`k`: the factor of the padding; `sx` and `sy`: the shift to an anchor of a list, which `icon-rotate` does not turn.)
 */
function groundBox(S: IconInput, bw: number, bh: number, dx: number, dy: number, k = 1, sx = 0, sy = 0): Box {
    const l = S.l, [pt, pr, pb, pl] = padBy(S.gpad!, k) as number[], rot = l.icon!.rotate * Math.PI / 180, c = Math.cos(rot), sn = Math.sin(rot);
    const w0 = bw + pl + pr, h0 = bh + pt + pb;
    const ox = dx * c - dy * sn + ((pr - pl) * c - (pb - pt) * sn) / 2, oy = dx * sn + dy * c + ((pr - pl) * sn + (pb - pt) * c) / 2;
    const [f, px, py] = frameAt(frameOf(S, l.upright ? -S.north : 0), ox + sx, oy + sy);
    // (The sides are cut to whole tile units from the anchor, or from an anchor of `text-variable-anchor`: see `Cut`.)
    const cut: Cut = [ox, oy, S.unit * flatSize(S.tr, S.depth, S.l) * k];
    return quadBox(f, S.ax + S.move[0] + px, S.ay + S.move[1] + py, w0 * Math.abs(c) + h0 * Math.abs(sn), w0 * Math.abs(sn) + h0 * Math.abs(c), 0, cut);
}
/**
 * An icon that `icon-text-fit` stretches around text on the ground has its box on the ground too, around the text of
 * `fw` by `fh` pixels on the ground at (dx, dy) from the anchor (#2505): its size, its offset and
 * `icon-text-fit-padding` are taken on the ground. At an anchor of a list, the box and its shift have no `flatSize`, as those of
 * the text (see `boxFrame`), and (dx, dy) is that shift, in axes that `text-rotate` turned back.
 */
function fittedBox(S: IconInput, fit: string, persp: number, dx: number, dy: number, fw: number, fh: number): Box {
    const g = flatSize(S.tr, S.depth, S.l), list = S.centered, k = list ? 1 / g : 1, c = Math.cos(S.l.rotate) * k, s = Math.sin(S.l.rotate) * k;
    const f = iconAt(S, fit, list ? S.ax : S.ax + dx, list ? S.ay : S.ay + dy, fw * k, fh * k, S.isize * g * k / persp), x = f.ix - S.move[0] - S.ax, y = f.iy - S.move[1] - S.ay;
    return list ? groundBox(S, f.iw, f.ih, x, y, k, dx * c - dy * s, dx * s + dy * c) : groundBox(S, f.iw, f.ih, x, y);
}
/** The frame on the ground (see `groundFrame`) of the icon of `S` turned to `angle`: at its translated anchor `S.q` when it has one. */
function frameOf(S: IconInput, angle: number): number[] {
    const l = S.l, q = S.q;
    return q ? groundFrame(S.tr, S.it, q[0], q[1], S.ax + S.move[0], S.ay + S.move[1], angle, S.lift) : groundFrame(S.tr, S.it, l.x, l.y, S.ax, S.ay, angle, S.lift);
}
/**
 * The icon of `S` at (ix, iy) of `iw` by `ih` pixels (from `iconAt`) turned to `ang` on the screen, which is `ga` from the
 * x axis of the tile on the ground: its center, its size and its angle on the screen, and on the ground its frame.
 */
function turnTo(S: IconInput, ang: number, ga: number, ix: number, iy: number, iw: number, ih: number, iflat: boolean) {
    const tr = S.tr, it = S.it, l = S.l, ax = S.ax, ay = S.ay, move = S.move;
    let bx = ix, by = iy, bw = iw, bh = ih, iframe: number[] | undefined, merc: number[] | undefined;
    // As in MapLibre GL JS, `icon-offset` and the shift of `icon-anchor` belong to the picture: they turn
    // with it (`icon-rotate`, the line, the map) and, on the ground, go through the ground with it.
    // (`icon-translate` is already on the screen.)
    // (Here `icon-offset` moves an icon once, at a point and along a line. For an icon that turns with a line, MapLibre GL JS
    // takes it as the line offset too (`placeGlyphsAlongLine`, scaled like that of text by the size over 24), and moves
    // the icon by 1/24 of the offset once more, along and across the line: #5768.)
    const ox = ix - move[0] - ax, oy = iy - move[1] - ay;
    let a = Math.cos(ang), b = Math.sin(ang), c = -b, d = a;
    if (iflat) {
        // (On the globe the frame is the one at the center of the icon: see `frameAt`. The icon is drawn
        // between its corners, which `groundCorners` projects in each frame from `merc`.)
        const [g, px, py] = frameAt(frameOf(S, ga), ox, oy);
        if (tr.globeness) {
            // (The anchor is the one that `icon-translate` moved, `S.q`, as in MapLibre GL JS: #4653.)
            merc = mercOf(tr, it, S.q ? S.q[0] : l.x, S.q ? S.q[1] : l.y, ga, ox, oy);
        }
        iframe = [a, b, c, d] = g;
        ang = Math.atan2(b, a); bw = iw * Math.hypot(a, b); bh = ih * Math.hypot(c, d);
        bx = ix - ox + px; by = iy - oy + py;
    } else { bx = ix + ox * (a - 1) + oy * c; by = iy + ox * b + oy * (d - 1); }
    return {bx, by, bw, bh, ang, iframe, merc};
}
/** Whether a `*-translate` (its value) moves a label: see `translateAt`, which gives no offset where this is false. */
const translates = (t: unknown) => Array.isArray(t) && !!(t[0] || t[1]);

/** Places the labels in one piece: see `placing`, which takes the same arguments. */
export function placeLabels(...args: Parameters<typeof placing>): Placed[] {
    const run = placing(...args);
    let step;
    while (!(step = run.next()).done);
    return step.value;
}

/**
 * Places the labels of `items` in the order of the layers and returns them, as `placeLabels`. With `pause`, the placement
 * stops where `pause` returns true (it is asked between tiles and every few labels) and goes on at the next `next()`, as
 * `PauseablePlacement` of MapLibre GL JS does: a placement during a movement of the camera is spread over several frames
 * (#2982). The arguments, `tr` included, must not change until it ends.
 */
export function* placing(
    tr: Transform, items: RenderItem<{labels: Record<string, LabelSrc[]>; icons?: Record<string, unknown>; z?: number; cut?: true}>[], layers: CompiledLayer[], shaper: Shaper, shared: CollisionGrid,
    icons?: IconLookup,
    /**
     * Called when the placement comes to a symbol layer, for what takes space in `grid` with that layer and is not placed here. The
     * function that it returns is called before each label with its tile, and at the end of the layer without arguments: it
     * gives their space to all that comes before that label (#5719).
     */
    before?: (layer: CompiledLayer, grid: CollisionGrid) => ((it?: RenderItem<any>, l?: LabelSrc) => void) | undefined,
    /** The anchor of `text-variable-anchor` that a label (by its key) had in the previous placement, if it was shown. */
    prev?: (key: string) => string | undefined,
    /** The labels of each source collide only with labels of the same source (`crossSourceCollisions: false` of the compat entry): `shared` is not used. */
    bySource?: boolean,
    /** Whether the placement stops here for now: see above. */
    pause?: () => boolean,
    /**
     * While the camera moves, the lowest zoom of the camera since it was last at rest. A symbol layer whose `minzoom`, rounded
     * down to its level, is above it waits until the zoom passes that level by MINZOOM_WAIT or the camera stops (#3057). MapLibre
     * GL JS shows such a layer only with the tiles of that level, which come a moment after the zoom reaches it, and not with
     * the labels of the tiles of the level before, which are still crowded at that zoom. (A layer with `minzoom` 15.5 is in
     * the tiles of level 15, so it shows at 15.5, as in MapLibre GL JS.)
     */
    low?: number,
    /** For `showCollisionBoxes` of the compat entry (#3075): the boxes that a collision rejected (see `Rejected`). */
    rejected?: Rejected[],
): Generator<void, Placed[]> {
    const out: Placed[] = [], seen = new SameText(), far = tr.depthRange()[1];
    // (`pause` is asked every PAUSE_EVERY labels, and not after each: a call of the clock costs less than a label, but not
    // nothing. A label whose text is not shaped yet takes much longer than one whose text is.)
    let count = 0;
    // The tiles are placed in the order of MapLibre GL JS: the deepest level first, then by world copy, x and y. Where
    // the labels of two tiles collide, the same one wins (#2511). (The tiles of the view come nearest first.)
    items = [...items].sort(tileOrder);
    let itemNo = 0;
    const cover = new Map<number, TileID[]>(), keys = new Map<string, number>();
    /** The key of a label: features with the same text at the same position keep separate keys, in their order in the tile. */
    const ownKey = (key: string) => { const same = keys.get(key) ?? 0; keys.set(key, same + 1); return same ? key + '#' + same : key; };
    // (For the lowest layer of a unit of several layers: the labels of each tile, and where those that show were placed. The
    // copies of the world share the labels of a tile, so each item has its own places.)
    let lists = new Map<unknown, {all: LabelSrc[]; twins: Map<LabelSrc, Twin>}>();
    // As in MapLibre GL JS, a box is placed when it reaches into the view grown by `margin` on each side. A point label
    // whose anchor is up to `band` further out is tried too, because its text or icon can reach into the view (#1047).
    const margin = 100, band = 200;
    const inView = (b: Box) => b[2] >= -margin && b[0] < tr.width + margin && b[3] >= -margin && b[1] < tr.height + margin;
    const north = -tr.turn * Math.PI / 180; // the angle on the screen of the direction that is up on the map (with the roll)
    // (The lists and the objects that the placement of each label writes into, and keeps for the next label of this run: see
    // the loop of the labels below.)
    const S = new IconInput(tr, north), lines = new LineLists(), pt: [number, number, number] = [0, 0, 0], tbox: Box = [0, 0, 0, 0], tcut: [number, number, number] = [0, 0, 0], icut: [number, number, number] = [0, 0, 0];
    const cand: number[] = [], gcand: number[] = [], tries: number[] = [];
    const grids = new Map<string | undefined, CollisionGrid>(), none = new CollisionGrid(); // (`none`: for the symbols that take no space.)
    const units = inUnits(layers), leads = new Set(units.map(u => u[1]));
    for (const [L, lead] of units) {
        if (!L.visible || tr.zoom < L.minzoom || tr.zoom >= L.maxzoom) continue;
        // (With `bySource`, each source has its own grid, as each has its own collision group in MapLibre GL JS.)
        let grid = shared;
        if (bySource && !(grid = grids.get(L.source)!)) grids.set(L.source, grid = new CollisionGrid());
        // (The translates are paint properties: their values are the ones at the zoom of the map, not of the tile.)
        const tt = [L.p.translate.eval(tr.zoom), L.p.translateAnchor.eval(tr.zoom)], itt = [L.p.iconTranslate.eval(tr.zoom), L.p.iconTranslateAnchor.eval(tr.zoom)];
        const moved = [...tt[0] as number[], ...itt[0] as number[]].some(v => v); // (see `outOfReach`)
        const paired = leads.has(L);
        if (!lead) lists = new Map();
        const textMoves = translates(tt[0]), iconMoves = translates(itt[0]);
        // (`text-rotation-alignment: viewport-glyph` keeps each glyph upright on the screen while the glyphs follow a line, as
        // in MapLibre GL JS (#2716).)
        const glyphsUp = L.p.textAlign.eval(tr.zoom) === 'viewport-glyph';
        // (The icons of the layer that the tiles have in buffers are drawn and keep their space while its labels wait. The other layers of
        // a unit can have icons in buffers that the lowest has among its labels, so each of them keeps its space then.)
        const wait = waits(L, tr.zoom, low);
        const room = !lead || wait ? before?.(L, grid) : undefined;
        if (wait) { room?.(); continue; }
        // The same text is a duplicate only in its own layer (the same feature from two tiles, or a road name that
        // repeats). Two layers can show the same text at one point, as in MapLibre.
        seen.clear();
        const first = out.length;
        // (For `rejected`: a box of the tile `tile`, after the label of that tile that was placed last.)
        const reject = (b: ArrayLike<number>, kind: number, tile: TileID, icon?: boolean) => {
            let i = out.length;
            while (--i >= first && out[i].tile !== tile);
            rejected!.push({box: [b[0], b[1], b[2], b[3]], kind, icon, layer: L.id, tile, after: i >= first ? out[i].key : undefined});
        };
        // The labels of a layer with `symbol-sort-key` are placed in the order of the key over all tiles, as in MapLibre:
        // a label does not win only because its tile comes first.
        let runs: Run[] = [];
        /** The tiles with a text of this layer (see `unseen`). */
        const lettered = new Set<unknown>();
        for (const it of items) {
            const labels = it.tile.labels?.[L.id]; itemNo++;
            if (labels && pause?.()) yield;
            if (!labels) continue;
            // (The line labels of a tile are shaped in slices too: see `pause` of `lineLabels`.)
            let along: LabelSrc[] | undefined;
            while (!(along = lineLabels(labels, shaper, icons, tr.maxZoom, k => squaresInView(tr, it.id, k, cover), tr.globeness ? Math.floor(tr.zoom) : undefined, tr.globeness ? it.id.y : undefined, it.scale, pause))) yield;
            // (A tile that was built before the lowest layer was added has no labels of it: the next layer of the unit is placed in
            // its turn there. Where all icons of the lowest layer are in buffers, it has no labels either.)
            const of = lead && (lists.get(it)?.all ?? (it.tile.icons?.[lead.id] ? [] : undefined));
            if (!of && (lead || paired)) lists.set(it, {all: along, twins: new Map()});
            runs.push({it, labels: along, no: itemNo, of: of && sameLabels(of, along)});
            if (along.some(l => l.text)) lettered.add(it);
        }
        if (runs.length > 1 && (L.p.sortKey.dd || L.p.sortKey.eval(tr.zoom) !== 0)) {
            runs = single(runs).sort((a, b) => a.labels[0].key! - b.labels[0].key!); // (the sort keeps the order of equal keys)
        }
        // `symbol-z-order`, as in MapLibre GL JS, within each tile and by the y of the anchor in the tile, turned with the
        // map: with `viewport-y`, the symbols are placed from the bottom of the screen up, so the lowest wins a collision.
        // With `viewport-y`, and with `auto` when `symbol-sort-key` is the same for all features, symbols that may overlap
        // are drawn from the top of the screen down, so a lower symbol covers a higher one (the same order as the icons
        // that the tiles have in buffers: see `indexIcons` in `gl.ts`).
        const zOrder = L.p.zOrder.eval(tr.zoom);
        const placeByY = zOrder === 'viewport-y';
        const drawByY = (placeByY || zOrder === 'auto' && !L.p.sortKey.dd)
            && runs.some(r => r.labels.some(l => l.overlap || l.ignore || l.icon?.overlap || l.icon?.ignore));
        // (For each label: the number of its tile, its turned y, its feature and its index in the tile. At an equal y a later feature is drawn first, and the labels of one feature (the points of a MultiPoint) keep their order, as in `getSortedSymbolIndexes` of MapLibre GL JS; #5215.)
        const order = new Map<LabelSrc, [number, number, number, number]>();
        if (drawByY || placeByY) {
            const sin = Math.sin(north), cos = Math.cos(north);
            for (const r of runs) r.labels.forEach((l, i) => order.set(l, [r.no, Math.round(sin * l.x + cos * l.y), l.at, i]));
        }
        const byY = (a: LabelSrc, b: LabelSrc) => { const p = order.get(a)!, q = order.get(b)!; return p[0] - q[0] || p[1] - q[1] || q[2] - p[2] || p[3] - q[3]; };
        if (placeByY) {
            runs = single(runs).sort((a, b) => { const p = order.get(a.labels[0])!, q = order.get(b.labels[0])!; return p[0] - q[0] || -byY(a.labels[0], b.labels[0]); });
        }
        for (const {it, labels, no: itemNo, of} of runs) {
            const tz = it.tile.z ?? it.id.z, sizes = new Sizes(L, tz).at(tr.zoom), zoomed = L.p.size.zoom || L.p.iconSize.zoom;
            // As in MapLibre GL JS (`layoutTextSize`, `layoutIconSize`), the collision boxes have the size at the zoom of the tile plus
            // 1: each is this many times the drawn one, with its offset from the anchor (#5464).
            // (For a `text-size` of the zoom alone, MapLibre GL JS also draws the text no larger than that size
            // (`evaluateCameraSize`). Here the text has the size that the style says at this zoom, so where the size gets
            // smaller with the zoom, the boxes are smaller than the text, and other labels along a line can show: #5726.)
            const grown = (p: Prop, none = 0) => p.dd || !p.zoom ? 1 : (p.eval(Math.floor(tz) + 1) || none) / (p.eval(tr.zoom) || none) || 1, tgrown = grown(L.p.size, NO_SIZE), igrown = grown(L.p.iconSize);
            // The pixels of a tile unit of MapLibre GL JS (8192 a tile) at the size of the layout (see `Cut`): 1/16 times the
            // over-scaling of the tile, which MapLibre GL JS cuts into tiles 4 levels above the `maxZoom` of the map for a vector
            // source only (`TileIR.cut`, see `squares`): a GeoJSON tile keeps its whole over-scaling (#4639).
            const ov = 2 ** Math.max(0, Math.floor(tz) - it.id.z), unit = ov / (it.tile.cut ? Math.min(ov, 2 ** Math.max(0, Math.floor(tr.maxZoom) - 4 - it.id.z)) : 1) / 16 * tr.symbolScale;
            // A filter that reads `["pitch"]`, `["bearing"]` or `["distance-from-camera"]` is evaluated here with the camera, the
            // over-zoomed zoom of the tile (`tz`) and the tile for `within` and `distance`, as MapLibre GL JS does
            // (`_passesCameraFilter`, #3803). The distance is that of the anchor at the height of the symbol, along the view
            // direction (`_distanceFromCamera`, #4500).
            const camera = L.camera && L.filter ? {zoom: tz, f: null as Feature | null, pitch: tr.pitch, bearing: tr.bearing, distance: 1} : null, cameraTile: [number, number, number] = [it.id.z, it.id.x, it.id.y];
            // (An indexed loop, and no function and no array for each label that the placement does not keep: this runs for
            // each label in each frame of a moving map, #3380. The candidates, the tries and the box of a candidate are in the
            // lists of this run.)
            const twins = lists.get(it)?.twins;
            for (let ln = 0; ln < labels.length; ln++) {
                const l = labels[ln];
                if (pause && ++count % PAUSE_EVERY === 0 && pause()) yield;
                room?.(it, l);
                // (An icon that the lowest layer has in the buffers of the tile always shows and has its space already.)
                const mate = of?.[ln], twin = mate && twins!.get(mate);
                if (of && !twin && (mate || l.text)) continue;
                if (l.x < it.clip[0] || l.y < it.clip[1] || l.x >= it.clip[2] || l.y >= it.clip[3]) continue;
                const lift = liftOf(tr, it.id, l), pa = tr.projectTile(it.id, l.x, l.y, lift, pt), ax = pa[0], ay = pa[1], depth = pa[2];
                // (`ox` and `oy`: how far the anchor is outside the grown view.)
                const ox = Math.max(-margin - ax, ax - tr.width - margin), oy = Math.max(-margin - ay, ay - tr.height - margin), outside = ox > 0 || oy > 0;
                // (An icon along a line without text is tried as at a point: MapLibre GL JS places it when its box reaches into the view (#1738).)
                if (outside && (l.angle !== null && l.text || ox > band || oy > band)) continue;
                if (camera && l.feat) { camera.f = l.feat.rings ? withRings(l.feat) : l.feat; camera.distance = depth / tr.cameraDistance; geo.tile = cameraTile; if (!L.filter!(camera)) continue; }
                // On the globe, a label behind the horizon is not placed, also when it may overlap (as in MapLibre GL JS).
                // Text without an icon that follows its line on the ground has no test of its anchor, as in MapLibre GL JS
                // (`placeCollisionCircles`): `followLine` keeps the longest run of its glyphs in front of the horizon (#2686).
                // (`behind`: such text with its anchor behind the horizon, which is placed only along its line.)
                let behind = false;
                if (tr.globeness) {
                    const n = 2 ** it.id.z, alongGround = l.angle !== null && !l.upright && !!l.path && !l.icon && l.flat;
                    if ((behind = tr.globe!.hidden(tr, (it.id.x + l.x / EXTENT) / n, (it.id.y + l.y / EXTENT) / n, 0, lift)) && !alongGround) continue;
                }
                // (A label that 3D terrain hides is placed and keeps its room, as in MapLibre GL JS: each frame draws it faint or
                // leaves it out by how much of it the ground hides (see `Transform.seen` and the frame of engine.ts, #4588).)
                // On a tilted map, labels and icons far from the camera are smaller and near ones are larger, by half of what
                // the perspective does to the map itself (as in MapLibre). On the globe this is so also at pitch 0 (#2201).
                const ratio = 0.5 + 0.5 * tr.cameraDistance / depth;
                // (A far symbol whose icon `stays` is drawn, with its text only when that may overlap. As in MapLibre GL JS, it takes no space.)
                const stays = l.icon?.overlap === 1 && (l.overlap === 1 || l.textOptional || !lettered.has(it)) && l.icon;
                if (tooFar(tr, depth, far, stays, l)) continue;
                const own = tooFar(tr, depth, far, undefined, l) ? none : grid, textless = own === none && l.overlap !== 1;
                const tilted = tilts(tr, l), persp = tilted ? Math.min(4, ratio) : 1;
                // (A label at a point of a line with `text-rotation-alignment: viewport` lies on the ground too when
                // `text-pitch-alignment` is `map`, as in MapLibre GL JS (#3087).)
                // (Raised text with `text-writing-mode` faces the screen at pitch 0, where it has the same size and keeps its columns.)
                const line = l.angle !== null, flat = tilted && l.flat && (!line || l.upright) && (!l.writing || tilts(tr));
                // `text-padding` and `icon-padding` grow as the symbol does (see `padBy`): `tpad` is in pixels of the ground for
                // text on the ground, `gpad` (below) is `icon-padding` for a box on the ground, and `ipad` for a box on the screen.
                const gk = flatSize(tr, depth, l);
                // As in MapLibre GL JS (`translated_a_pos` in its shaders, `placeCollisionBox`), text at a point (also upright text
                // at a point of a line) that `text-translate` moves on a tilted map takes the perspective at its translated anchor `tq` (at the distance
                // `td`): its glyphs, its offsets and its box (#4486). `tk` is the factor of its size, `tgk` on the ground.
                const tq = (!line || l.upright) && textMoves && tilted ? translatedTile(tr, it.id, l, tt) : null, td = tq ? tr.projectTile(it.id, tq[0], tq[1], lift, [0, 0, 0])[2] : depth;
                const tgk = tq ? flatSize(tr, td, l) : gk, tk = flat ? tgk : tq ? perspective(tr, td, l) : persp, tpad = l.padding * tk;
                // The angle of the map on the screen at the text (see `eastAngle`; text on the ground turns with the ground).
                const lies = line ? l.flat && !!(tr.pitch || tr.globeness) : flat, turns = !l.upright && !lies, east = turns ? eastAngle(tr, it.id, tq ? tq[0] : l.x, tq ? tq[1] : l.y, lift) : north;
                // As in MapLibre GL JS, `text-rotation-alignment` decides whether every box of the symbol, the icon's too,
                // is turned with the map (#2037).
                const bturn = line || !turns ? 0 : east;
                // (Text that lies on the ground has its size on the ground: see `flatSize`.)
                // (`scaleFactor` of the description scales the text and the icon of every layer: `tr.symbolScale`, #4105.)
                const px = sizes.text(l);
                let size = px * tk * tr.symbolScale, s = size / EM;
                const K = L.p.size.dd ? (l.size1 || NO_SIZE) / px : tgrown;
                const alpha = L.p.opacity.dd ? 1 : L.p.opacity.eval(tr.zoom);
                const meta = l.icon ? icons?.(l.icon.name) : undefined;
                // A point label outside the grown view is skipped before it is shaped when its boxes cannot reach into it. This is
                // known for a label on the screen without a translate, once it was shaped (see `LabelSrc.reach`).
                const quick = outside && !moved && !flat && !(l.icon?.flat && tilted);
                if (quick && l.reach && l.reach[2] === (shaper.measures ?? shaper.generation) && outOfReach(l, ox, oy, size * Math.max(1, K), tpad, east, meta, persp)) continue;
                let shaped = l.text ? shaper.shape(l.text, l.font, line ? 1e3 : l.maxWidth, l.spacing, l.lineHeight, l.size0, size) : null;
                // `text-writing-mode` with `vertical`: the text in columns too, as in MapLibre GL JS (see `Shaped.columns`). Text
                // that lies on the ground of a tilted map stays horizontal.
                const vshaped = l.writing && !flat && shaped ? shaper.vertical?.(l.text, l.font, l.maxWidth, l.spacing, l.lineHeight, l.size0, size) : null;
                if (shaped?.wait || vshaped?.wait || line && l.keepUpright && shaper.vertical?.(l.text, l.font, -1, l.spacing, l.lineHeight, l.size0, size)?.wait) continue; // its glyph file is on its way
                // A negative `text-letter-spacing` can take the width below 0: it is clamped there and the text is still drawn, as in MapLibre (#2694).
                let w = shaped ? Math.max(0, shaped.width * s) : 0, h = shaped ? shaped.height * s : 0;
                // The size of the horizontal text (`hw`, `hh`) and of the columns (`vw`, `vh`), and the first candidate of the columns (see below).
                const hw = w, hh = h, vw = vshaped ? vshaped.width * s : 0, vh = vshaped ? vshaped.height * s : 0;
                let vstart = Infinity;
                // (An image in text of size 0 has no width that can be used: it is no text.)
                const hasText = !!shaped && (w > 0 && w < Infinity || (l.spacing < 0 && shaped.lines.some(ln => !!ln.text)));
                if (!hasText && !meta) continue;
                if (quick && shaped && outOfReach(l, ox, oy, size * Math.max(1, K), tpad, east, meta, persp, shaper.measures ?? shaper.generation, shaped, vshaped)) continue;
                // Direction of the line on screen, found by projecting a second point a little way along it.
                let lineAngle = 0;
                if (line) lineAngle = lineDir(tr, it.id, l, ax, ay, pt);

                // Where the text could go: along the line, at one of several anchors, or at its fixed anchor. The candidates are
                // the first `nc` pairs of `cand`, as offsets from the anchor; on the ground, `ground` has them on the ground.
                let flatFrames: number[][] | undefined, fw = 0, fh = 0, textAngle = 0, nc = 0, frame: number[] | undefined, boxFrame: number[] | undefined, bk = 1, m = NO_MOVE;
                /** Text that follows its line (placed already), and whether the text of the label does so, also when it has no room. */
                let bent: Placed | undefined, bentBoxes: readonly Circle[] = NO_CIRCLES, curves = false;
                let anchors = NO_ANCHORS;
                if (hasText) {
                    if (line && !l.upright && l.path && shaped!.lines.some(r => r.chars.length)) {
                        // Follow the line: each glyph sits on the path at its own distance from the anchor, turned to the path's direction.
                        // (On a tilted map the text lies on the ground, and the ground gives it the whole perspective. As in MapLibre,
                        // the spacing of its glyphs on the ground takes half of that away again.)
                        // (On the globe the text lies on the sphere also without tilt, as in MapLibre GL JS: a path that is
                        // straight in the tile is a curve there, and its points joined on the screen bend too sharply.)
                        // (Each glyph is drawn `fit` times as large as the size that spaces the glyphs. On the ground MapLibre GL
                        // JS spaces them by the text size over the perspective ratio, and draws each glyph at the text size
                        // times the ratio of its shader, which is `flatSize` (#2018).)
                        // (In a layer with `icon-offset` each glyph drops the perspective ratio, as in MapLibre GL JS
                        // (`u_is_offset`), and keeps its place on the line, which has the ratio (#2188). On the ground the
                        // glyph has the size of the text then, and else the size of the text without the ratio.)
                        const ground = !!(tr.pitch || tr.globeness) && l.flat, up = glyphsUp, fit = ground ? persp * (L.fixedSize ? 1 : gk) : L.fixedSize ? 1 / persp : 1;
                        let curved = followLine(tr, it, l, shaped!, s, ax, ay, w, ground ? s / persp / persp : 0, fit, up, lines, K, shared.drawn);
                        // (`text-translate` moves the whole text and its boxes, as MapLibre GL JS moves each point of the line by it.)
                        if (textless || textMoves && behindCamera(tr, it.id, l, tt)) curved = null;
                        const tm = textMoves ? translateAt(tr, it.id, l, ax, ay, tt) : NO_MOVE, mx = tm[0], my = tm[1];
                        if (curved && (mx || my)) for (const b of curved.boxes) { b[0] += mx; b[1] += my; b[2] += mx; b[3] += my; }
                        if (curved && (twin ? !twin.boxes : l.overlap !== 1 && hitsAny(grid, curved.boxes, l.overlap === 2))) { if (rejected && !twin) for (const b of curved.boxes) reject(b, 1, it.id); curved = null; }
                        // (Text that has no room leaves its icon with `text-optional`, as at a point: #5870.)
                        curves = true;
                        if (!curved && !(meta && l.textOptional)) continue;
                        // (Its boxes go into the grid after its icon is placed: as in MapLibre, an icon is not blocked by its own text.)
                        bentBoxes = !curved || l.ignore || twin ? NO_CIRCLES : curved.boxes;
                        const key = labelKey(L.id, l, it.id, true);
                        if (curved) bent = {x: ax + mx, y: ay + my, angle: 0, size: (curved.ground ? size / persp / persp : size) * fit, shaped, src: l, curve: curved.curve, glyphsUp: up || undefined, over: curved.over || undefined, ground: curved.ground, second: curved.second, behind: behind || undefined, stays, key, layer: L.id, tile: it.id, ax, ay, depth, cam: camOf(tr), line: lineAngle, follow: size / persp, opacity: 1, alpha, fixedSize: L.fixedSize || undefined, tt, move: tm, boxes: twin ? twin.boxes : curved.boxes, grows: zoomed ? {sizes, px, sz: 0, still: NO_MOVE} : undefined};
                        // (No icon: the text is all. With an icon, the icon is found below, as for other text.)
                        if (!meta) { if (shaper.commit?.(shaped!) === false) continue; for (let i = 0; i < bentBoxes.length; i++) own.insertBox(bentBoxes[i], !!l.overlap); if (!of) twins?.set(l, {i: -1, boxes: bent!.boxes, icon: null}); out.push(bent!); continue; }
                    } else if (behind) continue;
                    else if ((!line || l.upright) && (l.varOffset?.length || l.varAnchor?.length)) {
                        // Several anchors to try in order (see `variableAnchors`), also for upright text at a point of a line (#5584).
                        const list: string[] = [];
                        anchors = list;
                        nc = variableAnchors(l, list, cand, 0, w, h, tpad, size);
                        // The columns try the same anchors with their own size, as in MapLibre GL JS.
                        if (vshaped) { vstart = nc; w = vw; h = vh; nc = variableAnchors(l, list, cand, nc, w, h, tpad, size); }
                        // As in MapLibre GL JS, `text-rotate` turns the text about its own center and not the shift from the anchor
                        // (#5537). The shift turns back here, and forth with the text below.
                        turnAll(cand, nc, -l.rotate);
                    }
                    else {
                        // (`l.offset` has `text-radial-offset`: see `radialOffset`. Upright text at a point of a line has its anchor too.)
                        cand[0] = l.offset[0] * size + away(l.anchor, w, 0, false); cand[1] = l.offset[1] * size + away(l.anchor, h, 0, true);
                        nc = 1;
                        if (vshaped) {
                            // MapLibre GL JS lays out the columns as a line of text with `text-anchor` and `text-offset`, and turns
                            // that line a quarter clockwise: the anchor and the offset turn with it ("left" is "top" then).
                            vstart = 1; w = vw; h = vh;
                            const va = l.anchor.replace(/left|right|top|bottom/g, a => ({left: 'top', top: 'right', right: 'bottom', bottom: 'left'})[a]!);
                            cand[2] = -l.offset[1] * size + away(va, w, 0, false); cand[3] = l.offset[0] * size + away(va, h, 0, true); nc = 2;
                        }
                    }
                    if (vshaped) { w = hw; h = hh; }
                    // At a point, text that is aligned with the map turns with the map (an arrow keeps its direction on the ground).
                    const turned = l.rotate + (l.upright ? 0 : east);
                    m = textMoves ? translateAt(tr, it.id, l, ax, ay, tt) : NO_MOVE;
                    if (flat) {
                        // Text on the ground: its offsets and its glyphs go through the ground at the anchor. Text that
                        // is aligned with the viewport is turned on the ground so that it reads along the screen's x axis.
                        // On the globe each candidate has the frame at its own center (#2194): its glyphs go through the
                        // sphere from there.
                        // (Text that `text-translate` moves has the frame at its translated anchor: see `tq`.)
                        frame = tq ? groundFrame(tr, it, tq[0], tq[1], ax + m[0], ay + m[1], turned - north, lift) : groundFrame(tr, it, l.x, l.y, ax, ay, turned - north, lift);
                        const a = frame[0], b = frame[1], c = frame[2], d = frame[3];
                        textAngle = Math.atan2(b, a);
                        flatFrames = [];
                        // At an anchor of `text-variable-anchor` or `text-variable-anchor-offset`, MapLibre GL JS draws the shift
                        // from the anchor at the text size times the perspective ratio of the screen (`ratio`), while the glyphs
                        // have `flatSize` (`updateVariableAnchorsForBucket`): a far text sits nearer its anchor than its size
                        // gives (#4149). `dk` takes the shift there; the box keeps its own shift (see `bk` below).
                        const dk = anchors.length ? ratio / tgk : 1;
                        for (let i = 0; i < nc * 2; i += 2) {
                            const g = frameAt(frame, cand[i] * dk, cand[i + 1] * dk);
                            gcand[i] = cand[i]; gcand[i + 1] = cand[i + 1];
                            flatFrames.push(g[0]); cand[i] = g[1]; cand[i + 1] = g[2];
                        }
                        // (The box for collisions is the bound on the screen of the text on the ground, as in MapLibre GL JS's
                        // `_projectCollisionBox`, and not the bound of a turned box, which is taller where the frame is skewed.)
                        fw = w; fh = h;
                        w *= Math.hypot(a, b); h *= Math.hypot(c, d);
                        // (At an anchor of `text-variable-anchor` or `text-variable-anchor-offset`, the box and its shift from the
                        // anchor have the size of the text without `flatSize`, as in MapLibre GL JS (`_projectCollisionBox` with a
                        // shift). The glyphs keep the frame and the size above.)
                        if (anchors.length) { boxFrame = frame; bk = 1 / tgk; }
                    }
                    if (!flat && (l.icon || l.flat)) for (let i = 0; i < nc * 2; i++) gcand[i] = cand[i];
                    if (!flat && (!line || l.upright) && turned) {
                        // text-rotate turns the label about its anchor point, so the offset from the anchor turns with it.
                        turnAll(cand, nc, textAngle = turned);
                    }
                    const mx = m[0], my = m[1];
                    if (mx || my) for (let i = 0; i < nc * 2; i += 2) { cand[i] += mx; cand[i + 1] += my; }
                    // The same name often arrives from several tiles or road segments: keep them apart.
                    // Point labels from one tile are separate features, also when they have the same position.
                    if (!twin && !line && seen.near(l.text, ax, ay, 1, itemNo)) continue;
                }
                const key = labelKey(L.id, l, it.id, curves);
                const ic = meta && l.icon, iflat = tilted && !!ic && ic.flat;
                // As in MapLibre GL JS (`translated_a_pos` in its symbolIcon shader, `placeCollisionBox`), an icon that
                // `icon-translate` moves on a tilted map takes the perspective at its translated anchor `iq` (at the
                // distance `idep`): its size, its box and, on the ground, its frame (#4545). `ip` is its perspective ratio, and
                // `igk` its size on the ground. (An icon that `icon-text-fit` fits to text takes its size and its place in the label from the
                // text, times `fk`, or `fgk` on the ground: from the size of the text to that of the icon (#5586), also where only
                // `text-translate` moves the label (#5660), and where the text lies on the ground and the icon does not (#5639).)
                const iq = ic && iconMoves && tilted ? translatedTile(tr, it.id, l, itt) : null, idep = iq ? tr.projectTile(it.id, iq[0], iq[1], lift, [0, 0, 0])[2] : depth;
                const ip = iq ? perspective(tr, idep, l) : persp, igk = iq ? flatSize(tr, idep, l) : gk, gpad = l.icon && padBy(l.icon.padding, igk), ipad = l.icon && padBy(l.icon.padding, ip);
                // (`pinned`: an icon that turns with the line stays at the anchor while its text and its box go to an anchor of
                // `text-variable-anchor` (`updateLineLabels` in MapLibre GL JS, which runs after `updateVariableAnchorsForBucket`).)
                const pinned = anchors.length > 0 && line && !!ic && !ic.upright;
                const fgk = igk / tk, fk = ip / tk;
                // (An icon that is fitted to text has the size of its box here, with the perspective ratio. It is drawn at the size that is set below.)
                const sz = ic ? sizes.icon(l) : 0, isize = sz * (hasText && ic?.fit !== 'none' ? ip : L.fixedSize ? 1 : iflat ? igk : ip) * tr.symbolScale;
                // Where the icon goes and its size: see `iconAt`, which reads the label from `S`.
                const move = ic && iconMoves ? translateAt(tr, it.id, l, ax, ay, itt) : NO_MOVE;
                if (ic) { S.it = it; S.l = l; S.meta = meta!; S.ax = ax; S.ay = ay; S.move = move; S.depth = idep; S.q = iq; S.lift = lift; S.isize = isize; S.sz = sz || 1; S.centered = anchors.length > 0; S.gpad = gpad; S.unit = unit; }
                let textBox: Box | null = null, tx = ax, ty = ay, missed: Box | undefined;
                let justify: number | undefined, anchor: string | undefined, chosen = -1, ux = 0, uy = 0, vx = 0, vy = 0;
                if (twin) { chosen = twin.i; if (chosen >= 0) textBox = twin.boxes![0] as Box; }
                else {
                    // As in MapLibre GL JS: the anchor of the previous placement first, then every anchor where nothing
                    // is in the way, and only then, when the text may overlap, every anchor again with overlap. With
                    // `icon-text-fit`, the icon that follows the text must fit too.
                    // With `text-writing-mode`, the writing modes are tried in its order, each with all of its anchors (and the
                    // anchor of the previous placement in the first only). The tries are the first `nt` of `tries`.
                    const fitted = anchors.length && ic && ic.fit !== 'none' && !ic.overlap, n = nc, modes = vstart < n;
                    let last = anchors.length ? prev?.(key) ?? '' : '', nt = 0;
                    for (let p = 0, parts = modes ? l.writing!.length : 1; p < parts; p++) {
                        const a = modes && l.writing![p] ? vstart : 0, b = modes && !l.writing![p] ? vstart : n;
                        const i = anchors.indexOf(last, a);
                        if (last && i >= a && i < b) tries[nt++] = i;
                        last = '';
                        for (let i = a; i < b; i++) tries[nt++] = i;
                        if (l.overlap) for (let i = a; i < b; i++) tries[nt++] = i + n;
                    }
                    // (As in MapLibre GL JS, a far label gets no anchor of a list: its text has the one of the placement before, or is hidden.)
                    if (own === none && anchors.length) { const i = anchors.indexOf(prev?.(key) ?? ''); nt = 0; if (i >= 0) tries[nt++] = i + n; }
                    const va = anchors.length > 0;
                    for (let q = 0; q < nt; q++) {
                        const k = tries[q], i = k % n, overlap = k >= n;
                        if (modes) { w = i < vstart ? hw : vw; h = i < vstart ? hh : vh; }
                        const dx = cand[i * 2], dy = cand[i * 2 + 1], kk = bk * K, mx = m[0], my = m[1];
                        // (The shift from an anchor of `text-variable-anchor` has the padding in it (`addAnchor`), which `K` does not
                        // scale, as in MapLibre GL JS (#5478): `ux` and `uy` are the center on the ground, `vx` and `vy` what the
                        // center on the screen moves by.)
                        const grown = va ? tpad * (Math.abs(Math.cos(l.rotate)) + Math.abs(Math.sin(l.rotate))) * (1 - K) : 0, ex = side(anchors[i] ?? '', grown, false), ey = side(anchors[i] ?? '', grown, true);
                        if (flatFrames) { ux = gcand[i * 2] * K + ex; uy = gcand[i * 2 + 1] * K + ey; } else { const c = Math.cos(textAngle - l.rotate), sn = Math.sin(textAngle - l.rotate); vx = ex * c - ey * sn; vy = ex * sn + ey * c; }
                        const g = flatFrames && (boxFrame || K !== 1) && frameAt(boxFrame ?? frame!, ux * bk, uy * bk);
                        // (The center of the box: see `K`.)
                        const qx = ax + mx + (dx - mx) * K + vx, qy = ay + my + (dy - my) * K + vy;
                        // (The sides of the box are cut to whole tile units from the anchor, or from the center at an anchor of
                        // `text-variable-anchor`, which MapLibre GL JS moves the box to after the cut: see `Cut`. On the ground,
                        // `tcut` has the center from the anchor on the ground.)
                        const cut = tcut;
                        cut[0] = boxFrame ? 0 : flatFrames ? ux : va ? qx : ax + mx; cut[1] = boxFrame ? 0 : flatFrames ? uy : va ? qy : ay + my; cut[2] = unit * tk * bk;
                        const box = g ? quadBox(g[0], ax + mx + g[1], ay + my + g[2], fw * kk, fh * kk, tpad * bk, cut) : flatFrames ? quadBox(flatFrames[i], ax + dx, ay + dy, fw, fh, tpad, cut)
                            : boxAround(qx, qy, w * K, h * K, textAngle, tpad, bturn, tbox, cut);
                        if (rejected && td > 0) missed ??= [box[0], box[1], box[2], box[3]];
                        // (Nor is text whose translated anchor is behind the camera: see `behindCamera`. The same holds for an icon below.)
                        if (textless || td <= 0 || !inView(box) || !(overlap && l.overlap === 1) && grid.hitsBox(box, overlap)) continue;
                        if (fitted && !overlap && idep > 0) {
                            if (grid.hitsBox(flat ? fittedBox(S, ic.fit, ip, ux * fgk, uy * fgk, fw * K * fgk, fh * K * fgk)
                                : screenBox(S, ic.fit, i >= vstart, 0, 0, ((dx - mx) * K + vx) * fk, ((dy - my) * K + vy) * fk, w * K * fk, h * K * fk, bturn, ipad!, unit * ip))) continue;
                        }
                        textBox = box === tbox ? [box[0], box[1], box[2], box[3]] : box; chosen = i;
                        break;
                    }
                }
                if (chosen >= 0) {
                    tx = ax + cand[chosen * 2]; ty = ay + cand[chosen * 2 + 1];
                    if (chosen >= vstart) { shaped = vshaped!; w = vw; h = vh; }
                    if (flatFrames) { w = fw; h = fh; frame = flatFrames[chosen]; textAngle = Math.atan2(frame[1], frame[0]); }
                    anchor = anchors[chosen];
                    if (anchor && l.justifyAuto) justify = justification('auto', anchor);
                }
                if (hasText && !textBox && !bent && missed) reject(missed, anchors.length > 1 ? 2 : line && !l.upright ? 1 : 0, it.id);
                // (For `showCollisionBoxes`, a label whose text is rejected shows the box of its icon in red too, as in MapLibre GL JS,
                // which draws the boxes of every symbol. An icon that `icon-text-fit` fits to that text has no box here.)
                const dropped = hasText && !textBox && !bent && !(meta && (l.textOptional || own === none));
                if (dropped && !(rejected && ic && ic.fit === 'none')) continue;
                if (!textBox) { w = hw; h = hh; }

                let refit: Grows['fit'], icon: PlacedIcon | undefined, lay: number[] | undefined, iconBox: Box | null = null;
                // As in MapLibre GL JS, an icon that is fitted to text has its own size where the feature has no text. In a layer
                // with `text-variable-anchor` (or `text-variable-anchor-offset`) MapLibre GL JS places that icon and does not
                // draw it where another feature of the layer has text in the tile, because it moves the icons of the tile with the
                // anchors of their texts: its box keeps other labels away (#2673). In a tile without text it draws them (#5539).
                // It does the same with the icon of text that has no room at any anchor of the list, unless the icon turns with a line (#5665).
                const unseen = !!ic && ic.fit !== 'none' && (hasText ? anchors.length > 0 && !textBox && !pinned : !!(l.varAnchor?.length || l.varOffset?.length) && lettered.has(it));
                if (ic) {
                    const fit = hasText ? ic.fit : 'none';
                    const fitted = fit !== 'none', around = fitted && curves, list = anchors.length > 0;
                    // (Text that follows its line has no anchor of `text-variable-anchor`, and its fitted icon is drawn around
                    // it. MapLibre GL JS hides one with `icon-rotation-alignment: viewport` there: `updateVariableAnchorsForBucket`
                    // hides each fitted icon whose text has no chosen anchor, and `updateLineLabels` writes only the icons that
                    // turn with the line again. The icon is of more use shown: #5648.)
                    // As in MapLibre GL JS, `text-translate` (`m`) does not move the icon that is fitted to the text (#5585): `fx` and `fy` are the
                    // center of the text in its layout, from the anchor, at the size of the text. At an anchor of a list, the icon goes with the shift of the text.
                    // Text that has no room (`text-optional`) still gives the icon its size and place, at the point for a list of anchors (#5665).
                    // (Around text along a line the offset of that text turns with the icon, as in MapLibre GL JS (#5617).)
                    const fx = around ? l.offset[0] * size + away(l.anchor, w, 0, false) : textBox ? gcand[chosen * 2] : fitted && !list ? gcand[0] : 0, fy = around ? l.offset[1] * size + away(l.anchor, h, 0, true) : textBox ? gcand[chosen * 2 + 1] : fitted && !list ? gcand[1] : 0;
                    // (An icon that is fitted to text on a line turns over with the text when `text-keep-upright` keeps the text
                    // upright. Another icon turns over by `icon-keep-upright`. As in MapLibre GL JS (`rotateToLine`), any icon turns with the line only
                    // where `text-rotation-alignment` is `map` (#5655, #5871). Else it turns with the map where `icon-pitch-alignment` is `map`.)
                    const onLine = line && !ic.upright && !l.upright && !glyphsUp;
                    const along = (fitted ? l.keepUpright : ic.keepUpright) && Math.abs(lineAngle) > Math.PI / 2 ? lineAngle + Math.PI : lineAngle;
                    // (`text-offset` along a line keeps its side and its direction when the text turns over (`followLine`): an icon that turns over
                    // takes it back, to stay around the text (#5618). `sx` and `sy` are the center of the drawn icon; the box keeps `fx` and `fy`.)
                    const over = around && onLine && along !== lineAngle ? 2 * size : 0, sx = fx - over * l.offset[0], sy = fy - over * l.offset[1];
                    const up = fitted && shaped === vshaped, rot = ic.rotate * Math.PI / 180 + (up ? Math.PI / 2 : 0), X = ax + move[0], Y = ay + move[1];
                    // (`ie`: the angle of the map at the icon, as `east` at the text. An icon on the ground turns with the ground.)
                    const ie = !turns && (ic.upright || iflat) ? north : turns && !tq && !iq ? east : eastAngle(tr, it.id, iq ? iq[0] : l.x, iq ? iq[1] : l.y, lift), turnOfMap = iflat ? north : ie, bt = turns ? ie : 0;
                    // (Along a line, the angle from the line on the screen becomes the angle from the line on the ground, `ga`.)
                    const angle = (ic.upright ? 0 : !line ? turnOfMap : onLine ? along : ic.flat ? north : 0) + rot, ga = angle - (onLine ? lineAngle - l.angle! : turnOfMap);
                    let spot!: IconSpot, drawn!: ReturnType<typeof turnTo>, box: Box;
                    const onGround = flat || around && l.flat;
                    if (fitted) box = onGround ? fittedBox(S, fit, ip, (textBox ? ux : fx * K) * fgk, (textBox ? uy : fy * K) * fgk, w * K * fgk, h * K * fgk)
                        : list && textBox ? screenBox(S, fit, up, 0, 0, ((tx - ax - m[0]) * K + vx) * fk, ((ty - ay - m[1]) * K + vy) * fk, w * K * fk, h * K * fk, bt, ipad!, unit * ip)
                        : screenBox(S, fit, up, fx * K * fk, fy * K * fk, 0, 0, w * K * fk, h * K * fk, bt, ipad!, unit * ip);
                    else {
                        spot = iconAt(S, fit, ax, ay, 0, 0, S.isize);
                        // (`ix`, `iy`, `iw` and `ih` are those of the collision box: the drawn ones grown about the anchor. See `K`.)
                        // (An icon whose size is 0 at this zoom has the box of its size at the next level, laid out at that size: #5874. `k`: the size of
                        // the box for each pixel of `iw`, which has the size of the drawn icon.)
                        const k = L.fixedSize ? 1 : iflat ? igk : ip, dd = L.p.iconSize.dd, P = sz ? dd ? ic.size1 / sz : igrown : 1, full = sz ? spot : iconAt(S, fit, ax, ay, 0, 0, (dd ? ic.size1 : L.p.iconSize.eval(Math.floor(tz) + 1)) * k * tr.symbolScale);
                        const ix = X + (full.ix - X) * P, iy = Y + (full.iy - Y) * P, iw = full.iw * P, ih = full.ih * P;
                        drawn = turnTo(S, angle, ga, spot.ix, spot.iy, spot.iw, spot.ih, iflat);
                        // As in MapLibre GL JS, the collision box of an icon along a line is not turned with the line: it is the box
                        // that the icon would have at a point (#1774).
                        const base = ic.upright ? 0 : turnOfMap;
                        const held = line ? turnTo(S, base + rot, base + rot - north, ix, iy, iw, ih, iflat) : full === spot && P === 1 ? drawn : turnTo(S, angle, ga, ix, iy, iw, ih, iflat);
                        // As in MapLibre GL JS, the collision box keeps the perspective ratio where the drawn icon has none
                        // (`L.fixedSize`, a layer with `icon-offset`): the box and its offset from the anchor grow with it.
                        const r = L.fixedSize ? iflat ? igk : ip : 1, qx = X + (held.bx - X) * r, qy = Y + (held.by - Y) * r;
                        // As in MapLibre GL JS, `text-pitch-alignment` and `text-rotation-alignment` decide the collision box of the icon
                        // too, whatever `icon-pitch-alignment` and `icon-rotation-alignment` are (#2202). An icon at a point has the box of
                        // its picture, turned by `icon-rotate` with its offset from the anchor.
                        const dx = ix - X, dy = iy - Y;
                        // (On the globe without pitch, the box lies on the ground only with text on the ground (`flat`): as in
                        // MapLibre GL JS, `text-pitch-alignment` decides it, so a box does not change at the switch to Mercator.)
                        // (On the screen the box has the perspective ratio, `e` for each pixel of `iw`, and turns by the bearing with `bt`.)
                        const e = ip / k, ca = Math.cos(rot + bt) * e, sa = Math.sin(rot + bt) * e;
                        // (The sides are cut to whole tile units from the anchor: see `Cut`.)
                        icut[0] = X; icut[1] = Y; icut[2] = unit * ip;
                        if (line ? l.flat : flat) {
                            // The box lies on the ground also for an icon that `icon-pitch-alignment` stands up (#2461): the box at the
                            // point has its size on the ground (`flatSize`), so it is lower on a tilted map (see `groundBox`).
                            // (Along a line the offset of `held` is turned by `base` and `icon-rotate`, and is turned back here.)
                            const g = igk / k, ux = held.bx - X, uy = held.by - Y, bc = Math.cos(base + rot), bs = Math.sin(base + rot);
                            box = groundBox(S, iw * g, ih * g, (line ? ux * bc + uy * bs : dx) * g, (line ? uy * bc - ux * bs : dy) * g);
                        } else box = !line ? boxAround(X + dx * ca - dy * sa, Y + dx * sa + dy * ca, iw * e, ih * e, rot + bt, ipad!, bt, undefined, icut)
                            : iflat && !!tr.pitch ? boxAround(qx, qy, held.bw * r, held.bh * r, held.ang, ipad!, 0, undefined, icut) : boxAround(qx, qy, (iflat ? iw : held.bw) * r, (iflat ? ih : held.bh) * r, rot + bt, ipad!, bt, undefined, icut);
                    }
                    if (dropped) { if (idep > 0) reject(box, 0, it.id, true); continue; }
                    if (idep > 0 && (twin ? twin.icon : inView(box) && (ic.overlap === 1 || !grid.hitsBox(box, ic.overlap === 2)))) {
                        iconBox = twin ? twin.icon : box;
                        // (At an anchor of `text-variable-anchor`, `icon-translate` moves the box of a fitted icon and not the drawn icon, which
                        // stays around its text with `text-translate`, as in MapLibre GL JS (`updateVariableAnchorsForBucket`, #5547).)
                        const follows = fitted && list && !pinned, gs = L.fixedSize ? 1 : iflat ? igk : ip;
                        let hx = 0, hy = 0, back = up ? Math.PI / 2 : 0, fu = 0;
                        if (fitted) {
                            // The icon is fitted to the size that the text has in its layout, times `u` for the size of the icon (`tk`: that of the text).
                            // MapLibre GL JS draws it so whether the text and the icon lie on the ground or face the screen.
                            // (`w` and `h` are the size of the text at this zoom, so the icon fits the text that is drawn. MapLibre GL
                            // JS fits it to the `text-size` at the next zoom level of the tile (`layoutTextSize` in `fitIconToText`): #5724.)
                            const u = gs / tk, tw = w * u, th = h * u;
                            let v = u;
                            fu = u;
                            S.isize = sz * gs * tr.symbolScale;
                            if (list) {
                                // (On the ground the shift to the anchor has the perspective ratio of the screen, as that of the text: see `dk`. An icon that
                                // faces the screen is around the drawn text: MapLibre GL JS draws it far away when that text lies on the ground, #5649.
                                // So is an icon on the ground around text that faces the screen: MapLibre GL JS takes the place of the
                                // shifted text in the plane of the text and draws the icon there in its own plane, far from the text, #5648.)
                                v = follows && iflat ? ratio / tk : 0; back = ga - l.rotate - (l.upright ? -north : 0);
                                if (follows) { S.q = tq; S.move = m; if (!iflat) { S.ax = tx; S.ay = ty; S.move = NO_MOVE; } hx = sx / tk; hy = sy / tk; }
                            }
                            // (The usual icon has the place of its collision box.)
                            spot = !onGround && !list && !over && K === 1 && gs === ip ? S.spot : laidOut(S, fit, back, sx * v, sy * v, up ? th : tw, up ? tw : th);
                            drawn = turnTo(S, angle, ga, spot.ix, spot.iy, spot.iw, spot.ih, iflat);
                        }
                        // (See `Grows.fit`. The place is from the anchor, or from the shifted text at an anchor of a list.)
                        if (zoomed && (ic.fit !== 'none' || !sz)) {
                            const F = Object.assign(new IconInput(tr, north), S, {ax: 0, ay: 0, move: NO_MOVE}), e = gs * tr.symbolScale, cx = list ? 0 : sx * fu, cy = list ? 0 : sy * fu, tw = (up ? h : w) * fu, th = (up ? w : h) * fu, turned = back;
                            // (A frame with the sizes of the last one, as while the map pans after a zoom, takes its result again.)
                            let last: IconSpot | undefined, r0 = 0;
                            refit = (r, sz) => {
                                if (last && r === r0 && sz * e === F.isize) return last;
                                r0 = r; F.isize = sz * e; F.sz = sz || 1; last = laidOut(F, fit, turned, cx * r, cy * r, tw * r, th * r, last); last.k = F.isize / meta.pixelRatio;
                                return last;
                            };
                        }
                        // (See `PlacedIcon.lay`. Columns of text do not lie on the ground, so their icon waits for the next placement too.)
                        if (ic.flat && !(up && l.flat)) { const k = iflat ? ratio : 0, c = Math.cos(back) * k, sn = Math.sin(back) * k; lay = [ga + (ic.upright ? north : 0), hx, hy, (spot.ix - S.ax - S.move[0] - hx * c - hy * sn) / gs, (spot.iy - S.ay - S.move[1] - hy * c + hx * sn) / gs, gs]; }
                        icon = {lay, x: drawn.bx, y: drawn.by, w: spot.iw, h: spot.ih, angle: drawn.ang, frame: drawn.iframe, merc: drawn.merc, fixedSize: L.fixedSize, img: meta, custom: meta.custom, name: ic.name, gx: spot.gx, gy: spot.gy, tt: follows ? undefined : itt, move: follows ? undefined : move, depth: iq ? idep : undefined, east: line || ic.upright || iflat ? undefined : ie, opacity: ic.opacity, color: meta.sdf ? ic.color : undefined, k: S.isize / meta.pixelRatio};
                    } else {
                        if (rejected && !twin && idep > 0) reject(box, 0, it.id, true);
                        // (A required icon that is not placed drops its text too, as in MapLibre.)
                        if (!(hasText && (textBox || bent) && ic.optional)) { if (textBox && rejected) reject(textBox, 0, it.id); continue; }
                    }
                }
                // As in MapLibre GL JS (`u_is_offset`), the text of a layer with `icon-offset` is drawn without the perspective
                // ratio, and so is a fitted icon (above). Their collision boxes keep the ratio: the drawn text and its offset from the
                // anchor shrink toward the anchor by the ratio (#2057), which `text-translate` moves without the ratio (#5661). (As in
                // MapLibre GL JS, the shift from the point to an anchor of a list keeps the ratio: `updateVariableAnchorsForBucket`.)
                const fixed = L.fixedSize && !!textBox;
                if (fixed && tk !== 1) { size /= tk; if (!anchors.length) { const x = ax + m[0], y = ay + m[1]; tx = x + (tx - x) / tk; ty = y + (ty - y) / tk; } }
                // (The glyphs of a label that shows its text take their places in the atlas now: see `Shaper.commit`.)
                if ((bent || textBox) && shaper.commit?.(shaped!) === false) continue;
                if (!of && (bent || textBox || icon)) twins?.set(l, {i: chosen, boxes: bent ? bent.boxes : textBox ? [textBox] : undefined, icon: iconBox});
                let grows: Grows | undefined;
                if (zoomed) {
                    // (`text-padding` in the shift to an anchor of a list, turned back as the candidates are: see `variableAnchors`.)
                    const pad = anchor ? l.padding * (Math.abs(Math.cos(l.rotate)) + Math.abs(Math.sin(l.rotate))) : 0, still: [number, number] = [side(anchor ?? '', pad, false), side(anchor ?? '', pad, true)];
                    if (pad) turnAll(still, 1, -l.rotate);
                    grows = {sizes, px, sz, still, fit: refit};
                }
                if (bent) { bent.grows = grows; bent.key = ownKey(key); bent.icon = icon; bent.iconBox = iconBox ?? undefined; for (let i = 0; i < bentBoxes.length; i++) own.insertBox(bentBoxes[i], !!l.overlap); if (iconBox && !of && !l.icon!.ignore) own.insertBox(iconBox, !!l.icon!.overlap); out.push(bent); continue; }
                if (unseen) { if (iconBox && !of && !l.icon!.ignore) own.insertBox(iconBox, !!l.icon!.overlap); continue; }
                if (!textBox && !icon) continue;
                if (textBox && !l.ignore && !twin) own.insertBox(textBox, !!l.overlap);
                if (iconBox && !of && !l.icon!.ignore) own.insertBox(iconBox, !!l.icon!.overlap);
                if (textBox && !line) seen.add(l.text, ax, ay, itemNo);
                out.push({x: tx, y: ty, angle: textAngle, frame, size, shaped: textBox ? shaped : null, src: l, icon, stays, key: ownKey(key), layer: L.id, tile: it.id, ax, ay, depth, cam: camOf(tr, l), tdepth: tq && textBox ? td : undefined, lay: textBox && l.flat && chosen < vstart ? [gcand[chosen * 2] / tk, gcand[chosen * 2 + 1] / tk, tk] : undefined, line: line ? lineAngle : undefined, glyphsUp: line && glyphsUp || undefined, east: !line && textBox && turns ? east : undefined, opacity: 1, justify, alpha, anchor, fixedSize: fixed || undefined, tt: textBox ? tt : undefined, move: textBox ? m : undefined, boxes: textBox ? [textBox] : undefined, iconBox: iconBox ?? undefined, grows});
            }
        }
        room?.();
        if (drawByY && out.length - first > 1) {
            const mine = out.splice(first).sort((a, b) => byY(a.src, b.src));
            for (const p of mine) out.push(p);
        }
    }
    return out;
}

/** See `lineCircles`: the radius of default `text-padding` is 2, and text of 5 pixels without padding has 3. */
const MIN_PITCH_RADIUS = 3, MAX_CIRCLES = 256;
/**
 * As in MapLibre GL JS (`placeCollisionCircles`), text along a line takes space as circles of the height of the text and
 * `text-padding` (the radius `r`), on a path (`mids`, x and y pairs: the center of the first glyph, the points of the line
 * under the text, and the center of the last glyph), inset by a quarter of the radius at each end, with their centers 2.5
 * radii apart. Each circle is its box and its radius. `len` is the count of numbers of `mids` that make the path, and
 * `along` a list that this may write into.
 *
 * The count of the circles has a bound, because `r` and the path can have the sizes of two zoom levels (see `K` in
 * `placing`): text whose size is 0 at the next level has a path of its full width and a radius of `text-padding`, which can
 * be 0. MapLibre GL JS lays out both at one size, so its count does not depend on the size. Here circles are never closer
 * than those of the radius `MIN_PITCH_RADIUS`, which keeps their radius, and a label has at most `MAX_CIRCLES`: a label
 * reaches that only when it is some 300 times as wide as it is tall (some 600 characters).
 */
export function lineCircles(mids: readonly number[], r: number, len = mids.length, along: number[] = [], gap = 2.5): Circle[] {
    const boxes: Circle[] = [], m = len / 2;
    along[0] = 0;
    for (let i = 1; i < m; i++) along[i] = along[i - 1] + Math.hypot(mids[i * 2] - mids[i * 2 - 2], mids[i * 2 + 1] - mids[i * 2 - 1]);
    const length = along[m - 1], inset = Math.min(r / 4, length / 2), padded = length - inset * 2;
    const count = length <= r / 2 ? 1 : Math.min(MAX_CIRCLES, Math.ceil(padded / (Math.max(r, MIN_PITCH_RADIUS) * gap)) + 1);
    for (let i = 0, j = 1; i < count; i++) {
        const d = inset + padded * i / Math.max(count - 1, 1);
        while (j < m - 1 && along[j] < d) j++;
        const f = along[j] > along[j - 1] ? (d - along[j - 1]) / (along[j] - along[j - 1]) : 0;
        const x = mids[j * 2 - 2] + (mids[j * 2] - mids[j * 2 - 2]) * f, y = mids[j * 2 - 1] + (mids[j * 2 + 1] - mids[j * 2 - 1]) * f;
        boxes.push([x - r, y - r, x + r, y + r, r]);
    }
    return boxes;
}

/**
 * The lists that `followLine` writes and reads within one call, kept from one label to the next by one run of `placing`
 * (#3380). A call reads only what it wrote (the first numbers of each list), and nothing is kept between calls.
 */
export class LineLists {
    /** The points of the line on the screen (`xs`, `ys`) and in the tile (`us`, `vs`), and the distance along it to each (`cum`). */
    xs: number[] = []; ys: number[] = []; us: number[] = []; vs: number[] = []; cum: number[] = [];
    /** The points of the line on the screen moved across it by `text-offset`, and in the tile for text on the ground (see `followLine`). */
    ox: number[] = []; oy: number[] = []; ou: number[] = []; ov: number[] = [];
    curve: number[] = []; ground: number[] = []; second: number[] = []; mids: number[] = []; at: number[] = []; path: number[] = []; along: number[] = [];
    /** The second order of the ground at the glyph in work, and the frame of the glyph from it (see `glyphSecond` in globe.ts). */
    q = new Float64Array(6); sg = new Float64Array(12);
    /** Text in a column (see `columnSteps`): the step of each glyph down the column, and 1 for a glyph that stands upright. */
    va: number[] = []; vu: number[] = [];
    pt: [number, number, number] = [0, 0, 0];
    /** The points that `projectPoints` reads and writes, with room for the points of the longest line so far. */
    xy = new Float64Array(64); to = new Float64Array(96);
    /** The tile of `moveLabel`, written for each label. */
    it = {id: undefined as unknown as TileID, scale: 1};
}
/** Reverses the first `n` numbers of `a`. */
const reverseFirst = (a: number[], n: number) => { for (let i = 0, j = n - 1; i < j; i++, j--) { const v = a[i]; a[i] = a[j]; a[j] = v; } };
/** The cosine of the latitude of the row `v` of the tile `id`. */
const cosLat = (id: TileID, v: number) => 1 / Math.cosh(Math.PI * (1 - 2 * (id.y + v / EXTENT) / 2 ** id.z));
/**
 * The length on the ground of the step (du, dv) from (u, v) of the tile of `it`, in units of the tile: with the shape `sm`
 * of a flat projection (see `followLine`), its length in the tile over the length of the step along.
 */
function onGround(tr: Transform, it: RenderItem<unknown>, sm: number[] | undefined, u: number, v: number, du: number, dv: number) {
    const d = Math.hypot(du, dv), g = sm && d ? groundSteps(stretchIn(tr, it, u + du / 2, v + dv / 2), du / d, dv / d) : undefined;
    return d / (g ? Math.hypot(g[0], g[1]) : 1);
}
/**
 * Text along a line in a column (#3967), as the vertical shaping of a line label of MapLibre GL JS (`determineLineVerticals`):
 * writes into `vu` 1 for each glyph of `line` that stands upright, and into `va` the step of each glyph down the column.
 * An ideograph, kana or Hangul stands upright, and so do the digits and the capitals of a run of other characters between
 * them that is a number ("21", "1-2") or a code of up to three capitals and digits ("JR", "A1"). An upright glyph takes one em
 * (times its "font-scale"), and a glyph on its side its advance. The vertical form of punctuation (`ShapedLine.up`) stands
 * upright too. Returns false when no glyph stands upright.
 */
export function columnSteps(line: ShapedLine, va: number[], vu: number[]): boolean {
    const cs = line.chars, n = cs.length;
    let any = false;
    for (let i = 0; i < n; i++) { vu[i] = UPRIGHT.test(cs[i]) || line.up?.includes(i) ? 1 : 0; if (vu[i]) any = true; }
    if (!any) return false;
    // (A run ends at an upright character, at whitespace and at an image of the text, which is a private-use character.)
    for (let i = 0, j = 0; i < n; i = Math.max(j, i + 1)) {
        for (j = i; j < n && !vu[j] && !/[\s\uE000-\uF8FF]/.test(cs[j]); j++);
        let digit = false, number = true, code = j - i <= 3;
        for (let k = i; k < j; k++) {
            const d = /\p{Nd}/u.test(cs[k]);
            digit ||= d; number &&= d || /[\p{P}\p{S}]/u.test(cs[k]); code &&= d || /\p{Lu}/u.test(cs[k]);
        }
        if ((digit && number) || code) for (let k = i; k < j; k++) if (/[\p{Nd}\p{Lu}]/u.test(cs[k])) vu[k] = 1;
    }
    va.length = vu.length = n;
    for (let i = 0; i < n; i++) va[i] = vu[i] ? EM * (line.glyphs?.[i]?.scale ?? 1) : line.advances[i];
    return true;
}
/** The length of `line` in a column (see `columnSteps`), with `spacingEm` between glyphs; undefined when no glyph stands upright. */
function columnLength(line: ShapedLine, spacingEm: number): number | undefined {
    const va: number[] = [], vu: number[] = [];
    return columnSteps(line, va, vu) ? va.reduce((w, a) => w + a, spacingEm * EM * (va.length - 1)) : undefined;
}
/**
 * The length of `shaped` in columns, as the vertical shaping of a line label of MapLibre GL JS measures it (`shapeLines`),
 * for text whose punctuation needs no vertical form (else see `columnsLength` in vertical.ts):
 * the longest of its lines, each in a column (see `columnLength`), or with its horizontal width when no glyph of it stands
 * upright. An image lies on its side in the column and takes its width, and a glyph of a section takes its "font-scale".
 */
function columnsLength(shaped: Shaped, spacingEm: number): number {
    let length = 0, any = false;
    for (const line of shaped.lines) {
        const c = columnLength(line, spacingEm);
        if (c !== undefined) any = true;
        length = Math.max(length, c ?? line.width);
    }
    return any ? length : shaped.width;
}
/** The x on the screen of the point at the distance `d` along the first `n` points of the line (`xs`, with the distances `cum`; also the y with `ys`). */
function xAt(xs: readonly number[], cum: readonly number[], n: number, d: number) {
    let i = 1;
    while (i < n - 1 && cum[i] < d) i++;
    const len = cum[i] - cum[i - 1];
    return xs[i - 1] + (xs[i] - xs[i - 1]) * (len ? (d - cum[i - 1]) / len : 0);
}
/**
 * Writes into (`px`, `py`) the first `n` points of the line (`xs`, `ys`) moved across it by `shift`, to the right of its
 * direction for a positive `shift` (see `followLine`). Each piece of the line moves across itself, and at a point of the
 * line two moved pieces meet where they cross. As in MapLibre GL JS (`findOffsetIntersectionPoint`), a point where the
 * line turns straight back takes the move of the piece before it. (`ax`, `ay` is the normal of the piece before the
 * point, and `bx`, `by` that of the piece after it. A piece shorter than a millionth of a unit, as where the anchor is
 * also a point of the line, has no direction: both of its ends take the meeting point of the pieces around it.)
 * With `shape`, the points are in the tile, and the normal of a piece is the step across it of `groundSteps`, with the
 * shape of the plane at the middle of the piece: in a flat projection that is not conformal, a unit of the tile across
 * the line is longer or shorter on the ground than along it (#4006).
 */
function offsetLine(xs: readonly number[], ys: readonly number[], px: number[], py: number[], n: number, shift: number, shape?: (u: number, v: number) => number[] | undefined) {
    for (let i = 0, ax = 0, ay = 0; i < n; i++) {
        let bx = ax, by = ay, j = i, d = 0;
        while (j < n - 1 && (d = Math.hypot(xs[j + 1] - xs[j], ys[j + 1] - ys[j])) <= 1e-6) j++;
        if (j < n - 1) [, , bx, by] = groundSteps(shape?.((xs[j] + xs[j + 1]) / 2, (ys[j] + ys[j + 1]) / 2), (xs[j + 1] - xs[j]) / d, (ys[j + 1] - ys[j]) / d);
        if (!i) { ax = bx; ay = by; }
        const c = 1 + (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1), f = c > 1e-6 ? shift / c : 0;
        px[i] = xs[i] + (f ? (ax + bx) * f : ax * shift); py[i] = ys[i] + (f ? (ay + by) * f : ay * shift);
        if (j === i) { ax = bx; ay = by; }
    }
}
/** Whether the point (u, v) of the tile `id` is behind the horizon of the globe. */
const hiddenAt = (tr: Transform, id: TileID, u: number, v: number) => {
    const z = 2 ** id.z;
    return !!tr.globeness && tr.globe!.hidden(tr, (id.x + u / EXTENT) / z, (id.y + v / EXTENT) / z);
};

/** The point in work in `stretchOf`. */
const PT: [number, number, number] = [0, 0, 0];
/**
 * The stretch of the line of `l` (`LabelSrc.spot`) with `need` pixels of the screen on each side of the anchor, or up to the
 * first point that is near or behind the camera: its points with the anchor among them, the index of the anchor, and whether
 * the line goes on before and after the stretch.
 */
function stretchOf(tr: Transform, id: TileID, l: LabelSrc, need: number): [number[], number, boolean, boolean] {
    const line = l.path!, [u0, v0] = l.spot!, n = line.length / 2, near = tr.cameraDistance / 100;
    const walk = (i: number, step: number, out: number[]) => {
        for (let [x, y] = tr.projectTile(id, u0, v0), left = need; i >= 0 && i < n && left > 0; i += step) {
            const u = line[i * 2], v = line[i * 2 + 1];
            if (u === u0 && v === v0) continue;
            const [px, py, depth] = tr.projectTile(id, u, v, undefined, PT);
            // (In the order of the pairs of `out` after it is reversed, before the anchor.)
            out.push(step < 0 ? v : u, step < 0 ? u : v);
            if (depth < near) break;
            left -= hypot(px - x, py - y); x = px; y = py;
        }
        return i >= 0 && i < n;
    };
    const path: number[] = [], before = walk(l.pathIndex! - 1, -1, path), index = path.length / 2;
    path.reverse().push(u0, v0);
    return [path, index, before, walk(l.pathIndex!, 1, path)];
}

/**
 * Lays one line of text along a label's path. Returns each glyph's start point (relative to the anchor) and angle, plus
 * collision circles, or null when the text does not fit. As in MapLibre GL JS, `text-max-angle` is tested only where the
 * anchors are found (`anchorDistances`), and not here (#1017). `fit` scales each glyph about its place on the line, for a
 * glyph drawn at another size than the one that places it. `F` has the lists that it writes into (see `LineLists`).
 * `circles` is how many times as large as `s` the text of the circles is (see `K` in `placing`): with 0 the result has no
 * circles (a frame between placements, see `moveLabel`). Where the text stands in a column, it is `line.column` when there is one
 * (the text with the vertical form of its punctuation), and `col` is true.
 * With `drawn`, for a query, the circles lie where the text is drawn, and not where they take space, for text that turns over (#5787) or
 * that `text-anchor` puts above or below the line (#6052) or that `text-rotate` turns, and along the longest row for text whose first or last row
 * is shorter (#6069): `over` is whether the text does one of these.
 */
function followLine(
    tr: Transform, it: RenderItem<unknown>, l: LabelSrc, sh: Shaped, s: number, ax: number, ay: number, w: number, flat = 0, fit = 1, up = false,
    F = new LineLists(), circles = 1, drawn = false,
): {curve: number[]; ground?: number[]; second?: number[]; boxes: Circle[]; nc?: number; ng?: number; col: boolean; over?: boolean} | null {
    // (On the globe, and not in a flat projection, the path of the text is divided as in MapLibre GL JS: see `globePath` in globe.ts.
    // Text on the screen is then spaced along the curve of the sphere, and not along the chords between the points of the
    // line (#4799). The glyphs of text on the ground also have the second order of the sphere: see `glyphSecond` in globe.ts.)
    const sphere = tr.globeness > 0 && !tr.globe!.stretch;
    // (Text that faces the screen has the whole line: here it takes the stretch that it can reach. That is half of the text on
    // each side of the anchor, or all of it with `text-anchor` left or right, a glyph that stands upright in a column being an
    // em long, and `text-letter-spacing`; then `text-offset` along the line, the bends of a line that `text-offset` moves, and an em to spare. In pixels.)
    const cut = l.spot && stretchOf(tr, it.id, l, ((UPRIGHT.test(l.text!) ? Math.max(sh.width, EM * l.text!.length * (1 + Math.max(0, l.spacing))) : sh.width) * (side(l.anchor, 1, false) ? 1 : .5) + EM * (1 + Math.abs(l.offset[0]) + 4 * Math.abs(l.offset[1]))) * s);
    const of = cut ? {path: cut[0], pathIndex: cut[1]} as LabelSrc : l;
    const [path, pathIndex] = sphere ? tr.globe!.globePath(of, it.id.z) : [of.path!, of.pathIndex!], n = path.length / 2;
    // On the globe the ground has the scale of the sphere at the anchor (MapLibre GL JS's `getPitchedTextCorrection`):
    // the cosine of the latitude of the anchor over that of the center, mixed with Mercator by the globeness.
    const round = flat ? tr.globeness : 0, anchorCos = cosLat(it.id, l.y);
    const g = round ? 1 + round * (anchorCos / Math.cos(Math.min(Math.abs(tr.lat), 85.051129) * Math.PI / 180) - 1) : 1;
    // In a flat projection the glyphs on the ground keep their shape (see `groundSteps`), with the shape of the plane
    // where each one is: a length on the ground along the line is its length in the tile over the length of the step
    // along (`onGround`). (`reach`, the largest singular value of the shape at the anchor, is about the most that this can
    // lengthen the line, for the first test of the length.)
    const sm = flat ? stretchIn(tr, it, l.x, l.y) : undefined, q = sm ? sm[0] ** 2 + sm[1] ** 2 + sm[2] ** 2 + sm[3] ** 2 : 0;
    const reach = sm ? Math.sqrt((q + Math.sqrt(Math.max(0, q * q - 4 * (sm[0] * sm[3] - sm[1] * sm[2]) ** 2))) / 2) : 1;
    // Most text that comes here does not fit its line at this zoom, so the length is tested first, before the points
    // are projected. The length on the screen (or on the ground, for a tilted map or the globe) is the length in the
    // tile times `it.scale` (and `g`). (The exact test below decides the cases within a thousandth of a pixel.) As in
    // MapLibre GL JS (`placeGlyphAlongLine`), the line has to reach the center of the first and of the last glyph, not
    // their outer edges (#2662).
    let before = 0, total = 0;
    for (let i = 1; i < n; i++) { const d = hypot(path[i * 2] - path[i * 2 - 2], path[i * 2 + 1] - path[i * 2 - 1]); total += d; if (i <= pathIndex) before += d; }
    // (As in MapLibre GL JS, each row of the text follows the line, moved across it by its place in the text (#5535).)
    // (An empty row has only its height. The text runs from the first to the last row that has glyphs, `inked` (#6064).)
    const rows = sh.lines, inked = rows[1] ? rows.filter(r => r.chars.length) : rows, top = inked[0], shift = (1 + l.justify) / 2, last = inked[inked.length - 1];
    let line = top, ad = inked[1] ? rows.flatMap(r => r.advances) : line.advances;
    const edge = Math.min(ad[0], ad[ad.length - 1]) * s;
    // (Text that `text-offset` moves across the line follows the moved line, which is longer than the line outside a
    // bend: the exact test below decides it.)
    if (!l.offset[1] && !l.offset[0] && Math.min(cut?.[2] ? Infinity : before, cut?.[3] ? Infinity : total - before) * it.scale * g * reach < (w - edge) * (flat || s) / s / 2 - 1e-3) return null;
    // The points of the line: on the screen, and in the tile (for lengths on the ground). (The lists of `F` have the first
    // `n` points; they are written by index and never shortened, so that they keep their room from one label to the next.)
    const xs = F.xs, ys = F.ys, us = F.us, vs = F.vs, cum = F.cum, Q = F.q, SG = F.sg;
    if (F.xy.length < n * 2) { F.xy = new Float64Array(n * 3); F.to = new Float64Array(n * 9 / 2); }
    const I = F.xy, O = F.to, project = (U: number[], V: number[], X: number[], Y: number[]) => {
        for (let i = 0; i < n; i++) { I[i * 2] = U[i]; I[i * 2 + 1] = V[i]; }
        tr.projectPoints(it.id, I, n, O);
        for (let i = 0; i < n; i++) { X[i] = O[i * 3]; Y[i] = O[i * 3 + 1]; }
    };
    for (let i = 0; i < n; i++) { us[i] = path[i * 2]; vs[i] = path[i * 2 + 1]; }
    project(us, vs, xs, ys);
    // (On a tilted map the line of text on the screen can go on behind the camera. From the first such point on, its points move to
    // the place just in front of the camera on the piece that ends there: `projectTruncatedLineSegmentToLabelPlane` of MapLibre GL JS.)
    if (!flat) for (const step of [1, -1]) {
        const e = tr.cameraDistance / 100;
        let i = pathIndex + step;
        while (i >= 0 && i < n && O[i * 3 + 2] >= e) i += step;
        if (i < 0 || i >= n) continue;
        const j = i - step, t = (O[j * 3 + 2] - e) / (O[j * 3 + 2] - O[i * 3 + 2]), u = us[j] + (us[i] - us[j]) * t, v = vs[j] + (vs[i] - vs[j]) * t, [x, y] = tr.projectTile(it.id, u, v);
        for (; i >= 0 && i < n; i += step) { us[i] = u; vs[i] = v; xs[i] = x; ys[i] = y; }
    }
    let anchorIndex = pathIndex;
    // Distances along the line. Flat text is measured on the ground, in pixels of the map without tilt: each glyph then
    // takes the length on the screen that its piece of ground has.
    const k = flat && it.scale * g, size = flat || s;
    const bend = sphere && !!k;
    const measure = (X: number[], Y: number[], U: number[], V: number[]) => {
        cum[0] = 0;
        for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + (sm ? onGround(tr, it, sm, U[i - 1], V[i - 1], U[i] - U[i - 1], V[i] - V[i - 1]) * k : k ? hypot(U[i] - U[i - 1], V[i] - V[i - 1]) * k : hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]));
    };
    // As in MapLibre GL JS (`placeGlyphAlongLine`, `findOffsetIntersectionPoint`), text that `text-offset` moves across
    // the line is spaced along the moved line, which is shorter than the line inside a bend and longer outside it. Each
    // glyph keeps the direction of its piece of the line. Text on the screen moves the line on the screen (`px`, `py`),
    // and text on the ground moves it on the ground, in the tile (`mu`, `mv`, by `shift` over `k` units of the tile), as
    // MapLibre GL JS moves it in the plane of the label (#4006). (`px`, `py` are then the moved points on the screen.)
    // (`text-offset` keeps its side of the line and its direction along it when the path runs the other way, as in
    // MapLibre GL JS, where the offset is that of the line and not of the text (#4005).)
    let px = xs, py = ys, mu = us, mv = vs;
    const moved = l.offset[1] !== 0, moveBy = (shift: number) => {
        px = F.ox; py = F.oy;
        if (k) {
            mu = F.ou; mv = F.ov;
            offsetLine(us, vs, mu, mv, n, shift / k, sm && ((u, v) => stretchIn(tr, it, u, v)));
            project(mu, mv, px, py);
        } else offsetLine(xs, ys, px, py, n, shift);
        measure(px, py, mu, mv);
    };
    if (moved) moveBy(l.offset[1] * EM * size);
    else measure(xs, ys, us, vs);
    w *= size / s;
    // (`text-anchor` left or right puts the text after or before the anchor on the line, as `shapeText` of MapLibre GL JS does with its horizontal alignment, #2698.)
    const at0 = .5 - side(l.anchor, .5, false), spacing = l.spacing * EM * size;
    // (`lead` and `span` are of the first glyph of the first row and the last glyph of the last row.)
    let lead = w * at0 - (sh.width - line.width) * shift * size, span = (last.width + (line.width - last.width) * shift - (ad[ad.length - 1] + ad[0]) / 2) * size;
    const lead0 = lead, span0 = span;
    // Text should read left to right (`text-keep-upright`): as in MapLibre GL JS (`requiresOrientationChange`), the path
    // runs the other way when the center of the last glyph is left of that of the first on the screen (#3091).
    // Without it, the text follows the direction of the line.
    // Text with a character that stands upright in a column goes into a column where the line is steeper than 45 degrees
    // between those two centers on the screen, as in MapLibre GL JS (#3967; there |dy| > |dx| times the aspect ratio in clip
    // space, which is the same test in pixels). Its upright glyphs then stand upright on the line, one em apart (see
    // `columnSteps`), and the column reads down: the path runs the other way when the first glyph is below the last.
    // The two centers are those of the text laid out in the direction of the line, with `text-offset` along the moved
    // line, as MapLibre GL JS places them before it decides (`placeFirstAndLastGlyph`): near a bend the moved line turns
    // where the line does not (#4030).
    // A single glyph has one center: as in MapLibre GL JS, its direction is that of the line from the anchor to the next
    // point of the line (#4005).
    let col = false, flip = false, late = 0;
    if (l.keepUpright) {
        const one = ad.length === 1, along = l.offset[0] * EM * size;
        let first = cum[anchorIndex] - lead + along + ad[0] * size / 2, p0 = first, p1 = first + span;
        // (`X`, `Y`: the line whose points the test compares, the moved line for text of several glyphs.)
        const X = one ? xs : px, Y = one ? ys : py, a1 = Math.min(anchorIndex + 1, n - 1);
        const at = (A: number[], d: number, i: number) => one ? A[i] : xAt(A, cum, n, d);
        const x0 = at(X, p0, anchorIndex), x1 = at(X, p1, a1);
        let dir = X;
        if (!up && !inked[1] && Math.abs(at(Y, p1, a1) - at(Y, p0, anchorIndex)) > Math.abs(x1 - x0) && columnSteps(line = line.column ?? line, F.va, F.vu)) {
            col = true; ad = F.va; dir = Y;
            let len = 0;
            for (let i = 0; i < ad.length; i++) len += ad[i] * size + (i ? spacing : 0);
            // (As in MapLibre GL JS (`justifyLine`), the column is centered with the advance of its last glyph and not with its step down the column, #6128.)
            late = (ad[ad.length - 1] - line.advances[ad.length - 1]) * shift * size;
            span = len - (ad[0] + ad[ad.length - 1]) * size / 2; lead = len * at0 - late; first = cum[anchorIndex] - lead + along + ad[0] * size / 2;
            p0 = first; p1 = first + span;
        }
        if (at(dir, p1, a1) < at(dir, p0, anchorIndex)) {
            flip = true;
            reverseFirst(xs, n); reverseFirst(ys, n); reverseFirst(us, n); reverseFirst(vs, n); anchorIndex = n - 1 - anchorIndex;
            if (moved) moveBy(-l.offset[1] * EM * size);
            else {
                const end = cum[n - 1];
                reverseFirst(cum, n);
                for (let i = 0; i < n; i++) cum[i] = end - cum[i];
            }
        }
    }
    const em = (flip ? -EM : EM) * size;
    const start = cum[anchorIndex] - lead + l.offset[0] * em, lastStart = start + span - (ad[ad.length - 1] - ad[0]) * size / 2;
    // (Not enough line for the text at this zoom: the center of the first or of the last glyph is beyond an end of the line.)
    if (start + ad[0] * size / 2 < 0 || lastStart + ad[ad.length - 1] * size / 2 > cum[n - 1]) return null;
    // On the globe, text on the screen with a glyph behind the horizon is hidden, as in MapLibre GL JS (#1996). MapLibre
    // tests the vertices of the label line, which it divides on the globe (see `globePath`), and the test of the point
    // under each glyph (in the tile, at its place along the piece of the divided line) gives nearly the same result: both
    // hide the label of the meridian of the check of #1996 from 22° N. Text on the ground is placed also when some of its
    // glyphs are behind the horizon, as in MapLibre GL JS (#2669): it takes space only with the longest run of glyphs in
    // front, and the glyphs behind are not drawn.
    // (The baseline drops so that the text is centered on the line. It is a part of the glyph, which is `fit` times as
    // large; `text-offset` is a part of the spacing, as in MapLibre GL JS.)
    // (The vertical part of `text-anchor` moves the text across the line by half a line height, as `shapeText` of
    // MapLibre GL JS does with its vertical alignment: "bottom" puts the text above the line (#3155). The circles stay
    // on the line, as in MapLibre GL JS, where this shift is a part of the glyphs and not of the line offset. Those of a query, `seen`, move with the text.
    // The circles reach from the first glyph of the first row to the last glyph of the last row, as in MapLibre GL JS, and those of a query
    // along the longest row, which covers the others, because the rows are centered (#6069).)
    // (`text-rotate` turns each glyph about a point 17 units (times its font-scale) above the middle of its row (see `textQuads` in gl.ts), which moves
    // its middle by (`turnX`, `turnY`) along and across the line. The circles of a query move so too.)
    const v = side(l.anchor, .5, true), over = flip || !!v || !!l.rotate || !!late || col && !!(rows[1] || top.scale) || top.width < sh.width || last.width < sh.width, seen = drawn && over;
    // (A line of rich text puts its baseline where the same line at a point has it (`lineMiddle`): a line with a larger
    // "font-scale" is taller, and its baseline is lower, as in MapLibre GL JS (`shapeLines`, `align`; #4143).)
    // (`lane`: how far the vertical part of `text-anchor` (#6073) and the empty rows (#6064) move the one row of a column across
    // the line, as in MapLibre GL JS.)
    // (In a row of a column with a section of another "font-scale" (`m`: the largest one), MapLibre GL JS puts each glyph that stands
    // upright at one side of the row: `less` is how much smaller than the largest it is, and `lower` is the part of `m` in `lineMiddle`. #6097.
    // With an image in the row, that side is at the width of the widest image, where `lineMiddle` has the height of the tallest: `wide` is the difference. #6130.)
    let drop = 0, away = 0, row = 0, next = 0, lane = 0, m = 1, lower = 0, wide = 0, high = EM;
    // (The first `nc`, `ng`, `nm` and `ns` numbers of these lists: `mids` has the center of each glyph, and `at` its distance along the line.)
    const curve = F.curve, ground = F.ground, second = F.second, mids = F.mids, at = F.at;
    let nc = 0, ng = 0, nm = 0, ns = 0;
    // (The first glyph and the length of the longest run of glyphs in front of the horizon, and of the current run.)
    let seg = 1, pen = start, bx = 0, by = 0, from = 0, most = 0, run = 0, counts = true;
    for (let i = 0; i < ad.length; i++) {
        for (; i === next && row < rows.length; row++) {
            const r = rows[row];
            if (seen) { run = 0; counts = r.width === sh.width; }
            seg = 1; pen = start + (top.width - r.width) * shift * size; next += r.advances.length;
            away = k && !col && (up || !bend) ? (lineMiddle(sh, row) + v * sh.height) * size : 0;
            drop = (lineMiddle(sh, row) + v * sh.height + BASELINE * EM * (r.scale ?? 1)) * size - away;
            m = r.scale ?? 1; lower = sh.lineHeight / 2 * (1 - m); wide = 0; high = EM * m;
            if (col && sh.images) {
                let w = high;
                for (const g of line.glyphs!) if (g.image) { w = Math.max(w, g.advance / (g.scale ?? 1)); high = Math.max(high, g.imageHeight!); }
                wide = w - high;
            }
            lane = col ? (lineMiddle(sh, row) + v * sh.height) * size : 0;
        }
        const a = ad[i] * size, mid = pen + a / 2;
        // (A glyph at a point of the line takes the direction of the piece that ends there, as in MapLibre GL JS
        // (`placeGlyphAlongLine`), and a piece of no length has none. The only glyph of a line, as a word of Arabic that the
        // browser shapes, is at the anchor, where the rounded anchor bends the line: an error of 1e-14 px chose the piece
        // after it in some frames, and the text turned back and forth by the bend while the map rotated, #4511.)
        while (seg < n - 1 && (cum[seg] < mid - 1e-6 || cum[seg] === cum[seg - 1])) seg++;
        const len = cum[seg] - cum[seg - 1] || 1, t = mid - cum[seg - 1];
        let upright: number[] | undefined;
        const sl = hypot(xs[seg] - xs[seg - 1], ys[seg] - ys[seg - 1]) || 1;
        let dx = (xs[seg] - xs[seg - 1]) / sl, dy = (ys[seg] - ys[seg - 1]) / sl, cx = px[seg - 1] + (px[seg] - px[seg - 1]) * t / len, cy = py[seg - 1] + (py[seg] - py[seg - 1]) * t / len;
        let pu = mu[seg - 1] + (mu[seg] - mu[seg - 1]) * t / len, pv = mv[seg - 1] + (mv[seg] - mv[seg - 1]) * t / len;
        const hidden = !!tr.globeness && hiddenAt(tr, it.id, pu, pv);
        if (hidden && !k) return null;
        const mx = cx, my = cy;
        run = hidden ? 0 : run + 1;
        if (counts && run > most) most = run, from = nm / 2 - run + 1;
        if (k) {
            // Text on the ground: the place of the glyph on the ground, and where one step along the line and one step
            // across it go on the screen from there. (The perspective changes along a piece of the line: one size for
            // the whole piece made the size of the letters jump at each point of the line.)
            // (Across the line the step is that of `groundSteps`, as long as the step along on the plane. In a flat projection
            // the steps are short, because the shape of the plane changes with the latitude faster than the sphere does.)
            // (The step along has the direction of the piece of the line and the length in the tile of one unit along the
            // moved piece.)
            const r = hypot(mu[seg] - mu[seg - 1], mv[seg] - mv[seg - 1]) / (hypot(us[seg] - us[seg - 1], vs[seg] - vs[seg - 1]) || 1) / len;
            const tu = (us[seg] - us[seg - 1]) * r, tv = (vs[seg] - vs[seg - 1]) * r, e = sm ? 1 : 16, tl = hypot(tu, tv), c = tu / (tl || 1), t1 = tv / (tl || 1);
            // (Without the shape of a plane, `groundSteps` is (c, t1) and (-t1, c).)
            const G = sm && groundSteps(stretchIn(tr, it, pu, pv), c, t1), vx = G ? G[2] : -t1, vy = G ? G[3] : c, j = tl && tl / hypot(G ? G[0] : c, G ? G[1] : t1) * e;
            // (On the sphere the steps go to both sides of the glyph, and their mean is the step at the glyph, as in
            // `groundFrame`. A step of `e` pixels to one side is far from the glyph on the globe at a low zoom: a step across a
            // line at 40 degrees south toward the pole made the glyphs 20% shorter than MapLibre GL JS draws them, #4790.
            // Elsewhere the steps go to one side, toward the camera across the line: at a high pitch MapLibre GL JS draws the
            // glyphs lower and taller than the mean step gives, and at pitch 85 the mean step had 24% less ink than MapLibre
            // GL JS and the one-sided step 0.4% less, #4798.)
            const m = heightAt(tr, it, pu, pv), L = round ? 1 + round * (anchorCos / cosLat(it.id, pv) - 1) : 1;
            // (The middle of a row away from the line, `away`, is a point of the ground of its own, with the perspective there: with that
            // of the line, the second row was a pixel or two off at a pitch of 60, #5587. On the globe the second order below has it.)
            if (away) {
                const b = tr.turn * Math.PI / 180, U = up ? groundSteps(sm && stretchIn(tr, it, pu, pv), Math.cos(b), Math.sin(b)) : undefined, d = away * fit * L / (U ? k : e);
                pu += (U ? U[2] : vx * j) * d; pv += (U ? U[3] : vy * j) * d;
            }
            I[0] = pu; I[1] = pv; I[2] = pu + tu * e; I[3] = pv + tv * e; I[4] = pu + vx * j; I[5] = pv + vy * j;
            if (sphere) { I[6] = pu - tu * e; I[7] = pv - tv * e; I[8] = pu - vx * j; I[9] = pv - vy * j; }
            tr.projectPoints(it.id, I, sphere ? 5 : 3, O, m);
            const px = O[0], py = O[1], fx = O[3], fy = O[4], qx = O[6], qy = O[7];
            const lx = sphere ? O[9] : 2 * px - fx, ly = sphere ? O[10] : 2 * py - fy, ox = sphere ? O[12] : 2 * px - qx, oy = sphere ? O[13] : 2 * py - qy;
            // (On the globe a step in the tile is shorter on the sphere where the latitude is higher. Each glyph keeps the
            // size at the anchor, as in MapLibre GL JS, also when the text spans many degrees of latitude.)
            const f = L / e / 2;
            cx = px; cy = py; dx = (fx - lx) * f; dy = (fy - ly) * f; bx = (qx - ox) * f; by = (qy - oy) * f;
            // (The second order of the ground at the glyph, for x and y on the screen: `Q[0..1]` along², `Q[2..3]` along times
            // across, `Q[4..5]` across², in pixels of the glyph. MapLibre GL JS projects each corner of a glyph on the
            // ground, so a glyph on the globe is wider and taller on its side toward the center of the globe, and its middle
            // lies nearer to the center than its point on the line: 3 pixels for text of 30 pixels at 40 degrees south at
            // zoom 0, #4790. See `glyphSecond`.)
            if (bend && !up) {
                const [sx, sy] = tr.projectTile(it.id, pu + tu * e + vx * j, pv + tv * e + vy * j, m), w = round * L * L / e / e;
                Q[0] = (fx + lx - 2 * px) / 2 * w; Q[1] = (fy + ly - 2 * py) / 2 * w; Q[2] = (sx - fx - qx + px) * w; Q[3] = (sy - fy - qy + py) * w;
                Q[4] = (qx + ox - 2 * px) / 2 * w; Q[5] = (qy + oy - 2 * py) / 2 * w;
            }
            if (up) {
                // (A glyph that stays upright on the ground lies on the ground unturned by the line, with its baseline along
                // the direction of the ground that is level on the screen, as text at a point with `text-rotation-alignment:
                // viewport` does, and as in MapLibre GL JS (its label plane with `rotateToLine` false, #2915).)
                const r = tr.turn * Math.PI / 180, [gu, gv, gx, gy] = groundSteps(sm && stretchIn(tr, it, pu, pv), Math.cos(r), Math.sin(r)), d = e / k;
                const [rx, ry] = tr.projectTile(it.id, pu + gu * d, pv + gv * d, m), [sx, sy] = tr.projectTile(it.id, pu + gx * d, pv + gy * d, m);
                upright = [(rx - px) * 2 * f, (ry - py) * 2 * f, (sx - px) * 2 * f, (sy - py) * 2 * f];
            }
        }
        if (!k) { bx = -dy; by = dx; }
        // (A glyph that stays upright (`up`) has its center on the line, moved across the line by `text-offset`, and its
        // baseline and its half advance on the axes of the screen.)
        // (On the ground its baseline and its half advance are on the axes of `upright`.)
        let gx = upright ? upright[0] : dx, gy = upright ? upright[1] : dy, hx = upright ? upright[2] : bx, hy = upright ? upright[3] : by;
        const z = line.glyphs?.[i], less = (m - (z?.scale ?? 1)) * EM, across = lane + (col && F.vu[i] ? less + lower + wide : 0) * size;
        if (seen) {
            // (The middle of the whole text at this glyph, and in a column that of the glyph.)
            const d = (col ? across : v * sh.height * size - away) * fit;
            mids[nm++] = cx + (up && !k ? 0 : hx) * d; mids[nm++] = cy + (up && !k ? 1 : hy) * d;
            if (l.rotate) {
                const level = up && !k, r = -17 * (col && F.vu[i] ? 1 : z?.scale ?? 1) * size * fit, turnX = r * Math.sin(l.rotate), turnY = r * (1 - Math.cos(l.rotate));
                mids[nm - 2] += (level ? 1 : gx) * turnX + (level ? 0 : hx) * turnY;
                mids[nm - 1] += (level ? 0 : gy) * turnX + (level ? 1 : hy) * turnY;
            }
        } else { mids[nm++] = away ? mx : cx; mids[nm++] = away ? my : cy; }
        at[i] = mid;
        if (up && !k) { curve[nc++] = cx - a / 2 * fit - ax; curve[nc++] = cy + drop * fit - ay; curve[nc++] = 0; }
        else if (col && F.vu[i]) {
            // (A glyph that stands upright in a column is turned a quarter turn back from the line: its baseline runs against
            // the step across the line, and the step along the line goes down the glyph. The middle of its advance is on the
            // line, and the middle of its em is 10/24 em down its step of one em, 2/24 em before the middle of the step. That
            // is where MapLibre GL JS draws it (`getGlyphQuads`), measured in its images of the render tests of #3967: 0.07 em
            // and 0.12 em gave 35% and 70% more pixels that differ.)
            // (`textQuads` moves the glyph down by its `dy` of horizontal text, which is no part of a column: the terms of `m`, `less` and `high` take it back.
            // `high` is the height of the tallest image or text of the row, within which `vertical-align` moves a section, #6160.)
            let half = line.advances[i] * size / 2 + across, dn = drop - lane - (EM / 12 + 12 * (m - 1) + lower + less / 2 + (high - EM * (z?.scale ?? 1)) * ((z?.align ?? 1) - 1)) * size;
            if (l.rotate) {
                // (MapLibre GL JS turns this glyph about the same point of the line as a glyph on its side: 17 units across the line from the
                // middle of the row, where the middle of its advance would be without the quarter turn. `textQuads` turns each glyph about a
                // point above its own middle, `x` and `y` from that one in the axes of the glyph, so its place moves by the difference, #6096.)
                const x = 17 * size, y = ((line.advances[i] - a / size) / 2 + (17 + BASELINE * EM) * (z?.scale ?? 1) - (z?.dy ?? 0)) * size - dn, c = 1 - Math.cos(l.rotate), t = Math.sin(l.rotate);
                half -= x * c + y * t; dn += y * c - x * t;
            }
            curve[nc++] = cx + (gx * dn + hx * half) * fit - ax; curve[nc++] = cy + (gy * dn + hy * half) * fit - ay;
            if (bend) { tr.globe!.glyphSecond(Q, dn * fit, half * fit, gx, gy, hx, hy, true, SG); curve[nc - 2] += SG[0]; curve[nc - 1] += SG[1]; gx = SG[2]; gy = SG[3]; hx = SG[4]; hy = SG[5]; }
            curve[nc++] = Math.atan2(-hy, -hx);
            if (k) { ground[ng++] = hidden ? 0 : hypot(hx, hy); ground[ng++] = gx; ground[ng++] = gy; }
            if (bend) for (let q = 6; q < 12; q++) second[ns++] = hidden ? 0 : SG[q];
        } else {
            curve[nc++] = cx + (hx * drop - gx * a / 2) * fit - ax; curve[nc++] = cy + (hy * drop - gy * a / 2) * fit - ay;
            if (bend && !upright) { tr.globe!.glyphSecond(Q, -a / 2 * fit, drop * fit, gx, gy, hx, hy, false, SG); curve[nc - 2] += SG[0]; curve[nc - 1] += SG[1]; gx = SG[2]; gy = SG[3]; hx = SG[4]; hy = SG[5]; }
            curve[nc++] = Math.atan2(gy, gx);
        }
        if (k && !(col && F.vu[i])) { ground[ng++] = hidden ? 0 : hypot(gx, gy); ground[ng++] = hx; ground[ng++] = hy; }
        if (bend && !(col && F.vu[i])) for (let q = 6; q < 12; q++) second[ns++] = upright || hidden ? 0 : SG[q];
        pen += a + spacing;
    }
    // (Here `text-padding` stays in pixels of the screen, as MapLibre GL JS adds it to the radius of the circles.)
    if (!most) return null;
    // (In a frame between placements the circles are not needed: see `moveLabel`.)
    if (!circles) return {curve, ground: k ? ground : undefined, second: bend ? second : undefined, boxes: [], nc, ng, col};
    // As in MapLibre GL JS, the circles follow the line itself between the first and the last glyph, through its points,
    // and not the chords between the centers of the glyphs, which cut the corners of a bend (#3091). (With `text-offset`
    // across the line the path is the moved line (`px`, `py`), as MapLibre GL JS applies its line offset to the path, so
    // that the circles lie at the text (#3977), also on the ground (#4006).) A single glyph has a path of one point, twice.
    // The path runs between the centers of the first and the last glyph as MapLibre GL JS lays them out before it turns
    // the text to read left to right (`placeCollisionCircles` asks `placeFirstAndLastGlyph` with `flip` false), measured
    // along the line in the direction of the tile: the advances of the horizontal text from the anchor, `text-anchor` and
    // the `text-offset` along the line. Text that runs the other way thus has its circles moved along the line by half of
    // the difference between the advances of its first and its last glyph (#4142). Where that path does not fit the line,
    // MapLibre GL JS does not place the text. (A query asks for the middles of the drawn glyphs instead: see `seen`.)
    const P = F.path;
    let np = 0;
    if (!seen && most === ad.length) {
        const from = lead0 - top.advances[0] * size / 2, d0 = cum[anchorIndex] + l.offset[0] * em + (flip ? from - span0 : -from), d1 = d0 + span0;
        if (d0 < -1e-3 || d1 > cum[n - 1] + 1e-3) return null;
        // (On the ground an end is projected from its point in the tile, as the center of a glyph is.)
        const end = (d: number) => {
            if (!k) { P[np++] = xAt(px, cum, n, d); P[np++] = xAt(py, cum, n, d); return; }
            const u = xAt(mu, cum, n, d), v = xAt(mv, cum, n, d), p = tr.projectTile(it.id, u, v, heightAt(tr, it, u, v), F.pt);
            P[np++] = p[0]; P[np++] = p[1];
        };
        end(d0);
        for (let i = 1; i < n - 1; i++) if (cum[i] > d0 && cum[i] < d1) { P[np++] = px[i]; P[np++] = py[i]; }
        end(d1);
    } else if (!seen && most > 1) {
        const a0 = at[from], a1 = at[from + most - 1];
        P[np++] = mids[from * 2]; P[np++] = mids[from * 2 + 1];
        for (let i = 1; i < n - 1; i++) if (cum[i] > a0 && cum[i] < a1) { P[np++] = px[i]; P[np++] = py[i]; }
        P[np++] = mids[(from + most) * 2 - 2]; P[np++] = mids[(from + most) * 2 - 1];
    } else {
        for (let i = from * 2; i < (from + most) * 2; i++) P[np++] = mids[i];
        if (most === 1) { P[np++] = P[0]; P[np++] = P[1]; }
    }
    // (The circles of several rows are large, and so are the gaps between them. Those of a query along the longest row overlap, so that they have none: #6069.)
    const boxes = lineCircles(P, sh.height * s / 2 * circles + l.padding, np, F.along, seen && inked[1] ? 1 : undefined);
    return {curve: curve.slice(0, nc), ground: k ? ground.slice(0, ng) : undefined, second: bend ? second.slice(0, ns) : undefined, boxes, col, over};
}

export const FULL_CLIP: [number, number, number, number] = [0, 0, EXTENT, EXTENT];

/**
 * Picks what to draw for the ideal tile set: the tile itself when loaded, otherwise the matching part of a loaded
 * ancestor, otherwise any loaded children. Both the live map and server rendering use this.
 */
export function renderItems<T>(tr: Transform, ideal: TileID[], get: (key: string) => T | undefined): RenderItem<T>[] {
    const items: RenderItem<T>[] = [];
    const push = (id: TileID, clip: [number, number, number, number], tile: T) =>
        items.push({id, matrix: tr.tileMatrix(id), matrix4: tr.tileMatrix4(id), scale: tr.tileScale(id.z), clip, tile});
    for (const id of ideal) {
        const tile = get(id.key);
        if (tile) { push(id, FULL_CLIP, tile); continue; }
        let found = false;
        for (let dz = 1; dz <= id.z && !found; dz++) {
            const z = id.z - dz, x = id.x >> dz, y = id.y >> dz, parent = get(`${z}/${x}/${y}`);
            if (!parent) continue;
            const size = EXTENT / 2 ** dz, cx = (id.x - (x << dz)) * size, cy = (id.y - (y << dz)) * size;
            push({z, x, y, w: id.w, key: `${z}/${x}/${y}`}, [cx, cy, cx + size, cy + size], parent);
            found = true;
        }
        if (found) continue;
        // Zooming out: stand in with whatever deeper tiles are loaded, two levels down at most.
        const below = (z: number, x: number, y: number, depth: number) => {
            for (let i = 0; i < 4; i++) {
                const cz = z + 1, cx = x * 2 + (i & 1), cy = y * 2 + (i >> 1), key = `${cz}/${cx}/${cy}`, child = get(key);
                if (child) push({z: cz, x: cx, y: cy, w: id.w, key}, FULL_CLIP, child);
                else if (depth > 1) below(cz, cx, cy, depth - 1);
            }
        };
        below(id.z, id.x, id.y, 2);
    }
    return items;
}

/** What `groundCorners` of globe.ts takes from this file. */
export const GROUND = {translatedTile, liftOf, flatSize, groundBorder};
