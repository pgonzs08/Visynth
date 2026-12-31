import { NUM_ARMONICOS, PESOS_INICIALES } from './config.js';

export class SynthUI {
  constructor() {
    this.slidersArmonicos = [];
    this.slidersADSR = {};
    this.btnMute = null;
    this.btnPlay = null;
    this.elNotas = null;
    this.elEstado = null;
  }

  init({ onToggleMute, onFileLoad, onTogglePlay, onStop }) {
    // 1. Cabecera (Notas activas + Botón Mute + Estado MIDI)
    const headerRow = createDiv().addClass('header-row').parent('header-panel');
    this.elNotas = createDiv('Teclado, MIDI o archivo .mid').addClass('notas-activas').parent(headerRow);
    this.btnMute = createButton('Mute').parent(headerRow);
    this.btnMute.mousePressed(onToggleMute);
    this.elEstado = createDiv('MIDI: buscando...').addClass('sub-estado').parent('header-panel');

    // 2. Reproductor MIDI
    const playerRow = createDiv().addClass('player-row').parent('player-panel');
    const inputArchivo = createFileInput(onFileLoad).parent(playerRow);
    inputArchivo.attribute('accept', '.mid,.midi');

    this.btnPlay = createButton('Play').parent(playerRow);
    this.btnPlay.mousePressed(onTogglePlay);

    const btnStop = createButton('Stop').parent(playerRow);
    btnStop.mousePressed(onStop);

    // 3. Tarjeta de Armónicos
    const cardArm = createDiv().addClass('card').parent('controls-panel');
    createElement('h2', 'Armónicos').addClass('section-title').parent(cardArm);

    for (let i = 0; i < NUM_ARMONICOS; i++) {
      const etiqueta = i === 0 ? '1.º Base' : `${i + 1}.º arm.`;
      const row = createDiv().addClass('slider-row').parent(cardArm);
      createSpan(etiqueta).addClass('slider-label').parent(row);

      const s = createSlider(0, 1, PESOS_INICIALES[i], 0.01).parent(row);
      const valSpan = createSpan(PESOS_INICIALES[i].toFixed(2)).addClass('slider-val').parent(row);
      s.input(() => valSpan.html(s.value().toFixed(2)));

      this.slidersArmonicos.push(s);
    }

    // 4. Tarjeta de Envolvente ADSR
    const cardADSR = createDiv().addClass('card').parent('controls-panel');
    createElement('h2', 'Envolvente (ADSR)').addClass('section-title').parent(cardADSR);

    const configADSR = [
      { k: 'a', nombre: 'Attack',  min: 0.01, max: 2.0, val: 0.08, unidad: 's' },
      { k: 'd', nombre: 'Decay',   min: 0.01, max: 2.0, val: 0.25, unidad: 's' },
      { k: 's', nombre: 'Sustain', min: 0.0,  max: 1.0, val: 0.65, unidad: ''  },
      { k: 'r', nombre: 'Release', min: 0.05, max: 3.0, val: 0.50, unidad: 's' }
    ];

    for (const cfg of configADSR) {
      const row = createDiv().addClass('slider-row').parent(cardADSR);
      createSpan(cfg.nombre).addClass('slider-label').parent(row);

      const s = createSlider(cfg.min, cfg.max, cfg.val, 0.01).parent(row);
      const valSpan = createSpan(`${cfg.val.toFixed(2)}${cfg.unidad}`).addClass('slider-val').parent(row);
      s.input(() => valSpan.html(`${s.value().toFixed(2)}${cfg.unidad}`));

      this.slidersADSR[cfg.k] = s;
    }
  }

  getArmonicos() {
    return this.slidersArmonicos.map(s => s.value());
  }

  getADSR() {
    return {
      a: this.slidersADSR.a.value(),
      d: this.slidersADSR.d.value(),
      s: this.slidersADSR.s.value(),
      r: this.slidersADSR.r.value()
    };
  }

  setReproduciendo(activo) {
    if (this.btnPlay) this.btnPlay.html(activo ? 'Pausa' : 'Play');
  }

  setMute(mute) {
    if (!this.btnMute) return;
    if (mute) this.btnMute.addClass('activo');
    else this.btnMute.removeClass('activo');
  }

  actualizarEstado({ mute, voces, estadoMIDI, nombreArchivo }) {
    if (mute) {
      this.elNotas.html('MUTE');
    } else if (voces.length > 0) {
      this.elNotas.html(voces.map(v => v.etiqueta).join(' + '));
    } else {
      this.elNotas.html('Teclado, MIDI o archivo .mid');
    }

    const textoSub = nombreArchivo ? `${estadoMIDI} · ${nombreArchivo}` : estadoMIDI;
    this.elEstado.html(textoSub);
  }
}