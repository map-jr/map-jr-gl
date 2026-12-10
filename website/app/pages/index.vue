<!--
  The home page. The top is one live map with a panel of demos beside it (components/home/HomeMap.vue and HomeDemo.vue): a
  choice of the panel changes the description of the map. The first paint of the map is the SVG of the server renderer.
  Below the map are three figures against MapLibre GL JS, the move from MapLibre GL JS (components/home/HomeCompat.vue), the
  same map in the code of each framework, the features as cards, the styles (components/home/HomeStyles.vue), and how to
  install it. These sections share one scale of text and spacing (the classes home-* in the style below). The figures of
  the page come from docs/status.json (nuxt.config.ts).

  From the width `lg`, the panel is the left column and the map stays in the window while the column scrolls. On a
  narrower window the map comes between the title and the panel, and it stays at the top while the panel scrolls.
-->
<script setup lang="ts">
import {demoProps, firstCamera, firstState, type Camera, type HomeClick, type HomeView, type StageView} from '~/utils/home-scenes';

const {site} = useAppConfig();
const {start} = await useDocs();
useSeoMeta({title: site.name, ogTitle: site.name});

const ways = [
    {title: 'Guide', description: 'How to make a map and change it, with Vue, Nuxt, React, Svelte or plain JavaScript.', to: start.value, icon: 'i-lucide-book-open'},
    {title: 'Recipes', description: 'Short answers to single tasks.', to: '/recipes', icon: 'i-lucide-list-checks'},
    {title: 'Reference', description: 'Each field of the description, each event and each method.', to: '/reference', icon: 'i-lucide-braces'},
    {title: 'Play', description: 'An editor with a map that runs your code.', to: '/play', icon: 'i-lucide-play'},
];

const mapProps = shallowRef<Record<string, unknown>>(demoProps('styles', firstState()));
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
const click = shallowRef<HomeClick>();
const map = useTemplateRef<{instance: () => any}>('map');
const instance = () => map.value?.instance() ?? null;
</script>

<template>
  <div id="top">
    <div class="home-stage border-b border-accented">
      <div class="home-stage-hero">
        <h1 class="font-display text-4xl tracking-tight text-highlighted sm:text-[2.75rem] sm:leading-[1.08]">A small, fast map library for the web</h1>
        <p class="mt-3 max-w-md text-lg text-pretty text-toned">Map Jr. GL reads MapLibre styles and draws them in a worker.</p>
        <div class="mt-5 flex flex-wrap items-center gap-3">
          <UButton :to="start" size="lg" trailing-icon="i-lucide-arrow-right">Read the guide</UButton>
          <UButton :to="site.repository" target="_blank" size="lg" color="neutral" variant="outline" icon="i-simple-icons-github">GitHub</UButton>
          <span class="figure-text text-muted" data-home-version>v{{ site.version }}</span>
        </div>
      </div>
      <div class="home-stage-map">
        <HomeMap ref="map" :map-props="mapProps" :camera="camera" :scheme="scheme" @state="mapState = $event" @renderer="renderer = $event" @view="view = $event" @click="click = $event" />
        <HomeServerRender v-if="serverUsed" v-show="stageView === 'server'" :active="stageView === 'server'" :tuned="tuned" :map-props="mapProps" :view="view" :camera="camera" :scheme="scheme" />
      </div>
      <div class="home-stage-panel">
        <HomeDemo :map="instance" :view="view" :click="click" :renderer="renderer" :map-state="mapState" @update:map-props="mapProps = $event" @update:camera="camera = $event" @update:scheme="scheme = $event" @update:stage-view="stageView = $event" @update:tuned="tuned = $event" />
      </div>
    </div>

    <UContainer class="home-gap">
      <section aria-labelledby="home-figures" data-home-section="figures">
        <h2 id="home-figures" class="home-title">Compared with MapLibre GL JS</h2>
        <HomeFigures class="mt-8" />
      </section>
      <HomeCompat />

      <section aria-labelledby="home-frameworks" data-home-section="frameworks">
        <HomeFrameworks />
      </section>

      <section aria-labelledby="home-features" data-home-section="features">
        <h2 id="home-features" class="home-title">What the library has built in</h2>
        <HomeFeatures class="mt-8" />
      </section>
    </UContainer>

    <div class="relative overflow-hidden border-y border-accented bg-default">
      <div class="contours contours-rising" aria-hidden="true" />
      <UContainer class="relative home-gap">
        <section aria-labelledby="home-styles" data-home-section="styles">
          <h2 id="home-styles" class="home-title">Styles with dark mode, road shields and a first view</h2>
          <HomeStyles class="mt-8" />
        </section>
      </UContainer>
    </div>

    <UContainer class="home-gap">
      <section class="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14" aria-label="Install" data-home-section="install">
        <div class="home-card p-6"><HomeInstall /></div>
        <UPageGrid class="sm:grid-cols-2 lg:grid-cols-2">
          <UPageCard v-for="way in ways" :key="way.title" v-bind="way" variant="outline" :ui="{title: 'home-heading', description: 'home-text'}" />
        </UPageGrid>
      </section>
    </UContainer>
  </div>
</template>

<style>
/*
 * The scale of the sections below the map (#3867). Each text of a section takes one of these classes, and the sizes step
 * by about 1.2 from the body text: 14, 15, 18, 30 to 36 px, and 44 px for a figure (HomeFigures.vue). The title of a
 * section is a step below the title of the page at each width. A line of a paragraph has at most about 75 characters: the
 * widths are in em, so that they hold for any font.
 *   home-title    the title of a section (h2)
 *   home-lead     the paragraph under the title of a section
 *   home-heading  the title of a card or of a point (h3)
 *   home-text     the text of a card or of a point
 *   home-note     a caption or a note
 * A container with the class home-gap puts the same space between its sections and around them.
 */
.home-title { max-width: 40rem; font-size: 1.875rem; line-height: 1.15; color: var(--ui-text-highlighted); }
@media (min-width: 40rem) { .home-title { font-size: 2.25rem; } }
.home-lead { max-width: 32em; font-size: 1.125rem; line-height: 1.6; color: var(--ui-text-toned); text-wrap: pretty; }
.home-heading { font-family: var(--font-display); font-weight: 600; font-size: 1.125rem; line-height: 1.3; color: var(--ui-text-highlighted); }
.home-text { max-width: 36em; font-size: 0.9375rem; line-height: 1.6; color: var(--ui-text-toned); text-wrap: pretty; }
.home-note { max-width: 38em; font-size: 0.875rem; line-height: 1.5; color: var(--ui-text-muted); }
.home-gap { padding-block: 4rem; }
.home-gap > * + * { margin-top: 4rem; }
@media (min-width: 64rem) {
  .home-gap { padding-block: 6rem; }
  .home-gap > * + * { margin-top: 6rem; }
}
.home-card { display: flex; flex-direction: column; border: 1px solid var(--ui-border-accented); background: var(--ui-bg); box-shadow: 3px 3px 0 var(--ui-border); min-width: 0; }
.home-card code { font-family: var(--font-mono); font-size: 0.875em; color: var(--site-code-fg); overflow-wrap: anywhere; }

/* The stage: the title, the map and the panel. */
.home-stage { display: grid; grid-template-columns: minmax(0, 1fr); background: var(--ui-bg); }
.home-stage-hero { padding: 1.5rem 1rem 1.25rem; }
.home-stage-map { position: sticky; top: var(--ui-header-height); z-index: 5; height: 44svh; min-height: 17rem; overflow: hidden; border-block: 1px solid var(--ui-border-accented); }
.home-stage-panel { padding: 1.25rem 1rem 1.75rem; min-width: 0; }
@media (min-width: 64rem) {
  .home-stage { grid-template-columns: minmax(25rem, 31rem) minmax(0, 1fr); grid-template-rows: auto 1fr; min-height: calc(100svh - var(--ui-header-height)); }
  .home-stage-hero { grid-area: 1 / 1; padding: 2.25rem 2rem 0.5rem 2.25rem; }
  .home-stage-panel { grid-area: 2 / 1; padding: 1.5rem 2rem 2rem 2.25rem; }
  .home-stage-map { grid-area: 1 / 2 / 3 / 3; height: calc(100svh - var(--ui-header-height)); border-block: 0; border-inline-start: 1px solid var(--ui-border-accented); }
}
</style>
