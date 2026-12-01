<!--
  A road shield of the styles of map-jr/map-jr-styles, drawn as the map draws it. The shield does not stretch: the shape has one
  SVG template for each number of characters (`shield_us_interstate_2`, `_3`, and so on), and the number is set in the middle of
  the template, moved by the offset of the shape. A number that is longer than the largest template of the shape gets that
  template, as it does in the style, so the number is then wider than the shield. The templates and the sizes come from the
  checkout of map-jr-styles that the site reads at build time (`site.shields`, build/styles.ts).
-->
<script setup lang="ts">
import type {ShieldShape} from '../../../build/styles';

const props = defineProps<{shape: ShieldShape; text: string; background: string; border: string; color?: string; textColor: string; textSize: [number, number]; fontFamily: string}>();
const uid = useId().replace(/\W/g, '');

// The brightness test of the style (lib/style.mjs): a light outline gets a thin dark line around it, which keeps it visible.
const isLight = (hex: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
    return 0.299 * r + 0.587 * g + 0.114 * b > 150;
};

const drawn = computed(() => {
    const {shape, text} = props;
    // The first template that holds the number; the last one when the number is longer than all of them.
    const found = shape.sizes.findIndex(size => size >= text.length);
    const template = shape.svgs[found < 0 ? shape.sizes.length - 1 : found]!;
    const [width = 0, height = 0] = /viewBox=['"]0 0 (\d+) (\d+)['"]/.exec(template)!.slice(1).map(Number);
    const slots: Record<string, string> = {background: props.background, border: props.border, color: props.color ?? props.background, shade: isLight(props.border) ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0)'};
    // The ids of a template (`g`, `p`, `c`) are the same in each shield, so each figure gets its own.
    const inner = template.replace(/^<svg[^>]*>|<\/svg>$/g, '')
        .replace(/\{\{(\w+)\}\}/g, (_, name: string) => slots[name] ?? '')
        .replace(/\bid='(\w+)'/g, `id='${uid}-$1'`).replace(/url\(#(\w+)\)/g, `url(#${uid}-$1)`).replace(/href='#(\w+)'/g, `href='#${uid}-$1'`);
    const size = text.length >= 4 ? props.textSize[1] : props.textSize[0];
    return {width, height, inner, size, x: width / 2 + shape.offset[0] * size, y: height / 2 + shape.offset[1] * size};
});
</script>

<template>
  <svg :viewBox="`0 0 ${drawn.width} ${drawn.height}`" :width="drawn.width * 2.4" :height="drawn.height * 2.4" role="img" :aria-label="`Road shield ${text}`" class="home-shield-svg">
    <!-- eslint-disable-next-line vue/no-v-html -- a template of map-jr-styles that build/styles.ts checked, with colors of the page, not input -->
    <g v-html="drawn.inner" />
    <text :x="drawn.x" :y="drawn.y" text-anchor="middle" dominant-baseline="central" :font-size="drawn.size" font-weight="600" :fill="textColor" :style="{fontFamily}">{{ text }}</text>
  </svg>
</template>

<style>
.home-shield-svg { display: block; overflow: visible; }
</style>
