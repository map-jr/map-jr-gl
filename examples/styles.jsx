// The map fills its parent element, so give the parent a height.
import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, styles} from '@map-jr/map-jr-gl/controls';

const elevation = 'https://styles.map-jr.org/1/elevation.json';
// `colorSchemes` gives an entry a light and a dark picture. `terrain: null` and `relief: false` turn off the terrain,
// the hillshade and the labels of peaks of the style, so that the map loads no elevation tiles.
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {label: 'Elevation flat', style: elevation, terrain: null, globalState: {relief: false}, colorSchemes: true},
];
const initialView = {center: [7.6586, 45.9763], zoom: 11.8, pitch: 72, bearing: 30};

export default function StyleSwitcher() {
  // The component passes `mapStyle`, `terrain`, `globalState` and `colorScheme` again at each render. `onStyleChange` and
  // `onColorSchemeChange` keep the choice, so that the map keeps it.
  const [entry, setEntry] = useState(entries[0]);
  const [scheme, setScheme] = useState('auto');
  const controls = useMemo(() => [styles({entries, onStyleChange: setEntry}), navigation()], []);

  return <>
    <MapJr mapStyle={entry.style} terrain={entry.terrain} globalState={entry.globalState} colorScheme={scheme} onColorSchemeChange={setScheme}
      initialView={initialView} controls={controls} attribution={{compact: true}} />
    <p>{entry.label}, {scheme}</p>
  </>;
}
