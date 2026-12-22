'use client';
// The style has one layer and no request, so that the page does not need a network. The point of `data` needs a part of the
// worker, which the bundler must copy and the worker must find (#5089).
import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]};

const data = {dots: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}};
const layers = [{id: 'dots', type: 'circle', source: 'dots', paint: {'circle-radius': 20}}];

export default function Frame() {
    const map = useRef(null), [dots, setDots] = useState(0);
    const [loaded, setLoaded] = useState(false);
    return <>
        <div id="frame" style={{width: 400, height: 300}}>
            <MapJr ref={map} mapStyle={style} initialView={{center: [0, 0], zoom: 2}} data={data} layers={layers}
                onIdle={async () => setDots((await map.current.queryFeatures({layers: ['dots']})).length)} onLoad={() => setLoaded(true)} />
        </div>
        <p id="state">{loaded ? 'loaded' : 'waiting'}</p>
        <p id="dots">{dots}</p>
    </>;
}
