import type { Escena } from '../escena';
import { CampoGranular } from './granular';
import { OrbitaArmonica } from './orbita';
import { TrazosOrganicos } from './trazos';
import { Fireworks } from './fireworks';

/** Para añadir una escena basta con escribir su clase y sumarla aquí */
export const ESCENAS: { id: string; nombre: string; crear: () => Escena }[] = [
  { id: 'trazos', nombre: 'Trazos orgánicos', crear: () => new TrazosOrganicos() },
  { id: 'orbita', nombre: 'Órbita armónica', crear: () => new OrbitaArmonica() },
  { id: 'granular', nombre: 'Campo granular', crear: () => new CampoGranular() },
  { id: 'fireworks', nombre: 'Fuegos artificiales', crear: () => new Fireworks()}
];
