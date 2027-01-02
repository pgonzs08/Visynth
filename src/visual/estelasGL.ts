/**
 * Dibuja todas las estelas de un fotograma en una sola orden a la tarjeta gráfica.
 * El lienzo 2D rasteriza cada tramo por separado, y en los pasajes densos son miles.
 * Las medidas están en píxeles reales del lienzo.
 */

const VERTICES = `#version 300 es
uniform vec2 medidas;
in vec2 pos; in vec2 lejos; in float radio; in vec4 tinte;
out vec2 vLejos; flat out float vRadio; flat out vec4 vTinte;
void main() {
  gl_Position = vec4(pos.x / medidas.x * 2.0 - 1.0, 1.0 - pos.y / medidas.y * 2.0, 0.0, 1.0);
  vLejos = lejos; vRadio = radio; vTinte = tinte;
}`;

// El borde se suaviza según la distancia al eje, igual en las cintas que en los remates redondos
const FRAGMENTOS = `#version 300 es
precision highp float;
in vec2 vLejos; flat in float vRadio; flat in vec4 vTinte;
out vec4 color;
void main() {
  color = vTinte * clamp(vRadio + 0.5 - length(vLejos), 0.0, 1.0);
}`;

/** x, y, distancia al eje (2), radio y color empaquetado */
const CAMPOS = 6;
/** Error máximo, en píxeles, al convertir una curva en rectas */
const TOLERANCIA = 0.2;

const tintes = new Map<string, number>();
/** De «rgb(r,g,b)» a un entero con un byte por canal */
function empaquetar(color: string): number {
  let v = tintes.get(color);
  if (v === undefined) {
    const [r, g, b] = color.match(/\d+/g)!.map(Number);
    tintes.set(color, (v = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0));
  }
  return v;
}

export class EstelasGL {
  private readonly lienzo = document.createElement('canvas');
  private readonly gl: WebGL2RenderingContext;
  private readonly medidas: WebGLUniformLocation | null;

  private vertices = new Float32Array(CAMPOS * 65536);
  private enteros = new Uint32Array(this.vertices.buffer);
  private indices = new Uint32Array(65536 * 2);
  private nv = 0;
  private ni = 0;

  // Tramo en curso, ya convertido en rectas: x, y y normal de cada punto
  private camino: number[] = [];
  private x = 0;
  private y = 0;

  /** Lanza un error si el equipo no tiene WebGL 2 acelerado */
  constructor() {
    const gl = this.lienzo.getContext('webgl2', {
      alpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true
    });
    if (!gl) throw new Error('Sin WebGL 2');
    this.gl = gl;

    const programa = gl.createProgram()!;
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, FRAGMENTOS]] as const) {
      const sombreador = gl.createShader(tipo)!;
      gl.shaderSource(sombreador, codigo);
      gl.compileShader(sombreador);
      gl.attachShader(programa, sombreador);
    }
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(programa) ?? 'WebGL no disponible');
    }
    gl.useProgram(programa);
    this.medidas = gl.getUniformLocation(programa, 'medidas');

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    const campo = (nombre: string, n: number, tipo: number, desde: number) => {
      const i = gl.getAttribLocation(programa, nombre);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, tipo, tipo === gl.UNSIGNED_BYTE, CAMPOS * 4, desde * 4);
    };
    campo('pos', 2, gl.FLOAT, 0);
    campo('lejos', 2, gl.FLOAT, 2);
    campo('radio', 1, gl.FLOAT, 4);
    campo('tinte', 4, gl.UNSIGNED_BYTE, 5);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // colores premultiplicados
  }

  get perdido(): boolean {
    return this.gl.isContextLost();
  }

  empezar(x: number, y: number): void {
    this.camino.length = 0;
    this.x = x;
    this.y = y;
  }

  recta(x: number, y: number): void {
    const dx = x - this.x;
    const dy = y - this.y;
    const largo = Math.hypot(dx, dy);
    if (largo > 1e-3) {
      const nx = -dy / largo;
      const ny = dx / largo;
      this.camino.push(this.x, this.y, nx, ny, x, y, nx, ny);
    }
    this.x = x;
    this.y = y;
  }

  curva(cx: number, cy: number, x: number, y: number, radio: number): void {
    const { camino, x: x0, y: y0 } = this;
    const ax = cx - x0, ay = cy - y0;
    const bx = x - cx, by = y - cy;
    const cruz = ax * by - ay * bx;
    const punto = ax * bx + ay * by;
    const giro = Math.abs(Math.atan2(cruz, punto));
    // Recta, o con el control sobre un extremo: no hay tangente que seguir
    if (giro < 1e-3 || Math.hypot(ax, ay) < 1e-3 || Math.hypot(bx, by) < 1e-3) return this.recta(x, y);

    // Basta con que tanto el eje como el borde exterior se separen menos que la tolerancia
    const flecha = Math.hypot(ax - bx, ay - by) / 4;
    const n = Math.min(24, Math.ceil(Math.max(
      Math.sqrt(flecha / TOLERANCIA), giro * Math.sqrt(radio / (8 * TOLERANCIA))
    )));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const v = 1 - u;
      const tx = v * ax + u * bx;
      const ty = v * ay + u * by;
      const largo = Math.hypot(tx, ty) || 1;
      camino.push(
        v * v * x0 + 2 * u * v * cx + u * u * x, v * v * y0 + 2 * u * v * cy + u * u * y,
        -ty / largo, tx / largo
      );
    }
    this.x = x;
    this.y = y;
  }

  /** Pinta el tramo. `guiones` alterna largos pintados y vacíos, como setLineDash. */
  trazar(radio: number, color: string, guiones: number[] | null, desfase: number): void {
    const { camino } = this;
    if (!camino.length) return;
    const tinte = empaquetar(color);
    if (guiones) return this.trazarGuiones(radio, tinte, guiones, desfase);

    this.reservar(camino.length / 2 + 8, camino.length * 1.5 + 12);
    this.disco(camino[0], camino[1], radio, tinte);
    for (let i = 0; i < camino.length; i += 4) {
      if (i > 0) this.codo(i, radio, tinte);
      this.seccion(camino[i], camino[i + 1], camino[i + 2], camino[i + 3], radio, tinte, i > 0);
    }
    const f = camino.length - 4;
    this.disco(camino[f], camino[f + 1], radio, tinte);
  }

  private trazarGuiones(radio: number, tinte: number, guiones: number[], desfase: number): void {
    const { camino } = this;
    const ciclo = guiones.reduce((a, b) => a + b, 0);
    let k = 0;
    let resto = desfase % ciclo;
    while (resto >= guiones[k]) {
      resto -= guiones[k];
      k = (k + 1) % guiones.length;
    }
    let queda = guiones[k] - resto;
    let pintando = k % 2 === 0;
    let unir = false;
    this.reservar(8, 12);
    if (pintando) this.disco(camino[0], camino[1], radio, tinte);

    for (let i = 4; i < camino.length; i += 4) {
      const x0 = camino[i - 4], y0 = camino[i - 3];
      const dx = camino[i] - x0, dy = camino[i + 1] - y0;
      const largo = Math.hypot(dx, dy);
      if (largo < 1e-6) continue;
      const nx = -dy / largo, ny = dx / largo;
      let hecho = 0;
      while (hecho < largo) {
        const paso = Math.min(queda, largo - hecho);
        this.reservar(12, 18);
        if (pintando) {
          // En los giros, un disco tapa la cuña que dejan dos rectas seguidas
          if (unir) this.disco(x0 + (dx * hecho) / largo, y0 + (dy * hecho) / largo, radio, tinte);
          this.seccion(x0 + (dx * hecho) / largo, y0 + (dy * hecho) / largo, nx, ny, radio, tinte, false);
          this.seccion(x0 + (dx * (hecho + paso)) / largo, y0 + (dy * (hecho + paso)) / largo, nx, ny, radio, tinte, true);
        }
        hecho += paso;
        queda -= paso;
        unir = pintando;
        if (queda <= 1e-6) {
          // Remate del guion que acaba o arranque del que empieza: cae en el mismo punto
          this.disco(x0 + (dx * hecho) / largo, y0 + (dy * hecho) / largo, radio, tinte);
          k = (k + 1) % guiones.length;
          queda = guiones[k];
          pintando = !pintando;
          unir = false;
        }
      }
    }
    if (pintando) {
      this.reservar(4, 6);
      this.disco(camino[camino.length - 4], camino[camino.length - 3], radio, tinte);
    }
  }

  /** Vuelca lo acumulado sobre el lienzo 2D */
  volcar(ctx: CanvasRenderingContext2D): void {
    if (!this.ni) return;
    const { gl, lienzo } = this;
    const { width, height } = ctx.canvas;
    if (lienzo.width !== width || lienzo.height !== height) {
      lienzo.width = width;
      lienzo.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(this.medidas, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, this.vertices.subarray(0, this.nv * CAMPOS), gl.STREAM_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.indices.subarray(0, this.ni), gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, this.ni, gl.UNSIGNED_INT, 0);
    this.nv = this.ni = 0;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lienzo, 0, 0);
    ctx.restore();
  }

  /** Donde la dirección salta de golpe, redondea la esquina */
  private codo(i: number, radio: number, tinte: number): void {
    const { camino } = this;
    const coseno = camino[i - 2] * camino[i + 2] + camino[i - 1] * camino[i + 3];
    if (coseno > 0.95) return;
    this.reservar(4 + camino.length / 2, 6 + camino.length * 1.5);
    const previo = this.nv;
    this.disco(camino[i], camino[i + 1], radio, tinte);
    // La cinta se une con los dos últimos vértices: se repiten detrás del disco
    this.vertices.copyWithin(this.nv * CAMPOS, (previo - 2) * CAMPOS, previo * CAMPOS);
    this.nv += 2;
  }

  private seccion(x: number, y: number, nx: number, ny: number, radio: number, tinte: number, unir: boolean): void {
    const h = radio + 1; // el píxel de más aloja el borde suavizado
    const b = this.nv;
    this.vertice(x + nx * h, y + ny * h, h, 0, radio, tinte);
    this.vertice(x - nx * h, y - ny * h, -h, 0, radio, tinte);
    if (unir) this.triangulos(b - 2, b - 1, b, b + 1);
  }

  private disco(x: number, y: number, radio: number, tinte: number): void {
    const h = radio + 1;
    const b = this.nv;
    this.vertice(x - h, y - h, -h, -h, radio, tinte);
    this.vertice(x + h, y - h, h, -h, radio, tinte);
    this.vertice(x - h, y + h, -h, h, radio, tinte);
    this.vertice(x + h, y + h, h, h, radio, tinte);
    this.triangulos(b, b + 1, b + 2, b + 3);
  }

  private triangulos(a: number, b: number, c: number, d: number): void {
    const { indices } = this;
    let i = this.ni;
    indices[i++] = a; indices[i++] = b; indices[i++] = c;
    indices[i++] = c; indices[i++] = b; indices[i++] = d;
    this.ni = i;
  }

  private vertice(x: number, y: number, u: number, v: number, radio: number, tinte: number): void {
    const i = this.nv++ * CAMPOS;
    const { vertices } = this;
    vertices[i] = x;
    vertices[i + 1] = y;
    vertices[i + 2] = u;
    vertices[i + 3] = v;
    vertices[i + 4] = radio;
    this.enteros[i + 5] = tinte;
  }

  private reservar(vertices: number, indices: number): void {
    if ((this.nv + vertices) * CAMPOS > this.vertices.length) {
      const mayor = new Float32Array(Math.max(this.vertices.length * 2, (this.nv + vertices) * CAMPOS));
      mayor.set(this.vertices);
      this.vertices = mayor;
      this.enteros = new Uint32Array(mayor.buffer);
    }
    if (this.ni + indices > this.indices.length) {
      const mayor = new Uint32Array(Math.max(this.indices.length * 2, this.ni + indices));
      mayor.set(this.indices);
      this.indices = mayor;
    }
  }
}
