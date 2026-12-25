# Change the sky and the light

The sky appears above the horizon when the user tilts the map, and the light shades the sides of 3D buildings. Both work
as they do in MapLibre. Map Jr. GL also adds the properties `space-color` and `star-intensity`, which draw a night sky
with stars.

<!-- example:sky:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation} from '@map-jr/map-jr-gl/controls';

// The light position is [distance, direction, angle from above], in degrees.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'fog-color': '#d8ecff',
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
      'fog-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // An opaque sky-color hides the stars.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'fog-color': '#26335c',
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

const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/openfreemap-liberty.json',
  ...times.day,
  initialView: {center: [-74.013, 40.706], zoom: 15.5, pitch: 75, bearing: 30},
  maxPitch: 85,
  controls: [navigation()],
  attribution: {compact: true},
});

select.addEventListener('change', () => map.patch(times[select.value]));
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, NavigationControl} from '@map-jr/map-jr-gl/maplibre-compat';

// The light position is [distance, direction, angle from above], in degrees.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'fog-color': '#d8ecff',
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
      'fog-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // An opaque sky-color hides the stars.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'fog-color': '#26335c',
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
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/openfreemap-liberty.json';
// The light position is [distance, direction, angle from above], in degrees.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'fog-color': '#d8ecff',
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
      'fog-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // An opaque sky-color hides the stars.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'fog-color': '#26335c',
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
  <div style="height: 400px">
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
    />
  </div>
  <select v-model="time" aria-label="Time of day">
    <option v-for="(_, name) in times" :key="name">{{ name }}</option>
  </select>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt'].

const style = 'https://styles.map-jr.org/1/openfreemap-liberty.json';
// The light position is [distance, direction, angle from above], in degrees.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'fog-color': '#d8ecff',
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
      'fog-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // An opaque sky-color hides the stars.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'fog-color': '#26335c',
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
  <div style="height: 400px">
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
    />
  </div>
  <select v-model="time" aria-label="Time of day">
    <option v-for="(_, name) in times" :key="name">{{ name }}</option>
  </select>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation} from '@map-jr/map-jr-gl/controls';

const style = 'https://styles.map-jr.org/1/openfreemap-liberty.json';
// The light position is [distance, direction, angle from above], in degrees.
const times = {
  day: {
    sky: {
      'sky-color': '#5ea4f0',
      'horizon-color': '#d8ecff',
      'fog-color': '#d8ecff',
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
      'fog-color': '#f59a5b',
      'sky-horizon-blend': 0.8,
    },
    light: {
      anchor: 'map',
      position: [1.15, 270, 80],
      color: '#ffb47a',
      intensity: 0.35,
    },
  },
  // An opaque sky-color hides the stars.
  night: {
    sky: {
      'sky-color': 'rgba(0, 0, 0, 0)',
      'horizon-color': '#26335c',
      'fog-color': '#26335c',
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
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle={style}
          sky={times[time].sky}
          light={times[time].light}
          initialView={initialView}
          maxPitch={85}
          controls={controls}
          attribution={{compact: true}}
        />
      </div>
      <select
        aria-label="Time of day"
        value={time}
        onChange={e => setTime(e.target.value)}
      >
        {Object.keys(times).map(name => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  // The light position is [distance, direction, angle from above], in degrees.
  const times = {
    day: {
      sky: {
        'sky-color': '#5ea4f0',
        'horizon-color': '#d8ecff',
        'fog-color': '#d8ecff',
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
        'fog-color': '#f59a5b',
        'sky-horizon-blend': 0.8,
      },
      light: {
        anchor: 'map',
        position: [1.15, 270, 80],
        color: '#ffb47a',
        intensity: 0.35,
      },
    },
    // An opaque sky-color hides the stars.
    night: {
      sky: {
        'sky-color': 'rgba(0, 0, 0, 0)',
        'horizon-color': '#26335c',
        'fog-color': '#26335c',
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

<div {@attach mapJr({description})} style="height: 500px"></div>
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

  // The light position is
  // [distance, direction, angle
  // from above], in degrees.
  const times = {
    day: {
      sky: {
        'sky-color': '#5ea4f0',
        'horizon-color': '#d8ecff',
        'fog-color': '#d8ecff',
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
        'fog-color': '#f59a5b',
        'sky-horizon-blend': 0.8,
      },
      light: {
        anchor: 'map',
        position: [1.15, 270, 80],
        color: '#ffb47a',
        intensity: 0.35,
      },
    },
    // An opaque sky-color hides
    // the stars.
    night: {
      sky: {
        'sky-color': 'rgba(0, 0, 0, 0)',
        'horizon-color': '#26335c',
        'fog-color': '#26335c',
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

`sky` and `light` replace the sky and the light of the style. `anchor: 'map'` keeps the light in the same compass
direction when the user rotates the map. The example sets `maxPitch` to 85, because the default limit of 60 degrees
hides most of the sky.

Above a pitch of 60 degrees, the map draws fog on the ground near the horizon. The fog is white by default, so the
example gives `fog-color` the same color as the horizon. To remove the fog, set `fog-ground-blend` to 1.

See [Globe](../guide/globe.md) to show the stars around a globe.
