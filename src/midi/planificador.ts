import type { SynthEngine } from '../audio/motor';
import type { Cancion } from './parser';

/** Segundos que se entregan por adelantado al reloj de audio */
const VENTANA = 0.15;
/** Respiro inicial para que la primera nota no llegue tarde */
const MARGEN = 0.05;

type Motor = Pick<SynthEngine, 'ahora' | 'noteOn' | 'noteOff' | 'detener'>;

/**
 * Reproduce una canción programando sus notas sobre el reloj de audio.
 * `avanzar` solo decide qué notas entregar: el momento exacto lo fija el reloj,
 * así que un temporizador irregular no altera el ritmo.
 */
export class Planificador {
  repetir = false;
  private cancion: Cancion | null = null;
  private enMarcha = false;
  /** Instante del reloj de audio que corresponde al segundo 0 de la canción */
  private origen = 0;
  private posicionPausa = 0;
  /** Velocidad de reproducción: 1 es el tempo original */
  private ritmo = 1;
  private indice = 0;
  private sonando: { id: string; fin: number }[] = [];
  /** Distingue las notas de cada pasada, para que un salto no apague las nuevas */
  private pasada = 0;

  constructor(
    private readonly motor: Motor,
    private readonly onEstado: (reproduciendo: boolean) => void
  ) {}

  /** Segundos de canción, al tempo original */
  get posicion(): number {
    if (!this.enMarcha || !this.cancion) return this.posicionPausa;
    return Math.min(this.cancion.duracion, Math.max(0, this.aCancion(this.motor.ahora)));
  }

  cargar(cancion: Cancion | null): void {
    this.stop();
    this.ritmo = 1;
    this.cancion = cancion;
  }

  togglePlay(): void {
    if (this.enMarcha) {
      this.posicionPausa = this.posicion;
      this.interrumpir();
    } else {
      this.reproducir();
    }
  }

  stop(): void {
    this.interrumpir();
    this.posicionPausa = 0;
  }

  irA(segundos: number): void {
    const seguir = this.enMarcha;
    if (seguir) this.motor.detener('archivo');
    this.posicionPausa = Math.min(this.cancion?.duracion ?? 0, Math.max(0, segundos));
    if (seguir) this.reproducir();
  }

  setRitmo(ritmo: number): void {
    // Se mueve el origen para que la posición actual no salte
    const { ahora } = this.motor;
    this.origen = ahora - this.aCancion(ahora) / ritmo;
    this.ritmo = ritmo;
  }

  /** Lo llama el temporizador varias veces por ventana */
  avanzar(): void {
    if (!this.enMarcha || !this.cancion) return;
    const { notas, duracion } = this.cancion;
    const posicion = this.aCancion(this.motor.ahora);
    const horizonte = posicion + VENTANA * this.ritmo;

    while (this.indice < notas.length && notas[this.indice].inicio < horizonte) {
      const n = notas[this.indice];
      const id = `archivo_${this.pasada}_${this.indice++}`;
      if (n.fin <= posicion) continue; // ya pasó: reanudación o bloqueo largo de la página
      this.motor.noteOn({
        id, fuente: 'archivo', nota: n.nota, velocidad: n.velocidad, tiempo: this.aReloj(n.inicio)
      });
      this.sonando.push({ id, fin: n.fin });
    }

    this.sonando = this.sonando.filter(({ id, fin }) => {
      if (fin >= horizonte) return true;
      this.motor.noteOff(id, this.aReloj(fin));
      return false;
    });

    if (posicion >= duracion) {
      // Fin natural: las últimas notas conservan su liberación
      this.posicionPausa = 0;
      if (this.repetir) this.reproducir();
      else {
        this.enMarcha = false;
        this.onEstado(false);
      }
    }
  }

  private aCancion(reloj: number): number {
    return (reloj - this.origen) * this.ritmo;
  }

  private aReloj(posicion: number): number {
    return this.origen + posicion / this.ritmo;
  }

  private reproducir(): void {
    if (!this.cancion?.notas.length) return;
    this.origen = this.motor.ahora + MARGEN - this.posicionPausa / this.ritmo;
    this.indice = 0;
    this.pasada++;
    this.sonando = [];
    this.enMarcha = true;
    this.onEstado(true);
    this.avanzar();
  }

  private interrumpir(): void {
    this.enMarcha = false;
    this.sonando = [];
    this.motor.detener('archivo');
    this.onEstado(false);
  }
}
