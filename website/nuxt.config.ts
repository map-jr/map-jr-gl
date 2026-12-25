import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {callouts} from './build/callouts';
import {formatFences, liveExamples, transformPage, repositoryUrl} from './build/markdown';
import {sortMessageSections} from './build/messages';
import {libraryFolder} from './build/library';
import {navFile, readNav, routeOf, sourceDirOf} from './build/nav';
import {rawOfVariant} from './build/raw';
import {writeStylePages} from './build/styles';
import {variantHeadScript, variants} from './build/variants';
import {serveSandbox} from './scripts/serve.mjs';

const nav = readNav();
const library = JSON.parse(readFileSync(resolve(import.meta.dirname, '../package.json'), 'utf8'));
// The figures of the home page (docs/status.json, written by `pnpm status`): the sizes in bytes (gzip), the checks against
// MapLibre GL JS, and the last run of the workflow Browsers. The page shows no number that this file does not have.
const status = JSON.parse(readFileSync(resolve(import.meta.dirname, '../docs/status.json'), 'utf8'));
const sizeRow = (start: string) => {
    const row = status.sizes.find((candidate: {file: string}) => candidate.file.startsWith(start));
    if (!row) throw new Error(`[map-jr-gl site] docs/status.json has no size row that starts with "${start}". Run \`pnpm status\`, or change website/nuxt.config.ts.`);
    return row as {bytes: number; maplibreBytes: number};
};
const entrySizes = (name: string) => ({total: sizeRow(`Page script and worker file of \`${name}\``).bytes});
const range = (values: number[]) => [Math.min(...values), Math.max(...values)];
const speedRows = status.speed.rows as {system: string; browser: string; load: Record<string, number>}[];
const home = {
    sizes: {
        main: entrySizes('@map-jr/map-jr-gl'),
        compat: entrySizes('@map-jr/map-jr-gl/maplibre-compat'),
        maplibre: {total: sizeRow('Page script and worker file of `@map-jr/map-jr-gl`').maplibreBytes},
    },
    checks: (status.compatibility as {area: string; passing: number; total: number}[]).map(({area, passing, total}) => ({area, passing, total})),
    speed: {
        date: (status.speed.date as string).slice(0, 10),
        // The browsers of the run, which has only systems with a GPU (scripts/status-tables.mjs).
        browsers: [...new Set(speedRows.map(row => row.browser))].join(' and '),
        // The ratio of the time to idle of Map Jr. GL to that of MapLibre GL JS, the smallest and the largest of the rows.
        loadRatio: range(speedRows.map(row => row.load.mapJr! / row.load.maplibre!)),
    },
};

export default defineNuxtConfig({
    compatibilityDate: '2026-11-01',
    // @nuxt/content comes after @nuxt/ui, so that the markdown uses the prose components of Nuxt UI.
    modules: ['@nuxt/ui', '@nuxt/content', 'nuxt-llms', '@map-jr/map-jr-gl/nuxt'],
    css: ['~/assets/css/main.css'],
    app: {
        head: {
            htmlAttrs: {lang: 'en'},
            link: [{rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg'}],
            meta: [{name: 'color-scheme', content: 'light dark'}],
            // Sets the reader's variant of the code on <html> before the first paint (build/variants.ts).
            script: [{innerHTML: variantHeadScript, tagPosition: 'head'}],
        },
    },
    // What the application reads at run time: the navigation of docs/nav.yml and the version of the library.
    appConfig: {
        site: {
            name: 'Map Jr. GL',
            url: 'https://map-jr.org',
            description: 'A small, fast map library for the web. It supports MapLibre styles.',
            repository: repositoryUrl,
            version: library.version as string,
            maplibre: {version: status.maplibre as string},
            home,
            sections: nav,
            // The styles of the demo of /styles (build/styles.ts).
            styles: nav.some(section => section.generated) ? writeStylePages() : [],
        },
    },
    // Each file of dist/ is a chunk of its own with "map-jr-gl" in its name, so that the network panel of the browser shows
    // which files a page fetched for the map. The code of the site and of Vue stays in other chunks.
    vite: {
        // The development server serves the files of dist/ (the library is `link:..`). The map loads its worker file by URL
        // and not by an import, so Vite needs the folder in its list, or the map draws on the main thread.
        server: {fs: {allow: [import.meta.dirname, resolve(import.meta.dirname, '../dist')]}},
        build: {
            rollupOptions: {
                output: {
                    advancedChunks: {
                        groups: [
                            // Vue is its own chunk, so that the chunk of the adapter holds only the adapter.
                            {name: 'vue-runtime', test: /\/node_modules\/(@vue\/[\w-]+|vue)\//, priority: 20},
                            {
                                name: (id: string) => {
                                    const file = /\/dist\/([\w.-]+)\.js$/.exec(id.split('?')[0]!)?.[1];
                                    return file && (!id.includes('/node_modules/') || id.includes('/node_modules/@map-jr/map-jr-gl/dist/')) ? 'map-jr-gl-' + file.replace(/^map-jr-gl-?/, '') : null;
                                },
                                priority: 10,
                            },
                        ],
                    },
                    chunkFileNames: (chunk: {name: string}) => chunk.name.startsWith('map-jr-gl-') ? '_nuxt/[name]-[hash].js' : '_nuxt/[hash].js',
                },
            },
        },
    },
    // A change of the manifest starts the development server again, because the collection is made from it.
    watch: [navFile],
    // The native connector needs no build of better-sqlite3.
    // The themes of the code keep every token at 4.5:1 or more on the sheets (#1209). The color mode sets the class
    // `light` or `dark` on <html>, and each key names the theme for that class (`default` is for neither). All three
    // keys are set because Nuxt UI gives its own theme to each of them.
    content: {
        experimental: {sqliteConnector: 'native'},
        build: {markdown: {highlight: {theme: {light: 'github-light-default', default: 'github-light-default', dark: 'github-dark-default'},
            // The languages of the fences of docs/. The default list of Nuxt Content has no shell and no Svelte.
            langs: ['bash', 'css', 'diff', 'html', 'js', 'json', 'jsx', 'markdown', 'sh', 'shellscript', 'svelte', 'ts', 'vue']}}},
    },
    llms: {
        domain: 'https://map-jr.org',
        title: 'Map Jr. GL',
        description: 'A small, fast map library for the web. It supports MapLibre styles.',
        // /llms-full.txt has the text of every page. Each page is also at /raw/<page>.md.
        full: {title: 'Complete documentation', description: 'The text of every page of this site in one file.'},
        notes: [
            `To read a page with the code of one framework only, write its name before ".md", as in https://map-jr.org/raw/guide/data.react.md. The names are ${variants.map(({slug}) => slug).join(', ')}: "main" is the main API in JavaScript, "compat" the MapLibre compat entry and "element" <map-jr>.`,
            'To move a project from MapLibre GL JS, give an agent the prompt of the section "Migrate with a coding agent" at https://map-jr.org/raw/migrate/from-maplibre.md.',
            'The package has the same pages as markdown in node_modules/@map-jr/map-jr-gl/docs/, and AGENTS.md for agents.',
        ],
    },
    // The web fonts of the site, served from the site (#3864): Besley for the headings and IBM Plex Mono for the code. The
    // body text uses the fonts of the system (`--font-sans` in app/assets/css/main.css), so it has no web font.
    // - `display: 'block'`: the text in these fonts stays hidden until its file arrives, for at most 3 s, so the page
    //   does not show one font and then another. After 3 s it shows the fallback face.
    // - `fallbacks: []`: the module writes no fallback faces. main.css has its own, with the widths measured against each
    //   local font, so the lines break in the same places in the hidden fallback, in the web font, and in the fallback
    //   that shows after 3 s.
    // - `preload`: the latin files of the first view of every page: Besley 600 (18.9 KB), and IBM Plex Mono 400 and 500
    //   (10.0 KB each; the "GL" of the name in the header and the code in the text).
    fonts: {
        families: [
            {name: 'Besley', provider: 'google', weights: [600], styles: ['normal'], display: 'block', fallbacks: [], preload: {subsets: ['latin']}},
            {name: 'IBM Plex Mono', provider: 'google', weights: [400, 500], styles: ['normal'], display: 'block', fallbacks: [], preload: {subsets: ['latin']}},
        ],
    },
    icon: {clientBundle: {scan: true}},
    // The library for the map frames of the example pages and of /play (app/utils/map-frame.ts). The frames run at the origin
    // of the frame host (app/utils/sandbox.ts), so the files need CORS: public/_headers sets the header on the published
    // site, and the rule below in `nuxt dev`.
    routeRules: {'/lib/**': {headers: {'access-control-allow-origin': '*'}}},
    nitro: {
        publicAssets: [{dir: libraryFolder(), baseURL: '/lib', maxAge: 0}],
        hooks: {
            // /raw/<page>.md serves the markdown of the page for agents (Nuxt Content writes it from the parsed page,
            // with the changes of build/markdown.ts). The site writes the source file in its place, unchanged. Beside it, the
            // site writes /raw/<page>.<variant>.md for each variant of the code (build/raw.ts).
            'prerender:generate'(route, nitro) {
                const match = /^\/raw\/(.+)\.md$/.exec(route.route);
                if (!match || route.error) return;
                const file = [match[1] + '.md', match[1] + '/index.md'].find(candidate => routeOf(candidate, nav) && existsSync(resolve(sourceDirOf(candidate, nav), candidate)));
                if (!file) return;
                const markdown = route.contents = readFileSync(resolve(sourceDirOf(file, nav), file), 'utf8');
                for (const {slug} of variants) {
                    const target = resolve(nitro.options.output.publicDir, `raw/${match[1]}.${slug}.md`);
                    mkdirSync(dirname(target), {recursive: true});
                    writeFileSync(target, rawOfVariant(markdown, slug));
                }
            },
        },
        prerender: {
            crawlLinks: true,
            failOnError: true,
            // The section pages exist also while their folders of docs/ are empty and nothing links to a page in them.
            routes: ['/', '/play', '/ssr', ...nav.filter(section => section.folder).map(section => '/' + section.folder)],
        },
    },
    hooks: {
        // `pnpm dev` serves the frame page of the map frames on the port of the site + 1 (app/utils/sandbox.ts), as
        // scripts/serve.mjs does, so that the code of a frame runs at another origin than the site.
        // A restart of the development server in the same process keeps the server of the first start.
        listen(server) {
            const address = server.address();
            if (!address || typeof address === 'string') return;
            const port = address.port + 1;
            const state = globalThis as {mapJrSandbox?: Promise<unknown>};
            state.mapJrSandbox ??= serveSandbox(port).then(
                () => console.log(`The frame page of the map frames: http://127.0.0.1:${port}/`),
                (error: Error) => console.warn(`[map-jr-gl site] The frame page of the map frames needs the port ${port}, the port of the site + 1: ${error.message}. Start the site on another port.`),
            );
        },
        // The desktop and the phone form of the code (build/format.mjs), the blocks of the examples, and the order of the
        // sections of the page of the messages.
        async 'content:file:beforeParse'(ctx) {
            if (ctx.file.extension === '.md' && typeof ctx.file.body === 'string') ctx.file.body = callouts(liveExamples(await formatFences(sortMessageSections(ctx.file.body))));
        },
        'content:file:afterParse'(ctx) {
            transformPage(ctx as any, nav);
        },
        // A page does not prefetch the editor (CodeMirror) and the map frames: the editor loads when the reader asks for
        // it, and the frames only on a page that shows one (#1121). Nor does it prefetch the server renderer (dist/server.js, about
        // 137 KB with gzip), which the view "Server render" of the home page and /ssr load when the reader asks for a render.
        'build:manifest'(manifest) {
            for (const entry of Object.values(manifest)) if (['CodeEditor', 'MapFrame', 'LiveExample'].includes(entry.name ?? '') || entry.file?.includes('map-jr-gl-server')) entry.prefetch = false;
        },
    },
});
