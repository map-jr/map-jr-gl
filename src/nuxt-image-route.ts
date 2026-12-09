/**
 * The route `/_map-jr/**` of `<MapJrImage>` (#3395), which the module for Nuxt (src/nuxt.ts) adds to the server. It renders
 * only a hash that a server render of a page registered, and answers 404 for any other. The Nitro plugin
 * (src/nuxt-image-server.ts) gives each request the function that does it.
 */
// @ts-ignore: the virtual module `#imports` of Nitro, in the server of the application
import {defineEventHandler} from '#imports';

export default defineEventHandler((event: {context: {mapJrImage: {serve(): Promise<unknown>}}}) => event.context.mapJrImage.serve());
