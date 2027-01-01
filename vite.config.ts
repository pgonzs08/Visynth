import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';

/** p5 pide al cargar las traducciones de sus mensajes de error a un servidor externo. No se usan. */
function p5SinPeticiones(): Plugin {
  const original = 'const localTranslation = ';
  let aplicado = false;
  return {
    name: 'p5-sin-peticiones',
    apply: 'build',
    transform(code, id) {
      if (!/node_modules\/p5\/dist\/fes-/.test(id) || !code.includes(original)) return null;
      aplicado = true;
      return { code: code.replace(original, `${original}'{}'; const _sinUso = `), map: null };
    },
    buildEnd() {
      if (!aplicado) this.warn('p5 ha cambiado: revisa si vuelve a pedir traducciones a jsdelivr');
    }
  };
}

// Rutas relativas: el build funciona también dentro de un subdirectorio (p. ej. GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [svelte(), p5SinPeticiones()],
  // Como la versión minificada de p5: sin comprobar argumentos en cada llamada
  define: { IS_MINIFIED: 'true' },
  // p5 va aparte y se carga después de la interfaz; ocupa cerca de 1 MB
  build: { chunkSizeWarningLimit: 1200 }
});
