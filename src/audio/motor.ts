import { midiAFrecuencia, nombreNotaMIDI } from '../core/notas';
import type { ColorRuido, Patch } from '../core/patch';
import { Envolvente } from './envolvente';

/** Quién toca la nota. Permite parar la canción sin cortar lo que se toca en directo. */
export type Fuente = 'teclado' | 'tactil' | 'midi' | 'archivo';

export interface NotaOn {
  id: string;
  fuente: Fuente;
  nota: number;
  /** 0–1 */
  velocidad: number;
  /** Instante del reloj de audio; por defecto, ahora */
  tiempo?: number;
}

/** Lo que el visualizador necesita saber de una voz en un instante dado */
export interface EstadoVoz {
  /** Distinta para cada nota tocada */
  clave: number;
  nota: number;
  etiqueta: string;
  freqBase: number;
  velocidad: number;
  /** Falso mientras la nota se apaga */
  pulsada: boolean;
  /** Segundos desde que empezó la nota */
  edad: number;
  /** Nivel de la envolvente, 0–1 */
  nivel: number;
  /** Aleatorio 0–1, fijo durante toda la nota */
  semilla: number;
}

/** Contrato del motor: la interfaz y el planificador solo dependen de esto */
export interface SynthEngine {
  readonly ahora: number;
  readonly activo: boolean;
  reanudar(): Promise<void>;
  noteOn(nota: NotaOn): void;
  noteOff(id: string, tiempo?: number): void;
  detener(fuente?: Fuente): void;
  setPatch(patch: Patch): void;
  /** 0–1 */
  setVolumen(volumen: number): void;
  vocesAudibles(): EstadoVoz[];
  /** Flujo con la mezcla final, para grabar */
  flujoGrabacion(): MediaStream;
}

interface Voz {
  clave: number;
  id: string;
  fuente: Fuente;
  nota: number;
  freqBase: number;
  velocidad: number;
  semilla: number;
  env: Envolvente;
  osc: OscillatorNode;
  filtro: BiquadFilterNode;
  ganancia: GainNode;
  salida: GainNode;
  fm?: { osc: OscillatorNode; indice: GainNode };
  ruido?: { fuente: AudioBufferSourceNode; nivel: GainNode };
}

export const MAX_VOCES = 32;
const GANANCIA_VOZ = 0.14;
/** Fundido corto para parar o robar una voz sin que haga clic */
const FUNDIDO = 0.03;
/** Constante de tiempo al mover un control */
const SUAVE = 0.02;
const UMBRAL_DB = -6;
const RATIO = 20;
/** Energía de armónicos a partir de la cual se compensa el volumen */
const ENERGIA_MAX = 1.35;

export class MotorWebAudio implements SynthEngine {
  private voces: Voz[] = [];
  private siguienteClave = 1;
  private onda: PeriodicWave;
  private ruidos = new Map<ColorRuido, AudioBuffer>();

  private readonly bus: GainNode;
  private readonly volumen: GainNode;
  private readonly final: GainNode;
  private readonly lfo: OscillatorNode;
  private readonly lfoTono: GainNode;
  private readonly lfoFiltro: GainNode;
  private readonly lfoVolumen: GainNode;
  private readonly envioReverb: GainNode;
  private readonly reverb: ConvolverNode;
  private readonly envioEco: GainNode;
  private readonly eco: DelayNode;
  private readonly realimentacion: GainNode;
  private sala = 0;
  private esperaSala: ReturnType<typeof setTimeout> | undefined;
  private grabacion: MediaStreamAudioDestinationNode | null = null;

  constructor(private readonly ctx: BaseAudioContext, private patch: Patch) {
    this.patch = structuredClone(patch);
    this.onda = this.crearOnda();
    const ganancia = (gain = 0) => new GainNode(ctx, { gain });

    // voces -> bus (trémolo) -> seco + reverb + eco -> volumen -> limitador -> salida
    this.bus = ganancia(1);
    this.volumen = ganancia(1);
    this.bus.connect(this.volumen);

    this.envioReverb = ganancia();
    this.reverb = new ConvolverNode(ctx);
    this.bus.connect(this.envioReverb).connect(this.reverb).connect(this.volumen);

    this.envioEco = ganancia();
    this.eco = new DelayNode(ctx, { maxDelayTime: 1.5 });
    this.realimentacion = ganancia();
    this.bus.connect(this.envioEco).connect(this.eco).connect(this.volumen);
    this.eco.connect(this.realimentacion).connect(this.eco);

    // Limitador: solo actúa cuando muchas voces suman demasiado
    const limitador = new DynamicsCompressorNode(ctx, {
      threshold: UMBRAL_DB, ratio: RATIO, knee: 0, attack: 0.003, release: 0.15
    });
    // El nodo añade por norma una ganancia de compensación; se resta para no alterar el volumen
    const compensacionDb = -UMBRAL_DB * (1 - 1 / RATIO) * 0.6;
    this.final = ganancia(Math.pow(10, -compensacionDb / 20));
    this.volumen.connect(limitador).connect(this.final).connect(ctx.destination);

    this.lfo = new OscillatorNode(ctx, { type: 'sine' });
    this.lfoTono = ganancia();
    this.lfoFiltro = ganancia();
    this.lfoVolumen = ganancia();
    this.lfo.connect(this.lfoTono);
    this.lfo.connect(this.lfoFiltro);
    this.lfo.connect(this.lfoVolumen).connect(this.bus.gain);
    this.lfo.start();

    this.aplicarGlobales(true);
  }

  get ahora(): number {
    return this.ctx.currentTime;
  }

  get activo(): boolean {
    return this.ctx.state === 'running';
  }

  async reanudar(): Promise<void> {
    if (!this.activo && this.ctx instanceof AudioContext) await this.ctx.resume();
  }

  setVolumen(volumen: number): void {
    // Curva cuadrática: el recorrido del control se percibe uniforme. 0,78 equivale a ganancia 1.
    this.volumen.gain.setTargetAtTime((volumen / 0.78) ** 2, this.ahora, SUAVE);
  }

  flujoGrabacion(): MediaStream {
    if (!this.grabacion) {
      this.grabacion = new MediaStreamAudioDestinationNode(this.ctx as AudioContext);
      this.final.connect(this.grabacion);
    }
    return this.grabacion.stream;
  }

  noteOn({ id, fuente, nota, velocidad, tiempo }: NotaOn): void {
    const t = Math.max(tiempo ?? 0, this.ahora);
    const { adsr, filtro, fm, ruido } = this.patch;
    this.purgar();
    this.noteOff(id, t); // misma tecla otra vez: la voz anterior se apaga sola
    this.hacerSitio(t);

    const freqBase = midiAFrecuencia(nota);
    const env = new Envolvente(t, adsr);
    const voz: Voz = {
      clave: this.siguienteClave++, id, fuente, nota, freqBase, velocidad, env,
      semilla: Math.random(),
      osc: new OscillatorNode(this.ctx, { frequency: freqBase, periodicWave: this.onda }),
      filtro: new BiquadFilterNode(this.ctx, {
        type: 'lowpass', frequency: filtro.corte, Q: filtro.resonancia
      }),
      ganancia: new GainNode(this.ctx, { gain: 0 }),
      salida: new GainNode(this.ctx, { gain: velocidad * GANANCIA_VOZ })
    };

    voz.osc.connect(voz.filtro).connect(voz.ganancia).connect(voz.salida).connect(this.bus);
    this.lfoTono.connect(voz.osc.detune);
    this.lfoFiltro.connect(voz.filtro.detune);

    if (fm.indice > 0) {
      const osc = new OscillatorNode(this.ctx, { frequency: freqBase * fm.razon });
      const indice = new GainNode(this.ctx, { gain: fm.indice * freqBase });
      osc.connect(indice).connect(voz.osc.frequency);
      osc.start(t);
      voz.fm = { osc, indice };
    }
    if (ruido.nivel > 0) {
      const buffer = this.obtenerRuido(ruido.color);
      const src = new AudioBufferSourceNode(this.ctx, { buffer, loop: true });
      const nivel = new GainNode(this.ctx, { gain: ruido.nivel });
      src.connect(nivel).connect(voz.filtro);
      src.start(t, Math.random() * buffer.duration);
      voz.ruido = { fuente: src, nivel };
    }

    env.programar(voz.ganancia.gain, t);
    voz.osc.onended = () => this.desconectar(voz);
    voz.osc.start(t);
    this.voces.push(voz);
  }

  noteOff(id: string, tiempo?: number): void {
    const voz = this.voces.find((v) => v.id === id && !v.env.liberada);
    if (voz) this.apagar(voz, tiempo ?? this.ahora, this.patch.adsr.r);
  }

  /** Corta ya todas las voces de una fuente (o todas), incluidas las programadas */
  detener(fuente?: Fuente): void {
    const ahora = this.ahora;
    this.voces = this.voces.filter((voz) => {
      if (fuente && voz.fuente !== fuente) return true;
      if (voz.env.inicio > ahora) {
        this.desconectar(voz);
        this.pararFuentes(voz);
        return false;
      }
      if (voz.env.fin > ahora + FUNDIDO) this.apagar(voz, ahora, FUNDIDO);
      return true;
    });
  }

  setPatch(patch: Patch): void {
    const anterior = this.patch;
    this.patch = structuredClone(patch);
    const { adsr, filtro, fm, ruido } = this.patch;
    const ahora = this.ahora;

    if (patch.armonicos.some((peso, i) => peso !== anterior.armonicos[i])) {
      this.onda = this.crearOnda();
      for (const voz of this.voces) voz.osc.setPeriodicWave(this.onda);
    }
    for (const voz of this.voces) {
      if (adsr.s !== anterior.adsr.s && !voz.env.liberada) {
        voz.env.programar(voz.ganancia.gain, voz.env.cambiarSostenido(ahora, adsr.s));
      }
      voz.filtro.frequency.setTargetAtTime(filtro.corte, ahora, SUAVE);
      voz.filtro.Q.setTargetAtTime(filtro.resonancia, ahora, SUAVE);
      voz.fm?.indice.gain.setTargetAtTime(fm.indice * voz.freqBase, ahora, SUAVE);
      voz.fm?.osc.frequency.setTargetAtTime(fm.razon * voz.freqBase, ahora, SUAVE);
      voz.ruido?.nivel.gain.setTargetAtTime(ruido.nivel, ahora, SUAVE);
    }
    this.aplicarGlobales();
  }

  /** Voces que se oyen en este momento, descontando el retardo de los altavoces */
  vocesAudibles(): EstadoVoz[] {
    this.purgar();
    const retardo = this.ctx instanceof AudioContext ? this.ctx.outputLatency || 0 : 0;
    const t = this.ahora - retardo;
    return this.voces
      .filter(({ env }) => env.inicio <= t && t < env.fin)
      .map(({ clave, nota, freqBase, velocidad, semilla, env }) => ({
        clave, nota, freqBase, velocidad, semilla,
        etiqueta: nombreNotaMIDI(nota),
        pulsada: t < env.soltada,
        edad: t - env.inicio,
        nivel: env.nivel(t)
      }));
  }

  private aplicarGlobales(inmediato = false): void {
    const { lfo, efectos } = this.patch;
    const poner = (param: AudioParam, v: number) => {
      if (inmediato) param.value = v;
      else param.setTargetAtTime(v, this.ahora, SUAVE);
    };
    const prof = (destino: typeof lfo.destino) => (lfo.destino === destino ? lfo.profundidad : 0);

    poner(this.lfo.frequency, lfo.velocidad);
    poner(this.lfoTono.gain, prof('tono') * 100); // hasta un semitono
    poner(this.lfoFiltro.gain, prof('filtro') * 2400); // hasta dos octavas
    poner(this.lfoVolumen.gain, prof('volumen') / 2);
    poner(this.bus.gain, 1 - prof('volumen') / 2);

    poner(this.envioReverb.gain, efectos.reverb);
    poner(this.envioEco.gain, efectos.eco);
    poner(this.eco.delayTime, efectos.tiempo);
    poner(this.realimentacion.gain, efectos.realimentacion);

    if (efectos.sala !== this.sala) {
      // Calcular la sala cuesta: al arrastrar el control se espera a que se detenga
      clearTimeout(this.esperaSala);
      const crear = () => {
        this.sala = efectos.sala;
        this.reverb.buffer = this.crearSala(efectos.sala);
      };
      if (inmediato) crear();
      else this.esperaSala = setTimeout(crear, 120);
    }
  }

  private apagar(voz: Voz, t: number, duracion: number): void {
    voz.env.programar(voz.ganancia.gain, voz.env.liberar(Math.max(t, this.ahora), duracion));
    this.pararFuentes(voz, voz.env.fin + 0.02);
  }

  private pararFuentes(voz: Voz, t?: number): void {
    voz.osc.stop(t);
    voz.fm?.osc.stop(t);
    voz.ruido?.fuente.stop(t);
  }

  private desconectar(voz: Voz): void {
    voz.osc.onended = null;
    voz.salida.disconnect();
    // El LFO es común: si no se suelta, retendría cada voz terminada
    this.lfoTono.disconnect(voz.osc.detune);
    this.lfoFiltro.disconnect(voz.filtro.detune);
  }

  /** Con la polifonía llena, sacrifica antes una voz que ya se apaga y, si no, la más antigua */
  private hacerSitio(t: number): void {
    const vivas = this.voces.filter((v) => v.env.fin > t + FUNDIDO);
    if (vivas.length < MAX_VOCES) return;
    const victima = vivas.find((v) => v.env.liberada) ?? vivas[0];
    this.apagar(victima, t, FUNDIDO);
  }

  private purgar(): void {
    // El margen de 1 s deja terminar el dibujo cuando los altavoces van con retardo
    const limite = this.ahora - 1;
    this.voces = this.voces.filter((v) => v.env.fin > limite);
  }

  private crearOnda(): PeriodicWave {
    // Una sola onda contiene todos los armónicos. Solo se atenúa cuando suman mucha energía,
    // para que levantar barras cambie el timbre más que el volumen.
    const energia = Math.hypot(...this.patch.armonicos);
    const escala = Math.min(1, ENERGIA_MAX / (energia || 1));
    const imag = [0, ...this.patch.armonicos.map((p) => p * escala)];
    return new PeriodicWave(this.ctx, {
      real: imag.map(() => 0), imag, disableNormalization: true
    });
  }

  /** Respuesta de sala sintética: ruido estéreo que decae */
  private crearSala(segundos: number): AudioBuffer {
    const { sampleRate } = this.ctx;
    const n = Math.ceil(segundos * sampleRate);
    const buffer = this.ctx.createBuffer(2, n, sampleRate);
    for (let c = 0; c < 2; c++) {
      const datos = buffer.getChannelData(c);
      let suave = 0;
      for (let i = 0; i < n; i++) {
        const resto = 1 - i / n;
        // Los agudos se apagan antes, como en una sala real
        suave += (Math.random() * 2 - 1 - suave) * (0.15 + 0.75 * resto);
        datos[i] = suave * resto ** 3;
      }
    }
    return buffer;
  }

  private obtenerRuido(color: ColorRuido): AudioBuffer {
    let buffer = this.ruidos.get(color);
    if (!buffer) {
      const n = this.ctx.sampleRate * 2;
      buffer = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
      const datos = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const blanco = Math.random() * 2 - 1;
        if (color === 'blanco') {
          datos[i] = blanco * 0.6;
        } else {
          // Filtro de Paul Kellet: −3 dB por octava
          b0 = 0.99765 * b0 + blanco * 0.099046;
          b1 = 0.963 * b1 + blanco * 0.2965164;
          b2 = 0.57 * b2 + blanco * 1.0526913;
          datos[i] = (b0 + b1 + b2 + blanco * 0.1848) * 0.2;
        }
      }
      this.ruidos.set(color, buffer);
    }
    return buffer;
  }
}
