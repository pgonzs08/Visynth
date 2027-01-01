import { apagar } from './paletas';

interface Punto {
  x: number;
  y: number;
  t: number;
  ancho: number;
  color: string;
  /** Distancia recorrida, para que los guiones no bailen */
  s: number;
}

/** Línea que recuerda por dónde pasó y se borra por la cola */
export class Estela {
  private puntos: Punto[] = [];
  vida = 4;

  get vacia(): boolean {
    return this.puntos.length === 0;
  }

  get cabeza(): Punto | undefined {
    return this.puntos[this.puntos.length - 1];
  }

  anadir(x: number, y: number, t: number, ancho: number, color: string): void {
    const ultimo = this.cabeza;
    const d = ultimo ? Math.hypot(x - ultimo.x, y - ultimo.y) : 0;
    if (ultimo && d < 2.5) {
      ultimo.t = t;
      return;
    }
    // Anchos redondeados: los tramos iguales se dibujan de una vez
    this.puntos.push({ x, y, t, ancho: Math.round(ancho * 2) / 2, color, s: (ultimo?.s ?? 0) + d });
  }

  envejecer(t: number): void {
    const corte = this.puntos.findIndex((p) => t - p.t < this.vida);
    if (corte === -1) this.puntos = [];
    else if (corte > 0) this.puntos.splice(0, corte);
  }

  dibujar(ctx: CanvasRenderingContext2D, t: number, { escala = 1, fuerza = 1, guiones = false } = {}): void {
    const { puntos } = this;
    if (puntos.length < 2) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const estilo = (p: Punto) =>
      apagar(p.color, fuerza * Math.min(1, 1.6 * (1 - (t - p.t) / this.vida)));
    const medio = (i: number) => [
      (puntos[i - 1].x + puntos[i].x) / 2, (puntos[i - 1].y + puntos[i].y) / 2
    ] as const;

    let i = 1;
    while (i < puntos.length) {
      const primero = puntos[i];
      const color = estilo(primero);
      ctx.beginPath();
      if (i === 1) ctx.moveTo(puntos[0].x, puntos[0].y);
      else ctx.moveTo(...medio(i - 1));
      if (i > 1) ctx.quadraticCurveTo(puntos[i - 1].x, puntos[i - 1].y, ...medio(i));
      for (i++; i < puntos.length; i++) {
        ctx.quadraticCurveTo(puntos[i - 1].x, puntos[i - 1].y, ...medio(i));
        if (puntos[i].ancho !== primero.ancho || estilo(puntos[i]) !== color) { i++; break; }
      }
      if (i >= puntos.length) ctx.lineTo(puntos[puntos.length - 1].x, puntos[puntos.length - 1].y);

      const w = Math.max(0.5, primero.ancho * escala);
      ctx.lineWidth = w;
      ctx.strokeStyle = color;
      ctx.setLineDash(guiones ? [w * 2.4, w * 2, 0.1, w * 2] : []);
      ctx.lineDashOffset = primero.s;
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
}
