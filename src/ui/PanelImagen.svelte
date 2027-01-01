<script lang="ts">
  import { app } from '../estado.svelte';
  import { PALETAS } from '../visual/paletas';
  import Deslizador from './Deslizador.svelte';
  import Matriz from './Matriz.svelte';
</script>

<Matriz />

<section>
  <h2>Paleta de color</h2>
  <div class="paletas" role="radiogroup" aria-label="Paleta de color">
    {#each PALETAS as p (p.id)}
      <label class={[{ elegida: app.obra.paleta === p.id }]}>
        <input class="oculto" type="radio" name="paleta" value={p.id} bind:group={app.obra.paleta} />
        <span class="etiqueta">{p.nombre}</span>
        <span class="muestras">{#each p.colores.slice(0, 3) as c (c)}<i style:background={c}></i>{/each}</span>
      </label>
    {/each}
  </div>
</section>

<section>
  <h2>Duración de la huella</h2>
  <Deslizador etiqueta="Huella" valor={app.obra.huella} rango={[0.5, 12]} decimales={1} unidad="s" onCambio={(v) => { app.obra.huella = v; }} />
</section>

<style>
  section { padding-top: 16px; }
  .paletas { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; padding-bottom: 16px; border-bottom: 1px solid var(--linea); }
  label { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: var(--tactil); padding: 0 8px; border: 1px solid var(--linea); border-radius: 6px; background: var(--fondo); color: var(--tenue); cursor: pointer; }
  label:focus-within { outline: 2px solid var(--acento); outline-offset: 1px; }
  .elegida { border-color: var(--acento); color: var(--texto); }
  .muestras { display: flex; gap: 2px; }
  i { width: 10px; height: 10px; border-radius: 50%; }
</style>
