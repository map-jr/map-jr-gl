// Which render-test fixtures render-server.mjs leaves out, and how it compares a run with render-server.json (#3301).
// This file has no browser in it, so that test/unit/render-server.test.ts can test it.

/** A number of the style that is above 0, or an expression, which can be above 0. */
const aboveZero = v => v !== undefined && (typeof v !== 'number' || v > 0);
const typeOf = (style, layer) => style.sources?.[layer.source]?.type;

/**
 * The rows of the table "What the server renderer does not draw" of docs/reference/server.md whose fixtures the run
 * leaves out. `row` is the first cell of the row, word for word: `docMismatches` checks it against the doc. `test`
 * tells whether a style has such a layer. (The rows for PMTiles in `renderFirstView`, for `map.addImage` and for
 * `images` that are not SVG need no rule: `renderToSVG` embeds PMTiles tiles, and a fixture adds an image only with an
 * operation, which leaves it out anyway.)
 */
export const notDrawn = [
    {row: '`color-relief` and `heatmap` layers', test: s => (s.layers ?? []).some(l => ['color-relief', 'heatmap'].includes(l.type))},
    // (Every projection other than Mercator, identity, the globe and vertical-perspective, also at a zoom where the map draws it as Mercator.)
    {row: 'The projections `equal-earth`, `equirectangular` and those of `addProjection`, below the zoom where the map turns them into Mercator', test: s => !!s.projection && !['mercator', 'identity', 'globe', 'vertical-perspective'].includes(s.projection.type)},
    {row: '`raster` layers on `video` and `canvas` sources', test: s => (s.layers ?? []).some(l => l.type === 'raster' && ['video', 'canvas'].includes(typeOf(s, l)))},
    {row: '`raster` layers on an `image` source whose `coordinates` are not a parallelogram on the screen (a view with `pitch` in Mercator, or corners that are not a parallelogram)', test: s => (s.layers ?? []).some(l => l.type === 'raster' && typeOf(s, l) === 'image' && ((s.pitch ?? 0) > 0 && !['globe', 'vertical-perspective'].includes(s.projection?.type) || !parallelogram(s.sources[l.source].coordinates, s.zoom ?? 0)))},
    {row: '`fill-extrusion` layers with a height above 0', test: s => (s.layers ?? []).some(l => l.type === 'fill-extrusion' && aboveZero(l.paint?.['fill-extrusion-height']))},
    {row: '`line-pattern`', test: s => (s.layers ?? []).some(l => l.type === 'line' && l.paint?.['line-pattern'] !== undefined)},
    {row: '`circle-blur` above 0', test: s => (s.layers ?? []).some(l => l.type === 'circle' && aboveZero(l.paint?.['circle-blur']))},
];

/** Whether the third corner of an image is within a pixel of where the map of the other three puts it, at `zoom` without pitch. */
function parallelogram(corners, zoom) {
    if (!Array.isArray(corners) || corners.length !== 4) return false;
    const size = 512 * 2 ** zoom, px = ([lng, lat]) => [(lng + 180) / 360 * size, (180 - 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))) / 360 * size];
    const [a, b, c, d] = corners.map(px);
    return Math.hypot(b[0] + d[0] - a[0] - c[0], b[1] + d[1] - a[1] - c[1]) <= 1;
}

/** The fixtures that are not a plain first view: the run draws only the view that a style gives before any change. */
export const notFirstView = [
    {reason: 'operations (a view after a script)', test: m => (m.operations ?? []).length > 0},
    {reason: 'a debug view (tile boundaries, collision boxes, overdraw or padding)', test: m => !!(m.debug || m.collisionDebug || m.showOverdrawInspector || m.showPadding)},
    {reason: 'a canvas that the harness paints (addFakeCanvas)', test: m => !!m.addFakeCanvas},
    {reason: 'a part of the canvas only (reportWidth, reportHeight)', test: m => m.reportWidth !== undefined || m.reportHeight !== undefined},
];

/**
 * A letter of Arabic (also its presentation forms), or of a CJK script (Han, kana, Hangul, and the punctuation and
 * the full-width forms of CJK). The browser of the run has one Latin font only (see `fontConfig` of
 * render-server.mjs), so that the scores are the same on every machine. Text in these scripts is drawn there as
 * missing glyphs (CJK) or without its letters (Arabic), and a score of such a fixture does not test the drawing of
 * the script (#3315).
 */
export const noFontScripts = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFEFF\u3000-\u30FF\u3400-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]/;

/** The fixtures that the run leaves out because the browser has no font for their text. */
export const noFont = [
    {reason: 'text in Arabic or CJK, for which the browser of the run has no font (#3315)', test: s => noFontScripts.test(JSON.stringify(s))},
];

/**
 * Fixtures whose map picture differs from run to run, so that their score cannot hold a line. Each has the reason and
 * the issue. (Run the fixture ten times to check a new entry: the two scores must differ by more than 0.5 points.)
 */
export const unsteady = {};

/** Why the run leaves out the fixture with this style, or null when it draws it. */
export function leaveOut(style, id) {
    if (id && unsteady[id]) return unsteady[id];
    const meta = style.metadata?.test ?? {};
    return notFirstView.find(r => r.test(meta))?.reason ?? notDrawn.find(r => r.test(style))?.row ?? noFont.find(r => r.test(style))?.reason ?? null;
}

/**
 * The rows of `notDrawn` that the table "What the server renderer does not draw" of the text of server.md does not
 * have, and the rows of that table that no rule names and that `unruled` does not list. Both lists are empty when
 * the rules agree with the doc.
 */
export function docMismatches(doc, unruled = []) {
    const start = doc.indexOf('| Not drawn |', doc.indexOf('## What the server renderer does not draw'));
    const table = start < 0 ? [] : doc.slice(start).split('\n').slice(2);
    const rows = table.slice(0, table.findIndex(line => !line.startsWith('|'))).map(line => line.split(' | ')[0].slice(2));
    return {missing: notDrawn.map(r => r.row).filter(r => !rows.includes(r)), unknown: rows.filter(r => !notDrawn.some(n => n.row === r) && !unruled.some(u => r.startsWith(u)))};
}

/** The rows of the table of server.md that need no rule, by their start (see the comment of `notDrawn`). */
export const unruled = ['`raster` layers on a PMTiles archive', 'Images that a page adds with `map.addImage`', 'Images of `images` that are not SVG'];

/**
 * How many points of percent a score can rise above its line before the run counts it as worse. Text and the edges of
 * shapes differ a little from run to run with the load of the machine (measured: in pairs of full runs on one machine, a score moved by at most 0.3 points, in at most one fixture of a run).
 */
export const TOLERANCE = 0.5;

/**
 * Compares the scores of a run (percent of pixels that differ, or 'error') with the lines of render-server.json.
 * Returns `{worse, better, lines, fail}`. A fixture that the file does not have is printed and does not fail.
 */
export function compareScores(before, scores) {
    const worse = [], better = [], lines = [];
    for (const [id, now] of Object.entries(scores)) {
        const was = before[id];
        if (was === undefined) { lines.push(`NEW: ${id} is ${show(now)}; render-server.json has no line for it. Run with --write to add it.`); continue; }
        if (now === was) continue;
        if (now === 'error' || (was !== 'error' && now > was + TOLERANCE)) worse.push({id, was, now});
        else if (was === 'error' || now < was - TOLERANCE) better.push({id, was, now});
    }
    lines.push(...worse.map(t => `WORSE: ${t.id} is ${show(t.now)}, and its line in render-server.json is ${show(t.was)}.`));
    lines.push(...better.map(t => `BETTER: ${t.id} is ${show(t.now)}, and its line in render-server.json is ${show(t.was)}. Run with --write to commit it.`));
    if (worse.length) lines.push(`FAIL: ${worse.length} fixture${worse.length === 1 ? ' is' : 's are'} worse than ${worse.length === 1 ? 'its line' : 'their lines'} in render-server.json: ${worse.map(t => t.id).join(', ')}. Fix the cause, or, when the change is accepted, write the new line${worse.length === 1 ? '' : 's'} with --write --lower=<id,id> and say why in the pull request.`);
    return {worse, better, lines, fail: worse.length > 0};
}

const show = s => s === 'error' ? 'error' : `${s.toFixed(1)}%`;

/**
 * The new text of render-server.json for a run with --write, or the reason not to write it. A score that is worse than
 * its line is written only when `lower` names its fixture, and a score within `TOLERANCE` of its line is not written. The lines of fixtures that the run did not draw stay, except
 * in a run of all fixtures (`full`), which also removes the lines of fixtures that it leaves out.
 */
export function scoreLines(before, scores, verdict, lower = [], full = false) {
    const refused = verdict.worse.filter(t => !lower.includes(t.id)).map(t => t.id);
    if (refused.length) return {error: `[render-server] Not writing render-server.json: ${refused.join(', ')} ${refused.length === 1 ? 'is' : 'are'} worse than ${refused.length === 1 ? 'its line' : 'their lines'}. Fix the cause, or name ${refused.length === 1 ? 'it' : 'them'} in --lower=<id,id> and leave the pull request open for the owner.`};
    // (A score within the tolerance of its line keeps the line, so that a pull request changes only the lines that moved.)
    const kept = Object.fromEntries(Object.entries(scores).map(([id, now]) => [id, typeof now === 'number' && typeof before[id] === 'number' && Math.abs(now - before[id]) <= TOLERANCE ? before[id] : now]));
    const out = full ? kept : {...before, ...kept};
    const ids = Object.keys(out).sort((x, y) => x < y ? -1 : x > y ? 1 : 0);
    return {text: '{\n' + ids.map(id => `${JSON.stringify(id)}: ${JSON.stringify(out[id])}`).join(',\n') + '\n}\n'};
}
