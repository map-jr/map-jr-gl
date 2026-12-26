import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const steps = [
  {text: 'The Rhine begins at Lake Toma, a small lake in the Swiss Alps.', view: {center: [8.6724, 46.6325], zoom: 13}},
  {text: 'Near Schaffhausen, the river falls 23 meters at the Rhine Falls.', view: {center: [8.6155, 47.6779], zoom: 14}},
  {text: 'At the Loreley, the river makes a sharp turn in a narrow valley.', view: {center: [7.729, 50.1394], zoom: 13}},
  {text: 'The river reaches the North Sea at Hook of Holland.', view: {center: [4.11, 51.98], zoom: 11}},
];

export default function Story() {
  const map = useRef(null);
  const paragraphs = useRef([]);

  // Calls back when a paragraph crosses a line in the lower half of the window.
  function watchSteps() {
    const observer = new IntersectionObserver(entries => {
      const step = entries.find(entry => entry.isIntersecting);
      if (step) map.current?.moveTo({...steps[step.target.dataset.step].view, fly: true, duration: 2000});
    }, {root: document, rootMargin: '-75% 0px -25%'});
    for (const paragraph of paragraphs.current) observer.observe(paragraph);
  }

  return (
    <>
      <div style={{position: 'sticky', top: 0, zIndex: 1, height: '50vh'}}>
        <MapJr ref={map} mapStyle="https://styles.map-jr.org/1/elevation-zero.json" initialView={steps[0].view} interactive={false}
          attribution={{compact: true}} onLoad={watchSteps} />
      </div>
      {steps.map((step, i) => <p key={i} ref={p => { paragraphs.current[i] = p; }} data-step={i} style={{minHeight: '50vh'}}>{step.text}</p>)}
    </>
  );
}
