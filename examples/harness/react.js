// What a React form gets as `@map-jr/map-jr-gl/react` when the harness (mount.js) runs it: the entry itself, except that
// `MapJr` is a wrapper that gives each map that it makes to `nextMap()`. A React form keeps its map in its own state, so
// this is how the harness gets the map to return. Only imports from a .jsx file are sent here (the plugin
// `vueReactExamples` of scripts/examples-plugins.mjs), so the import below is the entry itself.
import {createElement, forwardRef} from 'react';
import {MapJr as Base} from '@map-jr/map-jr-gl/react';

export * from '@map-jr/map-jr-gl/react';

const waiting = [];
/** Resolves with the next map that a `MapJr` makes. */
export const nextMap = () => new Promise(resolve => waiting.push(resolve));

export const MapJr = forwardRef(function MapJr(props, ref) {
    return createElement(Base, {...props, ref: map => {
        if (map) for (const resolve of waiting.splice(0)) resolve(map);
        if (typeof ref === 'function') ref(map); else if (ref) ref.current = map;
    }});
});
