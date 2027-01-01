<script lang="ts">
  import { app } from '../estado.svelte';
  import Avanzado from './Avanzado.svelte';
  import EditorArmonicos from './EditorArmonicos.svelte';
  import EditorEnvolvente from './EditorEnvolvente.svelte';
  import EditorFiltro from './EditorFiltro.svelte';
  import Icono from './Icono.svelte';

  const EDITORES = ['Armónicos', 'Envolvente', 'Filtro', 'Efectos'] as const;
  let editor = $state<(typeof EDITORES)[number]>('Armónicos');
</script>

<div class="pestanas" role="tablist" aria-label="Editores de sonido">
  {#each EDITORES as e (e)}
    <button role="tab" type="button" aria-selected={editor === e} onclick={() => { editor = e; }}>{e}</button>
  {/each}
</div>

<div class="editor" role="tabpanel" aria-label={editor}>
  {#if editor === 'Armónicos'}<EditorArmonicos grande />
  {:else if editor === 'Envolvente'}<EditorEnvolvente grande />
  {:else if editor === 'Filtro'}<EditorFiltro grande />
  {:else}<Avanzado abierto />{/if}
</div>

<div class="acciones">
  <button class="btn principal" type="button" onclick={() => app.probarNota()}><Icono nombre="nota" />Probar nota</button>
  <button class="btn" type="button" onclick={() => app.sorprender()}><span class="acento"><Icono nombre="sorpresa" /></span>Sorpréndeme</button>
</div>

<style>
  .pestanas { display: grid; grid-template-columns: repeat(4, 1fr); flex: none; background: var(--superficie); border-bottom: 1px solid var(--linea); }
  .pestanas button { min-height: var(--tactil); padding: 0 4px; border: 0; border-bottom: 2px solid transparent; background: none; color: var(--tenue); font-size: 12px; font-weight: 500; letter-spacing: 0.3px; }
  .pestanas button[aria-selected='true'] { border-color: var(--acento); color: var(--texto); }
  .editor { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 12px; overflow-y: auto; }
  .acciones { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; flex: none; padding: 0 12px 12px; }
  .acento { display: flex; color: var(--acento); }
</style>
