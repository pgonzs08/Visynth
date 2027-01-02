import { EstelasGL } from './estelasGL';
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

  /** Divide la línea en tramos de igual grosor y color, y los manda al trazador */
  recorrer(trazador: Trazador, t: number, { escala = 1, fuerza = 1, guiones = false }: Estilo = {}): void {
    const { puntos } = this;
    if (puntos.length < 2) return;
    const estilo = (p: Punto) =>
      apagar(p.color, fuerza * Math.min(1, 1.6 * (1 - (t - p.t) / this.vida)));

    let px = puntos[0].x;
    let py = puntos[0].y;
    let color = estilo(puntos[1]);
    let i = 1;
    while (i < puntos.length) {
      const { ancho, s } = puntos[i];
      const colorTramo = color;
      const w = Math.max(0.5, ancho * escala);
      trazador.empezar(px, py);
      let cortar = false;
      // El primer punto marca el estilo del tramo; el que cambia todavía entra en él
      for (let primero = true; i < puntos.length && !cortar; i++, primero = false) {
        const a = puntos[i - 1];
        const b = puntos[i];
        px = (a.x + b.x) / 2;
        py = (a.y + b.y) / 2;
        trazador.curva(a.x, a.y, px, py, w);
        if (!primero) {
          color = estilo(b);
          cortar = b.ancho !== ancho || color !== colorTramo;
        }
      }
      if (i < puntos.length) color = estilo(puntos[i]);
      else trazador.recta(puntos[i - 1].x, puntos[i - 1].y);
      trazador.trazar(w, colorTramo, guiones ? [w * 2.4, w * 2, 0.1, w * 2] : null, s);
    }
  }
}

interface Estilo {
  escala?: number;
  fuerza?: number;
  guiones?: boolean;
}

interface Trazador {
  empezar(x: number, y: number): void;
  curva(cx: number, cy: number, x: number, y: number, ancho: number): void;
  recta(x: number, y: number): void;
  trazar(ancho: number, color: string, guiones: number[] | null, desfase: number): void;
}

/** Dibuja tramo a tramo en el lienzo 2D: más lento, pero funciona en cualquier sitio */
function en2D(ctx: CanvasRenderingContext2D): Trazador {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  return {
    empezar(x, y) { ctx.beginPath(); ctx.moveTo(x, y); },
    curva(cx, cy, x, y) { ctx.quadraticCurveTo(cx, cy, x, y); },
    recta(x, y) { ctx.lineTo(x, y); },
    trazar(ancho, color, guiones, desfase) {
      ctx.lineWidth = ancho;
      ctx.strokeStyle = color;
      ctx.setLineDash(guiones ?? []);
      ctx.lineDashOffset = desfase;
      ctx.stroke();
    }
  };
}

/** Pasa de unidades del lienzo a píxeles reales */
function enGL(gl: EstelasGL, { a: k, e, f }: DOMMatrix): Trazador {
  return {
    empezar: (x, y) => gl.empezar(x * k + e, y * k + f),
    curva: (cx, cy, x, y, ancho) => gl.curva(cx * k + e, cy * k + f, x * k + e, y * k + f, (ancho / 2) * k),
    recta: (x, y) => gl.recta(x * k + e, y * k + f),
    trazar: (ancho, color, guiones, desfase) =>
      gl.trazar((ancho / 2) * k, color, guiones && guiones.map((g) => g * k), desfase * k)
  };
}

let gl: EstelasGL | null | undefined;
function obtenerGL(): EstelasGL | null {
  // Si el sistema retira la tarjeta gráfica (suspensión, cambio de GPU), se pide otra
  if (gl?.perdido) gl = undefined;
  if (gl === undefined) {
    try {
      gl = new EstelasGL();
    } catch {
      gl = null;
    }
  }
  return gl;
}

/** Dibuja las estelas en el orden dado, unas sobre otras */
export function dibujarEstelas(
  ctx: CanvasRenderingContext2D, t: number, estelas: ({ estela: Estela } & Estilo)[]
): void {
  const gl = obtenerGL();
  const trazador = gl ? enGL(gl, ctx.getTransform()) : en2D(ctx);
  for (const { estela, ...estilo } of estelas) estela.recorrer(trazador, t, estilo);
  if (gl) gl.volcar(ctx);
  else ctx.setLineDash([]);
}
