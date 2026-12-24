# Animation

A map can show something that moves, such as a bus or a delivery. When a new position arrives, the point moves
there smoothly and does not jump.

The map can also repeat an effect on a layer. For example, a circle that pulses draws attention to a place, and moving
dashes show the direction of a route.

These options work with `createMap`, Vue, React, Svelte and `<map-jr>`, but not with the MapLibre compat entry.

## Move a point smoothly

This bus sends a new position once a second. The option `live` with a `glide` moves the bus from its last position to the
new one:

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const stops = [
  [-74.0063, 40.7041],
  [-74.0045, 40.7055],
  [-74.0026, 40.7066],
  [-74.0008, 40.7077],
];
const busAt = position => ({
  type: 'Feature',
  id: 'bus-12',
  properties: {},
  geometry: {type: 'Point', coordinates: position},
});

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0035, 40.706], zoom: 15},
  sources: {buses: {type: 'geojson', live: {glide: 1000}}},
  data: {buses: busAt(stops[0])},
  layers: [
    {
      id: 'buses',
      type: 'circle',
      source: 'buses',
      paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
    },
  ],
});

let step = 0;
setInterval(() => {
  step = (step + 1) % stops.length;
  map.patch({data: {buses: busAt(stops[step])}});
}, 1000);
```

**Vue**

```vue [Vue]
<script setup>
import {onMounted, onUnmounted, shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const stops = [
  [-74.0063, 40.7041],
  [-74.0045, 40.7055],
  [-74.0026, 40.7066],
  [-74.0008, 40.7077],
];
const busAt = position => ({
  type: 'Feature',
  id: 'bus-12',
  properties: {},
  geometry: {type: 'Point', coordinates: position},
});
const sources = {buses: {type: 'geojson', live: {glide: 1000}}};
const data = shallowRef({buses: busAt(stops[0])});
const layers = [
  {
    id: 'buses',
    type: 'circle',
    source: 'buses',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  },
];

let step = 0;
let timer;
onMounted(() => {
  timer = setInterval(() => {
    step = (step + 1) % stops.length;
    data.value = {buses: busAt(stops[step])};
  }, 1000);
});
onUnmounted(() => clearInterval(timer));
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0035, 40.706], zoom: 15}"
      :sources="sources"
      :data="data"
      :layers="layers"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {useEffect, useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const stops = [
  [-74.0063, 40.7041],
  [-74.0045, 40.7055],
  [-74.0026, 40.7066],
  [-74.0008, 40.7077],
];
const busAt = position => ({
  type: 'Feature',
  id: 'bus-12',
  properties: {},
  geometry: {type: 'Point', coordinates: position},
});
const sources = {buses: {type: 'geojson', live: {glide: 1000}}};
const layers = [
  {
    id: 'buses',
    type: 'circle',
    source: 'buses',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  },
];

export default function BusMap() {
  const [step, setStep] = useState(0);
  const data = useMemo(() => ({buses: busAt(stops[step])}), [step]);

  useEffect(() => {
    const timer = setInterval(
      () => setStep(step => (step + 1) % stops.length),
      1000,
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-74.0035, 40.706], zoom: 15}}
        sources={sources}
        data={data}
        layers={layers}
      />
    </div>
  );
}
```

`glide` is the time that the bus takes to move to a new position, in milliseconds. This bus sends a position every second, so
`glide` is 1000. The bus then reaches each position when the next position arrives, and it moves without a stop. For a bus
that sends a position every 5 seconds, set `glide` to 5000.

The `id` of the feature tells the map which bus moved, so each bus needs an `id` that stays the same. You can also send
many buses together, as a `FeatureCollection`.

## Draw the path behind the point

Add `trail` to the source, and draw it with a `line` layer:

```js
const sources = {
  buses: {type: 'geojson', live: {glide: 1000, trail: {positions: 60}}},
};
const trailLayer = {
  id: 'bus-trail',
  type: 'line',
  source: 'buses',
  paint: {'line-color': '#e9a19c', 'line-width': 4},
};
```

The line goes through the last 60 positions of each bus. Put the trail before the bus in `layers`, so that the bus is drawn on
top of the line.

## Follow the point

`follow` keeps the point in the center of the map while the point moves:

**Map Jr**

```js uses=map [Map Jr]
map.patch({
  follow: {source: 'buses', id: 'bus-12'},
  onFollowEnd: () => map.patch({follow: null}),
});
```

**Vue**

```vue uses=sources,data,layers [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const follow = ref({source: 'buses', id: 'bus-12'});
</script>

<template>
  <!-- The event followend is the same as onFollowEnd of createMap. -->
  <MapJr
    :sources="sources"
    :data="data"
    :layers="layers"
    :follow="follow"
    @followend="follow = null"
  />
</template>
```

**React**

```jsx uses=sources,data,layers [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

function BusMap() {
  // Keep the state, the data and the timer of the first BusMap here.
  const [follow, setFollow] = useState({source: 'buses', id: 'bus-12'});
  return (
    <MapJr
      sources={sources}
      data={data}
      layers={layers}
      follow={follow}
      onFollowEnd={() => setFollow(null)}
    />
  );
}
```

People can still zoom and turn the map. When they drag the map, the map stops following the point and calls
`onFollowEnd`. Set `follow` to `null` when this happens, as this code does. To follow the point again, for example after a
click on a button, set `follow` to the point again.

## Turn an icon in the direction of travel

Send the direction as the property `heading` of the point, in degrees clockwise from north. Then replace the `circle` layer of
the bus with a `symbol` layer, which can turn its icon:

```js
const busArrow = `<svg viewBox="0 0 24 24">
  <path fill="#d6453d" d="M12 2l8 20-8-5-8 5z" />
</svg>`;
const busLayer = {
  id: 'buses',
  type: 'symbol',
  source: 'buses',
  layout: {
    'icon-image': 'busArrow',
    'icon-rotate': ['get', 'heading'],
    'icon-rotation-alignment': 'map',
  },
};
```

See [Icons and labels](images-and-fonts.md#draw-an-icon-with-a-name) to add `busArrow` to `images`. The icon turns as
smoothly as the point moves. With `icon-rotation-alignment` set to `map`, the arrow still points along the street when
the map turns.

## Make a point pulse

`animations` changes a value of a layer again and again. This circle grows and fades out, once every 1.5 seconds:

```js
const haloLayer = {
  id: 'bus-halo',
  type: 'circle',
  source: 'buses',
  paint: {'circle-color': '#d6453d'},
};
const animations = [
  {
    layer: 'bus-halo',
    paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
    duration: 1500,
    easing: 'ease-out',
  },
];
```

Put `haloLayer` before the bus in `layers`, so that the halo is drawn below the bus, and pass `animations` to the map. Each value
goes from the first number to the second number, and then starts again at the first number. To make a value go back and forth,
set `repeat: 'alternate'`.

When reduced motion is turned on in the system, the layer keeps the first value. Set `essential: true` when the
animation carries information that people need.

## Move the dashes of a line

Moving dashes show the direction of a route. Animate `line-dash-offset` on a line that has a `line-dasharray`:

```js
const routeLayer = {
  id: 'route',
  type: 'line',
  source: 'route',
  paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]},
};
const animations = [
  {layer: 'route', paint: {'line-dash-offset': [0, 7]}, duration: 1000},
];
```

Add the line of the route to `data` with the name `route`, and pass `animations` to the map. The second number, 7, is the
length of one dash and one gap together (3 + 4). With this number, the dashes move without a jump. To change the
direction, write `[7, 0]`.

## Example: a car that the map follows

A simulated car sends its position once a second. The map moves the car smoothly, follows it, and draws a pulsing halo and a
trail. The dashes of the route move toward the end of the road. Drag the map to stop following the car, and click Follow to
start again.

<!-- example:animation:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated car on FDR Drive, which sends its position once a second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};
const located = lngLat => ({
  type: 'Feature',
  id: 'me',
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});

const route = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'LineString', coordinates: [FROM, TO]},
};

const sources = {
  me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
};
const layers = [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]},
  },
  {
    id: 'me-trail',
    type: 'line',
    source: 'me',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#9cc3ec', 'line-width': 4},
  },
  {
    id: 'me-halo',
    type: 'circle',
    source: 'me',
    paint: {'circle-color': '#2f7fd1'},
  },
  {
    id: 'me-dot',
    type: 'circle',
    source: 'me',
    paint: {
      'circle-radius': 7,
      'circle-color': '#2f7fd1',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  },
];
const animations = [
  {
    layer: 'me-halo',
    paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
    duration: 1500,
    easing: 'ease-out',
  },
  {layer: 'route', paint: {'line-dash-offset': [0, 7]}, duration: 1000},
];
const FOLLOW = {source: 'me', id: 'me'};

const container = document.getElementById('map');
const followButton = Object.assign(document.createElement('button'), {
  textContent: 'Follow',
  hidden: true,
});
container.after(followButton);

const start = nextPosition();
const map = createMap(container, {
  style,
  initialView: {center: start, zoom: 16},
  attribution: {compact: true},
  sources,
  layers,
  animations,
  data: {me: located(start), route},
  follow: FOLLOW,
  onFollowEnd: () => {
    map.patch({follow: null});
    followButton.hidden = false;
  },
});

followButton.onclick = () => {
  map.patch({follow: FOLLOW});
  followButton.hidden = true;
};
setInterval(
  () => map.patch({data: {me: located(nextPosition()), route}}),
  1000,
);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, Marker} from '@map-jr/map-jr-gl/maplibre-compat';

// live, follow and animations are options of createMap. This code moves a
// marker and the map in each frame.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated car on FDR Drive, which sends its position once a second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};

const start = nextPosition();
document.head.append(
  Object.assign(document.createElement('style'), {
    textContent: `
  .me { position: relative; width: 0; height: 0; }
  .me::before, .me::after {
    content: ''; position: absolute; border-radius: 50%; box-sizing: border-box;
    background: #2f7fd1;
  }
  .me::before {
    left: -8px; top: -8px; width: 16px; height: 16px; opacity: 0.6;
    animation: me-halo 1.5s cubic-bezier(0, 0, 0.5, 1) infinite;
  }
  .me::after {
    left: -9px; top: -9px; width: 18px; height: 18px; border: 2px solid #fff;
  }
  @keyframes me-halo {
    from { transform: scale(1); opacity: 0.6; }
    to { transform: scale(3); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) { .me::before { animation: none; } }`,
  }),
);
const element = Object.assign(document.createElement('div'), {className: 'me'});

const map = new Map({
  container: 'map',
  style,
  center: start,
  zoom: 16,
  attributionControl: {compact: true},
});
const followButton = Object.assign(document.createElement('button'), {
  textContent: 'Follow',
  hidden: true,
});
map.getContainer().after(followButton);

let from = start,
  to = start,
  since = 0;
let following = true,
  started = false;
map.once('idle', () => {
  started = true;
});
const trail = [start];
const shown = () => {
  const t = Math.min(1, (performance.now() - since) / 1000);
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
};
setInterval(() => {
  from = shown();
  to = nextPosition();
  since = performance.now();
  trail.push(from);
  if (trail.length > 120) trail.shift();
  map.getSource('me-trail')?.setData({type: 'LineString', coordinates: trail});
}, 1000);
map.on('load', () => {
  map.addSource('route', {
    type: 'geojson',
    data: {type: 'LineString', coordinates: [FROM, TO]},
  });
  map.addLayer({
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]},
  });
  map.addSource('me-trail', {
    type: 'geojson',
    data: {type: 'LineString', coordinates: [start, start]},
  });
  map.addLayer({
    id: 'me-trail',
    type: 'line',
    source: 'me-trail',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#9cc3ec', 'line-width': 4},
  });
});
const marker = new Marker({element}).setLngLat(start).addTo(map);

const frame = () => {
  const lngLat = shown();
  marker.setLngLat(lngLat);
  if (following && started) map.jumpTo({center: lngLat});
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
map.on('dragstart', () => {
  following = false;
  followButton.hidden = false;
});
followButton.onclick = () => {
  following = true;
  followButton.hidden = true;
};
```

**Vue**

```vue [Vue]
<script setup>
import {onMounted, onUnmounted, ref, shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated car on FDR Drive, which sends its position once a second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};
const located = lngLat => ({
  type: 'Feature',
  id: 'me',
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});

const route = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'LineString', coordinates: [FROM, TO]},
};

const sources = {
  me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
};
const layers = [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]},
  },
  {
    id: 'me-trail',
    type: 'line',
    source: 'me',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#9cc3ec', 'line-width': 4},
  },
  {
    id: 'me-halo',
    type: 'circle',
    source: 'me',
    paint: {'circle-color': '#2f7fd1'},
  },
  {
    id: 'me-dot',
    type: 'circle',
    source: 'me',
    paint: {
      'circle-radius': 7,
      'circle-color': '#2f7fd1',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  },
];
const animations = [
  {
    layer: 'me-halo',
    paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
    duration: 1500,
    easing: 'ease-out',
  },
  {layer: 'route', paint: {'line-dash-offset': [0, 7]}, duration: 1000},
];
const FOLLOW = {source: 'me', id: 'me'};

const start = nextPosition();
const here = shallowRef(located(start));
const following = ref(true);
let timer;
onMounted(
  () =>
    (timer = setInterval(() => (here.value = located(nextPosition())), 1000)),
);
onUnmounted(() => clearInterval(timer));
</script>

<template>
  <div style="height: 400px">
    <MapJr
      :map-style="style"
      :initial-view="{center: start, zoom: 16}"
      :sources="sources"
      :layers="layers"
      :animations="animations"
      :data="{me: here, route}"
      :follow="following ? FOLLOW : null"
      :attribution="{compact: true}"
      @followend="following = false"
    />
  </div>
  <button :hidden="following" @click="following = true">Follow</button>
</template>
```

**React**

```jsx [React]
import {useEffect, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated car on FDR Drive, which sends its position once a second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};
const located = lngLat => ({
  type: 'Feature',
  id: 'me',
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});

const route = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'LineString', coordinates: [FROM, TO]},
};

const sources = {
  me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
};
const layers = [
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]},
  },
  {
    id: 'me-trail',
    type: 'line',
    source: 'me',
    layout: {'line-cap': 'round', 'line-join': 'round'},
    paint: {'line-color': '#9cc3ec', 'line-width': 4},
  },
  {
    id: 'me-halo',
    type: 'circle',
    source: 'me',
    paint: {'circle-color': '#2f7fd1'},
  },
  {
    id: 'me-dot',
    type: 'circle',
    source: 'me',
    paint: {
      'circle-radius': 7,
      'circle-color': '#2f7fd1',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  },
];
const animations = [
  {
    layer: 'me-halo',
    paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
    duration: 1500,
    easing: 'ease-out',
  },
  {layer: 'route', paint: {'line-dash-offset': [0, 7]}, duration: 1000},
];
const FOLLOW = {source: 'me', id: 'me'};
const start = nextPosition();

export default function Animation() {
  const [here, setHere] = useState(() => located(start)),
    [following, setFollowing] = useState(true);
  useEffect(() => {
    const timer = setInterval(() => setHere(located(nextPosition())), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle={style}
          initialView={{center: start, zoom: 16}}
          sources={sources}
          layers={layers}
          animations={animations}
          data={{me: here, route}}
          follow={following ? FOLLOW : null}
          attribution={{compact: true}}
          onFollowEnd={() => setFollowing(false)}
        />
      </div>
      {!following && <button onClick={() => setFollowing(true)}>Follow</button>}
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  // A simulated car on FDR Drive, which sends its position once a second.
  const FROM = [-74.0063, 40.7041];
  const TO = [-74.0008, 40.7077];
  const STEPS = 45;
  let step = 0;
  const nextPosition = () => {
    const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
    return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
  };
  const located = lngLat => ({
    type: 'Feature',
    id: 'me',
    properties: {},
    geometry: {type: 'Point', coordinates: lngLat},
  });

  const route = {
    type: 'Feature',
    properties: {},
    geometry: {type: 'LineString', coordinates: [FROM, TO]},
  };

  const sources = {
    me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
  };
  const layers = [
    {
      id: 'route',
      type: 'line',
      source: 'route',
      paint: {
        'line-color': '#1d6fdc',
        'line-width': 4,
        'line-dasharray': [3, 4],
      },
    },
    {
      id: 'me-trail',
      type: 'line',
      source: 'me',
      layout: {'line-cap': 'round', 'line-join': 'round'},
      paint: {'line-color': '#9cc3ec', 'line-width': 4},
    },
    {
      id: 'me-halo',
      type: 'circle',
      source: 'me',
      paint: {'circle-color': '#2f7fd1'},
    },
    {
      id: 'me-dot',
      type: 'circle',
      source: 'me',
      paint: {
        'circle-radius': 7,
        'circle-color': '#2f7fd1',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#fff',
      },
    },
  ];
  const animations = [
    {
      layer: 'me-halo',
      paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
      duration: 1500,
      easing: 'ease-out',
    },
    {layer: 'route', paint: {'line-dash-offset': [0, 7]}, duration: 1000},
  ];
  const FOLLOW = {source: 'me', id: 'me'};

  const start = nextPosition();
  let here = $state.raw(located(start)),
    following = $state(true);
  $effect(() => {
    const timer = setInterval(() => (here = located(nextPosition())), 1000);
    return () => clearInterval(timer);
  });
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: start, zoom: 16},
    attribution: {compact: true},
    sources,
    layers,
    animations,
    data: {me: here, route},
    follow: following ? FOLLOW : null,
    onFollowEnd: () => (following = false),
  });
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
<button hidden={following} onclick={() => (following = true)}>Follow</button>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Show a moving location dot that the map follows</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0063,40.7041"
  zoom="16"
  style="height: 500px"
></map-jr>
<button id="follow" hidden>Follow</button>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  // A simulated car on FDR Drive,
  // which sends its position once
  // a second.
  const FROM = [-74.0063, 40.7041];
  const TO = [-74.0008, 40.7077];
  const STEPS = 45;
  let step = 0;
  const nextPosition = () => {
    const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
    return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
  };
  const located = lngLat => ({
    type: 'Feature',
    id: 'me',
    properties: {},
    geometry: {type: 'Point', coordinates: lngLat},
  });

  const route = {
    type: 'Feature',
    properties: {},
    geometry: {type: 'LineString', coordinates: [FROM, TO]},
  };

  const sources = {
    me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
  };
  const layers = [
    {
      id: 'route',
      type: 'line',
      source: 'route',
      paint: {
        'line-color': '#1d6fdc',
        'line-width': 4,
        'line-dasharray': [3, 4],
      },
    },
    {
      id: 'me-trail',
      type: 'line',
      source: 'me',
      layout: {'line-cap': 'round', 'line-join': 'round'},
      paint: {'line-color': '#9cc3ec', 'line-width': 4},
    },
    {
      id: 'me-halo',
      type: 'circle',
      source: 'me',
      paint: {'circle-color': '#2f7fd1'},
    },
    {
      id: 'me-dot',
      type: 'circle',
      source: 'me',
      paint: {
        'circle-radius': 7,
        'circle-color': '#2f7fd1',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#fff',
      },
    },
  ];
  const animations = [
    {
      layer: 'me-halo',
      paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
      duration: 1500,
      easing: 'ease-out',
    },
    {layer: 'route', paint: {'line-dash-offset': [0, 7]}, duration: 1000},
  ];
  const FOLLOW = {source: 'me', id: 'me'};

  const map = document.getElementById('map');
  const followButton = document.getElementById('follow');
  map.attribution = {compact: true};
  map.sources = sources;
  map.layers = layers;
  map.animations = animations;
  map.data = {me: located(nextPosition()), route};
  map.follow = FOLLOW;

  map.addEventListener('map-followend', () => {
    map.follow = null;
    followButton.hidden = false;
  });
  followButton.onclick = () => {
    map.follow = FOLLOW;
    followButton.hidden = true;
  };
  setInterval(() => (map.data = {me: located(nextPosition()), route}), 1000);
</script>
```
<!-- example:animation:end -->

## See also

- [`live`](../reference/description.md#live), to show where a point is now and not where it was a moment ago
- [Move the map](view-and-camera.md), to fly to a place
- [Draw a flight track in the air](../examples/flight-track.md), to draw a path above the ground
