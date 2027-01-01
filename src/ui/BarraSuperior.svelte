<script lang="ts">
  import { app } from '../estado.svelte';
  import Campo from './Campo.svelte';
  import GuardarPreset from './GuardarPreset.svelte';
  import Icono from './Icono.svelte';
  import SelectorPreset from './SelectorPreset.svelte';

  let { panel, onPanel }: { panel: boolean; onPanel: () => void } = $props();
</script>

<header>
  <div class="grupo">
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="0.5" y="0.5" width="23" height="23" rx="5" fill="var(--fondo)" stroke="var(--linea)" />
      <path d="M4 13c2-7 5-7 8 0s6 5 7-3" fill="none" stroke="var(--texto)" stroke-width="2" stroke-linecap="round" />
      <circle cx="19" cy="8" r="2.2" fill="var(--acento)" />
    </svg>
    <h1>Visynth</h1>
    <span class="raya"></span>
    <button class="btn icono-solo" type="button" aria-label="Preset anterior" onclick={() => app.moverPreset(-1)}><Icono nombre="izquierda" /></button>
    <SelectorPreset ancho="164px" />
    <button class="btn icono-solo" type="button" aria-label="Preset siguiente" onclick={() => app.moverPreset(1)}><Icono nombre="derecha" /></button>
    <GuardarPreset conTexto />
  </div>

  <div class="grupo">
    {#if app.midi.tipo === 'conectado' || app.midi.tipo === 'listo'}
      <span class="chip" role="status" title={app.midi.tipo === 'conectado' ? app.midi.nombre : null}>
        <i class={[{ ok: app.midi.tipo === 'conectado' }]}></i><Icono nombre="usb" tam={16} />
        <span class="recortado">{app.midi.tipo === 'conectado' ? `MIDI: ${app.midi.nombre}` : 'MIDI: sin teclados'}</span>
      </span>
    {:else if app.midi.tipo === 'sinConectar'}
      <button class="btn" type="button" aria-label="Conectar teclado MIDI" onclick={() => app.conectarMidi()}><Icono nombre="usb" tam={16} /><span class="texto">Conectar MIDI</span></button>
    {:else}
      <button class="chip alerta" type="button" onclick={() => { app.avisoInicio = false; app.avisoMidi = true; }}>
        <Icono nombre="alerta" tam={16} /><span class="texto">MIDI no disponible</span>
      </button>
    {/if}

    <label class="btn casilla" title="Reducir movimiento">
      <input type="checkbox" bind:checked={app.obra.reducirMovimiento} aria-label="Reducir movimiento" />
      <span class="etiqueta tenue texto">Reducir movimiento</span>
    </label>

    <div class="volumen">
      <Icono nombre="volumen" />
      <span class="etiqueta tenue texto">Volumen</span>
      <input type="range" min="0" max="100" aria-label="Volumen general" value={app.volumen} oninput={(e) => app.setVolumen(e.currentTarget.valueAsNumber)} />
      <Campo valor={app.volumen} rango={[0, 100]} decimales={0} etiqueta="Valor del volumen" ancho="44px" onCambio={(v) => app.setVolumen(v)} />
    </div>

    <button class={['btn', { activo: app.mute }]} type="button" aria-pressed={app.mute} aria-label="Silenciar" onclick={() => app.alternarMute()}>
      <Icono nombre="silencio" /><span class="texto">{app.mute ? 'Silenciado' : 'Silenciar'}</span>
    </button>
    <button class="btn icono-solo" type="button" aria-expanded={panel} aria-label={panel ? 'Ocultar panel de controles' : 'Mostrar panel de controles'} onclick={onPanel}>
      <Icono nombre={panel ? 'cerrarPanel' : 'abrirPanel'} />
    </button>
  </div>
</header>

<style>
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; padding: 0 16px; background: var(--superficie); border-bottom: 1px solid var(--linea); }
  .grupo { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .grupo:last-child { gap: 10px; }
  h1 { font-size: 16px; line-height: 22px; }
  .raya { width: 1px; height: 24px; margin: 0 8px; background: var(--linea); }
  .chip { display: inline-flex; align-items: center; gap: 8px; max-width: 200px; min-height: 28px; padding: 4px 12px; border: 1px solid var(--linea); border-radius: 6px; background: var(--fondo); font-size: 12px; line-height: 16px; }
  button.chip { min-height: var(--tactil); cursor: pointer; }
  .alerta { border-color: var(--aviso); }
  .alerta :global(.icono) { color: var(--aviso); }
  .chip i { width: 8px; height: 8px; flex: none; border-radius: 50%; border: 1px solid var(--tenue); }
  .chip i.ok { background: var(--exito); border-color: var(--exito); }
  .volumen { display: flex; align-items: center; gap: 8px; }
  .volumen input[type='range'] { width: 80px; flex: none; }
  .volumen > :global(.icono) { color: var(--tenue); }

  @media (max-width: 1379px) { .casilla .texto, .volumen .texto { display: none; } }
  @media (max-width: 1199px) {
    header :global(.texto), .raya { display: none; }
    header { padding: 0 12px; }
    .grupo:last-child { gap: 6px; }
  }
  @media (max-width: 940px) { h1, .volumen :global(.campo) { display: none; } }
</style>
