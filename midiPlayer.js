export class MidiPlayer {
  constructor({ onNoteOn, onNoteOff, onStopVoces, onPlayStateChange }) {
    this.onNoteOn = onNoteOn;
    this.onNoteOff = onNoteOff;
    this.onStopVoces = onStopVoces;
    this.onPlayStateChange = onPlayStateChange;

    this.eventos = [];
    this.nombreArchivo = "";
    this.reproduciendo = false;
    this.tiempoInicio = 0;
    this.tiempoPausado = 0;
    this.indice = 0;
  }

  cargarArchivo(archivo) {
    if (!archivo || !archivo.file) return;

    this.stop();
    this.nombreArchivo = archivo.name;

    archivo.file.arrayBuffer().then((buffer) => {
      try {
        this.eventos = parsearMIDI(buffer);
        this.tiempoPausado = 0;
        this.indice = 0;
        this.onPlayStateChange(false);
      } catch (err) {
        this.nombreArchivo = "Error al leer .mid";
        this.eventos = [];
        console.error(err);
      }
    });
  }

  togglePlay() {
    if (this.eventos.length === 0) return;

    userStartAudio();

    if (this.reproduciendo) {
      this.tiempoPausado = millis() - this.tiempoInicio;
      this.reproduciendo = false;
      this.onPlayStateChange(false);
      this.onStopVoces(true);
    } else {
      this.tiempoInicio = millis() - this.tiempoPausado;
      this.reproduciendo = true;
      this.onPlayStateChange(true);
    }
  }

  stop() {
    this.reproduciendo = false;
    this.tiempoPausado = 0;
    this.indice = 0;
    this.onPlayStateChange(false);
    this.onStopVoces(true);
  }

  actualizar() {
    if (!this.reproduciendo) return;

    const tiempoActual = millis() - this.tiempoInicio;

    while (this.indice < this.eventos.length && this.eventos[this.indice].tiempoMs <= tiempoActual) {
      const ev = this.eventos[this.indice];
      const id = `file_${ev.canal}_${ev.nota}`;

      if (ev.tipo === 'on') {
        this.onNoteOn(id, ev.nota, ev.velocidad / 127);
      } else if (ev.tipo === 'off') {
        this.onNoteOff(id);
      }
      this.indice++;
    }

    if (this.indice >= this.eventos.length) {
      this.reproduciendo = false;
      this.tiempoPausado = 0;
      this.indice = 0;
      this.onPlayStateChange(false);
    }
  }
}

export function parsearMIDI(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  let pos = 0;

  const leerUint16 = () => { const v = view.getUint16(pos); pos += 2; return v; };
  const leerUint32 = () => { const v = view.getUint32(pos); pos += 4; return v; };
  const leerTexto = (n) => {
    let s = "";
    for (let i = 0; i < n; i++) s += String.fromCharCode(view.getUint8(pos++));
    return s;
  };
  const leerVLQ = () => {
    let valor = 0, byte;
    do {
      byte = view.getUint8(pos++);
      valor = (valor << 7) | (byte & 0x7f);
    } while (byte & 0x80);
    return valor;
  };

  if (leerTexto(4) !== "MThd") throw new Error("No es un archivo MIDI válido");
  const headerLen = leerUint32();
  leerUint16();
  const numPistas = leerUint16();
  const division = leerUint16();
  pos += headerLen - 6;

  const eventosCrudos = [];
  const cambiosTempo = [{ tick: 0, usPorNegra: 500000 }];

  for (let t = 0; t < numPistas; t++) {
    if (pos >= view.byteLength) break;
    const tipoChunk = leerTexto(4);
    const largoChunk = leerUint32();
    const finChunk = pos + largoChunk;

    if (tipoChunk !== "MTrk") {
      pos = finChunk;
      continue;
    }

    let tickActual = 0;
    let ultimoStatus = 0;

    while (pos < finChunk) {
      tickActual += leerVLQ();
      const byte = view.getUint8(pos);
      let status;

      if (byte & 0x80) {
        status = byte;
        pos++;
        if (status < 0xf0) ultimoStatus = status;
      } else {
        status = ultimoStatus;
      }

      if (status === 0xff) {
        const metaTipo = view.getUint8(pos++);
        const metaLen = leerVLQ();
        if (metaTipo === 0x51 && metaLen === 3) {
          const us = (view.getUint8(pos) << 16) | (view.getUint8(pos + 1) << 8) | view.getUint8(pos + 2);
          cambiosTempo.push({ tick: tickActual, usPorNegra: us });
        }
        pos += metaLen;
      } else if (status === 0xf0 || status === 0xf7) {
        pos += leerVLQ();
      } else {
        const comando = status & 0xf0;
        const canal = status & 0x0f;

        if (comando === 0xc0 || comando === 0xd0) {
          pos += 1;
        } else {
          const d1 = view.getUint8(pos++);
          const d2 = view.getUint8(pos++);

          if (comando === 0x90 && d2 > 0) {
            eventosCrudos.push({ tick: tickActual, tipo: 'on', canal, nota: d1, velocidad: d2 });
          } else if (comando === 0x80 || (comando === 0x90 && d2 === 0)) {
            eventosCrudos.push({ tick: tickActual, tipo: 'off', canal, nota: d1, velocidad: 0 });
          }
        }
      }
    }
    pos = finChunk;
  }

  cambiosTempo.sort((a, b) => a.tick - b.tick);
  eventosCrudos.sort((a, b) => a.tick - b.tick);

  const tickAMs = (tickObjetivo) => {
    let ms = 0;
    let tickPrevio = 0;
    let tempoActual = 500000;

    for (const c of cambiosTempo) {
      if (c.tick >= tickObjetivo) break;
      ms += ((c.tick - tickPrevio) / division) * (tempoActual / 1000);
      tickPrevio = c.tick;
      tempoActual = c.usPorNegra;
    }
    return ms + ((tickObjetivo - tickPrevio) / division) * (tempoActual / 1000);
  };

  return eventosCrudos.map(ev => ({ ...ev, tiempoMs: tickAMs(ev.tick) }));
}