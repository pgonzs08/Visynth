<script lang="ts">
  import { onMount } from 'svelte';
  import type { EstadoVoz } from '../audio/motor';
  import { midiAFrecuencia } from '../core/notas';
  import { app } from '../estado.svelte';
  import type { VozVisual } from '../visual/escena';
  import { ESCENAS } from '../visual/escenas';
  import { FONDO, PALETAS } from '../visual/paletas';
  import { aplicarMatriz, calcularRasgos, RASGOS, type Rasgos } from '../visual/rasgos';
  import { obra } from './obra.svelte';
  import { vivo } from './vivo.svelte';

  let caja: HTMLDivElement;

  const escena = $derived((ESCENAS.find((e) => e.id === app.obra.escena) ?? ESCENAS[0]).crear());
  const paleta = $derived(PALETAS.find((p) => p.id === app.obra.paleta) ?? PALETAS[0]);

  // Antes de la primera nota, unas voces mudas enseñan lo que el lienzo sabe hacer
  const NOTAS_REPOSO = [45, 57, 64, 52, 72, 60, 67, 81];
  let mudas: { nacida: number; voz: EstadoVoz }[] = [];
  let cuenta = 0;
  function reposo(t: number): EstadoVoz[] {
    const ultima = mudas[mudas.length - 1];
    if (!ultima || t - ultima.nacida > 2) {
      const nota = NOTAS_REPOSO[cuenta++ % NOTAS_REPOSO.length];
      mudas.push({
        nacida: t,
        voz: {
          clave: -cuenta, nota, etiqueta: '', freqBase: midiAFrecuencia(nota), pulsada: false,
          velocidad: 0.5 + 0.4 * Math.random(), edad: 0, nivel: 0, semilla: Math.random()
        }
      });
    }
    mudas = mudas.filter((m) => t - m.nacida < 6);
    return mudas.map(({ nacida, voz }) => ({
      ...voz, edad: t - nacida, nivel: Math.sin((Math.PI * (t - nacida)) / 6)
    }));
  }

  onMount(() => {
    let desmontado = false;
    let quitar = () => {};

    void import('p5').then(({ default: p5 }) => {
      if (desmontado) return;
      const sketch = new p5((p: InstanceType<typeof p5>) => {
        p.setup = () => {
          p.pixelDensity(Math.min(2, devicePixelRatio));
          p.createCanvas(Math.max(1, caja.clientWidth), Math.max(1, caja.clientHeight));
        };

        p.draw = () => {
          const t = p.millis() / 1000;
          const audibles = app.fotograma();
          const patch = app.patch;
          const voces: VozVisual[] = (app.enReposo && !audibles.length ? reposo(t) : audibles)
            .map((voz) => ({ ...voz, visual: aplicarMatriz(calcularRasgos(voz, patch), app.obra.matriz) }));

          // Medidores del panel: la voz más fuerte manda
          const fuerte = audibles.reduce<EstadoVoz | null>(
            (m, v) => (!m || v.nivel * v.velocidad > m.nivel * m.velocidad ? v : m), null
          );
          const rasgos: Rasgos | null = fuerte && calcularRasgos(fuerte, patch);
          for (const r of RASGOS) vivo[r] = rasgos?.[r] ?? 0;

          const ctx = p.drawingContext as CanvasRenderingContext2D;
          ctx.fillStyle = FONDO;
          ctx.fillRect(0, 0, p.width, p.height);
          escena.dibujar({
            ctx, t, dt: p.deltaTime / 1000, ancho: p.width, alto: p.height, voces,
            armonicos: patch.armonicos, paleta, huella: app.obra.huella,
            calma: app.obra.reducirMovimiento
          });
          obra.fotograma(ctx.canvas);
        };
      }, caja);

      const observador = new ResizeObserver(() => {
        // Con tamaño cero la vista está oculta: se conserva el lienzo tal cual
        if (caja.clientWidth && caja.clientHeight) sketch.resizeCanvas(caja.clientWidth, caja.clientHeight);
      });
      observador.observe(caja);
      quitar = () => {
        observador.disconnect();
        sketch.remove();
      };
    });

    return () => {
      desmontado = true;
      quitar();
    };
  });
</script>

<div class="lienzo" bind:this={caja} role="img" aria-label="Obra visual generada por la música"></div>

<style>
  .lienzo { position: absolute; inset: 0; overflow: hidden; }
  .lienzo :global(canvas) { display: block; }
</style>
