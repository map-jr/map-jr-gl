// What src/vue.ts loads with `import()`. A module that a file loads with `import()` gets a namespace object, which the
// bundler builds with a helper in a chunk of its own. When src/vue.ts imported src/page/host.ts itself, the chunk of
// host.ts had that object, and every page of the main entry loaded the helper's chunk up front: one more request and
// about 200 bytes. This file is a chunk of its own that only names the exports, and it loads the chunks of the map
// and of host.ts in one round, as the chunk of host.ts did (#2861).
export {makeMap, defaultPin, watchHover} from './host.ts';
