<!--
  A map that runs code in a sandboxed iframe (utils/map-frame.ts), and the errors and console messages of that code as
  text below it. The example pages (content/LiveExample.vue) and /play use it.

  The iframe loads the frame page of the frame host (utils/sandbox.ts). The frame page sends "ready", the component sends
  it the document of the frame, and the document sends "loaded" when it has loaded. The component reads only the messages
  of its own frame at the frame origin, and it sends its messages only to that origin.

  With the forms "main", "compat" and "element", a new `code` runs in a new document, and the frame takes the height of
  its document. With the form "description", the frame fills its parent, keeps its map, and sends each new `code` to
  the map, which changes to the new description. Code that makes its own map (it has no default export) runs once in
  that frame, and the next code runs in a new frame. The frame starts when it comes near the screen.
  With the form "description", `data-map-state` is "idle" when the map is drawn and ready (the check of /play reads it).
  The frame does not know the map of another form, so the attribute is not there.
  `data-frame-sized` is set when the frame has its final height: with the form "description" always, and with the
  other forms once the document of the frame has reported its height.
-->
<script setup lang="ts">
import {frameDocument, type FrameForm, type FrameMessage, type FrameView} from '~/utils/map-frame';
import {sandboxOrigin} from '~/utils/sandbox';

const props = defineProps<{form: FrameForm; code: string; title: string; view?: FrameView; /** The document scrolls inside the frame, which then keeps its height. */ scrolls?: boolean; /** More permissions of the sandbox of the frame. */ allow?: string}>();
const emit = defineEmits<{view: [view: FrameView]}>();

const colorMode = useColorMode();
const scheme = () => colorMode.value === 'dark' ? 'dark' : 'light';
const root = useTemplateRef<HTMLElement>('root');
const frame = useTemplateRef<HTMLIFrameElement>('frame');
// The document of the frame, which the frame page gets when it is ready, and the origin and address of the frame page.
const html = ref('');
let origin = '';
const src = ref('');
const height = ref(520);
// The document of the frame has reported its height (`data-frame-sized`; the checks wait for it).
const sized = ref(false);
const state = ref<'waiting' | 'loading' | 'idle'>('waiting');
const messages = ref<FrameMessage[]>([]);
// The code of the form "description" made its own map (`createMap` in the code), so the next code needs a new frame.
let own = false;
const generation = ref(0);
const described = computed(() => props.form === 'description');

function run() {
    own = false;
    generation.value++;
    sized.value = false;
    messages.value = [];
    state.value = 'loading';
    origin ||= sandboxOrigin(location);
    src.value = origin + '/';
    html.value = frameDocument({form: props.form, code: described.value ? '' : props.code, library: new URL('/lib/', location.href).href, base: new URL('/', location.href).href, scheme: scheme(), view: props.view});
}
const send = (data: Record<string, unknown>) => frame.value?.contentWindow?.postMessage(data, origin);

function onMessage(event: MessageEvent) {
    if (!frame.value || event.source !== frame.value.contentWindow || event.origin !== origin || typeof event.data?.mapFrame !== 'string') return;
    const data = event.data;
    if (data.mapFrame === 'ready') send({mapFrame: 'document', html: html.value});
    if (data.mapFrame === 'loaded') onLoad();
    if (data.mapFrame === 'size' && !described.value) {
        if (!props.scrolls) height.value = Math.max(100, Math.min(Number(data.height) || 0, 2000));
        sized.value = true;
    }
    if (data.mapFrame === 'state') state.value = data.state === 'idle' ? 'idle' : 'loading';
    if (data.mapFrame === 'view') emit('view', data.view);
    if (data.mapFrame === 'clear') messages.value = data.match ? messages.value.filter(message => !message.text.includes(data.match)) : [];
    if (data.mapFrame === 'own') own = true;
    if (data.mapFrame === 'message') {
        const message: FrameMessage = {level: data.level === 'warn' ? 'warn' : 'error', text: String(data.text).slice(0, 1000), line: Number(data.line) || undefined, source: data.source === 'code' ? 'code' : 'console'};
        if (messages.value.some(old => old.text === message.text && old.line === message.line)) return;
        messages.value = [...messages.value, message].slice(-5);
    }
}

// The document of the frame gets the color scheme and, in the form "description", the code once it has loaded (the
// message "loaded").
function onLoad() {
    send({mapFrame: 'scheme', scheme: scheme()});
    if (described.value) send({mapFrame: 'description', code: props.code});
}
watch(() => colorMode.value, () => send({mapFrame: 'scheme', scheme: scheme()}));
watch(() => props.code, code => {
    if (!html.value) return;
    if (described.value && !own) send({mapFrame: 'description', code});
    else run();
});

let observer: IntersectionObserver | undefined;
onMounted(() => {
    addEventListener('message', onMessage);
    observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer?.disconnect();
        run();
    }, {rootMargin: '300px'});
    if (root.value) observer.observe(root.value);
});
onBeforeUnmount(() => {
    removeEventListener('message', onMessage);
    observer?.disconnect();
});
defineExpose({run});
</script>

<template>
  <div ref="root" class="map-frame flex min-h-0 flex-col" :data-map-state="described ? state : undefined" :data-frame-sized="described || sized ? '' : undefined">
    <iframe
      v-if="src" ref="frame" :key="generation" :src="src" :title="title"
      :sandbox="`allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox ${props.allow ?? ''}`" allow="fullscreen; geolocation"
      class="block w-full min-h-0 border-0" :class="described ? 'flex-1' : ''" :style="described ? undefined : {height: height + 'px'}"
    />
    <div v-else class="w-full" :class="described ? 'flex-1' : ''" :style="described ? undefined : {height: height + 'px'}" />
    <ul v-if="messages.length" class="map-frame-messages m-0 list-none space-y-1 border-t border-muted p-3 font-mono text-sm" role="log" aria-label="Errors and messages of the code">
      <li v-for="(message, index) in messages" :key="index" :class="message.level === 'error' ? 'text-error' : 'text-warning'">
        <span class="font-medium">{{ message.level === 'error' ? 'Error' : 'Warning' }}<template v-if="message.line">, line {{ message.line }}</template>:</span>
        {{ message.text }}
      </li>
    </ul>
  </div>
</template>
