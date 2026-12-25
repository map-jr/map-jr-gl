// Values typed with the types of maplibre-gl, passed to `@map-jr/map-jr-gl/maplibre-compat` (issue #208). A project
// that keeps `maplibre-gl` for its type imports, as react-map-gl projects do, needs these to compile. They are not run.
import type * as M from 'maplibre-gl';
import {Map, plugin, type IControl, type DataDrivenPropertyValueSpecification, type VisibilitySpecification, type ColorSpecification, type GeoJSONSourceSpecification, type VectorSourceSpecification, type RasterSourceSpecification, type RasterDEMSourceSpecification, type ImageSourceSpecification, type VideoSourceSpecification, type SpriteSpecification, type PromoteIdSpecification, type StylePropertySpecification, type LegacyFilterSpecification, type SchemaSpecification, type ValidationError, type StyleSpecification, type LightSpecification, type LayerSpecification, type SourceSpecification, type TerrainSpecification, type ProjectionSpecification, type FillLayerSpecification, type SymbolLayerSpecification, type FilterSpecification, type ExpressionSpecification, type AddLayerObject} from '@map-jr/map-jr-gl/maplibre-compat';
declare const ms: M.StyleSpecification; const a: StyleSpecification = ms;
declare const ml: M.LightSpecification; const b: LightSpecification = ml;
declare const mly: M.LayerSpecification; const c: LayerSpecification = mly;
declare const msrc: M.SourceSpecification; const d: SourceSpecification = msrc;
declare const mt: M.TerrainSpecification; const e: TerrainSpecification = mt;
declare const mp: M.ProjectionSpecification; const f: ProjectionSpecification = mp;
declare const mf: M.FillLayerSpecification; const g: FillLayerSpecification = mf;
declare const msy: M.SymbolLayerSpecification; const h: SymbolLayerSpecification = msy;
declare const mfi: M.FilterSpecification; const i: FilterSpecification = mfi;
declare const mex: M.ExpressionSpecification; const j: ExpressionSpecification = mex;
declare const mal: M.AddLayerObject; const k: AddLayerObject = mal;
declare const map: Map; map.setStyle(ms); map.addLayer(mal); map.addSource('x', msrc); map.setFilter('x', mfi);
console.log(a,b,c,d,e,f,g,h,i,j,k);

// The types of the sources and of the values (#5353).
declare const s1: M.GeoJSONSourceSpecification; const t1: GeoJSONSourceSpecification = s1;
declare const s2: M.VectorSourceSpecification; const t2: VectorSourceSpecification = s2;
declare const s3: M.RasterSourceSpecification; const t3: RasterSourceSpecification = s3;
declare const s4: M.RasterDEMSourceSpecification; const t4: RasterDEMSourceSpecification = s4;
declare const s5: M.ImageSourceSpecification; const t5: ImageSourceSpecification = s5;
declare const s6: M.VideoSourceSpecification; const t6: VideoSourceSpecification = s6;
declare const s7: M.SpriteSpecification; const t7: SpriteSpecification = s7;
declare const s8: M.PromoteIdSpecification; const t8: PromoteIdSpecification = s8;
declare const s9: M.VisibilitySpecification; const t9: VisibilitySpecification = s9;
declare const s10: M.DataDrivenPropertyValueSpecification<M.ColorSpecification>; const t10: DataDrivenPropertyValueSpecification<ColorSpecification> = s10;
const sources: SourceSpecification[] = [t1, t2, t3, t4, t5, t6];
// The types that style editors import (#5453).
declare const s11: M.StylePropertySpecification; const t11: StylePropertySpecification = s11;
declare const s12: M.LegacyFilterSpecification; const t12: LegacyFilterSpecification = s12; const f12: FilterSpecification = t12;
declare const s13: M.SchemaSpecification; const t13: SchemaSpecification = s13;
declare const s14: M.ValidationError; const t14: ValidationError = s14;
console.log(sources, t7, t8, t9, t10, t11, f12, t13, t14);

// A control that is typed for maplibre-gl, such as MapLibreOverlay of deck.gl, and one that uses the `Map` of this library (#5389).
declare class Overlay implements M.IControl { constructor(options: {layers: unknown[]}); onAdd(map: M.Map): HTMLElement; onRemove(map: M.Map): void; getDefaultPosition(): M.ControlPosition }
const overlay = new Overlay({layers: []});
map.addControl(overlay).addControl(overlay, 'top-left').removeControl(overlay);
plugin(overlay, {key: 'overlay'});
class Zoom implements IControl { onAdd(m: Map) { return m.getContainer(); } onRemove(m: Map) { m.triggerRepaint(); } }
map.addControl(new Zoom());
plugin(new Zoom());
// (The parameter of a control that is written in the call has the type of the map.)
map.addControl({onAdd(m) { const zoom: number = m.getZoom(); return Object.assign(document.createElement('div'), {title: String(zoom)}); }, onRemove() {}});
// @ts-expect-error the map has no method with this name
map.addControl({onAdd(m) { m.getZooom(); return document.body; }, onRemove() {}});

// `source` of a layer after a check (#5406), and mistakes in addLayer.
for (const l of map.getStyle().layers) {
    if ('source' in l) { const id: string = l.source; console.log(id); }
    if (l.type === 'fill') { const id: string = l.source; console.log(id); }
}
// @ts-expect-error a circle layer has no `line-width`
map.addLayer({id: 'a', type: 'circle', source: 's', paint: {'line-width': 2}});
// @ts-expect-error a misspelled layer type
map.addLayer({id: 'a', type: 'lien', source: 's'});
