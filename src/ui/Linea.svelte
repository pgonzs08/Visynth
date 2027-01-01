<script lang="ts">
  import { app, formatearTiempo } from '../estado.svelte';

  const id = $props.id();
  const duracion = $derived(app.cancion?.duracion || 1);
  const avance = $derived(app.posicion / duracion);
  // La miniatura no depende de la posición: solo se recalcula al cambiar de canción
  const notas = $derived.by(() => {
    const lista = app.cancion?.notas ?? [];
    const alturas = lista.map((n) => n.nota);
    const min = Math.min(...alturas);
    const rango = Math.max(1, Math.max(...alturas) - min);
    return lista
      .map((n) => `M${((n.inicio / duracion) * 1000).toFixed(1)},${(28 - ((n.nota - min) / rango) * 24).toFixed(1)}h${Math.max(0.6, ((n.fin - n.inicio) / duracion) * 1000).toFixed(1)}`)
      .join('');
  });
</script>

<div class="linea">
  <svg viewBox="0 0 1000 32" preserveAspectRatio="none" aria-hidden="true">
    <clipPath id="{id}-v"><rect width={avance * 1000} height="32" /></clipPath>
    <path d={notas} stroke="#77736a" />
    <path d={notas} stroke="var(--acento)" clip-path="url(#{id}-v)" />
  </svg>
  <span class="cursor" style:left="{avance * 100}%"></span>
  <input
    type="range" min="0" max={duracion} step="0.1" value={app.posicion} disabled={!app.cancion}
    aria-label="Posición en la canción" aria-valuetext="{formatearTiempo(app.posicion)} de {formatearTiempo(duracion)}"
    oninput={(e) => app.irA(e.currentTarget.valueAsNumber)}
  />
</div>

<style>
  .linea { position: relative; flex: 1; min-width: 80px; height: 32px; border: 1px solid var(--linea); border-radius: 6px; background: var(--fondo); overflow: hidden; }
  .linea:focus-within { outline: 2px solid var(--acento); }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  path { fill: none; stroke-width: 2; vector-effect: non-scaling-stroke; }
  .cursor { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: var(--acento); }
  input { position: absolute; inset: 0; height: 100%; opacity: 0; }
</style>
