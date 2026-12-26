// Runs one form of one example in an element. The harness page (examples/run.html) mounts an example through this file.
//
// An example file is the module script of a page that has <div id="map">, and it runs as it is written there. It finds
// its container by the id "map" when its code starts (`document.getElementById('map')`, or `container: 'map'` in the
// compat entry), it names its map `map`, and it puts what it shows beside the map directly after the container: a <p>
// for a line of text (or several, as the story map has) and <button> elements, a slider (<input>, also in a <label>) and a chart (<svg>). The build loads each file with `?mount` as a function that runs the code
// of the file and resolves with its `map` (the plugin `examplesAsFunctions` in scripts/examples-plugins.mjs), so the harness
// can run a file again, and on a page with several maps.
//
// A <map-jr> form (examples/<id>.html) is a page with the element <map-jr id="map">, the elements beside it and one
// module script. The build loads it with `?mount` as its markup and its script as a function (the same plugin), and
// the harness puts the element into the container, the other elements after it, and then runs the script. A Svelte
// form (examples/<id>.svelte) is compiled by the plugin `svelteExamples` of scripts/examples-plugins.mjs, which also gives it
// examples/harness/svelte.js as `@map-jr/map-jr-gl/svelte`, so that the harness gets the map that the attachment makes. A Vue
// form (examples/<id>.vue) is compiled by the plugin `vueReactExamples` of the same file and a React form (examples/<id>.jsx)
// by Vite. Both get a wrapper of `MapJr` (examples/harness/vue.js, react.js) that gives the harness the map that it makes,
// and the harness mounts them with the application of their framework. A Nuxt form needs a Nuxt app and does not run here.
import {mount as mountSvelte, flushSync} from 'svelte';
import {createApp} from 'vue';
import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync as flushReact} from 'react-dom';
import {made} from './svelte.js';
import {nextMap as nextVueMap} from './vue.js';
import {nextMap as nextReactMap} from './react.js';

const modules = import.meta.glob(['../*.js', '../*.svelte', '../*.html', '../*.vue', '../*.jsx', '!../run.html', '!../*.nuxt.vue'], {query: '?mount'});

/** The forms of an example: the name in the address, the label, and the ending of the file (examples/<id><ending>). */
export const FORMS = [['core', 'Map Jr', '.js'], ['compat', 'MapLibre', '.compat.js'], ['vue', 'Vue', '.vue'], ['nuxt', 'Nuxt', '.nuxt.vue'], ['react', 'React', '.jsx'], ['svelte', 'Svelte', '.svelte'], ['element', '<map-jr>', '.html']];

// How each form that runs is mounted: `(module, stage) => map`, where `module` is the imported file of the form. A form
// with no entry here does not run: the Nuxt form needs a Nuxt app (examples/<id>.nuxt.vue is checked by test/examples.mjs only).
const runners = {
    core: (module, stage) => runPageScript(module.default, stage),
    compat: (module, stage) => runPageScript(module.default, stage),
    svelte: (module, stage) => runSvelte(module.default, stage),
    element: (module, stage) => runElementPage(module.default, stage),
    vue: (module, stage) => runApplication(stage, host => { createApp(module.default).mount(host); }, nextVueMap),
    react: (module, stage, actions) => runReact(module.default, stage, actions),
};

/**
 * Runs the code of a plain example file with `stage` as its <div id="map">. The id is on `stage` only while the code
 * of the file starts (until its first `await`), so that the stages of a page with several maps do not share it.
 */
function runPageScript(run, stage) {
    const id = stage.getAttribute('id'), style = stage.style.cssText;
    stage.id = 'map';
    // (The map fills the stage in every form, so a size that the code gives its container does not stay: the story map.)
    try { return run(); } finally { stage.style.cssText = style; if (id === null) stage.removeAttribute('id'); else stage.id = id; }
}

/**
 * Runs a <map-jr> form: its element goes into `stage` and fills it, its other elements go after `stage`, and then its
 * script runs. The ids of the page are there only while the script starts, as in `runPageScript`. Resolves with the
 * map, which the element gives with the event `map-ready`.
 */
function runElementPage({markup, run}, stage) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    const nodes = [...template.content.children], element = nodes.find(n => n.localName === 'map-jr');
    if (!element) throw new Error('[map-jr-gl] examples: the <map-jr> form has no <map-jr> element.');
    const ready = new Promise(resolve => element.addEventListener('map-ready', e => resolve(e.detail), {once: true}));
    element.style.height = '100%';
    stage.append(element);
    stage.after(...nodes.filter(n => n !== element));
    try { run(); } finally { for (const n of nodes) for (const el of [n, ...n.querySelectorAll('[id]')]) el.removeAttribute('id'); }
    return ready;
}

/**
 * Runs a Svelte form: the component is mounted directly after `stage`, and its first element, the element of the
 * attachment `mapJr`, moves into `stage` and fills it. The elements after it (its <p> and buttons) stay after `stage`.
 */
function runSvelte(Component, stage) {
    const before = made.length;
    mountSvelte(Component, {target: stage.parentNode, anchor: stage.nextSibling});
    flushSync();
    const element = stage.nextElementSibling, map = made[before];
    if (!map) throw new Error('[map-jr-gl] examples: the Svelte form made no map with mapJr.');
    element.style.height = '100%';
    stage.append(element);
    return map;
}

/**
 * Runs a Vue form (a React form is `runReact`): `start(host)` mounts the component into `stage`, so that the map has its size when it
 * starts, as the map of a plain form has. The first element, which holds `MapJr`, stays in `stage` and fills
 * it. The nodes after it (the <p> and the buttons of the example) move to directly after `stage`, where the other forms
 * have them. `nextMap()` (examples/harness/vue.js and react.js) resolves with the map.
 */
function runApplication(stage, start, nextMap) {
    const map = nextMap();
    start(stage);
    const element = stage.firstElementChild;
    if (!element) throw new Error('[map-jr-gl] examples: the form made no element.');
    // (`flow-root`: a <p> of the example inside the map element, with the margin of a <p>, would move the whole element.)
    Object.assign(element.style, {height: '100%', display: 'flow-root'});
    let rest = [];
    for (let node = element.nextSibling; node; node = node.nextSibling) rest.push(node);
    stage.after(...rest);
    return map;
}

/**
 * Runs a React form. React listens for events on its root element only, so the controls of the form (its buttons,
 * dropdowns and sliders) must stay inside that element to work (#4413). The root is therefore `actions`, where the
 * controls belong, and the element that holds `MapJr` moves into `stage` and fills it, as the element of a Svelte form does.
 * The <p> of the form and the controls stay in `actions` until `mount` places them.
 */
function runReact(Component, stage, actions) {
    const map = nextReactMap();
    // (The map starts while React renders, so `actions` has the size of `stage` until the element has moved there.)
    const was = actions.style.cssText, {width, height} = stage.getBoundingClientRect();
    Object.assign(actions.style, {display: 'block', position: 'absolute', visibility: 'hidden', width: width + 'px', height: height + 'px'});
    // (The element has a height of its own, and a map with `bounds` reads the size when it starts, so it fills `actions` before that.)
    const fill = document.head.appendChild(document.createElement('style'));
    actions.dataset.starting = '';
    fill.textContent = '[data-starting] > :first-child { height: 100% !important; }';
    flushReact(() => createRoot(actions).render(createElement(Component)));
    const element = actions.firstElementChild;
    if (!element) throw new Error('[map-jr-gl] examples: the form made no element.');
    Object.assign(element.style, {height: '100%', display: 'flow-root'});
    stage.append(element);
    fill.remove();
    delete actions.dataset.starting;
    actions.style.cssText = was;
    return map;
}

/** Whether the harness can run this form. */
export const runs = form => Object.hasOwn(runners, form);

/** Adds a button to the element `actions`. */
export const button = (actions, label, onClick) => { const b = Object.assign(document.createElement('button'), {textContent: label}); b.onclick = () => onClick(b); actions.append(b); return b; };

/**
 * Runs the form `form` of the example `id`, and resolves with its map. The map is drawn in `stage`. The line of text
 * of the example (its <p>) replaces the element `readout` and takes its classes, and its buttons, dropdowns and sliders go into `actions`. It
 * rejects when the form does not run here, when no example has that id, and when the example puts another element
 * after its container.
 */
export async function mount(id, form, {stage, actions, readout}) {
    if (!runs(form)) throw new Error(`[map-jr-gl] examples: the form "${form}" does not run here. Use one of: ${Object.keys(runners).join(', ')}.`);
    const load = modules[`../${id}${FORMS.find(f => f[0] === form)[2]}`];
    if (!load) throw new Error(`[map-jr-gl] examples: no example has the id "${id}". The examples are the files examples/<id>.js.`);
    const module = await load(), end = form === 'react' ? null : stage.nextSibling, map = runners[form](module, stage, actions);
    // The code of the file has run up to its first `await`, so the elements that the example puts after its container
    // are there now. They move before the page is painted again. (A React form has them in `actions` already.)
    for (let node = form === 'react' ? actions.firstChild : stage.nextSibling; node && node !== end;) {
        const next = node.nextSibling;
        if (node.nodeName === 'P' && readout) { node.classList.add(...readout.classList); readout.replaceWith(node); readout = null; }
        else if (['P', 'STYLE', 'BUTTON', 'SELECT', 'INPUT', 'LABEL', 'svg'].includes(node.nodeName)) { if (node.parentNode !== actions) actions.append(node); }
        // (A Svelte, Vue or React form also leaves comments and spaces there.)
        else if (node.nodeType === Node.COMMENT_NODE || (node.nodeType !== Node.ELEMENT_NODE && !node.textContent.trim())) { /* left where it is */ }
        else throw new Error(`[map-jr-gl] examples: the example "${id}" puts a <${node.nodeName.toLowerCase()}> after its container. Put <p> elements for text and <button>, <select>, <input>, <label> or <svg> elements there.`);
        node = next;
    }
    return await map;
}
