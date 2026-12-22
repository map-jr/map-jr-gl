# Working on Map Jr. GL

Map Jr. GL is a small, fast WebGL map library that reads MapLibre styles. People choose it for its size and its
speed, and they must be able to trust what its documentation says it does and does not do. The rules below exist
to protect those qualities.

## How work goes

- **The backlog is GitHub issues** (`map-jr/map-jr-gl`). Priority labels: `P0` (broken now) → `P3`. Area labels say
  what kind of work it is. `needs: owner` means do not decide alone: ask.
- **If you find a fault or a gap while doing something else,** file an issue for it instead of fixing it in the
  same change, unless the fix is a line or two. Nothing should live only in a chat or a notes file.
- **A working document has one place by its kind** (a design, a triage table, a handoff, scratch): see "Where a
  document goes" in `docs/development.md`. Do not add a markdown file at the root of `docs/` or to `docs/agents/`.
- **A design goes into its issue, never into a file.** The body of the issue has the design. A design with several
  parts goes into a tracking issue, with one issue for each part. Do not add a design document to `docs/`.
- **The owner's messages can arrive late in a long turn.** Read notifications often. When a message arrives,
  answer it and do what it asks before other work.
- Every few tool calls, give the user a one-line update on where things stand.
- **A question for the owner goes through the question tool (`AskUserQuestion`), not into the text of an update.**
  Use it for every decision that the owner must make while other work goes on.
  - Each question stands on its own: it names the issue or the pull request, gives the facts and the numbers that the
    decision needs, and has the recommended option first.
  - Ask as soon as the work that does not depend on the answer is started, with up to four decisions in one call.
  - Write the answer into the issue (the line "Decision") before you act on it.
  - Where the tool is missing, end every update with the heading "Waiting for you" and each open question in full.
  - A worker does not ask the owner. It writes "Needs owner" in its report, and the coordinator asks.

## Issues

- **An issue has one fault or one decision,** so that one pull request closes it. Two faults that were found
  together are two issues, unless one fix of a line or two covers both, or both are symptoms of one root cause.
- **A cluster issue has one root cause and lists its symptoms.** Its **Fault** is the shared cause, and a field
  **Symptoms** after **From** lists the issues that the cause produces, one link each. A new P3 symptom of a cause
  that has a cluster issue is one line of that list (a title and `file:line`) and gets no issue of its own. A symptom
  of P0 to P2 gets its own issue and a line in the list.
- **Search before you file** (`gh issue list --search`). A fault that has an issue gets no second one.
- **The title names the thing and the fault in about 80 characters.** It does not list, and it does not say who
  found it.
- **The body has these fields and nothing else:**
  - **Fault:** what happens and what should happen, in one or two sentences, with the entry. A proposal has
    **Proposal** in its place.
  - **Where:** `file:line`, or the command that shows it.
  - **Evidence:** "ran", "measured" (with the number) or "read". An issue that was only read has the label
    `unverified`.
  - **Done when:** the check that closes it.
  - **From:** the issue or pull request where it was found.
- **The body is the current state.** When the state changes, edit the body. A comment is for a decision of the
  owner or for new evidence, with the date, in one paragraph.
- **A table of measurements goes into the pull request or a file of `docs/`.** The issue has the result in one line
  and the link. A design goes into the body of its issue (see above).
- **A check that fails in some runs has one issue.** A new sighting adds one line (date, job) to the body.
- **A tracking issue is a list of links to issues.** It has no fault of its own, and it is the only kind of issue
  that a pull request names with `Part of`.

## Branches, pull requests and merging

- **Every change goes through a pull request.** Branch from `main` (`fix/…`, `feat/…`, `docs/…`), push, open a pull
  request that says what changed and why, and names the issue (`Fixes #12`).
- **The `CI` workflow must pass:** `checks`, the `browser-*` jobs (or their skip, which the job `changes`
  decides) and `render`. The summary job `browser` only checks that these passed, and it often waits ten minutes for a
  runner, so a merge does not wait for it. Do not merge on red, and do not lower a floor, commit a worse line of
  `test/conformance/render-tests.json` or skip a test to get green:
  fix the cause, or say in the pull request why the floor moves.
- **Merge with squash** once CI is green — you may merge your own pull request, **except** when the change does one
  of these. Then leave it open and ask the owner:
  - removes or renames public API of either entry, or changes a default;
  - changes the limit of the download, or a ceiling, in `scripts/size-check.mjs` (see "Size");
  - adds a dependency to the built files, or takes code or a method from a project whose license is not on the list
    in "Code and methods from other projects";
  - changes this file or the release process (the workflow `Release` included);
  - changes what the CI workflows check: removes or skips a job or a test, lowers a floor (a worse line of
    `test/conformance/render-tests.json` is a lower floor, except the case in the next item), or makes a job pass when
    a check fails. A change of how a workflow runs needs no owner: a retry, a cache, a timeout, a version of a tool
    or of an action, or the order of steps. Its pull request says why the change is needed;
  - is labeled `needs: owner`.
- **A worse line of a render test** lowers a floor and needs the owner. The one exception is a line from `near` to
  `differ` that moves by at most 0.5 points and meets every condition of "A worse line of a render test that needs no
  owner" in `docs/development.md`.
- **Before version 1.0, a correction does not need the owner.** A change that makes the types stricter, or that
  corrects a result, so that an entry agrees with its documentation or with MapLibre GL JS can be merged on green CI,
  even when code that compiled or ran before can break. The pull request lists what can break.
- **Releases.** After a batch with changes that users see, the coordinator may open and merge a release pull
  request (see "How a release is made" in `docs/development.md`). The version follows the table in "The version
  number" in `docs/development.md`: while the version is 0.x, a breaking change increases the second number, and
  any other change increases the third. The workflow `Release` does the rest
  when the pull request is merged. A release does not go out while the run of `CI` on `main` or the queue run of the last merge group is red.
- **A pull request has one concern.** A fix and its test belong together. An unrelated cleanup goes into its own
  pull request. Two exceptions, because each pull request runs all of CI.
  Up to four small fixes of tests or of the agent tools (no change of `src/`, one commit each) can share a pull
  request. Up to four small fixes of `src/` (a line or two each, each with its own test and its own commit) can also
  share a pull request. The body says `Fixes #N` for each fix, and the pull request states the size change of each
  commit that touches a built file.
- **The fix of a root cause closes its cluster issue and each symptom that it resolves.** The pull request has a test
  for each symptom that it closes, and its body says `Fixes #N` for the cluster issue and for each of those symptom
  issues. When the fix leaves a symptom, the cluster issue stays open with that line, or the symptom moves to an
  issue of its own cause.
- After a merge, the `Browsers` workflow measures and tests in Chromium, Firefox and WebKit on three systems. Read
  its results (`git fetch origin bench-results && git show origin/bench-results:README.md`) before you ask the
  owner to test on a device. Started by hand, it also runs Safari on a macOS runner: start that run when a change
  touches the choice of the renderer, the workers or the canvas. "Showing a branch to the owner" in
  `docs/development.md` says how to start it and what that runner cannot show.

## Working with several workers

One session can act as the coordinator and give issues to workers (subagents). This file is loaded into every
worker, so it has only the rules. A worker reads `docs/agents/worker-brief.md`, and a coordinator reads
`docs/agents/coordinating.md` before it starts a batch.

- **A worker gets one issue and one branch,** or a cluster issue with its symptoms, or a bundle of small fixes of
  tests, tools or `src/` (see above).
- **A worker opens the pull request and stops.** It reports in at most 12 lines in the format of the brief, and it
  files nothing and merges nothing. The coordinator watches CI, merges, sends a failure back to the same worker, and
  turns the faults that a report names into issues.

## Definition of done

A change is done when all of these that apply are true. The pull request template has the same list.

1. **Tests.** A fault fix has a test that fails without the fix. A feature has a test in the suite that fits
   (`test/unit` when no browser is needed; `test/host.mjs` for the main API; `test/interact.mjs` for the map and
   the compat entry; `test/vue.mjs`, `test/react.mjs` for adapters).
2. **Both entries.** A feature goes to the main API first (`src/page/host.ts`). Decide on purpose whether the compat
   entry gets it too. Things that exist only to be MapLibre-compatible go in `src/compat/compat-map.ts`, not in the core.
3. **Every adapter.** A new field of the description (`MapDescription`) is a prop of the Vue component and reaches React
   and Svelte. `pnpm test:consistency` fails if the Vue prop or the documentation is missing.
4. **Documentation.** `docs/reference/` for each function, field, event and type (`description.md`, `map.md`,
   `vue.md`, `react.md`, `svelte.md`, `element.md` and the others), `docs/guide/` or `docs/recipes/` when a task
   changes, and `docs/reference/maplibre-differences.md` when behavior differs from MapLibre (including anything
   accepted that has no effect). If the README shows it, update the README.
5. **Examples.** An example has seven forms in `examples/` (`.js`, `.compat.js`, `.vue`, `.nuxt.vue`, `.jsx`,
   `.svelte`, and `.html` for `<map-jr>`), each complete on its own, and its recipe in `docs/recipes/` shows them.
   Comments in examples must stay true: reread them when behavior changes.
6. **Mistakes get a message.** A mistake by the user gets a message that says what is wrong and what to write
   instead. An option or method that is accepted but has no effect warns once. The library does not ignore input
   in silence.
   The checks for common mistakes of the main API (`src/page/mistakes.ts`) are in the development build only (the
   `development` export condition, `dist/*.dev.js`): a production build and a page that loads `dist/map-jr-gl.js`
   by URL do not have them. A new check of that kind goes into that file, not into the page script.
7. **State is per map.** No map-specific state at module level, in the page, the engine or the tile workers: two
   maps on one page must not see each other.
8. **Untrusted input.** Styles, TileJSON, tiles, glyph files and GeoJSON come from other parties. Bound sizes,
   handle failure of any one request without stopping the map, and never put their text into `innerHTML`.
9. **Asynchronous steps.** After every `await` in the map, check that the map still exists and that a newer
   request has not replaced this one.
10. **Size.** `pnpm test:size` passes, and the pull request says what the change adds. See "Size" below.
11. **License.** `ACKNOWLEDGEMENTS.md` and `THIRD-PARTY-LICENSES.md` are correct when a library is added to the
    built files or a method follows another project. The license is MIT.

## Code and methods from other projects

A change may follow a method of another project, or copy its code, texts or CSS, without the owner when the license is
permissive (MIT, ISC, BSD-2-Clause, BSD-3-Clause, 0BSD, Apache-2.0, Unicode-3.0 (the Unicode License v3), or public
domain) and `ACKNOWLEDGEMENTS.md` names the project. Copied text also keeps its notice in `THIRD-PARTY-LICENSES.md`.
Do not copy from GPL, LGPL, AGPL, MPL or CC BY-SA sources (CC BY-SA includes answers on Stack Overflow), or from code
that has no license. Read "Code and methods from other projects" in `docs/development.md` before you follow or copy
anything: it has each condition. A library that the built files contain is a dependency, and it needs the owner. Ask
the owner when a case is unclear.

## Writing

Documentation, comments, issue text and messages to the user follow the same rules. The aim is that a developer in
a hurry gets the right answer on the first read.

What belongs on a page of the user docs, the page types and their templates are in `docs/style-guide.md`. Read it
before you write or change a page of the docs or a TSDoc comment on a public type.

- **Write complete sentences.** Each sentence has a subject and a verb, and it says one thing. Do not write clipped
  fragments, and do not string short phrases together with commas where sentences belong. For example, write
  "An example has all of its imports and uses a real URL", not a list of three noun phrases.
- **Do not write in slogans.** Avoid the patterns that make text sound generated: groups of three, "no X, no Y"
  constructions, a short punchy sentence after a colon, and a closing line that restates the point. Say the thing
  once, in ordinary words.
- **Start with what the reader needs.** Say what the thing does first, then how to use it, and then the exceptions.
- **Use the active voice and the present tense.** When several items are parallel, use a list or a table instead
  of a long paragraph.
- **Use one name for each thing, and use the standard name.** Write "attribution", "hillshade", "pitch", "hash",
  "popup", "image", "render", "URL", "GPU" and "required", because these are the words that developers search for.
  Do not replace a standard term with a plainer synonym, and do not use two words for one concept. "The
  description" is `MapDescription`; say so once and keep to it. Use US spelling ("color", "behavior", "gray",
  "center", "license", "initialize"); names of code, CSS and the style specification stay as they are.
- **Describe what this library does, not what MapLibre GL JS lacks.** The user docs, the recipes and the comments of
  the examples do not say that a property or an option has no effect or fails in MapLibre GL JS. The one place that
  compares the two is `docs/reference/maplibre-differences.md`, in a short entry.
- **Say which entry** an example or a statement belongs to (`@map-jr/map-jr-gl` or `@map-jr/map-jr-gl/maplibre-compat`).
- **Be exact.** State the default, the unit, what happens on failure and what is not supported. If you did not
  verify a claim, do not write it as a fact.
- **An example must run as it is written.** It has all of its imports, it uses real URLs, and it does not leave out
  setup. `pnpm test:examples` compiles the examples of `examples/`.
- **Do not use sales language** such as "blazing", "simply" or "just". Leave out sentences that carry no
  information, and do not apologize.
- **An error or warning message** starts with `[map-jr-gl]`, names the thing by the name that the user wrote, and
  says what to do. For example:
  `[map-jr-gl] update(): the description has no "style". Pass the complete description.`

## The two entries

- `@map-jr/map-jr-gl` (`src/index.ts`, `src/page/host.ts`): the main API. A map from one description (`createMap`, `update`), a
  state store, queries as promises. New features go here first. The adapters for frameworks are entries of the same
  package (`@map-jr/map-jr-gl/vue` is `src/vue.ts`, `@map-jr/map-jr-gl/react` is `src/react.ts`, the module for Nuxt is
  `src/nuxt.ts`; the owner uses Vue with Nuxt, so Vue comes first).
- `@map-jr/map-jr-gl/maplibre-compat` (`src/maplibre-compat.ts`, `src/compat/compat-map.ts`): a replacement for MapLibre GL JS.
  Things that exist only for that goal go here and not into the core (`src/page/map.ts`): other names for methods,
  methods with no effect, members that wrappers read, results that are an array and a promise. The conformance
  tools (render tests, example pages, plugins) test this entry.
- The package is version 0.x and the library is before its public release. A change of the API does not need to
  protect existing users: remove or rename the old form in the same change, with no deprecation warning and no period
  in which both forms work. A breaking change still needs the owner (see above), and the pull request lists what
  breaks.
- Class names: the library uses `map-jr-*`. Only the elements of a map of the compat entry also carry the
  `maplibregl-*` names (`cls`/`toggleClass` with the map as owner); a map of the main API has none. A map of the main
  API with `plugins` is a map of the compat entry and also carries them. Do not style or query by the `maplibregl-*`
  names.

## Size

Size is a main advantage of the library, and the owner watches the worker file in particular. Since 2026-11-14 a
fast time to idle (the map drawn and ready) comes before the size of the files that load up front. Think about both
in every change, and do not spend an hour to save 50 bytes.

- **Say what a change adds.** A pull request that changes `src/` gives the bytes (gzip) of each built file before and
  after, from `pnpm test:size`, and the line of each download that the check prints, which gives its size and its
  limit. A change that adds more than about 0.3 KB to a page script, or 1 KB to the worker file, says why the
  bytes are worth it.
- **Say what a change costs in speed.** A pull request that changes the start of a map or the work of each frame
  (the building of tiles, placement, a shader, the loop of frames) gives the time to idle and the script time of a
  frame before and after, from `pnpm bench` (relative numbers: no GPU). After a series of merges, the coordinator
  reads the results of the `Browsers` workflow and files a regression of speed as an issue.
- **Do not make a usual map wait for a request.** Code that a usual map needs at the start stays in the files that
  load up front, because each file loaded on demand is one more request before the map is ready. A change that makes
  the map idle sooner can add bytes, and its pull request gives the time to idle before and after.
- **Load on demand what only some maps need** (`import()`, as `src/page/hash.ts` and `src/tiles/pmtiles-info.ts` are). Code that
  only a developer needs goes into the development build (`src/page/mistakes.ts`). The build shortens the names of private
  class members and of the names in the shaders: declare members `private`, and name uniforms `u_...`.
- **The limits only catch an accident.** For each entry, `scripts/size-check.mjs` fails when the page script that
  loads up front and the worker file together are more than 42% of what MapLibre GL JS downloads (its page script, its
  worker and its CSS). The compat entry has 11 KB more for its own page script (the owner, 2026-12-15, #4656). The limit was 40% until the owner raised it to 42% (2026-12-16, #4757). The other built files have wide
  ceilings. There is no target below these limits (the owner, 2026-12-11, #2255). Keep each change as small as it can
  be, and do not rewrite working code to save a few bytes.
- **Savings are found in one later pass** (#2861), after the cluster issues of #2577 have merged and before the
  release 1.0, by one worker whose pull request has only that concern, and not in each pull request. Write a saving
  that you notice into the issue for that pass.

## Commands

`docs/development.md` has every command and what each one needs. `pnpm build` comes first: `pnpm test` (unit tests,
the expression and API floors, the size budgets, the examples, consistency), `pnpm test:vue`, `pnpm test:react` and
`pnpm test:render` (about ten minutes) need a build. `pnpm test:browser` and `pnpm test:loading` also need
`pnpm demo` running. `pnpm status` rewrites the status table in the README from the results of these. CI runs all of
them, and it does not run `pnpm test:cloudflare`. Run locally what your change can affect before you push.

## Checking work

- **Claim only what you verified.** Say "measured" or "ran" only for what you ran, and give the number. Say "not
  checked on a GPU" when that is the case.
- To find faults in common use, run real pages and plugins, not only the test suites. Three tools of
  `test/conformance/` compare the library with MapLibre GL JS and write `docs/ecosystem.md` when run with `--write`:
  `examples.mjs` (the example pages of the MapLibre documentation; about 30 minutes), `plugins.mjs` and `styles.mjs`.
- Do not run `node build.mjs` while a long run (render tests, example pages) reads `dist/`. Use a git worktree for
  parallel work.
- The tests use one tile worker in some places. A fault can need the usual number of workers to show. Also test
  with two maps on one page when you touch shared code.
- The development machine has no GPU: WebGL runs in software, so frame rates measured here are only relative.
  Real numbers come from the owner running `/bench` (an Apple M4 and an iPhone so far).
- Safari on iOS behaves differently from Chromium in places (canvas scaling, OffscreenCanvas in workers). Changes
  to image or canvas handling need a check on a device by the owner.
- **To show the owner a branch on a phone,** link to the preview of the docs site of its pull request, with the code
  to try in the playground, and say in the message what to try, step by step. "Showing a branch to the owner" in
  `docs/development.md` has the address of the preview, the tool that writes the link, and the pages that need the
  owner's Mac.
- For a larger change, ask for an independent review before merging: a reviewer that has not seen your reasoning,
  told to reproduce what it suspects. The reviews of 2026-11-12 found 25 reproducible faults this way.
