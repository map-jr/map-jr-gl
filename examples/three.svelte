<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {MercatorCoordinate, plugin} from '@map-jr/map-jr-gl/maplibre-compat';
  import * as THREE from 'three';

  const place = [-74.0132, 40.7033];

  // The model in meters around the place: x to the east, y to the north, z up.
  const scene = new THREE.Scene();
  const tower = new THREE.Mesh(new THREE.BoxGeometry(60, 60, 300), new THREE.MeshLambertMaterial({color: '#d6453d'}));
  tower.position.z = 150;
  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.position.set(-1, -2, 3);
  scene.add(tower, sun, new THREE.AmbientLight('#fff', 1));

  // From these meters to the coordinates of the map.
  const origin = MercatorCoordinate.fromLngLat(place);
  const meter = origin.meterInMercatorCoordinateUnits();
  const toMap = new THREE.Matrix4().makeTranslation(origin.x, origin.y, 0).scale(new THREE.Vector3(meter, -meter, meter));

  const camera = new THREE.Camera();
  let renderer;
  const layer = {
    id: 'tower',
    type: 'custom',
    renderingMode: '3d',
    onAdd(map, gl) {
      renderer = new THREE.WebGLRenderer({canvas: map.getCanvas(), context: gl});
      renderer.autoClear = false;
    },
    render(gl, {defaultProjectionData}) {
      camera.projectionMatrix.fromArray(defaultProjectionData.mainMatrix).multiply(toMap);
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
  const model = plugin(map => {
    map.addLayer(layer);
    return () => map.removeLayer('tower');
  });

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: place, zoom: 15, pitch: 60, bearing: 20},
    attribution: {compact: true},
    plugins: [model],
  };
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
