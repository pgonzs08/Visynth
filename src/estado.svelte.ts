import { MotorWebAudio, type EstadoVoz, type Fuente } from './audio/motor';
import { guardar, guardarReciente, leer, leerRecientes, type Reciente } from './core/almacen';
import { patchAleatorio, PRESETS, type Patch, type Preset } from './core/patch';
import { EJEMPLOS, leerEjemplo, type Ejemplo } from './midi/ejemplos';
import { conectarMidi, midiPermitido, type EstadoMIDI } from './midi/entrada';
import { parsearMIDI, type Cancion } from './midi/parser';
import { Planificador } from './midi/planificador';
import { ESCENAS } from './visual/escenas';
import { PALETAS } from './visual/paletas';
import { MATRIZ_INICIAL, RASGOS, type Matriz } from './visual/rasgos';

interface AjustesObra {
  escena: string;
  paleta: string;
  /** Segundos */
  huella: number;
  matriz: Matriz;
  reducirMovimiento: boolean;
}

interface CancionCargada extends Cancion {
  nombre: string;
}

const OBRA_INICIAL: AjustesObra = {
  escena: 'trazos',
  paleta: 'nocturna',
  huella: 4.5,
  matriz: MATRIZ_INICIAL,
  reducirMovimiento: matchMedia('(prefers-reduced-motion: reduce)').matches
};

const clonar = <T>(v: T): T => structuredClone($state.snapshot(v)) as T;

/** Estado único de la aplicación. La interfaz lo lee y llama a sus métodos; nunca toca el audio. */
class Visynth {
  // Sonido
  presetsPropios = $state<Preset[]>([]);
  presetId = $state(PRESETS[0].id);
  patch = $state<Patch>(clonar(PRESETS[0].patch));
  volumen = $state(78);
  mute = $state(false);
  /** Notas pulsadas que se oyen ahora, vengan de donde vengan */
  sonando = $state.raw<{ nota: number; etiqueta: string }[]>([]);

  // Canción
  cancion = $state.raw<CancionCargada | null>(null);
  reproduciendo = $state(false);
  posicion = $state(0);
  bpm = $state(120);
  repetir = $state(true);
  recientes = $state.raw<Reciente[]>([]);
  error = $state('');

  // Obra
  obra = $state<AjustesObra>(clonar(OBRA_INICIAL));

  // Entorno
  midi = $state.raw<EstadoMIDI>({ tipo: 'sinConectar' });
  avisoInicio = $state(true);
  /** Nadie ha tocado nada todavía: el lienzo se anima solo */
  enReposo = $state(true);
  avisoMidi = $state(false);
  octava = $state(3);

  private readonly motor: MotorWebAudio;
  private readonly planificador: Planificador;
  /** Cambia con cada canción elegida: una descarga lenta no pisa una elección posterior */
  private eleccion = 0;

  constructor() {
    this.restaurar();
    this.motor = new MotorWebAudio(new AudioContext({ latencyHint: 'interactive' }), clonar(this.patch));
    this.motor.setVolumen(this.volumen / 100);

    const motor = this.motor;
    this.planificador = new Planificador(
      {
        get ahora() { return motor.ahora; },
        noteOn: (nota) => { if (!this.mute) motor.noteOn(nota); },
        noteOff: (id, tiempo) => motor.noteOff(id, tiempo),
        detener: (fuente) => motor.detener(fuente)
      },
      (reproduciendo) => { this.reproduciendo = reproduciendo; }
    );
    this.planificador.repetir = this.repetir;
    void this.abrirEjemplo(EJEMPLOS[0]);

    const temporizador = new Worker(new URL('./midi/temporizador.worker.ts', import.meta.url), {
      type: 'module'
    });
    temporizador.onmessage = () => this.planificador.avanzar();

    // El navegador solo deja arrancar el audio tras un gesto; en táctil cuenta al levantar el dedo
    for (const gesto of ['pointerdown', 'pointerup', 'keydown']) {
      addEventListener(gesto, () => void motor.reanudar(), { capture: true });
    }

    $effect.root(() => {
      $effect(() => {
        this.motor.setPatch($state.snapshot(this.patch));
      });
      $effect(() => {
        guardar('sesion', {
          patch: $state.snapshot(this.patch), presetId: this.presetId, volumen: this.volumen
        });
      });
      $effect(() => { guardar('presets', $state.snapshot(this.presetsPropios)); });
      $effect(() => { guardar('obra', $state.snapshot(this.obra)); });
    });

    leerRecientes().then((r) => { this.recientes = r; }, () => {});
    if (!navigator.requestMIDIAccess) {
      this.midi = { tipo: 'noSoportado' };
      this.avisoMidi = true;
    } else {
      void midiPermitido().then((si) => { if (si) this.conectarMidi(); });
    }
  }

  private restaurar(): void {
    this.presetsPropios = leer<Preset[]>('presets') ?? [];
    const sesion = leer<{ patch: Patch; presetId: string; volumen: number }>('sesion');
    if (sesion?.patch?.version === 2) {
      this.patch = sesion.patch;
      this.presetId = sesion.presetId;
      this.volumen = sesion.volumen;
    }
    const obra = leer<AjustesObra>('obra');
    if (
      obra && ESCENAS.some((e) => e.id === obra.escena) && PALETAS.some((p) => p.id === obra.paleta) &&
      RASGOS.every((r) => obra.matriz?.[r])
    ) this.obra = obra;
  }

  // --- Sonido ---

  get presets(): Preset[] {
    return [...PRESETS, ...this.presetsPropios];
  }

  get nombrePreset(): string {
    return this.presets.find((p) => p.id === this.presetId)?.nombre ?? 'Sonido sorpresa';
  }

  get presetEsPropio(): boolean {
    return this.presetsPropios.some((p) => p.id === this.presetId);
  }

  elegirPreset(id: string): void {
    const preset = this.presets.find((p) => p.id === id);
    if (!preset) return;
    this.presetId = id;
    this.patch = clonar(preset.patch);
  }

  moverPreset(paso: 1 | -1): void {
    const { presets } = this;
    const i = presets.findIndex((p) => p.id === this.presetId);
    const siguiente = i === -1 ? 0 : (i + paso + presets.length) % presets.length;
    this.elegirPreset(presets[siguiente].id);
  }

  sorprender(): void {
    this.presetId = '';
    this.patch = patchAleatorio();
    this.probarNota();
  }

  /** Guarda el sonido actual. Si ya hay uno propio con ese nombre, lo sustituye. */
  guardarPreset(nombre: string): void {
    const patch = clonar(this.patch);
    const existente = this.presetsPropios.find((p) => p.nombre === nombre);
    if (existente) {
      existente.patch = patch;
      this.presetId = existente.id;
    } else {
      const id = `propio-${Date.now()}`;
      this.presetsPropios.push({ id, nombre, patch });
      this.presetId = id;
    }
  }

  borrarPreset(): void {
    this.presetsPropios = this.presetsPropios.filter((p) => p.id !== this.presetId);
    this.elegirPreset(PRESETS[0].id);
  }

  setVolumen(v: number): void {
    this.volumen = v;
    this.motor.setVolumen(v / 100);
  }

  alternarMute(): void {
    this.mute = !this.mute;
    if (this.mute) this.motor.detener();
  }

  // --- Notas en directo ---

  tocar(fuente: Fuente, nota: number, velocidad = 1): void {
    if (this.mute) return;
    this.avisoInicio = this.enReposo = false;
    this.motor.noteOn({ id: `${fuente}_${nota}`, fuente, nota, velocidad });
  }

  soltar(fuente: Fuente, nota: number): void {
    const id = `${fuente}_${nota}`;
    const { motor } = this;
    if (motor.activo) motor.noteOff(id);
    // Primer toque: el audio aún arranca. Se suelta después para que la nota llegue a oírse.
    else void motor.reanudar().then(() => motor.noteOff(id, motor.ahora + 0.1));
  }

  probarNota(): void {
    const nota = 60;
    this.tocar('tactil', nota, 0.9);
    setTimeout(() => this.soltar('tactil', nota), 700);
  }

  conectarMidi(): void {
    void conectarMidi({
      onNoteOn: (nota, velocidad) => {
        // Sin un gesto previo el audio sigue parado y las notas se acumularían
        if (this.motor.activo) this.tocar('midi', nota, velocidad);
      },
      onNoteOff: (nota) => this.soltar('midi', nota),
      onEstado: (estado) => { this.midi = estado; }
    });
  }

  moverOctava(paso: number, max: number): void {
    this.octava = Math.min(max, Math.max(1, this.octava + paso));
  }

  // --- Canción ---

  cargar(nombre: string, cancion: Cancion): void {
    this.eleccion++;
    this.planificador.cargar(cancion);
    this.cancion = { ...cancion, nombre };
    this.bpm = cancion.bpm;
    this.posicion = 0;
    this.error = '';
  }

  /** Devuelve si la canción ha quedado cargada */
  async abrirEjemplo(ejemplo: Ejemplo): Promise<boolean> {
    const eleccion = ++this.eleccion;
    try {
      const cancion = await leerEjemplo(ejemplo);
      if (eleccion !== this.eleccion) return false;
      this.cargar(ejemplo.nombre, cancion);
      return true;
    } catch (err) {
      console.error(err);
      if (eleccion === this.eleccion) this.error = 'No se pudo descargar la canción. Comprueba la conexión';
      return false;
    }
  }

  async abrirArchivo(archivo: File): Promise<void> {
    try {
      const cancion = parsearMIDI(await archivo.arrayBuffer());
      if (!cancion.notas.length) throw new Error('El archivo no contiene notas');
      this.cargar(archivo.name, cancion);
      this.recientes = await guardarReciente({ nombre: archivo.name, fecha: Date.now(), cancion })
        .catch(() => this.recientes);
    } catch (err) {
      console.error(err);
      this.error = 'No se pudo leer el archivo. Prueba con otro .mid';
    }
  }

  alternarReproduccion(): void {
    this.avisoInicio = this.enReposo = false;
    this.planificador.togglePlay();
  }

  parar(): void {
    this.planificador.stop();
    this.posicion = 0;
  }

  irA(segundos: number): void {
    this.planificador.irA(segundos);
    this.posicion = this.planificador.posicion;
  }

  setBpm(bpm: number): void {
    if (!this.cancion) return;
    this.bpm = bpm;
    this.planificador.setRitmo(bpm / this.cancion.bpm);
  }

  alternarRepetir(): void {
    this.repetir = this.planificador.repetir = !this.repetir;
  }

  // --- Obra ---

  flujoGrabacion(): MediaStream {
    return this.motor.flujoGrabacion();
  }

  /** Lo llama el lienzo en cada fotograma: refresca lo que cambia con el tiempo */
  fotograma(): EstadoVoz[] {
    const voces = this.motor.vocesAudibles();
    this.posicion = this.planificador.posicion;

    const notas = new Map(voces.filter((v) => v.pulsada).map((v) => [v.nota, v.etiqueta]));
    if (notas.size !== this.sonando.length || this.sonando.some((s) => !notas.has(s.nota))) {
      this.sonando = [...notas].map(([nota, etiqueta]) => ({ nota, etiqueta })).sort((a, b) => a.nota - b.nota);
    }
    return voces;
  }
}

export const app = new Visynth();

export function formatearTiempo(segundos: number): string {
  const s = Math.floor(segundos);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// En desarrollo, sustituir este módulo en caliente dejaría el sintetizador anterior sonando
import.meta.hot?.accept(() => location.reload());
