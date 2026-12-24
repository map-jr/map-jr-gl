# Follow a moving vehicle

This car sends its position once a second. The map moves the car smoothly between the positions, draws a trail behind
it, and follows it. When the user moves the map, the map stops following the car. The button Follow makes the map follow
the car again.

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

See [Animation](../guide/animation.md) to learn how each part of the example works.
