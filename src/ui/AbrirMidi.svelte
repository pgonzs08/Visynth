<script lang="ts">
  import { app } from '../estado.svelte';
  import Icono from './Icono.svelte';
  let { texto, principal = false }: { texto: string; principal?: boolean } = $props();
</script>

<label class={['btn', { principal }]}>
  <Icono nombre="abrir" /><span class="texto">{texto}</span>
  <input
    class="oculto" type="file" accept=".mid,.midi,audio/midi"
    onchange={(e) => {
      const archivo = e.currentTarget.files?.[0];
      if (archivo) void app.abrirArchivo(archivo);
      e.currentTarget.value = ''; // permite volver a abrir el mismo archivo
    }}
  />
</label>

<style>
  label { position: relative; }
  label:focus-within { outline: 2px solid var(--acento); outline-offset: 1px; }
</style>
