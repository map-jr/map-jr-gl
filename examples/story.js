// Needs <div id="map"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const steps = [
  {text: 'The Rhine begins at Lake Toma, a small lake in the Swiss Alps.', view: {center: [8.6724, 46.6325], zoom: 13}},
  {text: 'Near Schaffhausen, the river falls 23 meters at the Rhine Falls.', view: {center: [8.6155, 47.6779], zoom: 14}},
  {text: 'At the Loreley, the river makes a sharp turn in a narrow valley.', view: {center: [7.729, 50.1394], zoom: 13}},
  {text: 'The river reaches the North Sea at Hook of Holland.', view: {center: [4.11, 51.98], zoom: 11}},
];

const container = document.getElementById('map');
container.style.cssText = 'position: sticky; top: 0; z-index: 1; height: 50vh';
const map = createMap(container, {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: steps[0].view,
  interactive: false,
  attribution: {compact: true},
});

const paragraphs = steps.map(({text}) => {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  paragraph.style.minHeight = '50vh';
  return paragraph;
});
container.after(...paragraphs);

// Calls back when a paragraph crosses a line in the lower half of the window.
const observer = new IntersectionObserver(entries => {
  const step = entries.find(entry => entry.isIntersecting);
  if (step) map.moveTo({...steps[paragraphs.indexOf(step.target)].view, fly: true, duration: 2000});
}, {root: document, rootMargin: '-75% 0px -25%'});
for (const paragraph of paragraphs) observer.observe(paragraph);
