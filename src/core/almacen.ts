import type { Cancion } from '../midi/parser';

/** Lee JSON de localStorage sin fallar si no hay nada, está dañado o el navegador lo bloquea */
export function leer<T>(clave: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(`visynth.${clave}`) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

export function guardar(clave: string, valor: unknown): void {
  try {
    localStorage.setItem(`visynth.${clave}`, JSON.stringify(valor));
  } catch {
    // Sin almacenamiento (modo privado, cuota): la app sigue, solo que no recuerda
  }
}

/** Canción abierta por el usuario. Se guarda ya interpretada: no hace falta volver a leer el .mid */
export interface Reciente {
  nombre: string;
  fecha: number;
  cancion: Cancion;
}

const MAX_RECIENTES = 12;

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, mal) => {
    const peticion = indexedDB.open('visynth', 1);
    peticion.onupgradeneeded = () => peticion.result.createObjectStore('canciones', { keyPath: 'nombre' });
    peticion.onsuccess = () => ok(peticion.result);
    peticion.onerror = () => mal(peticion.error);
  });
}

function pedir<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return abrir().then((db) => new Promise<T>((ok, mal) => {
    const peticion = f(db.transaction('canciones', modo).objectStore('canciones'));
    peticion.onsuccess = () => ok(peticion.result);
    peticion.onerror = () => mal(peticion.error);
  }).finally(() => db.close()));
}

export async function leerRecientes(): Promise<Reciente[]> {
  const todas = await pedir('readonly', (s) => s.getAll() as IDBRequest<Reciente[]>);
  return todas.sort((a, b) => b.fecha - a.fecha);
}

export async function guardarReciente(reciente: Reciente): Promise<Reciente[]> {
  await pedir('readwrite', (s) => s.put(reciente));
  const todas = await leerRecientes();
  for (const vieja of todas.slice(MAX_RECIENTES)) {
    await pedir('readwrite', (s) => s.delete(vieja.nombre));
  }
  return todas.slice(0, MAX_RECIENTES);
}
