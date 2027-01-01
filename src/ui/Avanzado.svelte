<script lang="ts">
  import { app } from '../estado.svelte';
  import { RANGOS } from '../core/patch';
  import Deslizador from './Deslizador.svelte';
  import Icono from './Icono.svelte';

  let { abierto = false }: { abierto?: boolean } = $props();
  const p = $derived(app.patch);
</script>

{#snippet seccion(titulo: string, contenido: import('svelte').Snippet)}
  <details open={abierto}>
    <summary><h2>{titulo}</h2><Icono nombre="abajo" /></summary>
    {@render contenido()}
  </details>
{/snippet}

{#snippet modulacion()}
  <Deslizador etiqueta="Índice FM" valor={p.fm.indice} rango={RANGOS.indice} onCambio={(v) => { p.fm.indice = v; }} />
  <Deslizador etiqueta="Razón FM" valor={p.fm.razon} rango={RANGOS.razon} onCambio={(v) => { p.fm.razon = v; }} />
  <Deslizador etiqueta="Velocidad LFO" valor={p.lfo.velocidad} rango={RANGOS.velocidad} unidad="Hz" log onCambio={(v) => { p.lfo.velocidad = v; }} />
  <Deslizador etiqueta="Profundidad" valor={p.lfo.profundidad} rango={RANGOS.profundidad} onCambio={(v) => { p.lfo.profundidad = v; }} />
  <label class="opcion">
    <span class="etiqueta tenue">El LFO mueve</span>
    <select bind:value={p.lfo.destino}>
      <option value="tono">Tono</option>
      <option value="filtro">Filtro</option>
      <option value="volumen">Volumen</option>
    </select>
  </label>
{/snippet}

{#snippet ruido()}
  <Deslizador etiqueta="Nivel" valor={p.ruido.nivel} rango={RANGOS.nivel} onCambio={(v) => { p.ruido.nivel = v; }} />
  <label class="opcion">
    <span class="etiqueta tenue">Color</span>
    <select bind:value={p.ruido.color}>
      <option value="blanco">Blanco</option>
      <option value="rosa">Rosa</option>
    </select>
  </label>
{/snippet}

{#snippet efectos()}
  <Deslizador etiqueta="Reverberación" valor={p.efectos.reverb} rango={RANGOS.reverb} onCambio={(v) => { p.efectos.reverb = v; }} />
  <Deslizador etiqueta="Sala" valor={p.efectos.sala} rango={RANGOS.sala} decimales={1} unidad="s" onCambio={(v) => { p.efectos.sala = v; }} />
  <Deslizador etiqueta="Eco" valor={p.efectos.eco} rango={RANGOS.eco} onCambio={(v) => { p.efectos.eco = v; }} />
  <Deslizador etiqueta="Tiempo" valor={p.efectos.tiempo} rango={RANGOS.tiempo} unidad="s" onCambio={(v) => { p.efectos.tiempo = v; }} />
  <Deslizador etiqueta="Repeticiones" valor={p.efectos.realimentacion} rango={RANGOS.realimentacion} onCambio={(v) => { p.efectos.realimentacion = v; }} />
{/snippet}

<div class="lista">
  {#if abierto}
    {@render seccion('Efectos (reverberación y eco)', efectos)}
    {@render seccion('Modulación (FM y LFO)', modulacion)}
    {@render seccion('Ruido', ruido)}
  {:else}
    {@render seccion('Modulación (FM y LFO)', modulacion)}
    {@render seccion('Ruido', ruido)}
    {@render seccion('Efectos (reverberación y eco)', efectos)}
  {/if}
</div>

<style>
  details { border-bottom: 1px solid var(--linea); }
  details[open] { padding-bottom: 8px; }
  summary { display: flex; align-items: center; justify-content: space-between; min-height: var(--tactil); cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary :global(.icono) { color: var(--tenue); transition: transform 80ms ease-out; }
  details[open] summary :global(.icono) { transform: rotate(180deg); }
  .opcion { display: flex; align-items: center; gap: 8px; }
  .opcion span { width: 84px; flex: none; }
  .opcion select { flex: 1; min-width: 0; }
</style>
