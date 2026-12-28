// SoundEngine: el sintetizador de Chispagame con los sonidos de este juego. Arranca con el primer gesto, como exige el navegador.
import { crearMezclador } from '../motor/escena/audio/mezclador.js';
const CADA = { MONEDA: 0.05, COMIDA: 0.06, PAGO: 0.045, FLECHA: 0.07, CHISPAZO: 0.09, TOQUE: 0.06, MURO: 0.12, PLOP: 0.06, MARTILLO: 0.12, PASO: 0.15, GOLPE_CASCO: 0.2 };
export function crearSonido() {
  let mezcla = null, mudo = false, nivel = { musica: 0.55, efectos: 1 }, musica = ['TALLER', 0.4]; const ultimo = {};
  try { mudo = localStorage.getItem('refugio-mudo') === '1'; } catch { /* sin memoria no pasa nada */ }
  const seguro = (f) => { try { const r = f(); r?.catch?.(() => {}); } catch { /* sin sonido se juega igual */ } };
  return {
    mudo: () => mudo, /** De 0 a 1 cada uno. */ volumen(musica, efectos) { nivel = { musica: musica * 0.55, efectos }; if (mezcla) seguro(() => { mezcla.fijarNivel('musica', nivel.musica); mezcla.fijarNivel('efectos', nivel.efectos); }); },
    despertar() { if (!mezcla) seguro(() => { mezcla = crearMezclador(); mezcla.silenciar(mudo); mezcla.fijarNivel('musica', nivel.musica); mezcla.fijarNivel('efectos', nivel.efectos); mezcla.sintesis.fijarMusica(...musica); }); else if (mezcla.ctx.state === 'suspended') seguro(() => mezcla.reanudar()); },
    alternar() { mudo = !mudo; try { localStorage.setItem('refugio-mudo', mudo ? '1' : '0'); } catch { /* igual */ } if (mezcla) mezcla.silenciar(mudo); return mudo; },
    efecto(nombre, k = 1) { if (!mezcla || mudo || k < 0.06) return; const t = mezcla.ctx.currentTime; if (t - (ultimo[nombre] ?? -9) < (CADA[nombre] || 0)) return; ultimo[nombre] = t; seguro(() => mezcla.sintesis.efecto(nombre, null, k)); },
    musica(tema, energia) { if (musica[0] === tema && musica[1] === energia) return; musica = [tema, energia]; if (mezcla) seguro(() => mezcla.sintesis.fijarMusica(tema, energia)); },
    dormir(si) { if (mezcla) seguro(() => (si ? mezcla.ctx.suspend() : mezcla.ctx.resume())); },
  };
}
