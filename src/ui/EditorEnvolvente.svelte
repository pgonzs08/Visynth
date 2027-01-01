<script lang="ts">
  import { app } from '../estado.svelte';
  import { limitar, RANGOS, type ADSR } from '../core/patch';
  import Campo from './Campo.svelte';

  let { grande = false }: { grande?: boolean } = $props();
  let w = $state(330);
  let h = $state(64);
  let svg: SVGSVGElement;

  const M = 10;
  const adsr = $derived(app.patch.adsr);
  const util = $derived(w - 2 * M);
  // La raíz da recorrido útil a los tiempos cortos, que es donde más se ajusta
  const aX = (v: number, max: number, parte: number) => Math.sqrt(v / max) * util * parte;
  const deX = (x: number, max: number, parte: number) => limitar(x / (util * parte), [0, 1]) ** 2 * max;
  const y = (v: number) => h - M - v * (h - 2 * M);

  const xA = $derived(M + aX(adsr.a, RANGOS.a[1], 0.25));
  const xD = $derived(xA + aX(adsr.d, RANGOS.d[1], 0.25));
  const xS = $derived(xD + util * 0.2);
  const xR = $derived(xS + aX(adsr.r, RANGOS.r[1], 0.3));
  const puntos = $derived([
    { id: 'a', nombre: 'Ataque', x: xA, y: y(1) },
    { id: 'd', nombre: 'Caída y sostenido', x: xD, y: y(adsr.s) },
    { id: 's', nombre: 'Sostenido', x: xS, y: y(adsr.s) },
    { id: 'r', nombre: 'Liberación', x: xR, y: y(0) }
  ] as const);

  const poner = (k: keyof ADSR, v: number) => { app.patch.adsr[k] = Math.round(limitar(v, RANGOS[k]) * 100) / 100; };

  let activo = $state<keyof ADSR | null>(null);
  function situar(e: PointerEvent) {
    const r = svg.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function empezar(e: PointerEvent) {
    // Se coge el punto más cercano: con el dedo no hace falta acertar
    const p = situar(e);
    activo = puntos.reduce((m, q) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(m.x - p.x, m.y - p.y) ? q : m)).id;
    svg.setPointerCapture(e.pointerId);
  }
  function mover(e: PointerEvent) {
    if (!activo) return;
    const p = situar(e);
    const nivel = 1 - (p.y - M) / (h - 2 * M);
    if (activo === 'a') poner('a', deX(p.x - M, RANGOS.a[1], 0.25));
    if (activo === 'd') poner('d', deX(p.x - xA, RANGOS.d[1], 0.25));
    if (activo === 'd' || activo === 's') poner('s', nivel);
    if (activo === 'r') poner('r', deX(p.x - xS, RANGOS.r[1], 0.3));
  }

  const campos = [
    { k: 'a', nombre: 'Ataque', unidad: 's' }, { k: 'd', nombre: 'Caída', unidad: 's' },
    { k: 's', nombre: 'Sostenido', unidad: '' }, { k: 'r', nombre: 'Liberación', unidad: 's' }
  ] as const;
</script>

<section class={[{ grande }]}>
  <h2>Envolvente (ADSR)</h2>
  <div class="caja" bind:clientWidth={w} bind:clientHeight={h}>
    <!-- Los mismos valores se editan con teclado en los campos de abajo -->
    <svg
      bind:this={svg} width={w} height={h} role="img" aria-label="Curva de la envolvente"
      onpointerdown={empezar} onpointermove={mover}
      onpointerup={() => { activo = null; }} onpointercancel={() => { activo = null; }}
    >
      <path d="M{M},{y(0)}L{puntos.map((p) => `${p.x},${p.y}`).join('L')}" fill="none" stroke="var(--texto)" stroke-width="1.5" stroke-linejoin="round" />
      {#each puntos as p (p.id)}
        <circle cx={p.x} cy={p.y} r={grande ? 7 : 4.5} fill={activo === p.id || (!activo && p.id === 'a') ? 'var(--acento)' : 'var(--texto)'} />
      {/each}
    </svg>
  </div>
  <div class="campos">
    {#each campos as { k, nombre, unidad } (k)}
      <div>
        <span class="etiqueta tenue">{nombre}</span>
        <Campo valor={adsr[k]} rango={RANGOS[k]} {unidad} etiqueta={nombre} ancho="100%" centrado onCambio={(v) => poner(k, v)} />
      </div>
    {/each}
  </div>
</section>

<style>
  section { display: flex; flex-direction: column; gap: 8px; }
  .caja { height: 64px; border: 1px solid var(--linea); border-radius: 6px; background: var(--fondo); overflow: hidden; }
  svg { display: block; cursor: grab; touch-action: none; }
  .campos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .campos div { display: flex; flex-direction: column; gap: 4px; min-width: 0; }

  .grande { flex: 1; min-height: 0; gap: 12px; }
  .grande h2 { font-size: 16px; line-height: 22px; }
  .grande .caja { position: relative; flex: 1; min-height: 140px; height: auto; background: var(--superficie); }
  .grande svg { position: absolute; }
</style>
