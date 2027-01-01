<script lang="ts">
  import { app } from '../estado.svelte';
  import { PARAMETROS, RASGOS, type Parametro, type Rasgo } from '../visual/rasgos';
  import Campo from './Campo.svelte';
  import { vivo } from './vivo.svelte';

  const NOMBRE_RASGO: Record<Rasgo, string> = { timbre: 'Timbre', intensidad: 'Intensidad', altura: 'Altura', duracion: 'Duración' };
  const NOMBRE_PARAMETRO: Record<Parametro, string> = { forma: 'Forma', tamano: 'Tamaño', color: 'Color', posicion: 'Posición', persistencia: 'Persistencia' };
  const suena = $derived(app.sonando.length > 0);
</script>

<section>
  <header><h2>Del sonido a la imagen</h2><span class="etiqueta tenue">{suena ? 'En vivo' : 'En espera'}</span></header>
  {#each RASGOS as r (r)}
    <div class="fila">
      <div class="arriba">
        <span class={['punto', { suena }]}></span>
        <span class="nombre">{NOMBRE_RASGO[r]}</span>
        <select aria-label="Parámetro visual para {NOMBRE_RASGO[r]}" bind:value={app.obra.matriz[r].parametro}>
          {#each PARAMETROS as p (p)}<option value={p}>{NOMBRE_PARAMETRO[p]}</option>{/each}
        </select>
      </div>
      <div class="abajo">
        <div class="medidor" role="meter" aria-label="{NOMBRE_RASGO[r]} en vivo" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(vivo[r] * 100)}>
          <span style:transform="scaleX({vivo[r]})"></span>
        </div>
        <input type="range" min="0" max="100" aria-label="Cantidad de {NOMBRE_RASGO[r]}" bind:value={app.obra.matriz[r].cantidad} />
        <Campo valor={app.obra.matriz[r].cantidad} rango={[0, 100]} decimales={0} etiqueta="Cantidad de {NOMBRE_RASGO[r]}, en porcentaje" ancho="44px" onCambio={(v) => { app.obra.matriz[r].cantidad = v; }} />
      </div>
    </div>
  {/each}
</section>

<style>
  header { display: flex; justify-content: space-between; align-items: baseline; }
  .fila { padding: 8px 0 4px; border-bottom: 1px solid var(--linea); }
  .arriba, .abajo { display: flex; align-items: center; gap: 8px; }
  .nombre { flex: 1; font-weight: 500; font-size: 13px; }
  .punto { width: 8px; height: 8px; border-radius: 50%; border: 1px solid var(--tenue); }
  .punto.suena { background: var(--acento); border-color: var(--acento); }
  select { width: 140px; }
  .medidor { width: 64px; height: 6px; flex: none; border-radius: 2px; background: var(--fondo); overflow: hidden; }
  .medidor span { display: block; height: 100%; background: var(--texto); transform-origin: left; }
</style>
