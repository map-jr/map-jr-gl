<!--
  /play: the visitor edits a description of the Main API, and the map beside it follows each change
  (components/MapFrame.vue, the form "description"). The address keeps the state: `code` is the code, compressed with
  deflate and written in base64url, and `view` the view as zoom/lat/lng/bearing/pitch. A copied address shows the same
  code and the same view. A step of the history is a state of the code that the visitor made with Run, with a choice of
  an example or with Copy link: it is an entry of the history of the browser, so Undo, Redo and the buttons Back and
  Forward of the browser go from step to step. The entry keeps the code of its step in `history.state.play`, while
  the address of the entry follows the work in progress. This page replaces site/playground.html of the gallery.
-->
<script setup lang="ts">
import type {FrameView} from '~/utils/map-frame';
import {firstPlayExample, playGroups} from '~/utils/play-examples';

useSeoMeta({title: 'Play', description: 'Edit the description of a map and see the map change.'});

const first = firstPlayExample;
// The menu of the examples: a label for each group, and the examples of the group below it.
const menu = playGroups.map(group => [
    {type: 'label' as const, label: group.label},
    ...group.examples.map(example => ({label: example.label, icon: example.icon, onSelect: () => begin(example.code)})),
]);

// The longest code that the address can give, in characters. The address comes from anyone who sends a link.
const longest = 100_000;

async function pack(text: string): Promise<string> {
    const bytes = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpack(packed: string): Promise<string> {
    const bytes = Uint8Array.from(atob(packed.replace(/-/g, '+').replace(/_/g, '/')), character => character.charCodeAt(0));
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).pipeThrough(new TextDecoderStream()).getReader();
    let text = '';
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
        text += part.value;
        if (text.length > longest) { await reader.cancel(); throw new Error(`the code is longer than ${longest} characters`); }
    }
    return text;
}
function readView(value: string | null): FrameView | undefined {
    const numbers = value?.split('/').map(Number) ?? [];
    const [zoom = NaN, lat = NaN, lng = NaN, bearing = 0, pitch = 0] = numbers;
    if (numbers.length < 3 || numbers.length > 5 || ![zoom, lat, lng, bearing, pitch].every(Number.isFinite)) return undefined;
    if (Math.abs(lat) > 90 || zoom < -2 || zoom > 24 || pitch < 0 || pitch > 90) return undefined;
    return {center: [lng, lat], zoom, bearing, pitch};
}
const writeView = (view: FrameView) => [view.zoom.toFixed(2), view.center[1].toFixed(5), view.center[0].toFixed(5), view.bearing.toFixed(1), view.pitch.toFixed(1)].map(part => part.replace(/\.?0+$/, '') || '0').join('/');

// `code` is the text of the editor, `sent` the code that the map has, and `start` the view of the first map. The
// state is undefined on the server and until the address has been read.
const code = ref<string>();
const sent = ref('');
const start = ref<FrameView>();
const view = ref<FrameView>();
const problem = ref('');
const frameKey = ref(0);
const route = useRoute();

// The steps of the history: `committed` is the code of the step that the visitor is at, `step` its number, and `top`
// the number of the last step that Redo can reach.
const committed = ref('');
const step = ref(0);
const top = ref(0);
const dirty = computed(() => code.value !== undefined && code.value !== committed.value);
const canUndo = computed(() => step.value > 0 || dirty.value);
const canRedo = computed(() => step.value < top.value && !dirty.value);

onMounted(async () => {
    // (The router has the hash of the address; `location.hash` is empty while the page hydrates.)
    const params = new URLSearchParams(route.hash.slice(1));
    start.value = view.value = readView(params.get('view'));
    let text = first;
    if (params.get('code')) {
        try {
            text = await unpack(params.get('code')!);
        } catch (error) {
            problem.value = `The code in the address could not be read (${error instanceof Error ? error.message : error}). The page shows the first example.`;
        }
    }
    code.value = sent.value = text;
    // A page that was loaded again keeps the step of its entry. A new page starts at step 0 with its code.
    const saved = history.state?.play;
    step.value = top.value = saved?.step ?? 0;
    committed.value = saved?.code ?? text;
    history.replaceState({...history.state, play: {step: step.value, code: committed.value}}, '');
    addEventListener('popstate', onPop);
});

// The address follows the code and the view, half a second after the last change.
let timer: ReturnType<typeof setTimeout> | undefined;
// The address for `text` and the view. (Both values are safe in an address, so they are written as they are: the view keeps its slashes.)
async function addressOf(text: string | undefined): Promise<string> {
    const parts: string[] = [];
    if (text !== undefined && text !== first) parts.push('code=' + await pack(text));
    if (view.value) parts.push('view=' + writeView(view.value));
    const hash = parts.join('&');
    return hash ? '#' + hash : location.pathname + location.search;
}
async function writeAddress() {
    clearTimeout(timer);
    timer = undefined;
    const address = await addressOf(code.value);
    history.replaceState(history.state, '', address);
}
const later = () => { clearTimeout(timer); timer = setTimeout(writeAddress, 500); };

let sending: ReturnType<typeof setTimeout> | undefined;
function send() {
    clearTimeout(sending);
    if (code.value !== undefined) sent.value = code.value;
}
watch(code, () => {
    clearTimeout(sending);
    sending = setTimeout(send, 400);
    later();
});
function onView(next: FrameView) {
    view.value = next;
    later();
}
// A step is a new entry of the history that has the code as it is now. Nothing happens when the code is the one of the
// step. (`commit` also sends the code to the map, as Run does.)
async function commit() {
    const text = code.value;
    if (text === undefined || text === committed.value) return;
    clearTimeout(timer);
    clearTimeout(sending);
    sent.value = text;
    const address = await addressOf(text);
    // The entry that the visitor leaves keeps the code of its step in the state and the work in its address.
    history.pushState({...history.state, play: {step: step.value + 1, code: text}}, '', address);
    committed.value = text;
    top.value = ++step.value;
}
// Back, Forward, Undo and Redo: the code of the entry replaces the code of the editor, and the map follows.
function onPop() {
    const saved = history.state?.play;
    if (!saved || code.value === undefined) return;
    clearTimeout(sending);
    problem.value = '';
    step.value = saved.step;
    top.value = Math.max(top.value, saved.step);
    committed.value = code.value = sent.value = saved.code;
    writeAddress();
}
async function undo() {
    await commit();
    history.back();
}
const redo = () => history.forward();
async function run() {
    send();
    await commit();
}
// A starting point makes a new map at its first view. The work that came before it stays a step.
async function begin(text: string) {
    await commit();
    problem.value = '';
    start.value = view.value = undefined;
    code.value = sent.value = text;
    frameKey.value++;
    await commit();
}

const toast = useToast();
async function copy() {
    await commit();
    await writeAddress();
    try {
        await navigator.clipboard.writeText(location.href);
        toast.add({title: 'The link is copied', description: 'It keeps the code and the view of the map.', icon: 'i-lucide-link'});
    } catch {
        toast.add({title: 'The link could not be copied', description: 'Copy the address of the page.', color: 'error'});
    }
}
onBeforeUnmount(() => {
    removeEventListener('popstate', onPop);
    clearTimeout(sending);
    clearTimeout(timer);
});

// The split: the width of the editor, in percent of the page, at the width "lg" and above. The grabber between the editor
// and the map moves it with a pointer (the drag keeps the pointer, and the frame of the map ignores the pointer while the drag lasts, because some runs of Chromium send the moves over the frame to the frame despite pointer capture, #1370) and with the
// keys. The value is kept while the visitor moves around the site, and it is not in the address.
const splitMin = 20;
const splitMax = 80;
const splitStep = 2;
const split = useState('play-split', () => 50);
const grid = useTemplateRef<HTMLElement>('grid');
const dragging = ref(false);
let dragFrom: {x: number; split: number; width: number} | undefined;
const setSplit = (value: number) => { split.value = Math.min(splitMax, Math.max(splitMin, Math.round(value * 10) / 10)); };
function onGrab(event: PointerEvent) {
    if (event.button !== 0 || !grid.value) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    dragFrom = {x: event.clientX, split: split.value, width: grid.value.getBoundingClientRect().width};
    dragging.value = true;
}
function onDrag(event: PointerEvent) {
    if (dragFrom) setSplit(dragFrom.split + (event.clientX - dragFrom.x) / dragFrom.width * 100);
}
function onRelease() {
    dragFrom = undefined;
    dragging.value = false;
}
function onSplitKey(event: KeyboardEvent) {
    const next = {ArrowLeft: split.value - splitStep, ArrowRight: split.value + splitStep, Home: splitMin, End: splitMax}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setSplit(next);
}
</script>

<template>
  <div
    ref="grid" class="grid grid-cols-1 lg:h-[calc(100dvh-var(--ui-header-height))] lg:grid-cols-[minmax(0,var(--split))_minmax(0,1fr)]"
    :class="{'is-splitting': dragging}" :style="{'--split': split + '%'}"
  >
    <section class="relative flex min-h-0 min-w-0 flex-col border-muted lg:border-e">
      <div class="flex flex-wrap items-center gap-2 border-b border-muted px-4 py-3">
        <h1 class="me-auto font-display text-2xl text-highlighted">Play</h1>
        <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-undo-2" aria-label="Undo" :disabled="!canUndo" @click="undo" />
        <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-redo-2" aria-label="Redo" :disabled="!canRedo" @click="redo" />
        <UButton size="sm" color="neutral" variant="outline" icon="i-lucide-play" title="Run (Ctrl+Enter)" @click="run">Run</UButton>
        <UDropdownMenu :items="menu" :content="{align: 'start'}">
          <UButton size="sm" color="neutral" variant="outline" icon="i-lucide-layout-list" trailing-icon="i-lucide-chevron-down">Examples</UButton>
        </UDropdownMenu>
        <div class="flex items-center gap-1">
          <UButton size="sm" icon="i-lucide-link" @click="copy">Copy link</UButton>
          <UPopover :content="{side: 'bottom', align: 'end'}">
            <UButton size="sm" color="neutral" variant="ghost" icon="i-lucide-info" aria-label="What the link keeps" />
            <template #content>
              <p class="max-w-64 p-3 text-sm text-default">The link keeps the code and the view of the map. Whoever opens it sees the same code and the same map.</p>
            </template>
          </UPopover>
        </div>
      </div>
      <p v-if="problem" class="border-b border-muted px-4 py-2 text-sm text-error" role="status">{{ problem }}</p>
      <LazyCodeEditor
        v-if="code !== undefined" v-model="code" language="js" label="The description of the map"
        class="h-[50vh] lg:h-auto lg:flex-1" @run="run"
      />
      <div v-else class="h-[50vh] lg:flex-1" />
      <div
        role="separator" aria-orientation="vertical" aria-label="Width of the editor and the map" tabindex="0"
        :aria-valuenow="Math.round(split)" :aria-valuemin="splitMin" :aria-valuemax="splitMax" :aria-valuetext="`Editor ${Math.round(split)}%, map ${100 - Math.round(split)}%`"
        class="split-grabber absolute inset-y-0 -end-1.5 z-10 hidden w-3 cursor-col-resize touch-none select-none outline-none lg:block"
        :class="{'is-dragging': dragging}"
        @pointerdown="onGrab" @pointermove="onDrag" @pointerup="onRelease" @pointercancel="onRelease" @keydown="onSplitKey"
      />
    </section>
    <MapFrame
      v-if="code !== undefined" :key="frameKey" form="description" :code="sent" :view="start" title="The map of the description"
      class="h-[70vh] lg:h-full" @view="onView"
    />
    <div v-else class="h-[70vh] lg:h-full" />
  </div>
</template>

<style>
.split-grabber::after { content: ''; position: absolute; inset-block: 0; inset-inline-start: 50%; width: 2px; margin-inline-start: -1px; background: transparent; }
.is-splitting .map-frame { pointer-events: none; }
.split-grabber:hover::after, .split-grabber:focus-visible::after, .split-grabber.is-dragging::after { background: var(--ui-primary); }
</style>
