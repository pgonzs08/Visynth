import { describe, expect, it } from 'vitest';
import { Envolvente } from '../src/audio/envolvente';
import type { NotaOn } from '../src/audio/motor';
import { Planificador } from '../src/midi/planificador';

describe('Envolvente', () => {
  const adsr = { a: 1, d: 1, s: 0.5, r: 2 };

  it('recorre ataque, caída y sostenido', () => {
    const env = new Envolvente(10, adsr);
    expect([9, 10, 10.5, 11, 11.5, 12, 50].map((t) => env.nivel(t))).toEqual([0, 0, 0.5, 1, 0.75, 0.5, 0.5]);
  });

  it('libera desde el nivel real aunque el ataque no haya acabado', () => {
    const env = new Envolvente(10, adsr);
    env.liberar(10.5, 2);
    expect(env.nivel(10.5)).toBe(0.5);
    expect(env.nivel(11.5)).toBe(0.25);
    expect(env.fin).toBe(12.5);
    expect(env.nivel(13)).toBe(0);
  });

  it('cambia el sostenido sin saltos', () => {
    const env = new Envolvente(10, adsr);
    env.cambiarSostenido(20, 1);
    expect(env.nivel(20)).toBe(0.5);
    expect(env.nivel(20.1)).toBe(1);
  });
});

describe('Planificador', () => {
  const nota = (inicio: number, fin: number) => ({ inicio, fin, canal: 0, nota: 60, velocidad: 1 });

  function montar(notas = [nota(0, 1), nota(1, 2), nota(2, 3)]) {
    const on: NotaOn[] = [];
    const off: { id: string; tiempo?: number }[] = [];
    const estados: boolean[] = [];
    const motor = {
      ahora: 100,
      noteOn: (n: NotaOn) => { on.push(n); },
      noteOff: (id: string, tiempo?: number) => { off.push({ id, tiempo }); },
      detener: () => {}
    };
    const plan = new Planificador(motor, (r) => { estados.push(r); });
    plan.cargar({ notas, bpm: 120, duracion: Math.max(...notas.map((n) => n.fin)) });
    return { motor, plan, on, off, estados };
  }

  it('da tiempos exactos aunque el temporizador sea irregular', () => {
    const { motor, plan, on, off, estados } = montar();
    plan.togglePlay();
    for (const t of [100.03, 100.11, 100.97, 101.01, 101.93, 102.02, 102.95, 103.06]) {
      motor.ahora = t;
      plan.avanzar();
    }
    on.forEach((n, i) => expect(n.tiempo).toBeCloseTo(100.05 + i));
    off.forEach((n, i) => expect(n.tiempo).toBeCloseTo(101.05 + i));
    expect([on.length, off.length]).toEqual([3, 3]);
    expect(estados.at(-1)).toBe(false);
  });

  it('tras un bloqueo largo salta lo ya pasado en vez de dispararlo de golpe', () => {
    const { motor, plan, on } = montar();
    plan.togglePlay();
    motor.ahora = 102.5;
    plan.avanzar();
    expect(on.map((n) => n.id)).toEqual(['archivo_1_0', 'archivo_1_2']);
  });

  it('reanuda donde se pausó y recupera la nota sostenida', () => {
    const { motor, plan, on } = montar();
    plan.togglePlay();
    motor.ahora = 101.55; // posición 1,5
    plan.togglePlay();
    on.length = 0;
    motor.ahora = 200;
    plan.togglePlay();
    expect(on.map((n) => n.id)).toEqual(['archivo_2_1']);
    motor.ahora = 200.5;
    plan.avanzar();
    expect(on[1].tiempo).toBeCloseTo(200.55);
  });

  it('cambia de tempo sin saltar de posición', () => {
    const { motor, plan, on } = montar();
    plan.togglePlay();
    motor.ahora = 100.55; // posición 0,5
    plan.setRitmo(2);
    expect(plan.posicion).toBeCloseTo(0.5);
    motor.ahora = 100.75;
    plan.avanzar();
    expect(on[1].tiempo).toBeCloseTo(100.8); // el segundo 1 llega en la mitad de tiempo
  });

  it('salta a otro punto y repite al terminar', () => {
    const { motor, plan, on, estados } = montar();
    plan.repetir = true;
    plan.togglePlay();
    plan.irA(2.5);
    expect(on.at(-1)?.id).toBe('archivo_2_2');
    motor.ahora = 100.56;
    plan.avanzar();
    expect(on.at(-1)?.id).toBe('archivo_3_0');
    expect(estados.at(-1)).toBe(true);
  });
});
