<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let map = null;
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [7.45, 46.948], zoom: 13},
  };

  async function save() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await map.toBlob());
    link.download = 'map.png';
    link.click();
  }
</script>

<div {@attach mapJr({description, ready: instance => map = instance})} style="height: 500px"></div>
<button onclick={() => window.print()}>Print</button>
<button onclick={save}>Save as an image</button>

<style>
  @media print {
    button {
      display: none;
    }
  }
</style>
