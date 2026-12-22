// @vitest-environment happy-dom

import {describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import Stores from '../stores.vue';

// The stub has the props and the method that the test checks.
const {moveTo} = vi.hoisted(() => ({moveTo: vi.fn()}));
vi.mock('@map-jr/map-jr-gl/vue', async importOriginal => {
  const {defineComponent, h} = await import('vue');
  return {
    ...await importOriginal(),
    MapJr: defineComponent({
      props: {data: Object},
      setup(props, {expose}) {
        expose({moveTo});
        return () => h('div', {'data-test': 'map', 'data-stores': props.data.stores.features.length});
      },
    }),
  };
});

describe('Stores', () => {
  it('gives the map a point for each store', () => {
    const wrapper = mount(Stores);
    expect(wrapper.get('[data-test="map"]').attributes('data-stores')).toBe('3');
  });

  it('moves the map to a store on a click', async () => {
    const wrapper = mount(Stores);
    await wrapper.findAll('button')[1].trigger('click');
    expect(moveTo).toHaveBeenCalledWith(expect.objectContaining({center: [-73.9857, 40.7484], zoom: 15}));
  });
});
