<script lang="ts">
  import { app } from '../estado.svelte';
  import Icono from './Icono.svelte';
  import type { NombreIcono } from './iconos';

  const aviso = $derived.by((): { tono: string; icono: NombreIcono; texto: string; cerrar: () => void } | null => {
    if (app.error) return { tono: 'error', icono: 'error', texto: app.error, cerrar: () => { app.error = ''; } };
    if (app.avisoInicio) {
      return { tono: 'inicio', icono: 'tocar', texto: 'Toca una tecla o reproduce el concierto de ejemplo', cerrar: () => { app.avisoInicio = false; } };
    }
    if (app.avisoMidi) {
      return {
        tono: 'aviso', icono: 'info', cerrar: () => { app.avisoMidi = false; },
        texto: app.midi.tipo === 'denegado'
          ? 'El navegador ha bloqueado los teclados MIDI. Puedes permitirlos en los ajustes del sitio.'
          : 'Este navegador no admite teclados MIDI. Puedes tocar en pantalla o abrir un archivo .mid'
      };
    }
    return null;
  });
</script>

<div role="status">
  {#if aviso}
    <div class="aviso {aviso.tono}">
      <Icono nombre={aviso.icono} />
      <span>{aviso.texto}</span>
      <button type="button" aria-label="Cerrar mensaje" onclick={aviso.cerrar}><Icono nombre="cerrar" tam={16} /></button>
    </div>
  {/if}
</div>

<style>
  .aviso { display: flex; align-items: center; gap: 8px; padding-left: 12px; max-width: 460px; border: 1px solid var(--linea); border-radius: 6px; background: var(--superficie); font-size: 12px; line-height: 16px; }
  .aviso span { flex: 1; padding: 8px 0; }
  .inicio > :global(.icono) { color: var(--acento); }
  .aviso.aviso:not(.inicio, .error) > :global(.icono) { color: var(--aviso); }
  .error { border-color: var(--error); }
  .error > :global(.icono) { color: var(--error); }
  button { display: grid; place-items: center; width: var(--tactil); height: var(--tactil); padding: 0; border: 0; border-radius: 6px; background: none; color: var(--tenue); cursor: pointer; }
</style>
