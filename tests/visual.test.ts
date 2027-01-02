import { describe, expect, it } from 'vitest';
import { patchAleatorio, PRESETS, RANGOS, type Patch } from '../src/core/patch';
import { EJEMPLOS } from '../src/midi/ejemplos';
import { parsearMIDI } from '../src/midi/parser';
import { aplicarMatriz, calcularRasgos, calcularTimbre, MATRIZ_INICIAL } from '../src/visual/rasgos';

const archivos = import.meta.glob<string>('../src/midi/canciones/*.mid', {
  query: '?url&inline', import: 'default', eager: true
});

const base = PRESETS[0].patch;
const con = (cambios: Partial<Patch>): Patch => ({ ...base, ...cambios });

describe('rasgos del sonido', () => {
  it('el timbre crece con los armónicos, la FM y el ruido, y baja al cerrar el filtro', () => {
    const puro = con({ armonicos: [1, ...Array(15).fill(0)] });
    const t = (p: Patch) => calcularTimbre(p, 220);
    expect(t(puro)).toBe(0);
    expect(t(base)).toBeGreaterThan(t(puro));
    expect(t(con({ fm: { indice: 3, razon: 2 } }))).toBeGreaterThan(t(base));
    expect(t(con({ ruido: { nivel: 0.5, color: 'rosa' } }))).toBeGreaterThan(t(base));
    expect(t(con({ filtro: { corte: 300, resonancia: 1 } }))).toBeLessThan(t(base));
  });

  it('cada propiedad sigue a su magnitud', () => {
    const voz = { nota: 48, velocidad: 0.5, nivel: 1, edad: 0, freqBase: 130 };
    const r = calcularRasgos(voz, base);
    expect(r.intensidad).toBe(0.5);
    expect(r.duracion).toBe(0);
    expect(calcularRasgos({ ...voz, nota: 72 }, base).altura).toBeGreaterThan(r.altura);
    expect(calcularRasgos({ ...voz, edad: 3 }, base).duracion).toBeGreaterThan(0.7);
  });
});

describe('aplicarMatriz', () => {
  const rasgos = { timbre: 1, intensidad: 0, altura: 1, duracion: 0.5 };

  it('gradúa con la cantidad y deja libre lo que nadie mueve', () => {
    const v = aplicarMatriz(rasgos, MATRIZ_INICIAL);
    expect(v.forma).toBeCloseTo(0.875);
    expect(v.tamano).toBeCloseTo(0.075);
    expect(v.color).toBeNull();
  });

  it('promedia dos propiedades sobre el mismo parámetro', () => {
    const total = { parametro: 'color', cantidad: 100 } as const;
    const v = aplicarMatriz(rasgos, { ...MATRIZ_INICIAL, timbre: total, intensidad: total });
    expect(v.color).toBeCloseTo(0.5);
    expect(v.forma).toBeNull();
  });
});

describe('contenido incluido', () => {
  it('los sonidos aleatorios respetan los límites de los controles', () => {
    for (let i = 0; i < 300; i++) {
      const p = patchAleatorio();
      const valores = { ...p.adsr, ...p.filtro, ...p.fm, ...p.efectos, velocidad: p.lfo.velocidad, profundidad: p.lfo.profundidad, nivel: p.ruido.nivel };
      for (const [k, v] of Object.entries(valores)) {
        const [min, max] = RANGOS[k as keyof typeof RANGOS];
        expect(v, k).toBeGreaterThanOrEqual(min);
        expect(v, k).toBeLessThanOrEqual(max);
      }
      expect(p.armonicos.every((a) => a >= 0 && a <= 1)).toBe(true);
    }
  });

  it('las canciones de ejemplo son válidas', async () => {
    expect(EJEMPLOS).toHaveLength(3);
    for (const { url, duracion } of EJEMPLOS) {
      const archivo = Object.entries(archivos).find(([ruta]) => ruta.split('/').pop() === url.split('/').pop())![1];
      const cancion = parsearMIDI(await (await fetch(archivo)).arrayBuffer());
      expect(Math.floor(cancion.duracion)).toBe(duracion);
      expect(cancion.notas.length).toBeGreaterThan(200);
      for (const n of cancion.notas) {
        expect(n.fin).toBeGreaterThanOrEqual(n.inicio);
        expect(n.velocidad).toBeGreaterThan(0);
        expect(n.velocidad).toBeLessThanOrEqual(1);
        expect(n.nota).toBeGreaterThanOrEqual(21);
        expect(n.nota).toBeLessThanOrEqual(127);
      }
    }
  });
});
