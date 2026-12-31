import { NUM_ARMONICOS, VOLUMEN_MAX } from './config.js';

export class SynthEngine {
  constructor() {
    this.vocesActivas = {};
  }

  iniciarVoz(id, freqBase, etiqueta, velocidad = 1.0) {
    if (this.vocesActivas[id]) {
      if (this.vocesActivas[id].estado === 'activo') return;
      this.eliminarVoz(id);
    }

    userStartAudio();

    const oscs = [];
    for (let i = 0; i < NUM_ARMONICOS; i++) {
      const osc = new p5.Oscillator('sine');
      osc.freq(freqBase * (i + 1));
      osc.amp(0);
      osc.start();
      oscs.push(osc);
    }

    // Ángulo inicial aleatorio (en radianes) con el que arrancan alineados todos los segmentos
    const anguloInicial = Math.random() * Math.PI * 2;

    this.vocesActivas[id] = {
      etiqueta,
      freqBase,
      velocidad,
      anguloInicial,
      tiempoInicio: millis(),
      estado: 'activo',
      tiempoSoltado: 0,
      nivelAlSoltar: 0,
      envActual: 0,
      oscs
    };
  }

  soltarVoz(id, adsr) {
    const voz = this.vocesActivas[id];
    if (!voz || voz.estado === 'release') return;

    const ahora = millis();
    voz.nivelAlSoltar = this.calcularEnvolvente(voz, adsr, ahora);
    voz.estado = 'release';
    voz.tiempoSoltado = ahora;
  }

  eliminarVoz(id) {
    const voz = this.vocesActivas[id];
    if (!voz) return;

    for (const osc of voz.oscs) {
      osc.amp(0, 0.02);
      setTimeout(() => osc.stop(), 40);
    }
    delete this.vocesActivas[id];
  }

  detenerPorPrefijo(prefijo, adsr, inmediato = false) {
    for (const id of Object.keys(this.vocesActivas)) {
      if (id.startsWith(prefijo)) {
        if (inmediato) this.eliminarVoz(id);
        else this.soltarVoz(id, adsr);
      }
    }
  }

  detenerTodas() {
    for (const id of Object.keys(this.vocesActivas)) {
      this.eliminarVoz(id);
    }
  }

  calcularEnvolvente(voz, adsr, ahora) {
    const { a: A, d: D, s: S, r: R } = adsr;

    if (voz.estado === 'activo') {
      const t = (ahora - voz.tiempoInicio) / 1000.0;
      if (t < A) return t / A;
      if (t < A + D) return 1.0 - ((t - A) / D) * (1.0 - S);
      return S;
    } else {
      const tRel = (ahora - voz.tiempoSoltado) / 1000.0;
      if (tRel >= R) return 0;
      return voz.nivelAlSoltar * (1.0 - tRel / R);
    }
  }

  actualizar(ahora, armonicos, adsr) {
    const ids = Object.keys(this.vocesActivas);
    const numVoces = ids.length;
    if (numVoces === 0) return;

    for (const id of ids) {
      const voz = this.vocesActivas[id];
      const env = this.calcularEnvolvente(voz, adsr, ahora);
      voz.envActual = env;

      if (voz.estado === 'release' && env <= 0.0001) {
        this.eliminarVoz(id);
        continue;
      }

      for (let i = 0; i < NUM_ARMONICOS; i++) {
        const amp = (armonicos[i] * voz.velocidad * env / (NUM_ARMONICOS * numVoces)) * VOLUMEN_MAX;
        voz.oscs[i].amp(amp, 0.015);
      }
    }
  }

  obtenerVoces() {
    return Object.values(this.vocesActivas);
  }
}