<script lang="ts">
  import { app } from '../estado.svelte';
  let { octavas, conDo = false, apilado = false }: { octavas: number; conDo?: boolean; apilado?: boolean } = $props();
  const max = $derived(8 - octavas);
  const rango = $derived(
    `C${app.octava}–${conDo ? `C${app.octava + octavas}` : `B${app.octava + octavas - 1}`}`
  );
</script>

<div class={['octava', { apilado }]}>
  <button class="btn icono-solo mono" type="button" aria-label="Bajar octava" disabled={app.octava <= 1} onclick={() => app.moverOctava(-1, max)}>−8va</button>
  <span class="mono" aria-live="polite">{rango}</span>
  <button class="btn icono-solo mono" type="button" aria-label="Subir octava" disabled={app.octava >= max} onclick={() => app.moverOctava(1, max)}>+8va</button>
</div>

<style>
  .octava { display: flex; align-items: center; gap: 4px; }
  .octava span { min-width: 56px; text-align: center; }
  .apilado { display: grid; grid-template-columns: 1fr 1fr; }
  .apilado span { grid-row: 2; grid-column: 1 / -1; color: var(--tenue); }
</style>
