<script lang="ts">
  import { app, formatearTiempo } from '../estado.svelte';
  import { EJEMPLOS, TITULO_EJEMPLOS } from '../midi/ejemplos';
  import AbrirMidi from './AbrirMidi.svelte';
  import Campo from './Campo.svelte';
  import Icono from './Icono.svelte';
  import Linea from './Linea.svelte';

  let { teclado, onTeclado }: { teclado: boolean; onTeclado: () => void } = $props();

  function elegir(valor: string) {
    const ejemplo = EJEMPLOS.find((e) => `e:${e.id}` === valor);
    const reciente = app.recientes.find((r) => `r:${r.nombre}` === valor);
    if (ejemplo) void app.abrirEjemplo(ejemplo);
    else if (reciente) app.cargar(reciente.nombre, reciente.cancion);
  }
  const elegida = $derived.by(() => {
    if (!app.cancion) return ''; // el primer ejemplo aún se descarga
    const ejemplo = EJEMPLOS.find((e) => e.nombre === app.cancion?.nombre);
    return ejemplo ? `e:${ejemplo.id}` : `r:${app.cancion?.nombre}`;
  });
</script>

<div class="reproductor">
  <AbrirMidi texto="Abrir MIDI" />
  <select aria-label="Canción" value={elegida} onchange={(e) => elegir(e.currentTarget.value)}>
    <optgroup label={TITULO_EJEMPLOS}>
      {#each EJEMPLOS as e (e.id)}<option value="e:{e.id}">{e.nombre}</option>{/each}
    </optgroup>
    {#if app.recientes.length}
      <optgroup label="Recientes">
        {#each app.recientes as r (r.nombre)}<option value="r:{r.nombre}">{r.nombre}</option>{/each}
      </optgroup>
    {/if}
    {#if elegida.startsWith('r:') && !app.recientes.some((r) => `r:${r.nombre}` === elegida)}
      <option value={elegida}>{app.cancion?.nombre}</option>
    {/if}
  </select>
  <button class="btn principal play" type="button" disabled={!app.cancion} onclick={() => app.alternarReproduccion()}>
    <Icono nombre={app.reproduciendo ? 'pausa' : 'reproducir'} />{app.reproduciendo ? 'Pausa' : 'Reproducir'}
  </button>
  <button class="btn icono-solo" type="button" aria-label="Detener" onclick={() => app.parar()}><Icono nombre="parar" /></button>

  <span class={['mono', { corre: app.reproduciendo }]}>{formatearTiempo(app.posicion)}</span>
  <Linea />
  <span class="mono tenue">{formatearTiempo(app.cancion?.duracion ?? 0)}</span>

  <div class="tempo">
    <span class="etiqueta tenue texto">Tempo</span>
    <Campo valor={app.bpm} rango={[30, 300]} decimales={0} etiqueta="Tempo en negras por minuto" ancho="52px" onCambio={(v) => app.setBpm(v)} />
    <span class="mono tenue texto">BPM</span>
  </div>
  <button class={['btn', { activo: app.repetir }]} type="button" aria-pressed={app.repetir} aria-label="Repetir" onclick={() => app.alternarRepetir()}>
    <Icono nombre="repetir" /><span class="texto">Repetir</span>
  </button>
  <button class="btn icono-solo" type="button" aria-expanded={teclado} aria-label={teclado ? 'Ocultar teclado' : 'Mostrar teclado'} onclick={onTeclado}>
    <Icono nombre={teclado ? 'ocultarTeclado' : 'teclado'} />
  </button>
</div>

<style>
  .reproductor { display: flex; align-items: center; gap: 8px; padding: 4px 16px; }
  select { width: 200px; }
  .play { min-width: 116px; }
  .corre { color: var(--acento); }
  .tempo { display: flex; align-items: center; gap: 6px; margin-left: 8px; }
  @media (max-width: 1199px) {
    .reproductor { padding: 4px 12px; gap: 6px; }
    .reproductor :global(.texto) { display: none; }
    select { width: 130px; }
  }
</style>
