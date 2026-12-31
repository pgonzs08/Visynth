import { nombreNotaMIDI } from './config.js';

// Distribución de una octava + Do agudo (8 teclas blancas y 5 negras)
const TECLAS_BLANCAS = [0, 2, 4, 5, 7, 9, 11, 12];
const TECLAS_NEGRAS = [
  { offset: 1,  pos: 1 }, // C#
  { offset: 3,  pos: 2 }, // D#
  { offset: 6,  pos: 4 }, // F#
  { offset: 8,  pos: 5 }, // G#
  { offset: 10, pos: 6 }  // A#
];

export class TouchKeyboard {
  constructor({ contenedorId, onNoteOn, onNoteOff }) {
    this.contenedor = document.getElementById(contenedorId);
    this.onNoteOn = onNoteOn;
    this.onNoteOff = onNoteOff;

    this.octavaBase = 4; // Empieza en C4 (MIDI 60)
    this.punterosActivos = new Map(); // pointerId -> notaMidi | null
    this.conteoNotas = new Map();     // notaMidi -> número de dedos pulsándola
    this.elementosTecla = new Map();  // notaMidi -> HTMLElement

    this.elOctava = null;
    this.elPiano = null;
  }

  init() {
    this.contenedor.innerHTML = `
      <div class="kb-header">
        <span class="section-title" style="margin: 0;">Teclado táctil</span>
        <div class="octava-controls">
          <button type="button" class="btn-oct" data-dir="-1">− Oct</button>
          <span class="octava-label">C4–C5</span>
          <button type="button" class="btn-oct" data-dir="1">+ Oct</button>
        </div>
      </div>
      <div class="piano-keys"></div>
    `;

    this.elOctava = this.contenedor.querySelector('.octava-label');
    this.elPiano = this.contenedor.querySelector('.piano-keys');

    this.contenedor.querySelectorAll('.btn-oct').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = Number(btn.dataset.dir);
        this.cambiarOctava(dir);
      });
    });

    this._renderTeclas();
    this._enlazarEventos();
  }

  cambiarOctava(delta) {
    const nueva = Math.max(1, Math.min(6, this.octavaBase + delta));
    if (nueva === this.octavaBase) return;

    this.soltarTodas();
    this.octavaBase = nueva;
    this._renderTeclas();
  }

  soltarTodas() {
    for (const [nota, conteo] of this.conteoNotas.entries()) {
      if (conteo > 0) this.onNoteOff(nota);
    }
    this.punterosActivos.clear();
    this.conteoNotas.clear();
    this.elementosTecla.forEach((el) => el.classList.remove('activa'));
  }

  _renderTeclas() {
    const notaBase = (this.octavaBase + 1) * 12; // C4 = 60
    this.elOctava.textContent = `C${this.octavaBase}–C${this.octavaBase + 1}`;
    this.elPiano.innerHTML = '';
    this.elementosTecla.clear();

    // Teclas blancas
    for (const offset of TECLAS_BLANCAS) {
      const nota = notaBase + offset;
      const tecla = document.createElement('div');
      tecla.className = 'tecla blanca';
      tecla.dataset.nota = nota;
      tecla.innerHTML = `<span>${nombreNotaMIDI(nota)}</span>`;
      this.elPiano.appendChild(tecla);
      this.elementosTecla.set(nota, tecla);
    }

    // Teclas negras posicionadas entre las blancas
    for (const { offset, pos } of TECLAS_NEGRAS) {
      const nota = notaBase + offset;
      const tecla = document.createElement('div');
      tecla.className = 'tecla negra';
      tecla.dataset.nota = nota;
      tecla.style.left = `${(pos / TECLAS_BLANCAS.length) * 100}%`;
      this.elPiano.appendChild(tecla);
      this.elementosTecla.set(nota, tecla);
    }
  }

  _enlazarEventos() {
    this.elPiano.addEventListener('pointerdown', (e) => {
      const tecla = e.target.closest('.tecla');
      if (!tecla) return;

      e.preventDefault();
      const nota = Number(tecla.dataset.nota);
      this.punterosActivos.set(e.pointerId, nota);
      this._activarNota(nota);
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.punterosActivos.has(e.pointerId)) return;

      const el = document.elementFromPoint(e.clientX, e.clientY);
      const tecla = el ? el.closest('.tecla') : null;
      const nuevaNota = tecla && this.elPiano.contains(tecla) ? Number(tecla.dataset.nota) : null;
      const notaAnterior = this.punterosActivos.get(e.pointerId);

      if (nuevaNota !== notaAnterior) {
        if (notaAnterior !== null) this._desactivarNota(notaAnterior);
        this.punterosActivos.set(e.pointerId, nuevaNota);
        if (nuevaNota !== null) this._activarNota(nuevaNota);
      }
    });

    const finalizarPuntero = (e) => {
      if (!this.punterosActivos.has(e.pointerId)) return;
      const nota = this.punterosActivos.get(e.pointerId);
      this.punterosActivos.delete(e.pointerId);
      if (nota !== null) this._desactivarNota(nota);
    };

    window.addEventListener('pointerup', finalizarPuntero);
    window.addEventListener('pointercancel', finalizarPuntero);
  }

  _activarNota(nota) {
    const actual = this.conteoNotas.get(nota) || 0;
    this.conteoNotas.set(nota, actual + 1);

    if (actual === 0) {
      const el = this.elementosTecla.get(nota);
      if (el) el.classList.add('activa');
      this.onNoteOn(nota);
    }
  }

  _desactivarNota(nota) {
    const actual = this.conteoNotas.get(nota) || 0;
    if (actual <= 1) {
      this.conteoNotas.delete(nota);
      const el = this.elementosTecla.get(nota);
      if (el) el.classList.remove('activa');
      this.onNoteOff(nota);
    } else {
      this.conteoNotas.set(nota, actual - 1);
    }
  }
}