import { describe, expect, it } from 'vitest';
import type { Marco, VozVisual } from '../src/visual/escena';
import { OrbitaArmonica } from '../src/visual/escenas/orbita';
import { TrazosOrganicos } from '../src/visual/escenas/trazos';
import { PALETAS } from '../src/visual/paletas';

/** Lienzo falso que apunta el centro, el inicio de cada línea y el centro de cada pincel */
function lienzo() {
  const centros: number[][] = [];
  const inicios: number[][] = [];
  const cabezas: number[][] = [];
  const nada = () => {};
  const ctx = {
    save: nada, restore: nada, beginPath: nada, stroke: nada, fill: nada, lineTo: nada,
    quadraticCurveTo: nada, setLineDash: nada,
    translate: (...a: number[]) => centros.push(a),
    moveTo: (...a: number[]) => inicios.push(a),
    arc: (x: number, y: number) => cabezas.push([x, y])
  } as unknown as CanvasRenderingContext2D;
  return { ctx, centros, inicios, cabezas };
}

const voz = (semilla: number, posicion: number, edad: number): VozVisual => ({
  clave: 1, nota: 60, etiqueta: 'C4', freqBase: 261, velocidad: 0.8, pulsada: true, edad, nivel: 0.8, semilla,
  visual: { forma: 0.3, tamano: 0.5, color: null, posicion, persistencia: 0.5 }
});

function recorrer(semilla: number, posicion: number, segundos: number, ancho: number, alto: number) {
  const escena = new TrazosOrganicos();
  let l = lienzo();
  let lejos = 0;
  for (let i = 0; i <= segundos * 30; i++) {
    l = lienzo();
    escena.dibujar({
      ctx: l.ctx, ancho, alto, t: i / 30, dt: 1 / 30, voces: [voz(semilla, posicion, i / 30)],
      armonicos: [1], paleta: PALETAS[0], huella: 20, calma: false
    } satisfies Marco);
    const [x, y] = l.cabezas[0];
    lejos = Math.max(lejos, Math.abs(x) / (ancho / 2), Math.abs(y) / (alto / 2));
  }
  return { ...l, lejos };
}

describe('trazos orgánicos', () => {
  const semillas = Array.from({ length: 10 }, (_, i) => i / 10 + 0.01);

  it('todos nacen en el centro y no se salen del lienzo', () => {
    for (const [ancho, alto] of [[940, 625], [375, 400], [375, 812]]) {
      for (const s of semillas) {
        const r = recorrer(s, s, 10, ancho, alto);
        expect(r.centros[0]).toEqual([ancho / 2, alto / 2]);
        expect(r.inicios[0]).toEqual([0, 0]);
        expect(r.lejos).toBeGreaterThan(0.4);
        expect(r.lejos).toBeLessThan(1);
      }
    }
  });

  it('las notas agudas salen hacia arriba y las graves hacia abajo', () => {
    for (const s of semillas) {
      expect(recorrer(s, 0.75, 0.5, 940, 625).cabezas[0][1]).toBeLessThan(0);
      expect(recorrer(s, 0.25, 0.5, 940, 625).cabezas[0][1]).toBeGreaterThan(0);
    }
  });
});

describe('órbita armónica', () => {
  function orbitar(posicion: number, ancho: number, alto: number) {
    const escena = new OrbitaArmonica();
    let l = lienzo();
    let radio = 0;
    let fuera = false;
    for (let i = 0; i <= 150; i++) {
      l = lienzo();
      escena.dibujar({
        ctx: l.ctx, ancho, alto, t: i / 30, dt: 1 / 30, voces: [voz(0.3, posicion, i / 30)],
        armonicos: [1, 0.6, 0, 0.4], paleta: PALETAS[0], huella: 20, calma: false
      } satisfies Marco);
      const punta = l.cabezas[l.cabezas.length - 1];
      radio = Math.max(radio, Math.hypot(punta[0], punta[1]));
      fuera ||= l.cabezas.some(([x, y]) => Math.abs(x) > ancho / 2 || Math.abs(y) > alto / 2);
    }
    return { ...l, radio, fuera };
  }

  it('todas comienzan en el centro, también el trazo, y caben en el lienzo', () => {
    for (const [ancho, alto] of [[940, 625], [375, 400]]) {
      for (const posicion of [0, 0.3, 0.6, 1]) {
        const r = orbitar(posicion, ancho, alto);
        expect(r.centros).toEqual([[ancho / 2, alto / 2]]);
        expect(r.inicios[0]).toEqual([0, 0]); // trazo
        expect(r.cabezas[0]).toEqual([0, 0]); // primer brazo
        expect(r.fuera).toBe(false);
      }
    }
  });

  it('las notas graves describen órbitas más amplias que las agudas', () => {
    expect(orbitar(0.3, 940, 625).radio).toBeGreaterThan(orbitar(0.65, 940, 625).radio * 1.5);
  });
});
