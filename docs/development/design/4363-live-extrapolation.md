# Live points: a glide that extrapolates (#4363)

This design proposes an option of `live` that draws a live point where the vehicle is now, and not where it was one
interval ago. It builds on the option `live` of a GeoJSON source of the main entry `@map-jr/map-jr-gl`, which pull
request #4172 adds (part of the tracking issue #1870). The issue has the label `needs: owner`, so the section
"Decisions for the owner" at the end lists what the owner decides before a pull request builds it.

## How the glide works today

`setLive` in `src/engine/animate.ts` runs at each new `data` of a live source. For each feature with a known `id`, it
stores a `LiveState`: the position that the point is drawn at now (`x0`, `y0`), the new position (`x1`, `y1`), the
time of the update (`t0`) and the length of the glide (`span`, the value of `glide` in milliseconds).

`liveAt` gives the position of a point at the time of a frame. It moves the point on a straight line from `x0, y0` to
`x1, y1` at a constant speed and stops it at the new position when `span` has passed. Number properties move between
their old and new values in the same way. `liveFrame` asks for the next frame only while a glide runs, and
`followLive` puts the center of the camera on the same position as the point.

The new position is the end of the glide, so the dot reaches a position only when the next one is about to arrive.
The time that the map uses is the time that `data` reaches the engine, and a feature carries no time of its own.

## How far behind a point fed at 1 Hz is drawn

For a vehicle at a constant speed that sends a position once a second, the dot is behind the vehicle by the
distance that `glide` takes. The table gives the distance behind on a straight road at 50 km/h (13.9 m/s), measured
in the simulation below. A pixel is 1.81 m at zoom 16 and 0.45 m at zoom 18, at the latitude of New York.

| `glide` | Distance behind, mean | Distance behind, most | How the dot moves |
|---|---|---|---|
| 500 ms | 10.4 m | 13.9 m | It moves for half a second and stands for half a second. |
| 1000 ms | 13.9 m | 13.9 m | It moves at a constant speed, one interval behind. |
| 1500 ms | 20.7 m | 20.8 m | It moves at a constant speed, one and a half intervals behind. |

At `glide: 1000`, the most common setting, the dot is 13.9 m behind, which is 31 px at zoom 18. With `follow`, the
camera is behind by the same distance, because its center is the dot. When a position arrives late or a few are
missing, the dot falls further behind: with three missing positions it is 55.6 m behind when the next one arrives.

## The simulation

A script in the scratchpad of the session (not committed) draws 60 frames a second and compares the dot with the true
position of the vehicle at the time of each frame. It ignores the first 2 seconds. Positions arrive once a second
at the time that they were measured, except in the scenario of the late position. The scenarios are these:

| Scenario | What the vehicle does |
|---|---|
| Straight | It drives east at 50 km/h. |
| Turn | It drives east at 30 km/h (8.3 m/s) and turns left by 90 degrees on an arc of radius 15 m. |
| Stop | It drives at 50 km/h and brakes at 4 m/s² to a stop in 3.5 s. |
| Late | It drives straight at 50 km/h, and one position arrives 600 ms late. |
| Gap | It drives straight at 50 km/h, and three positions in a row are missing. |
| Noise, moving | It drives straight at 50 km/h, and each position has an error of 3 m (standard deviation, each axis). |
| Noise, standing | It stands still with the same error of the positions. |

With noise, a reported speed has an error of 0.3 m/s and a heading an error of 3 degrees, which is an assumption about
a phone and not a measurement. The script measures the error of the dot (the distance from the true position), how
far the dot leaves the road, and the jump (the largest move of the dot in one frame beyond the move of the vehicle).

## Three ways to extrapolate

Each way computes a velocity for each new position and moves the dot on from that position at that velocity. Each
way also has a limit of time: when no new position arrives, the dot stops after that limit (3 s in the simulation).

### 1. From the last two positions

The velocity is the distance between the last two positions divided by the time between their arrivals. It needs
nothing from the data. Its faults come from the difference of two positions. The error of a position counts twice,
and a position that arrives late gives a wrong time between the two. The simulation blends the change over 1000 ms,
as the third way does.

### 2. From `speed` and `heading`, with a jump

The velocity comes from two properties of the feature: `speed` in meters per second and `heading` in degrees
clockwise from north. These are the units of `GeolocationCoordinates` in the browser and of the message `Position` of
GTFS Realtime, which calls the direction `bearing`. At a new position the dot jumps to the new position
and moves on from there.

### 3. Dead reckoning with a correction blend

The velocity comes from `speed` and `heading`, as in the second way. At a new position the dot does not jump.
Over the time of `glide`, the dot keeps moving on its old path while its velocity turns into the new one, and its
position blends from that path to the new one (projective velocity blending, after Curtiss Murphy, "Believable Dead
Reckoning for Networked Games", Game Engine Gems 2, 2011). Without `speed`, the velocity is 0 and the point
glides as it does today.

### Results

The table gives the largest error of the dot and, in parentheses, the largest jump in one frame, both in meters.
The glide of today and the first and the third way use `glide: 1000`.

| Scenario | Today | 1. Two positions | 2. Speed, jump | 3. Speed, blend |
|---|---|---|---|---|
| Straight | 13.9 (0.0) | 0.0 (0.2) | 0.0 (0.0) | 0.0 (0.0) |
| Turn | 8.3 (0.0) | 4.7 (0.1) | 2.2 (2.1) | 2.5 (0.0) |
| Stop | 13.9 (0.1) | 4.2 (0.2) | 1.9 (1.9) | 2.2 (0.1) |
| Late | 22.2 (0.1) | 20.8 (0.6) | 8.3 (8.3) | 3.7 (0.1) |
| Gap | 55.6 (0.7) | 13.9 (0.3) | 13.7 (13.7) | 13.9 (0.3) |
| Noise, moving | 18.4 (0.1) | 24.2 (0.5) | 10.0 (14.0) | 8.9 (0.1) |
| Noise, standing | 10.0 (0.2) | 24.2 (0.8) | 10.4 (14.4) | 10.4 (0.2) |

The mean error tells the same story. On the straight road it is 13.9 m today and 0.0 m for each way. At the turn
it is 8.3 m today, 0.9 m for the first way, 0.2 m for the second and 0.5 m for the third. With noise while moving it
is 13.4 m today, 5.8 m for the first way, 3.3 m for the second and 2.7 m for the third.

### At a turn

Each way that extrapolates runs past the corner, because the velocity of the last position points straight on. With
`speed` and `heading`, the dot is at most 2.3 m off the road, and the second way then jumps back by 2.1 m in one
frame (5 px at zoom 18). The third way brings the dot back over one second with no jump. From two positions, the
velocity is the mean over the last second and points further off, and the dot is 4.1 m off the road.

The glide of today stays on the road within 0.6 m, because it draws only positions that were measured, but it is
8.3 m behind.

### At a stop

A vehicle that brakes reports a lower speed at each position. With `speed`, the dot runs at most 2.2 m past the
point where the vehicle stops, and it comes back to it within one second of the position with speed 0. From two
positions, the dot runs 4.2 m past it. The glide of today never runs past the stop, and it reaches the stop one second
after the vehicle.

### At a late position

The map uses the time that a position reaches it, so a position that arrives 600 ms late looks like a position of
now. From two positions, the next velocity is then 2.5 times too high, and the dot runs 20.8 m ahead. With `speed`,
the dot is behind by the distance of the delay (8.3 m), and the third way smooths this to an error of at most 3.7 m.

When the positions stop, every way runs on for its limit of time and then stops. With a limit of 3 s at 50 km/h,
the dot can be 41.7 m past the last position. When the next position arrives, the third way brings the dot back
over the time of `glide`, and the second way jumps.

### With noisy positions

From two positions, the error of each position counts twice in the velocity, and one second of extrapolation turns
it into a dot that wanders by up to 24 m, also when the vehicle stands still. This is worse than the glide of
today. With `speed` and `heading`, the dot wanders about as much as the positions do, and the third way does not jump.

## The API

Each way is one more field of `live`. The three ways can share one shape, so that the owner decides the method and
not the name. The proposed field is `extrapolate`, the longest time in milliseconds that a point moves on after its
last position. It has no default, and without it the glide works as it does today.

| Way | The option | What the data needs |
|---|---|---|
| 1. Two positions | `live: {glide: 1000, extrapolate: 3000}` | Nothing more. |
| 2. Speed, jump | `live: {extrapolate: 3000}` (`glide` has no effect on the position) | `speed` and `heading` in `properties`. |
| 3. Speed, blend | `live: {glide: 1000, extrapolate: 3000}`; `glide` is the time of the blend | `speed` and `heading` in `properties`. |

The property names can also be fields, for example `extrapolate: {max: 3000, speed: 'speed', heading: 'bearing'}`.
This saves a step for data from GTFS Realtime, which calls the direction `bearing`, but an app builds each feature
in its own code anyway and can rename the property there.

The example below shows the third way on the main entry. It follows the position of the device. The option
`extrapolate` does not exist yet, so the example does not run until a pull request adds it.

```js
import {createMap} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
// The position of the device as a live point. `speed` is in meters per second
// and `heading` in degrees clockwise from north, as GeolocationCoordinates
// gives them; both are null when the device does not know them, and the point
// then glides without moving on.
const me = coords => ({
  type: 'Feature',
  id: 'me',
  properties: {speed: coords.speed, heading: coords.heading},
  geometry: {type: 'Point', coordinates: [coords.longitude, coords.latitude]},
});
let description = {
  style,
  initialView: {center: [-74.0035, 40.7066], zoom: 17},
  // The point moves on for at most 3 s after its last position, and a new
  // position blends in over 1 s.
  sources: {me: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}},
  layers: [
    {
      id: 'me',
      type: 'circle',
      source: 'me',
      paint: {'circle-color': '#1d6fdc', 'circle-radius': 6},
    },
  ],
  follow: {source: 'me', id: 'me'},
  // The user dragged the map: stop following, so that the next position does
  // not move the camera.
  onFollowEnd: () => map.update((description = {...description, follow: null})),
};
const map = createMap('map', description);

navigator.geolocation.watchPosition(
  position =>
    map.update(
      (description = {...description, data: {me: me(position.coords)}}),
    ),
  error => console.warn(`No position: ${error.message}`),
  {enableHighAccuracy: true},
);
```

The development build (`src/page/mistakes.ts`) warns once when a live source has `extrapolate` and a feature has
`speed` but no number in `heading`, or the reverse. It also warns when `extrapolate` is not a number of 0 or more.
(`glide` gets no such check today: `setLive` reads a value that is not a number as 0.)

## How `follow` behaves with it

`followLive` puts the center of the camera on the position that `liveAt` gives, so the camera moves with the
extrapolated dot in the same frame. The dot keeps its place on the screen in each way.

- With the third way, the camera moves at the speed of the vehicle and turns the corner with the blend, with no jump.
- With the second way, the whole map jumps at each new position by the error of the dot: by 2.1 m at the turn of
  the simulation, and by up to 14 m with noisy positions. This is the main reason against the second way.
- When the limit of `extrapolate` runs out, the camera stops with the dot. `followLive` returns 1 (a point at rest)
  instead of 2 from then on.
- A drag, `moveTo` or a new center ends the follow as it does today. The option changes nothing there.

`follow` does not turn the map with `heading`. A camera that turns with the vehicle is a separate feature and is not
part of this design.

## Frames, `idle` and reduced motion

`liveFrame` asks for the next frame while a point moves. With `extrapolate`, a point moves until its limit runs out,
so the map draws frames for up to that time after the last position. A point fed at 1 Hz with `glide: 1000` already
asks for a frame at each frame today, so a steady feed costs no more frames than now. A feed that stops costs at most
`extrapolate` milliseconds of frames.

The decisions of 2026-12-12 on #1870 hold. A moving point does not hold back `idle` (decision 1), and an extrapolated
point is a glide, which still runs under `prefers-reduced-motion` (decision 4).

## The cost in bytes

The code goes into the part `animate`, which loads on demand, so a map without a live source pays nothing. A
prototype of the third way in a copy of `animate.ts` (five more fields of `LiveState`, a new `liveAt`, the velocity
in `setLive`, and the frames while a point moves on) was measured with `esbuild --minify` on that file alone. It
adds 246 bytes gzip (2,624 to 2,870), which is an estimate for the part `animate` of the main thread and the one
of the worker.

The page script gets one more value that `map._live` passes to the engine, which is an estimate of 20 to 40 bytes,
and the development build gets the warning about `speed` and `heading`. The first way needs the last position and its
time for each point, and it would cost about the same as the third. The second way has no blend and would cost
about half.

## The check

The issue is done when a point fed at 1 Hz on a straight line is within 1 m of its true position at each frame.

A check in `test/host.mjs` feeds a point with `speed` and `heading` at 1 Hz along a meridian while `follow` names it.
It reads the center of the view (`state.view.center`), which is the drawn position of the point in each frame, and
compares it with the true position at the time of that frame. A second check turns the point by 90 degrees and checks
that no frame moves the dot by more than its speed allows.

## Decisions for the owner

1. **Whether to do it.** The recommendation is to build the third way: dead reckoning from `speed` and `heading`
   with a blend over the time of `glide`. It puts the dot on the vehicle on a straight road (0.0 m against 13.9 m
   today) and never jumps, for about 250 bytes in the part that loads on demand. The other choices are these:
   - Do not build it. The reference of `live` then says that a dot is one interval behind, and an app that wants
     less extrapolates itself and sends positions more often with a shorter `glide`. That costs an `update` at each of
     those positions.
   - Build the first way (two positions). The data needs nothing more, but noisy or late positions make the dot
     worse than today (up to 24 m off and 20.8 m ahead).
2. **Where the velocity comes from.** The recommendation is the properties `speed` (m/s) and `heading` (degrees
   clockwise from north), with these fixed names, as in `GeolocationCoordinates`. A feature without them glides as
   today. The other choices are names set in the option (`extrapolate: {speed, heading, max}`), or the last two
   positions when a feature has no `speed`.
3. **The shape of the option.** The recommendation is `extrapolate: <milliseconds>`, the longest time that a point
   moves on after its last position, with no default. The other choice is `extrapolate: true` with a fixed limit,
   for example three times `glide`.
4. **The time of the blend.** The recommendation is that `glide` is the time of the blend, so that a source has one
   time. In the simulation, 1000 ms is better than 500 ms with noise and late positions (8.9 m against 9.5 m, and
   3.7 m against 6.7 m), and 0.2 m worse at the turn. The other choice is a separate field `blend`.
5. **The time of a position.** The recommendation is to leave it out of this version. The map uses the time that a
   position arrives. A feed whose positions are several seconds old would need a time in each feature (for example
   the field `timestamp` of a `VehiclePosition` of GTFS Realtime), which can be a later issue.
