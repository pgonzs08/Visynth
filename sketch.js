import { TECLAS, NOTA_BASE_MIDI, midiAFrecuencia, nombreNotaMIDI } from './config.js';
import { SynthEngine } from './synth.js';
import { iniciarMidiLive } from './midiLive.js';
import { MidiPlayer } from './midiPlayer.js';
import { SynthUI } from './ui.js';
import { TouchKeyboard } from './keyboard.js';
import { limpiarLienzo, dibujarSegmentos } from './visualizer.js';

const synth = new SynthEngine();
const ui = new SynthUI();

let mute = false;
let estadoMIDI = "MIDI: buscando...";

const keyboard = new TouchKeyboard({
  contenedorId: 'keyboard-panel',
  onNoteOn: (nota) => {
    if (mute) return;
    synth.iniciarVoz(`touch_${nota}`, midiAFrecuencia(nota), nombreNotaMIDI(nota), 1.0);
  },
  onNoteOff: (nota) => synth.soltarVoz(`touch_${nota}`, ui.getADSR())
});

const player = new MidiPlayer({
  onNoteOn: (id, nota, velocidad) => {
    if (mute) return;
    synth.eliminarVoz(id);
    synth.iniciarVoz(id, midiAFrecuencia(nota), nombreNotaMIDI(nota), velocidad);
  },
  onNoteOff: (id) => synth.soltarVoz(id, ui.getADSR()),
  onStopVoces: (inmediato) => synth.detenerPorPrefijo("file_", ui.getADSR(), inmediato),
  onPlayStateChange: (activo) => ui.setReproduciendo(activo)
});

function setup() {
  const cont = document.getElementById('canvas-container');
  const cnv = createCanvas(cont.clientWidth, cont.clientHeight);
  cnv.parent('canvas-container');

  ui.init({
    onToggleMute: () => {
      mute = !mute;
      ui.setMute(mute);
      if (mute) {
        keyboard.soltarTodas();
        synth.detenerTodas();
      }
    },
    onFileLoad: (archivo) => player.cargarArchivo(archivo),
    onTogglePlay: () => player.togglePlay(),
    onStop: () => player.stop()
  });

  keyboard.init();

  iniciarMidiLive({
    onNoteOn: (nota, velocidad) => {
      if (mute) return;
      synth.iniciarVoz(`midi_${nota}`, midiAFrecuencia(nota), nombreNotaMIDI(nota), velocidad);
    },
    onNoteOff: (nota) => synth.soltarVoz(`midi_${nota}`, ui.getADSR()),
    onStatusChange: (texto) => { estadoMIDI = texto; }
  });
}

function windowResized() {
  const cont = document.getElementById('canvas-container');
  if (cont) resizeCanvas(cont.clientWidth, cont.clientHeight);
}

function draw() {
  player.actualizar();

  const ahora = millis();
  const armonicos = ui.getArmonicos();
  const adsr = ui.getADSR();

  if (!mute) {
    synth.actualizar(ahora, armonicos, adsr);
  }

  const voces = synth.obtenerVoces();

  ui.actualizarEstado({
    mute,
    voces,
    estadoMIDI,
    nombreArchivo: player.nombreArchivo
  });

  limpiarLienzo();
  if (!mute) {
    for (const voz of voces) {
      dibujarSegmentos(voz, armonicos, ahora);
    }
  }
}

function keyPressed() {
  const k = key.toLowerCase();
  const indice = TECLAS.indexOf(k);
  if (indice === -1 || mute) return;

  const notaMidi = NOTA_BASE_MIDI + indice;
  synth.iniciarVoz(`key_${k}`, midiAFrecuencia(notaMidi), nombreNotaMIDI(notaMidi), 1.0);
}

function keyReleased() {
  const k = key.toLowerCase();
  synth.soltarVoz(`key_${k}`, ui.getADSR());
}

window.setup = setup;
window.draw = draw;
window.windowResized = windowResized;
window.keyPressed = keyPressed;
window.keyReleased = keyReleased;