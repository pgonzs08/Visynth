<script lang="ts">
  import { app } from '../estado.svelte';
  import { PRESETS } from '../core/patch';
  let { ancho = 'auto' }: { ancho?: string } = $props();
</script>

<select
  aria-label="Preset de sonido" style:width={ancho} value={app.presetId}
  onchange={(e) => app.elegirPreset(e.currentTarget.value)}
>
  {#if !app.presetId}<option value="">Sonido sorpresa</option>{/if}
  <optgroup label="Visynth">
    {#each PRESETS as p (p.id)}<option value={p.id}>{p.nombre}</option>{/each}
  </optgroup>
  {#if app.presetsPropios.length}
    <optgroup label="Mis sonidos">
      {#each app.presetsPropios as p (p.id)}<option value={p.id}>{p.nombre}</option>{/each}
    </optgroup>
  {/if}
</select>
