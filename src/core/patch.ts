export interface ADSR {
  /** Ataque, en segundos */
  a: number;
  /** Caída, en segundos */
  d: number;
  /** Nivel de sostenido, 0–1 */
  s: number;
  /** Liberación, en segundos */
  r: number;
}

export type DestinoLFO = 'tono' | 'filtro' | 'volumen';
export type ColorRuido = 'blanco' | 'rosa';

/** Todo lo que define un sonido. Es JSON puro: se puede guardar y compartir. */
export interface Patch {
  version: 2;
  /** Peso de cada armónico, 0–1. El primero es la fundamental. */
  armonicos: number[];
  adsr: ADSR;
  /** Paso bajo: corte en Hz y resonancia en dB */
  filtro: { corte: number; resonancia: number };
  /** Índice 0–8 y razón entre la moduladora y la nota */
  fm: { indice: number; razon: number };
  /** Velocidad en Hz y profundidad 0–1 */
  lfo: { velocidad: number; profundidad: number; destino: DestinoLFO };
  ruido: { nivel: number; color: ColorRuido };
  /** Mezclas 0–1; sala y tiempo en segundos */
  efectos: { reverb: number; sala: number; eco: number; tiempo: number; realimentacion: number };
}

export interface Preset {
  id: string;
  nombre: string;
  patch: Patch;
}

export const NUM_ARMONICOS = 16;

/** Límites de cada control. Los comparten la interfaz, el azar y la validación. */
export const RANGOS = {
  a: [0.01, 2], d: [0.01, 2], s: [0, 1], r: [0.05, 3],
  corte: [80, 12000], resonancia: [0.5, 12],
  indice: [0, 8], razon: [0.5, 8],
  velocidad: [0.1, 12], profundidad: [0, 1],
  nivel: [0, 1],
  reverb: [0, 1], sala: [0.3, 5], eco: [0, 1], tiempo: [0.05, 1], realimentacion: [0, 0.85]
} as const satisfies Record<string, readonly [number, number]>;

export const limitar = (v: number, [min, max]: readonly [number, number]) =>
  Math.min(max, Math.max(min, v));

function serie(...pesos: number[]): number[] {
  return Array.from({ length: NUM_ARMONICOS }, (_, i) => pesos[i] ?? 0);
}

export const PRESETS: Preset[] = [
  {
    id: 'bronce', nombre: 'Bronce cálido',
    patch: {
      version: 2,
      armonicos: serie(1, 0.64, 0.46, 0.32, 0.22, 0.18, 0.12, 0.15, 0.08, 0.1, 0.06, 0.04, 0.05, 0.03, 0.02, 0.02),
      adsr: { a: 0.08, d: 0.25, s: 0.65, r: 0.5 },
      filtro: { corte: 2400, resonancia: 1.8 },
      fm: { indice: 0, razon: 2 },
      lfo: { velocidad: 4.5, profundidad: 0.06, destino: 'tono' },
      ruido: { nivel: 0, color: 'rosa' },
      efectos: { reverb: 0.25, sala: 1.8, eco: 0, tiempo: 0.3, realimentacion: 0.3 }
    }
  },
  {
    id: 'cuerda', nombre: 'Cuerda vítrea',
    patch: {
      version: 2,
      armonicos: serie(1, 0.1, 0.42, 0, 0.3, 0, 0.18, 0.05, 0.12),
      adsr: { a: 0.01, d: 1.1, s: 0.12, r: 1.4 },
      filtro: { corte: 6500, resonancia: 1 },
      fm: { indice: 0.9, razon: 3 },
      lfo: { velocidad: 5, profundidad: 0, destino: 'tono' },
      ruido: { nivel: 0, color: 'blanco' },
      efectos: { reverb: 0.45, sala: 3, eco: 0.18, tiempo: 0.36, realimentacion: 0.35 }
    }
  },
  {
    id: 'eco', nombre: 'Eco mineral',
    patch: {
      version: 2,
      armonicos: serie(0.9, 0.5, 0.2, 0.35, 0, 0.2, 0, 0.12),
      adsr: { a: 0.45, d: 0.6, s: 0.7, r: 2 },
      filtro: { corte: 1400, resonancia: 5 },
      fm: { indice: 0.4, razon: 0.5 },
      lfo: { velocidad: 0.4, profundidad: 0.45, destino: 'filtro' },
      ruido: { nivel: 0.12, color: 'rosa' },
      efectos: { reverb: 0.5, sala: 4, eco: 0.4, tiempo: 0.45, realimentacion: 0.5 }
    }
  },
  {
    id: 'organo', nombre: 'Órgano de estudio',
    patch: {
      version: 2,
      armonicos: serie(0.9, 0.9, 0.6, 0.7, 0, 0.4, 0, 0.5, 0, 0, 0, 0, 0, 0, 0, 0.2),
      adsr: { a: 0.02, d: 0.05, s: 0.9, r: 0.12 },
      filtro: { corte: 5200, resonancia: 0.5 },
      fm: { indice: 0, razon: 1 },
      lfo: { velocidad: 6.2, profundidad: 0.25, destino: 'volumen' },
      ruido: { nivel: 0, color: 'blanco' },
      efectos: { reverb: 0.2, sala: 1.2, eco: 0, tiempo: 0.3, realimentacion: 0.2 }
    }
  }
];

/** Sonido al azar dentro de márgenes musicales */
export function patchAleatorio(azar: () => number = Math.random): Patch {
  const entre = (min: number, max: number) => min + (max - min) * azar();
  const talVez = (p: number, v: () => number) => (azar() < p ? v() : 0);
  const red = (v: number) => Math.round(v * 100) / 100;
  const caida = entre(0.5, 1.6);
  const soloImpares = azar() < 0.35;

  return {
    version: 2,
    armonicos: Array.from({ length: NUM_ARMONICOS }, (_, i) => {
      if (i === 0) return 1;
      if (soloImpares && i % 2 === 1) return 0;
      return red(Math.min(1, entre(0.2, 1.3) / Math.pow(i + 1, caida)));
    }),
    adsr: {
      a: red(azar() < 0.6 ? entre(0.01, 0.08) : entre(0.1, 0.7)),
      d: red(entre(0.1, 1.2)), s: red(entre(0.15, 0.85)), r: red(entre(0.2, 1.8))
    },
    filtro: { corte: Math.round(600 * Math.pow(16, azar())), resonancia: red(entre(0.5, 7)) },
    fm: { indice: red(talVez(0.5, () => entre(0.2, 3))), razon: [0.5, 1, 2, 3, 4, 1.5][Math.floor(azar() * 6)] },
    lfo: {
      velocidad: red(entre(0.3, 7)), profundidad: red(talVez(0.5, () => entre(0.05, 0.35))),
      destino: (['tono', 'filtro', 'volumen'] as const)[Math.floor(azar() * 3)]
    },
    ruido: { nivel: red(talVez(0.3, () => entre(0.05, 0.25))), color: azar() < 0.5 ? 'rosa' : 'blanco' },
    efectos: {
      reverb: red(entre(0.1, 0.5)), sala: red(entre(0.8, 4)),
      eco: red(talVez(0.4, () => entre(0.1, 0.4))), tiempo: red(entre(0.15, 0.6)),
      realimentacion: red(entre(0.1, 0.5))
    }
  };
}

/** Ganancia de un paso bajo de segundo orden a la frecuencia `f` */
export function respuestaFiltro(f: number, { corte, resonancia }: Patch['filtro']): number {
  const x = f / corte;
  const q = Math.pow(10, resonancia / 20);
  return 1 / Math.hypot(1 - x * x, x / q);
}
