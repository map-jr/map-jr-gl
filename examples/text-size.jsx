// The map fills its parent element, so give the parent a height. The labels follow the root font size of the
// page: 20 pixels draw them 1.25 times as large as the style's 16. A line of text below the map has that font size
// and names the factor.
import {useEffect, useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const view = {center: [-73.9855, 40.758], zoom: 15};

export default function TextSizeMap() {
  const [scale, setScale] = useState(1);
  const readout = useRef(null);
  useEffect(() => {
    // The line changes its size when the root font size changes. The observer also runs once at the start.
    const observer = new ResizeObserver(() => {
      setScale(parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
    });
    observer.observe(readout.current);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <MapJr mapStyle={style} initialView={view} scaleFactor={scale} />
      {/* `1rem` is the root font size, which follows the browser's default font size unless the page's CSS sets it. */}
      <p ref={readout} style={{fontSize: '1rem'}}>Label scale: {scale}</p>
    </>
  );
}
