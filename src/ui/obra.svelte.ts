import { app } from '../estado.svelte';
import { FONDO } from '../visual/paletas';
import { encajar, FORMATOS, medidasVideo } from '../visual/video';

function descargar(blob: Blob, extension: string): void {
  const enlace = document.createElement('a');
  const fecha = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = `visynth-${fecha}.${extension}`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000);
}

/** Captura y grabación de lo que se ve (y se oye) en el lienzo */
class Obra {
  grabando = $state(false);
  readonly puedeGrabar =
    'MediaRecorder' in window && 'captureStream' in HTMLCanvasElement.prototype;
  private canvas: HTMLCanvasElement | null = null;
  private grabadora: MediaRecorder | null = null;
  /** Copia de tamaño fijo: el vídeo no puede cambiar de medidas aunque lo haga la ventana */
  private copia: CanvasRenderingContext2D | null = null;

  /** Lo llama el lienzo tras dibujar. p5 puede sustituir su canvas, así que se recibe cada vez */
  fotograma(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    if (!this.copia) return;
    const { width, height } = this.copia.canvas;
    const r = encajar(canvas.width, canvas.height, width, height);
    this.copia.fillStyle = FONDO;
    this.copia.fillRect(0, 0, width, height);
    this.copia.drawImage(canvas, r.x, r.y, r.ancho, r.alto);
  }

  capturar(): void {
    this.canvas?.toBlob((blob) => { if (blob) descargar(blob, 'png'); });
  }

  alternarGrabacion(): void {
    if (this.grabadora) {
      if (this.grabadora.state !== 'inactive') this.grabadora.stop();
      return;
    }
    if (!this.canvas) return;
    app.error = '';
    const { ancho, alto } = medidasVideo(this.canvas.width, this.canvas.height);
    const lienzo = Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
    this.copia = lienzo.getContext('2d', { alpha: false });
    const pistas = lienzo.captureStream(60).getVideoTracks();
    this.fotograma(this.canvas);

    const terminar = () => {
      pistas.forEach((p) => p.stop());
      this.copia = this.grabadora = null;
      this.grabando = false;
    };
    const fallo = (err: unknown) => {
      console.error(err);
      app.error = 'No se pudo grabar el vídeo. Prueba con una ventana más pequeña';
    };

    try {
      const grabadora = new MediaRecorder(
        new MediaStream([...pistas, ...app.flujoGrabacion().getAudioTracks()]),
        {
          mimeType: FORMATOS.find((f) => MediaRecorder.isTypeSupported(f)),
          videoBitsPerSecond: 12_000_000, audioBitsPerSecond: 192_000
        }
      );
      const trozos: Blob[] = [];
      let roto = false;
      grabadora.ondataavailable = (e) => { trozos.push(e.data); };
      grabadora.onerror = (e) => { roto = true; fallo(e); };
      grabadora.onstop = () => {
        terminar();
        const tipo = grabadora.mimeType;
        const blob = new Blob(trozos, { type: tipo });
        if (blob.size) descargar(blob, tipo.includes('mp4') ? 'mp4' : 'webm');
        else if (!roto) fallo('grabación vacía');
      };
      grabadora.start(1000);
      this.grabadora = grabadora;
      this.grabando = true;
    } catch (err) {
      terminar();
      fallo(err);
    }
  }
}

export const obra = new Obra();
