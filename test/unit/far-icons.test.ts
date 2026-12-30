// On a tilted map, a far symbol whose icon may always overlap keeps its icon, as in MapLibre GL JS (`alwaysShowIcon`): it was hidden with the
// far labels, and a query found it all the same (#5753). The symbols here are among the labels, and not in the buffers of the tile.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems, tooFar} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 10, x = 520, y = 400, n = 2 ** z, id = {z, x, y, w: 0, key: `${z}/${x}/${y}`};
const at = (v: number) => [(x + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v) / n))) * 180 / Math.PI] as [number, number];
const camera = (projection: string, pitch: number) => {
    const tr = new Transform();
    tr.width = 600; tr.height = 400; tr.maxPitch = 85;
    if (projection !== 'mercator') { tr.globe = (projection === 'globe' ? globe : {...globe, ...of(projection)}) as unknown as Transform['globe']; tr.globeStops = [0, 1]; }
    tr.set(at(0.8), 14, 0, pitch);
    return tr;
};
/** Points north of the center by multiples of the distance of the camera: behind it, near, far away, and beyond the far plane (at a pitch of 75). */
const rows = {behind: -2, near: 1, far: 4.6, beyond: 7}, names = Object.keys(rows);
const over = {'icon-allow-overlap': true}, text = {'text-field': ['get', 'n']};
/** For each layout: what is drawn far away (`i` the icon, `t` the text), and beyond the far plane (which only a flat map has). */
const cases: Record<string, [Record<string, unknown>, string, string, ((row: string) => boolean)?]> = {
    'icon-allow-overlap': [over, 'i', 'i'],
    'icon-overlap: always': [{'icon-overlap': 'always'}, 'i', 'i'],
    'icon-overlap: cooperative': [{'icon-overlap': 'cooperative'}, '', ''],
    'with icon-ignore-placement': [{...over, 'icon-ignore-placement': true}, 'i', 'i'],
    'only icon-ignore-placement': [{'icon-ignore-placement': true}, '', ''],
    'on the ground': [{...over, 'icon-pitch-alignment': 'map'}, 'i', ''],
    'with text': [{...text, ...over}, '', ''],
    'with text-optional': [{...text, ...over, 'text-optional': true}, 'i', 'i'],
    'with icon-optional': [{...text, ...over, 'icon-optional': true}, '', ''],
    'with text-allow-overlap': [{...text, ...over, 'text-allow-overlap': true}, 'it', 'it'],
    'only text-allow-overlap': [{...text, 'text-allow-overlap': true}, '', ''],
    'fitted to optional text': [{...text, ...over, 'text-optional': true, 'icon-text-fit': 'both'}, 'i', 'i'],
    // (A far label gets no anchor of a list, so its text is hidden, and so is the icon that is fitted to it.)
    'anchors with text-allow-overlap': [{...text, ...over, 'text-allow-overlap': true, 'text-variable-anchor': ['top', 'bottom']}, 'i', 'i'],
    'anchors with offsets': [{...text, ...over, 'text-allow-overlap': true, 'text-variable-anchor-offset': ['top', [0, 1], 'bottom', [0, -1]]}, 'i', 'i'],
    'fitted, with anchors': [{...text, ...over, 'text-allow-overlap': true, 'text-variable-anchor': ['top', 'bottom'], 'icon-text-fit': 'both'}, '', ''],
    'without text beside a feature with text': [{...text, ...over}, '', '', row => row === 'near'],
};

for (const projection of ['mercator', 'globe', 'equal-earth']) test(`the icon of a far symbol is drawn where it may always overlap (${projection})`, () => {
    for (const pitch of [75, 85]) for (const [name, [layout, far, beyond, texts = () => true]] of Object.entries(cases)) {
        const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'icon-image': 'a', 'text-anchor': 'bottom', ...layout}, paint: {'icon-color': ['get', 'c']}} as any)!, tr = camera(projection, pitch);
        const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: names.map(row => ({type: 'Feature', properties: {row, c: '#f00', ...texts(row) && {n: row}},
            geometry: {type: 'Point', coordinates: at(0.8 - rows[row as keyof typeof rows] * tr.cameraDistance / 512 / 16)}}))} as any), z, x, y), z, [layer], false);
        assert.equal(labels.r?.length, 4, `${name}: each symbol is among the labels`);
        const boxes: unknown[] = [], grid = new CollisionGrid(), insert = grid.insertBox.bind(grid);
        grid.insertBox = (b, o) => { boxes.push(b); insert(b, o); };
        const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels, z})), [layer], new EstimateShaper(), grid, () => ({x: 0, y: 0, width: 8, height: 8, pixelRatio: 1, sdf: true}) as any);
        const drawn = Object.fromEntries(names.map(row => {
            const p = placed.find(p => p.src === labels.r[names.indexOf(row)]);
            // (A frame draws each symbol that the placement for its camera gives.)
            if (p) assert.ok(!tooFar(tr, p.depth, tr.depthRange()[1], p.stays), `${name}, pitch ${pitch}: a frame draws the symbol "${row}"`);
            if (p?.icon) assert.ok(p.iconBox, `${name}: a query has the box of the icon "${row}"`);
            return [row, (p?.icon ? 'i' : '') + (p?.shaped ? 't' : '')];
        }));
        assert.deepEqual({far: drawn.far, beyond: drawn.beyond, behind: drawn.behind}, {far, beyond: projection === 'mercator' ? beyond : far, behind: ''}, `${name}, pitch ${pitch}`);
        assert.ok(drawn.near, `${name}: the near symbol is drawn`);
        // (As in MapLibre GL JS, a far symbol takes no space.)
        const near = placed.find(p => p.src === labels.r[1])!;
        assert.equal(boxes.length, +(!!near.icon && !layout['icon-ignore-placement']) + +!!near.shaped, `${name}: only the near symbol takes space`);
    }
});

test('a far label keeps the anchor of the placement before, as in MapLibre GL JS', () => {
    for (const fit of ['none', 'both']) {
        const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'icon-image': 'a', 'icon-allow-overlap': true, 'icon-text-fit': fit, 'text-field': 'x', 'text-allow-overlap': true, 'text-variable-anchor': ['top', 'bottom']}, paint: {'icon-color': ['get', 'c']}} as any)!, tr = camera('mercator', 75);
        const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {c: '#f00'}, geometry: {type: 'Point', coordinates: at(0.8 - rows.far * tr.cameraDistance / 512 / 16)}} as any), z, x, y), z, [layer], false);
        const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels, z})), [layer], new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 8, height: 8, pixelRatio: 1, sdf: true}) as any, undefined, () => 'bottom');
        assert.deepEqual([p.anchor, !!p.shaped, !!p.icon], ['bottom', true, true], `icon-text-fit: ${fit}`);
    }
});
