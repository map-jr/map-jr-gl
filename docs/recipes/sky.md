# Change the sky and the light

This example shows lower Manhattan with 3D buildings at a pitch of 75 degrees, and a dropdown below the map switches
between a sky and a light of the day, of the dusk and of the night. The night has stars above the horizon.

<!-- example:sky:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A dropdown below the map switches between a sky and a light of
// the day, of the dusk and of the night.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation} from '@map-jr/map-jr-gl/controls';

// The light shades the sides of the 3D buildings. Its position is [distance,
// azimuth, polar angle], and a polar angle near 90 puts the sun near the
// horizon.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'sky-horizon-blend': 0.6,
    },
    light: {
      anchor: 'map',
      position: [1.15, 210, 30],
      color: '#ffffff',
      intensity: 0.5,
    },
  },
  dusk: {
    sky: {
      'sky-color': '#2b2d5c',
      'horizon-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // At night the sky-color is transparent, so the space-color and the stars of
  // star-intensity show through the sky above the horizon.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'sky-horizon-blend': 0.5,
      'space-color': '#070b1c',
      'star-intensity': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 30, 50],
      color: '#9fb2e6',
      intensity: 0.15,
    },
  },
};

const container = document.getElementById('map');
const select = document.createElement('select');
select.ariaLabel = 'Time of day';
for (const name of Object.keys(times)) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  select.append(option);
}
container.after(select);

// `sky` and `light` take the place of the sky and the light of the style.
const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/openfreemap-liberty.json',
  ...times.day,
  initialView: {center: [-74.013, 40.706], zoom: 15.5, pitch: 75, bearing: 30},
  maxPitch: 85,
  controls: [navigation()],
  attribution: {compact: true},
});

// patch() changes the fields that it names, and the map does not load the style
// again.
select.addEventListener('change', () => map.patch(times[select.value]));
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A dropdown below the map switches between a sky and a light of
// the day, of the dusk and of the night.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

// The light shades the sides of the 3D buildings. Its position is [distance,
// azimuth, polar angle], and a polar angle near 90 puts the sun near the
// horizon.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'sky-horizon-blend': 0.6,
    },
    light: {
      anchor: 'map',
      position: [1.15, 210, 30],
      color: '#ffffff',
      intensity: 0.5,
    },
  },
  dusk: {
    sky: {
      'sky-color': '#2b2d5c',
      'horizon-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // At night the sky-color is transparent, so the space-color and the stars of
  // star-intensity show through the sky above the horizon.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'sky-horizon-blend': 0.5,
      'space-color': '#070b1c',
      'star-intensity': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 30, 50],
      color: '#9fb2e6',
      intensity: 0.15,
    },
  },
};

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/openfreemap-liberty.json',
  center: [-74.013, 40.706],
  zoom: 15.5,
  pitch: 75,
  bearing: 30,
  maxPitch: 85,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());

const select = document.createElement('select');
select.ariaLabel = 'Time of day';
for (const name of Object.keys(times)) {
  const option = document.createElement('option');
  option.value = name;
  option.textContent = name;
  select.append(option);
}
map.getContainer().after(select);

// As in MapLibre GL JS, setSky replaces the sky, and setLight changes the keys
// of the light that it names.
const show = ({sky, light}) => {
  map.setSky(sky);
  map.setLight(light);
};
map.on('style.load', () => show(times[select.value]));
select.addEventListener('change', () => show(times[select.value]));
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height.
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/openfreemap-liberty.json';
// The light shades the sides of the 3D buildings. Its position is [distance,
// azimuth, polar angle], and a polar angle near 90 puts the sun near the
// horizon.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'sky-horizon-blend': 0.6,
    },
    light: {
      anchor: 'map',
      position: [1.15, 210, 30],
      color: '#ffffff',
      intensity: 0.5,
    },
  },
  dusk: {
    sky: {
      'sky-color': '#2b2d5c',
      'horizon-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // At night the sky-color is transparent, so the space-color and the stars of
  // star-intensity show through the sky above the horizon.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'sky-horizon-blend': 0.5,
      'space-color': '#070b1c',
      'star-intensity': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 30, 50],
      color: '#9fb2e6',
      intensity: 0.15,
    },
  },
};
const time = ref('day');
</script>

<template>
  <!--
    The props sky and light take the place of the sky and the light of the
    style. A change does not load the style again.
  -->
  <MapJr
    :map-style="style"
    :sky="times[time].sky"
    :light="times[time].light"
    :initial-view="{
      center: [-74.013, 40.706],
      zoom: 15.5,
      pitch: 75,
      bearing: 30,
    }"
    :max-pitch="85"
    :controls="[navigation()]"
    :attribution="{compact: true}"
  >
    <select v-model="time" aria-label="Time of day">
      <option v-for="(_, name) in times" :key="name">{{ name }}</option>
    </select>
  </MapJr>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt']. The map fills its parent element, so give the
// parent a height.

const style = 'https://styles.map-jr.org/1/openfreemap-liberty.json';
// The light shades the sides of the 3D buildings. Its position is [distance,
// azimuth, polar angle], and a polar angle near 90 puts the sun near the
// horizon.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'sky-horizon-blend': 0.6,
    },
    light: {
      anchor: 'map',
      position: [1.15, 210, 30],
      color: '#ffffff',
      intensity: 0.5,
    },
  },
  dusk: {
    sky: {
      'sky-color': '#2b2d5c',
      'horizon-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // At night the sky-color is transparent, so the space-color and the stars of
  // star-intensity show through the sky above the horizon.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'sky-horizon-blend': 0.5,
      'space-color': '#070b1c',
      'star-intensity': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 30, 50],
      color: '#9fb2e6',
      intensity: 0.15,
    },
  },
};
const time = ref('day');
</script>

<template>
  <!--
    The props sky and light take the place of the sky and the light of the
    style. A change does not load the style again.
  -->
  <MapJr
    :map-style="style"
    :sky="times[time].sky"
    :light="times[time].light"
    :initial-view="{
      center: [-74.013, 40.706],
      zoom: 15.5,
      pitch: 75,
      bearing: 30,
    }"
    :max-pitch="85"
    :controls="[navigationControl()]"
    :attribution="{compact: true}"
  >
    <select v-model="time" aria-label="Time of day">
      <option v-for="(_, name) in times" :key="name">{{ name }}</option>
    </select>
  </MapJr>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/openfreemap-liberty.json';
// The light shades the sides of the 3D buildings. Its position is [distance,
// azimuth, polar angle], and a polar angle near 90 puts the sun near the
// horizon.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'sky-horizon-blend': 0.6,
    },
    light: {
      anchor: 'map',
      position: [1.15, 210, 30],
      color: '#ffffff',
      intensity: 0.5,
    },
  },
  dusk: {
    sky: {
      'sky-color': '#2b2d5c',
      'horizon-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // At night the sky-color is transparent, so the space-color and the stars of
  // star-intensity show through the sky above the horizon.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'sky-horizon-blend': 0.5,
      'space-color': '#070b1c',
      'star-intensity': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 30, 50],
      color: '#9fb2e6',
      intensity: 0.15,
    },
  },
};
const initialView = {
  center: [-74.013, 40.706],
  zoom: 15.5,
  pitch: 75,
  bearing: 30,
};
const controls = [navigation()];

export default function Sky() {
  const [time, setTime] = useState('day');
  // The props sky and light take the place of the sky and the light of the
  // style. A change does not load the style again.
  return (
    <MapJr
      mapStyle={style}
      sky={times[time].sky}
      light={times[time].light}
      initialView={initialView}
      maxPitch={85}
      controls={controls}
      attribution={{compact: true}}
    >
      <select
        aria-label="Time of day"
        value={time}
        onChange={e => setTime(e.target.value)}
      >
        {Object.keys(times).map(name => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </MapJr>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  // The light shades the sides of the 3D buildings. Its position is [distance,
  // azimuth, polar angle], and a polar angle near 90 puts the sun near the
  // horizon.
  const times = {
    day: {
      sky: {
        'sky-color': '#5ea4f0',
        'horizon-color': '#d8ecff',
        'sky-horizon-blend': 0.6,
      },
      light: {
        anchor: 'map',
        position: [1.15, 210, 30],
        color: '#ffffff',
        intensity: 0.5,
      },
    },
    dusk: {
      sky: {
        'sky-color': '#2b2d5c',
        'horizon-color': '#f59a5b',
        'sky-horizon-blend': 0.8,
      },
      light: {
        anchor: 'map',
        position: [1.15, 270, 80],
        color: '#ffb47a',
        intensity: 0.35,
      },
    },
    // At night the sky-color is transparent, so the space-color and the stars
    // of star-intensity show through the sky above the horizon.
    night: {
      sky: {
        'sky-color': 'rgba(0, 0, 0, 0)',
        'horizon-color': '#26335c',
        'sky-horizon-blend': 0.5,
        'space-color': '#070b1c',
        'star-intensity': 0.8,
      },
      light: {
        anchor: 'map',
        position: [1.15, 30, 50],
        color: '#9fb2e6',
        intensity: 0.15,
      },
    },
  };
  let time = $state('day');

  // A new object when `time` changes, so the action passes it to the map. `sky`
  // and `light` take the place of the sky and the light of the style.
  const description = $derived({
    style: 'https://styles.map-jr.org/1/openfreemap-liberty.json',
    ...times[time],
    initialView: {
      center: [-74.013, 40.706],
      zoom: 15.5,
      pitch: 75,
      bearing: 30,
    },
    maxPitch: 85,
    controls: [navigation()],
    attribution: {compact: true},
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<select bind:value={time} aria-label="Time of day">
  {#each Object.keys(times) as name}
    <option>{name}</option>
  {/each}
</select>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>The sky and the light of the day, the dusk and the night</title>
<!--
  The dropdown below the map
  switches between a sky and a
  light of the day, of the dusk
  and of the night. The properties
  sky and light take the place of
  the sky and the light of the
  style.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/openfreemap-liberty.json"
  center="-74.013,40.706"
  zoom="15.5"
  pitch="75"
  bearing="30"
  max-pitch="85"
  style="height: 500px"
></map-jr>
<select id="time" aria-label="Time of day">
  <option>day</option>
  <option>dusk</option>
  <option>night</option>
</select>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  // The light shades the sides of
  // the 3D buildings. Its
  // position is [distance,
  // azimuth, polar angle], and a
  // polar angle near 90 puts the
  // sun near the horizon.
  const times = {
    day: {
      sky: {
        'sky-color': '#5ea4f0',
        'horizon-color': '#d8ecff',
        'sky-horizon-blend': 0.6,
      },
      light: {
        anchor: 'map',
        position: [1.15, 210, 30],
        color: '#ffffff',
        intensity: 0.5,
      },
    },
    dusk: {
      sky: {
        'sky-color': '#2b2d5c',
        'horizon-color': '#f59a5b',
        'sky-horizon-blend': 0.8,
      },
      light: {
        anchor: 'map',
        position: [1.15, 270, 80],
        color: '#ffb47a',
        intensity: 0.35,
      },
    },
    // At night the sky-color is
    // transparent, so the
    // space-color and the stars
    // of star-intensity show
    // through the sky above the
    // horizon.
    night: {
      sky: {
        'sky-color': 'rgba(0, 0, 0, 0)',
        'horizon-color': '#26335c',
        'sky-horizon-blend': 0.5,
        'space-color': '#070b1c',
        'star-intensity': 0.8,
      },
      light: {
        anchor: 'map',
        position: [1.15, 30, 50],
        color: '#9fb2e6',
        intensity: 0.15,
      },
    },
  };
  const map = document.getElementById('map');
  const select = document.getElementById('time');
  map.controls = [navigation()];
  map.attribution = {compact: true};
  map.sky = times.day.sky;
  map.light = times.day.light;

  select.addEventListener('change', () => {
    map.sky = times[select.value].sky;
    map.light = times[select.value].light;
  });
</script>
```
<!-- example:sky:end -->

## How it works

- [`sky`](../reference/description.md#sky) of the description takes the place of the `sky` of the style. The map
  draws it above the horizon, which shows at a high pitch, so the example sets `maxPitch: 85`.
- [`light`](../reference/description.md#light) of the description takes the place of the `light` of the style. It
  shades the sides of the `fill-extrusion` layer `building-3d` of the style. With `anchor: 'map'`, the light keeps its
  direction when the map turns.
- A change of `sky` or `light` changes the map at once and does not load the style again. `null` removes the value of
  the style, and a description without the field gives the value of the style back.
- The night sets `space-color` and `star-intensity`, which fill the sky above the horizon with the color of space and
  the stars. The map draws them behind the gradient of `sky-color` and `horizon-color`, so the night has a transparent
  `sky-color`: an opaque `sky-color` hides them. MapLibre GL JS does not have these properties (see
  [Show the stars around the globe](../guide/globe.md#show-the-stars-around-the-globe)).
- In the compat entry, `setSky` replaces the sky, and `setLight` changes only the keys of the light that it names, as
  in MapLibre GL JS.

## Variations

`map` is the result of `createMap` in the first form above.

### Changes of paint values without a transition

[`transition`](../reference/description.md#transition) sets the time over which a changed paint value moves to its
new value. `{duration: 0}` makes every change instant:

```js
map.patch({transition: {duration: 0}});
```

## See also

- [The root property `sky`](../reference/maplibre-differences.md#the-root-property-sky-setsky-getsky) for what the
  map draws of the sky.
- [Show the stars around the globe](../guide/globe.md#show-the-stars-around-the-globe) for the properties of `sky`
  that draw space and the stars around the globe and above the horizon.
