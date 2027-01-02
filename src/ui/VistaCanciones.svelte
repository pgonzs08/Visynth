<script lang="ts">
  import { app, formatearTiempo } from '../estado.svelte';
  import { EJEMPLOS, TITULO_EJEMPLOS } from '../midi/ejemplos';
  import AbrirMidi from './AbrirMidi.svelte';
  import Avisos from './Avisos.svelte';
  import Icono from './Icono.svelte';

  interface Fila {
    nombre: string;
    duracion: number;
    /** Devuelve si la canción ha quedado cargada */
    abrir: () => boolean | Promise<boolean>;
  }

  const ejemplos: Fila[] = EJEMPLOS.map((e) => ({
    nombre: e.nombre, duracion: e.duracion, abrir: () => app.abrirEjemplo(e)
  }));
  const recientes = $derived<Fila[]>(app.recientes.map(({ nombre, cancion }) => ({
    nombre, duracion: cancion.duracion, abrir: () => { app.cargar(nombre, cancion); return true; }
  })));

  async function alternar({ nombre, abrir }: Fila) {
    if (app.cancion?.nombre === nombre || await abrir()) app.alternarReproduccion();
  }
</script>

{#snippet lista(titulo: string, canciones: Fila[])}
  <section>
    <h2 class="tenue">{titulo}</h2>
    <ul>
      {#each canciones as fila (fila.nombre)}
        {const cargada = $derived(app.cancion?.nombre === fila.nombre)}
        {const suena = $derived(cargada && app.reproduciendo)}
        <li>
          {#if cargada}<i></i>{/if}
          <div>
            <p class="recortado">{fila.nombre}</p>
            <p class={['mono', { tenue: !cargada, cargada }]}>{formatearTiempo(fila.duracion)}{cargada ? (suena ? ' · Sonando' : ' · Cargada') : ''}</p>
          </div>
          <button class={['btn icono-solo', { principal: cargada }]} type="button" aria-label="{suena ? 'Pausar' : 'Reproducir'} {fila.nombre}" onclick={() => alternar(fila)}>
            <Icono nombre={suena ? 'pausa' : 'reproducir'} tam={20} />
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/snippet}

<header><h1>Canciones</h1><AbrirMidi texto="Abrir archivo MIDI" principal /></header>
<div class="contenido">
  {#if app.error}<Avisos />{/if}
  {@render lista(TITULO_EJEMPLOS, ejemplos)}
  {#if app.recientes.length}{@render lista('Recientes', recientes)}{/if}
</div>

<style>
  header { display: flex; align-items: center; justify-content: space-between; flex: none; padding: 12px; padding-top: calc(12px + env(safe-area-inset-top)); background: var(--superficie); border-bottom: 1px solid var(--linea); }
  .contenido { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 16px; padding: 12px; overflow-y: auto; }
  ul { margin: 8px 0 0; padding: 0; list-style: none; border: 1px solid var(--linea); border-radius: 6px; background: var(--superficie); }
  li { display: flex; align-items: center; gap: 8px; padding: 8px 12px; }
  li + li { border-top: 1px solid var(--linea); }
  li div { flex: 1; min-width: 0; }
  i { width: 8px; height: 8px; flex: none; border-radius: 50%; background: var(--acento); }
  .cargada { color: var(--acento); }
</style>
