<script lang="ts">
  import { app } from '../estado.svelte';
  import { ESCENAS } from '../visual/escenas';
  import { PALETAS } from '../visual/paletas';
  import Deslizador from './Deslizador.svelte';
  import Matriz from './Matriz.svelte';
</script>

<section aria-label="Ajustes de la obra">
  <div class="selectores">
    <label><span class="etiqueta tenue">Escena</span>
      <select bind:value={app.obra.escena}>{#each ESCENAS as e (e.id)}<option value={e.id}>{e.nombre}</option>{/each}</select>
    </label>
    <label><span class="etiqueta tenue">Paleta</span>
      <select bind:value={app.obra.paleta}>{#each PALETAS as p (p.id)}<option value={p.id}>{p.nombre}</option>{/each}</select>
    </label>
  </div>
  <Matriz />
  <Deslizador etiqueta="Huella" valor={app.obra.huella} rango={[0.5, 12]} decimales={1} unidad="s" onCambio={(v) => { app.obra.huella = v; }} />
  <label class="casilla"><input type="checkbox" bind:checked={app.obra.reducirMovimiento} />Reducir movimiento</label>
</section>

<style>
  section { flex: none; max-height: 42dvh; padding: 12px; overflow-y: auto; overscroll-behavior: contain; background: var(--superficie); border-top: 1px solid var(--linea); }
  .selectores { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--linea); }
  .selectores label { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  select { width: 100%; }
  .casilla { display: flex; align-items: center; gap: 8px; min-height: var(--tactil); }
</style>
