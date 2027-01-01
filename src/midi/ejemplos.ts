import type { Cancion, NotaCancion } from './parser';

interface Receta {
  bpm: number;
  compases: number;
  /** Notas de cada acorde, de grave a aguda; uno por compás */
  acordes: number[][];
  escala: number[];
  /** Índices dentro del acorde; null es silencio */
  arpegio: (number | null)[];
  /** Fracción de paso que dura cada nota del arpegio */
  ligado: number;
  /** Tiempos del compás en que entra el bajo */
  bajo: number[];
  densidad: number;
  semilla: number;
}

/** Compone una pieza a partir de una receta. Con la misma semilla sale siempre igual. */
function componer(r: Receta): Cancion {
  const negra = 60 / r.bpm;
  const azar = generador(r.semilla);
  const notas: NotaCancion[] = [];
  const poner = (tiempo: number, dur: number, nota: number, velocidad: number, canal: number) =>
    notas.push({ inicio: tiempo * negra, fin: (tiempo + dur) * negra, nota, velocidad, canal });

  let grado = Math.floor(r.escala.length / 2);
  for (let c = 0; c < r.compases; c++) {
    const t = c * 4;
    const acorde = r.acordes[c % r.acordes.length];
    if (c === r.compases - 1) {
      acorde.forEach((n, i) => poner(t + i * 0.12, 6, n, 0.5, 0));
      break;
    }
    // La pieza crece hasta los dos tercios y luego se recoge
    const avance = c / r.compases;
    const fuerza = 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, avance * 1.5) * (avance < 0.67 ? 0.5 : 1));

    r.bajo.forEach((b, i) => {
      const dur = (r.bajo[i + 1] ?? 4) - b;
      poner(t + b, dur * 0.9, acorde[0] - 12, 0.65 * fuerza + 0.1, 1);
    });

    const paso = 4 / r.arpegio.length;
    r.arpegio.forEach((i, k) => {
      if (i === null) return;
      const nota = acorde[i % acorde.length] + 12 * Math.floor(i / acorde.length);
      poner(t + k * paso, paso * r.ligado, nota, (0.28 + 0.12 * azar()) * fuerza + 0.1, 0);
    });

    if (c < 4) continue; // la melodía espera a que se asiente el acompañamiento
    for (let b = 0; b < 4;) {
      const dur = [0.5, 1, 1, 1.5, 2][Math.floor(azar() * 5)];
      if (azar() < r.densidad) {
        grado = Math.min(r.escala.length - 1, Math.max(0, grado + Math.round(azar() * 4 - 2)));
        poner(t + b, dur * 0.95, r.escala[grado], (0.6 + 0.3 * azar()) * fuerza + 0.05, 2);
      }
      b += dur;
    }
  }

  notas.sort((a, b) => a.inicio - b.inicio);
  return { notas, bpm: r.bpm, duracion: Math.max(...notas.map((n) => n.fin)) };
}

function generador(semilla: number): () => number {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const EJEMPLOS: { id: string; nombre: string; cancion: Cancion }[] = [
  {
    id: 'nocturno', nombre: 'Nocturno en grafito',
    cancion: componer({
      bpm: 112, compases: 61, semilla: 7, densidad: 0.55, ligado: 1.6, bajo: [0],
      acordes: [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 64, 67], [55, 59, 62, 69]],
      escala: [64, 67, 69, 72, 74, 76, 79, 81, 84],
      arpegio: [0, 1, 2, 3, 4, 3, 2, 1]
    })
  },
  {
    id: 'estudio', nombre: 'Estudio armónico',
    cancion: componer({
      bpm: 84, compases: 36, semilla: 21, densidad: 0.5, ligado: 2.4, bajo: [0, 2],
      acordes: [[50, 57, 61, 66], [47, 54, 57, 62], [55, 59, 62, 66], [57, 61, 64, 67]],
      escala: [66, 69, 71, 74, 76, 78, 81, 83, 86],
      arpegio: [0, 1, 2, 3, 2, 1, 4, 3, 2, 3, 2, 1]
    })
  },
  {
    id: 'pulso', nombre: 'Pulso mineral',
    cancion: componer({
      bpm: 124, compases: 96, semilla: 42, densidad: 0.35, ligado: 0.55, bajo: [0, 1.5, 3],
      acordes: [[52, 59, 62, 67], [52, 59, 64, 67], [48, 55, 64, 71], [50, 57, 62, 66]],
      escala: [64, 67, 69, 71, 74, 76, 79, 83],
      arpegio: [0, null, 2, 1, null, 3, 2, null, 0, 4, null, 2, 3, null, 1, 2]
    })
  }
];
