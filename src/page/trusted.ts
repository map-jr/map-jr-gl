// Trusted Types (#2763). A page with `require-trusted-types-for 'script'` accepts in `innerHTML`, `DOMParser`,
// `new Worker` and `importScripts` only a value that a policy made. The library makes its own policy `map-jr-gl` for
// its icons, for the parse of the attribution (the parsed document is inert, and only its text and http(s) links are
// copied) and for the URLs of its own worker files. A policy that the page gives with `setTrustedTypesPolicy` (compat
// entry) takes its place, and it is the only one that `Popup.setHTML` uses, because that HTML comes from the page.

/** The two methods of a Trusted Types policy that the library calls. */
export interface TrustedTypesPolicy {createHTML(input: string): unknown; createScriptURL(input: string): unknown}

let page: TrustedTypesPolicy | undefined, own: TrustedTypesPolicy | null | undefined;
/** Sets the policy of the page (`setTrustedTypesPolicy` of the compat entry), or removes it with `undefined`. */
export const setPagePolicy = (policy?: TrustedTypesPolicy) => { page = policy; };
/** The policy of the page, or the library's own one (null where the browser has no Trusted Types or the page forbids the name). */
const policy = () => {
    if (page) return page;
    if (own === undefined) {
        try { own = (globalThis as {trustedTypes?: {createPolicy(name: string, rules: object): TrustedTypesPolicy}}).trustedTypes?.createPolicy('map-jr-gl', {createHTML: (s: string) => s, createScriptURL: (s: string) => s}) ?? null; } catch { own = null; }
    }
    return own;
};
/** The library's own HTML (an icon), or the untrusted HTML that the attribution sanitizer parses, for a sink of HTML. */
export const trustedHTML = (html: string) => (policy()?.createHTML(html) ?? html) as string;
/** A URL of the library's own worker code, for `new Worker` and `importScripts`. */
export const trustedScriptURL = (url: string) => (policy()?.createScriptURL(url) ?? url) as string;
/**
 * Sets HTML of the page (`Popup.setHTML`) as the content of `el`: only the page's policy makes it trusted. A `TrustedHTML`
 * passes as it is. A string without a policy on a page that requires Trusted Types fails with a message that says what to do.
 */
export const setPageHTML = (el: Element, html: string) => {
    if (typeof html !== 'string' || page) { el.innerHTML = (typeof html === 'string' ? page!.createHTML(html) : html) as string; return; }
    try { el.innerHTML = html; } catch (err) {
        throw new TypeError('[map-jr-gl] E2763 Popup.setHTML(): this page requires Trusted Types, and the HTML is a string. Pass a TrustedHTML from a policy of the page, or call setTrustedTypesPolicy() of @map-jr/map-jr-gl/maplibre-compat with that policy first.', {cause: err});
    }
};
