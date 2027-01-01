export interface NotaCancion {
  /** Segundos desde el principio de la canción */
  inicio: number;
  fin: number;
  canal: number;
  nota: number;
  /** 0–1 */
  velocidad: number;
}

export interface Cancion {
  /** Ordenadas por inicio */
  notas: NotaCancion[];
  duracion: number;
  /** Tempo inicial, en negras por minuto */
  bpm: number;
}

/** El canal 10 (índice 9) es percusión en General MIDI: sus notas son golpes, no alturas */
const CANAL_PERCUSION = 9;

interface NotaEnTicks {
  on: number;
  off: number;
  canal: number;
  nota: number;
  velocidad: number;
}

export function parsearMIDI(arrayBuffer: ArrayBuffer): Cancion {
  const view = new DataView(arrayBuffer);
  let pos = 0;

  const leerUint16 = () => { const v = view.getUint16(pos); pos += 2; return v; };
  const leerUint32 = () => { const v = view.getUint32(pos); pos += 4; return v; };
  const leerTexto = (n: number) => {
    let s = '';
    for (let i = 0; i < n; i++) s += String.fromCharCode(view.getUint8(pos++));
    return s;
  };
  const leerVLQ = () => {
    let valor = 0;
    let byte: number;
    do {
      byte = view.getUint8(pos++);
      valor = (valor << 7) | (byte & 0x7f);
    } while (byte & 0x80);
    return valor;
  };

  if (leerTexto(4) !== 'MThd') throw new Error('No es un archivo MIDI válido');
  const headerLen = leerUint32();
  leerUint16(); // formato
  const numPistas = leerUint16();
  const division = leerUint16();
  pos += headerLen - 6;

  const notas: NotaEnTicks[] = [];
  const cambiosTempo: { tick: number; usPorNegra: number }[] = [];

  for (let t = 0; t < numPistas; t++) {
    if (pos + 8 > view.byteLength) break;
    const tipoChunk = leerTexto(4);
    const largoChunk = leerUint32();
    const finChunk = Math.min(pos + largoChunk, view.byteLength);

    if (tipoChunk !== 'MTrk') {
      pos = finChunk;
      t--; // los bloques desconocidos no cuentan como pista
      continue;
    }

    let tick = 0;
    let ultimoStatus = 0;
    const abiertas = new Map<number, NotaEnTicks[]>();

    while (pos < finChunk) {
      tick += leerVLQ();
      let status = view.getUint8(pos);
      if (status & 0x80) {
        pos++;
        if (status < 0xf0) ultimoStatus = status;
      } else {
        status = ultimoStatus;
      }

      if (status === 0xff) {
        const metaTipo = view.getUint8(pos++);
        const metaLen = leerVLQ();
        if (metaTipo === 0x51 && metaLen === 3) {
          const us = (view.getUint8(pos) << 16) | view.getUint16(pos + 1);
          cambiosTempo.push({ tick, usPorNegra: us });
        }
        pos += metaLen;
      } else if (status === 0xf0 || status === 0xf7) {
        const largo = leerVLQ(); // en dos pasos: leerVLQ también avanza `pos`
        pos += largo;
      } else {
        const comando = status & 0xf0;
        const canal = status & 0x0f;
        if (comando === 0xc0 || comando === 0xd0) {
          pos += 1;
          continue;
        }

        const nota = view.getUint8(pos++);
        const valor = view.getUint8(pos++);
        const clave = canal * 128 + nota;
        if (comando === 0x90 && valor > 0) {
          const n = { on: tick, off: -1, canal, nota, velocidad: valor / 127 };
          notas.push(n);
          abiertas.set(clave, [...(abiertas.get(clave) ?? []), n]);
        } else if (comando === 0x80 || comando === 0x90) {
          const n = abiertas.get(clave)?.shift();
          if (n) n.off = tick;
        }
      }
    }

    // Notas que el archivo nunca cierra: terminan con su pista
    for (const n of [...abiertas.values()].flat()) n.off = tick;
    pos = finChunk;
  }

  const aSegundos = crearConversor(division, cambiosTempo);
  const resultado = notas
    .filter((n) => n.canal !== CANAL_PERCUSION)
    .map(({ on, off, canal, nota, velocidad }) => ({
      inicio: aSegundos(on), fin: aSegundos(off), canal, nota, velocidad
    }))
    .sort((a, b) => a.inicio - b.inicio);

  return {
    notas: resultado,
    duracion: resultado.reduce((max, n) => Math.max(max, n.fin), 0),
    bpm: Math.round(6e7 / (cambiosTempo.find((c) => c.tick === 0)?.usPorNegra || 500000))
  };
}

function crearConversor(
  division: number,
  cambios: { tick: number; usPorNegra: number }[]
): (tick: number) => number {
  if (division & 0x8000) {
    // SMPTE: el tick es una fracción fija de fotograma y el tempo no interviene
    const fps = 256 - (division >> 8);
    const ticksPorSegundo = (fps === 29 ? 30000 / 1001 : fps) * (division & 0xff);
    return (tick) => tick / ticksPorSegundo;
  }

  const tramos = [{ tick: 0, segundos: 0, porTick: 0.5 / division }];
  for (const c of [...cambios].sort((a, b) => a.tick - b.tick)) {
    const previo = tramos[tramos.length - 1];
    tramos.push({
      tick: c.tick,
      segundos: previo.segundos + (c.tick - previo.tick) * previo.porTick,
      porTick: c.usPorNegra / 1e6 / division
    });
  }

  return (tick) => {
    let i = tramos.length - 1;
    while (i > 0 && tramos[i].tick > tick) i--;
    return tramos[i].segundos + (tick - tramos[i].tick) * tramos[i].porTick;
  };
}
