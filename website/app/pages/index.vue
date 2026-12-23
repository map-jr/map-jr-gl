<!--
  The home page. The top is one live map with a panel of controls beside it (components/home/HomeMap.vue and HomeDemo.vue):
  each control changes the description of the map. The first paint of the map is the SVG of the server renderer.
  Below the map are the same map in the code of each framework, the features as cards, three figures against MapLibre GL JS,
  the move from MapLibre GL JS (components/home/HomeCompat.vue), the styles (components/home/HomeStyles.vue), and how to
  install it. These sections share one scale of text (the utilities home-* of assets/css/main.css) and one spacing
  (the constant `gap` below). The figures of
  the page come from docs/status.json (nuxt.config.ts).

  From the width `lg`, the panel is the left column and the map stays in the window while the column scrolls. On a
  narrower window the map comes between the title and the panel, and it stays at the top while the panel scrolls.
-->
<script setup lang="ts">
import {sceneProps, firstCamera, firstState, type Camera, type HomeClick, type HomeView, type StageView, type StyleId} from '~/utils/home-scenes';

const {site} = useAppConfig();
const {start} = await useDocs();
useSeoMeta({title: site.name, ogTitle: site.name});

const ways = [
    {title: 'Guide', description: 'Learn how to show a map, add your data and respond to clicks.', to: start.value, icon: 'i-lucide-book-open'},
    {title: 'Examples', description: 'Copy the complete code of a map for a common task, such as clusters or a draggable marker.', to: '/examples', icon: 'i-lucide-list-checks'},
    {title: 'Reference', description: 'Look up every option, method and event.', to: '/reference', icon: 'i-lucide-braces'},
    {title: 'Playground', description: 'Edit the code of a map in your browser and see the map change.', to: '/play', icon: 'i-lucide-play'},
];

const mapProps = shallowRef<Record<string, unknown>>(sceneProps(firstState()));
const camera = shallowRef<Camera>(firstCamera);
// The color scheme of the map: the color mode of the site at first, and then the choice of the panel (HomeDemo.vue).
// The panel sets it when the page runs in the browser, before the map is made.
const scheme = ref<'light' | 'dark'>('light');
const renderer = ref('');
// The state of the live map ("loading", "idle" or "error"): the panel is disabled until it is "idle" (#4120).
const mapState = ref('loading');
// What the stage shows (the choice of the panel): the live map, or the SVG of the server renderer in its place.
const stageView = ref<StageView>('live');
const tuned = ref(false);
// The server render stays mounted after its first use, so that its cache keeps the last renders (components/home/HomeServerRender.vue).
const serverUsed = ref(false);
watch(stageView, next => { if (next === 'server') serverUsed.value = true; });
const view = shallowRef<HomeView>();
// A style that the control of the styles on the map chose (components/home/HomeMap.vue), for the panel. A new object each
// time, so that the same style chosen again still reaches the panel.
const pickedStyle = shallowRef<{id: StyleId}>();
// The map has cooperative gestures (the page scrolls over it) until the visitor uses a control of the panel: from then on
// the visitor plays with the map, and the wheel and one finger move it.
const engaged = ref(false);
// What a click on the map does (the section Click of the panel): a popup of HomeMap.vue, or a marker that the panel adds.
const clickMode = ref<'popup' | 'marker'>('popup');
const click = shallowRef<HomeClick>();
// The map ended its follow of a plane (a drag or a move of the camera), for the panel. A new object each time.
const followEnded = shallowRef<object>();
const map = useTemplateRef<{instance: () => any}>('map');
const instance = () => map.value?.instance() ?? null;
// The space between the sections below the map and around them.
const gap = 'py-16 space-y-16 lg:py-24 lg:space-y-24';
</script>

<template>
  <div id="top">
    <!--
      The stage: the title, the map and the panel. From the width lg, the title and the panel are the left column and the
      map fills the right column at the height of the window.
    -->
    <div class="grid grid-cols-1 border-b border-accented bg-default lg:min-h-[calc(100svh-var(--ui-header-height))] lg:grid-cols-[minmax(25rem,31rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <div class="px-4 pt-6 pb-5 lg:col-start-1 lg:row-start-1 lg:pt-9 lg:pr-8 lg:pb-2 lg:pl-9">
        <h1 class="font-display text-4xl tracking-tight text-highlighted sm:text-[2.75rem] sm:leading-[1.08]">A small, fast map library for the web</h1>
        <p class="mt-3 max-w-md text-lg text-pretty text-toned">Map Jr. GL shows an interactive map in less than half the time of MapLibre GL JS, and the rest of your page stays responsive. It supports MapLibre styles and works with Vue, React and Svelte.</p>
        <div class="mt-5 flex flex-wrap items-center gap-3">
          <UButton :to="start" size="lg" trailing-icon="i-lucide-arrow-right">Get started</UButton>
          <UButton :to="site.repository" target="_blank" size="lg" color="neutral" variant="outline" icon="i-simple-icons-github">GitHub</UButton>
          <UBadge color="neutral" variant="outline" class="figure-text text-muted" data-home-version>v{{ site.version }}</UBadge>
        </div>
      </div>
      <div class="sticky top-(--ui-header-height) z-5 h-[44svh] min-h-68 overflow-hidden border-y border-accented lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[calc(100svh-var(--ui-header-height))] lg:border-y-0 lg:border-s">
        <HomeMap ref="map" :map-props="mapProps" :cooperative="!engaged" :popups="clickMode === 'popup'" @click="click = $event" @followend="followEnded = {}" :camera="camera" :scheme="scheme" @state="mapState = $event" @renderer="renderer = $event" @view="view = $event" @style="pickedStyle = {id: $event}" />
        <HomeServerRender v-if="serverUsed" v-show="stageView === 'server'" :active="stageView === 'server'" :tuned="tuned" :map-props="mapProps" :view="view" :camera="camera" :scheme="scheme" />
      </div>
      <div class="min-w-0 px-4 pt-5 pb-7 lg:col-start-1 lg:row-start-2 lg:pt-6 lg:pr-8 lg:pb-8 lg:pl-9">
        <HomeDemo :map="instance" :view="view" :renderer="renderer" :map-state="mapState" :picked-style="pickedStyle" :click="click" :follow-ended="followEnded" @engaged="engaged = true" @update:click-mode="clickMode = $event" @update:map-props="mapProps = $event" @update:camera="camera = $event" @update:scheme="scheme = $event" @update:stage-view="stageView = $event" @update:tuned="tuned = $event" />
      </div>
    </div>

    <UContainer :class="gap">
      <section aria-labelledby="home-frameworks" data-home-section="frameworks">
        <HomeFrameworks />
      </section>

      <section aria-labelledby="home-features" data-home-section="features">
        <h2 id="home-features" class="home-title">What you can build</h2>
        <HomeFeatures class="mt-8" />
      </section>

      <section aria-labelledby="home-figures" data-home-section="figures">
        <h2 id="home-figures" class="home-title">Compared with MapLibre GL JS</h2>
        <HomeFigures class="mt-8" />
      </section>

      <HomeCompat />
    </UContainer>

    <div class="relative overflow-hidden border-y border-accented bg-default">
      <div class="contours contours-rising" aria-hidden="true" />
      <UContainer class="relative" :class="gap">
        <section aria-labelledby="home-styles" data-home-section="styles">
          <h2 id="home-styles" class="home-title">Map Jr. Styles</h2>
          <p class="mt-4 home-lead">Map Jr. also has map styles of its own, which need no key. Pass the URL of a style to your map, and add your own data on top. See the <NuxtLink to="/styles" class="underline">styles page</NuxtLink> to compare them.</p>
          <HomeStyles class="mt-8" />
        </section>
      </UContainer>
    </div>

    <UContainer :class="gap">
      <section class="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14" aria-label="Install" data-home-section="install">
        <div class="home-card p-6"><HomeInstall /></div>
        <UPageGrid class="sm:grid-cols-2 lg:grid-cols-2">
          <UPageCard v-for="way in ways" :key="way.title" v-bind="way" variant="outline" :ui="{title: 'home-heading text-lg text-wrap', description: 'home-text text-toned'}" />
        </UPageGrid>
      </section>
    </UContainer>
  </div>
</template>
