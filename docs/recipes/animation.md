# Show a moving location dot that the map follows

This example shows a location dot with a pulsing halo, which glides to each new position of a simulated GPS while the
center of the map follows it. A line behind the dot shows its last two minutes, and a dashed line shows the road, with
dashes that move along it. A drag ends the follow, and a button "Follow" starts it again.

<!-- example:animation:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The map follows a location dot with a pulsing halo. Below the
// map, it adds a button "Follow", which is shown after a drag ends the follow.
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated GPS: a car that drives up FDR Drive and back, with a new position
// each second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  // `t` goes from 0 to 1 in STEPS seconds, and back to 0.
  const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};
// The position as a GeoJSON point. The map knows it as the same point because
// it keeps its `id`.
const located = lngLat => ({
  type: 'Feature',
  id: 'me',
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});

// The road of the car, with dashes that move toward its end.
const route = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'LineString', coordinates: [FROM, TO]},
};

// A point of a `live` source glides from its last position to a new one in
// `glide` milliseconds, and `trail` keeps its last 120 positions (two minutes
// here) as a line, which ends at the point in every frame.
const sources = {
  me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
};
const layers = [
  // The dashed line of the road, under the trail.
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]},
  },
  // A line layer on the live source draws the trail.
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
// The halo grows from 8 to 24 pixels and fades out in 1.5 seconds, and starts
// again. The dashes of the road move by one period (3 + 4 line widths) each
// second, so the loop has no jump.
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
  // A drag, or `moveTo` with `center` or `bounds`, ends the follow. The map
  // does not follow the dot again while `follow` stays the same, so the page
  // removes it here.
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
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The map follows a location dot with a pulsing halo. Below the
// map, it adds a button "Follow", which is shown after a drag ends the follow.
// The compat entry has no `animations`, `live` sources or `follow`, so the page
// draws the dot as a Marker and moves it and the camera in each frame, as with
// MapLibre GL JS. A GeoJSON source that changes in each frame would build its
// tiles again each time, so the trail behind the dot is a line that the page
// sets again once a second.
import {Map, Marker} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated GPS: a car that drives up FDR Drive and back, with a new position
// each second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  // `t` goes from 0 to 1 in STEPS seconds, and back to 0.
  const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};

const start = nextPosition();
// The marker element is a dot with a halo. The CSS animation grows the halo
// from 8 to 24 pixels (the scale 1 to 3 of a circle of 8 pixels of radius) and
// fades it out in 1.5 seconds, and it stops when the user asks for reduced
// motion.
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

// The dot glides from its last position (`from`) to the new one (`to`) in one
// second, from the time `since`.
let from = start,
  to = start,
  since = 0;
let following = true,
  started = false;
map.once('idle', () => {
  started = true;
});
// The trail: the last 120 places where a glide started. Its line ends where the
// last glide started, so the dot is ahead.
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
  // One call of setData a second, not one in each frame.
  map.getSource('me-trail')?.setData({type: 'LineString', coordinates: trail});
}, 1000);
map.on('load', () => {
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
  // The camera follows from the first `idle`: a move in each frame before that
  // would keep the map from being idle.
  if (following && started) map.jumpTo({center: lngLat});
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
// A drag ends the follow.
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
// The map fills its parent element, so give the parent a height.
import {onMounted, onUnmounted, ref, shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated GPS: a car that drives up FDR Drive and back, with a new position
// each second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  // `t` goes from 0 to 1 in STEPS seconds, and back to 0.
  const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};
// The position as a GeoJSON point. The map knows it as the same point because
// it keeps its `id`.
const located = lngLat => ({
  type: 'Feature',
  id: 'me',
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});

// The road of the car, with dashes that move toward its end.
const route = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'LineString', coordinates: [FROM, TO]},
};

// A point of a `live` source glides from its last position to a new one in
// `glide` milliseconds, and `trail` keeps its last 120 positions (two minutes
// here) as a line, which ends at the point in every frame.
const sources = {
  me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
};
const layers = [
  // The dashed line of the road, under the trail.
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]},
  },
  // A line layer on the live source draws the trail.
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
// The halo grows from 8 to 24 pixels and fades out in 1.5 seconds, and starts
// again. The dashes of the road move by one period (3 + 4 line widths) each
// second, so the loop has no jump.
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
  <!--
    A drag, or `moveTo` with `center` or `bounds`, ends the follow and emits
    `followend`. The map does not follow the dot again while `follow` stays the
    same, so the page sets it to null there.
  -->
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
  <button :hidden="following" @click="following = true">Follow</button>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useEffect, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

// A simulated GPS: a car that drives up FDR Drive and back, with a new position
// each second.
const FROM = [-74.0063, 40.7041];
const TO = [-74.0008, 40.7077];
const STEPS = 45;
let step = 0;
const nextPosition = () => {
  // `t` goes from 0 to 1 in STEPS seconds, and back to 0.
  const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
  return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
};
// The position as a GeoJSON point. The map knows it as the same point because
// it keeps its `id`.
const located = lngLat => ({
  type: 'Feature',
  id: 'me',
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});

// The road of the car, with dashes that move toward its end.
const route = {
  type: 'Feature',
  properties: {},
  geometry: {type: 'LineString', coordinates: [FROM, TO]},
};

// A point of a `live` source glides from its last position to a new one in
// `glide` milliseconds, and `trail` keeps its last 120 positions (two minutes
// here) as a line, which ends at the point in every frame.
const sources = {
  me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
};
const layers = [
  // The dashed line of the road, under the trail.
  {
    id: 'route',
    type: 'line',
    source: 'route',
    paint: {'line-color': '#1d6fdc', 'line-width': 4, 'line-dasharray': [3, 4]},
  },
  // A line layer on the live source draws the trail.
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
// The halo grows from 8 to 24 pixels and fades out in 1.5 seconds, and starts
// again. The dashes of the road move by one period (3 + 4 line widths) each
// second, so the loop has no jump.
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
  // A drag, or `moveTo` with `center` or `bounds`, ends the follow and calls
  // `onFollowEnd`. The map does not follow the dot again while `follow` stays
  // the same, so the page sets it to null there.
  return (
    <>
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
      {!following && <button onClick={() => setFollowing(true)}>Follow</button>}
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  // A simulated GPS: a car that drives up FDR Drive and back, with a new
  // position each second.
  const FROM = [-74.0063, 40.7041];
  const TO = [-74.0008, 40.7077];
  const STEPS = 45;
  let step = 0;
  const nextPosition = () => {
    // `t` goes from 0 to 1 in STEPS seconds, and back to 0.
    const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
    return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
  };
  // The position as a GeoJSON point. The map knows it as the same point because
  // it keeps its `id`.
  const located = lngLat => ({
    type: 'Feature',
    id: 'me',
    properties: {},
    geometry: {type: 'Point', coordinates: lngLat},
  });

  // The road of the car, with dashes that move toward its end.
  const route = {
    type: 'Feature',
    properties: {},
    geometry: {type: 'LineString', coordinates: [FROM, TO]},
  };

  // A point of a `live` source glides from its last position to a new one in
  // `glide` milliseconds, and `trail` keeps its last 120 positions (two minutes
  // here) as a line, which ends at the point in every frame.
  const sources = {
    me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
  };
  const layers = [
    // The dashed line of the road, under the trail.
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
    // A line layer on the live source draws the trail.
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
  // The halo grows from 8 to 24 pixels and fades out in 1.5 seconds, and starts
  // again. The dashes of the road move by one period (3 + 4 line widths) each
  // second, so the loop has no jump.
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
  // (`$state.raw`: the map gets the feature itself, not a proxy of it.)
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
    // A drag, or `moveTo` with `center` or `bounds`, ends the follow. The map
    // does not follow the dot again while `follow` stays the same, so the page
    // sets it to null here.
    onFollowEnd: () => (following = false),
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<button hidden={following} onclick={() => (following = true)}>Follow</button>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Show a moving location dot that the map follows</title>
<!--
  The map follows a location dot
  with a pulsing halo. A button
  "Follow" below the map is shown
  after a drag ends the follow.
-->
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

  // A simulated GPS: a car that
  // drives up FDR Drive and back,
  // with a new position each
  // second.
  const FROM = [-74.0063, 40.7041];
  const TO = [-74.0008, 40.7077];
  const STEPS = 45;
  let step = 0;
  const nextPosition = () => {
    // `t` goes from 0 to 1 in
    // STEPS seconds, and back to
    // 0.
    const t = 1 - Math.abs((step++ % (2 * STEPS)) - STEPS) / STEPS;
    return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t];
  };
  // The position as a GeoJSON
  // point. The map knows it as
  // the same point because it
  // keeps its `id`.
  const located = lngLat => ({
    type: 'Feature',
    id: 'me',
    properties: {},
    geometry: {type: 'Point', coordinates: lngLat},
  });

  // The road of the car, with
  // dashes that move toward its
  // end.
  const route = {
    type: 'Feature',
    properties: {},
    geometry: {type: 'LineString', coordinates: [FROM, TO]},
  };

  // A point of a `live` source
  // glides from its last position
  // to a new one in `glide`
  // milliseconds, and `trail`
  // keeps its last 120 positions
  // (two minutes here) as a line,
  // which ends at the point in
  // every frame.
  const sources = {
    me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
  };
  const layers = [
    // The dashed line of the
    // road, under the trail.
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
    // A line layer on the live
    // source draws the trail.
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
  // The halo grows from 8 to 24
  // pixels and fades out in 1.5
  // seconds, and starts again.
  // The dashes of the road move
  // by one period (3 + 4 line
  // widths) each second, so the
  // loop has no jump.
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

  // A drag, or `moveTo` with
  // `center` or `bounds`, ends
  // the follow and dispatches
  // `map-followend`. The map does
  // not follow the dot again
  // while `follow` stays the
  // same, so the page sets it to
  // null here.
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

## How it works

- [`animations`](../reference/description.md#animations) makes the layer `me-halo` go from a radius of 8 to 24 pixels
  and from an opacity of 0.6 to 0 in 1500 ms, again and again. When the user asks for reduced motion
  (`prefers-reduced-motion: reduce`), the halo keeps the first values, 8 pixels and 0.6, and stays hidden under the
  dot. Set `essential: true` on an animation that must run then too.
- The option [`live`](../reference/description.md#live) of the source `me` makes its point glide. Each new position in
  [`data`](../reference/description.md#data) has the same `id`, so the point moves from its last position to the new
  one in `glide` milliseconds. Here `glide` is 1000, the time between two positions of the GPS.
- `trail: {positions: 120}` of the option `live` keeps the last 120 positions of the point, and the line layer
  `me-trail` on the source `me` draws them. The line ends where the dot is drawn in each frame, so it has no gap behind
  the dot and does not run ahead of it while the dot glides. See
  [The trail of a live point](../reference/description.md#the-trail-of-a-live-point).
- The layer `route` draws the road as a dashed line, and the second item of `animations` moves its dashes. The paint
  property `line-dash-offset` is in line widths, so an animation from `0` to the sum of `line-dasharray` (3 + 4 = 7)
  moves the dashes by one period in each pass, and the loop has no jump. A value that grows moves the dashes toward the
  end of the line, and `[7, 0]` moves them toward its start. Both entries draw `line-dash-offset`, and MapLibre GL JS
  rejects it; see [MapLibre differences](../reference/maplibre-differences.md#the-paint-property-line-dash-offset).
- [`follow`](../reference/description.md#follow-and-onfollowend) keeps the center of the map on the point with the `id`
  `me` of the source `me`, in each frame. The user can still zoom, rotate and tilt the map, and the map does it around
  the dot.
- A drag, or a call of [`moveTo`](../reference/map.md#moveto) with `center` or `bounds`, ends the follow and calls
  `onFollowEnd`. The map does not follow the same point again while `follow` stays the same, so the code sets `follow`
  to `null` there and shows the button. The button sets `follow` again. In Vue the callback is the event `followend`,
  and `<map-jr>` dispatches the event `map-followend`.
- A map with animations still reports `idle` once its style and tiles have loaded. The code of the animations loads on
  demand, with one request.

The compat example (`@map-jr/map-jr-gl/maplibre-compat`) draws the dot as a `Marker`, as an app for MapLibre GL JS does. The
element of the marker has the dot and the halo, and a CSS animation pulses the halo (it stops under
`prefers-reduced-motion`). The page calls `marker.setLngLat` in each frame with a position between the last two
positions, and `jumpTo` for the camera in each frame from the first `idle` until the event `dragstart`. A `jumpTo` that needs no new tile keeps `map.loaded()` true.

The page does not call `setData` in each frame, because a GeoJSON source that changes in each frame builds its tiles
again each time. It calls `setData` once a second for the trail, with the line of the last
places where a glide started.

## Limits

- `animations`, `live` and `follow` exist only in `@map-jr/map-jr-gl`. The compat entry has none of them.
- Only `circle` and `symbol` layers draw a `live` source, and `line` layers draw its trails. A symbol layer draws its
  icons without collision, and its text only when `text-allow-overlap` and `text-ignore-placement` are both `true`.
- A trail keeps at most 10,000 positions, and it does not draw `line-gradient`. While a point glides on 3D terrain, the end of its trail can be up to 100 ms of the glide behind the point.
- [`onClick`](../reference/description.md#onclick), `state.hover` and [`queryFeatures`](../reference/map.md#queryfeatures)
  find the points of a `live` source where a layer draws them now, with their current properties. A circle layer is
  tested with `circle-radius` and `circle-stroke-width`, and a symbol layer with the boxes of its icon and its text of
  the last frame. They do not find a trail.

## Variations

Each variation changes the Map Jr example.

### Make the halo breathe

Replace `animations` with an animation that goes back and forth:

```js
const animations = [
  {
    layer: 'me-halo',
    paint: {'circle-radius': [8, 16]},
    duration: 1200,
    easing: 'ease',
    repeat: 'alternate',
  },
];
```

### Draw the dot where the car is now

The dot of the example reaches each position when the next one arrives, so it is one second behind the car. With
[`extrapolate`](../reference/description.md#extrapolation), the dot moves on from each position at the `speed` (meters
per second) and the `heading` (degrees clockwise from north) of its feature. Replace `sources` and `located` with
these:

```js
// The dot moves on for at most 3 s after its last position, and a new
// position blends in over 1 s.
const sources = {me: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}};
// The speed and the heading of the simulated car, from its last position. A
// GPS gives them as coords.speed and coords.heading of watchPosition().
let last;
const located = lngLat => {
  // (Meters per degree: 111320 north, and less to the east by the cosine of
  // the latitude.)
  const from = last ?? lngLat;
  const cos = Math.cos((lngLat[1] * Math.PI) / 180);
  const east = (lngLat[0] - from[0]) * 111320 * cos;
  const north = (lngLat[1] - from[1]) * 111320;
  last = lngLat;
  return {
    type: 'Feature',
    id: 'me',
    properties: {
      speed: Math.hypot(east, north),
      heading: (Math.atan2(east, north) * 180) / Math.PI,
    },
    geometry: {type: 'Point', coordinates: lngLat},
  };
};
```

When the car turns back at the end of its road, the dot runs on past the end for one second and then blends back over
one second.

### Draw the car as an arrow

A `symbol` layer draws a live point as an icon, and `icon-rotate` turns the icon with the `heading` of the feature. The
icon of a live point is drawn without collision, so it never hides. This variation needs the `heading` of the previous
variation. Replace the layer `me-dot` with a symbol layer, and add `images`:

```js
// The arrow points up (north) and turns by the heading of the car.
const images = {
  car: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#2f7fd1" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" d="M12 2.5 19 20 12 16 5 20z"/></svg>',
};
const arrow = {
  id: 'me-dot',
  type: 'symbol',
  source: 'me',
  layout: {
    'icon-image': 'car',
    'icon-size': 1.2,
    'icon-rotate': ['get', 'heading'],
    'icon-rotation-alignment': 'map',
  },
};
```

Write `images` in `createMap`. While the point glides, `icon-rotate` turns the short way between two headings. The text
of a symbol layer of a live source is drawn only when the layer sets `text-allow-overlap` and `text-ignore-placement`
to `true`.

### Start with the map still

Remove the line `follow: FOLLOW,` from `createMap`, and create the button with `hidden: false`. The map follows the dot
after a click on "Follow".

## See also

- [`animations`](../reference/description.md#animations), [`live`](../reference/description.md#live) and
  [`follow`](../reference/description.md#follow-and-onfollowend) for every option and limit.
- [`patch`](../reference/map.md#patch) for a change of some fields of the description.
- [`geolocate()`](../reference/controls.md#geolocate) of `@map-jr/map-jr-gl/controls` draws the location dot of the user as
  a live point, which glides to each new position and which the camera follows while tracking is locked.
