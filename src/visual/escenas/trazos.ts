import { escalaDe, vidaHuella, type Escena, type Marco, type VozVisual } from '../escena';
import { dibujarEstelas, Estela } from '../estela';
import { apagar, elegirColor } from '../paletas';

interface Trazo {
  /** Guarda los puntos respecto al centro del lienzo */
  estela: Estela;
  x: number;
  y: number;
  /** Hacia dónde sale, en radianes */
  rumbo: number;
  /** Hacia qué lado se curva al acercarse al borde: 1 o -1 */
  giro: number;
  semilla: number;
  forma: number;
  color: string;
  radio: number;
  viva: boolean;
}

/** Cada nota es un pincel que nace en el centro del lienzo y se aleja ondulando */
export class TrazosOrganicos implements Escena {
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
    // El centro se calcula al dibujar: si cambia el tamaño del lienzo, los trazos lo siguen
    ctx.save();
    ctx.translate(m.ancho / 2, m.alto / 2);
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

    let trazo = this.trazos.get(voz.clave);
    if (!trazo) {
      // Las agudas salen hacia arriba y las graves hacia abajo (horizontal: en torno a C4); el lado es azaroso
      const altura = posicion ?? (s * 7) % 1;
      const elevacion = Math.max(-1.3, Math.min(1.3, (altura - 0.45) * 6)) + ((s * 17) % 1 - 0.5) * 0.7;
      trazo = {
        estela: new Estela(), x: 0, y: 0,
        rumbo: s < 0.5 ? -elevacion : Math.PI + elevacion,
        giro: (s * 29) % 1 < 0.5 ? 1 : -1,
        semilla: (s * 13) % 1, forma: 0, color: '', radio: 0, viva: true
      };
      this.trazos.set(voz.clave, trazo);
    }

    // Se avanza en un lienzo de radio 1, para que la elipse del recorrido llene cualquier formato
    const rx = ancho / 2;
    const ry = alto / 2;
    const lejania = Math.hypot(trazo.x / rx, trazo.y / ry);
    const radial = lejania > 0.08 ? Math.atan2(trazo.y / ry, trazo.x / rx) : trazo.rumbo;
    // Cerca del borde el trazo se curva hasta rodear el centro, sin salirse
    const borde = Math.max(0, Math.min(1, (lejania - 0.45) / 0.45));
    const onda = Math.sin(edad * 1.5 + s * 20) * 0.45 + Math.sin(edad * 0.7 + s * 50) * 0.3;
    const angulo = radial + trazo.giro * borde * 1.9 + onda * Math.min(1, edad) * (1 - borde * 0.6);
    const dx = Math.cos(angulo) * rx;
    const dy = Math.sin(angulo) * ry;
    const largo = Math.hypot(dx, dy);

    // Sale con impulso para que también las notas cortas se separen del centro
    const rapidez = (ancho + alto) * 0.09 * (1 + 2 * Math.exp(-edad * 3)) * (calma ? 0.35 : 1);
    const paso = rapidez * Math.min(m.dt, 0.05);

    trazo.viva = true;
    trazo.forma = forma ?? 0.3;
    trazo.color = elegirColor(m.paleta, color, voz.nota);
    const grosor = (3 + 27 * (tamano ?? 0.5) ** 1.3) * escala;
    trazo.radio = grosor * 0.8 + 5 * escala;
    trazo.estela.vida = vidaHuella(m.huella, persistencia);

    if (trazo.estela.vacia) trazo.estela.anadir(0, 0, t, grosor, trazo.color);
    trazo.x += (dx / largo) * paso;
    trazo.y += (dy / largo) * paso;

    // Un timbre áspero hace temblar el pulso, de lado a lado del avance
    const aspereza = Math.max(0, trazo.forma - 0.5) ** 1.3 * 40 * escala * (calma ? 0.4 : 1);
    const temblor = (Math.sin(edad * 31 + s * 9) + Math.sin(edad * 53)) * 0.5 * aspereza * Math.min(1, edad * 4);
    trazo.estela.anadir(
      trazo.x - (dy / largo) * temblor, trazo.y + (dx / largo) * temblor, t, grosor, trazo.color
    );
  }
}
