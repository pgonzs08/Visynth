<script lang="ts">
  import { ICONOS, type NombreIcono } from './iconos';
  let { nombre, tam = 18 }: { nombre: NombreIcono; tam?: number } = $props();
</script>

<span class="icono" style:width="{tam}px" style:height="{tam}px" aria-hidden="true">{@html ICONOS[nombre]}</span>

<style>
  .icono { display: inline-flex; flex: none; }
  .icono :global(svg) { width: 100%; height: 100%; fill: currentColor; }
</style>
