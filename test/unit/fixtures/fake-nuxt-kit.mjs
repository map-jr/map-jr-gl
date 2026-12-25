// A stand-in for @nuxt/kit: it records what the module registers (test/unit/nuxt.test.ts).
export const calls = {components: [], imports: [], plugins: [], templates: []};
export const defineNuxtModule = def => def;
export const addComponent = c => calls.components.push(c);
export const addImports = list => calls.imports.push(...list);
export const hasNuxtModule = (name, nuxt) => (nuxt.options.modules || []).includes(name);
export const addPluginTemplate = p => calls.plugins.push(p);
export const addTemplate = t => { calls.templates.push(t); return {...t, dst: '/build/' + t.filename}; };
