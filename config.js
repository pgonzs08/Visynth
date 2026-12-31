export const NUM_ARMONICOS = 5;
export const PESOS_INICIALES = [1.0, 0.5, 0.25, 0.15, 0.1];
export const TECLAS = "qwertyuiopasdfghjklñzxcvbnm";
export const NOTA_BASE_MIDI = 57; // A3 (220 Hz)

export const VELOCIDAD_GIRO = 0.6;
export const VOLUMEN_MAX = 0.7;

export const NOMBRES_NOTAS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function midiAFrecuencia(nota) {
  return 440 * Math.pow(2, (nota - 69) / 12);
}

export function nombreNotaMIDI(nota) {
  return `${NOMBRES_NOTAS[nota % 12]}${Math.floor(nota / 12) - 1}`;
}