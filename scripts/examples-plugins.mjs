// The Vite plugins and aliases of the build of the harness page of the examples (scripts/site.mjs). An example imports
// the library by its package name, which points at the built files in dist/, as an application that installed the
// package gets it.
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {existsSync} from 'node:fs';
import {normalizePath} from 'vite';
import {parse, compileScript} from 'vue/compiler-sfc';

const root = path.dirname(fileURLToPath(import.meta.url));
/** The entries of the package as the built files in dist/. */
export const alias = [{find: '@map-jr/map-jr-gl/controls', replacement: path.join(root, '../dist/controls.js')}, {find: '@map-jr/map-jr-gl/element', replacement: path.join(root, '../dist/element.js')}, {find: '@map-jr/map-jr-gl/vue', replacement: path.join(root, '../dist/vue.js')}, {find: '@map-jr/map-jr-gl/react', replacement: path.join(root, '../dist/react.js')}, {find: '@map-jr/map-jr-gl/svelte', replacement: path.join(root, '../dist/svelte.js')}, {find: '@map-jr/map-jr-gl/maplibre-compat', replacement: path.join(root, '../dist/map-jr-gl-maplibre-compat.js')}, {find: /^@map-jr\/map-jr-gl$/, replacement: path.join(root, '../dist/map-jr-gl.js')}];
/**
 * The plugins for MapLibre GL JS that the example `plugins` imports (deck.gl, terra-draw) are not packages of the project.
 * They come from .cache/plugins, where `node test/conformance/plugins.mjs` installs them. Without that folder, they stay
 * imports of the built page, and the harness shows the error of the example when it runs one of its forms.
 */
const pluginFolder = path.join(root, '../.cache/plugins/node_modules');
export const examplePlugins = {
    name: 'map-jr-example-plugins',
    enforce: 'pre',
    async resolveId(source, importer, options) {
        if (!/^(@deck\.gl\/|@luma\.gl\/|@math\.gl\/|@loaders\.gl\/|terra-draw$|terra-draw-maplibre-gl-adapter$)/.test(source) || importer?.startsWith(pluginFolder)) return;
        return (existsSync(pluginFolder) && await this.resolve(source, path.join(pluginFolder, 'index.js'), {...options, skipSelf: true})) || {id: source, external: true};
    },
};
/**
 * Loads an example file (examples/<id>.js or examples/<id>.compat.js) imported with `?mount` as a module whose default
 * export is a function. An example file is the module script of a page, so an import of it would run it once; the
 * function runs the code of the file each time that it is called and resolves with the map of the file, `map`. The
 * import declarations stay at the top of the module. The harness (examples/harness/mount.js) uses this.
 */
export const examplesAsFunctions = {
    name: 'map-jr-examples-as-functions',
    enforce: 'pre',
    transform(code, id) {
        if (/[\\/]examples[\\/][\w-]+\.html\?mount$/.test(id)) {
            // A <map-jr> form: `{markup, run}`, the elements of its page (without the head and the script) and its script.
            const script = code.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1] ?? '';
            const markup = code.replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->|<!doctype[^>]*>|<meta[^>]*>|<title>[\s\S]*?<\/title>/gi, '').trim();
            const imports = [], body = script.replace(/^\s*import\s[^;]*;$/gm, declaration => { imports.push(declaration.trim()); return ''; });
            return {code: `${imports.join('\n')}\nexport default {markup: ${JSON.stringify(markup)}, run() {\n${body}\n}};\n`, map: null};
        }
        if (!/[\\/]examples[\\/][\w-]+(\.compat)?\.js\?mount$/.test(id)) return;
        const imports = [], body = code.replace(/^import\s[^;]*;$/gm, declaration => { imports.push(declaration); return ''; });
        return {code: `${imports.join('\n')}\nexport default async function () {\n${body}\nreturn map;\n}\n`, map: null};
    },
};
// (The shim's id has forward slashes, as Vite gives the import `./svelte.js` of examples/harness/mount.js: an id with
// backslashes on Windows would be a second copy of the module, whose `made` the harness never sees; #3542.)
const svelteEntry = path.join(root, '../dist/svelte.js'), svelteShim = normalizePath(path.join(root, '../examples/harness/svelte.js'));
/**
 * Compiles the Svelte forms of the examples (examples/<id>.svelte) with svelte/compiler, a development dependency. An
 * import of `@map-jr/map-jr-gl/svelte` in such a file gets examples/harness/svelte.js, which keeps the map that the
 * action makes, so that the harness can return it (examples/harness/mount.js).
 */
export const svelteExamples = {
    name: 'map-jr-svelte-examples',
    enforce: 'pre',
    resolveId(source, importer) {
        if (importer && /\.svelte(\?|$)/.test(importer) && (source === '@map-jr/map-jr-gl/svelte' || path.resolve(source) === svelteEntry)) return svelteShim;
    },
    async transform(code, id) {
        if (!/\.svelte(\?mount)?$/.test(id)) return; // (not ?raw, which reads the file as text)
        const {compile} = await import('svelte/compiler');
        return {code: compile(code, {filename: id.split('?')[0], generate: 'client', css: 'injected'}).js.code, map: null};
    },
};

const shims = {vue: [path.join(root, '../dist/vue.js'), normalizePath(path.join(root, '../examples/harness/vue.js'))], react: [path.join(root, '../dist/react.js'), normalizePath(path.join(root, '../examples/harness/react.js'))]};
/**
 * Compiles the Vue forms (examples/<id>.vue) with the compiler of Vue, a development dependency. The React forms
 * (examples/<id>.jsx) need no plugin: Vite transforms their JSX. In such a file, an import of `@map-jr/map-jr-gl/vue`
 * or `@map-jr/map-jr-gl/react` gets examples/harness/vue.js or examples/harness/react.js, which give the harness the
 * map that the component makes (examples/harness/mount.js). The Nuxt forms (.nuxt.vue) need a Nuxt app and are not run.
 */
export const vueReactExamples = {
    name: 'map-jr-vue-react-examples',
    enforce: 'pre',
    resolveId(source, importer) {
        if (!importer) return;
        const form = /\.vue(\?|$)/.test(importer) ? 'vue' : /\.jsx(\?|$)/.test(importer) ? 'react' : null;
        if (form && (source === `@map-jr/map-jr-gl/${form}` || path.resolve(source) === shims[form][0])) return shims[form][1];
    },
    transform(code, id) {
        if (!/\.vue(\?mount)?$/.test(id)) return;
        const filename = id.split('?')[0], {descriptor, errors} = parse(code, {filename});
        if (errors.length) throw new Error(`[map-jr-gl] examples: ${filename}: ${errors[0].message}`);
        // (An inline template: the component is one object with its render function, and its imports stay at the top.)
        return {code: compileScript(descriptor, {id: filename, inlineTemplate: true}).content, map: null};
    },
};
