import { NUM_ARMONICOS, VELOCIDAD_GIRO } from './config.js';

export function limpiarLienzo() {
  colorMode(RGB, 255);
  background(25, 25, 31);
}

export function dibujarSegmentos(voz, armonicos, ahora) {
  const env = voz.envActual;
  if (env <= 0.001) return;

  const t = (ahora - voz.tiempoInicio) / 1000.0;
  let x = width / 2;
  let y = height / 2;

  // Escala la longitud máxima al tamaño del lienzo para que no se corte en móviles pequeños
  const longitudMax = min(width, height) * 0.16;

  colorMode(HSB, 360, 100, 100);
  strokeWeight(4);
  strokeCap(ROUND);

  for (let i = 0; i < NUM_ARMONICOS; i++) {
    const amplitud = armonicos[i] * voz.velocidad * env;
    if (amplitud <= 0.001) continue;

    const freqArmonico = voz.freqBase * (i + 1);
    const log2Freq = Math.log2(freqArmonico);

    const longitud = amplitud * longitudMax;
    const angulo = voz.anguloInicial + t * VELOCIDAD_GIRO * log2Freq;
    const tono = ((log2Freq % 1) + 1) % 1 * 360;

    const xFin = x + cos(angulo) * longitud;
    const yFin = y + sin(angulo) * longitud;

    stroke(tono, 85, 95);
    line(x, y, xFin, yFin);

    fill(tono, 85, 100);
    noStroke();
    circle(x, y, 6);

    x = xFin;
    y = yFin;
  }

  fill(0, 0, 100);
  noStroke();
  circle(x, y, 6);
}