# Development

## Set up

You need Node.js 22 or later and pnpm.

```bash
pnpm install
```

## Commands

| Command | What it does |
|---|---|
| `pnpm build` | Checks the types and builds the library into `dist` with Vite. `node build.mjs` is the same without the type check. Both write the type declarations into `dist/types` and a source map beside each built file. |
| `pnpm demo` | Builds the library and the pages of `site-dist`. Then starts a server at `http://localhost:8080`. With `HTTPS_CERT` and `HTTPS_KEY` it also serves https on port 8443 (see [Opening the demo on a phone over https](#opening-the-demo-on-a-phone-over-https)). |
| `node scripts/local-ca.mjs` | Creates a local certificate authority and a certificate for the demo server in `~/.map-jr-dev-ca/`, and prints how to install the authority on a phone. |
| `pnpm site` | Builds into `site-dist` the harness page of the examples, the benchmark page that the docs site publishes at `/bench/`, and the picture of the server renderer (`ssr.jpg`). |
| `pnpm test` | Runs the unit tests, the MapLibre expression tests and the API check |
| `pnpm test:browser` | Drives the map in a browser. Start `pnpm demo` first. Both commands read the port from the environment variable `PORT` (default 8080), so two checkouts can run their tests at the same time. |
| `pnpm test:loading` | Checks each method of loading the library. Start `pnpm demo` first. |
| `pnpm test:jsc` | Runs the deopt checks of `test/unit/*-deopt.test.ts` in JavaScriptCore, the engine of Safari, as well as V8 (#3481). Each case of `test/unit/jsc/` is bundled with esbuild and run in the `jsc` shell of macOS (`/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc`; the variable `JSC` names another). A case fails when JavaScriptCore throws away the optimized code of the function that it checks (`reoptimizationRetryCount`) or never compiles it. `KNOWN` in `test/unit/jsc/run.mjs` lists the checks that fail on `main`, each with its issue, and a listed check that passes fails the run. `--verbose` also prints each speculation failure with its function, bytecode offset and reason. On a machine without the shell it says so and exits with 0. CI does not run it. |
| `pnpm test:cloudflare` | Runs the server renderer in the Cloudflare runtime. Start `pnpm demo` first. |
| `pnpm test:nuxt` | Builds a Nuxt application with the module (`test/nuxt-fixture/`), renders its pages on the server and loads them in Chromium. Run `pnpm build` first. It installs Nuxt from npm, so it needs the network. The job `nuxt` of CI runs it. |
| `pnpm test:frameworks` | Builds a Next.js application with the React adapter (`test/next-fixture/`) and a SvelteKit application with the Svelte attachment (`test/sveltekit-fixture/`), renders the page of each on the server and loads it in Chromium (#701). It also loads the page of `test/vite-fixture/` from the development server of Vite, and it builds `test/webpack-fixture/` with webpack. `node test/frameworks.mjs next`, `sveltekit`, `vite` or `webpack` runs one of them. Run `pnpm build` first. It installs each framework from npm into a folder outside the repository, so it needs the network. CI runs it only if the job `frameworks` is kept. |
| `pnpm test:render` | Runs the MapLibre render tests. This takes about 10 minutes. |
| `pnpm test:render-server` | Compares the server render with the map for each render-test fixture that is a first view. This takes about 3 minutes. See [The server render against the map](#the-server-render-against-the-map). |
| `pnpm test:size` | Prints the bytes (gzip) of each built file. Fails if the page script and the worker file together are more than 48% of what MapLibre GL JS downloads (for `@map-jr/map-jr-gl/maplibre-compat`, 48% plus 13 KB for the page script that only the compat entry loads, #4130 and #4656), or if another built file is larger than its ceiling in `scripts/size-check.mjs`. Run `pnpm build` first. |
| `node scripts/size-by-function.mjs` | Prints the bytes of a built file for each function of `src/`, from the source map beside the file (`pnpm test:size` gives the size of the file only). Run `pnpm build` first. The first argument is a file of `dist/` or a group: `worker` (the default), `page` (the files that `map-jr-gl.js` loads up front) or `compat`. `--by=file` prints one line for each source file. `--base=<folder>` compares with the `dist/` of another commit and prints the functions that grew the most. `--without=<regex>` prints the gzip bytes that the file loses without the functions that match, which is what moving them out of the file can save at most. "min" is characters of minified code. "gzip alone" is the gzip size of that code on its own, so the "gzip alone" values of several lines do not add up to the gzip size of the file (#4426). |
| `node scripts/unused-code.mjs` | Runs a map with the Liberty style of OpenFreeMap in Chromium (a load, then the wheel, a drag, `moveTo`, a tilt, the navigation control, keys and a resize) and prints the code of each built file that never ran, on the page and in each worker, for each function. Run `pnpm build` first. It needs the network for the first run and saves the answers in `.cache/unused-code`. `--load` leaves out the session, `--style=<url>` takes another style, and `--renderer=main` draws on the page. Code for an error, for a method that the session does not call or for a layer type that the style does not have counts as never run, so the result is an upper bound and says where to look (#4426). |
| `node scripts/repeated-code.mjs` | Finds code of `src/` that is written more than once: functions, statements and runs of statements that are the same when the names of their local variables are ignored. Types do not count. `--min=<n>` sets the shortest piece in characters (160), and `--filter=<regex>` takes other files than those that a page or a worker loads (#4426). |
| `pnpm test:package` | Packs the tarball with `pnpm pack` into `.cache/package` and runs `publint` and `arethetypeswrong` (profile `esm-only`) on it. Then it unpacks the tarball into `node_modules` of a copy of the application in `test/consumer`, which imports `@map-jr/map-jr-gl`, `@map-jr/map-jr-gl/controls` and `@map-jr/map-jr-gl/maplibre-compat`, and builds that application with Vite in production mode. It also compiles an import of the entries with `skipLibCheck: false` in a folder outside the repository. These steps need no network. Fails if the build of the application fails, if a file that `package.json` names is not in the tarball, if a source map points at the wrong lines of `src/`, if an image is in the tarball, or if `README.md` shows an image by a relative path (npm shows the README without the images of the repository, so the README uses `https://raw.githubusercontent.com/map-jr/map-jr-gl/main/docs/images/...`). Run `pnpm build` first. |
| `node test/conformance/ecosystem.mjs --write` | Reads the plugins and frameworks for MapLibre GL JS of the catalog of Make with MapLibre, and the packages of `EXTRA` in the script, from npm and writes which parts of the MapLibre API they use that the entry `@map-jr/map-jr-gl/maplibre-compat` does not have, or accepts with no effect (`docs/ecosystem.md`). It reads that entry with `test/conformance/compat-surface.mjs`. |
| `node test/conformance/plugins.mjs --write` | Runs plugins with the library in a browser, each in a short scenario. The plugins come from the catalog of Make with MapLibre (`test/conformance/catalog.mjs`, downloaded into `.cache/catalog` and kept for a day); `NOT_RUN` in the script lists those that it does not run, with the reason. `--uncovered` prints the entries of the catalog for MapLibre GL JS that no tool covers. `--main` runs deck.gl, mapbox-gl-draw and terra-draw through `plugins` of the main API, in a map of `createMap` and of the Vue `MapJr` (#267), and the harness page of the examples (`pnpm site`) then runs the example `plugins` with the packages that the script installed. |
| `node test/conformance/examples.mjs --write` | Runs each example page of the MapLibre documentation with MapLibre GL JS and with the library, and writes the pages that give an error or a different image into `docs/ecosystem.md`. It takes about 30 minutes. `--filter=<regex>` runs a part of the pages. |
| `node test/conformance/maputnik.mjs --write` | Runs Maputnik, the style editor (the fork `map-jr/maputnik`), with MapLibre GL JS and with the library: Maputnik's own end-to-end tests and a few scenarios of its use. It writes the comparison into `docs/ecosystem.md`. It takes about 10 minutes, needs `pnpm build` and a free port 8888; `--no-suite` runs only the scenarios. |
| `node test/conformance/styles.mjs --write` | Draws the free styles of the catalog of Make with MapLibre and those of `EXTRA` in the script with MapLibre GL JS and with the library, side by side, and writes how much each pair of images differs into `docs/ecosystem.md`. Start `pnpm demo` first. |
| `pnpm status` | Writes the test results into the section "Results against MapLibre GL JS" below, a short table of them into the README, the sizes and the speed into `docs/reference/size-and-speed.md`, and the same figures to `docs/status.json`, which the docs site can read. The speed has only the systems with a GPU, which are the Macs of the workflow `Browsers`, and each figure is the median of the last 10 complete runs of the browser, read from the artifacts of the workflow with `gh`; `node scripts/status.mjs --speed` updates it alone. The package on npm does not have that file. Run it two times after a change of `scripts/status-tables.mjs`, because a unit test compares the README with the file. |
| `pnpm screenshots` | Takes the screenshots in `docs/images` from the harness page of the examples. Start `pnpm demo` first. |
| `pnpm bench` | Measures the library in the common uses of a web map (load, first visit, pan, zoom, turn and tilt, a flight, a pan over 3D terrain, mouse drag, a drag that starts before idle, wheel, data layers, `setData` in each frame, hover with feature state, restyle, filter, queries, resize, two maps, make and remove), against MapLibre GL JS, with both renderers. It starts its own demo servers and needs `pnpm build`. `--base=<folder>` adds another build of the library (a copy of `dist/` of the commit to compare with) and the change from it; `--gl=software` is WebGL without a GPU, `--gl=gpu` the GPU of the machine with the frame rate not held to the screen's; `--only=<regex>` chooses scenarios, `--runs=<n>` the runs (3), `--dpr=<n>` the device pixel ratio of the page (1; `--dpr=2` measures text and symbols at the size of a Retina screen), `--net=fast4g` throttles every request of the page, the cached answers and the workers included, to 9 Mbit/s and 60 ms of latency (without it the network has no delay, so a change that adds a request does not show), `--profile=<folder>` records CPU profiles. The scenario `earlydrag` presses the mouse at the first frame of the map, which is before idle, moves it until the center moves, and reports the time from the press to the first frame that moved the center (run `--only=earlydrag`, with and without `--net=fast4g`). Each camera move has a line "worst time between frames" next to the 95th percentile, because one long frame in a move does not change the percentile. The scenario `setdata` counts the frames that show a tile of the new data, and sends the next one without waiting for a frame of the page, because Chromium holds a frame that draws nothing when the frame rate is unlimited. The libraries take turns within each run, because the speed of a machine drifts: compare the columns of one table. The head of `test/bench/compare.mjs` has every option. |
| `node test/bench/marker-lag.mjs` | Measures how many frames an HTML marker trails the map in each motion (drag, throw, pinch, wheel, trackpad, `easeTo`, `flyTo`) on a flat map, the globe and 3D terrain, for both entries and both renderers, from a screencast of Chromium (#4960). It opens a window of Chromium on the GPU and needs `pnpm build` (or `--dist=<folder>`) and the network for the terrain. `--entry`, `--renderer`, `--scene` and `--motion` take lists, `--runs=<n>` repeats each motion, and `--json=<file>` writes the results. The head of the file explains the method. |
| `BROWSER=webkit node test/bench/browsers.mjs out` | Runs the benchmark page and a short check in one browser (`chromium`, `firefox` or `webkit`). Start `pnpm demo` first. Every tool that starts a browser through `test/launch.mjs` reads `BROWSER` this way; any other value, such as the `BROWSER=open` of macOS, uses `chromium` and prints one line that says so. |
| `COMPILE_HINTS=page pnpm demo` | Builds with the explicit compile hint of V8 (`//# allFunctionsCalledOnLoad`) as the first line of each file that the page loads up front, for both entries (not the worker file), and starts the demo server. Chromium then compiles the functions of those files on a background thread when the file loads. The published files do not have the hint. To compare, open `/bench` once on a build without the variable and once on a build with it, on the same device, and compare the time to idle of the scenarios ([issue 1688](https://github.com/map-jr/map-jr-gl/issues/1688)). Other browsers ignore the comment. `node build.mjs` and `pnpm build` read the variable too. |
| `PW_CHROMIUM=/path/to/chrome` | Names the Chromium executable that the tests, the benchmarks and `website/scripts/check.mjs` start (through `chromiumOptions()` in `test/launch.mjs`). Without it they use the build that Playwright pins (`pnpm exec playwright install chromium`, as CI does). When that build is missing and `/opt/pw-browsers/chromium` exists, as on the image of the cloud VM, they use that file. Firefox and WebKit are not affected. |
| `WD_URL=http://localhost:4444 node test/bench/webdriver.mjs out` | The same through a WebDriver server, for a browser that Playwright cannot drive: Safari (`safaridriver -p 4444` on macOS), or a phone on a device farm. `WD_CAPS` has the capabilities as JSON. Start `pnpm demo` first, or give the page of the docs site (`https://map-jr.org/bench/`) with `BENCH_URL`. A device farm needs credentials: give `WD_USER` and `WD_KEY`, or the user part of `WD_URL` (`https://user:key@hub.example.com/wd/hub`). The script sends them as basic authentication, and it cuts the key out of error messages, of the capabilities in the result files and of `driver`. Keep the key in the environment of your shell (a GitHub secret in a workflow), never in a file of the repository. The capabilities of a service go in `WD_CAPS` (see the two examples below this table). |

Two examples of a phone on a device farm follow. They use only names that the services document. For the options that
turn off video and logs, and for the hub of the data center of your account, use the capability generator of the service
([BrowserStack](https://www.browserstack.com/automate/capabilities),
[Sauce Labs](https://docs.saucelabs.com/dev/test-configuration-options)). Turn video off, and set an idle timeout above
the length of one run of `/bench` (341 s in headless Chromium on an Apple M4 on 2026-12-14, and longer on a phone) where
the service has one; the BrowserStack example sets `idleTimeout` in seconds. The page is https, because Safari on iOS 27
runs JavaScript without the JIT on an http page (#3069). The device names are examples: take them from the list of the
service. These examples were not run against either service.

```sh
# BrowserStack (capabilities in "bstack:options")
export WD_USER=<user name> WD_KEY=<access key>
WD_URL=https://hub-cloud.browserstack.com/wd/hub BENCH_URL=https://map-jr.org/bench \
WD_NAME=iphone-16 WD_CAPS='{"browserName":"safari","bstack:options":{"deviceName":"iPhone 16","osVersion":"18","idleTimeout":600}}' \
node test/bench/webdriver.mjs out

# Sauce Labs (capabilities in "sauce:options", which marks the session as W3C)
export WD_USER=<user name> WD_KEY=<access key>
WD_URL=<the hub of your data center> BENCH_URL=https://map-jr.org/bench \
WD_NAME=pixel-8 WD_CAPS='{"browserName":"chrome","platformName":"android","appium:deviceName":"Google Pixel 8.*","appium:platformVersion":"14","sauce:options":{}}' \
node test/bench/webdriver.mjs out
```

`test/bench/farm.mjs` runs `webdriver.mjs` on each device of a list and writes one table of the key measures of all of
them (`farm.md` in the output folder). Each cell of the table gives MapLibre GL JS, the main renderer and the worker
renderer, and a device that gave no result has a line with its error. `test/bench/farm-devices.json` is the list of
eight phones and tablets on BrowserStack that ran on 2026-12-04 (#3169). Set `WD_USER` and `WD_KEY` in your shell first,
as above:

```sh
WD_URL=https://hub-cloud.browserstack.com/wd/hub BENCH_URL=https://map-jr.org/bench BENCH_BUDGET_MIN=10 \
node test/bench/farm.mjs test/bench/farm-devices.json .cache/farm
```

The script runs at most `FARM_PARALLEL` devices at once (5) and stops a device after `FARM_TIMEOUT_MIN` minutes (40).
The run of the eight devices takes about 25 minutes and uses about 50 device minutes of the account.
`node test/bench/farm.mjs --table .cache/farm` writes the table again from the result files. The script prints only the
name of each device and how it ended; the output of `webdriver.mjs` goes into `<name>.log` in the output folder.

### The development build

`build.mjs` builds the page entries twice. The production build is `dist/<entry>.js`. The development build is
`dist/<entry>.dev.js`, and `exports` of `package.json` names it under the `development` condition. The two builds differ
in the constant `__DEV__` only (`define` in `build.mjs`): with `__DEV__` true, `src/page/host.ts` loads the checks for
common mistakes (`src/page/mistakes.ts`), and `src/compat/compat-map.ts`, `src/maplibre-compat.ts` and
`src/controls/controls-more.ts` keep the warnings of the compat entry for mistakes and for options with no effect
(#2133). The shared map chunk keeps four warnings for a mistake of configuration or a call with no effect behind
`__DEV__` too (`src/page/map.ts`, `src/page/loader.ts`, `src/page/protocols.ts`); its other warnings, those for a logic
error at run time included, are in both builds. A chunk that is the same in both builds is one file in `dist/`. The size
budgets measure the production build. `test/host.mjs` imports `dist/map-jr-gl.dev.js` for its checks of mistakes and
`dist/map-jr-gl.js` for the check that the production build does not request the file of the checks. The standalone file
of the main API is built with `__DEV__` true, and the checks are inside it.

The development build also keeps a record of what a map does about a lost WebGL context. Set `window.__mapJrDebug = []`
before the map is made. The map then adds one entry for each step, as `[milliseconds, what, data]`: the start of an
engine in a worker, an error of that worker, each event of the engine, each restart, each second in which the map
watches a new engine (with the last answer of the engine), and the decision after a lost context. The record has at most
400 entries. `test/bench/webdriver.mjs` prints it for a renderer that did not load.

## The demo server

`pnpm demo` gives you these pages:

| URL | Content |
|---|---|
| `/` | A map that fills the page. Add `?renderer=main` or `?renderer=worker` to select the renderer. Add `?style=` and a URL to load a different style. |
| `/site/examples/run.html?id=basic&form=core` | The harness page: one form of one example of `examples/` |
| `/bench` | A speed comparison with MapLibre GL JS that runs in your browser. The docs site has the same page at [`/bench/`](https://map-jr.org/bench/), so a phone can open it with no server. `?auto` starts it. |
| `/ssr` | A page with a server-rendered map that the live map replaces |
| `/static` | The server-rendered map only |
| `/tiles/{z}/{x}/{y}.pbf?delay=2000` | A tile that the server answers after 2000 ms (at most 60000). `/style.json?delay=2000` adds the delay to every tile URL of the style, so `/?style=/style.json?delay=2000` is a map whose tiles arrive late. A check uses this to see tiles still loading: `page.route` and `context.route` of Playwright do not catch the requests of the tile workers, and the delay of the server does. |

## Tests against MapLibre GL JS

Three tests compare the library with MapLibre GL JS:

- **Expression tests.** `pnpm test:expressions` runs the expression tests of the MapLibre style specification. The list
  `deliberate` in `test/conformance/expressions.mjs` labels the fixtures that do not pass by a decision (`later` or
  `wontfix`), and the output counts each label. Only the owner adds a `wontfix` entry. The table in "Results against
  MapLibre GL JS" counts every fixture, also the ones with a label. A fixture that expects a compile error counts as
  passing when the development build gives the error of MapLibre GL JS. The production build does not check expressions:
  it compiles such an expression and evaluates it. The output also gives the share without the `wontfix` fixtures, and
  `docs/status.json` has the count of each decision (`expressions`).
- **API check.** `pnpm test:api` compares the methods of `Map` with the type declarations of MapLibre GL JS. It does not
  count a method that the declarations tag `@internal`, or one that only the class `Camera` has. A method that is
  accepted and has no effect does not count as available. [Map methods](development/maplibre-behavior.md#map-methods)
  has the count and the names of each group.
- **Style specification check.** `pnpm test:spec` compares each property of the style specification (`v8.json` of the
  copy of `@maplibre/maplibre-gl-style-spec` that MapLibre GL JS uses) with what the library reads, and with the
  expression inputs that the property allows. A property passes when the library reads it with every expression input
  that the specification allows. `--gaps` lists the properties that are not read and the ones that take fewer inputs,
  and `docs/status.json` has the two counts (`styleProperties`). A layer property that the code reads outside the list
  `SPEC` of `src/style/style.ts` needs an entry in the table `OTHER` of `test/conformance/spec.mjs`, and the check fails
  until it has one.
- **Render tests.** `pnpm test:render` draws each MapLibre render test and compares the result with the expected image.
  The first run downloads the MapLibre GL JS repository and two fonts, and five font packages of `@fontsource` (for the
  `font-faces` tests, checked against the npm registry) into `.cache`.

The other conformance checks (`test:expressions`, `test:api`, `test:spec`) have a minimum result in `package.json`, and
fail when the result is below it. Increase the minimum when you add a feature. The render tests have no number in
`package.json`: each test is held to its line in `test/conformance/render-tests.json` (see below).

After you change a feature, do these steps:

1. Run `pnpm build`.
2. Run `pnpm test`.
3. Run `pnpm test:render` if you changed how the map is drawn.
4. Run `pnpm status`.
5. If a difference changed, update [MapLibre behavior](development/maplibre-behavior.md), which has the exact record of
   each difference. Update [Differences from MapLibre GL JS](migrate/maplibre-differences.md) only when an app needs
   other code or a user of the map sees the difference.

### Results against MapLibre GL JS

<!-- compatibility:start -->
These figures are written by `pnpm status`. They compare the entry `@map-jr/map-jr-gl/maplibre-compat` with MapLibre GL JS 6.23.1. The file [status.json](status.json) has the same figures.

Unit tests: 2142 pass and 0 fail.

| Area | Map Jr. GL | MapLibre GL JS | Map Jr. GL / MapLibre GL JS | Details |
|---|---:|---:|---:|---|
| MapLibre expression tests | 582 of 583 | 582 of 583 | 100.0% | [Tests against MapLibre GL JS](#tests-against-maplibre-gl-js) |
| Methods of the MapLibre `Map` class | 141 of 141 | — | 100.0% | [Map methods](reference/maplibre-compat.md#map) |
| Properties of the MapLibre style specification | 245 of 256 | 244 of 256 | 99.2%, 4 more than MapLibre GL JS | [Tests against MapLibre GL JS](#tests-against-maplibre-gl-js) |
| MapLibre plugins, run in a browser | 29 of 30 | — | 96.7% | [Plugins that were run](ecosystem.md#plugins-that-were-run) |
| Plugins and frameworks, read from npm | 67 of 68 | — | 98.5% | [Each package](ecosystem.md#each-package) |
| Example pages of the MapLibre documentation | 139 of 142 | — | 97.9% | [Example pages](ecosystem.md#the-example-pages-of-maplibre-gl-js) |
| MapLibre render tests, the same | 1813 of 1871 | 1871 of 1871 | 96.9% | [Render tests](#render-tests) |
| MapLibre render tests, the same or near | 1865 of 1871 | 1871 of 1871 | 99.7% | [Render tests](#render-tests) |
| Server render compared with the map | 1095 of 1315 | — | 83.3% | [Server render compared with the map](reference/server.md#server-render-compared-with-the-map) |

The column "Map Jr. GL / MapLibre GL JS" is the part of the items that MapLibre GL JS passes that this library also passes, and the text "N more" counts the items that this library passes and MapLibre GL JS does not. Where MapLibre GL JS has no figure, the list is measured against MapLibre GL JS already, and the column shows the share of all items. The scripts compute each figure; the style specification count follows `sdk-support` of the specification, with the exceptions that `test/conformance/spec.mjs` lists.

Map Jr. GL also reads 4 properties that MapLibre GL JS does not support: fill-extrusion-roof-shape, fill-extrusion-roof-direction, fill-extrusion-roof-color, fill-extrusion-roof-height.

MapLibre render tests, the same or near: 3 differ on purpose; MapLibre GL JS itself differs from the expected image in 3 tests where this library draws what the test means.

An expression test that expects a compile error passes when the development build gives the error of MapLibre GL JS. The production build does not check expressions.
<!-- compatibility:end -->

### Render tests

`pnpm test:render` runs each MapLibre render test with the entry `@map-jr/map-jr-gl/maplibre-compat` and gives the test
one status:

| Status | Meaning |
|---|---|
| `match` | 1% of the pixels or less are different from the expected image, and no solid area of 200 pixels or more is different. |
| `near` | At most 5% of the pixels are different, and the test is not a `match`. |
| `differ` | More than 5% of the pixels are different. |
| `error` | The test did not end in 8 seconds (20 seconds for a test with 3D terrain) plus the time of its own waits, or the test threw an error. A method of an operation that the map does not have is such an error. |
| `skipped` | The run cannot do the test, and does not draw it. The test has the operation `pauseTiles`, or it compares a part of the canvas only (`reportWidth` or `reportHeight`), or its `setStyle` loads a style with tiles of the package `@mapbox/mvt-fixtures` and the run could not download that package. |

A test can script the map: `metadata.test.operations` of its style is a list of operations, and each operation is the
name of a method of the map with its arguments, or one of the words in the table below. The run applies them after the
first `idle` event, in the order and with the arguments of the test harness of MapLibre GL JS (`applyOperations` in
`test/integration/render/render.test.ts` of the checkout in `.cache/maplibre-gl-js`). It then lets the map draw two
frames, draws one more frame, and reads the pixels of that frame with `gl.readPixels` in its `render` event (#3130).
MapLibre's harness also reads with `gl.readPixels`, but it reads once after the operations, from a canvas with
`preserveDrawingBuffer`. This library does not take that option, and the browser can clear the drawing buffer once a
frame is shown, so the run reads in the `render` event, which comes in the same task as the frame.

| Operation | What the run does |
|---|---|
| `wait` | Waits for a `render` event until `map.loaded()` is true. |
| `wait` with a number | Waits that number of milliseconds, and then calls `map._render()`. |
| `idle` | Waits for the next `idle` event. The wait also ends when the map fired `idle` after the last change, or when the map is loaded and does not move after two frames. |
| `sleep` with a number | Waits that number of milliseconds. |
| `addImage` | Loads the image from the assets of the tests and calls `map.addImage` with it. |
| `setStyle` | Calls `map.setStyle` with the style and `{localIdeographFontFamily: false}`. A style that is an object gets the fonts of the run (`font-faces`). |
| Another name | Calls the method of the map that has this name. |

A test with `metadata.test.pixelRatio` runs in a page that has this device pixel ratio, and the map gets the option
`pixelRatio`. The run compares at the size of the expected image, which is the size of the test times the pixel ratio. A
test with `metadata.test.antialias` gets that value in `canvasContextAttributes.antialias`.

The run measures the pixels in three ways (`test/conformance/render-compare.mjs`):

| Measure | How it counts |
|---|---|
| The status | The image and the expected image lie on white, and each pixel whose color differs noticeably counts (the color distance of pixelmatch at 0.1285). The share of those pixels gives `match`, `near` or `differ`. |
| The solid area | Of the pixels that differ for the status, the run keeps those whose eight neighbors differ too, and counts the largest connected group of them. A feature that is drawn one pixel off differs along its edges and leaves almost none, and a missing symbol leaves about its area. A test with a solid area of 200 pixels or more is not a `match`, even when 1% of the pixels or less differ (#3530). |
| MapLibre's criterion | pixelmatch 8 compares the colors with their alpha at the test's `threshold` (0.1285 by default) and does not count anti-aliased pixels. The test passes when the share of pixels that it counts is at most the test's `allowed` (0.00025 by default), as in MapLibre's harness. |

The run prints the count of the tests that pass by MapLibre's criterion in a line that starts with
`By MapLibre's criterion`. With `--list`, each line also has the share by MapLibre's criterion, and the size of the
solid area when it is 200 pixels or more. A run with `--maplibre` draws the same tests with MapLibre GL JS (the version
in `node_modules`, 6.23) in the same harness. The tests come from the same checkout (MapLibre GL JS 6.23.1, the commit
`45983853` of `maplibre-checkout.mjs`). It runs with the map options of MapLibre's harness and the glyph files of the
tests, and prints its count by the same criterion. That run does not compare with `render-tests.json` and does not write
it.

The run prints the count of the skipped tests for each reason in a line that starts with `Skipped, by reason:`.

The first line that the run prints has the totals. Its count for "match or are near" includes the tests that match, so
it is the number of tests where 5% of the pixels or less are different. Each of the two counts has its percent of the
tests that ran, with one decimal place.

The run compares the status of each test with its line in `test/conformance/render-tests.json` (#1915). It prints a line
that starts with `WORSE:` for a test that is worse than its line (match to near or differ, near to differ, any status to
error or skipped) and fails. It prints a line that starts with `BETTER:` for a test that is better than its line. A run
without `--filter` and `--limit` also fails when fewer tests match than the file has lines `match`; that count is the
floor of the render job of CI. A test that the file does not have is printed and does not fail the run.

Only a run with `--write` writes `render-tests.json`, and only on the Chromium that Playwright pins. A run with
`--filter` and `--write` writes the lines of the tests of that run and leaves the others. A line is the status that the
render job of CI gives; a run on another machine can differ for a test near a limit. `--write` does not write a line
that is worse than the committed one unless `--lower=<id,id>` names that test. A pull request that commits a worse line
lowers the floor of the render job, so it stays open for the owner and says why the test is worse. The one exception, a
line from `near` to `differ` that moves by at most 0.5 points, is in "Branches, pull requests and merging" of
`CLAUDE.md`. The totals are not committed, so two pull requests that move different tests do not conflict in them.

| File | Content |
|---|---|
| `render-tests.json` | The status of each test, sorted by id and without percentages, one line for each test. Its diff shows the tests that changed. `pnpm status` computes the totals from it and from the labels: the row "the same" of the table in the README is the count of `match`, the row "the same or near" counts `match` and `near`, and the total is the count of the tests that ran. `docs/status.json` has the other counts (`renderTests`). |
| `render-pass.json` | Whether each test passes by MapLibre's criterion (`pass`, `fail`, `error` or `skipped`), in the column `map-jr-gl` for this library and `maplibre-gl` for MapLibre GL JS. Only a full run with `--write` on the Chromium that Playwright pins writes it, and it writes the column of the library that ran. No check reads it, and `pnpm status` does not count it. |

Each run also prints a line that starts with `CHANGED:` for a test whose status is not the status in
`render-tests.json`. Before it counts, the run runs each such test again alone when at most 50 tests changed, because
four tests at once load the machine and a test near a limit can move under that load only. The second result counts, and
the run prints a line that starts with `AGAIN:` when it differs from the first. When more than 50 tests changed, none
runs again, so that a change of many tests is not hidden. A test that is close to a limit can also have another status
on another machine, because the fonts and the software renderer are not the same on each system (#1036). The render job
installs Noto Sans Khmer from the Ubuntu package `fonts-noto-core`, as the CI of MapLibre GL JS does, because the
browser draws Khmer text with a system font. A machine without a Khmer font draws `regressions/mapbox-gl-native#11729`
unshaped (#1816). Commit the lines from the render job of CI, or from a run where each test of a `CHANGED:` line that
the change cannot reach was run alone at `main` and gave the same status.

The six `real-world/*` tests draw the tiles of the package `@mapbox/mvt-fixtures`, which MapLibre's harness serves on
port 2901. The run downloads version 4.0.0 of the package once from the npm registry into `.cache/mvt-fixtures-4.0.0`
(32 MB, `test/conformance/mvt-fixtures.mjs`) and checks its integrity. The package is not a dependency, and its tiles,
which hold OpenStreetMap data under the ODbL 1.0, are not committed. When the download fails, the six tests are skipped
with the reason `@mapbox/mvt-fixtures`.

The folder `test/conformance/render-expectations/` gives labels to tests that differ by a decision. It has one JSON file
for each label, named after the label (`globe.json`), so that a pull request that adds a label adds a file and does not
conflict with another one (#1862). A file has these fields:

| Field | Value |
|---|---|
| `tests` or `pattern` | An array of test ids (`["sky/fog-color"]`), or a regular expression for ids (`^sky/`). Give one of the two. |
| `label` | A short name. Each label has one file. |
| `decision` | `wontfix` for a difference that the owner decided to keep, or `later` for a feature that is not decided or not done yet. Only the owner decides that a label is `wontfix`. |
| `reason` | One or two sentences that say why. |
| `issue` | Optional. The number of the issue that has the work. |
| `fallback` | Optional. `true` for a wide label (`globe`) that a test gets only when no other label fits it. |

A test gets the label of the file that fits it. When two files that are not fallbacks fit one test, or two fallbacks do,
the run prints a line that starts with `OVERLAP:`, and the unit tests fail: narrow one of the two, or mark the wider one
`"fallback": true`. A file with a mistake (a misspelled decision, a label that another file has) stops the run with a
message that names the file. The run prints, for each label, how many of its tests differ, and the first line says how
many of the tests that differ are `wontfix` and how many are `later`. The run prints a line that starts with `STALE:`
for a test that has a `wontfix` label and matches: remove that test from its file. It prints a line that starts with
`UNUSED:` for a label that fits no test. A label does not change the status of a test.

### The server render against the map

`pnpm test:render-server` (`test/conformance/render-server.mjs`) checks that the first view of the server render looks
like the map that replaces it (#3301). It draws each fixture of the render tests twice in Chromium, at the size, the
camera and the pixel ratio of the fixture:

- the SVG of `renderToSVG` of `dist/server.js` with `inlineImages: true` (the raster tiles and icons are embedded in the
  SVG), which runs in Node and loads the style, the tiles and the sprite from the server of the render tests
  (`test/conformance/render-fixtures.mjs`, which `render.mjs` uses too);
- the map of the entry `@map-jr/map-jr-gl` (`createMap` of `dist/map-jr-gl.js`) with the same style, until `idle`.

Both get the fonts of the render tests. Chromium gets a fontconfig configuration of its own (`FONTCONFIG_FILE`, written
into `.cache/render-server-fonts`) whose only system fonts are the Latin part of Noto Sans Devanagari from the
`@fontsource` package of the render tests and 56 slices of Noto Sans for Arabic, Simplified Chinese (with kana),
Japanese (vertical forms) and Korean (`test/conformance/script-fonts.mjs`, 1.9 MB, from the version 5.3.0 of the
`@fontsource` packages, each file checked against a SHA-256 and cached in `.cache/render-server-fonts/woff`), so that
text does not fall back to the fonts of the machine and the scores are the same on each Linux machine. A character that
the web fonts and these fonts do not have is drawn as the missing glyph. Chromium loads no web font when fontconfig has
no TrueType or OpenType font, so the run converts the WOFF file of the package to TrueType. On macOS and Windows the
configuration has no effect. The score of a fixture is the percent of pixels whose color differs noticeably between the
two screenshots, by the measure of the status of the render tests (`shareDifferent` of `render-compare.mjs`). It does
not compare with the expected images of MapLibre GL JS. A fixture whose server render or map fails has the score
`error`. The run needs `pnpm build` and the checkout of the render tests, which the first run of either script
downloads. It takes about 3.5 minutes for the 982 fixtures that it draws.

The run leaves out two kinds of fixtures, and prints the count for each reason in a line that starts with
`Left out, by reason:`. `test/conformance/render-server-rules.mjs` has both lists:

| List | What it leaves out |
|---|---|
| `notDrawn` | A fixture with a feature of the table "What the server renderer does not draw" of `docs/reference/server.md`. Each rule has the text of the first cell of its row. The run and a unit test stop when a rule names a row that the table does not have, or when a row has no rule and is not in `unruled`. |
| `notFirstView` | A fixture with operations, a debug view (`debug`, `collisionDebug`, `showOverdrawInspector`, `showPadding`), a canvas of the harness (`addFakeCanvas`) or `reportWidth`. |

`test/conformance/render-server.json` has one score for each fixture, sorted by id. The run prints a line that starts
with `WORSE:` and fails when a score is more than 0.5 points above its line, or when a fixture that has a number errors.
It prints `BETTER:` for a score that is more than 0.5 points below its line, `NEW:` for a fixture that the file does not
have, and `ERROR:` for each fixture that errors. In pairs of full runs on one machine, a score moved by at most 0.3
points, in at most one fixture of a run.

| Option | What it does |
|---|---|
| `--filter=<regex>` | Draws only the fixtures whose id matches. |
| `--list` | Prints the score of each fixture of the run, the worst first, with the first error of the map. |
| `--save=<dir>` | Writes `server.png` and `map.png` of each fixture into `<dir>/<id>/`. |
| `--write` | Writes the scores of the run into `render-server.json`, only on the Chromium that Playwright pins. A score within 0.5 points of its line keeps the line. With `--filter` it writes the lines of those fixtures and keeps the others; without it, it also removes the lines of fixtures that the run does not draw. |
| `--lower=<id,id>` | Lets `--write` write a score that is worse than its line. A pull request that does so lowers the floor and needs the owner. |

To update the floor after a change that brings the server render closer to the map, run the fixtures that the change
moves with `--filter=<regex> --write` and commit `render-server.json`. The job `render` of CI runs the suite after the
render tests with `--list`, so the score of each fixture on CI is in its log. A score that differs between this machine
and CI by more than 0.5 points takes its line from the log of CI.

## The docs site

The docs site is the Nuxt application in the `website` folder (Nuxt UI and Nuxt Content). It shows the markdown of
`docs/` as it is, and the workflow `.github/workflows/site.yml` publishes it at `https://map-jr.org/`.

The site has its own `package.json` and lockfile, and it uses the library of the repository (`link:..`). Build the
library before you start the site:

```sh
pnpm install && pnpm build            # in the root: the site imports dist/
cd website
pnpm install
pnpm dev                              # the development server, http://localhost:3000/
pnpm generate                         # the static site, in website/.output/public
pnpm serve                            # a plain static server for that output, http://localhost:4173/
pnpm check                            # checks that output in Chromium (once: pnpm exec playwright install chromium)
```

`pnpm check` opens a docs page, uses the navigation, the search and the color mode, loads the pages at the width of a
phone (390 px), and waits until the map of the home page is idle. `--no-map` leaves the map out, as the workflow does,
because the map needs the style and the tiles of other hosts. `--only=/play,/ssr` runs only the groups of checks that
open one of these pages (a full run takes longer than the limit of one command of an agent worker); a path that no group
opens stops the run with the list of the paths there are. `--screenshots=<path>` also saves pictures of the home page
and of one docs page. It also edits and runs the code of an example page and of `/play`, in the browsers that
`--browsers=chromium,firefox,webkit` names (Chromium by default; the workflow uses Chromium). Run it with all three
after a change of the map frames or of the editor.

The maps of the example pages and of `/play` run code that the reader can change:

- `website/app/components/MapFrame.vue` runs the code in an iframe that loads the frame page of `website/sandbox/` from
  another host, `https://sandbox.map-jr.org` (`website/app/utils/sandbox.ts`). The page of the site sends the document
  of the frame (`website/app/utils/map-frame.ts`) to the frame page with `postMessage`, so the frame page is the same
  for every version of the site, and the previews of pull requests use it too. The iframe has the sandbox
  `allow-scripts allow-same-origin`, so the code runs at the origin of the frame host: it is not opaque, as geolocation
  in WebKit needs (#4459), and the code cannot reach the page, the storage or the cookies of the site. `pnpm dev` and
  `website/scripts/serve.mjs` serve the frame page at `http://127.0.0.1:<port of the site + 1>/`. An import map gives
  the code the development build of the library of this commit, which `website/build/library.ts` copies to `/lib/`.
  `website/public/_headers` gives those files the CORS header that the frame origin needs.
- `website/app/components/content/LiveExample.vue` shows the map of the code of an example above the code.
  `website/build/markdown.ts` makes it from the marks `example:<id>:start` and `example:<id>:end` of an example page. An
  example whose only form is a Nuxt page with `<MapJrImage>` (`static-image`) has
  `website/app/components/ImageExample.vue` (it renders `examples/static-image.nuxt.vue` itself) in the box in place of
  a frame: `nuxt generate` renders the image through the module for Nuxt (`@takumi-rs/core` is a dependency of the site
  for this) and writes it under `/_map-jr/`. The box has no button "Edit" then. A new example of this kind is listed in
  `imageExamples` of `LiveExample.vue` and has its file in the glob of `ImageExample.vue`.
- `website/app/components/CodeEditor.vue` is the editor (CodeMirror 6). The pages load it as `<LazyCodeEditor>`, so that
  its code is a file of its own that a page loads only when the editor shows.

The home page is `website/app/pages/index.vue` with the components of `website/app/components/home/`:

- It has one live map (`HomeMap.vue`) and a panel beside it (`HomeDemo.vue`). The panel is a list of sections (the style
  and its global state, the view, the stars, 3D terrain, buildings, markers, the click, the server render and the
  worker), and every control changes one value of one scene. `website/app/utils/home-scenes.ts` has the state of the
  scene, the props of the map that it gives, and its code. The camera moves only for a projection, a style on a globe or
  a place of "Fly to". A control that reads the map (the view, a picture) calls the map that `HomeMap.vue` exposes, and
  a click on the map shows a popup of `HomeMap.vue` with the features and the elevation at the point.
- The map has `cooperativeGestures` until the visitor uses a control of the panel. It has the control `styles()`, and a
  choice there sets the style of the panel. The server renderer does not draw that control yet (#4332), so the first
  paint has the navigation where the map later has the button of the styles.
- `components/SegmentedControl.vue` (the rounded toggles), `components/PlaceChips.vue` (the places of /ssr and of "Fly
  to") and `components/OptionCards.vue` (the cards of /ssr) are shared by the pages.
- `HomeCode.vue` draws the code of the page with the colors of the code blocks of the docs
  (`website/app/utils/highlight.ts`).
- The section "Server render" of the panel shows `HomeServerRender.vue`: the SVG of `renderToSVG` for the scene of the
  panel, as an `<img>`. It loads the server renderer with `import()`, and `website/nuxt.config.ts` leaves that file out
  of the prefetch of the site, so the page loads it only when a visitor uses the switch. It keeps the two renders of the
  current scene (with and without the settings of the style for the server) in a cache.
- The first paint of the map is a file of the repository that `pnpm first-paint` writes. Run it again when the first
  view of `home-scenes.ts` changes.
- `HomeStyles.vue` shows pictures of a style in the light and the dark scheme. They are SVG files of the server renderer
  in `website/public/home/`, which `pnpm style-previews` writes. Run it again when the styles change.
- `StyleDemo.vue` is the demo of `/styles`. Its cards show images in `website/public/style-images/`, which
  `pnpm style-cards` writes. Run it again when a style changes its look. The demo and the panel of the home page share
  `StyleSettings.vue`.
- The sections below the map share one scale of text: the Tailwind utilities `home-title`, `home-lead`, `home-heading`,
  `home-text`, `home-note` and `home-card` of `website/app/assets/css/main.css`. The constant `gap` of `index.vue` is
  the space between the sections. A new section uses them and sets no size of its own, and `website/scripts/check.mjs`
  checks the sizes and the widths at 375, 768 and 1440 px.
- `HomeCopyPrompt.vue` is the button "Copy prompt" of the migration prompt, which the compat section and the install
  block show. It and the copy of the install command use `useCopy()` of `website/app/composables/useCopy.ts`.
- The page measures nothing. Each figure of the cards comes from `docs/status.json` through `site.home` of the app
  config (`website/nuxt.config.ts`), so `pnpm status` changes the figures of the page.

`/raw/<page>.md` is the file of a page. `/raw/<page>.<variant>.md` has the code of one variant only
(`website/build/raw.ts`), for agents. `nuxt dev` does not serve the files of the variants.

Which files are pages:

- `docs/nav.yml` names the sections of the navigation and their order. A section with a `folder` (`guide`, `examples`,
  `reference`, `migrate`) shows each markdown file of that folder, and `docs/guide/markers.md` has the address
  `/guide/markers`. A section without a folder shows only the files that it lists. The section "Examples" (`examples`)
  has `groups`, and each page of that folder is in one group.
- A file of `docs/` that no section reaches is not on the site. This file, `style-guide.md` and `agents/` are for people
  who work on the library: do not add them to `docs/nav.yml`.
- The title of a page is its first heading. The site draws it in the header of the page.
- A relative link to another page (`[the main API](reference/events.md)`) becomes the address of that page. A relative
  link to a file that the site does not show becomes a link to the file on GitHub. The build warns about a relative link
  that names no file. `website/build/markdown.ts` does this.

Where the design is:

- `website/app/assets/css/main.css` has the design tokens: the color scales `paper` (the neutral color) and `survey`
  (the primary color), the fonts, the values of the semantic colors of Nuxt UI for the light and the dark mode with
  their contrast, and the classes for the contour lines and the contents list.
- `website/app/app.config.ts` gives the scales to Nuxt UI and sets the classes of its components.
- The body text uses the fonts of the system. The two web fonts, Besley for the headings and IBM Plex Mono for the code,
  are in `fonts` of `website/nuxt.config.ts`. The page hides their text until the file arrives, for at most 3 s
  (`font-display: block`). Their fallback faces in `main.css` each have a `size-adjust` measured against the web font,
  so the text does not move when the web font arrives. When a font, a weight or the text of the pages changes much,
  measure the faces again as the comment above them says. `pnpm check` holds the font files back for 1 s and 3.5 s and
  fails when the first view moves or the height of the page changes (#3864, #3875).
- A component uses the semantic classes of Nuxt UI (`text-muted`, `bg-elevated`, `text-primary`), and not a shade of a
  scale.
- `pnpm contours` draws `website/public/contours.svg` again (`website/scripts/contours.mjs`). Commit the result.

Nuxt Content keeps the parsed pages in `website/.data/content`, and parses a file again only when the file changes.
After a change of `website/build/markdown.ts` or of the hook `content:file:afterParse` in `website/nuxt.config.ts`,
delete that folder, or the pages keep the old result.

The workflow builds the library and the site for each pull request that changes `website/`, `docs/`, `examples/`, the
root `package.json` or the workflow, runs `pnpm check --no-map`, and keeps the output as the artifact `site`. On `main`
it then runs `wrangler deploy` with `website/wrangler.jsonc`, which publishes the output as static assets of the
Cloudflare Worker `map-jr-site` with the custom domain `map-jr.org`. Before that it runs `wrangler deploy` with
`website/sandbox/wrangler.jsonc`, which publishes the frame page of the map frames as the Worker `map-jr-sandbox` with
the custom domain `sandbox.map-jr.org`. The deploy needs the repository secrets `CLOUDFLARE_API_TOKEN` (a token with the
permission "Edit Cloudflare Workers") and `CLOUDFLARE_ACCOUNT_ID`, and the zone `map-jr.org` in that account. Without
the secrets, the step writes a notice and the job passes.

## Source files

Each file at the root of `src/` is an entry that `package.json` exports. The other files are in nine folders by the part
of the library that they belong to (#104):

| Folder | Content |
|---|---|
| `src/page/` | The map on the page: the main API, the core map class, the workers and the requests of the page |
| `src/controls/` | The controls and their style sheets |
| `src/compat/` | What only the compat entry needs |
| `src/engine/` | The work for each frame and the WebGL2 renderer, and the parts of the worker that load on demand |
| `src/tiles/` | The tile data: fetch, decode, build and query |
| `src/style/` | The style, the expressions and the images of a style |
| `src/labels/` | Text, the glyph atlas and the placement of labels |
| `src/geo/` | The camera, the projections and the globe |
| `src/server/` | The server renderer |

| File | Content |
|---|---|
| `src/index.ts` | The main entry `@map-jr/map-jr-gl`: `createMap`, a map from one description, and its state store |
| `src/maplibre-compat.ts` | The entry `@map-jr/map-jr-gl/maplibre-compat`: the map with the API of MapLibre GL JS, and the functions of the module |
| `src/vue.ts` | The adapter for Vue (`@map-jr/map-jr-gl/vue`) |
| `src/react.ts` | The adapter for React (`@map-jr/map-jr-gl/react`) |
| `src/svelte.ts` | The adapter for Svelte (`@map-jr/map-jr-gl/svelte`) |
| `src/element.ts` | The custom element `<map-jr>` (`@map-jr/map-jr-gl/element`) |
| `src/nuxt.ts` | The module for Nuxt (`@map-jr/map-jr-gl/nuxt`) |
| `src/control-specs.ts` | The controls of the main API (`@map-jr/map-jr-gl/controls`) |
| `src/standalone.ts` | The main API and its controls in one file, with the worker inside (`@map-jr/map-jr-gl/standalone`) |
| `src/server.ts` | The server functions (`@map-jr/map-jr-gl/server`) |
| `src/worker.ts` | The worker file, and what the parts that load on demand take from it |
| `src/page/host.ts` | The main API: a map from one description (`MapDescription`), changed by `update` |
| `src/page/host-map.ts` | What only the main API asks of its map: animations, live markers, the features under a press |
| `src/page/vue-host.ts` | What the adapter for Vue loads with `import()`, so that the main entry loads no helper of the bundler up front |
| `src/page/store.ts` | The state store, a value that code can read and watch |
| `src/page/map.ts` | The core map class, which the two entries use. It sends commands to the engine. |
| `src/page/map-events.ts` | The events of `listen` that the Vue component and `<map-jr>` pass on |
| `src/page/overlays.ts` | `Marker` and `Popup`, overlays of HTML |
| `src/page/loader.ts` | How the library finds and starts its workers |
| `src/page/mistakes.ts` | The checks for common mistakes of the main API, in the development build only |
| `src/page/maplibre-members.ts` | The public members of the classes of MapLibre GL JS, which `build.mjs` writes |
| `src/page/points.ts` | `points`: a GeoJSON `FeatureCollection` of points from records of the application |
| `src/page/unset.ts` | A description after `unset` |
| `src/page/protocols.ts` | The custom protocols of `addProtocol` |
| `src/page/evented.ts` | The event methods of `Marker`, `Popup` and `GeolocateControl` |
| `src/page/hash.ts` | The camera in the hash of the URL, which loads on demand |
| `src/page/video.ts` | The page side of video and canvas sources, which loads on demand |
| `src/page/element-attributes.ts` | The attributes of `<map-jr>`, which the server entry also writes |
| `src/page/crs-page.ts` | The page side of the projections of `addProjection`, which loads on demand |
| `src/page/projection-stubs.ts` | `addProjection`, `removeProjection` and `importScriptInWorkers` as small functions that record their input |
| `src/page/trusted.ts` | The Trusted Types policy of the library (#2763) |
| `src/controls/controls.ts` | The controls that the map adds itself, and the style sheets of the controls |
| `src/controls/controls-more.ts` | The controls that an application adds, which load on demand |
| `src/controls/styles-control.ts` | The control that picks the style, which loads on demand |
| `src/controls/color-scheme-control.ts` | The control for the color scheme, which loads on demand |
| `src/controls/cooperative-gestures.ts` | The option `cooperativeGestures` of the compat entry |
| `src/controls/geolocate-track.ts` | `trackUserLocation` of `GeolocateControl`, which loads on demand |
| `src/controls/glass-css.ts` | The look of the controls of the main API, in a module of its own so that the compat entry does not contain it |
| `src/compat/compat-map.ts` | The map of the compat entry: the core map with the rest of the API of MapLibre GL JS |
| `src/compat/compat-types.ts` | The types under the names of MapLibre GL JS |
| `src/compat/compat-style-images.ts` | The images in `metadata['map-jr:images']` of a style for the compat entry, which load on demand |
| `src/compat/custom-layers.ts` | The layers of the type `custom` and the images that draw themselves with WebGL |
| `src/compat/sync-query.ts` | The GeoJSON queries of the compat entry on the page, without a worker. They use `src/tiles/query.ts` alone. |
| `src/compat/tile-mesh.ts` | The options of `createTileMesh` |
| `src/compat/gpu-error.ts` | The error that a map reports when it cannot start |
| `src/engine/engine.ts` | The work for each frame: camera, tiles, labels. It does not use the DOM, so it can run in a worker. |
| `src/engine/engine-entry.ts` | What a map needs to render on the thread of the page, in a chunk of its own |
| `src/engine/engine-query.ts` | The queries of features in the engine, which load on demand as the part `query` (#2342). Its functions run as methods of the engine. |
| `src/engine/gl.ts` | The WebGL2 renderer |
| `src/engine/gl-names.ts` | Names that the renderer and the files that load on demand share |
| `src/engine/terrain.ts` | 3D terrain, which loads on demand with `src/engine/dem.ts` as the part `dem` (#1849). Its functions run as methods of the engine and the renderer. |
| `src/engine/dem.ts` | The part `dem`: the contour lines and 3D terrain |
| `src/engine/layers-more.ts` | The shaders and the drawing code of the layer types `heatmap`, `hillshade` and `color-relief`, which load on demand as the part `layers` (#2215). Its functions run as methods of the renderer. |
| `src/engine/parts.ts` | The parts of the worker that load on demand (#79) |
| `src/engine/rules.ts` | Which changes of a style need new tiles |
| `src/engine/atlas-space.ts` | The places in the texture of images that are added at run time |
| `src/tiles/tile.ts` | The geometry of a tile for any renderer |
| `src/tiles/tiles.ts` | The building and the loading of tiles |
| `src/tiles/tile-fetch.ts` | The fetch of a tile, with its expiry |
| `src/tiles/mvt.ts` | The decoder of Mapbox Vector Tiles |
| `src/tiles/mlt.ts` | MapLibre Tiles (MLT), a part of the worker that loads on demand |
| `src/tiles/geojson.ts` | GeoJSON as a tile source |
| `src/tiles/pmtiles.ts` | PMTiles archives |
| `src/tiles/pmtiles-info.ts` | The function of the PMTiles reader that the style resolver uses, which loads on demand |
| `src/tiles/contour.ts` | Contour lines from elevation tiles |
| `src/tiles/elevation.ts` | The elevation of a `raster-dem` source |
| `src/tiles/exact-pixels.ts` | The exact pixels of an image, without the noise that some browsers add; the page loads it on demand for the images of `addImage` |
| `src/tiles/distorted.ts` | The check whether the 2D canvas of the browser adds noise to the pixels that it returns |
| `src/tiles/subdivide.ts` | The cut of tile geometry for the globe, a part of the worker that loads on demand |
| `src/tiles/query.ts` | The queries of the tiles, which load on demand as the part `query` (#2342) |
| `src/tiles/requests.ts` | `transformRequest`, custom protocols and the timeout of requests |
| `src/tiles/value-index.ts` | The features of a source layer by the values of a property that a filter names |
| `src/style/style.ts` | The style: its layer types and properties |
| `src/style/expr.ts` | The expressions |
| `src/style/expr-check.ts` | The type check of an expression, in the development build only |
| `src/style/resolve.ts` | A style made ready for the engine on the page |
| `src/style/within.ts` | The expressions `within` and `distance`, a part of the worker that loads on demand |
| `src/style/markers.ts` | SVG templates, and a pair of styles `{light, dark}` |
| `src/style/described.ts` | The fields `data`, `sources` and `layers` of the description in a style (the main entry and the server renderer) |
| `src/style/color-names.ts` | The CSS color names |
| `src/style/style-images.ts` | The images in `metadata['map-jr:images']` of a style (#495) |
| `src/style/style-spec-values.ts` | The values of the style specification for the development build, which `scripts/style-spec-values.mjs` writes |
| `src/style/style-types.ts` | The TypeScript types of the layers and the names of the operators, which `scripts/style-types.mjs` writes |
| `src/labels/text.ts` | Text shaping and the glyph atlas |
| `src/labels/placement.ts` | The placement of labels |
| `src/labels/collision.ts` | The boxes and circles of placed labels in a grid |
| `src/geo/geo.ts` | Camera and projection calculations |
| `src/geo/engine-transform.ts` | The camera of the engine (`EngineTransform`): the methods of `Transform` that the page does not call, so that the page script does not contain them (#4424) |
| `src/geo/globe.ts` | The globe projection and its GLSL (`GLOBE_GLSL`, `HALO`), which load on demand as the part `globe` |
| `src/geo/crs.ts` | The projection of a coordinate reference system of `addProjection` |
| `src/geo/lnglat.ts` | `LngLat` and `LngLatBounds` |
| `src/geo/reproject.ts` | The flat projections that the map draws from Mercator tiles |
| `src/geo/projection-handler.ts` | The part `crs` of the tile workers |
| `src/geo/flat-of.ts` | The flat projection of a projection of `addProjection` without a tile grid |
| `src/server/svg.ts` | The SVG renderer |
| `src/server/webp.ts` | PNG and WebP decoders for the server |
| `src/server/server-controls.ts` | The controls of the first view from the server |

The shaders of `src/engine/gl.ts`, `src/engine/terrain.ts`, `src/engine/layers-more.ts` and `src/geo/globe.ts` get the
same short names (`SHADER_FILES` in `scripts/private-names.mjs`).

The build and the scripts find a file of `src/` by its file name, in `src/` or in a subfolder of it
(`scripts/src-files.mjs`, #104). Two files of `src/` must not have the same file name: the build names a chunk by the
file name, and the scripts stop when two files share one.

The build gives short names to private class members (`scripts/private-names.mjs`), because the minifier does not
shorten property names. Declare a member `private` and use it as `this.name` to get a short name in the built files. Run
`node scripts/private-names.mjs` to see the names that the build shortens. A name is kept when a class has a public
member with it, or when code can read it in another way than `this.name`: through `any` (`(map as any).name`), as a string
(`'name' in map`, `this[key]`) or as a field of a type in a cast. The comment of `uses` has the list. The type checker of
TypeScript adds the reads that only the types show (`readByType`, #5966): a property of a value of the type `any`, such as
`list.map(m => m.name)` over `any[]`, a property that a cast to a named type or `Object.assign()` reaches. Such a read
keeps the long name in each class, also when the value is another object, so give a value its type where you can.
`test/unit/private-names.test.ts` checks the types of `src/` after the renaming, which finds each read with a type.

Some members cannot be private, because other files use them (`tr.worldSize`). The list `INTERNAL` in the script has
such names, and the build shortens them too. Add a name to the list only when the class is not part of the API, and no
browser object has a property with that name. The build fails if the name is also a key of an object literal, a field of
a type, a string, or a member that `src/` reads from the WebGL context (`gl.depthRange`).

Three more steps of the build change text that a reader of a built file can meet (#2342). In `SPEC` of
`src/style/style.ts`, the name of a property loses the layer type at its start (`'-opacity'` in `fill`; in `symbol`, the
`text` of `text-`), and a loop after `SPEC` puts it back when the module loads (`scripts/spec-names.mjs`). Write each
name of `SPEC` in full; the build stops when it finds no name to shorten. The page scripts have the style sheets of the
controls (`CONTROL_CSS` and `LAST_CSS` of `src/controls/controls.ts`, `GLASS_CSS` of `src/controls/glass-css.ts`)
without their line breaks (`scripts/minify-css.mjs`), and `server.js` keeps them. In the shaders,
`layout(location=0) in` becomes `L(0)`, a macro that `HEAD` of `src/engine/gl.ts` defines
(`scripts/minify-shaders.mjs`).

The production files (the page scripts, their chunks, the worker and its parts) keep the code of each message and not
its text (`scripts/message-codes.mjs`, #2148): `[map-jr-gl] E1163 the request for the ${what} ${url} failed: ${reason}`
prints `[map-jr-gl] E1163 https://map-jr.org/e/1163 what="tile" url="https://example.com/1/2/3.pbf" reason="HTTP 404"`.
Each value has the name of its expression in the template (`this.url` is `url`, `MAX_RUNS` is `maxRuns`), and a string
prints in quotes. Where the expression gives no clear name (`name`, `v`, a longer expression), the build stops until the
list `valueNames` of the script names it. Users read these names in logs and on `docs/reference/messages.md`, so a
change that renames a variable of a message adds its old name to `valueNames`. The development build, the standalone
files and `server.js` keep the full texts. A check of a test that reads a message of a production file compares the code
and the values, not the text. Code of `src/` that tests a message tests its code (`isPartFailure` in
`src/engine/parts.ts`). A message whose code the source adds at run time needs an entry in the list `special` of the
script, and the build stops when an entry no longer matches `src/`. In a module that imports `src/tiles/requests.ts` and
in the worker file, the function `messageHead` of that file writes the code and the link, so the number of the code is
in the built file once.

The last step for the files that a map downloads up front (the page scripts of both entries with their chunks, and the
worker file) and for the engine for main-thread rendering is `scripts/compact.mjs` (#2861). The minifier makes the text
short, and this step makes more of the text repeat, which is what gzip and brotli compress. It changes only names and
the order of declarations:

- `chooseNames` gives each local variable the one-letter name with which the text around it most often has a copy
  elsewhere in the file. In the worker file, it also renames the private members that `private-names.mjs` has shortened,
  except the members that a part of the worker reads, and the names in the shaders (variables, functions, inputs,
  outputs and uniforms, with the JavaScript that sets the uniforms). Two programs can use the same letter for different
  things. A name that a shader or the JavaScript of a part of the worker uses stays.
- `refineNames` goes through the one-letter names again, one after the other. It takes another letter when an estimate
  of the compressed size, for gzip and for brotli together, says that the file gets smaller.
- `orderPieces` moves top-level functions and the methods of classes next to similar ones. A function that a variable
  holds stays before the first statement that can call it when the file loads.

The build checks the result of the step, and it stops when a check fails. For the new local names, it minifies the names
of the text before and after the step again, and the two results must be the same. For the new order, both texts must
have the same functions, methods and statements, and everything that cannot move must be in the same order. For the
shaders, `checkShaders` compares each program before and after, word by word. The build also stops at a shader that the
step cannot follow: the two shaders of a program have to be an array of two template strings, what a shader includes has
to be the text of another shader or a number (a name that the file imports counts as a number), and a shader has no `struct`. No check covers the new names of private
members, so the browser suites have to run on a build that has the step. An object with private members must not go from
the worker to the page with `postMessage`, because the page has other names for them: send an object with public fields.
The names at the top level of the worker file stay, because a script of `importScriptInWorkers` sees them.

The step takes about 50 seconds more on a machine with 10 cores. It runs on threads of its own, and it keeps its results
in `.cache/compact`, so a build does not repeat the work for a file that did not change. The files of the development
build, the standalone files, the parts of the worker and `server.js` do not have this step, but the development build
loads the same worker file as the production build. `COMPACT=0 node build.mjs` leaves the step out.

A small change of `src/` can change many of the names that the step chooses, so the size of a compacted file also moves
by up to about 400 bytes (gzip) in either direction, whatever the change adds. To measure what a change of less than
about 1 KB adds, build both commits with `COMPACT=0` and compare the output of `pnpm test:size`. The limits of
`pnpm test:size` are for the files that the package publishes, which have the step.

Each built file has a source map beside it (`dist/<file>.js.map`), and its last line names the map. A browser fetches a
source map only when its developer tools are open, and `pnpm test:size` does not count the maps. The map contains the
text of the files of `src/`. A plugin of the build that changes code must return a source map of its change (`withMap`
in `build.mjs`): `pnpm test:package` fails when a map points at the wrong lines.

The first line of each built file that `package.json` names is a comment with the name, the version and the license of
the package. The chunks that these files share do not have the comment, because each line counts against the size
budgets.

The build also replaces the helper that Vite puts around each `import()` (the plugin `noPreload` in `build.mjs`). The
helper loads CSS files and other chunks before the imported file. The library has no CSS files, so the built files call
`import()` directly. The same step gives short names to the uniforms, attributes and varyings in the shaders of
`src/engine/gl.ts`. Name them `u_...`, `a_...` and `v_...`, and use those names only for that. It also gives short names
to the local names in the shaders. Do not give a uniform a name without `u_`, and do not use the name of a local
variable of a shader in JavaScript.

The plugin `gl-constants` of `build.mjs` replaces each read of a WebGL constant such as `gl.TEXTURE_2D` with its number
(`scripts/gl-constants.mjs`). It changes only reads from a variable named `gl`. When `src/` reads a constant that the
table does not have, the build stops and names it: add its value from the WebGL specification.

The plugin `global-names` of `build.mjs` replaces each read of a member of `Math` and of `Array.isArray` in the worker
file and in `server.js` with a name that one module exports (`Math.floor` becomes `Math_floor`), so that the minifier
can shorten it (`scripts/global-names.mjs`). The part `globe` of the worker has the plugin too, and so do the chunks of
the page for the globe and for the engine (`chunk-globals`), which each declare their own names. The other files keep
`Math.floor`, because they read few such members. The build stops when a file of the worker reads `Math.floor` and also has the name
`Math_floor`, and when a file assigns to a member of `Math`. Do not give a variable a name that starts with `Math_` or
`Array_`.

The engine runs in a worker or on the page, and the plugin `engine-thread` of `build.mjs` leaves the code for the other
thread out of each built file. It replaces `typeof document` with its value, so put code of the engine that only one
thread runs behind `typeof document === 'undefined'` (a worker) or `typeof document !== 'undefined'` (the page), written
at the place of the check and not kept in a variable of a module.

The plugins `worker-export-names` of `build.mjs` give each export of `src/worker.ts` a short name of one or two letters,
which the worker file sets on `MapJrWorker` and each part of the worker reads (`scripts/worker-exports.mjs`, #4686). A
test that reads a module of the worker file from `MapJrWorker` takes the short name from `workerExportNames()` of that
script. `src/worker.ts` exports only in the form `export {name} from './file.ts'`, and a part imports each name from a
module of the worker file (`import {name} from`): the build stops at `import * as` or at `export {name} from` of such a
module in a part.

The plugin `server-browser-only` of `build.mjs` leaves out of `server.js` the methods of the classes that the map and
the server renderer share and that only the map calls, such as `project` of `Transform` and `query` of `TileBuilder`
(the list `serverDrops`), and the decoding of images by a browser in `src/tiles/exact-pixels.ts` (#2041). The minifier
keeps every method of a class, so these would otherwise be in the file. The build stops when `server.js` still reads a
method of the list: when the server renderer comes to call one, remove its name from `serverDrops`. The check sees
`x.name`, `x['name']` and a destructuring key `{name}`, and for a private method only `this.name`. It does not see a key
that is computed at run time, such as `x[key]`, so do not call these methods in that way.

## Other browsers and operating systems

The workflow `Browsers` (`.github/workflows/browsers.yml`) runs on each push that changes the code. It runs the
benchmark page and the behavior tests (`test/interact.mjs`, `test/host.mjs`, `test/vue.mjs`, `test/element.mjs`,
`test/react.mjs`) in Chromium, Firefox and WebKit on Linux, macOS and Windows. WebKit is the engine of Safari. The
benchmark (job `bench`, limit 40 minutes) and the behavior tests (job `tests`, limit 45 minutes) are separate jobs, so a
slow benchmark does not cancel the tests.

The same workflow has a job `safari`, which runs only when you start the workflow by hand. It runs the benchmark page in
Safari itself on macOS through `safaridriver` (`test/bench/webdriver.mjs`). Playwright's WebKit is another build of the
engine, and it does not behave as Safari in each case. The results say whether a worker has `OffscreenCanvas` and its
WebGL2 and 2D contexts, and which renderer the map took. Run it when a change touches the choice of the renderer, the
workers or the canvas, and after a new version of Safari.

In some runs Safari stops answering WebDriver, or ends the session, while the benchmark page runs (#3926). Each command
of `webdriver.mjs` then fails after 120 seconds (`WD_TIMEOUT_S`), and the benchmark ends with a failure. The file
`results/<name>-failed.txt`, the summary of the job and the field `stopped` of the JSON file name the status line of the
page at the last answer, which gives the scenario, the library and the run. The job starts Safari and `safaridriver`
again before its second benchmark, so that one stop does not fail both.

| Input of a start by hand | Effect |
|---|---|
| `safari` | The usual jobs and the job `safari`; the results of Safari go to `bench-results` with the others. |
| `safari_only` | Only the job `safari`, and the branch is not written. For trying a change of the job. The run has a concurrency group of its own, so a push to `main` does not cancel it and it does not cancel a push run. |
| `simulator` | The job `safari` also tries Safari of the iOS Simulator. On the hosted runner the session started in one run of two, and no run finished the benchmark (2026-11-12). |

Two things are known about these machines (2026-11-12). In Safari 27.2 on the macOS runner, the WebGL context of a
worker is lost directly after it is made, so the map with the worker renderer does not load there and those scenarios of
the benchmark fail; the same Safari draws in a worker on a Mac with a GPU. The system of the runner asks for less motion
(`prefers-reduced-motion`), so a camera animation that is not `essential` does not run. The machines have a virtual GPU,
and a simulator has the memory and the GPU of its host: these runs do not replace a measurement on a phone.

What Safari did in these places (from the comment of 2026-11-12 on
[issue 17](https://github.com/map-jr/map-jr-gl/issues/17), and later runs):

| Browser | Where | Seen |
|---|---|---|
| Safari 27.2, macOS 26.7.2 | Hosted GitHub runner with a virtual GPU, through `safaridriver` | A worker has `OffscreenCanvas` with a WebGL2 context and a 2D context. The map loads with the main-thread renderer. With the worker renderer, a worker draws one frame and then answers nothing, and its WebGL context is lost about 2.4 seconds later. A second worker does the same with no event (the debug record of run 43328734147). The map then goes to the main thread and loads: run 43334734769 (commit `ceb1b8c`, 2026-11-13) reports "worker: loaded, renderer main", and 21.9 seconds from load to idle on the benchmark page. Why the worker stops is not known ([issue 78](https://github.com/map-jr/map-jr-gl/issues/78)). Run 45021588591 (commit `e5191a5`, 2026-11-22) gives the same: the page that asks for the worker renderer reports "renderer main" and takes 8.3 seconds from load to idle, and the main-thread renderer takes 0.44 seconds. |
| Safari 27.2 | The owner's Mac with a GPU, by hand | The worker renderer works. No numbers were recorded. |
| Safari 26.5, iOS 26.5 | iOS Simulator (iPhone 17 Pro) on the hosted runner | The map loads with the worker renderer and with the main-thread renderer. The benchmark did not finish, so there are no numbers. |

The workflow writes the results to the branch `bench-results`. Read `README.md` on that branch:

```bash
git fetch origin bench-results && git show origin/bench-results:README.md
```

The workflow publishes the results first and then fails a job when a behavior test fails that is not in
`test/browsers-known-failures.txt` (`scripts/browsers-check.mjs`), when a run printed no result, or when a benchmark did
not finish. Each line of that file names the browser (with the system and the renderer where the check fails only there),
the start of the name of a check and an open issue. Remove a line when its check passes, and file the issue before you
add one.

The Linux and Windows machines have no GPU, so their frame rates are low. Compare the libraries on the same machine. The
macOS machines have a GPU.

## CI and merging

### The runners of the workflows

The workflows `CI`, `Browsers` and `Docs site` choose their runners by repository variables (Settings > Secrets and
variables > Actions > Variables). A variable that is unset keeps the GitHub-hosted runner, so the workflows run on
GitHub with no setup. `Release` stays on GitHub's runners (`ubuntu-latest`) because npm trusted publishing needs them.
The npm documentation (https://docs.npmjs.com/trusted-publishers) says: "Also ensure you're using GitHub-hosted runners,
GitLab.com shared runners, or CircleCI cloud, as self-hosted runners are not currently supported."

| Variable | Moves | Falls back to | Example value |
|---|---|---|---|
| `LINUX_RUNNER` | each job of `CI` and `Docs site`, the Linux rows of `Browsers`, and its job `publish` | `ubuntu-latest` | `nscloud-ubuntu-24.04-amd64-8x16` |
| `BROWSER_RUNNER` | the job `browser-interact-main` of `CI`, the longest job (about 12 minutes since the split of #3115) | `LINUX_RUNNER`, then `ubuntu-latest` | `nscloud-ubuntu-24.04-amd64-4x8` |
| `MACOS_RUNNER` | the macOS rows of `Browsers` and its job `safari` | `macos-latest` | `nscloud-macos-sequoia-arm64-6x14` |
| `WINDOWS_RUNNER` | the Windows rows of `Browsers` | `windows-latest` | `nscloud-windows-2022-amd64-4x8` |

A value can also be a label of a Namespace runner profile (`namespace-profile-<name>`). The names of the artifacts of
`Browsers` keep the GitHub labels (`results-macos-latest-webkit`) whatever the variable says. Delete a variable to move
its jobs back to GitHub. Namespace documents the labels at https://namespace.so/docs/solutions/github-actions and
https://namespace.so/docs/reference/github-actions/runner-configuration.md.

Every change goes through a pull request. The workflow `CI` (`.github/workflows/ci.yml`) must pass before a merge:

| Job | What it runs |
|---|---|
| `checks` | `pnpm build` (type check, build, type declarations), `pnpm test:package` (the tarball: `publint`, `arethetypeswrong`, each file that `package.json` names, the source maps, and an application that builds against it), and `pnpm test` (unit tests, expression and API floors, size budgets, examples, consistency of code and documentation) |
| `browser` | Passes when the five browser jobs below passed, or when all were skipped (always, on a pull request). This is the name of the required check. |
| `browser-interact-main` | In Chromium: `test/interact.mjs` with `RENDERER=main`, without the slow areas of the next row (timeout 55 minutes) |
| `browser-interact-main-slow` | In Chromium: `test/interact.mjs` with `RENDERER=main` and `--area=compat-camera,camera-events,style-and-errors,label-queries,gestures` (timeout 32 minutes) |
| `browser-interact-worker` | In Chromium: `test/interact.mjs` with `RENDERER=worker` (timeout 60 minutes) |
| `browser-host-main` | In Chromium: `test/host.mjs` with `RENDERER=main` (timeout 109 minutes) |
| `browser-host-worker` | In Chromium: `test/host.mjs` with `RENDERER=worker`, `test/vue.mjs`, `test/react.mjs`, `test/loading.mjs` (timeout 53 minutes) |
| `render` | `pnpm test:render`: MapLibre's render tests against `test/conformance/render-tests.json`; it fails when a test is worse than its line or fewer tests match than the file has lines `match` |

The five browser jobs run at the same time, and each starts its own demo server. `test/interact.mjs` and `test/host.mjs`
run the checks of both renderers in a loop. The variable `RENDERER` (`main` or `worker`) makes a suite run one of them:
`RENDERER=worker` runs only the checks in that loop for the worker renderer, and `RENDERER=main` runs the loop for the
main renderer and every check after it. Without the variable a suite runs everything, so `pnpm test:browser` is the same
as before. Another value fails the suite with a message. A suite that fails is run one more time, because the tiles come
from the live network. A test that fails two times fails the job.

### Jobs started by a label

A pull request does not run `render`, the browser jobs or Safari by itself. A label on the pull request starts one run
of such a job (the workflow `On demand`, `.github/workflows/on-demand.yml`, #4416, #4417):

| Label | Runs | Add it when the change touches |
|---|---|---|
| `run: render` | The job `render` of `CI`: `pnpm test:render` and `pnpm test:render-server` (9.5 minutes on 2026-12-12) | what a map draws, text, or `src/server/` |
| `run: safari` | The job `safari` of `Browsers` on the macOS runner, as a start by hand with `safari_only`; it does not write `bench-results` | the choice of the renderer, the workers or the canvas |
| `run: interact` | The jobs `browser-interact-main`, `browser-interact-main-slow` and `browser-interact-worker` of `CI` | a check of `test/interact.mjs`, or a fix of a check that fails in some runs |
| `run: host` | The jobs `browser-host-main` and `browser-host-worker` of `CI` | a check of `test/host.mjs`, `test/vue.mjs`, `test/react.mjs` or `test/loading.mjs` |
| `run: firefox` | The job `tests` of `Browsers` in Firefox on Linux, macOS and Windows, as a start by hand with `only_browser`; it does not write `bench-results` | a change that can behave differently in Firefox |
| `run: webkit` | The same in WebKit | a change that can behave differently in WebKit |

The workflow removes the label when it starts, so each time the label is added starts one run; add it again after a new
push. A label that is added again starts a run beside the earlier one, so three runs of a job take three additions,
each after the workflow has removed the label. A label adds nothing to the required checks: its checks are named
`run render / render`, `run safari / safari`, `run interact / browser-interact-main` and so on, and each run has a
concurrency group of its own, so it cancels no other run. They neither cancel `CI` nor stand in for `checks`, `browser`
or `render`. The jobs run on the merge of the pull request with `main`.
Only a branch of this repository runs them. Add a label with
`gh api repos/map-jr/map-jr-gl/issues/<number>/labels -f 'labels[]=run: render'`.

### Where a check of `test/interact.mjs` goes

`test/interact.mjs` runs the checks of the files of `test/interact/`, one file for each area (#1864). An area is a
function that gets a page of the demo (`/?renderer=<mode>`, with `window.map`) and the renderer, and the runner calls
the areas in the order of its list `areas` for each renderer, one after the other on the same page. The areas of the
list `after` (`pages-*.mjs`) run once after that, with `RENDERER=main` or without `RENDERER`, and their checks open
pages of their own. The shared setup is in `test/interact/setup.mjs`: the browser, the address of the demo server,
`check`, `skip`, `settle`, `idle` and `openDemo`.

An area that throws prints one `FAIL  [<mode>] the test run was completed (area <name>) <error>`, and the next area runs
on a new page of the demo. A check that hangs stops only its own area in the same way, because the watchdog closes the
pages after `CHECK_TIMEOUT` seconds (default 120). `node test/interact.mjs .cache/shots --area=globe,queries` runs only
the areas that it names, also through `node scripts/agents/suite.mjs test/interact.mjs .cache/shots --area=globe`. A run
with `--area` has no floor of results. A run that fails ends with the line `AREAS-FAILED: <areas>` (the areas that
printed a FAIL, or `all` when a failure belongs to no area, such as the floor). The second run of the CI job (#3053)
runs only those areas; with `all`, or with no such line (a crash), it runs the whole suite again.

On a loaded runner, the watch of a map can move a slow but working engine worker to the main thread (E798, #4549), and
each later map of that page then starts on the main thread until the moved worker answers, within 10 seconds (#4196,
#4931). In `test/interact.mjs` and `test/host.mjs`, a check named `[worker]` during which such a move came fails, and
its detail names the move (`test/worker-moves.mjs`). A check that moves a map on purpose on a page of its own calls
`moves.expect(page)`. In `test/interact.mjs`, the next area then runs on a new page. The area `raster` runs each block
of its checks in the worker renderer through `fresh` (`freshRuns` in `test/worker-moves.mjs`, #3612): a block in which a
map moved runs again, with three runs at most in all, and the next run and the later blocks of the area use a new page
of the demo (#4679).

A new check goes into the file of its feature, next to the checks of the same feature. An area does not depend on what
another area did on its page, because `--area` and the page after a failure start it on a new page: a check that needs a
camera, a layer or a route sets it up. A new area is a new file and its name in `areas` or `after`.

| File | Its checks |
|---|---|
| `drawing.mjs` | What the map draws at the start: a hidden container, image sources, paint transitions, text along lines, the array of `queryRenderedFeatures` after a paint change |
| `globe.mjs` | The globe, Equal Earth and `addProjection`: drawing, queries, drags and pinches |
| `globe-drawing.mjs` | What the globe draws (fills, buildings, 3D terrain) against MapLibre GL JS or the ground in view |
| `camera-events.mjs` | The events of camera calls and gestures as in MapLibre GL JS (`stop`, `easeTo`, drag, pinch, `resize`, `jumpTo`, roll), and drag pan and wheel zoom of the demo map |
| `demo-map.mjs` | The demo map: the CSS of the controls, marker hover and click, `easeTo`, frames while the page is blocked, `querySource`, attribution, `addImage` |
| `images.mjs` | Images of `addImage`: `render()` and `renderWithWebGL`, replacement, `setStyle`, wrong sizes, `updateImage` |
| `gestures.mjs` | Pitch, the zoom control, a released drag, `once`, `addLayer` and `fitBounds`, `Point`, touch gestures |
| `geojson.mjs` | GeoJSON sources: `setData`, `updateData`, layer events, `sourcedata` of tiles, style edits |
| `events.mjs` | DOM marker and popup, PMTiles, resize, padding, feature state, `setFilter`, map events and handlers, `dblclick`, taps, the time of a click |
| `requests.mjs` | `transformRequest`, `addProtocol`, `loadImage`, glyphs and fonts, the development warnings for members of MapLibre GL JS, aborted requests, a detached container |
| `lost-context.mjs` | A lost WebGL context: the restart, and an `easeTo` during it |
| `queries.mjs` | `queryRenderedFeatures` and `querySourceFeatures` of circles, lines and fills, sparse vector tiles, GeoJSON clusters |
| `terrain.mjs` | 3D terrain on the demo map: drags, and turning it on and off; labels and changed paint values on the ground |
| `label-queries.mjs` | `idle` after a change of data, and `queryRenderedFeatures` of labels, icons and placement (main renderer) |
| `compat-api.mjs` | The compat `Map`: options with no effect, `on` and `off`, `easeTo` and `flyTo`, `Marker`, `setStyle`, `addControl`, `toBlob`, the images of the style, the textures of color ramps |
| `lines-patterns.mjs` | Lines, fills and patterns as MapLibre GL JS draws them, SDF images, `updateImage`, video and canvas sources, `coalesce` of images |
| `style-and-errors.mjs` | `interactive: false`, Ctrl + drag, global state, two maps, sources and styles that fail, `loaded()`, `style.load`, the events of a source, the results of `setData` |
| `raster.mjs` | The requests of the first style, raster sources (`setTiles`, decoding, fade, GPU upload, anisotropic filtering), the members of `map.style`, overview tiles |
| `worker-fallback.mjs` | The worker renderer: CSS, markers during drags, a worker without WebGL2, a worker whose context is lost |
| `compat-warnings.mjs` | What the compat entry warns about or refuses (`strict`), and custom layers |
| `terrain-queries.mjs` | 3D terrain with circles and fills, the globe with terrain, and the queries of a pitched map |
| `cooperative-gestures.mjs` | `cooperativeGestures` with the wheel and with one, two and three fingers |
| `controls.mjs` | The class names of MapLibre GL JS, control buttons and corners, the development errors of a style, `validate`, `LogoControl`, `TerrainControl` |
| `compat-projection.mjs` | `getProjection` and `setProjection`, `addProjection`, `getFontFaces`, `getLight`, `ScaleControl`, `setTransformCameraUpdate` |
| `compat-controls.mjs` | `GeolocateControl`, the members that wrappers read, `locale`, `FullscreenControl` |
| `compat-camera.mjs` | The camera of the compat `Map`: `maxBounds`, `fitBounds`, `calculateCameraOptions…`, constraints, `coveringTiles`, `zoomIn`, `bearingSnap`, `zoomSnap`, inertia, `eventData` |
| `beside-maplibre.mjs` | Scenarios that run with MapLibre GL JS and with the compat entry on one page, whose results must agree |
| `popups-markers.mjs` | Accessibility, `Popup`, the drags and clicks of a `Marker`, the attribution, the control corners, the compass, rotate drags |
| `elevation-and-hash.mjs` | Terrain off and on, the elevation of the center, the field of view, the options `hash` and `bounds`, `color-relief`, the encoding `custom`, the labels of high zooms |
| `pages-compat.mjs` | After the renderers, on pages of their own: `pixelRatio`, unsupported layer types, a null source, `loseContext()` twice |
| `pages-terrain.mjs` | After the renderers, on pages of their own: 3D terrain (the camera over a plateau, `getBounds`, buildings on slopes, `idle` and the pictures of the ground) |
| `pages-restart.mjs` | After the renderers, on pages of their own: a restart after a lost context, `refreshExpiredTiles`, the server-rendered SVG |
| `pages-on-demand.mjs` | After the renderers, on pages of their own: a file of the library that loads on demand and does not load, and what a call that waits for such a file keeps |

The five browser jobs and `render` run only in the merge queue (`merge_group`), not on a pull request (#2902, #3558) and
not on a push to `main` (#3213). A pull request runs `changes`, `checks` and `nuxt`. Run the suites that your change
touches locally before you push (`node scripts/agents/suite.mjs test/host.mjs`), and the render tests of the groups that
it touches (`node test/conformance/render.mjs --filter='<regex>'`).

The jobs `browser-*`, `browser` and `render` still exist on a pull request, and the `if:` of each skips them. A skipped
job counts as passed for a required check, so a pull request can enter the queue, and the jobs stay required. The queue
run is the evidence for the browser and render jobs. A push to `main` runs `checks` and `nuxt` and skips the browser and
render jobs, because the squash merge puts on `main` the tree that the merge group tested.

`pnpm test:consistency` (`scripts/check-consistency.mjs`) fails when a field of the description has no Vue prop or no
documentation, when a field, a member, an export or an event of the main API is not in its page of `docs/reference/`,
when an example lacks one of its seven forms, when no document names an entry of the package, when a link between
documents is broken, when a number of a text or of a kind of check in `src/page/mistakes.ts` is taken twice, when a
document, a script or a file of `src/` names a path `src/….ts` that does not exist (#104), or when a file of
`src/engine/`, `src/tiles/`, `src/style/`, `src/labels/` or `src/geo/` imports a value (not a type) from `src/page/`,
`src/controls/` or `src/compat/`, or a file other than `src/maplibre-compat.ts` imports a value from `src/compat/`
(#3048).

The same command runs `node scripts/docs-lint.mjs --strict`, which fails on any finding in the user docs (a table cell
of more than 200 characters, a block without its import, a line of code that is too long, a broken link). It also runs
`node scripts/docs-prose.mjs`, which keeps the user docs short. It runs [Vale](https://vale.sh) with the rules of
`.vale/styles/MapJr/`, and it checks the word limits of `docs/style-guide.md`. The script downloads the pinned Vale to
`.cache/` once. `docs/prose-debt.json` has a cap for each page that is older than the rules. Such a page can only get
better, and `--write` lowers its cap. `--strict` shows what is left to fix on it. For a new rule, add a file to
`.vale/styles/MapJr/` and a line that it must find to `test/fixtures/prose/bad.md`. In Claude Code, a hook of
`.claude/settings.json` runs the same check after each edit of a page.

`pnpm test:examples` also runs `node test/doc-snippets.mjs`. It compiles each `js`, `ts`, `jsx`, `vue` and `svelte`
fence of `docs/**/*.md` and fails on an import of a name that the package entry does not export. It also fails on a name
that the fence uses and neither declares nor imports, unless a browser defines it. A fence that continues an earlier one
lists the names that it takes from it after `uses=` (` ```js uses=map,style
`). A `vue` fence with the label `[Nuxt]` or with `nuxt` after its language (` ```vue nuxt `) is a page of a Nuxt app
and may use what Nuxt and the module import. A fence that is a fragment on purpose goes under a "Variations" heading or
has `nocheck` after its language (` ```js nocheck
`). A `ts` fence in `docs/reference/` shows a declaration, so only its imports are checked. `node
test/examples.mjs` checks the files of `examples/` for undefined names in the same way (`test/undefined-names.mjs`).

The same command runs `node scripts/reference.mjs --check`. The script writes the reference tables (Name, Type, Default,
Description) of the blocks `<!-- ref:Name:start -->` of `README.md`, `docs/` and `test/fixtures/reference.md` from the
types and the TSDoc of `src/`, and `--check` fails when a table is out of date or a member has no TSDoc. `Name` is a
type of `scripts/reference/types.ts`, or `Type.method` for the signature and the parameters of one method. After a
change of a type or a comment, run `node scripts/reference.mjs --write` and commit the pages.

It also runs `node scripts/messages.mjs --check`. The script reads `src/` with a parser and checks the messages: the
texts that start with `[map-jr-gl]`, the texts that `warnOnce`, `refused`, `reject` and `complete` give the prefix to,
and the numbered texts of `src/page/mistakes.ts`. It fails when a placeholder says nothing about what it stands for,
when a message cannot be classed as a warning or an error, and when the source adds the prefix to a text that the script
cannot read; the message of the failure says which entry to add to `prefixHelpers`.

A code can have a paragraph of explanation on `docs/reference/messages.md`, for a message whose one line leaves a common
question open. The paragraph is a comment in `src/`, on the lines before the place that raises the code:

```ts
// E63: The map reads the style from the URL that the option `style` gives, and the server answered with a
// status that is not 2xx. The error has the fields `status` and `url`.
```

The comment starts with `// E<code>: ` and goes on in each `//` line that follows directly. It ends at a line that is
not a `//` comment, at an empty `//` line, or at the next `// E<code>:` line. The lines are joined with one space, so
the paragraph is one block of text on the page, after the tags and before the texts of the builds. The build drops
comments, so a paragraph adds no bytes. Write complete sentences, and say only what the source at that place does.
`node scripts/messages.mjs --write` puts the paragraph in the page, and `--check` fails on a paragraph for a code that
no message has, and on two paragraphs for one code.

The page has its sections in the order of the last two digits of the code, and in the order of the code where those are
equal. A new code is the number of its issue, so in the order of the numbers every new section would go between the same
two sections, and two pull requests that each add a code would conflict in git (#3257). In this order two new codes meet
only when their numbers end in the same two digits. The docs site shows the sections in the order of the codes
(`website/build/messages.ts`), and the anchors and the links `https://map-jr.org/e/<number>` do not change.

## Where a document goes

A document that is not a page of the user docs has one place, by its kind. `pnpm test:consistency` runs
`scripts/docs-places.mjs`, which fails on a markdown file of `docs/` that is outside these places.

| Kind | Place |
|---|---|
| A fault, a decision or a short proposal | Its issue. The body is the current state. |
| A design | The body of its issue. A design with several parts goes into a tracking issue, with one issue for each part. It is never a file. |
| Measurements or a triage table | The pull request. A table that a script or a page of `docs/` reads is a file of `docs/development/`. |
| A note for contributors (a tool, a process, a format) | `docs/development.md`, or a file of `docs/development/` when it is longer than a section. |
| The state of a coordinator, or a handoff | The coordination issue. It is never a file. |
| Scratch (a draft, a log, a plan of one session) | The scratchpad of the session or `.cache/agents/`. It is never committed. |
| A lesson for agents | A section of `docs/agents/coordinating.md` or `docs/agents/worker-brief.md`. `docs/agents/` gets no new file. |

When a feature ships, its pull request moves what stays true from the design into `docs/reference/` and
`docs/development.md`.

A new markdown file at the root of `docs/`, a new folder of `docs/` and a new file of `docs/agents/` need the owner,
because each one changes the lists of `scripts/docs-places.mjs`.

## Helpers for agents

The scripts in `scripts/agents/` serve the workflow of `docs/agents/` and run on macOS and Linux with no dependency
beyond the repository's own. Each prints its use with no arguments (`suite.mjs --help`).

| Command | What it does |
|---|---|
| `node scripts/agents/suite.mjs test/host.mjs` | Runs one browser suite: it builds `dist/` and `site-dist/` when they are older than their sources, starts the demo server on a free port for a suite that reads `PORT`, sets `BROWSER=chromium` when `BROWSER` names no browser of Playwright, prints the PASS and FAIL counts and the FAIL lines, and stops the server also on failure or interruption. The output is in `.cache/agents/`. |
| `node scripts/agents/without-fix.mjs -- <command>` | Runs a command in a temporary worktree in `.cache/agents/` that has the files of this checkout, with `src/` as at the point where the branch left `origin/main` (`--paths`, `--base` change that). It removes the worktree afterwards and does not change the checkout. |
| `node scripts/agents/prs.mjs [--watch]` | Prints the state of the CI run of each open pull request and of the last CI run on `main`. A head is green only when the jobs of `CI` that gate a merge have passed; other workflows never make a head green, and a failed job of one is named ("green, but site failed"). With `--watch` it prints one line each time the CI run of a head finishes or its result changes, for a `Monitor`. Needs `gh`. |
| `node scripts/agents/clean-worktrees.mjs [--apply]` | Lists the worktrees under `.claude/worktrees/` that it would remove, and keeps a worktree that is locked, has changed or untracked files, or has a commit that is neither in `origin/main` nor in a merged pull request. With `--apply` it removes the others and deletes their local branches. |

The MapLibre tests are pinned to one commit (in `test/conformance/maplibre-checkout.mjs` and `expressions.mjs`), so the
counts change only when this library changes. To take newer tests, change the commit, delete the folder in `.cache`, and
set the floors again.

See [CLAUDE.md](../CLAUDE.md) for who may merge what, and for the definition of done.

## A worse line of a render test that needs no owner

A pull request that commits a worse line of `test/conformance/render-tests.json` lowers a floor and waits for the owner.
This is the one exception.

A pull request may commit a worse line of `test/conformance/render-tests.json` without the owner when all of these are
true:
- the line goes from `near` to `differ`, so the count of `match` lines does not change;
- the percentage of the test moves by at most 0.5 points (for example 4.9% on `main` and 5.0% on the branch), the same
  in three runs on the pinned Chromium on each side;
- the change brings the library closer to MapLibre GL JS in what it is for, and the pull request names why this test
  moves;
- the fault under the worse line has an issue, which the pull request names.

The pull request lists each such line with its percentages before and after. Every other worse line still needs the
owner: a line from `match`, a line to `error` or `skipped`, and a move of more than 0.5 points.

## Code and methods from other projects

A change may follow a method of another project, or copy its code, texts or CSS, without the owner when all of the
following are true. Otherwise leave the pull request open and ask the owner.

- **The license is permissive:** MIT, ISC, BSD-2-Clause, BSD-3-Clause, 0BSD, Apache-2.0, Unicode-3.0 (the Unicode
  License v3, for the data of the Unicode Character Database), or public domain (CC0, Unlicense). Read the license file
  of the project at the version that you use. Do not copy from GPL, LGPL, AGPL, MPL or CC BY-SA sources (CC BY-SA
  includes answers on Stack Overflow), or from code that has no license.
- **A font for the test suite may be under the SIL Open Font License 1.1** (the owner allows it, decision on #3315,
  2026-12-06), when the suite downloads it with a checksum into `.cache` and it is neither committed nor part of the
  built files or of the package. `ACKNOWLEDGEMENTS.md` names it and says that the suite alone uses it.
- **`ACKNOWLEDGEMENTS.md` names it.** The line names the project, its license and what follows it (the method, the
  texts, the CSS), and says whether the code in this library is new or copied.
- **Copied text keeps its notice.** When code, texts or CSS are copied or closely translated, and not only the method is
  followed, `THIRD-PARTY-LICENSES.md` has the license text of the project with its copyright line. The package publishes
  that file with the built files. This meets the condition of MIT, ISC and BSD that the notice goes with every copy, a
  minified one included. For Apache-2.0, also copy the project's `NOTICE` file if it has one, and say in the file that
  the code was changed.
- **No endorsement.** Do not use the name of the project or of its authors to promote this library (the third clause of
  BSD-3-Clause). Naming them in the acknowledgements and in `docs/development/maplibre-behavior.md` is fine.

Copyright protects the expression of code, and not an idea, an algorithm or a formula. New code that implements a method
(for example the curve of `flyTo`) needs only the line in `ACKNOWLEDGEMENTS.md`. A library that the built files contain
is a dependency, and it still needs the owner. This section is general guidance, not legal advice; ask the owner when a
case is unclear.

## Showing a branch to the owner

To show the owner a branch on a phone, link to the preview of the docs site of its pull request, where possible with the
code to try in the playground. The workflow `Docs site` builds a preview for each pull request that changes a file of
the site, with the library of that pull request, and its comment on the pull request gives the address
(`https://pr-<number>-map-jr-site.belabor.workers.dev`). For a pull request that changes only `src/`, add the label
`preview` (`gh pr edit <number> --add-label preview`): the workflow then builds the preview at once and again after each
push, until the label is removed.
- Write the code to try as a module of the playground (imports from `@map-jr/map-jr-gl` or the compat entry, a map in
  the element with the id `map`), then `node scripts/agents/play-link.mjs <file> --pr <number>` prints the link to
  `/play` of the preview with that code in it. Without `--pr`, the link goes to `https://map-jr.org/play`.
- Say in the message what to try on the phone, step by step.
- The pages of the demo (`/?sky&pitch=85`, `/bench`) are not on the docs site. For those, the owner runs the demo on the
  Mac with https and opens it on the phone over the local network (see the next section). A cloud session cannot reach
  the owner's network.
- A phone measures over https. Safari on iOS 27 runs JavaScript without the JIT on an http page whose address is not
  `localhost` (WebKit bug 324968), and the sky scenario then gave 44 / 40 / 57 fps instead of 60 / 60 / 60 on an iPhone
  12 mini (#3069). Use the https server of the demo (next section) or `https://map-jr.org/bench/`. The results of the
  page say "secure context: no" for an http page, and `test/bench/webdriver.mjs` stops with a `[bench]` message for a
  phone on an http address.

### Opening the demo on a phone over https

The demo server serves https with a certificate of a local certificate authority. Each phone installs that authority
once, and then opens the demo and `/bench` from the Mac over the Wi-Fi, with no public tunnel.

1. Create the certificates on the Mac: `node scripts/local-ca.mjs`. The script writes into `~/.map-jr-dev-ca/` (`--dir`
   or `MAP_JR_DEV_CA` changes the folder; a folder inside the repository is refused):
   - `ca.crt` and `ca.key`: the authority, valid for 824 days. A second run keeps it, so that the phones keep trusting
     it. `--force-ca` makes a new one, which each phone must then install again.
   - `ca.mobileconfig`: `ca.crt` as a configuration profile for iOS.
   - `server.crt` and `server.key`: the certificate of the server, valid for 824 days (iOS accepts at most 825), for
     `localhost`, `127.0.0.1`, the IPv4 addresses of the Mac on its networks and its `.local` name. Run the script again
     when the Mac gets another address on the Wi-Fi: it makes this certificate again and keeps the authority.

The script prints the commands and the addresses of the next steps.
2. Start the demo with the certificate:
   `HTTPS_CERT=~/.map-jr-dev-ca/server.crt HTTPS_KEY=~/.map-jr-dev-ca/server.key pnpm demo`. The server keeps http on
   port 8080 and adds https on port 8443 (`PORT` and `HTTPS_PORT` change them). Both listen on every interface. The http
   server also serves the public certificate of the authority at `/ca.crt` and `/ca.mobileconfig` (from `ca.crt` next to
   `HTTPS_CERT`, or the file that `HTTPS_CA` names). It never serves a key.
3. Install the authority on each phone, which is on the same Wi-Fi as the Mac:
   - iPhone: open `http://<address of the Mac>:8080/ca.mobileconfig` in Safari and allow the download. Then go to
     Settings > General > VPN & Device Management, choose "Map Jr. GL development CA", and install it. Then go to
     Settings > General > About > Certificate Trust Settings and turn on full trust for it.
   - Android: open `http://<address of the Mac>:8080/ca.crt` in Chrome. Then go to Settings > Security > More security
     settings > Encryption & credentials > Install a certificate > CA certificate, and choose the file. The names of the
     menus differ between makers.
4. Open `https://<address of the Mac>:8443/bench` on the phone (or `https://<name>.local:8443/bench`). The results of
   the page say "secure context: yes". `test/bench/webdriver.mjs` takes the same address in `BENCH_URL`.

The workflow `Browsers` can run Safari itself on a macOS runner, but only when it is started by hand (the inputs
`safari`, `safari_only` and `simulator`) or by the label `run: safari` of a pull request (see "Jobs started by a
label"). Start it when a change touches the choice of the renderer, the workers or the canvas, and read its results
before you ask the owner to test in Safari. On that runner the worker renderer loads but takes several seconds to reach
`idle` (5.8 s against 1.25 s on the main thread on 2026-11-14), while an iPhone shows no such gap, and the frame rates
mean little: a slow or failing worker scenario there is not a fault of the change. The inputs are in "Other browsers and
operating systems".

## How a release is made

The package is `@map-jr/map-jr-gl` on npm. The first version, 0.2.0, was published by hand on 2026-11-14 from the commit
6777dfa, which has the tag `v0.2.0`. The workflow `Release` publishes the versions after it. This section describes the
process. A change of this process needs the owner.

### The version number

The version is in `package.json`. The first line of each built file that `package.json` names also has it.

While the version is 0.x, the second number says whether code that worked can stop working:

| Change | Version | Example |
|---|---|---|
| A breaking change: public API of either entry is removed or renamed, or a default changes | The second number increases | 0.2.3 to 0.3.0 |
| A fix or a new feature that breaks nothing | The third number increases | 0.2.3 to 0.2.4 |

`npm install @map-jr/map-jr-gl` writes a range such as `^0.2.0` into the `package.json` of an application. For a 0.x
version, npm reads this range as 0.2.0 or later and below 0.3.0, so an application does not get a breaking change
without a change of its own `package.json`.

### How a breaking change is announced

- The entry of the version in `CHANGELOG.md` starts with a section "Breaking changes". Each item names the entry
  (`@map-jr/map-jr-gl` or `@map-jr/map-jr-gl/maplibre-compat`), says what stopped working, and says what to write
  instead.
- The release on GitHub has the same text.
- The pull request of the breaking change is not merged without the owner (see [CLAUDE.md](../CLAUDE.md)), and it adds
  its item to the changelog itself.
- A version with the same second number never has a breaking change. If one is merged by mistake, the next version with
  that second number takes it back.

### The steps

A release is a pull request that changes `"version"` in `package.json` and adds the section of that version to
[CHANGELOG.md](../CHANGELOG.md). Merging it releases the version: the workflow `Release` publishes it to npm, pushes the
tag `v<version>`, and makes the release on GitHub. Nobody pushes a tag or makes a release by hand.

1. **Check `main`.** The workflow `CI` is green for the commit to release. A release never goes out while `CI` is red on
   `main`. Read the results of the workflow `Browsers` for the same commit
   (`git fetch origin bench-results && git show origin/bench-results:README.md`).
2. **Choose the version** with the table above, from the pull requests since the last tag
   (`git log v0.3.0..origin/main --oneline`, with the last tag in place of `v0.3.0`).
3. **Check the docs site against the changes.** The workflow `site.yml` publishes the pages of `docs/` at
   `https://map-jr.org/` when a pull request merges, so the pages must describe the version before it is released. For
   each entry of the new section of [CHANGELOG.md](../CHANGELOG.md), read the pages of `docs/guide/`, `docs/reference/`
   and `docs/migrate/` that describe its subject, and change each page that still describes the behavior before the
   release. Each breaking entry of the changelog says what to write instead. `docs/migrate/` changes only when a page
   there describes the changed API.
4. **Consider the example pages.** For each new feature, decide whether a user would copy it from an example page, and
   add a page with its example in `examples/` when one would. For each change of behavior, read the pages and the
   examples that use the changed option or method, and update them. A pull request for these pages names the pages that
   it adds or updates, and the new features that it leaves without a page, with the reason. Steps 3 and 4 go into pull
   requests of their own, which merge before the release. The pages follow [the style guide](style-guide.md), and each
   of these pull requests gets a review by a reviewer that did not write it, against the style guide and the changelog,
   before it merges.
5. **Open a pull request for the release** (`docs/release-0.4.0`). It changes `"version"` in `package.json`, adds the
   section `## 0.4.0 (date)` to [CHANGELOG.md](../CHANGELOG.md), and updates
   [Browser support](reference/browser-support.md) when the results of the browsers changed. The entry is written for a
   reader who decides whether to update: breaking changes first, then what is new, then what was fixed, each with a link
   to its pull request. The text of the section, without its heading, becomes the text of the release on GitHub.

   After the change of the version, run `pnpm build && node scripts/cdn-urls.mjs`. The script writes the new version into the
   CDN URLs of the docs, and the names of the files that the `modulepreload` links name, which it reads from the build
   (#5526). It prints each line that it changes. Then run `pnpm --dir website first-paint` (it needs the network), and
   commit `website/app/assets/home-first-paint.html` when it changed.

   A change of `src/` or of `build.mjs` that merges before the release changes these names. `pnpm test:consistency` then
   fails in the pull request, in the merge queue or in the workflow `Release`, before `npm publish`. Merge `main` into the
   branch, and run `pnpm build && node scripts/cdn-urls.mjs` again.
6. **Check the package** on that branch:

   ```bash
   pnpm build && pnpm test && pnpm test:package && node scripts/release-notes.mjs 0.4.0
   ```

`pnpm test:package` packs the tarball and checks it (see [Commands](#commands)). The last command prints the text of the
release, and it fails when `CHANGELOG.md` has no section for the version. The `site` job of the release pull request
also checks the first paint of the home page. When it fails, run `pnpm --dir website first-paint` and commit
`website/app/assets/home-first-paint.html`.
7. **Run the similarity scan** on the commit to release, as [the page of the scan](development/similarity-scan.md)
   describes (about ten minutes, and it uploads nothing). Update the versions in its table, and add the date, the
   commit, the longest similar runs and what each is to the page in the release pull request. For a block that looks
   copied without its notice, add the notice to `ACKNOWLEDGEMENTS.md` and `THIRD-PARTY-LICENSES.md`, or rewrite the
   block, in a pull request that merges before the release. When the owner has not decided yet, the release waits.
8. **Merge** the pull request with squash when `CI` is green. Who may merge it is in [CLAUDE.md](../CLAUDE.md).
9. **Read the result** of the workflow `Release` for the merge commit. When it fails before `npm publish`, nothing was
   published: fix the cause in a pull request, and the merge of that pull request runs the workflow again (or start it
   by hand from the Actions tab with "Run workflow").

### Publishing to npm

The workflow `Release` (`.github/workflows/release.yml`) runs when a push to `main` changes `package.json` or
`CHANGELOG.md`, and when it is started by hand (`workflow_dispatch`). It never runs for a pull request. The repository
stores no token of npm. npm trusts the workflow by its file name (a *trusted publisher* in the settings of the package),
and the job proves its identity with OpenID Connect (the permission `id-token: write`). npm adds a provenance statement
to a version that is published this way: the page of the package then shows the commit and the run of the workflow that
built the tarball.

The workflow reads the version from `package.json` and takes its text from `CHANGELOG.md` (`scripts/release-notes.mjs`).
It stops with an error when the changelog has no section for the version. Then it decides:

| Tag `v<version>` | Version on npm | Release on GitHub | What the workflow does |
|---|---|---|---|
| No | No | No | It runs `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm test` and `pnpm test:package`, then `npm publish --provenance --access public`, pushes the tag on the commit, and makes the release |
| Yes | Yes | No | It makes the release on GitHub only |
| Yes | Yes | Yes | Nothing |
| No | Yes | | It stops with an error: push the tag on the commit that was published, then run the workflow by hand |

A package with a scope is private by default, and `--access public` makes it public. The workflow makes the tag and the
release with the token of the workflow (`GITHUB_TOKEN`, the permission `contents: write`). A run waits for an earlier
run to end, so two runs cannot publish at once.

For the tag `v0.2.0`, the workflow ran on 2026-11-14, found 0.2.0 on npm already, and published nothing, as expected for
the first version.

### What the owner does on npmjs.com

The steps below follow the documentation of npm as it was read on 2026-11-12:
[Trusted publishing](https://docs.npmjs.com/trusted-publishers),
[Creating and publishing scoped public packages](https://docs.npmjs.com/creating-and-publishing-scoped-public-packages),
[Generating provenance statements](https://docs.npmjs.com/generating-provenance-statements),
[Creating an organization](https://docs.npmjs.com/creating-an-organization) and
[Configuring two-factor authentication](https://docs.npmjs.com/configuring-two-factor-authentication). The owner carried
out these steps for 0.2.0 on 2026-11-14. The names of the buttons can differ from what the website shows.

The documentation describes a trusted publisher only as a setting of a package that exists (**Packages → the package →
Settings → Trusted publishing**). It describes no way to add one for a name that was never published. For this reason
the first version is published by hand, and it has no provenance statement. The workflow publishes the versions after
it.

**One time, before the first version:**

1. Sign in on npmjs.com, or make a user account.
2. Turn on two-factor authentication: click the profile picture, then **Account**, then **Enable 2FA** under "Two-Factor
   Authentication". Save the recovery codes. npm refuses a publish from an account without it.
3. Make the organization `map-jr`: click the profile picture, then **Add an Organization**. Write `map-jr` in the field
   **Name**, choose the free plan **Unlimited public packages**, and click **Create**. The name of the organization is
   the scope `@map-jr`. Whether the name `map-jr` is free on npm was not checked. If it is taken, the name of the
   package must change before anything is published.

**The first version (0.2.0), by hand:**

4. Do steps 1 to 8 of [The steps](#the-steps). For step 6, use a clean checkout of the commit that the tag names.
5. On your computer, in that checkout, sign in to npm with `npm login`, and then publish:

   ```bash
   pnpm install --frozen-lockfile && pnpm build && pnpm test && pnpm test:package && npm publish --access public
   ```

npm asks for the second factor. The workflow `Release` also runs for the tag. It fails at the step "Publish" when it
runs before the package exists, because npm does not trust it yet. It publishes nothing when it runs after your publish.
Both results are expected for the first version.
6. Check `https://www.npmjs.com/package/@map-jr/map-jr-gl`: the page shows "public" below the name.

**One time, before the second version:**

A new trusted publisher expires when no publish uses it within 2 days. Add it when the next version is ready, not
directly after the first one.

7. Open **Packages → @map-jr/map-jr-gl → Settings → Trusted publishing** on npmjs.com, and click **GitHub Actions**.
8. Fill in the fields. npm does not check them when you save, so a mistake shows only when the workflow publishes.

| Field | Value | |---|---| | Organization or user | `map-jr` | | Repository | `map-jr-gl` | | Workflow filename |
`release.yml` | | Environment name | Leave it empty. The workflow uses no environment. | | Allowed actions | Allow
`npm publish`. Without it, the workflow can only stage a version (`npm stage publish`), which the workflow does not do.
|

9. Push the tag of the next version within 2 days, and read the result of the workflow `Release`.
10. After the workflow has published one version, open **Settings → Publishing access** of the package, select **Require
    two-factor authentication and disallow tokens**, and save. The workflow still publishes, because it uses no token.

Facts that the documentation states and that the workflow depends on:

- Trusted publishing needs npm 11.5.1 or later and Node.js 22.14.0 or later. The workflow uses Node.js 24 and stops when
  its npm is older.
- It needs a runner that GitHub hosts.
- `repository.url` in `package.json` must name this repository, with the same upper and lower case.
- npm makes the provenance statement only when the repository and the package are public.
- A trusted publisher cannot be edited. To change a field, delete it and add a new one.

A publish from the owner's computer works for every version, but such a version has no provenance statement.

A published version cannot be changed. If a version has a fault, publish a new version with the fix, and mark the faulty
version with `npm deprecate` and a message that names the version to use.

## Facts about browsers that the code depends on

See [Browser support](reference/browser-support.md) for what was seen in which browser.

- **WebGL2 is required.** `supported()` of both entries tests for it. Without it the map fires one `error` and puts a
  message into the container (`.map-jr-unavailable`; see `cannotShow` in `src/page/map.ts`).
- **The page file and the worker file must be of one version.** The build puts the version of `package.json` into both
  (`__VERSION__`). The worker sends its version with its first message, and the page warns once when the two differ
  (`workerReady` in `src/page/loader.ts`).
- **Worker rendering** needs `transferControlToOffscreen`, `OffscreenCanvas` on the page and WebGL2 in a worker. Where
  one is missing, the map renders on the main thread. WebKit on Linux and Windows (the builds that Playwright uses) is
  such a case; Safari on macOS and iOS can render in a worker.
- **The worker is the default renderer in every browser, Safari included.** Measured on an iPhone and on an Apple M4 on
  2026-11-12, the worker and the main thread draw the same frames (60 and 120 per second), and the worker keeps the page
  thread free. On virtual macOS machines WebKit drew 6 to 14% fewer frames in a worker with 3D terrain.
- **Elevation tiles** are decoded in tile workers with `OffscreenCanvas`. Safari before 16.4 (March 2023) does not have
  it in workers, so terrain, hillshade and contours do not work there.
- **Web fonts in a worker:** WebKit does not load a font from a URL inside a worker. The engine fetches the font file
  and gives the browser its bytes.
- **Firefox** without a window draws about 3 frames per second on the page thread, so the workflow runs it with a
  window. A blocked page also stops the frames of a map that renders in a worker in Firefox (not in Chromium).
- **`idle` comes 200 ms after a movement ends:** one more frame is drawn for the map at rest (sharp raster tiles), and
  `idle` fires after it.
- **Labels of layers for much higher zooms** are not built into a tile of the deepest level of its source; the tile is
  built again when the map reaches another whole zoom. After a fast zoom from 14 to 17, the labels of small places come
  about half a second after the zoom stops.
- **The default export** of `@map-jr/map-jr-gl/maplibre-compat` exists for plugins that contain
  `import maplibregl from 'maplibre-gl'` (4 of the 15 tested). The documentation uses named imports.
