export const TECLAS = "qwertyuiopasdfghjklñzxcvbnm";
export const NOTA_BASE_MIDI = 57; // A3 (220 Hz)

export const NOMBRES_NOTAS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function midiAFrecuencia(nota: number): number {
  return 440 * Math.pow(2, (nota - 69) / 12);
}

export function nombreNotaMIDI(nota: number): string {
  return `${NOMBRES_NOTAS[nota % 12]}${Math.floor(nota / 12) - 1}`;
}
