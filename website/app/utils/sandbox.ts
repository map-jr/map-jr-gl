// The origin of the map frames (components/MapFrame.vue, utils/map-frame.ts). A map frame loads the frame page of
// website/sandbox/ from a host that is not the host of the site, and the iframe has the sandbox
// "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox". So the code of the reader runs at the
// origin of that host, which is not opaque (WebKit refuses geolocation to an opaque origin, #4459), and is not the origin
// of the site.
//
// What the code in a frame cannot reach, and why:
// - The page of the site (`parent.document`, `top.document`, its globals): the frame has another origin, so the
//   browser throws a SecurityError. The frame can only send messages, and MapFrame.vue reads only the messages of its
//   own frame with the origin below.
// - The storage of the site (`localStorage`, `sessionStorage`, IndexedDB, caches): storage is per origin.
// - The cookies of the site: the site sets no cookie, and a cookie that map-jr.org sets without `Domain` is not sent to
//   sandbox.map-jr.org. Do not set a cookie with `Domain=map-jr.org` on the site, because the frames would see it.
//   Locally the frame host is the other name of the loopback address (127.0.0.1 for localhost), because cookies do
//   not depend on the port.
// - The address of the page: the frame has no "allow-top-navigation", so Chromium and WebKit refuse to move the page
//   from the frame or from a popup that the frame opens. Firefox refuses it from the frame only: a popup that the frame
//   opens with window.open() (it keeps its `opener`) can set `opener.top.location`, with or without the flag
//   "allow-popups-to-escape-sandbox" (#4464, ran in Firefox). The flag stays, because the pages that the
//   attribution links of the map open (they have rel="noopener", so no `opener`) need to run outside the sandbox. So
//   in Firefox the code of a frame, such as the code of a shared /play link, can send the visitor to another address.
// The frames of one page share the frame origin, so the code of one example can reach another example on the same page.
// The site check (scripts/check.mjs, group 15) tests the page, the storage and the cookies.

/** The host of the frame page on the published site and on the previews of pull requests (website/sandbox/wrangler.jsonc). */
export const sandboxHost = 'https://sandbox.map-jr.org';

/**
 * The origin of the frame page for a page of the site at `page`. A local server (`pnpm dev`, scripts/serve.mjs) serves
 * the frame page on the next port, at the other name of the loopback address. Every other host uses sandbox.map-jr.org.
 */
export function sandboxOrigin(page: {hostname: string; port: string; protocol: string}): string {
    const other = page.hostname === 'localhost' ? '127.0.0.1' : page.hostname === '127.0.0.1' ? 'localhost' : '';
    if (!other) return sandboxHost;
    return `http://${other}:${Number(page.port || (page.protocol === 'https:' ? 443 : 80)) + 1}`;
}
