// The look of the controls of the main API (the internal class map-jr-glass, which createMap sets): round, translucent and
// blurred. A browser without backdrop-filter or CSS nesting keeps the look of src/controls/controls.ts. It is a module of its own so that
// the compat entry, which does not set the class, does not contain it (#2596). The map adds it in a second style sheet,
// after `CONTROL_CSS` and before `LAST_CSS` (`css` of the options of src/page/map.ts).
export const GLASS_CSS = `@supports (backdrop-filter:blur(1px)){:where(.map-jr-glass){
--map-jr-o:.55;--map-jr-rgb:255 255 255;--map-jr-prgb:255 255 255;--map-jr-r:calc(var(--map-control-size,32px)/2);--map-jr-fg:rgb(0 0 0/.62);--map-jr-shadow:0 0 0 1px rgb(0 0 0/.1),0 2px 6px rgb(0 0 0/.12),0 6px 18px rgb(0 0 0/.1);--map-jr-drop:drop-shadow(0 0 .5px rgb(0 0 0/.35));
--map-jr-a:var(--map-control-opacity,var(--map-jr-o));--map-jr-rr:var(--map-control-radius,var(--map-jr-r));--map-jr-bg:rgb(var(--map-jr-rgb)/var(--map-jr-a));
--map-jr-po:.85;--map-jr-popup-bg:rgb(var(--map-jr-prgb)/var(--map-popup-opacity,var(--map-jr-po)));--map-jr-popup-ring:0 0 #0000;--map-jr-popup-radius:calc(var(--map-jr-rr)*.75);
@media (pointer:coarse){--map-jr-r:calc(var(--map-control-size,44px)/2)}
&.map-jr-dark{--map-jr-o:.45;--map-jr-po:.8;--map-jr-popup-bg:rgb(var(--map-jr-prgb)/var(--map-popup-opacity,var(--map-jr-po)));--map-jr-rgb:30 30 34;--map-jr-prgb:43 43 43;--map-jr-fg:rgb(255 255 255/.66);--map-jr-shadow:0 0 0 1px rgb(255 255 255/.14),0 2px 6px rgb(0 0 0/.3),0 6px 18px rgb(0 0 0/.25);--map-jr-drop:drop-shadow(0 0 .5px rgb(255 255 255/.6))}
& :where(.map-jr-ctrl-group,.map-jr-ctrl-attrib,.map-jr-ctrl-scale,.map-jr-popup-content){backdrop-filter:blur(5px)}
& :where(.map-jr-ctrl-group,.map-jr-compact){background:var(--map-control-background,var(--map-jr-bg));box-shadow:var(--map-jr-shadow);border-radius:var(--map-jr-rr)}
& .map-jr-ctrl-group :where(button:first-child){border-radius:var(--map-jr-rr) var(--map-jr-rr) 0 0}
& .map-jr-ctrl-group :where(button:last-child){border-bottom-left-radius:var(--map-jr-rr);border-bottom-right-radius:var(--map-jr-rr)}
& :where(.map-jr-ctrl-attrib:not(.map-jr-compact),.map-jr-ctrl-scale){background:var(--map-attribution-background,var(--map-jr-bg));color:var(--map-control-color,var(--map-jr-fg))}
& :where(.map-jr-ctrl-attrib:not(.map-jr-compact)){border-top-left-radius:calc(var(--map-jr-rr)/2)}
& div:where(.map-jr-ctrl-attrib){font-size:11px}
& .map-jr-ctrl-attrib a:any-link{text-decoration:underline;text-decoration-color:color-mix(in oklab,currentColor 35%,transparent);&:where(:hover){text-decoration-color:currentColor}}
& .map-jr-compact :where(.map-jr-ctrl-attrib-button){display:grid;place-content:center;top:50%!important;translate:0 -50%;font:0/0 a;&::before{content:"";width:13px;height:13px;background:currentColor;mask:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M10.588 6.413Q10 5.825 10 5t.588-1.412T12 3t1.413.588T14 5t-.587 1.413T12 7t-1.412-.587m.35 14.15q-.438-.438-.438-1.063v-9q0-.625.438-1.062T12 9t1.063.438t.437 1.062v9q0 .625-.437 1.063T12 21t-1.062-.437'/></svg>")}}
& :where(.map-jr-ctrl-attrib.map-jr-compact){max-width:none!important}
& div:where(.map-jr-ctrl-scale){display:flex;align-items:center;gap:6px;width:auto!important;border:0;border-radius:calc(var(--map-jr-rr)/2) calc(var(--map-jr-rr)/2) 0 0;margin-bottom:-10px;padding:2px 6px;font-size:11px;line-height:1.4;&::after{content:"";width:var(--map-jr-scale);height:5px;margin-top:3px;border:1.5px solid;border-top:0;box-sizing:border-box}}
&:has(.map-jr-compact) div:where(.map-jr-ctrl-scale){margin-bottom:0;border-radius:calc(var(--map-jr-rr)/2)}
& div:where(.map-jr-popup-content){box-shadow:none!important;border:0 solid #0000;&[data-side=top]{border-top-width:8px;margin-top:0!important}&[data-side=bottom]{border-bottom-width:8px;margin-bottom:0!important}&[data-side=left]{border-left-width:8px;margin-left:0!important}&[data-side=right]{border-right-width:8px;margin-right:0!important}}
& :where(.map-jr-popup-tip){display:none}
& :where(.map-jr-popup-shadow){position:absolute;pointer-events:none;filter:var(--map-jr-drop) drop-shadow(0 1px 2px rgb(0 0 0/.12)) drop-shadow(0 4px 10px rgb(0 0 0/.16));>*{position:absolute;inset:0;background:#000}}
& :where(.map-jr-popup-content:has(>.map-jr-popup-close-button)){padding-right:38px!important}
& :where(.map-jr-popup-close-button){top:8px!important;right:8px!important;border-radius:50%!important;font-size:0!important;opacity:1!important;-webkit-tap-highlight-color:transparent;background:color-mix(in oklab,currentColor 8%,transparent)!important;
  @media (hover:hover){&:hover{background:color-mix(in oklab,currentColor 16%,transparent)!important}}
  &::before,&::after{content:"";position:absolute;left:6px;top:10.25px;width:10px;height:1.5px;border-radius:1px;background:currentColor;opacity:.8;rotate:45deg}&::after{rotate:-45deg}}
}}
`;
