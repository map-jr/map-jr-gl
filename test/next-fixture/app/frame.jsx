'use client';
// The style has one layer and no request, so that the page does not need a network.
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]};

export default function Frame() {
    const [loaded, setLoaded] = useState(false);
    return <>
        <div id="frame" style={{width: 400, height: 300}}>
            <MapJr mapStyle={style} initialView={{center: [0, 0], zoom: 2}} onLoad={() => setLoaded(true)} />
        </div>
        <p id="state">{loaded ? 'loaded' : 'waiting'}</p>
    </>;
}
