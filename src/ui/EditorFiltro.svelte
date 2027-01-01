<script lang="ts">
  import { app } from '../estado.svelte';
  import { limitar, RANGOS, respuestaFiltro } from '../core/patch';
  import Deslizador from './Deslizador.svelte';

  let { grande = false }: { grande?: boolean } = $props();
  let w = $state(330);
  let h = $state(48);
  let arrastrando = $state(false);

  const filtro = $derived(app.patch.filtro);
  const F: readonly [number, number] = [40, 18000];
  const aX = (f: number) => (Math.log(f / F[0]) / Math.log(F[1] / F[0])) * w;
  const aY = (db: number) => h * (0.5 - db / 48);
  const curva = $derived(
    'M' + Array.from({ length: 81 }, (_, i) => {
      const f = F[0] * (F[1] / F[0]) ** (i / 80);
      const db = 20 * Math.log10(respuestaFiltro(f, filtro));
      return `${((i / 80) * w).toFixed(1)},${Math.min(h - 3, aY(db)).toFixed(1)}`;
    }).join('L')
  );

  function mover(e: PointerEvent & { currentTarget: SVGSVGElement }) {
    if (!arrastrando) return;
    const r = e.currentTarget.getBoundingClientRect();
    const f = F[0] * (F[1] / F[0]) ** ((e.clientX - r.left) / r.width);
    app.patch.filtro.corte = Math.round(limitar(f, RANGOS.corte));
    app.patch.filtro.resonancia = Math.round(limitar((0.5 - (e.clientY - r.top) / r.height) * 48, RANGOS.resonancia) * 10) / 10;
  }
</script>

<section class={[{ grande }]}>
  <h2>Filtro</h2>
  <div class="caja" bind:clientWidth={w} bind:clientHeight={h}>
    <svg
      width={w} height={h} role="img" aria-label="Curva del filtro"
      onpointerdown={(e) => { arrastrando = true; e.currentTarget.setPointerCapture(e.pointerId); mover(e); }}
      onpointermove={mover} onpointerup={() => { arrastrando = false; }} onpointercancel={() => { arrastrando = false; }}
    >
      <path d={curva} fill="none" stroke="var(--texto)" stroke-width="1.5" />
      <circle cx={aX(filtro.corte)} cy={aY(filtro.resonancia)} r={grande ? 7 : 4.5} fill="var(--acento)" />
    </svg>
  </div>
  <div>
    <Deslizador etiqueta="Corte" valor={filtro.corte} rango={RANGOS.corte} decimales={0} unidad="Hz" log onCambio={(v) => { app.patch.filtro.corte = v; }} />
    <Deslizador etiqueta="Resonancia" valor={filtro.resonancia} rango={RANGOS.resonancia} decimales={1} onCambio={(v) => { app.patch.filtro.resonancia = v; }} />
  </div>
</section>

<style>
  section { display: flex; flex-direction: column; gap: 8px; }
  .caja { height: 48px; border: 1px solid var(--linea); border-radius: 6px; background: var(--fondo); overflow: hidden; }
  svg { display: block; cursor: grab; touch-action: none; }
  .grande { flex: 1; min-height: 0; gap: 12px; }
  .grande h2 { font-size: 16px; line-height: 22px; }
  .grande .caja { position: relative; flex: 1; min-height: 140px; height: auto; background: var(--superficie); }
  .grande svg { position: absolute; }
</style>
