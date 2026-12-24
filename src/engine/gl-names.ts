/** The name of the WebGL extension that releases a context before it is garbage-collected. */
export const LOSE_CONTEXT = 'WEBGL_lose_context';
/** The layer types whose shaders and drawing code are the part `layers`, which loads on demand (layers-more.ts, #2215). */
export const RARE_LAYERS = /^(heatmap|hillshade|color-relief)$/;
/** Whether the `layers` of a style have a building layer, whose drawing code is the part `buildings` (buildings.ts, #2861). */
export const hasBuildings = (layers: unknown) => Array.isArray(layers) && layers.some(l => l?.type === 'fill-extrusion');
/** Whether the `sky` of a style draws space around the globe or above the horizon of Mercator, whose code is the part `space` (#4108). */
export const hasSpace = (sky: unknown) => !!sky && typeof sky === 'object' && ['space-color', 'star-intensity', 'milky-way-intensity'].some(k => (sky as Record<string, unknown>)[k] !== undefined);
