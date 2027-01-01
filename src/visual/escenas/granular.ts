import { escalaDe, vidaHuella, type Escena, type Marco } from '../escena';
import { apagar, elegirColor } from '../paletas';

interface Grano {
  x: number;
  y: number;
  vx: number;
  vy: number;
  nace: number;
  vida: number;
  radio: number;
  color: string;
  cuadrado: boolean;
}

const MAX_GRANOS = 2200;

/** Cada nota siembra granos: anillos ordenados si es lisa, nubes dispersas si es áspera */
export class CampoGranular implements Escena {
  private granos: Grano[] = [];
  private deuda = new Map<number, number>();

  dibujar(m: Marco): void {
    const { ctx, t, ancho, alto } = m;
    const escala = escalaDe(m);
    const dt = Math.min(m.dt, 0.05);
    const ritmo = m.calma ? 0.35 : 1;
    const vivas = new Set<number>();

    for (const voz of m.voces) {
      vivas.add(voz.clave);
      const { forma, tamano, color, posicion, persistencia } = voz.visual;
      const f = forma ?? 0.3;
      const tam = tamano ?? 0.5;
      const cx = ancho * (0.12 + 0.76 * voz.semilla) + Math.sin(voz.edad * 0.6 * ritmo) * 50 * escala;
      const cy = alto * (0.86 - 0.72 * (posicion ?? (voz.semilla * 7) % 1));
      const tono = elegirColor(m.paleta, color, voz.nota);

      let pendientes = (this.deuda.get(voz.clave) ?? 6) + dt * (15 + 110 * voz.nivel * voz.velocidad);
      for (; pendientes >= 1; pendientes--) {
        const a = Math.random() * Math.PI * 2;
        const r = (30 + 70 * tam) * escala * (1 + (Math.random() - 0.5) * 2.2 * f);
        const v = (6 + 30 * tam) * escala * ritmo;
        this.granos.push({
          x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r,
          vx: Math.cos(a + 1.2) * v, vy: Math.sin(a + 1.2) * v,
          nace: t, vida: vidaHuella(m.huella, persistencia) * (0.4 + 0.6 * Math.random()),
          radio: (1 + 7 * tam * Math.random()) * escala, color: tono, cuadrado: f > 0.55
        });
      }
      this.deuda.set(voz.clave, pendientes);
    }
    for (const clave of this.deuda.keys()) if (!vivas.has(clave)) this.deuda.delete(clave);

    this.granos = this.granos.filter((g) => t - g.nace < g.vida).slice(-MAX_GRANOS);
    for (const g of this.granos) {
      const resto = 1 - (t - g.nace) / g.vida;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      ctx.fillStyle = apagar(g.color, resto * 1.3);
      const r = g.radio * (0.5 + 0.5 * resto);
      if (g.cuadrado) ctx.fillRect(g.x - r, g.y - r, r * 2, r * 2);
      else {
        ctx.beginPath();
        ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
