import {retryOnce} from '../utils/retry-once';

// The prerender draws the images of <MapJrImage> with requests to other servers, and one slow answer must not fail the
// build of the site (#5096). The render gives each request 10 s (`requestTimeout` of `renderToImage`), which both tries share.
export default defineNitroPlugin(() => {
    if (import.meta.prerender) globalThis.fetch = retryOnce(globalThis.fetch, 4000);
});
