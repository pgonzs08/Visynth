<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity';
  import { app, formatearTiempo } from '../estado.svelte';
  import Avanzado from './Avanzado.svelte';
  import Avisos from './Avisos.svelte';
  import BarraSuperior from './BarraSuperior.svelte';
  import ControlesLienzo from './ControlesLienzo.svelte';
  import EditorArmonicos from './EditorArmonicos.svelte';
  import EditorEnvolvente from './EditorEnvolvente.svelte';
  import EditorFiltro from './EditorFiltro.svelte';
  import GuardarPreset from './GuardarPreset.svelte';
  import HojaObra from './HojaObra.svelte';
  import Icono from './Icono.svelte';
  import type { NombreIcono } from './iconos';
  import Lienzo from './Lienzo.svelte';
  import Octava from './Octava.svelte';
  import PanelImagen from './PanelImagen.svelte';
  import Piano from './Piano.svelte';
  import Reproductor from './Reproductor.svelte';
  import SelectorPreset from './SelectorPreset.svelte';
  import TecladoOrdenador, { rotulos } from './TecladoOrdenador.svelte';
  import VistaCanciones from './VistaCanciones.svelte';
  import VistaSonido from './VistaSonido.svelte';

  const apaisado = new MediaQuery('(orientation: landscape) and (max-height: 500px)');
  const estrecho = new MediaQuery('(max-width: 767px)');
  const amplio = new MediaQuery('(min-width: 1200px)');
  const modo = $derived(apaisado.current ? 'horizontal' : estrecho.current ? 'movil' : 'escritorio');

  const VISTAS: { id: 'tocar' | 'sonido' | 'canciones' | 'obra'; nombre: string; icono: NombreIcono }[] = [
    { id: 'tocar', nombre: 'Tocar', icono: 'piano' },
    { id: 'sonido', nombre: 'Sonido', icono: 'ajustes' },
    { id: 'canciones', nombre: 'Canciones', icono: 'canciones' },
    { id: 'obra', nombre: 'Obra', icono: 'paleta' }
  ];
  let vista = $state<(typeof VISTAS)[number]['id']>('tocar');
  let pestana = $state<'sonido' | 'imagen'>('sonido');
  let teclado = $state(true);
  let controles = $state(true);
  let marco: HTMLElement;
  let letras = $state<string[]>([]);
  void rotulos().then((r) => { letras = r; });

  // En pantallas amplias el panel nace abierto; en tableta es un cajón que nace cerrado
  let panel = $derived(amplio.current);

  // Una octava central en el móvil; en el resto el teclado empieza más grave
  $effect(() => { app.octava = modo === 'movil' ? 4 : 3; });

  const mostrarBarra = $derived(modo !== 'movil' || vista !== 'obra' || controles);
</script>

<TecladoOrdenador />

<div class="app {modo}" data-vista={modo === 'movil' ? vista : null}>
  {#if modo === 'escritorio'}
    <BarraSuperior {panel} onPanel={() => { panel = !panel; }} />
  {:else if modo === 'movil' && vista === 'tocar'}
    <header class="cabecera">
      <button class="btn icono-solo" type="button" aria-label="Preset anterior" onclick={() => app.moverPreset(-1)}><Icono nombre="izquierda" /></button>
      <div class="titulo"><span class="etiqueta tenue">Preset</span><h2 class="recortado">{app.nombrePreset}</h2></div>
      <button class="btn icono-solo" type="button" aria-label="Preset siguiente" onclick={() => app.moverPreset(1)}><Icono nombre="derecha" /></button>
      <span class="hueco"></span>
      <button class={['btn icono-solo', { activo: app.mute }]} type="button" aria-pressed={app.mute} aria-label="Silenciar" onclick={() => app.alternarMute()}>
        <Icono nombre={app.mute ? 'silencio' : 'volumen'} />
      </button>
    </header>
  {:else if modo === 'movil' && vista === 'canciones'}
    <VistaCanciones />
  {/if}

  <!-- Un solo lienzo para todas las vistas: la obra no se interrumpe al navegar -->
  <main bind:this={marco}>
    <Lienzo />
    {#if modo === 'movil' && vista === 'obra'}
      <button class="tapa" type="button" aria-label={controles ? 'Ocultar controles' : 'Mostrar controles'} onclick={() => { controles = !controles; }}></button>
      {#if controles}
        <div class="encima"><span class="pista etiqueta tenue">Toca para ocultar</span><ControlesLienzo movil /></div>
      {/if}
    {:else if modo === 'movil' && vista === 'sonido'}
      <div class="abajo"><SelectorPreset /><GuardarPreset /></div>
    {:else if modo === 'movil'}
      <div class="encima"><Avisos /></div>
    {:else if modo === 'horizontal'}
      <div class="encima">
        <div class="caja"><span class="etiqueta tenue">Preset</span><SelectorPreset /></div>
        <span class="hueco"></span>
        <div class="caja"><Octava octavas={2} /></div>
        <button class="btn principal" type="button" onclick={() => app.alternarReproduccion()}>
          <Icono nombre={app.reproduciendo ? 'pausa' : 'reproducir'} tam={20} />{app.reproduciendo ? 'Pausa' : 'Reproducir'}
        </button>
      </div>
    {:else}
      <div class="encima"><Avisos /><span class="hueco"></span>
        <ControlesLienzo onCompleta={() => void (document.fullscreenElement ? document.exitFullscreen() : marco.requestFullscreen())} />
      </div>
      {#if app.sonando.length}
        <div class="notas mono"><i></i><span class="recortado">{app.reproduciendo ? 'Reproduciendo' : 'Sonando'}: {app.sonando.map((s) => s.etiqueta).join(' · ')}</span></div>
      {/if}
    {/if}
  </main>

  {#if modo === 'escritorio'}
    {#if panel}
      <aside aria-label="Controles de sonido e imagen">
        <div class="pestanas" role="tablist" aria-label="Modo de edición">
          {#each [['sonido', 'Sonido'], ['imagen', 'Imagen']] as const as [id, nombre] (id)}
            <button role="tab" type="button" id="tab-{id}" aria-selected={pestana === id} aria-controls="panel" onclick={() => { pestana = id; }}>
              {#if pestana === id}<i></i>{/if}{nombre}
            </button>
          {/each}
        </div>
        <div class="contenido" id="panel" role="tabpanel" aria-labelledby="tab-{pestana}">
          {#if pestana === 'sonido'}
            <EditorArmonicos /><hr /><EditorEnvolvente /><hr /><EditorFiltro /><hr />
            <Avanzado />
            <button class="btn sorpresa" type="button" onclick={() => app.sorprender()}><span><Icono nombre="sorpresa" /></span>Sorpréndeme</button>
          {:else}
            <PanelImagen />
          {/if}
        </div>
      </aside>
    {/if}
    <footer>
      <Reproductor {teclado} onTeclado={() => { teclado = !teclado; }} />
      {#if teclado}
        <div class="teclado">
          <Octava octavas={amplio.current ? 3 : 2} apilado />
          <Piano octavas={amplio.current ? 3 : 2} atajos={letras} />
        </div>
      {/if}
    </footer>
  {:else if modo === 'horizontal'}
    <footer class="teclas"><Piano octavas={2} /></footer>
  {:else}
    {#if vista === 'tocar'}
      <section class="toque" aria-label="Teclado">
        <div><span class="etiqueta tenue">Teclado</span><Octava octavas={1} conDo /></div>
        <div class="teclas"><Piano octavas={1} conDo /></div>
      </section>
    {:else if vista === 'sonido'}
      <VistaSonido />
    {:else if vista === 'obra' && controles}
      <HojaObra />
    {/if}

    {#if mostrarBarra}
      {#if app.cancion}
        <section class="mini" aria-label="Reproductor">
          <div>
            <p class="recortado">{app.cancion.nombre}</p>
            <p class="mono tenue">{formatearTiempo(app.posicion)} / {formatearTiempo(app.cancion.duracion)}</p>
          </div>
          <button class="btn principal icono-solo" type="button" aria-label={app.reproduciendo ? 'Pausar canción' : 'Reproducir canción'} onclick={() => app.alternarReproduccion()}>
            <Icono nombre={app.reproduciendo ? 'pausa' : 'reproducir'} tam={20} />
          </button>
          <button class="btn icono-solo" type="button" aria-label="Detener canción" onclick={() => app.parar()}><Icono nombre="parar" tam={20} /></button>
        </section>
      {/if}
      <nav aria-label="Navegación principal">
        {#each VISTAS as v (v.id)}
          <button type="button" aria-current={vista === v.id ? 'page' : undefined} onclick={() => { vista = v.id; controles = true; }}>
            <Icono nombre={v.icono} tam={20} /><span class="etiqueta">{v.nombre}</span>
          </button>
        {/each}
      </nav>
    {/if}
  {/if}
</div>

<style>
  .app { height: 100dvh; }
  main { position: relative; min-width: 0; min-height: 0; background: var(--fondo); overflow: hidden; }
  .hueco { flex: 1; }
  i { width: 6px; height: 6px; flex: none; border-radius: 50%; background: var(--acento); }

  .encima { position: absolute; inset: 16px 16px auto; display: flex; align-items: flex-start; gap: 8px; pointer-events: none; }
  .encima > :global(*) { pointer-events: auto; }

  /* Escritorio */
  .escritorio { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr) auto; position: relative; }
  .escritorio > :global(header), footer { grid-column: 1 / -1; }
  aside { display: flex; flex-direction: column; width: 380px; min-height: 0; background: var(--superficie); border-left: 1px solid var(--linea); }
  .pestanas { display: grid; grid-template-columns: 1fr 1fr; flex: none; border-bottom: 1px solid var(--linea); }
  .pestanas button { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: var(--tactil); border: 0; border-bottom: 2px solid transparent; background: none; color: var(--tenue); font-size: 13px; font-weight: 600; cursor: pointer; }
  .pestanas button[aria-selected='true'] { border-color: var(--acento); color: var(--texto); }
  .contenido { flex: 1; min-height: 0; padding: 12px 16px; overflow-y: auto; }
  hr { margin: 12px 0; border: 0; border-top: 1px solid var(--linea); }
  .sorpresa { width: 100%; margin-top: 12px; }
  .sorpresa span { display: flex; color: var(--acento); }
  .notas { position: absolute; left: 16px; bottom: 16px; display: flex; align-items: center; gap: 8px; max-width: calc(100% - 32px); padding: 5px 10px; border: 1px solid var(--linea); border-radius: 6px; background: var(--superficie); }
  footer { background: var(--superficie); border-top: 1px solid var(--linea); }
  .teclado { display: flex; gap: 12px; height: 88px; padding: 4px 16px; border-top: 1px solid var(--linea); align-items: center; }
  @media (max-width: 1199px) {
    /* Tableta: el panel es un cajón sobre la obra */
    .escritorio main { grid-column: 1 / -1; grid-row: 2; }
    .escritorio aside { grid-column: 2; grid-row: 2; z-index: 2; width: min(380px, 100vw); }
    .teclado { height: 120px; }
  }

  /* Móvil */
  .movil { display: flex; flex-direction: column; }
  .movil main { flex: 1; }
  .movil .encima { inset: 8px 8px auto; }
  .movil[data-vista='canciones'] main { display: none; }
  .movil[data-vista='sonido'] main { flex: none; height: calc(88px + env(safe-area-inset-top)); border-bottom: 1px solid var(--linea); }
  .movil[data-vista='obra'] .encima { top: calc(12px + env(safe-area-inset-top)); align-items: center; justify-content: space-between; }
  .abajo { position: absolute; left: 12px; right: 12px; bottom: 8px; display: flex; justify-content: space-between; }
  .tapa { position: absolute; inset: 0; width: 100%; border: 0; background: none; }
  .tapa:focus-visible { outline-offset: -4px; }
  .encima > .pista { padding: 4px 8px; border: 1px solid var(--linea); border-radius: 6px; background: var(--superficie); pointer-events: none; }
  .cabecera { display: flex; align-items: center; gap: 12px; flex: none; padding: 8px 12px; padding-top: calc(8px + env(safe-area-inset-top)); background: var(--superficie); border-bottom: 1px solid var(--linea); }
  .titulo { min-width: 96px; max-width: 170px; }
  .titulo h2 { font-size: 16px; line-height: 20px; }
  .toque { flex: none; padding: 8px 12px 12px; background: var(--superficie); border-top: 1px solid var(--linea); }
  .toque > div:first-child { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .toque .teclas { height: clamp(120px, 24dvh, 200px); }
  .mini { display: flex; align-items: center; gap: 4px; flex: none; padding: 4px 12px; background: var(--superficie); border-top: 1px solid var(--linea); }
  .mini div { flex: 1; min-width: 0; font-size: 12px; line-height: 16px; }
  nav { display: grid; grid-template-columns: repeat(4, 1fr); flex: none; padding-bottom: env(safe-area-inset-bottom); background: var(--superficie); border-top: 1px solid var(--linea); }
  nav button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-height: 52px; padding: 4px 0; border: 0; border-top: 2px solid transparent; background: none; color: var(--tenue); }
  nav button[aria-current] { border-color: var(--acento); color: var(--acento); }

  /* Móvil en horizontal: interpretación */
  .horizontal { display: grid; grid-template-rows: minmax(0, 1fr) auto; }
  .horizontal .encima { inset: 8px max(12px, env(safe-area-inset-right)) auto max(12px, env(safe-area-inset-left)); }
  .horizontal .teclas { height: min(44dvh, 170px); padding: 4px max(4px, env(safe-area-inset-right)) calc(4px + env(safe-area-inset-bottom)) max(4px, env(safe-area-inset-left)); }
  .caja { display: flex; align-items: center; gap: 8px; padding: 4px; border: 1px solid var(--linea); border-radius: 6px; background: var(--superficie); }
  .caja > .etiqueta { padding-left: 4px; }
</style>
