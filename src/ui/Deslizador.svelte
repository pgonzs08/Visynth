<script lang="ts">
  import Campo from './Campo.svelte';

  interface Props {
    etiqueta: string;
    valor: number;
    rango: readonly [number, number];
    decimales?: number;
    unidad?: string;
    /** Recorrido logarítmico: natural para frecuencias */
    log?: boolean;
    onCambio: (v: number) => void;
  }
  let { etiqueta, valor, rango, decimales = 2, unidad = '', log = false, onCambio }: Props = $props();

  const posicion = $derived(
    log ? Math.log(valor / rango[0]) / Math.log(rango[1] / rango[0]) : (valor - rango[0]) / (rango[1] - rango[0])
  );
  function mover(p: number) {
    const v = log ? rango[0] * (rango[1] / rango[0]) ** p : rango[0] + p * (rango[1] - rango[0]);
    onCambio(Number(v.toFixed(decimales)));
  }
</script>

<div class="fila">
  <span class="etiqueta tenue">{etiqueta}</span>
  <input
    type="range" min="0" max="1" step="0.005" value={posicion} aria-label={etiqueta}
    aria-valuetext="{valor.toFixed(decimales)} {unidad}"
    oninput={(e) => mover(e.currentTarget.valueAsNumber)}
  />
  <Campo {valor} {rango} {decimales} {unidad} etiqueta="Valor de {etiqueta}" ancho="var(--ancho-valor)" {onCambio} />
</div>

<style>
  .fila { --ancho-valor: 72px; display: flex; align-items: center; gap: 8px; min-height: var(--tactil); }
  .etiqueta { width: 84px; flex: none; }
  @media (pointer: coarse) { .fila { --ancho-valor: 92px; } }
</style>
