// An image of a map, rendered with the rasterizer that the module chooses for the Nitro preset (#3392). The style has
// no sources, so the route makes no request.
import {renderToImage} from '@map-jr/map-jr-gl/server';
import {getRasteriser} from '#map-jr-gl/rasteriser';

const style = {
  version: 8 as const,
  sources: {
    shape: {type: 'geojson' as const, data: {type: 'Polygon' as const, coordinates: [[[-40, -20], [40, -20], [0, 30], [-40, -20]]]}},
  },
  layers: [
    {id: 'bg', type: 'background' as const, paint: {'background-color': '#2f7fd1'}},
    {id: 'shape', type: 'fill' as const, source: 'shape', paint: {'fill-color': '#f2c84b'}},
  ],
};

export default defineEventHandler(async event => {
  const {image, contentType} = await renderToImage({style, center: [0, 0], zoom: 1, width: 400, height: 300, rasteriser: await getRasteriser()});
  setResponseHeader(event, 'content-type', contentType);
  return image;
});
