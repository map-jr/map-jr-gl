// Answers before the request of the style is complete, as a render that gives up does (#5271): test/nuxt.mjs then renders the same style.
export default defineEventHandler(event => {
  event.context.mapJrFetch(String(getQuery(event).style)).catch(() => {});
  return 'left';
});
