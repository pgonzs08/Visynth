import { escalaDe, vidaHuella, type Escena, type Marco } from '../escena';
import { dibujarEstelas, Estela } from '../estela';
import { apagar, elegirColor } from '../paletas';

const VELOCIDAD_GIRO = 0.6;
/** Los armónicos más débiles no tienen brazo */
const MINIMO = 0.03;

/**
 * Cada nota es una cadena de brazos, uno por armónico, que giran según su frecuencia.
 * Todas nacen en el centro del lienzo y se despliegan desde ahí.
 */
export class OrbitaArmonica implements Escena {
  /** Guardan los puntos respecto al centro del lienzo */
  private estelas = new Map<number, Estela>();

  dibujar(m: Marco): void {
    const { ctx, t, ancho, alto } = m;
    const escala = escalaDe(m);
    // Alcance habitual de la cadena: los brazos casi nunca apuntan todos al mismo lado
    const alcance = Math.hypot(...m.armonicos.filter((peso) => peso >= MINIMO));
    // Órbitas algo ovaladas para aprovechar los lienzos alargados
    const rx = Math.min(ancho, alto * 1.45) * 0.47;
    const ry = Math.min(alto, ancho * 1.45) * 0.47;
    /** De unidades de órbita a píxeles; comprime lo que se aleja para que nada se salga */
    const situar = (x: number, y: number) => {
      const d = Math.hypot(x, y);
      const k = d > 0 ? Math.tanh(d) / d : 1;
      return { x: x * k * rx, y: y * k * ry };
    };
    const brazos: { x: number; y: number; color: string }[][] = [];

    for (const voz of m.voces) {
      const { forma, tamano, color, posicion, persistencia } = voz.visual;
      let estela = this.estelas.get(voz.clave);
      if (!estela) this.estelas.set(voz.clave, (estela = new Estela()));
      estela.vida = vidaHuella(m.huella, persistencia);

      // Las notas graves recorren órbitas amplias y las agudas, cerradas
      const altura = Math.max(0, Math.min(1, 0.5 + ((posicion ?? 0.45) - 0.45) * 2.2));
      const radio = (1.5 - 1.15 * altura) * (0.6 + 0.4 * (tamano ?? 0.5));
      const despliegue = 1 - Math.exp(-voz.edad * 2.5);
      const largo = alcance > 0 ? (radio * despliegue) / alcance : 0;
      const grosor = (1.5 + 8 * (tamano ?? 0.5)) * escala;
      let x = 0;
      let y = 0;
      const giro = voz.edad * VELOCIDAD_GIRO * (m.calma ? 0.35 : 1);
      const principal = elegirColor(m.paleta, color, voz.nota);
      const cadena = [{ x, y, color: principal }];

      m.armonicos.forEach((peso, i) => {
        if (peso < MINIMO) return;
        // Un timbre áspero abre la diferencia de giro entre armónicos
        const paso = Math.log2(voz.freqBase * (i + 1)) * (1 + (forma ?? 0.3) * i * 0.15);
        const angulo = voz.semilla * Math.PI * 2 + giro * paso;
        x += Math.cos(angulo) * peso * largo;
        y += Math.sin(angulo) * peso * largo;
        const { colores } = m.paleta;
        cadena.push({ ...situar(x, y), color: i === 0 ? principal : colores[(voz.nota + i) % colores.length] });
      });
      brazos.push(cadena);
      if (estela.vacia) estela.anadir(0, 0, t, grosor, principal);
      const punta = situar(x, y);
      estela.anadir(punta.x, punta.y, t, grosor, principal);
    }

    // El centro se calcula al dibujar: si cambia el tamaño del lienzo, las órbitas lo siguen
    ctx.save();
    ctx.translate(ancho / 2, alto / 2);
    for (const [clave, estela] of this.estelas) {
      estela.envejecer(t);
      if (estela.vacia) this.estelas.delete(clave);
    }
    dibujarEstelas(ctx, t, [...this.estelas.values()].map((estela) => ({ estela, fuerza: 0.8 })));

    ctx.lineCap = 'round';
    for (const cadena of brazos) {
      for (let i = 1; i < cadena.length; i++) {
        ctx.strokeStyle = ctx.fillStyle = apagar(cadena[i].color, 0.9);
        ctx.lineWidth = Math.max(1, (5 - i * 0.3) * escala);
        ctx.beginPath();
        ctx.moveTo(cadena[i - 1].x, cadena[i - 1].y);
        ctx.lineTo(cadena[i].x, cadena[i].y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cadena[i - 1].x, cadena[i - 1].y, 4 * escala, 0, Math.PI * 2);
        ctx.fill();
      }
      const punta = cadena[cadena.length - 1];
      ctx.fillStyle = '#EDE8DC';
      ctx.beginPath();
      ctx.arc(punta.x, punta.y, 4.5 * escala, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
