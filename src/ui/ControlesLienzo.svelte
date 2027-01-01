<script lang="ts">
  import { app } from '../estado.svelte';
  import { ESCENAS } from '../visual/escenas';
  import Icono from './Icono.svelte';
  import { obra } from './obra.svelte';

  let { movil = false, onCompleta }: { movil?: boolean; onCompleta?: () => void } = $props();
</script>

<div class="controles">
  {#if !movil}
    <select aria-label="Escena visual" bind:value={app.obra.escena}>
      {#each ESCENAS as e (e.id)}<option value={e.id}>Escena: {e.nombre}</option>{/each}
    </select>
  {/if}
  <button class={['btn', { 'icono-solo': !movil }]} type="button" aria-label="Capturar imagen" title="Capturar imagen" onclick={() => obra.capturar()}>
    <Icono nombre="camara" />{#if movil}Capturar{/if}
  </button>
  {#if obra.puedeGrabar}
    <button
      class={['btn', { 'icono-solo': !movil && !obra.grabando, activo: obra.grabando }]} type="button" aria-pressed={obra.grabando}
      aria-label={obra.grabando ? 'Terminar grabación' : 'Grabar vídeo'} title={obra.grabando ? 'Terminar grabación' : 'Grabar vídeo'}
      onclick={() => obra.alternarGrabacion()}
    >
      <i class={[{ grabando: obra.grabando }]}></i>{#if obra.grabando}Terminar{:else if movil}Grabar{/if}
    </button>
  {/if}
  {#if onCompleta && document.fullscreenEnabled}
    <button class="btn icono-solo" type="button" aria-label="Pantalla completa" title="Pantalla completa" onclick={onCompleta}><Icono nombre="completa" /></button>
  {/if}
</div>

<style>
  .controles { display: flex; gap: 4px; padding: 4px; border: 1px solid var(--linea); border-radius: 6px; background: var(--superficie); }
  select { font-size: 12px; }
  i { width: 8px; height: 8px; border-radius: 50%; background: var(--acento); }
  i.grabando { border-radius: 1px; }
</style>
