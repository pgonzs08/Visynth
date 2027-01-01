import type { EstadoVoz } from '../audio/motor';
import type { Paleta } from './paletas';
import type { Visual } from './rasgos';

export interface VozVisual extends EstadoVoz {
  visual: Visual;
}

/** Todo lo que una escena puede usar. No conoce el sintetizador. */
export interface Marco {
  ctx: CanvasRenderingContext2D;
  ancho: number;
  alto: number;
  /** Segundos transcurridos y desde el fotograma anterior */
  t: number;
  dt: number;
  voces: VozVisual[];
  armonicos: number[];
  paleta: Paleta;
  /** Segundos que tarda en borrarse un trazo */
  huella: number;
  /** El usuario prefiere menos movimiento */
  calma: boolean;
}

export interface Escena {
  dibujar(marco: Marco): void;
}

/** Vida de una huella según el parámetro de persistencia */
export const vidaHuella = (huella: number, persistencia: number | null) =>
  huella * (0.4 + 1.2 * (persistencia ?? 0.5));

/** Escala común para que la obra se vea igual en un móvil y en un monitor */
export const escalaDe = ({ ancho, alto }: Marco) =>
  Math.min(1.3, Math.max(0.35, Math.sqrt(ancho * alto) / 900));
