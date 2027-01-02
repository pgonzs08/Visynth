import moderato from './canciones/rachmaninoff-concierto-2-1-moderato.mid?url';
import adagio from './canciones/rachmaninoff-concierto-2-2-adagio-sostenuto.mid?url';
import allegro from './canciones/rachmaninoff-concierto-2-3-allegro-scherzando.mid?url';
import { parsearMIDI, type Cancion } from './parser';

export interface Ejemplo {
  id: string;
  nombre: string;
  url: string;
  /** Segundos. Va escrita aquí para mostrarla en la lista sin descargar el archivo */
  duracion: number;
}

export const TITULO_EJEMPLOS = 'Concierto para piano n.º 2 en do menor';

export const EJEMPLOS: Ejemplo[] = [
  { id: 'moderato', nombre: 'I. Moderato · Rachmaninoff', url: moderato, duracion: 754 },
  { id: 'adagio', nombre: 'II. Adagio sostenuto · Rachmaninoff', url: adagio, duracion: 649 },
  { id: 'allegro', nombre: 'III. Allegro scherzando · Rachmaninoff', url: allegro, duracion: 694 }
];

const descargadas = new Map<string, Cancion>();

/** Descarga e interpreta el ejemplo la primera vez; después lo devuelve de memoria */
export async function leerEjemplo({ id, url }: Ejemplo): Promise<Cancion> {
  let cancion = descargadas.get(id);
  if (!cancion) {
    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error(`No se pudo descargar ${url}: ${respuesta.status}`);
    cancion = parsearMIDI(await respuesta.arrayBuffer());
    descargadas.set(id, cancion);
  }
  return cancion;
}
