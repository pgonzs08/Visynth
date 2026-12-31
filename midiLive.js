export function iniciarMidiLive({ onNoteOn, onNoteOff, onStatusChange }) {
  if (!navigator.requestMIDIAccess) {
    onStatusChange("MIDI: no soportado");
    return;
  }

  const conectarEntradas = (midiAccess) => {
    const entradas = Array.from(midiAccess.inputs.values());

    for (const input of entradas) {
      input.onmidimessage = (evento) => {
        const [status, nota, velocidad] = evento.data;
        const comando = status & 0xf0;

        if (comando === 0x90 && velocidad > 0) {
          onNoteOn(nota, velocidad / 127);
        } else if (comando === 0x80 || (comando === 0x90 && velocidad === 0)) {
          onNoteOff(nota);
        }
      };
    }

    const texto = entradas.length > 0
      ? `MIDI: ${entradas.map(e => e.name).join(", ")}`
      : "MIDI: listo";
    onStatusChange(texto);
  };

  navigator.requestMIDIAccess().then(
    (midiAccess) => {
      conectarEntradas(midiAccess);
      midiAccess.onstatechange = () => conectarEntradas(midiAccess);
    },
    () => onStatusChange("MIDI: permiso denegado")
  );
}