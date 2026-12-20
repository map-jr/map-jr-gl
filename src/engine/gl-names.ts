/** The name of the WebGL extension that releases a context before it is garbage-collected. */
export const LOSE_CONTEXT = 'WEBGL_lose_context';
/** The layer types whose shaders and drawing code are the part `layers`, which loads on demand (layers-more.ts, #2215). */
const RARE_LAYERS = /^(heatmap|hillshade|color-relief)$/;
/** Whether the layer `l` needs the part `layers`: a layer of a type of `RARE_LAYERS`, or a raster layer with `raster-color` (#4106). */
export const rareLayer = (l: any) => RARE_LAYERS.test(l?.type) || l?.type === 'raster' && l.paint?.['raster-color'] != null;
/** Whether the `sky` of a style draws space around the globe or above the horizon of Mercator, whose code is the part `space` (#4108). */
export const hasSpace = (sky: unknown) => !!sky && typeof sky === 'object' && ['space-color', 'star-intensity', 'milky-way-intensity'].some(k => (sky as Record<string, unknown>)[k] !== undefined);
