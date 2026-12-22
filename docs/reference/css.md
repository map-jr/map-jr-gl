# CSS

The map loads its own CSS, so your page needs no CSS file for it. Set the CSS properties below to match the controls and
popups to the design of your site.

```css
#map {
  height: 400px;
  --map-control-opacity: 0.8;
  --map-control-color: #1b3a57;
  --map-popup-background: rgb(255 255 255 / 0.9);
}
```

Set a property on the map's container, or on an element above it to style every map inside that element. See
[Match the design of your site](../guide/controls.md#match-the-design-of-your-site) for an example.

## Custom properties for controls

| Property | What it sets | Default |
|---|---|---|
| `--map-control-background` | The background of the buttons. | White at 55%, or dark gray at 45% in a dark map |
| `--map-control-opacity` | The opacity of the default background, from 0 to 1. | `.55`, dark `.45` |
| `--map-control-color` | The color of the icons and the text. | `rgb(0 0 0 / .62)`, dark `rgb(255 255 255 / .66)` |
| `--map-control-size` | The width and the height of a button. | `32px`, `44px` on a touch screen |
| `--map-control-radius` | The radius of the corners. | Half of `--map-control-size` |
| `--map-control-focus` | The color of the outline that shows the keyboard focus. | `#2f7fd1` |
| `--map-attribution-background` | The background of the attribution and the scale. | The background of the controls |

## Custom properties for popups

| Property | What it sets | Default |
|---|---|---|
| `--map-popup-background` | The background of a popup. | White at 85%, or dark gray at 80% in a dark map |
| `--map-popup-opacity` | The opacity of a popup's default background, from 0 to 1. | `.85`, dark `.8` |
| `--map-popup-color` | The color of a popup's text. | `#222`, dark `#e6e6e6` |

## Different values for a dark map

A value that you set applies to a light and to a dark map. To set a different value for a dark map, use the class
`map-jr-dark`:

```css
#map.map-jr-dark {
  --map-control-color: #9fc3e8;
}
```

The MapLibre compat entry keeps the look of MapLibre GL JS. With this entry, `--map-attribution-background`,
`--map-popup-opacity` and `--map-popup-color` have no effect.

## Classes

Use these classes to style the map in a certain state:

| Class | Element | When |
|---|---|---|
| `map-jr-dark` | The container | The map is dark. |
| `map-jr-unavailable` | The message in the container | The browser has no WebGL2. |
| `map-jr-pseudo-fullscreen` | The container | The map fills the window of an iPhone. |
| `map-jr-ctrl-shrink` | The button of `fullscreen()` | The map fills the screen. |
| `map-jr-ctrl-terrain-enabled` | The button of `terrain()` | The map shows terrain. |
| `map-jr-ctrl-globe-enabled` | The button of `globe()` | The map shows a globe. |

With the MapLibre compat entry, each element also carries its `maplibregl-*` class, such as `maplibregl-popup`.

## Your own rules

A rule with one class overrides the CSS of the library, such as `.my-map .map-jr-ctrl-scale {color: navy}`. A rule for a
button inside a control needs two classes:

```css
.my-map .map-jr-ctrl-group button {
  width: 48px;
}
```

A CSS reset for `button` or `a` does not change the controls.

## See also

- [Controls](../guide/controls.md), to add controls to the map
- [Content Security Policy](loading.md#content-security-policy), for a page with a strict `style-src`
