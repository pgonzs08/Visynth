<script lang="ts">
  import { limitar } from '../core/patch';

  interface Props {
    valor: number;
    rango: readonly [number, number];
    etiqueta: string;
    decimales?: number;
    unidad?: string;
    ancho?: string;
    centrado?: boolean;
    onCambio: (v: number) => void;
  }
  let { valor, rango, etiqueta, decimales = 2, unidad = '', ancho = '64px', centrado = false, onCambio }: Props = $props();

  let editando = $state(false);
  let texto = $state('');
  const mostrado = $derived(valor.toFixed(decimales) + (unidad ? ` ${unidad}` : ''));

  function confirmar() {
    if (!editando) return;
    editando = false;
    const v = parseFloat(texto.replace(',', '.'));
    if (Number.isFinite(v)) onCambio(limitar(v, rango));
  }

  function teclear(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
    if (e.key === 'Enter') e.currentTarget.blur();
    else if (e.key === 'Escape') {
      editando = false;
      e.currentTarget.blur();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const paso = (e.shiftKey ? 10 : 1) * 10 ** -decimales * (e.key === 'ArrowUp' ? 1 : -1);
      onCambio(limitar(valor + paso, rango));
      texto = valor.toFixed(decimales);
    }
  }
</script>

<input
  class="campo" type="text" inputmode="decimal" aria-label={etiqueta}
  style:width={ancho} style:text-align={centrado ? 'center' : null}
  value={editando ? texto : mostrado}
  onfocus={(e) => { texto = valor.toFixed(decimales); editando = true; const el = e.currentTarget; requestAnimationFrame(() => el.select()); }}
  oninput={(e) => { texto = e.currentTarget.value; }}
  onblur={confirmar}
  onkeydown={teclear}
/>
