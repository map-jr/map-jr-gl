// What the page and the engine must agree on: which changes of a style need new tiles.
const DATA_OPS = /"(get|has|id|properties|geometry-type|feature-state|global-state|property|line-progress|accumulated)"/;
/**
 * What of a style layer the tiles of its source are built from. A change to another part (a paint value that is the
 * same for the whole layer) needs no new tiles: it is applied when the map is drawn.
 */
export function layerRules(l: any, keep: boolean = l.keep): unknown[] {
    // (A symbol layer and a fill-extrusion layer draw these values at the zoom of the map, so that they transition (#972).
    // Whether an icon has a halo decides how the tile holds the icon.)
    // (The tile holds the height and the base of an extrusion together: when one has a value for each feature, it holds both.)
    const both = l.type === 'fill-extrusion' && ['height', 'base'].some(k => DATA_OPS.test(JSON.stringify(l.paint?.['fill-extrusion-' + k])));
    const paint = Object.entries(l.paint ?? {}).flatMap(([k, v]) =>
        k === 'line-gradient' ? [[k, !!v]] : k === 'fill-antialias' || k === 'fill-rounded-corner-distance' || k.endsWith('-pattern') || DATA_OPS.test(JSON.stringify(v)) || both && /^fill-extrusion-(height|base)$/.test(k) ? [[k, v]]
            : /^icon-halo-(width|color)$/.test(k) ? [[k, !!v]]
            // (Only the vertices of a line with dashes have the distance along the line. Which dashes they are is for the shader. `buildTile` has the same test.)
            : k === 'line-dasharray' ? v != null ? [[k, 1]] : []
            // (Only the vertices of a line with dashes and an offset have `Batch.moved`. The offset itself is for the shader.)
            // (And an offset of more than 8 pixels makes the tiles of a GeoJSON source larger: see `slice` in tiles.ts, which has the same test.)
            : k === 'line-offset' ? [[k, !!v && l.paint['line-dasharray'] != null, typeof v === 'number' ? Math.abs(v) > 8 : v != null]].filter(r => r[1] || r[2])
            // (The shader scales a roof height above 0, as `_handleOverridablePaintPropertyUpdate` of the draft of MapLibre GL JS
            // does: a change from or to 0, or between set and unset, builds the tiles again.)
            : k === 'fill-extrusion-roof-height' ? [[k, typeof v !== 'number' || v > 0]] : []);
    // A layer that the page hides and shows is built also while it is hidden: to hide or show it needs no new tiles.
    // A layer that is visible is built too, so the first time that the page hides it needs no new tiles either: its
    // rules are those of a layer that is kept. (A visibility that is an expression is part of the rules as it is.)
    // (Of `metadata` a tile reads only `map-jr:and-filter`: the rest is left out, because it can refer to itself, #5579.)
    const vis = l.layout?.visibility, built = keep || vis === undefined || vis === 'visible';
    return [l.id, l.type, l['source-layer'], l.filter, l.minzoom, l.maxzoom, built ? {...l.layout, visibility: 0} : l.layout, paint, l.metadata?.['map-jr:and-filter'], built];
}
