// @americana/diplomat: changes the text-field of each layer of labels to another language.
import * as Diplomat from '@americana/diplomat';
export async function run({map, wait}) {
    const label = map.getStyle().layers.find(l => l.layout?.['text-field']).id;
    const before = JSON.stringify(map.getLayoutProperty(label, 'text-field'));
    Diplomat.localizeStyle(map, ['fr']);
    await wait(500);
    const after = JSON.stringify(map.getLayoutProperty(label, 'text-field'));
    const ok = before !== after && after.includes('name:fr');
    return {ok, detail: `the text-field of ${label} changed to French: ${ok}`};
}
