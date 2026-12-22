// The module script of a page that has <div id="map" style="height: 500px"></div>. deck.gl draws three circles over
// the map, and terra-draw draws a polygon from clicks on the map (a click on the first point closes it). A line of text
// below the map counts the polygons.
import {createMap} from '@map-jr/map-jr-gl';
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ScatterplotLayer} from '@deck.gl/layers';
import {TerraDraw, TerraDrawPolygonMode} from 'terra-draw';
import {TerraDrawMapLibreGLAdapter} from 'terra-draw-maplibre-gl-adapter';

const places = [
  {name: 'City Hall', position: [-74.006, 40.7128]},
  {name: 'Wall Street', position: [-74.009, 40.7061]},
  {name: 'Battery Park', position: [-74.017, 40.7033]},
];

const container = document.getElementById('map');
const readout = document.createElement('p');
container.after(readout);
readout.textContent = 'Polygons: 0';

// deck.gl draws its layers on a canvas of its own over the map, and follows the camera of the map.
const overlay = new MapboxOverlay({
  layers: [new ScatterplotLayer({id: 'places', data: places, getPosition: d => d.position, getRadius: 80, getFillColor: [230, 50, 50]})],
});

// terra-draw is not a control: this function starts it with the map and returns the function that stops it.
const draw = map => {
  const terraDraw = new TerraDraw({adapter: new TerraDrawMapLibreGLAdapter({map}), modes: [new TerraDrawPolygonMode()]});
  terraDraw.start();
  terraDraw.setMode('polygon');
  terraDraw.on('finish', () => {
    readout.textContent = `Polygons: ${terraDraw.getSnapshot().filter(f => f.geometry.type === 'Polygon').length}`;
  });
  return () => terraDraw.stop();
};

// The plugins are in the first description: a map that was made without a plugin does not take one later.
const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0105, 40.7085], zoom: 14},
  plugins: [plugin(overlay), plugin(draw)],
});
