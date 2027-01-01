/** Lado mayor del vídeo: lo que admiten casi todos los reproductores, móviles y redes */
const LADO_MAXIMO = 1920;

/**
 * En orden de preferencia. H.264 con AAC se abre en cualquier reproductor. No se pide
 * «video/mp4» a secas: el navegador puede meter dentro VP9 u Opus, que muchos no leen.
 */
export const FORMATOS = [
  'video/mp4;codecs=avc1.640033,mp4a.40.2',
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm'
];

const par = (n: number) => Math.max(2, 2 * Math.round(n / 2));

/** Tamaño del vídeo para un lienzo: misma proporción, sin pasarse y con lados pares (lo exige H.264) */
export function medidasVideo(ancho: number, alto: number): { ancho: number; alto: number } {
  const k = Math.min(1, LADO_MAXIMO / Math.max(ancho, alto));
  return { ancho: par(ancho * k), alto: par(alto * k) };
}

/** Dónde colocar el lienzo en el vídeo: entero y centrado, aunque haya cambiado de proporción */
export function encajar(ancho: number, alto: number, enAncho: number, enAlto: number) {
  const k = Math.min(enAncho / ancho, enAlto / alto);
  // Por el redondeo a pares puede faltar un píxel: mejor estirarlo que dejar un filo
  const w = enAncho - ancho * k < 3 ? enAncho : ancho * k;
  const h = enAlto - alto * k < 3 ? enAlto : alto * k;
  return { x: (enAncho - w) / 2, y: (enAlto - h) / 2, ancho: w, alto: h };
}
