import type { Rasgos } from '../visual/rasgos';

/** Propiedades de la nota que más suena, para los medidores en vivo */
export const vivo = $state<Rasgos>({ timbre: 0, intensidad: 0, altura: 0, duracion: 0 });
