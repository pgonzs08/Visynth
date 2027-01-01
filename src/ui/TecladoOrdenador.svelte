<script lang="ts" module>
  // Posiciones físicas, no letras: el dibujo de la mano vale en cualquier idioma de teclado
  const BLANCAS = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU'];
  const NEGRAS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash'];
  const OCTAVA_NEGRAS = [1, 3, 6, 8, 10];

  /** Semitono desde el Do más grave -> código de tecla */
  export const CODIGOS: string[] = [];
  let b = 0;
  let n = 0;
  for (let i = 0; i < 36; i++) CODIGOS.push(OCTAVA_NEGRAS.includes(i % 12) ? NEGRAS[n++] : BLANCAS[b++]);

  const POR_DEFECTO: Record<string, string> = { Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\' };

  /** Lo que hay impreso en las teclas de este usuario, si el navegador lo sabe */
  export async function rotulos(): Promise<string[]> {
    const teclado = (navigator as { keyboard?: { getLayoutMap?: () => Promise<Map<string, string>> } }).keyboard;
    const mapa = await teclado?.getLayoutMap?.().catch(() => undefined);
    return CODIGOS.map((c) => (mapa?.get(c) ?? POR_DEFECTO[c] ?? c.slice(-1)).toUpperCase());
  }
</script>

<script lang="ts">
  import { app } from '../estado.svelte';

  const pulsadas = new Map<string, number>(); // código físico -> nota

  function soltarTodo(): void {
    for (const nota of pulsadas.values()) app.soltar('teclado', nota);
    pulsadas.clear();
  }

  function bajar(e: KeyboardEvent): void {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const destino = e.target as Element;
    if (destino.matches?.('input:not([type=range], [type=checkbox]), select')) return;
    const i = CODIGOS.indexOf(e.code);
    if (i === -1 || pulsadas.has(e.code)) return;
    e.preventDefault();
    const nota = (app.octava + 1) * 12 + i;
    pulsadas.set(e.code, nota);
    app.tocar('teclado', nota);
  }

  function subir(e: KeyboardEvent): void {
    // macOS no avisa de las teclas que se sueltan con Cmd pulsado
    if (e.key === 'Meta') return soltarTodo();
    const nota = pulsadas.get(e.code);
    if (nota === undefined) return;
    pulsadas.delete(e.code);
    app.soltar('teclado', nota);
  }
</script>

<!-- Sin foco no llegan los avisos de soltar: se apaga todo -->
<svelte:window onkeydown={bajar} onkeyup={subir} onblur={soltarTodo} />
