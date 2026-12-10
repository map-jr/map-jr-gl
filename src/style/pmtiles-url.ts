/** Whether a source `url` names a PMTiles archive: it starts with `pmtiles://`, or its path (without query and hash) ends in `.pmtiles`. A URL of another custom protocol (`cog://https://…/a.pmtiles`) does not. */
export const isPmtiles = (url: string) => url.startsWith('pmtiles://') || !/^(?!https?:\/\/)[a-z][a-z0-9+.-]*:\/\//i.test(url) && /\.pmtiles$/i.test(url.split(/[?#]/)[0]);
