<script lang="ts">
  import { app } from '../estado.svelte';
  import Icono from './Icono.svelte';

  let { conTexto = false }: { conTexto?: boolean } = $props();
  let dialogo: HTMLDialogElement;
  let nombre = $state('');

  function abrir() {
    nombre = app.presetEsPropio ? app.nombrePreset : '';
    dialogo.showModal();
  }
  function guardar(e: SubmitEvent) {
    e.preventDefault();
    if (!nombre.trim()) return;
    app.guardarPreset(nombre.trim());
    dialogo.close();
  }
</script>

<button class={['btn', { 'icono-solo': !conTexto }]} type="button" aria-label="Guardar sonido" onclick={abrir}>
  <Icono nombre="bookmark" />{#if conTexto}<span class="texto">Guardar</span>{/if}
</button>

<dialog bind:this={dialogo} aria-labelledby="titulo-guardar">
  <form onsubmit={guardar}>
    <h2 id="titulo-guardar">Guardar sonido</h2>
    <label>
      <span class="etiqueta tenue">Nombre</span>
      <!-- svelte-ignore a11y_autofocus -->
      <input type="text" bind:value={nombre} maxlength="40" required autofocus autocomplete="off" />
    </label>
    <div class="acciones">
      {#if app.presetEsPropio}
        <button class="btn" type="button" onclick={() => { app.borrarPreset(); dialogo.close(); }}><Icono nombre="borrar" />Eliminar</button>
      {/if}
      <span class="hueco"></span>
      <button class="btn" type="button" onclick={() => dialogo.close()}>Cancelar</button>
      <button class="btn principal" type="submit">Guardar</button>
    </div>
  </form>
</dialog>

<style>
  dialog { width: min(400px, calc(100vw - 32px)); padding: 16px; border: 1px solid var(--linea-fuerte); border-radius: 6px; background: var(--superficie); color: var(--texto); }
  dialog::backdrop { background: rgb(0 0 0 / 0.6); }
  form, label { display: flex; flex-direction: column; gap: 12px; }
  label { gap: 4px; }
  input { min-height: var(--tactil); padding: 4px 12px; border: 1px solid var(--linea); border-radius: 6px; background: var(--fondo); }
  .acciones { display: flex; gap: 8px; }
  .hueco { flex: 1; }
</style>
