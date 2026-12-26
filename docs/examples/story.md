# Move the map as the reader scrolls

A story map stays in view while the reader scrolls through the text. Each paragraph moves the map to the place that it
describes.

<!-- example:story:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const steps = [
  {
    text: 'The Rhine begins at Lake Toma, a small lake in the Swiss Alps.',
    view: {center: [8.6724, 46.6325], zoom: 13},
  },
  {
    text: 'Near Schaffhausen, the river falls 23 meters at the Rhine Falls.',
    view: {center: [8.6155, 47.6779], zoom: 14},
  },
  {
    text: 'At the Loreley, the river makes a sharp turn in a narrow valley.',
    view: {center: [7.729, 50.1394], zoom: 13},
  },
  {
    text: 'The river reaches the North Sea at Hook of Holland.',
    view: {center: [4.11, 51.98], zoom: 11},
  },
];

const container = document.getElementById('map');
container.style.cssText = 'position: sticky; top: 0; z-index: 1; height: 50vh';
const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: steps[0].view,
  interactive: false,
  attribution: {compact: true},
});

const paragraphs = steps.map(({text}) => {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  paragraph.style.minHeight = '50vh';
  return paragraph;
});
container.after(...paragraphs);

// Calls back when a paragraph crosses a line in the lower half of the window.
const observer = new IntersectionObserver(
  entries => {
    const step = entries.find(entry => entry.isIntersecting);
    if (step)
      map.moveTo({
        ...steps[paragraphs.indexOf(step.target)].view,
        fly: true,
        duration: 2000,
      });
  },
  {root: document, rootMargin: '-75% 0px -25%'},
);
for (const paragraph of paragraphs) observer.observe(paragraph);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const steps = [
  {
    text: 'The Rhine begins at Lake Toma, a small lake in the Swiss Alps.',
    view: {center: [8.6724, 46.6325], zoom: 13},
  },
  {
    text: 'Near Schaffhausen, the river falls 23 meters at the Rhine Falls.',
    view: {center: [8.6155, 47.6779], zoom: 14},
  },
  {
    text: 'At the Loreley, the river makes a sharp turn in a narrow valley.',
    view: {center: [7.729, 50.1394], zoom: 13},
  },
  {
    text: 'The river reaches the North Sea at Hook of Holland.',
    view: {center: [4.11, 51.98], zoom: 11},
  },
];

const container = document.getElementById('map');
container.style.cssText = 'position: sticky; top: 0; z-index: 1; height: 50vh';
const map = new Map({
  container,
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  ...steps[0].view,
  interactive: false,
  attributionControl: {compact: true},
});

const paragraphs = steps.map(({text}) => {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  paragraph.style.minHeight = '50vh';
  return paragraph;
});
container.after(...paragraphs);

// Calls back when a paragraph crosses a line in the lower half of the window.
const observer = new IntersectionObserver(
  entries => {
    const step = entries.find(entry => entry.isIntersecting);
    if (step)
      map.flyTo({
        ...steps[paragraphs.indexOf(step.target)].view,
        duration: 2000,
      });
  },
  {root: document, rootMargin: '-75% 0px -25%'},
);
for (const paragraph of paragraphs) observer.observe(paragraph);
```

**Vue**

```vue [Vue]
<script setup>
import {useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const steps = [
  {
    text: 'The Rhine begins at Lake Toma, a small lake in the Swiss Alps.',
    view: {center: [8.6724, 46.6325], zoom: 13},
  },
  {
    text: 'Near Schaffhausen, the river falls 23 meters at the Rhine Falls.',
    view: {center: [8.6155, 47.6779], zoom: 14},
  },
  {
    text: 'At the Loreley, the river makes a sharp turn in a narrow valley.',
    view: {center: [7.729, 50.1394], zoom: 13},
  },
  {
    text: 'The river reaches the North Sea at Hook of Holland.',
    view: {center: [4.11, 51.98], zoom: 11},
  },
];

const map = useTemplateRef('map');
const paragraphs = useTemplateRef('paragraphs');

// Calls back when a paragraph crosses a line in the lower half of the window.
function watchSteps() {
  const observer = new IntersectionObserver(
    entries => {
      const step = entries.find(entry => entry.isIntersecting);
      if (step)
        map.value?.moveTo({
          ...steps[step.target.dataset.step].view,
          fly: true,
          duration: 2000,
        });
    },
    {root: document, rootMargin: '-75% 0px -25%'},
  );
  for (const paragraph of paragraphs.value) observer.observe(paragraph);
}
</script>

<template>
  <div style="position: sticky; top: 0; z-index: 1; height: 50vh">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="steps[0].view"
      :interactive="false"
      :attribution="{compact: true}"
      @load="watchSteps"
    />
  </div>
  <p
    v-for="(step, i) in steps"
    :key="i"
    ref="paragraphs"
    :data-step="i"
    style="min-height: 50vh"
  >
    {{ step.text }}
  </p>
</template>
```

**React**

```jsx [React]
import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const steps = [
  {
    text: 'The Rhine begins at Lake Toma, a small lake in the Swiss Alps.',
    view: {center: [8.6724, 46.6325], zoom: 13},
  },
  {
    text: 'Near Schaffhausen, the river falls 23 meters at the Rhine Falls.',
    view: {center: [8.6155, 47.6779], zoom: 14},
  },
  {
    text: 'At the Loreley, the river makes a sharp turn in a narrow valley.',
    view: {center: [7.729, 50.1394], zoom: 13},
  },
  {
    text: 'The river reaches the North Sea at Hook of Holland.',
    view: {center: [4.11, 51.98], zoom: 11},
  },
];

export default function Story() {
  const map = useRef(null);
  const paragraphs = useRef([]);

  // Calls back when a paragraph crosses a line in the lower half of the window.
  function watchSteps() {
    const observer = new IntersectionObserver(
      entries => {
        const step = entries.find(entry => entry.isIntersecting);
        if (step)
          map.current?.moveTo({
            ...steps[step.target.dataset.step].view,
            fly: true,
            duration: 2000,
          });
      },
      {root: document, rootMargin: '-75% 0px -25%'},
    );
    for (const paragraph of paragraphs.current) observer.observe(paragraph);
  }

  return (
    <>
      <div style={{position: 'sticky', top: 0, zIndex: 1, height: '50vh'}}>
        <MapJr
          ref={map}
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          initialView={steps[0].view}
          interactive={false}
          attribution={{compact: true}}
          onLoad={watchSteps}
        />
      </div>
      {steps.map((step, i) => (
        <p
          key={i}
          ref={p => {
            paragraphs.current[i] = p;
          }}
          data-step={i}
          style={{minHeight: '50vh'}}
        >
          {step.text}
        </p>
      ))}
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {onMount} from 'svelte';
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const steps = [
    {
      text: 'The Rhine begins at Lake Toma, a small lake in the Swiss Alps.',
      view: {center: [8.6724, 46.6325], zoom: 13},
    },
    {
      text: 'Near Schaffhausen, the river falls 23 meters at the Rhine Falls.',
      view: {center: [8.6155, 47.6779], zoom: 14},
    },
    {
      text: 'At the Loreley, the river makes a sharp turn in a narrow valley.',
      view: {center: [7.729, 50.1394], zoom: 13},
    },
    {
      text: 'The river reaches the North Sea at Hook of Holland.',
      view: {center: [4.11, 51.98], zoom: 11},
    },
  ];

  let map = null;
  const paragraphs = [];
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: steps[0].view,
    interactive: false,
    attribution: {compact: true},
  };

  onMount(() => {
    // Calls back when a paragraph crosses a line in the lower half of the
    // window.
    const observer = new IntersectionObserver(
      entries => {
        const step = entries.find(entry => entry.isIntersecting);
        if (step)
          map.moveTo({
            ...steps[step.target.dataset.step].view,
            fly: true,
            duration: 2000,
          });
      },
      {root: document, rootMargin: '-75% 0px -25%'},
    );
    for (const paragraph of paragraphs) observer.observe(paragraph);
    return () => observer.disconnect();
  });
</script>

<div
  {@attach mapJr({description, ready: instance => (map = instance)})}
  style="position: sticky; top: 0; z-index: 1; height: 50vh"
></div>
{#each steps as step, i}
  <p bind:this={paragraphs[i]} data-step={i} style="min-height: 50vh">
    {step.text}
  </p>
{/each}
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width" />
<title>Move the map as the reader scrolls</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="8.6724,46.6325"
  zoom="13"
  no-interactive
  attribution-compact
  style="position: sticky; top: 0; z-index: 1; height: 50vh"
></map-jr>
<p data-center="8.6724,46.6325" data-zoom="13" style="min-height: 50vh">
  The Rhine begins at Lake Toma, a small lake in the Swiss Alps.
</p>
<p data-center="8.6155,47.6779" data-zoom="14" style="min-height: 50vh">
  Near Schaffhausen, the river falls 23 meters at the Rhine Falls.
</p>
<p data-center="7.729,50.1394" data-zoom="13" style="min-height: 50vh">
  At the Loreley, the river makes a sharp turn in a narrow valley.
</p>
<p data-center="4.11,51.98" data-zoom="11" style="min-height: 50vh">
  The river reaches the North Sea at Hook of Holland.
</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const map = document.getElementById('map');

  // Calls back when a paragraph
  // crosses a line in the lower
  // half of the window.
  const observer = new IntersectionObserver(
    entries => {
      const step = entries.find(entry => entry.isIntersecting);
      if (!step) return;
      const {center, zoom} = step.target.dataset;
      map.map.moveTo({
        center: center.split(',').map(Number),
        zoom: Number(zoom),
        fly: true,
        duration: 2000,
      });
    },
    {root: document, rootMargin: '-75% 0px -25%'},
  );
  map.addEventListener('map-ready', () => {
    for (const paragraph of document.querySelectorAll('p[data-center]'))
      observer.observe(paragraph);
  });
</script>
```
<!-- example:story:end -->

`position: sticky` keeps the map at the top of the window while the text scrolls below it. The `IntersectionObserver`
moves the map when a paragraph reaches a line three quarters of the way down the window.

The map has `interactive: false` so that a finger on the map scrolls the page. With reduced motion on, the map jumps to
each place without an animation.

## Put the text over the map

To let the map fill the window, remove the inline styles from the code and add this CSS. In a
framework, set `id="map"` on the element around the map.

```css
#map {
  position: sticky;
  top: 0;
  height: 100vh;
}

p {
  position: relative;
  z-index: 1;
  width: 300px;
  margin: 0 0 0 20px;
  padding: 16px;
  border-bottom: 60vh solid transparent;
  background: white padding-box;
}

#map + p {
  margin-top: -60vh;
}
```

The transparent border is the space between two paragraphs. A margin would leave the map without a paragraph at the line.

## See also

- [Move the map](../guide/view-and-camera.md), to change how the map moves
- [Go back to the previous view](back.md), to move the map with a click
