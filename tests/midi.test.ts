import { describe, expect, it } from 'vitest';
import { parsearMIDI } from '../src/midi/parser';

const u32 = (n: number) => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255];
const bloque = (tipo: string, datos: number[]) =>
  [...[...tipo].map((c) => c.charCodeAt(0)), ...u32(datos.length), ...datos];
const midi = (division: number[], ...bloques: number[][]) =>
  new Uint8Array([...bloque('MThd', [0, 1, 0, 1, ...division]), ...bloques.flat()]).buffer;

const PPQ = [0x01, 0xe0]; // 480 ticks por negra
const T480 = [0x83, 0x60];
const NOTA = [0, 0x90, 60, 127, ...T480, 0x80, 60, 0];

describe('parsearMIDI', () => {
  it('convierte ticks a segundos con el tempo por defecto', () => {
    const { notas, duracion } = parsearMIDI(midi(PPQ, bloque('MTrk', NOTA)));
    expect(notas).toEqual([{ inicio: 0, fin: 0.5, canal: 0, nota: 60, velocidad: 1 }]);
    expect(duracion).toBe(0.5);
  });

  it('aplica cambios de tempo en mitad de una nota', () => {
    const pista = [0, 0x90, 60, 127, ...T480, 0xff, 0x51, 3, 0x0f, 0x42, 0x40, ...T480, 0x80, 60, 0];
    expect(parsearMIDI(midi(PPQ, bloque('MTrk', pista))).notas[0].fin).toBeCloseTo(1.5);
  });

  it('interpreta la división SMPTE', () => {
    // 25 fps × 40 = 1000 ticks por segundo
    const { notas } = parsearMIDI(midi([0xe7, 0x28], bloque('MTrk', NOTA)));
    expect(notas[0].fin).toBeCloseTo(0.48);
  });

  it('no se desincroniza con mensajes SysEx', () => {
    const sysex = [0, 0xf0, 5, 0x7e, 0x7f, 0x09, 0x01, 0xf7];
    const { notas } = parsearMIDI(midi(PPQ, bloque('MTrk', [...sysex, ...NOTA])));
    expect(notas).toHaveLength(1);
    expect(notas[0]).toMatchObject({ inicio: 0, fin: 0.5, nota: 60 });
  });

  it('omite percusión y bloques desconocidos', () => {
    const pista = [0, 0x99, 36, 100, 0, 0x89, 36, 0, ...NOTA];
    const { notas } = parsearMIDI(midi(PPQ, bloque('XXXX', [1, 2]), bloque('MTrk', pista)));
    expect(notas.map((n) => n.nota)).toEqual([60]);
  });

  it('cierra las notas que el archivo deja abiertas', () => {
    const pista = [0, 0x90, 60, 127, ...T480, 0xff, 0x2f, 0];
    expect(parsearMIDI(midi(PPQ, bloque('MTrk', pista))).notas[0].fin).toBe(0.5);
  });

  it('rechaza archivos que no son MIDI', () => {
    expect(() => parsearMIDI(new Uint8Array(20).buffer)).toThrow('No es un archivo MIDI');
  });
});
