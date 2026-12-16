// The section "Flights" of the home page (components/home/HomeDemo.vue): a replay of real air traffic over New York, in
// which each aircraft is a point of a live source. This module loads with `import()` when the visitor turns the section on,
// and the data (public/home/flights.json: adsb.lol, 2026-12-11, 22:00 to 22:15 UTC, every 10 s) loads then too.
//
// The map does the motion: the live source `planes` glides each plane to its new position and moves it on at its speed
// and heading (`extrapolate`), and `follow` keeps the camera on the plane that the visitor clicked. The model is the local
// demo of the flights (#4592).
//
// The planes fly at their altitude (#4694, a draft of maplibre/maplibre-style-spec#1993). Each source has
// `heightMode: 'absolute'`, and each point and each point of a track has the altitude in meters as its third coordinate:
// the tracks and the circles stand at that height. A symbol does not read the third coordinate, so the icons and the
// callsigns are lifted as high by `symbol-height-offset`.
import {flightAttribution} from './home-scenes';

const M_PER_DEG = 111320;
/** The height of an altitude of ADS-B (feet above sea level, below 0 on the ground) in meters above sea level. */
const metersOf = (alt: number) => alt < 0 ? 0 : alt * 0.3048;
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

// ---------------------------------------------------------------------------------------------------------------
// What the codes mean.
const AIRLINES: Record<string, string> = {
  AAL: 'American Airlines', DAL: 'Delta Air Lines', UAL: 'United Airlines', JBU: 'JetBlue', SWA: 'Southwest Airlines', NKS: 'Spirit Airlines',
  FFT: 'Frontier Airlines', AAY: 'Allegiant Air', MXY: 'Breeze Airways', SCX: 'Sun Country', ASA: 'Alaska Airlines', HAL: 'Hawaiian Airlines',
  RPA: 'Republic Airways', EDV: 'Endeavor Air', JIA: 'PSA Airlines', PDT: 'Piedmont Airlines', ENY: 'Envoy Air', ASH: 'Mesa Airlines',
  GJS: 'GoJet Airlines', UCA: 'CommuteAir', SKW: 'SkyWest Airlines', KAP: 'Cape Air', EJA: 'NetJets', LXJ: 'Flexjet', WUP: 'Wheels Up',
  JZA: 'Jazz (Air Canada Express)', ACA: 'Air Canada', ROU: 'Air Canada Rouge', WJA: 'WestJet', TAP: 'TAP Air Portugal', THY: 'Turkish Airlines',
  IBE: 'Iberia', BAW: 'British Airways', VIR: 'Virgin Atlantic', AFR: 'Air France', KLM: 'KLM', DLH: 'Lufthansa', SWR: 'Swiss', AUA: 'Austrian',
  EIN: 'Aer Lingus', ICE: 'Icelandair', SAS: 'SAS', LOT: 'LOT Polish Airlines', ITY: 'ITA Airways', ELY: 'El Al', UAE: 'Emirates', QTR: 'Qatar Airways',
  ETD: 'Etihad', SVA: 'Saudia', AIC: 'Air India', KAL: 'Korean Air', ANA: 'All Nippon Airways', JAL: 'Japan Airlines', CPA: 'Cathay Pacific',
  AMX: 'Aeroméxico', CMP: 'Copa Airlines', AVA: 'Avianca', GTI: 'Atlas Air', FDX: 'FedEx', UPS: 'UPS Airlines', RCH: 'US Air Force (Air Mobility Command)',
  PAT: 'US Army (Priority Air Transport)', CAP: 'Civil Air Patrol', BOX: 'AeroLogic', ETH: 'Ethiopian Airlines', RAM: 'Royal Air Maroc',
  KQA: 'Kenya Airways', TAM: 'LATAM Brasil', LAN: 'LATAM', ARG: 'Aerolíneas Argentinas', AZU: 'Azul', GLO: 'Gol', VIV: 'Viva Aerobus', VOI: 'Volaris',
  CCA: 'Air China', CES: 'China Eastern', CSN: 'China Southern', EVA: 'EVA Air', CAL: 'China Airlines', PAL: 'Philippine Airlines', SIA: 'Singapore Airlines',
  QFA: 'Qantas', ANZ: 'Air New Zealand', BEL: 'Brussels Airlines', FIN: 'Finnair', NAX: 'Norwegian', EWG: 'Eurowings', CFG: 'Condor',
  POE: 'Porter Airlines', TSC: 'Air Transat', SWG: 'Sunwing', JSX: 'JSX', MTN: 'Mountain Air Cargo', ABX: 'ABX Air', ATN: 'Air Transport International',
  CKS: 'Kalitta Air', CLX: 'Cargolux', NCR: 'National Airlines', OAE: 'Omni Air International', AJT: 'Amerijet', GPD: 'Tradewind Aviation',
};
const TYPES: Record<string, string> = {
  A319: 'Airbus A319', A320: 'Airbus A320', A321: 'Airbus A321', A20N: 'Airbus A320neo', A21N: 'Airbus A321neo', A332: 'Airbus A330-200',
  A333: 'Airbus A330-300', A339: 'Airbus A330-900neo', A359: 'Airbus A350-900', A35K: 'Airbus A350-1000', A388: 'Airbus A380', BCS1: 'Airbus A220-100',
  BCS3: 'Airbus A220-300', B712: 'Boeing 717', B737: 'Boeing 737-700', B738: 'Boeing 737-800', B739: 'Boeing 737-900', B38M: 'Boeing 737 MAX 8',
  B39M: 'Boeing 737 MAX 9', B752: 'Boeing 757-200', B753: 'Boeing 757-300', B762: 'Boeing 767-200', B763: 'Boeing 767-300', B764: 'Boeing 767-400',
  B772: 'Boeing 777-200', B77L: 'Boeing 777-200LR', B77W: 'Boeing 777-300ER', B788: 'Boeing 787-8', B789: 'Boeing 787-9', B78X: 'Boeing 787-10',
  B744: 'Boeing 747-400', B748: 'Boeing 747-8', E135: 'Embraer ERJ 135', E145: 'Embraer ERJ 145', E170: 'Embraer 170', E75L: 'Embraer 175',
  E75S: 'Embraer 175', E190: 'Embraer 190', E195: 'Embraer 195', E55P: 'Embraer Phenom 300', E50P: 'Embraer Phenom 100', CRJ2: 'Bombardier CRJ200',
  CRJ7: 'Bombardier CRJ700', CRJ9: 'Bombardier CRJ900', DH8D: 'De Havilland Dash 8-400', CL30: 'Bombardier Challenger 300', CL35: 'Bombardier Challenger 350',
  CL60: 'Bombardier Challenger 600', GLEX: 'Bombardier Global Express', GL5T: 'Bombardier Global 5000', GL7T: 'Bombardier Global 7500', GLF4: 'Gulfstream IV',
  GLF5: 'Gulfstream V', GLF6: 'Gulfstream G650', GA6C: 'Gulfstream G600', C25A: 'Cessna Citation CJ2', C25B: 'Cessna Citation CJ3', C25C: 'Cessna Citation CJ4',
  C56X: 'Cessna Citation Excel', C68A: 'Cessna Citation Latitude', C700: 'Cessna Citation Longitude', C750: 'Cessna Citation X', C510: 'Cessna Citation Mustang',
  C172: 'Cessna 172 Skyhawk', C182: 'Cessna 182 Skylane', C150: 'Cessna 150', C152: 'Cessna 152', C206: 'Cessna 206', C208: 'Cessna 208 Caravan',
  C402: 'Cessna 402', P28A: 'Piper PA-28 Cherokee', P28R: 'Piper PA-28R Arrow', PA34: 'Piper PA-34 Seneca', PA46: 'Piper PA-46', SR20: 'Cirrus SR20',
  SR22: 'Cirrus SR22', SF50: 'Cirrus Vision Jet', BE36: 'Beechcraft Bonanza', BE20: 'Beechcraft King Air 200', BE9L: 'Beechcraft King Air 90',
  B350: 'Beechcraft King Air 350', PC12: 'Pilatus PC-12', PC24: 'Pilatus PC-24', M20P: 'Mooney M20', DA40: 'Diamond DA40', DA42: 'Diamond DA42',
  H60: 'Sikorsky UH-60 Black Hawk', H47: 'Boeing CH-47 Chinook', S76: 'Sikorsky S-76', EC45: 'Airbus H145', EC35: 'Airbus H135', R44: 'Robinson R44',
  R22: 'Robinson R22', AS50: 'Airbus H125', B407: 'Bell 407', B06: 'Bell 206', A109: 'Leonardo AW109', A139: 'Leonardo AW139', C30J: 'Lockheed C-130J Super Hercules',
  C5M: 'Lockheed C-5M Super Galaxy', C17: 'Boeing C-17 Globemaster III', K35R: 'Boeing KC-135 Stratotanker', HDJT: 'HondaJet', FA50: 'Dassault Falcon 50',
  F900: 'Dassault Falcon 900', F2TH: 'Dassault Falcon 2000', FA7X: 'Dassault Falcon 7X', LJ45: 'Learjet 45', LJ60: 'Learjet 60', BE40: 'Beechjet 400',
  DISC: 'Schempp-Hirth Discus (glider)',
};
/** Airports for the line of a followed flight ("Descending toward LaGuardia"). */
const AIRPORTS = ([
  ['JFK', 'New York JFK', -73.7781, 40.6413], ['LGA', 'LaGuardia', -73.874, 40.7769], ['EWR', 'Newark', -74.1745, 40.6895],
  ['TEB', 'Teterboro', -74.0608, 40.8501], ['HPN', 'White Plains', -73.7076, 41.067], ['ISP', 'Islip', -73.1002, 40.7952],
  ['FRG', 'Farmingdale', -73.4134, 40.7288], ['MMU', 'Morristown', -74.4149, 40.7994], ['SWF', 'Stewart', -74.1048, 41.5041],
  ['PHL', 'Philadelphia', -75.2424, 39.8744], ['TTN', 'Trenton', -74.8135, 40.2767], ['ACY', 'Atlantic City', -74.5772, 39.4576],
  ['ABE', 'Allentown', -75.4404, 40.6524], ['BDL', 'Hartford', -72.6832, 41.9389], ['HVN', 'New Haven', -72.8868, 41.2637],
  ['PVD', 'Providence', -71.4282, 41.724], ['BOS', 'Boston Logan', -71.0096, 42.3656], ['ALB', 'Albany', -73.8017, 42.7483],
  ['BWI', 'Baltimore', -76.6683, 39.1754], ['DCA', 'Washington National', -77.0402, 38.8512], ['IAD', 'Washington Dulles', -77.4565, 38.9531],
] as [string, string, number, number][]).map(([code, name, lon, lat]) => ({code, name, lon, lat}));

// ---------------------------------------------------------------------------------------------------------------
// Colors by altitude. BANDS[i][0] is the lowest altitude of band i (band 0 is on the ground).
export const BANDS: [number, string?][] = [[-Infinity, '#7d8799'], [0, '#ff3d5a'], [2000, '#ff6a2a'], [5000, '#ff9a1f'], [10000, '#ffd21a'], [15000, '#b6f23a'],
  [20000, '#3ff08a'], [25000, '#1fe0d6'], [30000, '#3bb0ff'], [35000, '#6f7bff'], [40000, '#c56bff'], [Infinity]];
const band = (alt: number) => alt < 0 ? 0 : BANDS.findIndex((b, i) => i > 0 && alt >= b[0] && alt < BANDS[i + 1]![0]);
export const colorOf = (alt: number) => BANDS[band(alt)]![1]!;

// ---------------------------------------------------------------------------------------------------------------
// The icons: a silhouette for each kind of aircraft, seen from above with the nose up, in a box of 32 × 32.
const CLASS_OF_TYPE: Record<string, string> = {};
for (const [kind, list] of Object.entries({
  quad: 'A388 B744 B748 B742 B74S A343 A346 K35R E3TF',
  airlifter: 'C5M C17 C30J C130 A400 C160 C27J',
  wide: 'A306 A310 A332 A333 A338 A339 A359 A35K B762 B763 B764 B772 B77L B77W B778 B779 B788 B789 B78X MD11 DC10 KC46',
  narrow: 'A318 A319 A320 A321 A19N A20N A21N B712 B732 B733 B734 B735 B736 B737 B738 B739 B37M B38M B39M B3XM B752 B753 BCS1 BCS3 E170 E75L E75S E190 E195 E290 E295 MD82 MD83 MD88 MD90',
  regional: 'CRJ1 CRJ2 CRJ7 CRJ9 CRJX E135 E145 E45X F100 F70',
  bizjet: 'GLEX GL5T GL7T GLF4 GLF5 GLF6 GA5C GA6C GA7C GA8C G280 GALX ASTR C25A C25B C25C C25M C501 C510 C525 C550 C560 C56X C650 C680 C68A C700 C750 CL30 CL35 CL60 E50P E55P E545 E550 FA10 FA20 FA50 FA7X FA8X F900 F2TH LJ35 LJ40 LJ45 LJ60 LJ75 BE40 PRM1 HDJT SF50 H25B PC24 EA50',
  turboprop: 'DH8A DH8B DH8C DH8D AT43 AT45 AT72 AT75 AT76 BE20 BE30 BE9L BE9T B350 B190 BE99 BE58 BE55 BE76 C310 C340 C402 C414 C421 C441 PA31 PA34 PA44 DA42 DA62 P68 SW4 D328 E120 SF34 JS41 C212',
  heli: 'H60 S76 S92 EC20 EC30 EC35 EC45 EC55 EC75 H160 R22 R44 R66 AS50 AS55 AS65 B06 B407 B412 B429 B505 A109 A119 A139 A169 A189 MD52 MD60 UH1 H64 V22',
  chinook: 'H47 H46',
  glider: 'DISC LS8 ASK21 ASK13 DG80 DG1T ARCP GLID DUOD VENT NIMB',
})) for (const code of list.split(' ')) CLASS_OF_TYPE[code] = kind;
const CLASS_OF_CATEGORY: Record<string, string> = {A1: 'prop', A2: 'bizjet', A3: 'narrow', A4: 'narrow', A5: 'wide', A6: 'bizjet', A7: 'heli', B1: 'glider', B4: 'glider'};
const CLASSES: Record<string, {label: string; size: number}> = {
  narrow: {label: 'Narrow-body jet', size: 1}, wide: {label: 'Wide-body jet', size: 1.25}, quad: {label: 'Four-engine jet', size: 1.4},
  airlifter: {label: 'Military airlifter', size: 1.3}, regional: {label: 'Regional jet', size: 0.88}, bizjet: {label: 'Business jet', size: 0.78},
  turboprop: {label: 'Turboprop', size: 0.85}, prop: {label: 'Light aircraft', size: 0.7}, heli: {label: 'Helicopter', size: 0.85},
  chinook: {label: 'Twin-rotor helicopter', size: 1.05}, glider: {label: 'Glider', size: 0.85},
};
type Aircraft = {hex: string; flight: string; reg: string; type: string; cat: string; mil: boolean};
const classOf = (a: Aircraft) => CLASS_OF_TYPE[a.type] ?? CLASS_OF_CATEGORY[a.cat] ?? 'narrow';
const sizeOf = (a: Aircraft) => CLASSES[classOf(a)]!.size * (a.type === 'C5M' || a.type === 'A388' ? 1.15 : 1);

const ink = 'stroke="#05070d" stroke-width="1" stroke-linejoin="round"';
const pods = (list: [number, number, number, number][]) => list.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}"/><rect x="${32 - x - w}" y="${y}" width="${w}" height="${h}" rx="${w / 2}"/>`).join('');
const plane = (body: string, extra = '') => `<svg viewBox="0 0 32 32"><g fill="{{color}}" ${ink}><path d="${body}"/>${extra}</g></svg>`;
const rotor = (d: string) => `<path fill="none" stroke="#05070d" stroke-width="2.6" stroke-linecap="round" d="${d}"/><path fill="none" stroke="{{color}}" stroke-width="1.3" stroke-linecap="round" d="${d}"/>`;
const WIDE = 'M16 1C17.8 1 18 3.5 18 5.5L18 12 31 19 31 20.8 18 17.5 17.7 25 22.5 27.8 22.5 29.2 16.7 28.2 16 30.5 15.3 28.2 9.5 29.2 9.5 27.8 14.3 25 14 17.5 1 20.8 1 19 14 12 14 5.5C14 3.5 14.2 1 16 1Z';
const SHAPES: Record<string, string> = {
  narrow: plane('M16 1.5C17.4 1.5 17.6 3.5 17.6 5L17.6 11.5 30 18.5 30 20 17.6 16.8 17.4 24.5 21.5 27.3 21.5 28.6 16.6 27.6 16 29.5 15.4 27.6 10.5 28.6 10.5 27.3 14.6 24.5 14.4 16.8 2 20 2 18.5 14.4 11.5 14.4 5C14.4 3.5 14.6 1.5 16 1.5Z', pods([[9.2, 11.6, 2, 4]])),
  wide: plane(WIDE, pods([[8.4, 11.8, 2.6, 4.6]])),
  quad: plane(WIDE, pods([[10.2, 11.4, 2.2, 4], [5.2, 14, 2.2, 3.8]])),
  airlifter: plane('M16 1.5C18 1.5 18.3 4 18.3 6L18.3 11 31 14.6 31 16.6 18.3 15.4 18 24 23.5 25.3 23.5 27.3 16.8 27 16 29.5 15.2 27 8.5 27.3 8.5 25.3 14 24 13.7 15.4 1 16.6 1 14.6 13.7 11 13.7 6C13.7 4 14 1.5 16 1.5Z',
    pods([[9.4, 10.4, 2.2, 4.2], [4.4, 11.8, 2.2, 4]])),
  regional: plane('M16 2C17.1 2 17.3 3.8 17.3 5L17.3 13 28.5 17.5 28.5 18.8 17.3 17 17.2 25.5 21 27.5 21 28.8 16.5 28 16 29.5 15.5 28 11 28.8 11 27.5 14.8 25.5 14.7 17 3.5 18.8 3.5 17.5 14.7 13 14.7 5C14.7 3.8 14.9 2 16 2Z', pods([[12.1, 19.4, 2.2, 4.4]])),
  bizjet: plane('M16 3C17 3 17.2 5 17.2 6.5L17.2 13.5 26.5 19 26.5 20.3 17.2 18 17 24.5 20.5 27.2 20.5 28.3 16.4 27.6 16 29 15.6 27.6 11.5 28.3 11.5 27.2 15 24.5 14.8 18 5.5 20.3 5.5 19 14.8 13.5 14.8 6.5C14.8 5 15 3 16 3Z', pods([[12.5, 19.2, 2, 3.8]])),
  turboprop: plane('M16 3C17 3 17.3 4.8 17.3 6L17.3 12 30 12.6 30 14.6 17.3 15.2 17.1 25 21.5 25.8 21.5 27.5 16.4 27.2 16 29 15.6 27.2 10.5 27.5 10.5 25.8 14.9 25 14.7 15.2 2 14.6 2 12.6 14.7 12 14.7 6C14.7 4.8 15 3 16 3Z',
    pods([[8.8, 9.6, 2.4, 7.2]]) + '<rect x="6.8" y="8.8" width="6.4" height="1" rx=".5"/><rect x="18.8" y="8.8" width="6.4" height="1" rx=".5"/>'),
  prop: plane('M15 5.5L17 5.5 17.3 9 29 9.4 29 12.2 17.2 12.6 16.8 23 20.5 23.6 20.5 26 16 26.4 11.5 26 11.5 23.6 15.2 23 14.8 12.6 3 12.2 3 9.4 14.7 9Z', '<rect x="12.3" y="3.8" width="7.4" height="1.1" rx=".55"/>'),
  glider: plane('M15.4 6C15.4 4.6 16.6 4.6 16.6 6L16.7 12 31.5 12.8 31.5 13.9 16.7 14.3 16.4 26 19.5 26.6 19.5 27.8 16 28.2 12.5 27.8 12.5 26.6 15.6 26 15.3 14.3 0.5 13.9 0.5 12.8 15.3 12Z'),
  heli: `<svg viewBox="0 0 32 32">${rotor('M6 5l20 15M26 5L6 20')}<g fill="{{color}}" ${ink}><path d="M16 8a4.5 4.5 0 0 1 4.5 4.5v1.6a4.5 4.5 0 0 1-3.3 4.3v7.6h2.8v1.9h-8v-1.9h2.8v-7.6a4.5 4.5 0 0 1-3.3-4.3v-1.6A4.5 4.5 0 0 1 16 8z"/></g></svg>`,
  chinook: `<svg viewBox="0 0 32 32">${rotor('M8 2l16 10M24 2L8 12M8 20l16 10M24 20L8 30')}<g fill="{{color}}" ${ink}><rect x="13.2" y="3.5" width="5.6" height="25" rx="2.8"/></g></svg>`,
};
/**
 * The images for `images` of the description: one for each shape and each band of altitude, named like `wide-7`. The
 * colors are filled here, because an image that is a template draws nothing on a live source (#4585).
 */
export const images: Record<string, string> = {};
for (const [shape, svg] of Object.entries(SHAPES)) BANDS.slice(0, -1).forEach(([, color], i) => { images[`${shape}-${i}`] = svg.replaceAll('{{color}}', color!); });

// ---------------------------------------------------------------------------------------------------------------
// What the card says about an aircraft.
const nameOf = (a: Aircraft) => a.flight || a.reg || a.hex.toUpperCase();
const airlineOf = (a: Aircraft) => {
  const icao = /^[A-Z]{3}\d/.test(a.flight) ? a.flight.slice(0, 3) : '';
  return AIRLINES[icao] ?? (a.mil ? 'Military' : a.reg ? `Registered ${a.reg}` : '');
};
const typeName = (a: Aircraft) => TYPES[a.type] ?? (a.type || CLASSES[classOf(a)]!.label);

type State = {hex: string; lon: number; lat: number; alt: number; gs: number; trk: number; vr: number; speed: number; heading: number};
const distanceKm = (lon1: number, lat1: number, lon2: number, lat2: number) => Math.hypot((lon2 - lon1) * Math.cos(lat1 * Math.PI / 180), lat2 - lat1) * 111.32;
function nearestAirport(s: State, km: number) {
  let best: typeof AIRPORTS[number] | null = null, bestD = km;
  for (const p of AIRPORTS) { const d = distanceKm(s.lon, s.lat, p.lon, p.lat); if (d < bestD) { best = p; bestD = d; } }
  return best && {...best, km: bestD};
}
function storyOf(s: State) {
  const here = nearestAirport(s, 5);
  if (s.alt < 0) return s.gs > 3 ? `Taxiing${here ? ` at ${here.name}` : ''}` : `On the ground${here ? ` at ${here.name}` : ''}`;
  const ap = nearestAirport(s, 40), where = ap ? `${Math.round(ap.km)} km from ${ap.code}` : '';
  if (s.vr < -400 && s.alt < 12000 && ap) return `Descending toward ${ap.name}`;
  if (s.vr > 400 && s.alt < 15000) return `Climbing out${where ? `, ${where}` : ''}`;
  if (s.alt > 28000) return `Cruising at flight level ${Math.round(s.alt / 100)}`;
  return where ? `Heading ${Math.round(s.trk)}°, ${where}` : `Heading ${Math.round(s.trk)}°`;
}

// ---------------------------------------------------------------------------------------------------------------
/** The data of the replay: the aircraft and their positions, each as [frame, lon, lat, altitude, ground speed, track, vertical rate]. */
export type FlightData = {start: number; step: number; frames: number; aircraft: (Aircraft & {p: number[][]})[]};

/**
 * The replay. Each poll answers with the positions at that moment of the replay, interpolated between the snapshots. The
 * time of the replay runs `speedUp` times faster than real time, and at its end the replay starts again.
 */
export function replayFeed(DATA: FlightData, speedUp = 4) {
  const STEP = DATA.step, LENGTH = (DATA.frames - 1) * STEP, tracks = new Map<string, number[][]>(), info = new Map<string, Aircraft>();
  for (const a of DATA.aircraft) {
    info.set(a.hex, {hex: a.hex, flight: a.flight, reg: a.reg, type: a.type, cat: a.cat, mil: a.mil});
    tracks.set(a.hex, a.p);
  }
  return {
    info, t: 0, loop: 0, speedUp, interval: 1000,
    sample(hex: string, t: number): State | null {
      const p = tracks.get(hex), f = t / STEP;
      if (!p || f < p[0]![0]! || f > p.at(-1)![0]! + 0.5) return null;
      let lo = 0, hi = p.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (p[mid]![0]! <= f) lo = mid; else hi = mid - 1; }
      const A = p[lo]!, B = p[lo + 1];
      if (!B || B[0]! - A[0]! > 3) {
        // A gap in the reception, or the end of the track: hold the last position briefly, then the aircraft is gone.
        if (f - A[0]! > 0.5) return null;
        return {hex, lon: A[1]!, lat: A[2]!, alt: A[3]!, gs: A[4]!, trk: A[5]!, vr: A[6]!, speed: 0, heading: A[5]!};
      }
      const u = (f - A[0]!) / (B[0]! - A[0]!), lerp = (i: number) => A[i]! + (B[i]! - A[i]!) * u, dTrk = ((B[5]! - A[5]! + 540) % 360) - 180;
      // The velocity of the chord between the two snapshots, so that the map moves the plane on along the same line.
      const cos = Math.cos(A[2]! * Math.PI / 180), dx = (B[1]! - A[1]!) * cos * M_PER_DEG, dy = (B[2]! - A[2]!) * M_PER_DEG, dt = (B[0]! - A[0]!) * STEP;
      const ground = (u < 0.5 ? A[3]! : B[3]!) < 0;
      return {hex, lon: lerp(1), lat: lerp(2), alt: ground ? -1 : Math.max(0, lerp(3)), gs: lerp(4), trk: (A[5]! + dTrk * u + 360) % 360, vr: lerp(6),
        speed: Math.hypot(dx, dy) / dt * this.speedUp, heading: (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360};
    },
    poll() {
      const states: State[] = [];
      for (const hex of tracks.keys()) { const s = this.sample(hex, this.t); if (s) states.push(s); }
      return {time: DATA.start + this.t, states};
    },
    /** Moves the clock of the replay on after a poll. At its end the replay starts again (returns true). */
    advance() {
      this.t += this.speedUp;
      if (this.t <= LENGTH) return false;
      this.t = 0; this.loop++;
      return true;
    },
    /** The positions so far, as [time, lon, lat, height in meters]. */
    history(hex: string) {
      const f = this.t / STEP, out: [number, number, number, number][] = [];
      for (const p of tracks.get(hex) ?? []) { if (p[0]! > f) break; out.push([DATA.start + p[0]! * STEP, p[1]!, p[2]!, metersOf(p[3]!)]); }
      return out;
    },
    predict(hex: string, seconds: number) { return this.sample(hex, Math.min(LENGTH, this.t + seconds * this.speedUp)); },
    id(hex: string) { return `${hex}#${this.loop}`; },
  };
}
export type Feed = ReturnType<typeof replayFeed>;

// ---------------------------------------------------------------------------------------------------------------
// The description.
const empty = {type: 'FeatureCollection', features: []};
// The followed plane is drawn by the source `focus` alone. Its copy in `planes` is hidden, because the two would stand
// apart while that copy still glides from its last position. (`focus` is a string: a number would glide from 1 to 0.)
const SHOWN = ['!=', ['get', 'focus'], 'yes'];
const TEXT = ['system-ui Semibold', 'Segoe UI Semibold', 'Roboto Medium', 'sans-serif'];
const glide = 1000, extrapolate = 3000;

function makeParts(dark: boolean) {
  return {
    sources: {
      planes: {type: 'geojson', attribution: flightAttribution, heightMode: 'absolute', live: {glide, extrapolate}},
      focus: {type: 'geojson', heightMode: 'absolute', live: {glide, extrapolate}},
      tracks: {type: 'geojson', heightMode: 'absolute'},
      path: {type: 'geojson', heightMode: 'absolute'},
    },
    layers: [
      // (The tracks end where each plane was at the poll before, so they fade out where the gap to the plane would show.)
      {id: 'flight-tracks', type: 'line', source: 'tracks', maxzoom: 11.5, layout: {'line-cap': 'round', 'line-join': 'round'},
        paint: {'line-color': ['get', 'color'], 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.7, 9, 1.4, 11, 1.8],
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 9.5, dark ? 0.42 : 0.6, 11.5, 0]}},
      {id: 'flight-path-glow', type: 'line', source: 'path', layout: {'line-cap': 'round', 'line-join': 'round'},
        paint: {'line-color': ['get', 'color'], 'line-width': 12, 'line-blur': 9, 'line-opacity': 0.4}},
      {id: 'flight-path', type: 'line', source: 'path', layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': ['get', 'color'], 'line-width': 3.2}},
      {id: 'flight-glow', type: 'circle', source: 'planes',
        paint: {'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 4, 8, 9, 12, 16], 'circle-color': ['get', 'color'], 'circle-blur': 1, 'circle-opacity': ['case', SHOWN, dark ? 0.3 : 0.18, 0]}},
      {id: 'flight-ring', type: 'circle', source: 'focus',
        paint: {'circle-radius': 16, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': ['get', 'color'], 'circle-stroke-width': 2.5}},
      {id: 'flight-planes', type: 'symbol', source: 'planes',
        layout: {'symbol-height-offset': ['get', 'h'], 'symbol-height-anchor': 'absolute', 'icon-image': ['get', 'icon'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 4, ['*', 0.5, ['get', 'size']], 8, ['*', 0.8, ['get', 'size']], 12, ['*', 1.25, ['get', 'size']]],
          'icon-rotate': ['get', 'rot'], 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true},
        paint: {'icon-opacity': ['case', SHOWN, 1, 0]}},
      {id: 'flight-focus', type: 'symbol', source: 'focus',
        layout: {'symbol-height-offset': ['get', 'h'], 'symbol-height-anchor': 'absolute', 'icon-image': ['get', 'icon'], 'icon-size': ['*', 1.5, ['get', 'size']], 'icon-rotate': ['get', 'rot'], 'icon-rotation-alignment': 'map',
          'icon-pitch-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true}},
      {id: 'flight-callsigns', type: 'symbol', source: 'planes', minzoom: 9.5,
        layout: {'symbol-height-offset': ['get', 'h'], 'symbol-height-anchor': 'absolute', 'text-field': ['get', 'label'], 'text-font': TEXT, 'text-size': 10.5, 'text-anchor': 'top', 'text-offset': [0, 1.3], 'text-allow-overlap': true, 'text-ignore-placement': true},
        paint: {'text-color': dark ? '#dfe7fa' : '#1d2740', 'text-halo-color': dark ? '#070a12' : '#fff', 'text-halo-width': 1.3, 'text-opacity': ['case', SHOWN, 0.8, 0]}},
    ],
    animations: [{layer: 'flight-ring', paint: {'circle-radius': [12, 40], 'circle-stroke-opacity': [0.95, 0]}, duration: 1700, easing: 'ease-out'}],
    interactiveLayers: ['flight-planes'],
    images,
  };
}
/** The fields of the description that do not change while the flights play. */
export type FlightParts = ReturnType<typeof makeParts>;
const madeParts = new Map<string, FlightParts>();
/**
 * The sources, layers, animations and images of the flights, for a color scheme. The tracks behind the planes are a plain
 * GeoJSON source and not the trail of the live source, because live trails on hundreds of points are slow (#4589, #4590):
 * only the followed plane has a live trail. The same object comes back for the same scheme, so that the map sees no change.
 */
export function flightParts(scheme: 'light' | 'dark'): FlightParts {
  let made = madeParts.get(scheme);
  if (!made) madeParts.set(scheme, made = makeParts(scheme === 'dark'));
  return made;
}

// ---------------------------------------------------------------------------------------------------------------
// The controller.

/** What the card of the selected flight shows. */
export type FlightCard = {hex: string; name: string; airline: string; type: string; kind: string; reg: string; color: string; following: boolean;
    alt?: number; gs?: number; vr?: number; story: string; gone?: boolean};
/** The fields of the description that change: the data of the four sources and the follow. */
export type FlightLive = {data: Record<string, unknown>; follow: {source: string; id: string} | null};
type MapLike = {moveTo: (to: Record<string, unknown>) => void; state: {get: () => {view: {zoom: number; bearing: number}}}};

/**
 * Plays `feed` on the map. Each poll gives the new data to `set`, which puts it into the description, and `settled`
 * resolves when the map has that description. `onCard` receives the card of the selected flight after each poll and each
 * change (`null` when there is none). `start()` starts the clock, and `stop()` stops it.
 */
export function flightController(feed: Feed, {map, set, settled, onCard, trail = 360}: {
    map: () => MapLike | null; set: (live: FlightLive) => void; settled: () => Promise<unknown>; onCard: (card: FlightCard | null) => void; trail?: number;
}) {
  let latest = new Map<string, State>(), prev = new Map<string, State>(), selected: string | null = null, following = false, time = 0;
  let moveToken = 0, timer: ReturnType<typeof setTimeout> | undefined, running = false;
  let live: FlightLive = {data: {planes: empty, focus: empty, path: empty, tracks: empty}, follow: null};
  const put = (data: Record<string, unknown>, follow: FlightLive['follow'] = live.follow) => set(live = {data: {...live.data, ...data}, follow});

  function feature(a: Aircraft, s: State) {
    return {type: 'Feature', id: feed.id(a.hex), geometry: {type: 'Point', coordinates: [s.lon, s.lat, metersOf(s.alt)]},
      properties: {h: metersOf(s.alt), color: colorOf(s.alt), icon: `${classOf(a)}-${band(s.alt)}`, size: sizeOf(a), label: nameOf(a), focus: a.hex === selected ? 'yes' : 'no',
        rot: s.speed > 15 * feed.speedUp ? s.heading : s.trk, speed: running ? s.speed : 0, heading: s.heading}};
  }
  // The tracks of the last `trail` seconds, each up to where its plane was at the poll before: the plane glides on from
  // there, so the line does not reach ahead of it.
  function tracks() {
    const features = [];
    for (const [hex, s] of latest) {
      const coords = [];
      for (const p of feed.history(hex)) if (p[0] >= time - trail) coords.push([p[1], p[2], p[3]]);
      const before = prev.get(hex);
      if (before) coords.push([before.lon, before.lat, metersOf(before.alt)]);
      if (coords.length > 1) features.push({type: 'Feature', properties: {color: colorOf(s.alt)}, geometry: {type: 'LineString', coordinates: coords}});
    }
    return {type: 'FeatureCollection', features};
  }
  // The whole track of the followed flight, up to where it was at the poll before, as each line of `tracks`. (The live
  // trail of a point has no heights, so the path is made again at each poll.)
  function path(hex: string) {
    const coords: number[][] = feed.history(hex).map(p => [p[1], p[2], p[3]]), before = prev.get(hex) ?? latest.get(hex);
    if (before) coords.push([before.lon, before.lat, metersOf(before.alt)]);
    return coords.length < 2 ? empty : {type: 'Feature', properties: {color: colorOf(latest.get(hex)?.alt ?? 0)}, geometry: {type: 'LineString', coordinates: coords}};
  }
  const planes = () => ({type: 'FeatureCollection', features: [...latest.values()].map(s => feature(feed.info.get(s.hex)!, s))});
  function focusData(hex: string) {
    const s = latest.get(hex);
    return s ? {type: 'FeatureCollection', features: [feature(feed.info.get(hex)!, s)]} : empty;
  }
  function card(): FlightCard | null {
    const a = selected ? feed.info.get(selected) : undefined, s = selected ? latest.get(selected) : undefined;
    if (!a) return null;
    const known = {hex: a.hex, name: nameOf(a), airline: airlineOf(a), type: typeName(a), kind: CLASSES[classOf(a)]!.label, reg: a.reg, following};
    return s ? {...known, color: colorOf(s.alt), alt: s.alt, gs: s.gs, vr: s.vr, story: storyOf(s)} : {...known, color: '#7d8799', gone: true, story: 'Out of range of the receivers'};
  }
  const changed = () => onCard(card());

  function poll() {
    const answer = feed.poll();
    prev = latest;
    latest = new Map(answer.states.map(s => [s.hex, s]));
    time = answer.time;
    const data: Record<string, unknown> = {planes: planes(), tracks: tracks()};
    if (selected) { data.focus = focusData(selected); data.path = path(selected); }
    put(data);
    if (selected) changed();
  }
  function loop() {
    poll();
    // At the end the replay starts again. The features get new ids, so that no plane glides back across the map.
    if (feed.advance()) {
      latest = new Map(); prev = new Map();
      if (selected) { const hex = selected; selected = null; poll(); void select(hex, true); }
    }
    timer = setTimeout(loop, feed.interval);
  }

  async function select(hex: string, quiet = false) {
    const s = latest.get(hex), instance = map();
    if (!s || !instance) return;
    selected = hex; following = false;
    put({planes: planes(), focus: focusData(hex), path: path(hex)}, null);
    const token = ++moveToken;
    // The card first: on a narrow screen it sets `padding`, and a change of padding stops a move, so the move waits until
    // the map has the new description.
    changed();
    await settled();
    if (token !== moveToken || selected !== hex) return;
    // Fly to where the plane will be when the camera arrives, then follow it. (Setting `follow` alone jumps, and a
    // `moveTo` ends a follow: #4586.)
    const duration = quiet ? 600 : 1600, there = (running ? feed.predict(hex, duration / 1000) : null) ?? s, view = instance.state.get().view;
    instance.moveTo({center: [there.lon, there.lat], zoom: Math.max(view.zoom, s.alt < 0 ? 12.5 : s.alt < 10000 ? 10.5 : 9.2), duration});
    setTimeout(() => {
      if (token !== moveToken || selected !== hex) return;
      following = true;
      put({}, {source: 'planes', id: feed.id(hex)});
      changed();
    }, duration + 30);
  }
  function deselect() {
    if (!selected) return;
    selected = null; following = false; moveToken++;
    put({planes: planes(), focus: empty, path: empty}, null);
    changed();
  }

  return {
    start() { if (!running) { running = true; loop(); } },
    /** Stops the clock: the planes stop where they are (for the server render, which is a still picture). */
    stop() { running = false; clearTimeout(timer); if (latest.size) put({planes: planes()}); },
    deselect,
    /** Follows the selected flight again, after a drag ended the follow. */
    follow: () => { if (selected) void select(selected, true); },
    /** For a click on the map: a click on a plane follows it (true), and a click elsewhere lets the followed plane go. */
    click(features: readonly {id?: unknown; layer?: unknown}[] | undefined) {
      const hit = features?.find(f => ((f.layer as {id?: string} | undefined)?.id ?? f.layer) === 'flight-planes');
      if (hit) void select(String(hit.id).split('#')[0]!); else deselect();
      return !!hit;
    },
    /** The map ended the follow: the visitor dragged the map. */
    followEnded() { if (!following) return; following = false; put({}, null); changed(); },
    get count() { return latest.size; },
  };
}
export type FlightController = ReturnType<typeof flightController>;
