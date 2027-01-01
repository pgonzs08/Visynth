import type { EstadoVoz } from '../audio/motor';
import { limitar, respuestaFiltro, type Patch } from '../core/patch';

export const RASGOS = ['timbre', 'intensidad', 'altura', 'duracion'] as const;
export const PARAMETROS = ['forma', 'tamano', 'color', 'posicion', 'persistencia'] as const;
export type Rasgo = (typeof RASGOS)[number];
export type Parametro = (typeof PARAMETROS)[number];

/** Propiedades del sonido, todas entre 0 y 1 */
export type Rasgos = Record<Rasgo, number>;
/** Qué parámetro visual mueve cada propiedad y cuánto (0–100) */
export type Matriz = Record<Rasgo, { parametro: Parametro; cantidad: number }>;
/** Parámetros visuales entre 0 y 1; null si ninguna propiedad los mueve */
export type Visual = Record<Parametro, number | null>;

export const MATRIZ_INICIAL: Matriz = {
  timbre: { parametro: 'forma', cantidad: 75 },
  intensidad: { parametro: 'tamano', cantidad: 85 },
  altura: { parametro: 'posicion', cantidad: 60 },
  duracion: { parametro: 'persistencia', cantidad: 90 }
};

/** De 0 (liso, una senoidal) a 1 (rugoso): dónde se concentra la energía, más FM y ruido */
export function calcularTimbre(patch: Patch, freqBase: number): number {
  let suma = 0;
  let centro = 0;
  patch.armonicos.forEach((peso, i) => {
    const energia = peso * respuestaFiltro(freqBase * (i + 1), patch.filtro);
    suma += energia;
    centro += energia * i;
  });
  const brillo = suma > 0 ? centro / suma / 8 : 0;
  return limitar(brillo + patch.fm.indice * 0.12 + patch.ruido.nivel * 0.5, [0, 1]);
}

export function calcularRasgos(
  voz: Pick<EstadoVoz, 'nota' | 'velocidad' | 'nivel' | 'edad' | 'freqBase'>, patch: Patch
): Rasgos {
  return {
    timbre: calcularTimbre(patch, voz.freqBase),
    intensidad: limitar(voz.velocidad * voz.nivel, [0, 1]),
    altura: limitar((voz.nota - 33) / 63, [0, 1]), // de A1 a C7
    duracion: 1 - Math.exp(-voz.edad / 2)
  };
}

/** Con cantidad 0 el parámetro se queda en su punto medio; con 100 sigue por completo al sonido */
export function aplicarMatriz(rasgos: Rasgos, matriz: Matriz): Visual {
  const visual: Visual = { forma: null, tamano: null, color: null, posicion: null, persistencia: null };
  for (const parametro of PARAMETROS) {
    const fuentes = RASGOS.filter((r) => matriz[r].parametro === parametro);
    if (!fuentes.length) continue;
    const suma = fuentes.reduce(
      (s, r) => s + 0.5 + (rasgos[r] - 0.5) * (matriz[r].cantidad / 100), 0
    );
    visual[parametro] = suma / fuentes.length;
  }
  return visual;
}
