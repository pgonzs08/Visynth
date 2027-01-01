import bookmark from '@material-symbols/svg-400/outlined/bookmark_add.svg?raw';
import izquierda from '@material-symbols/svg-400/outlined/chevron_left.svg?raw';
import derecha from '@material-symbols/svg-400/outlined/chevron_right.svg?raw';
import cerrar from '@material-symbols/svg-400/outlined/close.svg?raw';
import borrar from '@material-symbols/svg-400/outlined/delete.svg?raw';
import error from '@material-symbols/svg-400/outlined/error.svg?raw';
import abrir from '@material-symbols/svg-400/outlined/folder_open.svg?raw';
import completa from '@material-symbols/svg-400/outlined/fullscreen.svg?raw';
import info from '@material-symbols/svg-400/outlined/info.svg?raw';
import teclado from '@material-symbols/svg-400/outlined/keyboard.svg?raw';
import abajo from '@material-symbols/svg-400/outlined/keyboard_arrow_down.svg?raw';
import ocultarTeclado from '@material-symbols/svg-400/outlined/keyboard_hide.svg?raw';
import nota from '@material-symbols/svg-400/outlined/music_note.svg?raw';
import paleta from '@material-symbols/svg-400/outlined/palette.svg?raw';
import pausa from '@material-symbols/svg-400/outlined/pause.svg?raw';
import camara from '@material-symbols/svg-400/outlined/photo_camera.svg?raw';
import piano from '@material-symbols/svg-400/outlined/piano.svg?raw';
import reproducir from '@material-symbols/svg-400/outlined/play_arrow.svg?raw';
import canciones from '@material-symbols/svg-400/outlined/queue_music.svg?raw';
import repetir from '@material-symbols/svg-400/outlined/repeat.svg?raw';
import cerrarPanel from '@material-symbols/svg-400/outlined/right_panel_close.svg?raw';
import abrirPanel from '@material-symbols/svg-400/outlined/right_panel_open.svg?raw';
import parar from '@material-symbols/svg-400/outlined/stop.svg?raw';
import tocar from '@material-symbols/svg-400/outlined/touch_app.svg?raw';
import ajustes from '@material-symbols/svg-400/outlined/tune.svg?raw';
import usb from '@material-symbols/svg-400/outlined/usb.svg?raw';
import silencio from '@material-symbols/svg-400/outlined/volume_off.svg?raw';
import volumen from '@material-symbols/svg-400/outlined/volume_up.svg?raw';
import sorpresa from '@material-symbols/svg-400/outlined/wand_stars.svg?raw';
import alerta from '@material-symbols/svg-400/outlined/warning.svg?raw';

export const ICONOS = {
  bookmark, izquierda, derecha, cerrar, borrar, error, abrir, completa, info, teclado, abajo,
  ocultarTeclado, nota, paleta, pausa, camara, piano, reproducir, canciones, repetir, cerrarPanel,
  abrirPanel, parar, tocar, ajustes, usb, silencio, volumen, sorpresa, alerta
};
export type NombreIcono = keyof typeof ICONOS;
