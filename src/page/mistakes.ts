/**
 * The checks for mistakes in a description (`MapDescription`) or in a query of the main API, and the texts of their warnings.
 * `src/page/host.ts` loads this file on demand after the map has started, so the page script does not carry it.
 */
import type {Map} from './map.ts';
import type {FeatureOptions, MapDescription, MapInstance, SourceOptions} from './host.ts';
import type {Given} from './unset.ts';
import {badSelector, isStylePair, templateSlots} from '../style/markers.ts';
import {maplibreMembers} from './maplibre-members.ts';
import {EASINGS, SPEC} from '../style/style.ts';
import {parseColor} from '../style/expr.ts';
import {layerTypes, layoutExpressions, layoutNames, layoutValues, operators, paintExpressions, paintValues, sourceValues} from '../style/style-spec-values.ts';
import {expressionErrors} from '../style/expr-check.ts';

/** What a check reads of one map. `warned` has the warnings that the map gave: each mistake gives one warning for each map. */
export interface Checked { map: Map; warned: Set<string>; /** The name that made the map, such as `createMap()` or `<MapJr>`. */ name: string; spec(): Given; /** The map exists and has loaded the style of the description. */ ready(): boolean }

const texts: (((a: string, b: string) => string) | undefined)[] = [
    /* 0 */ call => call + ': the container has height 0, so the map shows nothing. Give the container a height in CSS.',
    /* 1 */ layerId => `interactiveLayers: the style has no layer "${layerId}". Write the id of a layer of the style or of "layers".`,
    /* 2 */ (layerId, sourceId) => `the layer "${layerId}" uses the source "${sourceId}", which the map does not have. A key of "data" makes a source only while it is in "data": keep "${sourceId}" in "data", or remove the layer.`,
    /* 3 */ layerId => `queryFeatures(): the style has no layer "${layerId}". In "layers" of the query, write the id of a layer of the style or of "layers" of the description.`,
    /* 4 */ sourceId => `querySource(): the style has no source "${sourceId}". Write the id of a source of the style or of "sources".`,
    /* 5 */ (layerId, beforeId) => `layers: the layer "${layerId}" has before: "${beforeId}", but the style has no layer "${beforeId}", so the layer goes on top. Write the id of a layer of the style.`,
    /* 6 */ (layerId, sourceId) => `layers: the layer "${layerId}" uses the source "${sourceId}", which the style does not have. Add "${sourceId}" to "sources", or give its GeoJSON as "${sourceId}" in "data".`,
    /* 7 */ () => '', // (a check of the removed marker layers, #499)
    /* 8 */ option => `update(): "${option}" changed, but it is read only when the map is made. ${option === 'initialView' ? 'To move the map, change "view" or call moveTo().' : 'To change it, destroy the map and make a new one.'}`,
    /* 9 */ place => `queryFeatures(): ${place} is not a place. Write a point of the screen {x, y}, a position [lng, lat], or a rectangle [{x, y}, {x, y}].`,
    /* 10 */ firstArgument => `querySource(): ${firstArgument} is not the id of a source. Write querySource("id", at, options) with the id of a source of the style.`,
    /* 11 */ option => `querySource(): "${option}" has an effect only in a query at a point or a position. This query ignores it.`,
    /* 12 */ (option, inSourceQuery) => inSourceQuery ? `querySource(): "${option}" is not an option of querySource, which reads the tile data of one source. To find what the style layers draw, call queryFeatures(at, {layers}).` : `queryFeatures(): "${option}" is not an option of queryFeatures, which finds what the style layers draw. To read the tile data of a source, call querySource(sourceId, at, options).`,
    /* 13 */ method => `${method}(): "radius" has an effect only in a query at a point or a position. This query ignores it.`,
    /* 14 */ (parameter, imageId) => `images: a layer gives the parameter "${parameter}" to the image "${imageId}", but that image has no slot {{${parameter}}}, so the parameter has no effect. Write {{${parameter}}} in the SVG of "${imageId}" in "images", or remove the parameter.`,
    /* 15 */ () => '', // (a check of the removed marker layers, #499)
    /* 16 */ () => '', // (a check of the removed marker layers, #499)
    /* 17 */ () => '', // (a check of the removed marker layers, #499)
    /* 18 */ () => '', // (a check of the removed marker layers, #499)
    /* 19 */ () => '', // (a check of the removed marker layers, #499)
    /* 20 */ () => 'The description has "glyphs". That field was removed and has no effect: the map loads the glyph files of the style. Remove "glyphs" from the description. To draw text with the fonts of the browser, remove "glyphs" from the style.',
    /* 21 */ record => `points(): the record ${record} has no position of two finite numbers, so it is left out. Make "lngLat" return [lng, lat] for each record.`,
    /* 22 */ key => `globalState: the value of "${key}" is not JSON (a function, a class instance, NaN or a cycle), so the style cannot read it as it is. Give a string, a number, a boolean, an array or a plain object.`,
    /* 23 */ () => 'moveTo(): "fitPadding" and "fitMaxZoom" have an effect only with "bounds", so this call ignores them. To set the padding of the map, give "padding" in the description.',
];
// A new text, and a new kind of check (below), takes the number of its issue, for example texts[544]; a second one for
// the same issue takes that number plus 10000. Branches that run at the same time then cannot take the same number,
// and `pnpm test:consistency` fails when a number is taken twice. The production build has none of these texts; the rejections of queryFeatures() and querySource() print their number there.
texts[1151] = method => `<MapJr>: the template ref has no method "${method}" until the map has loaded. Call it from @load or later, or use useMapInstance() in a component inside MapJr.`;
texts[3395] = () => '<MapJrImage>: the image has no "alt". Write what the map shows, for example alt="Map of the old town of Bern", so that a screen reader can read it.';
texts[13395] = () => '<MapJrImage>: the server render has no registry of images, so the image has no route and no attribution. Add the module to nuxt.config.ts: modules: [\'@map-jr/map-jr-gl/nuxt\'].';
// The methods of the map (`MapInstance`): a template ref of the Vue component has them before the map has loaded.
type Method = {[K in keyof MapInstance]: MapInstance[K] extends Function ? K : never}[keyof MapInstance];
const methods = {update: 1, patch: 1, getResolvedDescription: 1, destroy: 1, queryFeatures: 1, querySource: 1, watchFeatures: 1, watchSource: 1, setFeatureState: 1, removeFeatureState: 1, queryElevation: 1, preload: 1, toBlob: 1, getAttributions: 1, clusterExpansionZoom: 1, clusterChildren: 1, clusterLeaves: 1, moveTo: 1, fitBounds: 1, project: 1, unproject: 1, overlay: 1, listen: 1, once: 1} satisfies Record<Method, 1>;
const roofShapes = /fill-extrusion-roof-shape e([^|]*)/.exec(layoutValues)![1].split(','), shapeNames = roofShapes.join(', ');
export const earlyMethod = (k: PropertyKey) => Object.hasOwn(methods, k);
texts[4171] = (call, projection) => `${call}: "projection" is the string "${projection}", so the map does not read it and draws the projection of the style. Write {type: '${projection}'}.`;
texts[1148] = call => `${call}: the description has both "view" and "initialView.bounds". "view" wins, so the map does not fit "initialView.bounds". Remove "view" to fit the bounds, or remove "bounds" from "initialView".`;
texts[1144] = () => 'update(): this is the description object that the map already has, so a field that you changed in it has no effect. Write a new object for each change, for example map.update({...description, data: {...description.data, points}}), or call map.patch({...}).';
texts[1190] = () => 'update(): "view" is a view that the map reported earlier, so the map does not move. The map takes it for the late answer of a slow application when it is the object that the map reported, when the map moves, or when the application gives views back as deep copies (structuredClone, JSON). To return to a stored view, pass a shallow copy ({...view}) of what onViewChange gave while the map does not move, or call moveTo(view).';
texts[4363] = (sourceId, extrapolate) => `sources: "extrapolate" of the option "live" of the source "${sourceId}" is ${extrapolate}, which is not a number of milliseconds above 0, so its points stop at each position. Write for example live: {glide: 1000, extrapolate: 3000}.`;
texts[14363] = (sourceId, property) => `data: a feature of the live source "${sourceId}" has a number in "${property}" but not in "${property === 'speed' ? 'heading' : 'speed'}", so its point stops at each position. Give "speed" in meters per second and "heading" in degrees clockwise from north, or neither.`;
texts[4114] = (call, preload) => `${call}: "preload" is ${preload}, which is not a number of milliseconds of 0 or more, true or false, so the camera does not wait for the tiles. Write for example preload: 1000, or preload: true for up to 1000 ms.`;
texts[1147] = (target, option) => `${target}: "${option}" is not an option of a fit, so it has no effect. For the fit of "bounds", write "fit${option[0].toUpperCase() + option.slice(1)}". "${option}" of the description applies to the map for good.`;
texts[21147] = (_target, option) => `follow: "${option}" is not an option of follow, so it has no effect. "${option}" of the description applies to the map for good, so set it there.`;
texts[4361] = (sourceId, positions) => `sources: "live.trail.positions" of the source "${sourceId}" is ${positions}, which is not a whole number of 0 or more. The map keeps the whole number of positions below it, and no line for a value below 1 or a value that is not a number. Write for example trail: {positions: 600}.`;
texts[1189] = sourceId => `sources: the GeoJSON source "${sourceId}" has no "data", and "data" of the description has no key "${sourceId}", so the source has no features. Give the source its own "data", or write the features as "data: {${sourceId}: geojson}".`;
texts[4345] = method => `${method}(): the last argument is not the listener function, or the call has too many arguments. Write ${method === 'watchSource' ? 'watchSource(sourceId, listener), watchSource(sourceId, options, listener) or watchSource(sourceId, at, options, listener)' : 'watchFeatures(listener), watchFeatures(options, listener) or watchFeatures(at, options, listener)'}.`;
texts[4875] = layerId => `interactiveLayers: the draggable entry names the layer "${layerId}", which the style does not have, so nothing can be dragged there. Write {layer: "id", draggable: true} with the id of a layer of the style or of "layers".`;
texts[14875] = (layerId, sourceId) => `interactiveLayers: the layer "${layerId}" of the draggable entry draws the source "${sourceId}", which is not a GeoJSON source, so a press on its features pans the map. Only the features of a GeoJSON source can be dragged: draw them from a GeoJSON source, or remove "draggable".`;
texts[24875] = layerId => `interactiveLayers: the entry of the layer "${layerId}" is draggable, but the description has no "onFeatureDrag", so a press on its features pans the map. Add onFeatureDrag and write the new position into "data" there.`;
texts[34875] = (layerId, sourceId) => `onFeatureDrag: a feature of the layer "${layerId}" has no id, and the source "${sourceId}" has more than one feature, so the drag cannot say which feature moves. Give the features ids, or set "promoteId" of the source to a property that has one.`;
texts[30] = (layerId, sourceType) => `hoverState: a feature of the layer "${layerId}" has no id, so it gets no feature state "hover". ${sourceType === 'geojson' ? 'Give the features ids, or set "promoteId" of the source to a property that has one, or "generateId: true" for the source.' : 'Write a numeric id for each feature into the tiles when you build them, or set "promoteId" of the source to a property that has one.'}`;
texts[2412] = (gesture, wrongValue) => `interactive: ${wrongValue ? `the value of "${gesture}" is not true or false, so the gesture stays on. Write true or false.` : `"${gesture}" is not a gesture, so it has no effect. Write one of dragPan, scrollZoom, dragRotate, doubleClickZoom, touchZoomRotate, touchPitch, keyboard or boxZoom.`}`;
texts[3244] = (field, why) => `${field}: ${why}`;
texts[14357] = (layer, property) => `${layer}: "${property}" has no effect, because the layer draws a source with the option "live", whose icons are drawn without collision. Remove "${property}" from the layer, or use a source without "live" for this layer if its icons must avoid other symbols.`;
texts[4498] = (layer, property) => `${layer}: "${property}" has no effect: the map draws ambient occlusion on walls only (#4498). Remove the property.`;
texts[5193] = layer => `${layer}: "heatmap-geometry-mode" has no effect: the map draws each vertex as a point (#5193). Remove the property.`;
texts[4499] = () => 'light: "shadow-intensity" has no effect: the map does not draw shadows yet (#4499). Remove the property.';
texts[1692] = layer => `${layer}: "symbol-avoid-edges" has no effect, as in MapLibre GL JS, which does not read it. Remove the property.`;
texts[1009] = (layer, why) => `${layer}: "text-writing-mode" has "vertical", and this library draws the text horizontal ${why}. Remove "vertical" from the property.`;
texts[645] = (layer, set) => `${layer}: "color-relief-color" ${set ? 'is not an "interpolate" expression' : 'is missing'}, so the layer draws nothing, as in MapLibre GL JS. Write ["interpolate", ["linear"], ["elevation"], elevation, color, ...].`;
texts[10645] = (layer, stops) => `${layer}: "color-relief-color" has ${stops} stops. The map uses the first 2048 and drops the others. Write at most 2048 stops.`;
texts[1712] = () => 'style: the root property "centerAltitude" has no effect, as in MapLibre GL JS, which does not read it. Remove the property.';
texts[20648] = source => `${source}: "volatile" has no effect, as in MapLibre GL JS, which does not read it. Remove the property.`;
texts[267] = () => 'plugins: a plugin was added after the map was made, and this map was not made for plugins, so the plugin is not added. Put a plugin into the first description, or make the map again.';
texts[2867] = (where, key) => `styles(): "${key}" is not an option of ${where === 'options' ? 'styles()' : 'an entry'}, so it has no effect. To give an entry a light and a dark form, write "colorSchemes: true" on the entry, for example {label: "Elevation", style, colorSchemes: true}.`;
texts[685] = problem => `locale: ${problem}. Pass an object of strings by the keys of MapLibre GL JS, such as {"NavigationControl.ZoomIn": "Zoom avant"}.`;
texts[2272] = (name, near) => `new Map(): "${name}" is not an option of the map, so it has no effect. Did you mean "${near}"? Check the spelling against the options of MapLibre GL JS, or remove "${name}".`;
texts[40] = scheme => `colorScheme: ${scheme} is not a color scheme, so the map uses the light colors. Write 'auto', 'light' or 'dark'.`;
texts[3232] = selector => `darkModeSelector: ${selector} is not a CSS selector that the map and the first view of the server can read, so it matches nothing and colorScheme 'auto' is light. Write a selector of at most 200 characters without <, >, {, }, ;, @, \\ or a comment, for example ".dark".`;
texts[13232] = scheme => `darkModeSelector has an effect only with colorScheme: 'auto', and colorScheme is ${scheme}, so the map ignores the selector. Write colorScheme: 'auto', or remove darkModeSelector.`;
texts[45] = () => 'style: the object is not a style, because it has no "version" and "layers", and it is not a pair {light, dark}. Give a style object, the URL of a style, or {light: style, dark: style}.';
texts[46] = (missing, used) => `style: the pair has no "${missing}", so the map uses "${used}" in both color schemes. Give both "light" and "dark".`;
texts[524] = field => `the description has no field "${field}", so the map ignores it. Check the spelling against MapDescription in docs/reference/description.md, or remove "${field}".`;
texts[10524] = () => 'the description has no field "extend", so the map ignores it. Write "sources", "layers" and "terrain" at the root of the description.';
texts[826] = (attribute, kind) => `<map-jr>: the attribute ${attribute} cannot be read, so the element ignores it. ${({n: 'Write a number, for example zoom="11".', c: 'Write the longitude and the latitude with a comma between them, for example center="13.4,52.52".', p: 'Write "mercator", "globe", "equal-earth", "equirectangular", "identity" or the name of a projection of addProjection, for example "EPSG:3413".'} as Record<string, string>)[kind] ?? ''}`;
texts[1258] = (attribute, kind) => kind === 'o'
    ? `<map-jr>: the attribute ${attribute}="false" switches the option off all the same, because an attribute that is there takes effect, whatever its value. To keep the option on, remove ${attribute}.`
    : `<map-jr>: the attribute ${attribute}="false" switches the option on all the same, because an attribute that is there takes effect, whatever its value. To switch it off, remove ${attribute}.`;
texts[10826] = () => '<map-jr>: the element has no style, so it shows no map. Write the URL of a style in the attribute "map-style", or set the property "mapStyle".';
texts[20826] = () => '<map-jr>: the attribute "map-style" was removed and the element has no "mapStyle", so the map keeps the style that it has. To change the style, give another URL in "map-style" or set "mapStyle".';
texts[5321] = (attribute, right) => `<map-jr>: the element has no attribute "${attribute}", so it has no effect. Write "${right}".`;
texts[15321] = (property, right) => `<map-jr>: the element has no property "${property}", so it has no effect. Write "${right}".`;
texts[25321] = (attribute, right) => `<map-jr>: the element has no attribute "${attribute}", so it has no effect. To turn the option off, write "${right}". The option is on without an attribute.`;
texts[35321] = (attribute, property) => `<map-jr>: the element has no attribute "${attribute}", so it has no effect. Set the property "${property}" of the element in a script.`;
texts[45321] = (attribute, name) => `${attribute} cannot be read, so the element ignores it. ${({'lng-lat': 'Write the longitude and the latitude with a comma between them, for example lng-lat="13.4,52.52".', anchor: 'Write "center", "top", "bottom", "left", "right" or a corner such as "top-left".',
    offset: 'Write the distance to the right and down in pixels, for example offset="0,-10".', 'occluded-opacity': 'Write a number from 0 to 1.'} as Record<string, string>)[name]}`;
texts[65321] = easing => `moveTo(): "easing" is ${easing}, which is not a curve, so the camera moves with the default one. Write 'linear', 'ease' or 'ease-out', or a function from the time (0 to 1) to the progress (0 to 1).`;
texts[55321] = problem => `${problem}, so the map does not show it. Put the element into <map-jr> and give it a position, for example lng-lat="13.4,52.52".`;
texts[1057] = (where, reason) => `${where}: ${reason} The map draws it, but MapLibre GL JS rejects the style. Write ["zoom"] only as the input of one ["step", ["zoom"], ...] or ["interpolate", ..., ["zoom"], ...] at the top of the expression (or as the result of a top-level "let", or as one argument of a top-level "coalesce"), and put the other parts in its outputs.`;
texts[1195] = (control, custom) => custom
    ? `controls: two custom() controls have the key "${control}", so the map adds only the first. Give each custom() control its own "key".`
    : `controls: ${control}() is in the list twice with the same options, so the map adds it once. Remove the second ${control}().`;
/** The option of an overlay that `option` is with another case of its letters, such as `lngLat` for `lnglat`. */
const overlayOption = (option: string) => overlayOptions.find(k => k.toLowerCase() === option.toLowerCase());
texts[214] = call => `${call}: a marker takes "offset" as a pair, [x, y], so a number or an object with a pair for each anchor has no effect. Write a pair, or add "popup: true".`;
texts[14104] = (call, opacity) => `${call}: "occludedOpacity" is ${opacity}, which is not a number from 0 to 1. Write for example occludedOpacity: 0.2, or occludedOpacity: 1 to keep the marker fully shown.`;
texts[4104] = call => `${call}: "occludedOpacity" has an effect only on a marker, so a popup keeps its full opacity. Remove "occludedOpacity", or remove "popup: true".`;
texts[1647] = (option, call) => `${call}: "${option}" is not an option of an overlay, so it has no effect. ${overlayOption(option) ? `Write "${overlayOption(option)}". ` : ''}The options are ${overlayOptions.join(', ')}.`;
texts[13814] = layer => `${layer}: "fill-extrusion-roof-shape" has no effect on the globe, which cuts each tile to the sphere, so the roofs stay flat. The roof shapes show where the map draws Mercator, from zoom 12. Remove the property, or use the projection "mercator".`;
texts[33814] = (layer, property) => `${layer}: "${property}" ${property === 'fill-extrusion-roof-direction' ? 'is below 0 or above 360, so the map draws the roof as if the direction were not set. Write a bearing from 0 to 360 degrees' : 'is below 0, so the map draws the roof at its default height. Write a height of 0 or more'}. MapLibre GL JS rejects the style.`;
texts[4420] = (layer, count) => `${layer}: "line-dasharray" has ${count} values, and the map draws the first 16. Write 16 values or fewer.`;
texts[43814] = (layer, shape) => `${layer}: "fill-extrusion-roof-shape" is ${shape}, which is not a roof shape, so the map draws a flat roof. Write one of ${shapeNames}.`;
texts[1139] = (where, near) => `${where}: a layer of this type has no such property in the style specification, so the map ignores it. ${near ? `Write "${near}".` : 'Check the name in the style specification, or remove it.'}`;
texts[1748] = (where, why) => `${where}: ${why}${why.endsWith('.') ? '' : '.'} The map draws what it can, but MapLibre GL JS rejects the style. Correct it as the style specification requires.`;
texts[3830] = (where, why) => `${where}: ${why}${why.endsWith('.') ? '' : '.'} The style specification does not allow this, so the map draws what it can. Correct it as the style specification requires.`;
texts[5361] = (where, operator) => `${where}: "${operator}" is not an operator of an expression, so the map cannot read the value. Write "${nearestOperator(operator)}".`;
texts[5352] = (call, sourceId) => `${call}: "lngLat" names the source "${sourceId}", which "sources" does not have with the option "live", so the element is not shown. Write live: {glide: 1000} on that source, or give "lngLat" as [lng, lat].`;
texts[5350] = (sourceId, id) => `data: the feature "${id}" of the live source "${sourceId}" has another "trail", but the map reads "trail" only when it gets a point for the first time. Send the new position without "trail": the map adds it to the line. To replace the line, remove the point with one update and add it again with the next.`;
texts[5410] = (layer, before) => `layers: the layer "${layer}" has before: ${before}, but the style has no layer of that type, so the layer goes on top. Write {type: "symbol"} with the type of a layer of the style, or the id of a layer.`;
texts[5388] = layer => `layers: the layer "${layer}" has the type "custom", which "layers" does not take, so the map does not draw it. Add it in "plugins": plugins: [plugin(map => { map.addLayer(layer); return () => map.removeLayer(layer.id); })], with plugin() of @map-jr/map-jr-gl/maplibre-compat.`;
texts[2555] = (where, why) => `${where}: ${why}${why.endsWith('.') ? '' : '.'} The map draws the layer, and MapLibre GL JS writes a warning too. Write the whole filter in expression syntax.`;
texts[11139] = (where, near) => `${where}: unknown property "${where.slice(where.lastIndexOf('.') + 1)}". The map draws the layer without it, but MapLibre GL JS rejects the style. ${near ? `Write "${near}".` : 'Check the name in the style specification, or remove it.'}`;
texts[1683] = (where, group) => `${where}: this is a ${group} property. The map reads it here all the same, but MapLibre GL JS rejects the style. Move it to "${group}".`;
texts[11683] = (where, group) => `${where}: unknown property "${where.slice(where.lastIndexOf('.') + 1)}". The map reads it here all the same, but it is a ${group} property, and MapLibre GL JS rejects the style. Move it to "${group}".`;
texts[55] = sprite => `sprite: ${sprite} is not a list of sprites. Write a list of {id, url}, for example [{id: 'pins', url: 'https://example.com/sprites/pins'}], and name an image of it in "icon-image" as "pins:name".`;

texts[2265] = (call, faces) => `${call}: ${faces} is not an object of font faces, so the map loads no font from it. Write an object by "text-font" name, such as {"Open Sans": "https://example.com/open-sans.woff2"}, or {"Open Sans": [{"url": "https://example.com/open-sans-latin.woff2", "unicode-range": ["U+0000-00FF"]}]}.`;
/** For `fonts` of the description, of `new Map()` and `addFonts()` (#2265): what the user wrote, as text, when `faces` is not an object of font faces (a URL, or a list of `{url}`, by name), else ''. */
export const fontsMistake = (faces: unknown): string => {
    if (faces == null) return '';
    const face = (v: unknown) => typeof v === 'string' || (Array.isArray(v) && v.every(e => typeof (e as {url?: unknown} | null)?.url === 'string'));
    if (typeof faces === 'object' && !Array.isArray(faces) && Object.values(faces).every(face)) return '';
    let shown: string;
    try { shown = JSON.stringify(faces) ?? String(faces); } catch { shown = String(faces); }
    return shown.length > 80 ? shown.slice(0, 77) + '...' : shown;
};

texts[2967] = (sourceId, written) => `sources.${sourceId}.geometrySeed: ${written} is not true, false or the name of a property, so the features of the source get no seed. Write "geometrySeed": true for the property "$seed", or the name of a property, such as "geometrySeed": "tone".`;
texts[22967] = (sourceId, sourceType) => `sources.${sourceId}.geometrySeed: the source has the type "${sourceType}", and only a source of the type "vector" gives its polygons, lines and points a seed, so the option has no effect. Remove it.`;
texts[12967] = (where, property) => `${where}: ["get", "${property}"] has no value here. "${property}" is the seed that "geometrySeed" of the source gives each polygon, line and point, and a filter or a layout property of a layer other than "symbol" does not read it. Move the expression to a paint property, or to a layout property of a "symbol" layer.`;
/**
 * Calls `found` with the code of a message and its two parts for each mistake with `geometrySeed` of a source (#2967):
 * a value that is not a boolean or a name, a source that is not a vector source, and a layer that reads the property
 * where it has no value (a filter, or a layout property of a layer that is not a symbol layer).
 */
function seedMistakes(style: {sources?: Record<string, any>; layers?: any[]} | undefined, found: (code: number, a: string, b: string) => void) {
    for (const [id, s] of Object.entries(style?.sources ?? {})) {
        const v = s?.geometrySeed;
        if (v == null || v === false) continue;
        if (v !== true && (typeof v !== 'string' || !v)) { found(2967, id, JSON.stringify(v) ?? String(v)); continue; }
        if (s.type !== 'vector') { found(22967, id, String(s.type)); continue; }
        const name = v === true ? '$seed' : v, reads = (o: unknown) => o != null && JSON.stringify(o).includes(`["get",${JSON.stringify(name)}]`);
        for (const l of style?.layers ?? []) {
            if (l?.source !== id) continue;
            for (const g of l.type === 'symbol' ? ['filter'] : ['filter', 'layout']) if (reads(l[g])) found(12967, `layers.${l.id}.${g}`, name);
        }
    }
}
/** The message with the number `code` for the names `a` and `b`. */
export const mistake = (code: number, a = '', b = '') => '[map-jr-gl] E' + code + ' ' + texts[code]!(a, b);

/** A value that JSON keeps as it is: no function, `undefined` in an array, number that is not finite, class instance or cycle. */
const isJson = (v: unknown, seen: unknown[] = []): boolean => {
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return true;
    if (typeof v === 'number') return Number.isFinite(v);
    if (typeof v !== 'object' || seen.includes(v)) return false;
    const proto = Object.getPrototypeOf(v);
    if (!Array.isArray(v) && proto !== Object.prototype && proto !== null) return false;
    return Object.values(v).every(x => isJson(x, [...seen, v]));
};
/** For `points()` (src/page/points.ts): the warning with the number `code` for `a`, once for each code on the page. */
const pageWarned = new Set<number>();
export const warnOnce = (code: number, a = '') => { if (!pageWarned.has(code)) { pageWarned.add(code); console.warn(mistake(code, a)); } };

/** The fields of `MapSetup`, and `initialView`: a change of one of them in `update` has no effect. */
const setupOnly = ['renderer', 'fontFamily', 'antialias', 'attribution', 'hash', 'nonce', 'initialView'] as const;
/** The fields of `MapDescription` (and of `MapSetup`). `pnpm test:consistency` compares the list with src/page/host.ts. Other fields warn (#524). */
const gestureNames = ['dragPan', 'scrollZoom', 'doubleClickZoom', 'dragRotate', 'touchZoomRotate', 'touchPitch', 'keyboard', 'boxZoom'];
const descriptionFields = new Set(['renderer', 'fontFamily', 'interactive', 'antialias', 'attribution', 'hash', 'nonce', 'style', 'sources', 'layers', 'terrain', 'sky', 'light', 'transition', 'fonts', 'initialView', 'view', 'onViewChange', 'data', 'images', 'sprite', 'controls', 'plugins', 'projection', 'globalState', 'interactiveLayers', 'hoverState', 'animations', 'follow', 'onFollowEnd', 'onClick', 'onFeatureDrag', 'onError', 'minZoom', 'maxZoom', 'maxPitch', 'renderWorldCopies', 'loadingGrid', 'scaleFactor', 'pixelRatio', 'centerElevation', 'maxBounds', 'cursor', 'cooperativeGestures', 'colorScheme', 'darkModeSelector', 'onColorSchemeChange', 'padding', 'transformRequest', 'locale']);
/** The options of the compat `new Map()`: those of MapLibre GL JS 6.17 (`MapOptions`) and those of this library. A name that is close to one of them warns (#2272); other names do not, because a wrapper passes its own props. */
const mapOptions = 'hash interactive container bearingSnap zoomSnap zoomSnapOffset attributionControl maplibreLogo logoPosition canvasContextAttributes refreshExpiredTiles maxBounds scrollZoom minZoom maxZoom minPitch maxPitch anisotropicFilterPitch boxZoom dragRotate dragPan keyboard doubleClickZoom touchZoomRotate touchPitch cooperativeGestures trackResize center elevation zoom bearing pitch roll renderWorldCopies maxTileCacheSize maxTileCacheZoomLevels transformRequest transformCameraUpdate transformConstrain locale fadeDuration crossSourceCollisions collectResourceTiming clickTolerance bounds fitBoundsOptions localIdeographFontFamily style pitchWithRotate rollEnabled rotateSpeed pitchSpeed reduceMotion pixelRatio validateStyle globalState transformStyle maxCanvasSize cancelPendingTileRequestsWhileZooming centerClampedToGround terrainSkirtLength zoomLevelsToOverscale aroundCenter projection glyphs renderer fontFamily fonts antialias loadingGrid scaleFactor nonce startPadding wake workerUrl createWorker tileWorkers strict'.split(' ');
/** The warning for the option `name` of `new Map()` when it is not a known option but differs by few letters from one, or ''. Other names give no warning (react-map-gl and other wrappers pass their own props). */
export const unknownMapOption = (name: string): string => {
    if (mapOptions.includes(name)) return '';
    const distance = (a: string, b: string) => {
        let row = Array.from({length: b.length + 1}, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
            const next = [i];
            for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + +(a[i - 1] !== b[j - 1]));
            row = next;
        }
        return row[b.length]!;
    };
    let near = '', best = Math.max(2, Math.floor(name.length / 4)) + 1;
    for (const k of mapOptions) { const d = distance(name.toLowerCase(), k.toLowerCase()); if (d < best) { best = d; near = k; } }
    return near ? mistake(2272, name, near) : '';
};
/** The messages for a key of `styles()` that the user probably meant as `colorSchemes` of an entry: "colorScheme" or "colorSchemes" on the options, "colorScheme" on an entry. */
export const stylesOptionMistakes = (options: {entries?: object[]}): string[] => {
    const out: string[] = [];
    for (const k of ['colorSchemes', 'colorScheme']) if (k in options) out.push(mistake(2867, 'options', k));
    if ((options.entries ?? []).some(e => e && typeof e === 'object' && 'colorScheme' in e)) out.push(mistake(2867, 'entry', 'colorScheme'));
    return out;
};
/** The options of `overlay()` (`OverlayOptions`). `pnpm test:consistency` compares the list with src/page/host.ts. Other options warn (#1647). */
const overlayOptions = ['lngLat', 'anchor', 'offset', 'popup', 'onClose', 'closeButton', 'closeOnClick', 'draggable', 'onDragStart', 'onDrag', 'onDragEnd', 'occludedOpacity'];
/** A query at a point or a position, and not in a rectangle or on the whole map. */
const place = (at: unknown) => !!at && !(Array.isArray(at) && typeof at[0] !== 'number');
/** MapLibre GL JS's error for the expression `e` of a property when `e` uses ["zoom"] where MapLibre does not accept it,
 * or ''. ["zoom"] may only be the input of one zoom-based `step` or `interpolate`, which stands at the top, as the
 * result of a top-level `let` or as an argument of a top-level `coalesce`. This follows `findZoomCurve` of MapLibre's
 * style specification on the JSON of the expression, with the same texts (#1057, #1087). */
export const zoomCurveError = (e: unknown): string => {
    const nested = '"zoom" expression may only be used as input to a top-level "step" or "interpolate" expression.';
    const seen = new globalThis.Map<unknown[], unknown>();
    const expr = (e: unknown): e is unknown[] => Array.isArray(e) && typeof e[0] === 'string' && e[0] !== 'literal';
    /** The curve of `e` (an array), an error (a string) or null. */
    const find = (e: unknown[]): unknown => {
        if (seen.has(e)) return seen.get(e);
        const op = e[0];
        let r: unknown = null;
        if (op === 'let') r = expr(e[e.length - 1]) ? find(e[e.length - 1] as unknown[]) : null;
        else if (op === 'coalesce') { for (const a of e.slice(1)) if (expr(a) && (r = find(a))) break; }
        else if ((op === 'step' || /^interpolate/.test(op as string)) && JSON.stringify(e[op === 'step' ? 1 : 2]) === '["zoom"]') r = e;
        if (typeof r !== 'string') for (const c of e.slice(1)) {
            const cr = expr(c) ? find(c) : null;
            if (typeof cr === 'string') r = cr;
            else if (!r && cr) r = nested;
            else if (r && cr && r !== cr) r = 'Only one zoom-based "step" or "interpolate" subexpression may be used in an expression.';
        }
        seen.set(e, r);
        return r;
    };
    const usesZoom = (e: unknown): boolean => expr(e) && (e[0] === 'zoom' || e.some(usesZoom));
    if (!expr(e)) return '';
    // (A copy, so that each place in the expression is its own array, as each is its own object in MapLibre's parsed
    // expression: the same array given twice is two curves.)
    const r = find(JSON.parse(JSON.stringify(e)));
    return typeof r === 'string' ? r : !r && usesZoom(e) ? nested : '';
};
/** For the compat entry (src/compat/compat-map.ts): calls `report` with an `error` for each property of `style` whose
 * expression MapLibre GL JS rejects for its ["zoom"] (see `zoomCurveError`), once for each layer, property and value on
 * the map (`reported`). The property is named as in MapLibre's error of `setPaintProperty` (#1087). It does the same,
 * once for each layer and property, for a property that the style specification does not have for the type of the layer (#1139).
 * Unless `noValidate` (the map option `validateStyle: false`), it does the same for a required field that is missing (`validateStyle`, #1748). */
export function zoomCurveErrors(style: {sources?: Record<string, any>; layers?: any[]} | undefined, reported: Set<string>, report: (error: Error) => void, noValidate?: boolean) {
    // (A legacy filter mixed into an expression is a warning in MapLibre GL JS, so it is a warning here, with MapLibre's text.)
    if (!noValidate) validateStyle(style, (where, why, warning) => { const key = where + ' ' + why; if (!reported.has(key)) { reported.add(key); if (warning) console.warn(mistake(2555, where, why)); else report(new Error(mistake(1748, where, why))); } });
    for (const l of style?.layers ?? []) for (const g of ['paint', 'layout']) for (const k in l?.[g]) {
        const why = zoomCurveError(l[g][k]), key = `${l.id} ${g} ${k} ${JSON.stringify(l[g][k])}`;
        if (why && !reported.has(key)) { reported.add(key); report(new Error(mistake(1057, `layers.${l.id}.${g}.${k}`, why))); }
    }
    unknownProperties(style?.layers, (l, g, k, near, right) => { const key = `${l.id} ${g} ${k}`; if (!reported.has(key)) { reported.add(key); if (right) report(new Error(mistake(11683, `layers.${l.id}.${g}.${k}`, right))); else report(new Error(mistake(11139, `layers.${l.id}.${g}.${k}`, near))); } });
}
/**
 * Calls `found` with the place and MapLibre's text (GL JS 6.17, style specification 26) for each required field that a
 * layer or a source of `style` lacks: the `id`, `type` and `source` of a layer (no source for `background`), the
 * `source-layer` of a layer of a vector source, the `type` of a source, `data` of a GeoJSON source, and `urls` and
 * `coordinates` of an image or video source (#1748). It also checks the types of the values: a layer `type` that the
 * specification does not have, `minzoom` and `maxzoom`, the type of the source of a layer (`layer "a" requires a
 * raster-dem source`), and each paint and layout value that is not an expression or a function (an enum, a color, a
 * number and its minimum and maximum, a boolean, an array and its length; see scripts/style-spec-values.mjs), and
 * the types of each expression of a paint or layout property (`expressionErrors` of src/style/expr-check.ts). The values of each
 * source are checked by `sourceValues` of src/style/style-spec-values.ts (its `type`, the type of each property, an unknown
 * property and the coordinates of an image or video), and a source of type `canvas` is an error, as in MapLibre. The values of
 * `icon-image`, `text-field` and `text-variable-anchor-offset` are checked whether or not they are expressions.
 */
export function validateStyle(style: {sources?: Record<string, any>; layers?: any[]} | undefined, found: (where: string, why: string, warning?: boolean) => void) {
    const need = (where: string, o: any, k: string) => { if (o[k] === undefined) found(where, `missing required property "${k}"`); };
    const values: Record<string, string> = {};
    for (const [g, t] of [['paint', paintValues], ['layout', layoutValues], ['paint=', paintExpressions], ['layout=', layoutExpressions]]) for (const e of t.split('|')) { const [type, k, ...c] = e.split(' '); values[`${g} ${type} ${k}`] = c.join(' '); }
    // (line-dash-offset of this library is a number, and an expression of it reads the zoom and no feature; #4362.)
    values['paint line line-dash-offset'] = 'n,'; values['paint= line line-dash-offset'] = 'n zi';
    const types = layerTypes.split(' '), sourceTypes = ['vector', 'raster', 'raster-dem', 'geojson', 'video', 'image'];
    const sourceCodes: Record<string, string> = {};
    for (const e of sourceValues.split('|')) { const [type, k, c] = e.split(' '); sourceCodes[`${type} ${k}`] = c; }
    // (`preload` of a source is an option of this library, #4862.)
    for (const t of ['vector', 'raster', 'raster-dem', 'geojson']) sourceCodes[t + ' preload'] = '!b';
    // (A `contour` source is an extension of this library, so the specification has no codes for it: see `SourceInfo` in src/style/resolve.ts.)
    for (const e of 'source !S|thresholds -|multiplier !n,|overzoom !n,|maxzoom !n,|contourLayer !S|elevationKey !S|levelKey !S'.split('|')) { const [k, c] = e.split(' '); sourceCodes['contour ' + k] = c; }
    for (const [id, s] of Object.entries(style?.sources ?? {})) {
        if (!s || typeof s !== 'object') continue;
        const where = 'sources.' + id;
        const t = s.type, dem = t === 'raster-dem', custom = s.encoding === 'custom';
        if (!t) { found(where, '"type" is required'); continue; }
        if (t === 'canvas') { found(where, 'Please use runtime APIs to add canvas sources, rather than including them in stylesheets.'); continue; }
        if (t !== 'contour' && !sourceTypes.includes(t)) { checkValue(where + '.type', t, '!e' + sourceTypes.join(), found); continue; }
        if (t === 'geojson') {
            need(where, s, 'data');
            // (MapLibre checks the map and the reduce expression of each property of `clusterProperties` of a clustered source. A property that is not a list is left out here, where MapLibre throws.)
            if (s.cluster && s.clusterProperties && typeof s.clusterProperties === 'object') for (const prop in s.clusterProperties) {
                const p = s.clusterProperties[prop];
                if (!Array.isArray(p)) continue;
                const [operator, map] = p;
                for (const [name, e] of [['map', map], ['reduce', typeof operator === 'string' ? [operator, ['accumulated'], ['get', prop]] : operator]] as const) try { for (const r of expressionErrors(e, ' dzi', 'cluster')) found(`${where}.${prop}.${name}${r.key}`, r.error); } catch { /* too deep for the stack */ }
            }
        }
        else if (t === 'video' || t === 'image') { if (t === 'video') need(where, s, 'urls'); need(where, s, 'coordinates'); }
        for (const k in s) {
            // (MapLibre names a property of a raster-dem source with its bare name, and looks up a name before its first dot in the other types.)
            if (k === 'type') continue;
            const v = s[k], at = dem ? k : `${where}.${k}`, c = sourceCodes[`${t} ${dem ? k : k.split('.')[0]}`] ?? (dem ? undefined : sourceCodes[t + ' *']);
            if (dem && !custom && 'redFactor greenFactor blueFactor baseShift'.split(' ').includes(k)) found(k, `In "${where}": "${k}" is only valid when "encoding" is set to "custom". ${s.encoding ? `"${s.encoding}"` : 'Default'} encoding found`);
            else if (c === undefined) found(dem ? k : where, `unknown property "${k}"`);
            else if (v === undefined || c === '-') continue;
            else if (c === '#') { if (typeof v === 'string') continue; for (const p in v) checkValue(`${at}.${p}`, v[p], '!S', found); }
            else if (c === 'F') validateFilter(at, v, found);
            else if (c === 'K') { if (Array.isArray(v) && v.length === 4) v.forEach((e: unknown, j: number) => checkValue(`${at}[${j}]`, e, '!a2', found)); else checkValue(at, v, '!a4', found); }
            else checkValue(at, v, c, found);
        }
    }
    (style?.layers ?? []).forEach((l, i) => {
        if (!l || typeof l !== 'object') return;
        const where = `layers[${i}]`;
        if (l.type === undefined && l.ref === undefined) found(where, 'either "type" or "ref" is required');
        if (l.type !== undefined && l.type !== 'custom' && !types.includes(l.type)) checkValue(where + '.type', l.type, 'e' + types, found);
        if (l.type !== undefined && l.type !== 'background' && l.type !== 'custom') {
            const src = style?.sources?.[l.source], s = src?.type, requires = (what: string) => found(where, `layer "${l.id}" requires a ${what} source`);
            if (l.source === undefined) need(where, l, 'source');
            else if (s === 'vector' && l.type === 'raster') requires('raster');
            else if (s !== undefined && s !== 'raster-dem' && (l.type === 'hillshade' || l.type === 'color-relief')) requires('raster-dem');
            else if (s === 'raster' && l.type !== 'raster') requires('vector');
            else if (s === 'vector' && l['source-layer'] === undefined) found(where, `layer "${l.id}" must specify a "source-layer"`);
            else if (s === 'raster-dem' && l.type !== 'hillshade' && l.type !== 'color-relief') found(where, `raster-dem source can only be used with layer type 'hillshade' or 'color-relief'.`);
            else if (src && l.type === 'line' && l.paint?.['line-gradient'] && s !== 'geojson') found(where, `layer "${l.id}" specifies a line-gradient, which requires a GeoJSON source with \`lineMetrics\` enabled.`);
        }
        need(where, l, 'id');
        for (const k of ['minzoom', 'maxzoom']) if (l[k] !== undefined) checkValue(`${where}.${k}`, l[k], '!n0,24', found);
        for (const g of ['paint', 'layout']) for (const k in l[g]) {
            const v = l[g][k], c = values[`${g} ${l.type} ${k}`], e = values[`${g}= ${l.type} ${k}`], at = `${where}.${g}.${k}`;
            // (An expression of a property that takes one gets the type check of src/style/expr-check.ts, step 3 of #1748.)
            // (An expression too deep for the stack is left to the map, which reports what it cannot draw.)
            // (A value of a property of an image, formatted text or anchor offsets is checked whatever it is, as MapLibre does: a number for `icon-image`, an array that is not an expression for `text-field`, or an odd array for `text-variable-anchor-offset`.)
            // (A function gets the check of its structure (`functionStructure`), and the value of each stop and its `default` get the check of the property, as in MapLibre's `validateFunction` (#3551). An expression is an error in a stop and is checked in `default`, and a stop or a `default` that is an object is checked as a function.)
            // (MapLibre checks the type of an expression in `default`, but not whether the property takes data or zoom expressions. A null is checked as a value for these three properties and in a stop or `default`, as in MapLibre.)
            const value = (at: string, v: any, nested?: 'stop' | 'default'): void => {
                const isExpression = Array.isArray(v) && typeof v[0] === 'string' && operators.split(' ').includes(v[0]);
                if (nested === 'stop' && isExpression) return found(at, 'expressions are not allowed in function stops.');
                if (e && v !== null && typeof v === 'object' && !Array.isArray(v)) {
                    functionStructure(at, v, e.split(' ').pop()!, found);
                    if (Array.isArray(v.stops)) v.stops.forEach((s: any, j: number) => { if (Array.isArray(s) && s.length === 2) value(`${at}.stops[${j}][1]`, s[1], 'stop'); });
                    if (v.default !== undefined) value(at + '.default', v.default, 'default');
                }
                else if (e && e[0] === 'v' && !isExpression) anchorOffsets(at, v, values['layout symbol text-anchor'], found);
                else if (e && ('if'.includes(e[0]) || isExpression)) for (const r of expressionErrors(v, nested === 'default' ? e.replace(/\S*$/, f => 'dz' + f.replace(/[^i]/g, '')) : e, g === 'layout')) found(at + r.key, r.error);
                else if (c) checkValue(at, v, c, found);
            };
            try { value(at, v); } catch { /* see above */ }
            if (g === 'layout' && k === 'text-font' && Array.isArray(v) && operators.split(' ').includes(v[0]) && !outputDefined(v) && !(e && expressionErrors(v, e, true).some(r => !r.error.startsWith('"feature-state"')))) found(at, 'Invalid data expression for "text-font". Output values must be contained as literals within the expression.');
        }
        if (l.filter !== undefined) validateFilter(where + '.filter', l.filter, found, l.type === 'symbol');
    });
}
/** MapLibre's `validateFunction` for the structure of the function `f` at `where` (#2554): the type, `property` and `stops`, and the order, the length and the key of each stop. `flags` are those of the property in src/style/style-spec-values.ts (d: data, z: zoom, i: interpolate). The values of the stops and `default` are left to `validateStyle`. */
function functionStructure(where: string, f: any, flags: string, found: (where: string, why: string) => void) {
    const kind = (x: unknown) => x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x, type = f.type, categorical = type === 'categorical', zoom = !categorical && f.property === undefined, stops = f.stops;
    const both = kind(stops) === 'array' && kind(stops[0]) === 'array' && kind(stops[0][0]) === 'object';
    if (type !== undefined && !['identity', 'exponential', 'interval', 'categorical'].includes(type)) found(where + '.type', `expected one of [identity, exponential, interval, categorical], ${JSON.stringify(type)} found`);
    if (f.property !== undefined && typeof f.property !== 'string') found(where + '.property', `string expected, ${kind(f.property)} found`);
    for (const k in f) if (!['type', 'property', 'stops', 'default', 'base', 'colorSpace'].includes(k)) found(where, `unknown property "${k}"`);
    if (type === 'identity' && zoom) found(where, 'missing required property "property"');
    if (type !== 'identity' && !stops) found(where, 'missing required property "stops"');
    if (type === 'exponential' && !flags.includes('i')) found(where, 'exponential functions not supported');
    if (!zoom && !flags.includes('d')) found(where, 'property functions not supported');
    else if (zoom && !flags.includes('z')) found(where, 'zoom functions not supported');
    if ((categorical || both) && f.property === undefined) found(where, '"property" property is required');
    if (!('stops' in f)) return;
    const at = where + '.stops';
    if (type === 'identity') return found(at, 'identity function may not have a "stops" property');
    if (kind(stops) !== 'array') return found(at, `array expected, ${kind(stops)} found`);
    let keyType: string | undefined, previous: any, previousZoom: any, seen: Record<string, boolean> = {};
    const domain = (key: string, d: any) => {
        const t = kind(d);
        if (!keyType) keyType = t;
        else if (t !== keyType) return found(key, `${t} stop domain type must match previous stop domain type ${keyType}`);
        if (t !== 'number' && t !== 'string' && t !== 'boolean') return found(key, 'stop domain value must be a number, string, or boolean');
        if (t !== 'number' && !categorical) return found(key, `number expected, ${t} found` + (flags.includes('d') && type === undefined ? '\nIf you intended to use a categorical function, specify `"type": "categorical"`.' : ''));
        if (categorical && t === 'number' && (!isFinite(d) || Math.floor(d) !== d)) return found(key, `integer expected, found ${d}`);
        if (!categorical && t === 'number' && previous !== undefined && d < previous) return found(key, 'stop domain values must appear in ascending order');
        previous = d;
        if (categorical && d in seen) return found(key, 'stop domain values must be unique');
        seen[d] = true;
    };
    stops.forEach((stop: any, i: number) => {
        const key = `${at}[${i}]`;
        if (kind(stop) !== 'array') return found(key, `array expected, ${kind(stop)} found`);
        if (stop.length !== 2) return found(key, `array length 2 expected, length ${stop.length} found`);
        if (!both) return domain(`${key}[0]`, stop[0]);
        const z = stop[0];
        if (kind(z) !== 'object') return found(key, `object expected, ${kind(z)} found`);
        if (z.zoom === undefined) return found(key, 'object stop key must have zoom');
        if (z.value === undefined) return found(key, 'object stop key must have value');
        if (kind(z.zoom) !== 'number') return found(`${key}[0].zoom`, `number expected, ${kind(z.zoom)} found`);
        if (previousZoom && previousZoom > z.zoom) return found(key, 'stop zoom values must appear in ascending order');
        if (z.zoom !== previousZoom) { previousZoom = z.zoom; previous = undefined; seen = {}; }
        for (const k in z) if (k !== 'zoom' && k !== 'value') found(`${key}[0]`, `unknown property "${k}"`);
        domain(`${key}[0].value`, z.value);
    });
    if (!stops.length) found(at, 'array must have at least one stop');
}
/** MapLibre's `validateVariableAnchorOffsetCollection`: the value `v` of `text-variable-anchor-offset` that is not an expression is a non-empty array of an even length, with an anchor and an offset of two numbers in turn. `anchors` is the code of the enum of `text-anchor`. */
function anchorOffsets(where: string, v: any, anchors: string, found: (where: string, why: string) => void) {
    if (!Array.isArray(v) || !v.length || v.length % 2) return found(where, 'variableAnchorOffsetCollection requires a non-empty array of even length');
    for (let i = 0; i < v.length; i += 2) { checkValue(`${where}[${i}]`, v[i], anchors, found); checkValue(`${where}[${i + 1}]`, v[i + 1], '!a2', found); }
}
/** Whether every output of the expression `e` is a literal, as `outputDefined` of MapLibre's expressions says (the `text-font` check). MapLibre folds a constant expression to a literal. */
function outputDefined(e: any): boolean {
    if (!Array.isArray(e) || typeof e[0] !== 'string') return true;
    const op = e[0], dynamic = (x: any): boolean => Array.isArray(x) && (typeof x[0] === 'string' && 'get has properties geometry-type id feature-state zoom heatmap-density elevation line-progress accumulated is-supported-script error collator within distance global-state image'.split(' ').includes(x[0]) || x.some(dynamic));
    if (op === 'literal' || op === 'within' || op === 'distance' || !dynamic(e)) return true;
    const outputs = (from: number, every?: boolean) => e.slice(from).filter((_: unknown, i: number) => every || i % 2 < 1).every(outputDefined);
    // (A variable of constant bindings is folded to a literal; a binding that is not constant is treated as not defined.)
    return op === 'let' ? !e.slice(2, -1).some(dynamic) && outputDefined(e[e.length - 1]) : op === 'step' ? outputs(2) : op.startsWith('interpolate') ? outputs(4)
        : op === 'case' || op === 'match' ? e.every((x: unknown, i: number) => i < (op === 'case' ? 2 : 3) || (i - (op === 'case' ? 2 : 3)) % 2 && i < e.length - 1 || outputDefined(x))
        : ['coalesce', 'array', 'string', 'number', 'boolean', 'object', 'to-number', 'to-color', 'to-boolean', 'to-string'].includes(op) && outputs(1, true);
}
/** MapLibre's `classifyFilter` of the filter `f`: 'e' expression, 'l' legacy syntax or 'n' neutral (valid in both). */
const classify = (f: any): string => {
    if (typeof f === 'boolean') return 'n';
    if (!Array.isArray(f) || !f.length) return 'l';
    const n = f.length, [op, a, b] = f;
    if (op === 'has') return n < 2 || a === '$id' || a === '$type' ? 'l' : n === 2 ? 'n' : 'e';
    if (op === 'in') return n >= 3 && (typeof a !== 'string' || Array.isArray(b)) ? 'e' : 'l';
    if (op === '!in' || op === '!has' || op === 'none') return 'l';
    if (['==', '!=', '>', '>=', '<', '<='].includes(op)) return n !== 3 || Array.isArray(a) || Array.isArray(b) ? 'e' : 'l';
    if (op === 'any' || op === 'all') { const c = f.slice(1).map(classify); return c.includes('e') ? 'e' : c.includes('l') ? 'l' : 'n'; }
    return 'e';
};
/** Calls `found` with MapLibre's text for the `filter` `f` of a layer at `where`: the types of an expression, or the legacy syntax (`validateFilter`, #1748). `symbol`: the layer is a symbol layer, whose filter can read the pitch and the bearing. */
function validateFilter(where: string, f: any, found: (where: string, why: string, warning?: boolean) => void, symbol?: boolean) {
    if (classify(f) !== 'l') {
        const mixed = mixedLegacyFilter(f);
        if (mixed) found(where + mixed.path.map(i => `[${i}]`).join(''), mixedMessage(mixed.filter), true);
        if (Array.isArray(f) && typeof f[0] === 'string') try { for (const r of expressionErrors(f, ' dzi', symbol ? 'symbol filter' : 'filter')) found(where + r.key, r.error); } catch { /* too deep for the stack */ }
        return;
    }
    legacyFilter(where, f, found);
}
/** MapLibre's `findMixedLegacyFilter`: the first filter in the legacy syntax inside "all", "any", "none", "!" or "case" of the expression filter `f`, with its path. */
function mixedLegacyFilter(f: any, path: number[] = []): {path: number[]; filter: any[]} | null {
    if (!Array.isArray(f) || !f.length) return null;
    const op = f[0], child = (i: number) => { const c = f[i]; return !Array.isArray(c) ? null : classify(c) === 'l' ? {path: [...path, i], filter: c} : mixedLegacyFilter(c, [...path, i]); };
    const each = op === 'all' || op === 'any' || op === 'none' ? f.slice(1).map((_, i) => i + 1) : op === '!' ? [1] : op === 'case' ? f.slice(1, -1).map((_, i) => i + 1).filter(i => i % 2) : [];
    for (const i of each) { const d = child(i); if (d) return d; }
    return null;
}
/** MapLibre's `getMixedFilterMessage` for the legacy filter `f`. */
function mixedMessage(f: any[]): string {
    const [op, a] = f, prop = a === '$type' ? ['geometry-type'] : a === '$id' ? ['id'] : ['get', a];
    if (['<', '<=', '>', '>='].includes(op) && a === '$type') return `"$type" cannot be use with operator "${op}"`;
    let s: unknown = null;
    if (['==', '!=', '<', '<=', '>', '>='].includes(op)) { if (f.length === 3 && typeof a === 'string') s = [op, prop, f[2]]; }
    else if ((op === 'in' || op === '!in') && f.length >= 2 && typeof a === 'string') { const e = ['in', prop, ['literal', f.slice(2)]]; s = op === '!in' ? ['!', e] : e; }
    else if ((op === 'has' || op === '!has') && f.length === 2 && typeof a === 'string' && a !== '$type' && a !== '$id') { const e = ['has', a]; s = op === '!has' ? ['!', e] : e; }
    return `Mixing deprecated filter syntax with expression syntax is not supported. ${s ? `Replace ${JSON.stringify(f)} with ${JSON.stringify(s)}.` : `Convert ${JSON.stringify(f)} to expression syntax.`}`;
}
/** MapLibre's `validateNonExpressionFilter`. */
function legacyFilter(where: string, f: any, found: (where: string, why: string) => void) {
    const t = typeOf(f), op = f?.[0], ops = '== != > >= < <= in !in all any none has !has'.split(' '), order = ['<', '<=', '>', '>=', '==', '!='];
    if (t !== 'array') return found(where, `array expected, ${t} found`);
    if (!f.length) return found(where, 'filter array must have at least 1 element');
    if (!ops.includes(op)) found(where + '[0]', `expected one of [${ops.join(', ')}], ${JSON.stringify(op)} found`);
    if (order.slice(0, 4).includes(op) && f.length >= 2 && f[1] === '$type') found(where, `"$type" cannot be use with operator "${op}"`);
    if (order.includes(op) && f.length !== 3) found(where, `filter array for operator "${op}" must have 3 elements`);
    if (order.includes(op) || op === 'in' || op === '!in') {
        if (f.length >= 2 && typeOf(f[1]) !== 'string') found(where + '[1]', `string expected, ${typeOf(f[1])} found`);
        for (let i = 2; i < f.length; i++) {
            if (f[1] === '$type') { if (!['Point', 'LineString', 'Polygon'].includes(f[i])) found(`${where}[${i}]`, `expected one of [Point, LineString, Polygon], ${JSON.stringify(f[i])} found`); }
            else if (!['string', 'number', 'boolean'].includes(typeOf(f[i]))) found(`${where}[${i}]`, `string, number, or boolean expected, ${typeOf(f[i])} found`);
        }
    } else if (op === 'any' || op === 'all' || op === 'none') f.slice(1).forEach((c: unknown, i: number) => legacyFilter(`${where}[${i + 1}]`, c, found));
    else if (op === 'has' || op === '!has') { if (f.length !== 2) found(where, `filter array for "${op}" operator must have 2 elements`); else if (typeOf(f[1]) !== 'string') found(where + '[1]', `string expected, ${typeOf(f[1])} found`); }
}
/** The type of `v` as the style specification names it. */
const typeOf = (v: unknown) => v === null ? 'null' : Array.isArray(v) ? 'array' : v !== v ? 'NaN' : typeof v;
/** Calls `found` with MapLibre's text when the value `v` at `where` does not fit the code `c` of
 * scripts/style-spec-values.mjs. An expression and a function are not checked (#1748). */
function checkValue(where: string, v: any, c: string, found: (where: string, why: string) => void) {
    const expression = c[0] !== '!', t = typeOf(v), kind = expression ? c[0] : c[1], arg = c.slice(expression ? 1 : 2), list = arg.split(',');
    if (expression && t === 'object') return;
    // (An array is an expression when its first element is the name of an operator of the style specification, as in
    // MapLibre GL JS; any other array is a literal, so `["abc", 1]` is checked as a value.)
    if (expression && t === 'array' && typeof v[0] === 'string' && operators.split(' ').includes(v[0])) return;
    const each = (code: string) => v.forEach((e: unknown, i: number) => checkValue(`${where}[${i}]`, e, '!' + code, found));
    const wrong = (what: string) => found(where, `${what} expected, ${t} found`);
    if (kind === 'n') {
        if (t !== 'number') wrong('number');
        else if (list[0] !== '' && v < +list[0]) found(where, `${v} is less than the minimum value ${list[0]}`);
        else if (list[1] !== '' && v > +list[1]) found(where, `${v} is greater than the maximum value ${list[1]}`);
    } else if (kind === 'c') {
        if (t !== 'string') wrong('color');
        else if (!parseColor(v)) found(where, `color expected, "${v}" found`);
    } else if (kind === 'b' || kind === 'S') {
        if (t !== (kind === 'b' ? 'boolean' : 'string')) wrong(kind === 'b' ? 'boolean' : 'string');
    } else if (kind === 'e') {
        if (!list.includes(v)) found(where, `expected one of [${list.join(', ')}], ${JSON.stringify(v)} found`);
    } else if (kind === 'p' || kind === 'N' || kind === 'C') {
        if (t !== 'array') checkValue(where, v, kind === 'C' ? '!c' : '!n,', found);
        else if (kind === 'p' ? v.length < 1 || v.length > 4 : v.length < 1) found(where, kind === 'p' ? `padding requires 1 to 4 values; ${v.length} values found` : 'array length at least 1 expected, length 0 found');
        else each(kind === 'C' ? 'c' : 'n,');
    } else if (t !== 'array') wrong('array');
    else if (kind === 'a' && arg && v.length !== +arg) found(where, `array length ${arg} expected, length ${v.length} found`);
    else each(kind === 'a' ? 'n,' : kind === 's' ? 'S' : 'e' + arg);
}
/** The properties of `sky`, `light`, `transition` and `terrain` of the style specification, each with its code for `checkValue`. */
const rootValues = {
    sky: 'sky-color c "#88c6fc"|horizon-color c "#ffffff"|fog-color c "#ffffff"|fog-ground-blend n0,1 0.5|horizon-fog-blend n0,1 0.8|sky-horizon-blend n0,1 0.5|atmosphere-blend n0,1 0.8|space-color c "rgba(0,0,0,0)"|star-intensity n0,1 0|milky-way-intensity n0,1 0',
    light: 'anchor emap,viewport "map"|position a3 [1.5,90,80]|color c "#ffffff"|intensity n0,1 0.5|ambient-color c "#334466"|ambient-intensity n0,1 0.5',
    transition: 'duration !n0, 300|delay !n0, 0',
    terrain: 'source !S "dem"|exaggeration n0, 1.5',
};
/** The sources, layers and projection of the style that the map has. (A map of the production compat entry, which `plugin()` gives the description, has no `styleNow`.) */
export const styleOf = (map: Map) => map.styleNow ? map.styleNow() : map.getStyle() as ReturnType<NonNullable<Map['styleNow']>>;
// (A value that refers to itself has no JSON and counts as different, #5620.)
const differ = (a: unknown, b: unknown) => { try { return a !== b && JSON.stringify(a) !== JSON.stringify(b); } catch { return true; } };
/** The properties of the style specification that the map does not read (and so are not in `SPEC` of src/style/style.ts), by layer type. */
const unread: Record<string, string> = {line: 'line-gradient', symbol: 'symbol-avoid-edges', heatmap: 'heatmap-color heatmap-geometry-mode',
    'color-relief': 'color-relief-color', 'fill-extrusion': 'fill-extrusion-ambient-occlusion-ground-intensity fill-extrusion-ambient-occlusion-ground-radius'};
/** The paint and layout properties of the style specification for the layer type `type` (with line-dash-offset of this library, #4362), or undefined for a type that the map does not know or that has none. */
export const layerProperties = (type: string) => Object.hasOwn(SPEC, type) && type !== 'custom'
    ? [...Object.values(SPEC[type]).map(p => p[0]).filter(n => n !== 'heatmap-no-such-property'), 'visibility', ...unread[type]?.split(' ') ?? []] : undefined;
/** The edit distance of `a` and `b` (Levenshtein). */
const distance = (a: string, b: string) => {
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
        const next = [i];
        for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        row = next;
    }
    return row[b.length];
};
/** The name of `names` that is nearest to `key`, within a third of its length (and at least `least` letters), so that a short key does not get an unrelated name, or ''. */
function nearestOf(key: string, names: readonly string[], least: number): string {
    let near = '', best = Math.max(least, Math.floor(key.length / 3)) + 1;
    for (const n of names) { const d = distance(key, n); if (d < best) { best = d; near = n; } }
    return near;
}
/** The operator that a misspelled one means, or ''. (`=` is as near to `!=` and to `e` as to `==`.) */
const nearestOperator = (op: string) => op === '=' ? '==' : nearestOf(op, operators.split(' '), 1);
/**
 * The warnings about the attributes and the own properties of a `<map-jr>` that look like a field of the description and are none:
 * a field that is only a property (`max-bounds`), another form of the name (`minzoom`), or a name one letter off (`min-zom`).
 * An attribute that looks like none of these can belong to a framework, so it gives no warning (#5321).
 */
export function elementMistakes(attributes: readonly string[], own: readonly string[], known: readonly string[], properties: readonly string[]): [number, string, string][] {
    const out: [number, string, string][] = [], bare = (n: string) => n.replace(/^no-/, '').replace(/-/g, '').toLowerCase();
    const near = (name: string, names: readonly string[]) => name.length > 4 ? names.find(n => distance(name, n) === 1) : undefined;
    for (const a of attributes) {
        if (known.includes(a) || ['id', 'class', 'style', 'nonce', 'start-on-visible'].includes(a)) continue;
        const attribute = known.find(k => bare(k) === bare(a)) ?? near(a, known), property = properties.find(p => p.toLowerCase() === bare(a));
        const off = attribute?.startsWith('no-') && !a.startsWith('no-');
        if (off) out.push([25321, a, attribute!]); else if (attribute) out.push([5321, a, attribute]); else if (property) out.push([35321, a, property]);
    }
    for (const p of own) { const right = properties.find(n => n.toLowerCase() === p.toLowerCase()) ?? near(p, properties); if (right) out.push([15321, p, right]); }
    return out;
}
/**
 * Calls `found` for each key of `paint` and `layout` of the layers that the style specification does not have for the
 * type of the layer, with the group, the key and the nearest property of that type ('' when none is near). A key of
 * `paint` that is a property and `-transition` is known. (#1139)
 */
export function unknownProperties(layers: unknown, found: (layer: {id: string; type: string}, group: string, key: string, near: string, right: string) => void) {
    for (const l of Array.isArray(layers) ? layers : []) {
        const known = layerProperties(l?.type);
        if (known) for (const g of ['paint', 'layout']) for (const k in l[g]) {
            // (A name of the other group is a fault too: the map reads `paint ?? layout`, MapLibre GL JS does not. #1683)
            if (known.includes(k)) {
                const layout = layoutNames.split('|').find(e => e.startsWith(l.type + ' '))!.split(' ').slice(1);
                if (layout.includes(k) !== (g === 'layout')) found(l, g, k, '', g === 'layout' ? 'paint' : 'layout');
                continue;
            }
            if (g === 'paint' && k.endsWith('-transition') && known.includes(k.slice(0, -11))) continue;
            const key = k.replace(/[A-Z_]/g, c => '-' + c.toLowerCase().replace('_', '')).replace(/-+/g, '-');
            found(l, g, k, nearestOf(key, known, 2), '');
        }
    }
}

/**
 * One check of a map. The kinds: 0, the container (`a` is the name that the user wrote), a second after the map is made; 1, the ids of the description and the
 * properties of the layers of the map, when the map is idle; 2, a description (`a`) after the description before it (`b`, none for the first); 3, a query for
 * features at `a` with the options `b`; 6, a query of `querySource` at `a` with the options and the `id` of the source in `b`; 4, the style `a` and the `sources` and `layers` of the description (`b`) to it (also their ids, images, zoom curves and properties), or with no `b`, the style of an update() that went to the map as edits (#1765); `a` can also be the style that the map has, without the layers of `b` (#1684, #1766); 9, a feature with no id under the pointer in the layer `a` of the source `b`
 * with `hoverState`; 1189, a GeoJSON source of `sources` with no `data` and no key in `data`; 4361, a source whose `live.trail.positions` is not a whole number of 0 or more; 7, `moveTo` with `fitPadding` or `fitMaxZoom` and no `bounds`; 4171, a `projection` that is a string; 1148 is the first description (kind 2) with `view` and `initialView.bounds`; 1144, `update` with the description object that the map has; 1190, `update` with a `view` that the map reported earlier and takes for a late echo; 1147, `padding` or `maxZoom` (the old names) in the options `b` of `a` (`initialView`, `moveTo()`, `fitBounds()` or `follow()`); 4114, `preload` (`b`) of `moveTo()` or `fitBounds()` (`a`) that is not a number of 0 or more or a boolean; 1647, the options `b` of an overlay in the call `a` (`overlay()`, `update()` or `patch()`). Kind 2 also warns 1195 for a control that `controls` has twice.
 */
export function check(c: Checked, kind: number, a?: any, b?: any) {
    const {map} = c;
    const warn = (code: number, x = '', y = '') => {
        const key = code + ' ' + x + ' ' + y;
        if (!c.warned.has(key)) { c.warned.add(key); console.warn(mistake(code, x, y)); }
    };
    /** Warns for each id that is not a layer (or a source) of the style. */
    const known = (code: number, ids: string[] | undefined, source?: boolean) => { for (const id of ids ?? []) if (!(source ? map.getSource(id) : map.getLayer(id))) warn(code, id); };
    /** Warns for each parameter that a layer gives to an image (`['image', name, {params}]`, also in `format`) and that is not a slot of the image. */
    const slots = (layers: any[], more: any[] = [], images = c.spec().images ?? {}) => {
        const params = (e: unknown) => {
            if (!Array.isArray(e)) return;
            if (e[0] === 'image' && typeof e[1] === 'string' && e[2]?.params) {
                const v = images[e[1]] as unknown, svg = String((v as {image?: unknown})?.image ?? v ?? '');
                // (Only for an image that the description has now: an image can come with a later description.)
                if (svg.trimStart().startsWith('<')) for (const k in e[2].params) if (!templateSlots(svg).includes(k)) warn(14, k, e[1]);
            }
            e.forEach(params);
        };
        for (const l of [...layers, ...more]) { params(l.layout?.['icon-image']); params(l.layout?.['text-field']); }
    };
    /** Warns for each property of the layers that the style specification does not have for the type of the layer (#1139). */
    const properties = (layers: unknown, projection?: {type?: unknown}) => {
        // (A roof direction outside 0 to 360 or a negative roof height reads as unset: #3814.)
        for (const l of Array.isArray(layers) ? layers : []) if (l?.type === 'fill-extrusion') for (const [g, k, bad] of [['layout', 'fill-extrusion-roof-direction', (v: number) => v < 0 || v > 360], ['paint', 'fill-extrusion-roof-height', (v: number) => v < 0]] as const) {
            const v = l[g]?.[k];
            if (typeof v === 'number' && bad(v)) warn(33814, `the fill-extrusion layer "${l.id}"`, k);
        }
        for (const l of Array.isArray(layers) ? layers : []) { const v = l?.type === 'fill-extrusion' && l.layout?.['fill-extrusion-roof-shape']; if (typeof v === 'string' && !roofShapes.includes(v)) warn(43814, `the fill-extrusion layer "${l.id}"`, JSON.stringify(v.slice(0, 40))); }
        // (A line-dasharray draws its first 16 values: #4420.)
        for (const l of Array.isArray(layers) ? layers : []) { const v = l?.type === 'line' && l.paint?.['line-dasharray']; if (Array.isArray(v) && v.length > 16 && typeof v[0] === 'number') warn(4420, `the line layer "${l.id}"`, String(v.length)); }
        // (The globe builds each tile cut to the sphere, and that cut keeps a roof flat: #3814.)
        if (projection?.type === 'globe') for (const l of Array.isArray(layers) ? layers : []) { const s = l?.type === 'fill-extrusion' && l.layout?.['fill-extrusion-roof-shape']; if (s && s !== 'flat') warn(13814, `the fill-extrusion layer "${l.id}"`); }
        unknownProperties(layers, (l, g, k, near, right) => right ? warn(1683, `the ${l.type} layer "${l.id}", ${g} property "${k}"`, right) : warn(1139, `the ${l.type} layer "${l.id}", ${g} property "${k}"`, near));
        // (Accepted, and read neither here nor by MapLibre GL JS 6.17: #1692.)
        for (const l of Array.isArray(layers) ? layers : []) if (l?.type === 'symbol' && l.layout?.['symbol-avoid-edges'] != null) warn(1692, `the symbol layer "${l.id}"`);
        // (The value `point` is the default, which the map draws: #5193.)
        for (const l of Array.isArray(layers) ? layers : []) if (l?.type === 'heatmap' && (l.layout?.['heatmap-geometry-mode'] ?? 'point') !== 'point') warn(5193, `the heatmap layer "${l.id}"`);
        // (The ambient occlusion on the ground of 27.3.0 is accepted and not drawn: #4498.)
        for (const l of Array.isArray(layers) ? layers : []) if (l?.type === 'fill-extrusion') for (const k in l.paint) if (k.startsWith('fill-extrusion-ambient-occlusion-ground-') && !k.endsWith('-transition') && l.paint[k] != null) warn(4498, `the fill-extrusion layer "${l.id}"`, k);
        // (Vertical text stays horizontal on the ground of a tilted map: #1009.)
        for (const l of Array.isArray(layers) ? layers : []) {
            const modes = l?.layout?.['text-writing-mode'];
            if (l?.type !== 'symbol' || !Array.isArray(modes) || !modes.includes('vertical') || (l.layout['symbol-placement'] ?? 'point') !== 'point') continue;
            if (l.layout['text-pitch-alignment'] === 'map') warn(1009, `the symbol layer "${l.id}"`, 'when "text-pitch-alignment" is "map"');
        }
        // (A color-relief layer draws an `interpolate` expression of the elevation, with at most 2048 stops, as src/style/style.ts reads it: #645.)
        for (const l of Array.isArray(layers) ? layers : []) if (l?.type === 'color-relief') {
            const e = l.paint?.['color-relief-color'];
            if (!Array.isArray(e) || !/^interpolate/.test(e[0])) warn(645, `the color-relief layer "${l.id}"`, e === undefined ? '' : 'set');
            else { const stopCount = e.slice(3).filter((v: unknown, i: number) => i % 2 < 1 && typeof v === 'number').length; if (stopCount > 2048) warn(10645, `the color-relief layer "${l.id}"`, String(stopCount)); }
        }
    };
    if (kind === 0) {
        // (An element that is hidden or not in the page has no rectangle: that is not this mistake.)
        const el = map.getContainer();
        if (el.isConnected && el.getClientRects().length && !el.clientHeight) warn(0, a);
    } else if (kind === 1) {
        if (!c.ready()) return;
        const spec = c.spec();
        // (An entry of `interactiveLayers` is a name, or an object that can make the layer draggable, #4875.)
        for (const l of spec.interactiveLayers ?? []) {
            if (typeof l === 'string') { known(1, [l]); continue; }
            const id = l?.layer, layer = map.getLayer(id) as {source?: string} | undefined, type = layer?.source && (map.getSource(layer.source) as {type?: string} | undefined)?.type;
            if (!l?.draggable) known(1, [id]);
            else if (!layer) warn(4875, id);
            else if (type !== 'geojson') warn(14875, id, layer.source);
            else if (!spec.onFeatureDrag) warn(24875, id);
        }
        const now = styleOf(map);
        properties(now?.layers, now?.projection);
        // (The icons of a live source are placed without collision, whatever the layer says: #4357.)
        for (const l of now?.layers ?? []) {
            const src = (l as {source?: unknown}).source, layout = (l as {layout?: Record<string, unknown>}).layout;
            if (l.type === 'symbol' && typeof src === 'string' && layout && (spec.sources?.[src] as {live?: unknown} | undefined)?.live) for (const k of ['icon-allow-overlap', 'icon-ignore-placement', 'icon-overlap']) {
                if (layout[k] === false || k === 'icon-overlap' && (layout[k] === 'never' || layout[k] === 'cooperative')) warn(14357, `the symbol layer "${l.id}"`, k);
            }
        }
        seedMistakes(now, warn);
        for (const l of now?.layers ?? []) { const src = (l as {source?: unknown}).source; if (typeof src === 'string' && !map.getSource(src) && !c.warned.has(`6 ${l.id} ${src}`)) warn(2, l.id, src); }
    } else if (kind === 2) {
        const next = a as Given, before = b as Given | undefined;
        // (A template that is replaced by one with other slots: the layers of the map give it the same parameters.)
        if (before && differ(next.images, before.images) && c.ready()) slots(styleOf(map)?.layers ?? [], [], next.images);
        if (!before && 'glyphs' in next) warn(20);
        if (!before && next.view && (next.initialView as {bounds?: unknown} | undefined)?.bounds) warn(1148, c.name);
        if (typeof next.projection === 'string') warn(4171, before ? 'update()' : c.name, next.projection);
        for (const id in next.sources) {
            const x = next.sources[id] as {type?: string; data?: unknown; live?: {trail?: {positions?: unknown} | null} | null} | null, trail = x?.live?.trail, n = trail?.positions;
            if (x?.type === 'geojson' && x.data == null && !(next.data && id in next.data)) warn(1189, id);
            if (trail && trail !== (before?.sources?.[id] as typeof x)?.live?.trail && !(Number.isInteger(n) && (n as number) >= 0)) warn(4361, id, JSON.stringify(n));
        }
        for (const k in next) if (k !== 'glyphs' && !descriptionFields.has(k)) k === 'extend' ? warn(10524) : warn(524, k);
        // (The member `trail` of a live point is read when the point comes, #4587: another trail for a point that the map has changes nothing, #5350.)
        for (const id in next.data) {
            const now = next.data[id], was = before?.data?.[id], trailed = (d: Given) => (d.sources?.[id] as {live?: {trail?: unknown} | null} | null | undefined)?.live?.trail;
            if (now === was || !was || !trailed(next) || !trailed(before!)) continue;
            const list = (d: unknown) => ((d as {features?: unknown[]}).features ?? [d]) as {id?: unknown; trail?: unknown}[], old = new globalThis.Map(list(was).map(f => [f?.id, f]));
            const bad = list(now).find(f => f?.trail && old.has(f.id) && differ(f.trail, old.get(f.id)!.trail));
            if (bad) warn(5350, id, String(bad.id));
        }
        // (The option `extrapolate` of a live source, and the features of its data that it cannot move on: #4363. A speed of 0 needs
        // no heading, as GeolocationCoordinates gives none then.)
        for (const id in next.sources) {
            const e = (next.sources[id] as {live?: {extrapolate?: unknown} | null} | null)?.live?.extrapolate;
            if (e == null) continue;
            if (!(typeof e === 'number' && e > 0 && e < Infinity)) { warn(4363, id, String(JSON.stringify(e))); continue; }
            const data = next.data?.[id] as {type?: string; features?: unknown[]} | undefined;
            if (data === before?.data?.[id] || !data || typeof data !== 'object') continue;
            for (const f of (data.type === 'FeatureCollection' && Array.isArray(data.features) ? data.features : [data]).slice(0, 1000) as {properties?: {speed?: unknown; heading?: unknown} | null}[]) {
                const speed = f?.properties?.speed, heading = f?.properties?.heading, hasSpeed = Number.isFinite(speed), hasHeading = Number.isFinite(heading);
                if (hasSpeed && speed !== 0 && !hasHeading) warn(14363, id, 'speed');
                else if (hasHeading && !hasSpeed) warn(14363, id, 'heading');
            }
        }
        if (next.controls !== before?.controls) {
            const keys = new Set<string>();
            for (const {key} of (next.controls ?? []).filter(c => typeof c?.key === 'string')) { if (keys.has(key)) key.startsWith('custom:') ? warn(1195, key.slice(7), 'c') : warn(1195, key.slice(0, key.indexOf('{'))); keys.add(key); }
        }
        if (next.sprite !== before?.sprite && next.sprite != null && !(Array.isArray(next.sprite) && next.sprite.every(s => typeof s?.id === 'string' && typeof s.url === 'string'))) warn(55, JSON.stringify(next.sprite));
        if (next.interactive && typeof next.interactive === 'object' && next.interactive !== before?.interactive) for (const k in next.interactive) { const v = (next.interactive as Record<string, unknown>)[k]; if (!gestureNames.includes(k)) warn(2412, k); else if (typeof v !== 'boolean') warn(2412, k, 'v'); }
        if (next.centerElevation != null && next.centerElevation !== before?.centerElevation && !(Number.isFinite(next.centerElevation) && Math.abs(next.centerElevation) <= 100000)) warn(3244, 'centerElevation', `${JSON.stringify(next.centerElevation) ?? String(next.centerElevation)} is not a height in meters between -100000 and 100000, so the map draws nothing. Write a number of meters, or null for the ground.`);
        if (next.padding != null && next.padding !== before?.padding) {
            const p = next.padding as unknown, ok = (n: unknown) => typeof n === 'number' && n >= 0 && n < Infinity;
            if (!(typeof p === 'object' ? Object.values(p!).every(ok) && Object.keys(p!).every(k => ['top', 'right', 'bottom', 'left'].includes(k)) : ok(p))) warn(3244, 'padding', `${JSON.stringify(p)} is not a number of pixels at or above 0, or an object of such numbers with the keys top, right, bottom and left. Write for example 40, or {left: 300}.`);
        }
        if (next.renderWorldCopies != null && next.renderWorldCopies !== before?.renderWorldCopies && typeof next.renderWorldCopies !== 'boolean') warn(3244, 'renderWorldCopies', `${JSON.stringify(next.renderWorldCopies)} is not true or false, so the map counts it as ${next.renderWorldCopies ? 'true' : 'false'}. Write true or false.`);
        if (next.loadingGrid != null && next.loadingGrid !== before?.loadingGrid && typeof next.loadingGrid !== 'boolean' && !(typeof next.loadingGrid == 'string' && parseColor(next.loadingGrid))) warn(3244, 'loadingGrid', `${JSON.stringify(next.loadingGrid)} is not true, false or a CSS color, so the map ${typeof next.loadingGrid == 'string' ? 'takes the color of the lines from the background of the style' : `counts it as ${next.loadingGrid ? 'true' : 'false'}`}. Write true, false or a color such as "#c8c4bc".`);
        // (The root values of the style, as MapLibre GL JS checks them; an expression and a zoom function are not checked, as in `checkValue`. #4159.)
        for (const f of ['sky', 'light', 'transition', 'terrain'] as const) {
            const v = next[f] as unknown as Record<string, unknown> | null | undefined;
            if (v == null || !differ(v, before?.[f])) continue;
            const spec = rootValues[f].split('|').map(e => e.split(' '));
            const names = spec.map(e => e[0]).join(', '), e0 = spec[0];
            if (typeof v !== 'object' || Array.isArray(v)) { warn(3244, f, `${JSON.stringify(v)} is not an object. The map keeps it in its style as written. Write an object with ${names}, for example {"${e0[0]}": ${e0[2]}}, or null for none.`); continue; }
            for (const k in v) {
                const [, code, example] = spec.find(e => e[0] === k) ?? [];
                if (f === 'light' && k === 'shadow-intensity') { warn(4499); continue; }
                if (!code) warn(3244, f, `"${k}" is not a property of "${f}". The map keeps it in its style as written and does not read it. Write one of ${names}.`);
                else checkValue(k, v[k], code, (_, why) => warn(3244, f, `"${k}": ${why}. The map keeps the value in its style as written. Write for example {"${k}": ${example}}.`));
            }
        }
        if (next.fonts !== before?.fonts) { const shown = fontsMistake(next.fonts); if (shown) warn(2265, 'fonts', shown); }
        for (const name in next.globalState) if (next.globalState[name] !== before?.globalState?.[name] && !isJson(next.globalState[name])) warn(22, name);
        if (next.locale != null && next.locale !== before?.locale) {
            if (typeof next.locale !== 'object' || Array.isArray(next.locale)) warn(685, 'the value is not an object');
            else for (const k in next.locale) if (typeof next.locale[k] !== 'string') warn(685, `the value of "${k}" is not a string`);
        }
        if (next.colorScheme != null && next.colorScheme !== before?.colorScheme && !['auto', 'light', 'dark'].includes(next.colorScheme)) warn(40, JSON.stringify(next.colorScheme));
        // (A change of `colorScheme` alone, as the control colorScheme() makes it, does not warn: #3232.)
        const selector = next.darkModeSelector;
        if (selector != null && selector !== before?.darkModeSelector) {
            let bad = badSelector(selector);
            if (!bad) try { map.getContainer().closest(selector); } catch { bad = true; }
            if (bad) warn(3232, String(JSON.stringify(selector)).slice(0, 80)); else if (next.colorScheme !== 'auto') warn(13232, JSON.stringify(next.colorScheme ?? 'light'));
        }
        const st = next.style as Record<string, unknown> | undefined;
        if (st && typeof st === 'object' && differ(st, before?.style)) {
            if (isStylePair(st)) { if (!st.light !== !st.dark) warn(46, st.light ? 'dark' : 'light', st.light ? 'light' : 'dark'); }
            else if (!('version' in st && 'layers' in st)) warn(45);
        }
        // (Leaving out `initialView` asks for nothing: an app can start with it and then control `view`, #5362.)
        if (before) for (const k of setupOnly) if (differ(next[k], before[k]) && !(k === 'initialView' && next[k] == null)) warn(8, k);
    } else if (kind === 3) {
        const o = b as FeatureOptions;
        if (c.ready()) known(3, o.layers);
        for (const k of ['sources', 'sourceLayers', 'geometry', 'zoom']) if (k in o) warn(12, k);
        if (!place(a) && o.radius !== undefined) warn(13, 'queryFeatures');
    } else if (kind === 6) {
        const o = b as SourceOptions & {id: string};
        if (c.ready()) known(4, [o.id], true);
        for (const k of ['layers', 'sources']) if (k in o) warn(12, k, 's');
        if (!place(a)) { if (o.radius !== undefined) warn(13, 'querySource'); if (o.zoom !== undefined) warn(11, 'zoom'); }
    } else if (kind === 34875) { if (((map.getSource(b) as {data?: {features?: unknown[]}} | undefined)?.data?.features?.length ?? 0) > 1) warn(34875, a, b); }
    else if (kind === 9) warn(30, a, (map.getSource(b) as {type?: string} | undefined)?.type ?? 'geojson');
    else if (kind === 7) warn(23);
    // (Each unknown option warns once for each map, whichever of overlay(), update() and patch() gave it first.)
    else if (kind === 1647) {
        for (const k in b) if (!overlayOptions.includes(k) && !c.warned.has('1647 ' + k)) { c.warned.add('1647 ' + k); console.warn(mistake(1647, k, a)); }
        // (`overlay()` and `update()` have the complete options. A marker takes a pair only: another form of `offset` has no effect.)
        const o = b as {popup?: boolean; offset?: unknown; occludedOpacity?: number};
        if (a !== 'patch()' && !o.popup && o.offset !== undefined && !Array.isArray(o.offset) && !c.warned.has('214')) { c.warned.add('214'); console.warn(mistake(214, a)); }
        if (a !== 'patch()' && o.popup && o.occludedOpacity !== undefined && !c.warned.has('4104')) { c.warned.add('4104'); console.warn(mistake(4104, a)); }
        const p = (b as {lngLat?: {source?: string}}).lngLat;
        if (p && typeof p.source === 'string' && !(c.spec().sources?.[p.source] as {live?: unknown} | undefined)?.live) warn(5352, a, p.source);
        const v = o.occludedOpacity;
        if (v !== undefined && !(typeof v === 'number' && v >= 0 && v <= 1)) warn(14104, a, JSON.stringify(v));
    }
    else if (kind === 1144) warn(1144);
    else if (kind === 1190) warn(1190);
    // (An error, the first description had no plugin: it goes to `onError`, or to the console.)
    else if (kind === 267) { if (!c.warned.has('267')) { c.warned.add('267'); map.fire('error', {error: new Error(mistake(267))}); } }
    else if (kind === 1147) { for (const k of ['padding', 'maxZoom']) if (k in b) warn(a === 'follow()' ? 21147 : 1147, a, k); }
    else if (kind === 65321) { if (typeof a !== 'function' && !Object.hasOwn(EASINGS, a as string)) warn(65321, JSON.stringify(a)); }
    else if (kind === 4114) { if (b !== undefined && typeof b !== 'boolean' && !(typeof b === 'number' && b >= 0)) warn(4114, a, JSON.stringify(b)); }
    else {
        // (A layer of the description takes the place of the layer of the style with its id, #5367. `styleLayers` keeps the replaced ones: `before` can name them by type.)
        const styleLayers: any[] = a.layers, taken = new Set(b?.layers?.map((l: any) => l?.id));
        if (taken.size) a = {...a, layers: styleLayers.filter(l => !taken.has(l?.id))};
        slots(a.layers, b?.layers);
        for (const l of [...a.layers, ...b?.layers ?? []]) for (const g of ['paint', 'layout'] as const) for (const k in l[g]) { const why = zoomCurveError(l[g][k]); if (why) warn(1057, `the layer "${l.id}", ${g} property "${k}"`, why); }
        properties([...a.layers, ...b?.layers ?? []], a.projection);
        // The values of the style and of `sources` and `layers` against the style specification, as the compat entry checks
        // them (#3830). (A GeoJSON source without `data` has its own warning, 1189, in kind 2. A legacy filter is not reported here.)
        for (const l of b?.layers ?? []) if (l?.type === 'custom') warn(5388, l.id);
        const all = [...a.layers, ...b?.layers ?? []], allSources: Record<string, any> = {};
        for (const [id, x] of Object.entries({...a.sources, ...b?.sources} as Record<string, any>)) {
            // (`live` of a GeoJSON source is an option of this library that the style does not get, #5326.)
            const {live: _, ...rest} = x ?? {};
            allSources[id] = x?.type === 'geojson' ? {...rest, data: x.data ?? {}} : x;
        }
        validateStyle({sources: allSources, layers: all}, (where, why, warning) => {
            const m = /^layers\[(\d+)\]\.?/.exec(where), l = m && all[+m[1]], rest = m ? where.slice(m[0].length) : '';
            // (A list whose first word is nearly the name of an operator is a misspelled expression, #5361. The texts of `validateStyle` are
            // those of MapLibre GL JS, which does not name the operator. A list of strings of a property that takes one, whose fault is at
            // an index, such as `text-variable-anchor`, is no expression.)
            const [, g, k, at] = /^(paint|layout)\.([\w-]+)(.*)/.exec(rest) ?? [], v = g && l[g][k!];
            const op = /^Unknown expression "([^"]+)"/.exec(why)?.[1] ?? (Array.isArray(v) && (!at || v.some(x => typeof x !== 'string')) ? v[0] : undefined);
            if (!warning && typeof op === 'string' && !operators.split(' ').includes(op) && nearestOperator(op)) return warn(5361, `${typeof l.id === 'string' ? `the layer "${l.id}"` : m![0].replace(/\.$/, '')}, ${g ? `${g}.${k}` : rest}`, op);
            // (`volatile` of a source has its own warning, 20648.)
            if (!warning && !why.endsWith('unknown property "volatile"')) warn(3830, typeof l?.id === 'string' ? `the layer "${l.id}"${rest && ', ' + rest}` : where.replace(/^sources\.([^.]+)(\.)?/, (_, id, dot) => `the source "${id}"${dot ? ', ' : ''}`), why);
        });
        // (Accepted, and read neither here nor by MapLibre GL JS 6.17: #1712.)
        if (a.centerAltitude != null) warn(1712);
        // (`volatile` of a source is read neither here nor by MapLibre GL JS 6.17: #648.)
        for (const [id, x] of Object.entries({...a.sources, ...b?.sources} as Record<string, {volatile?: unknown} | null>)) if (x?.volatile) warn(20648, `the source "${id}"`);
        if (!b) return;
        const extend = b as Pick<MapDescription, 'sources' | 'layers'>, sources = {...a.sources, ...extend.sources}, ids = new Set<string>(styleLayers.map(l => l.id));
        for (const {id, before, source} of (extend.layers ?? []) as {id: string; before?: string | {type: string}; source?: string}[]) {
            if (typeof before === 'string' ? before && !ids.has(before) : before && !styleLayers.some(l => l.type === before.type)) typeof before === 'string' ? warn(5, id, before) : warn(5410, id, JSON.stringify(before));
            if (source && !sources[source] && !Object.hasOwn(c.spec().data ?? {}, source)) warn(6, id, source);
            ids.add(id);
        }
    }
}

/** The members of the map that are private state of MapLibre GL JS, and what to use instead. (`painter` has its own
 * warning in src/compat/compat-map.ts, and the map has a `style` for wrappers.) */
const privateState: Record<string, string> = {
    transform: 'Use getCenter(), getZoom(), getBearing(), getPitch() and project(). react-map-gl 8 does not read it.',
};
/** The names that have warned, on the page: each name warns once. */
const reported = new Set<string>();
/** For each prototype that has a list: the name of its class in MapLibre GL JS and the public members of that class. */
const lists = new globalThis.Map<object, [string, Set<string>]>();
let watcher: object | undefined;

/**
 * The development build of the entry maplibre-compat calls this with its classes by the names of MapLibre GL JS. Reading
 * a public member of the MapLibre class that the class here does not have warns once for each name. A proxy goes at the
 * end of the prototype chain of each class, so it sees only the names that the instance, its classes and `Object` do
 * not have: a member that exists costs nothing, and the instances stay the same objects.
 */
export function watchMembers(classes: Record<string, {prototype: object}>, members: Record<string, string[]> = Object.fromEntries(Object.entries(maplibreMembers).map(([c, n]) => [c, n.split(' ')]))) {
    watcher ??= new Proxy(Object.prototype, {get(target, key, receiver) {
        // (Symbols and names that start with `_`, `$` or `@` are what frameworks probe and what MapLibre has as private
        // members: Vue reads `__v_skip`, React `$$typeof`. `then` and `toJSON` are not members of MapLibre, so they do not warn.)
        if (typeof key === 'string' && !/^[_$@]/.test(key)) for (let p = receiver; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
            const found = lists.get(p);
            if (!found) continue;
            const [cls, list] = found, name = (cls === 'Map' ? 'map.' : cls + '.') + key;
            if (list.has(key) && !reported.has(name)) {
                reported.add(name);
                console.warn(cls === 'Map' && privateState[key]
                    ? `[map-jr-gl] E206 ${name} is private state of MapLibre GL JS and does not exist in @map-jr/map-jr-gl/maplibre-compat. ${privateState[key]}`
                    : `[map-jr-gl] E10206 ${name} is not available in @map-jr/map-jr-gl/maplibre-compat. Remove the use, or see docs/migrate/maplibre-differences.md for what replaces it.`);
            }
            break;
        }
        return Reflect.get(target, key, receiver);
    }});
    for (const cls in classes) {
        if (!members[cls]) continue;
        let root = classes[cls].prototype;
        lists.set(root, [cls, new Set(members[cls])]);
        while (Object.getPrototypeOf(root) !== Object.prototype && Object.getPrototypeOf(root) !== watcher) root = Object.getPrototypeOf(root);
        if (Object.getPrototypeOf(root) === Object.prototype) Object.setPrototypeOf(root, watcher);
    }
}
