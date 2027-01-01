import { describe, expect, it } from 'vitest';
import { encajar, medidasVideo } from '../src/visual/video';

describe('vídeo', () => {
  it('usa lados pares, conserva la proporción y no pasa de 1920', () => {
    for (const [w, h] of [[2049, 1079], [5120, 2880], [751, 1001], [1, 1], [3000, 333]]) {
      const { ancho, alto } = medidasVideo(w, h);
      expect([ancho % 2, alto % 2]).toEqual([0, 0]);
      expect(Math.max(ancho, alto)).toBeLessThanOrEqual(1920);
      if (w > 1) expect(Math.abs(ancho / alto / (w / h) - 1)).toBeLessThan(0.01);
    }
  });

  it('llena el vídeo, y si el lienzo cambia de proporción lo centra entero', () => {
    const m = medidasVideo(2049, 1079);
    expect(encajar(2049, 1079, m.ancho, m.alto)).toEqual({ x: 0, y: 0, ...m });
    expect(encajar(500, 1000, 1000, 500)).toEqual({ x: 375, y: 0, ancho: 250, alto: 500 });
  });
});
