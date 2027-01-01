<script lang="ts">
  import { app } from '../estado.svelte';
  import { limitar, NUM_ARMONICOS } from '../core/patch';
  import Campo from './Campo.svelte';

  let { grande = false }: { grande?: boolean } = $props();
  let elegido = $state(0);
  let caja: HTMLElement;
  let anterior: { i: number; v: number } | null = null;

  const pesos = $derived(app.patch.armonicos);
  const onda = $derived.by(() => {
    const n = 160;
    const puntos = Array.from({ length: n + 1 }, (_, k) => {
      const fase = (k / n) * Math.PI * 6;
      return pesos.reduce((s, p, i) => s + p * Math.sin(fase * (i + 1)), 0);
    });
    const max = Math.max(0.5, ...puntos.map(Math.abs));
    return 'M' + puntos.map((y, k) => `${((k / n) * 300).toFixed(1)},${(20 - (y / max) * 16).toFixed(1)}`).join('L');
  });

  const poner = (i: number, v: number) => { app.patch.armonicos[i] = Math.round(limitar(v, [0, 1]) * 100) / 100; };

  function dibujar(e: PointerEvent) {
    const r = caja.getBoundingClientRect();
    const i = limitar(Math.floor(((e.clientX - r.left) / r.width) * NUM_ARMONICOS), [0, NUM_ARMONICOS - 1]);
    const v = 1 - (e.clientY - r.top) / r.height;
    // Un gesto rápido se salta barras: se rellenan las intermedias
    const desde = anterior ?? { i, v };
    const pasos = Math.abs(i - desde.i);
    for (let k = 1; k <= pasos; k++) {
      poner(desde.i + Math.sign(i - desde.i) * k, desde.v + ((v - desde.v) * k) / pasos);
    }
    poner(i, v);
    anterior = { i, v };
    elegido = i;
  }

  function teclear(e: KeyboardEvent, i: number) {
    const cambio = { ArrowUp: 0.05, ArrowDown: -0.05, PageUp: 0.2, PageDown: -0.2 }[e.key];
    const salto = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (cambio) poner(i, pesos[i] + cambio);
    else if (salto) {
      elegido = limitar(i + salto, [0, NUM_ARMONICOS - 1]);
      (caja.children[elegido] as HTMLElement).focus();
    } else return;
    e.preventDefault();
  }
</script>

<section class={[{ grande }]}>
  <header>
    <div>
      <h2>Armónicos</h2>
      {#if grande}<p class="tenue ayuda">Arrastra sobre las barras para esculpir el timbre</p>{/if}
    </div>
    <div class="valor">
      <span class="mono tenue">A{elegido + 1}</span>
      <Campo valor={pesos[elegido]} rango={[0, 1]} etiqueta="Amplitud del armónico {elegido + 1}" ancho="56px" onCambio={(v) => poner(elegido, v)} />
    </div>
  </header>

  <svg class="caja onda" viewBox="0 0 300 40" preserveAspectRatio="none" role="img" aria-label="Forma de onda resultante">
    <path d="M0,20H300" stroke="var(--linea)" vector-effect="non-scaling-stroke" />
    <path d={onda} fill="none" stroke="var(--texto)" stroke-width="1.5" vector-effect="non-scaling-stroke" />
  </svg>

  <div
    class="caja barras" bind:this={caja} role="group" aria-label="16 barras de armónicos"
    onpointerdown={(e) => { caja.setPointerCapture(e.pointerId); anterior = null; dibujar(e); }}
    onpointermove={(e) => { if (caja.hasPointerCapture(e.pointerId)) dibujar(e); }}
  >
    {#each pesos as peso, i}
      <div
        class={['barra', { elegida: i === elegido, media: peso < 0.2, baja: peso < 0.11 }]}
        role="slider" tabindex={i === elegido ? 0 : -1} aria-orientation="vertical"
        aria-label="Armónico {i + 1}" aria-valuemin="0" aria-valuemax="1" aria-valuenow={peso}
        onfocus={() => { elegido = i; }} onkeydown={(e) => teclear(e, i)}
      ><span style:height="{Math.max(1.5, peso * 100)}%"></span></div>
    {/each}
  </div>
</section>

<style>
  section { display: flex; flex-direction: column; gap: 8px; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .valor { display: flex; align-items: center; gap: 6px; }
  .ayuda { font-size: 12px; line-height: 16px; }
  .caja { border: 1px solid var(--linea); border-radius: 6px; background: var(--fondo); }
  .onda { width: 100%; height: 40px; padding: 0 4px; }
  .barras { display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); height: 80px; padding: 4px 2px; cursor: crosshair; touch-action: none; }
  .barra { display: flex; align-items: flex-end; height: 100%; padding: 0 2px; border-radius: 4px; }
  .barra span { width: 100%; border-radius: 3px; background: var(--texto); }
  .media span { background: var(--tenue); }
  .baja span { background: var(--linea-fuerte); }
  .elegida span { background: var(--acento); }

  .grande { flex: 1; min-height: 0; gap: 12px; }
  .grande h2 { font-size: 16px; line-height: 22px; }
  .grande .caja { background: var(--superficie); }
  .grande .onda { flex: none; height: 64px; }
  .grande .barras { flex: 1; min-height: 120px; height: auto; padding: 8px 6px; }
</style>
