import { escalaDe, vidaHuella, type Escena, type Marco, type VozVisual } from '../escena';
import { dibujarEstelas, Estela } from '../estela';
import { apagar, elegirColor } from '../paletas';

interface Trazo {
  estela: Estela;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  /** Ángulo acumulado de la espiral */
  faseEspiral: number;
  /** Sentido del giro de la espiral: 1 o -1 */
  giro: number;
  semilla: number;
  forma: number;
  color: string;
  radio: number;
  viva: boolean;
}

export class Fireworks implements Escena {
  private trazos = new Map<number, Trazo>();

  dibujar(m: Marco): void {
    for (const trazo of this.trazos.values()) trazo.viva = false;
    for (const voz of m.voces) this.avanzar(voz, m);
    for (const [clave, trazo] of this.trazos) {
      trazo.estela.envejecer(m.t);
      if (trazo.estela.vacia && !trazo.viva) this.trazos.delete(clave);
    }

    const { ctx, t } = m;
    const todos = [...this.trazos.values()];

    ctx.save();
    dibujarEstelas(ctx, t, [
      ...todos.filter(({ semilla }) => semilla < 0.6).map(({ estela }) => ({ estela, escala: 3.4, fuerza: 0.28 })),
      ...todos.map(({ estela, forma }) => ({ estela, escala: forma > 0.6 ? 0.55 : 1, guiones: forma > 0.6 }))
    ]);
    for (const { estela, color, radio, viva } of todos) {
      const c = estela.cabeza;
      if (!c) continue;
      const resto = viva ? 1 : 1 - (t - c.t) / estela.vida;
      ctx.fillStyle = apagar(color, resto * 1.6);
      ctx.beginPath();
      ctx.arc(c.x, c.y, Math.max(0, radio * resto), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private avanzar(voz: VozVisual, m: Marco): void {
    const { ancho, alto, t, calma } = m;
    const { forma, tamano, color, posicion, persistencia } = voz.visual;
    const escala = escalaDe(m);
    const s = voz.semilla;
    const edad = voz.edad;
    // Escalar dt en modo calma conserva exactamente la misma parábola sin tocar el techo
    const dt = Math.min(m.dt, 0.05) * (calma ? 0.45 : 1);
    const gravedad = alto * 3.2;

    let trazo = this.trazos.get(voz.clave);
    if (!trazo) {
      const pos = posicion ?? (s * 7) % 1;
      const margen = ancho * 0.08;
      const objetivoX = margen + pos * (ancho - margen * 2);

      // Altura máxima entre el 78% y el 92% del lienzo: nunca llega a tocar y = 0
      const alturaMax = alto * (0.8 + ((s * 19) % 1) * 0.14);
      const vy0 = -Math.sqrt(2 * gravedad * alturaMax);
      const tPico = -vy0 / gravedad;

      trazo = {
        estela: new Estela(),
        x: ancho / 2,
        y: alto,
        vx: (objetivoX - ancho / 2) / tPico,
        vy: vy0,
        ax: 0,
        ay: 0,
        faseEspiral: 0,
        giro: (s * 29) % 1 < 0.5 ? 1 : -1,
        semilla: (s * 13) % 1,
        forma: 0,
        color: '',
        radio: 0,
        viva: true,
      };
      this.trazos.set(voz.clave, trazo);
    }

    trazo.viva = true;
    trazo.forma = forma ?? 0.3;
    trazo.color = elegirColor(m.paleta, color, voz.nota);
    const grosor = (3 + 27 * (tamano ?? 0.5) ** 1.3) * escala;
    trazo.radio = grosor * 0.8 + 5 * escala;
    trazo.estela.vida = vidaHuella(m.huella, persistencia);

    if (trazo.estela.vacia) {
      trazo.estela.anadir(trazo.x, trazo.y, t, grosor, trazo.color);
    }

    trazo.ay = gravedad-edad;

    // Fuerza constante hacia abajo (gravedad)
    trazo.vy += trazo.ay * dt - (alto - trazo.y)*edad*0.0275;

    // Al descender (vy > 0), la edad frena progresivamente el avance
    const frenado = trazo.vy > 0 ? 1 / (1 + edad * 0.55) : 1;
    trazo.x += trazo.vx * dt * frenado;
    trazo.y += trazo.vy * dt * frenado;

    // Espiral progresiva al caer, controlada por forma, aspereza y edad
    const asperezaBase = Math.max(0, trazo.forma - 0.5) ** 1.3;
    const aspereza = asperezaBase * 40 * escala * (calma ? 0.4 : 1);
    const temblor = (Math.sin(edad * 31 + s * 9) + Math.sin(edad * 53)) * 0.5 * aspereza * Math.min(1, edad * 4);

    const intensidadCaida = Math.max(0, Math.min(1, trazo.vy / (alto * 0.5)));
    const violencia = 1 + asperezaBase * 5 + edad * 0.7;
    const velAngular = (2.5 + trazo.forma * 6) * violencia;
    trazo.faseEspiral += velAngular * dt * trazo.giro;

    const radioEspiral = (6 + trazo.forma * 22) * escala * (1 + asperezaBase * 1.4) * intensidadCaida;

    const vel = Math.hypot(trazo.vx, trazo.vy) || 1;
    const ux = trazo.vx / vel;
    const uy = trazo.vy / vel;

    const px = trazo.x + Math.cos(trazo.faseEspiral) * radioEspiral - uy * temblor;
    const py = trazo.y + Math.sin(trazo.faseEspiral) * radioEspiral + ux * temblor;

    trazo.estela.anadir(px, py, t, grosor, trazo.color);
  }
}