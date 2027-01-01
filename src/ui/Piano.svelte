<script lang="ts">
  import { nombreNotaMIDI } from '../core/notas';
  import { app } from '../estado.svelte';

  interface Props {
    octavas: number;
    /** Añade el Do agudo que cierra la escala */
    conDo?: boolean;
    /** Letras del ordenador que corresponden a cada tecla, de grave a aguda */
    atajos?: string[];
  }
  let { octavas, conDo = false, atajos }: Props = $props();

  const NEGRAS = new Set([1, 3, 6, 8, 10]);
  const base = $derived((app.octava + 1) * 12);
  const teclas = $derived.by(() => {
    let blancas = 0;
    return Array.from({ length: octavas * 12 + (conDo ? 1 : 0) }, (_, i) => {
      const negra = NEGRAS.has(i % 12);
      if (!negra) blancas++;
      const nombre = nombreNotaMIDI(base + i);
      return { i, negra, nombre, antes: blancas, rotulo: atajos ? atajos[i] : negra ? nombre.slice(0, 2) : nombre };
    });
  });
  const totalBlancas = $derived(octavas * 7 + (conDo ? 1 : 0));
  const activas = $derived(new Set(app.sonando.map((s) => s.nota)));

  let piano: HTMLElement;
  const dedos = new Map<number, number | null>(); // pointerId -> nota

  function notaEn(e: PointerEvent): number | null {
    const tecla = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-i]');
    return tecla && piano.contains(tecla) ? base + Number(tecla.dataset.i) : null;
  }

  /** Mueve un dedo a otra nota (o a ninguna). Varios dedos pueden compartir tecla. */
  function mover(id: number, nota: number | null): void {
    const previa = dedos.get(id) ?? null;
    if (nota === previa) return;
    dedos.set(id, nota);
    const ocupadas = [...dedos].filter(([otro]) => otro !== id).map(([, n]) => n);
    if (previa !== null && !ocupadas.includes(previa)) app.soltar('tactil', previa);
    if (nota !== null && !ocupadas.includes(nota)) app.tocar('tactil', nota);
  }

  function levantar(e: PointerEvent): void {
    if (!dedos.has(e.pointerId)) return;
    mover(e.pointerId, null);
    dedos.delete(e.pointerId);
  }

  function soltarTodo(): void {
    for (const id of [...dedos.keys()]) mover(id, null);
    dedos.clear();
  }

  // Al cambiar de octava o de vista no puede quedar nada sonando
  $effect(() => {
    void base;
    return soltarTodo;
  });
</script>

<svelte:window
  onpointermove={(e) => { if (dedos.has(e.pointerId)) mover(e.pointerId, notaEn(e)); }}
  onpointerup={levantar} onpointercancel={levantar} onblur={soltarTodo}
/>

<div
  class="piano" bind:this={piano} role="group" aria-label="Teclado de piano"
  onpointerdown={(e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    mover(e.pointerId, notaEn(e));
  }}
  oncontextmenu={(e) => e.preventDefault()}
>
  {#each teclas as { i, negra, nombre, antes, rotulo } (i)}
    <button
      type="button" tabindex="-1" data-i={i} class={[negra ? 'negra' : 'blanca', { activa: activas.has(base + i) }]}
      style:left={negra ? `${(antes / totalBlancas) * 100}%` : null}
      style:width={negra ? `${62 / totalBlancas}%` : null}
      aria-label={nombre} aria-pressed={activas.has(base + i)}
      onclick={(e) => {
        // Los lectores de pantalla pulsan sin puntero: se toca una nota breve
        if (e.detail === 0) {
          app.tocar('tactil', base + i);
          setTimeout(() => app.soltar('tactil', base + i), 400);
        }
      }}
    >
      {#if activas.has(base + i)}<i></i>{/if}
      <span class="mono">{rotulo}</span>
    </button>
  {/each}
</div>

<style>
  .piano { position: relative; display: flex; width: 100%; height: 100%; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  button {
    display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px;
    padding: 0 0 6px; border: 1px solid var(--linea); border-radius: 0 0 6px 6px; cursor: pointer;
  }
  .blanca { flex: 1; min-width: 0; background: var(--texto); color: var(--fondo); }
  .negra { position: absolute; top: 0; height: 60%; padding: 0 0 4px; transform: translateX(-50%); background: #181816; color: var(--tenue); z-index: 1; }
  .activa { background: var(--acento); color: var(--sobre-acento); }
  i { width: 6px; height: 6px; border-radius: 50%; background: var(--sobre-acento); }
  span { pointer-events: none; }
</style>
