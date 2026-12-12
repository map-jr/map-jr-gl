# Show a moving location dot that the map follows

This example shows a location dot with a pulsing halo, which glides to each new position of a simulated GPS while the
center of the map follows it. A line behind the dot shows its last two minutes. A drag ends the follow, and a button "Follow" starts it again.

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

// A point of a `live` source glides from its last position to a new one in
// `glide` milliseconds, and `trail` keeps its last 120 positions (two minutes
// here) as a line, which ends at the point in every frame.
const sources = {
  me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
};
const layers = [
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
// again.
const animations = [
  {
    layer: 'me-halo',
    paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
    duration: 1500,
    easing: 'ease-out',
  },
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
  data: {me: located(start)},
  follow: FOLLOW,
  // A drag or `moveTo` ends the follow. The map does not follow the dot again
  // while `follow` stays the same, so the page removes it here.
  onFollowEnd: () => {
    map.patch({follow: null});
    followButton.hidden = false;
  },
});

followButton.onclick = () => {
  map.patch({follow: FOLLOW});
  followButton.hidden = true;
};
setInterval(() => map.patch({data: {me: located(nextPosition())}}), 1000);
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The map follows a location dot with a pulsing halo. Below the
// map, it adds a button "Follow", which is shown after a drag ends the follow.
// The compat entry has no `animations`, `live` sources or `follow`, so the page
// changes the halo, the dot, its trail and the camera in each frame, as with
// MapLibre GL JS.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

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
const located = lngLat => ({
  type: 'Feature',
  id: 'me',
  properties: {},
  geometry: {type: 'Point', coordinates: lngLat},
});

const start = nextPosition();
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
let following = true;
// The trail: the last 120 places where a glide started, and the dot.
const trail = [start];
const shown = () => {
  const t = Math.min(1, (performance.now() - since) / 1000);
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
};
setInterval(() => {
  from = shown();
  to = nextPosition();
  trail.push(from);
  if (trail.length > 120) trail.shift();
  since = performance.now();
}, 1000);
// The halo does not pulse when the user asks for reduced motion.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

const frame = now => {
  const lngLat = shown();
  map.getSource('me').setData(located(lngLat));
  map
    .getSource('me-trail')
    .setData({type: 'LineString', coordinates: [...trail, lngLat]});
  if (following) map.jumpTo({center: lngLat});
  if (!reduced.matches) {
    // The halo grows from 8 to 24 pixels and fades out in 1.5 seconds, and
    // starts again (ease-out).
    const t = 1 - (1 - (now % 1500) / 1500) ** 2;
    map.setPaintProperty('me-halo', 'circle-radius', 8 + 16 * t);
    map.setPaintProperty('me-halo', 'circle-opacity', 0.6 * (1 - t));
  }
  requestAnimationFrame(frame);
};

map.on('load', () => {
  map.addSource('me', {type: 'geojson', data: located(start)});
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
  map.addLayer({
    id: 'me-halo',
    type: 'circle',
    source: 'me',
    paint: {
      'circle-radius': 8,
      'circle-opacity': 0.6,
      'circle-color': '#2f7fd1',
    },
  });
  map.addLayer({
    id: 'me-dot',
    type: 'circle',
    source: 'me',
    paint: {
      'circle-radius': 7,
      'circle-color': '#2f7fd1',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  });
  requestAnimationFrame(frame);
});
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

// A point of a `live` source glides from its last position to a new one in
// `glide` milliseconds, and `trail` keeps its last 120 positions (two minutes
// here) as a line, which ends at the point in every frame.
const sources = {
  me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
};
const layers = [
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
// again.
const animations = [
  {
    layer: 'me-halo',
    paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
    duration: 1500,
    easing: 'ease-out',
  },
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
    A drag or `moveTo` ends the follow and emits `followend`. The map does not
    follow the dot again while `follow` stays the same, so the page sets it to
    null there.
  -->
  <MapJr
    :map-style="style"
    :initial-view="{center: start, zoom: 16}"
    :sources="sources"
    :layers="layers"
    :animations="animations"
    :data="{me: here}"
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

// A point of a `live` source glides from its last position to a new one in
// `glide` milliseconds, and `trail` keeps its last 120 positions (two minutes
// here) as a line, which ends at the point in every frame.
const sources = {
  me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
};
const layers = [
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
// again.
const animations = [
  {
    layer: 'me-halo',
    paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
    duration: 1500,
    easing: 'ease-out',
  },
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
  // A drag or `moveTo` ends the follow and calls `onFollowEnd`. The map does
  // not follow the dot again while `follow` stays the same, so the page sets it
  // to null there.
  return (
    <>
      <MapJr
        mapStyle={style}
        initialView={{center: start, zoom: 16}}
        sources={sources}
        layers={layers}
        animations={animations}
        data={{me: here}}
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

  // A point of a `live` source glides from its last position to a new one in
  // `glide` milliseconds, and `trail` keeps its last 120 positions (two minutes
  // here) as a line, which ends at the point in every frame.
  const sources = {
    me: {type: 'geojson', live: {glide: 1000, trail: {positions: 120}}},
  };
  const layers = [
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
  // again.
  const animations = [
    {
      layer: 'me-halo',
      paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
      duration: 1500,
      easing: 'ease-out',
    },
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
    data: {me: here},
    follow: following ? FOLLOW : null,
    // A drag or `moveTo` ends the follow. The map does not follow the dot again
    // while `follow` stays the same, so the page sets it to null here.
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
  const animations = [
    {
      layer: 'me-halo',
      paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]},
      duration: 1500,
      easing: 'ease-out',
    },
  ];
  const FOLLOW = {source: 'me', id: 'me'};

  const map = document.getElementById('map');
  const followButton = document.getElementById('follow');
  map.attribution = {compact: true};
  map.sources = sources;
  map.layers = layers;
  map.animations = animations;
  map.data = {me: located(nextPosition())};
  map.follow = FOLLOW;

  // A drag or `moveTo` ends the
  // follow and dispatches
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
  setInterval(() => (map.data = {me: located(nextPosition())}), 1000);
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
- [`follow`](../reference/description.md#follow-and-onfollowend) keeps the center of the map on the point with the
  `id` `me` of the source `me`, in each frame. The user can still zoom, rotate and tilt the map.
- A drag or a call of [`moveTo`](../reference/map.md#moveto) ends the follow and calls `onFollowEnd`. The map does not
  follow the same point again while `follow` stays the same, so the code sets `follow` to `null` there and shows the
  button. The button sets `follow` again. In Vue the callback is the event `followend`, and `<map-jr>` dispatches the
  event `map-followend`.
- A map with animations still reports `idle` once its style and tiles have loaded. The code of the animations loads on
  demand, with one request.

The compat example (`@map-jr/map-jr-gl/maplibre-compat`) does the work on the page in each frame, as an app for
MapLibre GL JS does. It calls `setPaintProperty` for the halo, `setData` with a position between the last two
positions for the dot, `setData` with the line of the last positions and that position for the trail, and `jumpTo` for
the camera until the event `dragstart`. Each `setData` of the trail cuts the whole line into tiles again.

## Limits

- `animations`, `live` and `follow` exist only in `@map-jr/map-jr-gl`. The compat entry has none of them.
- Only `circle` layers draw a `live` source, and `line` layers draw its trails.
- A trail keeps at most 10,000 positions, and it does not draw `line-gradient`.
- `onClick`, hover and queries do not find the points of a `live` source.
- With 3D terrain, the points of a `live` source are drawn at the height 0, not on the ground.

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

### Start with the map still

Remove the line `follow: FOLLOW,` from `createMap`, and create the button with `hidden: false`. The map follows the dot
after a click on "Follow".

## See also

- [`animations`](../reference/description.md#animations), [`live`](../reference/description.md#live) and
  [`follow`](../reference/description.md#follow-and-onfollowend) for every option and limit.
- [`patch`](../reference/map.md#patch) for a change of some fields of the description.
