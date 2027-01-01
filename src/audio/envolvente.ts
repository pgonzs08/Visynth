import type { ADSR } from '../core/patch';

interface Punto {
  t: number;
  v: number;
}

/** Duración del deslizamiento al mover el sostenido con la nota pulsada */
const SUAVIZADO = 0.03;

/**
 * Envolvente ADSR descrita como una línea de puntos sobre el reloj de audio.
 * La misma descripción programa el sonido y alimenta el dibujo, así que no pueden desviarse.
 */
export class Envolvente {
  private puntos: Punto[];
  private readonly pico: number;
  private readonly finCaida: number;

  /** Instante en que llega a cero; infinito mientras la nota siga pulsada */
  fin = Infinity;
  /** Instante en que se suelta la tecla; infinito mientras siga pulsada */
  soltada = Infinity;

  constructor(readonly inicio: number, { a, d, s }: ADSR) {
    this.pico = inicio + a;
    this.finCaida = this.pico + d;
    this.puntos = [
      { t: inicio, v: 0 },
      { t: this.pico, v: 1 },
      { t: this.finCaida, v: s }
    ];
  }

  get liberada(): boolean {
    return this.fin !== Infinity;
  }

  nivel(t: number): number {
    const i = this.puntos.findIndex((p) => p.t > t);
    if (i === 0) return 0; // aún no ha empezado
    if (i === -1) return this.puntos[this.puntos.length - 1].v;
    const p = this.puntos[i - 1];
    const q = this.puntos[i];
    return p.v + ((q.v - p.v) * (t - p.t)) / (q.t - p.t);
  }

  /** Inicia la caída a cero en `t`. Devuelve el instante desde el que hay que reprogramar. */
  liberar(t: number, duracion: number): number {
    const desde = this.cortar(t);
    this.soltada = Math.min(this.soltada, desde);
    this.fin = desde + duracion;
    this.puntos.push({ t: this.fin, v: 0 });
    return desde;
  }

  cambiarSostenido(t: number, s: number): number {
    const desde = this.cortar(t);
    if (desde < this.pico) this.puntos.push({ t: this.pico, v: 1 });
    this.puntos.push({ t: Math.max(this.finCaida, desde + SUAVIZADO), v: s });
    return desde;
  }

  /** Vuelca la curva en el AudioParam a partir de `desde` */
  programar(param: AudioParam, desde: number): void {
    param.cancelScheduledValues(desde);
    this.puntos.forEach((p, i) => {
      if (p.t < desde) return;
      // Terminar la rampa en curso justo en el corte conserva su pendiente y evita un clic
      if (i === 0) param.setValueAtTime(p.v, p.t);
      else param.linearRampToValueAtTime(p.v, p.t);
    });
  }

  private cortar(t: number): number {
    const desde = Math.max(t, this.inicio);
    const v = this.nivel(desde);
    this.puntos = this.puntos.filter((p) => p.t < desde);
    this.puntos.push({ t: desde, v });
    return desde;
  }
}
