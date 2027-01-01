export type EstadoMIDI =
  | { tipo: 'noSoportado' | 'sinConectar' | 'denegado' | 'listo' }
  | { tipo: 'conectado'; nombre: string };

interface Callbacks {
  onNoteOn: (nota: number, velocidad: number) => void;
  onNoteOff: (nota: number) => void;
  onEstado: (estado: EstadoMIDI) => void;
}

/** ¿Ya dio permiso el usuario? Así no se le interrumpe con un aviso nada más entrar. */
export async function midiPermitido(): Promise<boolean> {
  try {
    return (await navigator.permissions.query({ name: 'midi' as PermissionName })).state === 'granted';
  } catch {
    return false;
  }
}

export async function conectarMidi({ onNoteOn, onNoteOff, onEstado }: Callbacks): Promise<void> {
  let acceso: MIDIAccess;
  try {
    acceso = await navigator.requestMIDIAccess();
  } catch {
    onEstado({ tipo: 'denegado' });
    return;
  }

  const enlazar = () => {
    const entradas = [...acceso.inputs.values()].filter((e) => e.state === 'connected');
    for (const entrada of entradas) {
      entrada.onmidimessage = ({ data }) => {
        if (!data) return;
        const [status, nota, velocidad] = data;
        const comando = status & 0xf0;
        if (comando === 0x90 && velocidad > 0) onNoteOn(nota, velocidad / 127);
        else if (comando === 0x80 || comando === 0x90) onNoteOff(nota);
      };
    }
    onEstado(entradas.length
      ? { tipo: 'conectado', nombre: entradas.map((e) => e.name).join(', ') }
      : { tipo: 'listo' });
  };
  enlazar();
  acceso.onstatechange = enlazar;
}
