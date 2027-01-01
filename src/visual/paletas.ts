export const FONDO = '#121211';

export interface Paleta {
  id: string;
  nombre: string;
  colores: string[];
}

export const PALETAS: Paleta[] = [
  { id: 'nocturna', nombre: 'Sala nocturna', colores: ['#FF5A36', '#E8A838', '#5B9A78', '#3B7FC4', '#EDE8DC', '#8A6BB0'] },
  { id: 'ocre', nombre: 'Ocre mineral', colores: ['#E8A838', '#EDE8DC', '#B5652F', '#8C7A4F', '#D98E5F'] },
  { id: 'grafito', nombre: 'Grafito puro', colores: ['#EDE8DC', '#A39E92', '#6F6B62', '#C9C3B6'] },
  { id: 'verde', nombre: 'Verde estudio', colores: ['#5B9A78', '#EDE8DC', '#2F6B5E', '#A9C29A', '#3E8E9B'] }
];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const cache = new Map<string, string>();

/** Acerca un color al fondo. Evita la transparencia, que dibuja bultos donde se pisan los tramos. */
export function apagar(hex: string, fuerza: number): string {
  const k = Math.round(Math.min(1, Math.max(0, fuerza)) * 24);
  const clave = `${hex}${k}`;
  let color = cache.get(clave);
  if (!color) {
    const fondo = rgb(FONDO);
    color = `rgb(${rgb(hex).map((c, i) => Math.round(fondo[i] + (c - fondo[i]) * (k / 24))).join(',')})`;
    cache.set(clave, color);
  }
  return color;
}

/** Si nada mueve el color, lo decide el nombre de la nota: cada Do tiene el mismo */
export function elegirColor({ colores }: Paleta, color: number | null, nota: number): string {
  const i = color === null ? nota % 12 : Math.floor(color * 0.999 * colores.length);
  return colores[i % colores.length];
}
