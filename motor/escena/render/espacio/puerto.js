// Lo que se contrata en el puerto y lo de las pistas (herramientas/arte/puerto.py): qué modelo lleva cada cosa y cómo se mueve. Sin WebGL.
import { giroDe, porGiro } from '../glb.js';
import { MODELO } from '../modelos.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], gira = (l, eje, a) => { l.r = porGiro(l.r, giroDe(eje, a)); }, talla = (l, k) => { l.s = l.s.map((v) => v * k); }, NADA = 0.001;
const simple = (modelo, hasta, retoque = null, escala = 1) => ({ modelo, escala: (c) => escala * (c.escala || 1), hasta: (c) => hasta * escala * (c.escala || 1), ...(retoque ? { retoque } : {}) });
/** Lo que en la colonia descansa en el suelo, llevado al espacio: su centro queda donde está el cuerpo. */
const alCentro = (modelo, alto, escala, retoque = null) => simple(modelo, alto * 0.6, (n, l, c, t) => { l.t = [l.t[0], l.t[1] - alto / 2, l.t[2]]; retoque?.(n, l, c, t); }, escala);
/** Las estaciones del corredor: lo que gira, lo que late y lo que se balancea. */
const estacion = (modelo, vuelta = 0.3) => simple(modelo, 1.6, (n, l, c, t) => { if (n.startsWith('gira')) gira(l, Y, t * vuelta); else if (n.startsWith('pala')) gira(l, Z, t * vuelta); else if (n.startsWith('badajo')) gira(l, X, 0.4 * Math.sin(t * 2.1)); else if (n.startsWith('luz')) talla(l, 0.92 + 0.12 * Math.sin(t * 7)); });
/** Los rincones del vuelo libre: lo que gira corre más y las luces crecen mientras hacen lo suyo (`c.vivo`). */
const rincon = (modelo, vuelta = 0.3) => simple(modelo, 1.4, (n, l, c, t) => { const v = c.vivo || 0; if (n.startsWith('gira')) gira(l, Y, t * vuelta + (v ? 2.6 * (c.anda || 0) : 0)); else if (n.startsWith('pala')) gira(l, Z, t * vuelta + (v ? 2.6 * (c.anda || 0) : 0)); else if (n.startsWith('mece')) gira(l, X, (0.03 + 0.07 * v) * Math.sin(t * (1.1 + 3 * v))); else if (n.startsWith('luz')) talla(l, 1 + 0.03 * v * Math.sin(t * 9)); });
/** `c`: el cuerpo que da servicio.js o carreras.js; `t`: los segundos del dibujo. */
export const FORMAS_PUERTO = Object.freeze({
  remolcador_guardia: simple(MODELO.REMOLCADOR_GUARDIA, 1.1, (n, l, c, t) => { if (n.startsWith('gancho')) { gira(l, Y, 0.35 * Math.sin(t * 0.5)); gira(l, X, c.trabaja > 0 ? 0.35 + 0.12 * Math.sin(t * 11) : 0); } else if (n.startsWith('faro')) gira(l, Y, 0.9 * Math.sin(t * 0.8)); }, 0.9),
  aro_carril: simple(MODELO.ARO_CARRIL, 1.5, (n, l, c, t) => { if (n.startsWith('luz')) { talla(l, c.listo || c.brilla > 0 ? 1 + 0.05 * (c.brilla || 0) : NADA); gira(l, Z, t * (0.3 + 3 * (c.brilla || 0))); } }),
  foco_ruta: simple(MODELO.FOCO_RUTA, 0.7, (n, l, c) => { if (n.startsWith('lente') && c.gastado) talla(l, 0.55); }, 0.9),
  puerta_estelar: simple(MODELO.PUERTA_ESTELAR, 2.1, (n, l, c, t) => { if (n.startsWith('astro_')) gira(l, Z, (n[6] === '0' ? 0.5 : -0.8) * t); }),
  grua_ruta: simple(MODELO.GRUA_RUTA, 1.7, (n, l, c, t) => { if (n.startsWith('garra')) { gira(l, X, 0.2 * Math.sin(t * 1.4)); talla(l, c.coge ? NADA : 1); } }),
  cisterna_niebla: simple(MODELO.CISTERNA_NIEBLA, 1, (n, l, c, t) => { if (n.startsWith('boca')) { gira(l, Z, t * (c.suelta ? 2.6 : 0.15)); if (c.suelta) talla(l, 1.12); } }, 0.8),
  cocina_movil: simple(MODELO.COCINA_MOVIL, 1.2, (n, l, c, t) => { if (n.startsWith('toldo')) gira(l, X, -0.9 * (1 - Math.min(1, 0.35 + (c.abierta || 0))) + 0.02 * Math.sin(t * 1.7)); }),
  patrulla_fer: simple(MODELO.PATRULLA_FER, 1, (n, l, c, t) => { if (n.startsWith('sirena')) gira(l, Y, Math.floor(t * 3) % 2 ? Math.PI : 0); }, 0.62),
  puerta_circuito: simple(MODELO.PUERTA_CIRCUITO, 1.9, (n, l, c, t) => { if (n.startsWith('paso')) talla(l, c.toca ? 1 + 0.03 * Math.sin(t * 6) : NADA); }),
  arco_hielo: simple(MODELO.ARCO_HIELO, 2.7, (n, l, c) => { if (n.startsWith('luz')) talla(l, c.toca ? 1 : NADA); }),
  nave_rival: simple(MODELO.NAVE_RIVAL, 1.2, (n, l, c, t) => { if (n.startsWith('vela_')) gira(l, Z, (n[5] === '0' ? -1 : 1) * (0.08 + 0.35 * (1 - Math.min(1, c.empuja || 0)) + 0.03 * Math.sin(t * 3))); }, 0.62),
  carguero_civil: simple(MODELO.CARGUERO_CIVIL, 1.2, null, 0.9), mastil_vela: simple(MODELO.MASTIL_VELA, 3.2), cuna_muelle: simple(MODELO.CUNA_MUELLE, 1.8), quilla_vieja: simple(MODELO.QUILLA_VIEJA, 6.3),
  carguero_luces: simple(MODELO.CARGUERO_LUCES, 1.6, (n, l, c, t) => { if (n.startsWith('farol')) gira(l, Z, 0.22 * Math.sin(t * 0.8)); }, 2.4),
  banderola_duelo: simple(MODELO.BANDEROLA_DUELO, 0.9, (n, l, c, t) => { if (n.startsWith('tela')) gira(l, Y, t * 1.1); }),
  // El corredor: sus doce estaciones, la capital y lo que en tierra ya existía y allí flota.
  corredor_nevera: estacion(MODELO.CORREDOR_NEVERA, 2.2), corredor_salero: estacion(MODELO.CORREDOR_SALERO, 0.25), corredor_oido: estacion(MODELO.CORREDOR_OIDO, -0.4), corredor_campanario: estacion(MODELO.CORREDOR_CAMPANARIO), corredor_acena: estacion(MODELO.CORREDOR_ACENA, 0.35), corredor_central: estacion(MODELO.CORREDOR_CENTRAL), corredor_reloj: estacion(MODELO.CORREDOR_RELOJ),
  corredor_portal: estacion(MODELO.CORREDOR_PORTAL, 1.1), corredor_aguja: estacion(MODELO.CORREDOR_AGUJA, -0.7), corredor_rompeolas: estacion(MODELO.CORREDOR_ROMPEOLAS), corredor_biblioteca: estacion(MODELO.CORREDOR_BIBLIOTECA, 0.12), corredor_corona: estacion(MODELO.CORREDOR_CORONA, 0.5), corredor_capital: simple(MODELO.CORREDOR_CAPITAL, 2.2, (n, l, c, t) => { if (n.startsWith('gira')) gira(l, Y, t * 1.6); }),
  hangar_libre: simple(MODELO.HANGAR_LIBRE, 1.5), rincon_invernadero: rincon(MODELO.RINCON_INVERNADERO), rincon_valla: rincon(MODELO.RINCON_VALLA), rincon_piano: rincon(MODELO.RINCON_PIANO), rincon_reloj_sol: rincon(MODELO.RINCON_RELOJ_SOL, 0.25), rincon_banco: rincon(MODELO.RINCON_BANCO), rincon_globo: rincon(MODELO.RINCON_GLOBO), rincon_buzon: rincon(MODELO.RINCON_BUZON, 0.5), rincon_ballena: rincon(MODELO.RINCON_BALLENA), rincon_molino: rincon(MODELO.RINCON_MOLINO, 0.7), rincon_tiovivo: rincon(MODELO.RINCON_TIOVIVO, 0.45), rincon_telescopio: rincon(MODELO.RINCON_TELESCOPIO), rincon_vagon: rincon(MODELO.RINCON_VAGON), rincon_bola_nieve: rincon(MODELO.RINCON_BOLA_NIEVE, 0.35),
  torre_frio: alCentro(MODELO.TORRE_FRIO, 2.23, 0.6), cajas: alCentro(MODELO.CAJAS, 0.97, 0.75), antena: alCentro(MODELO.ANTENA, 2.3, 0.6), boya: alCentro(MODELO.BOYA, 3.28, 0.4), silo: alCentro(MODELO.SILO, 1.9, 0.7), taller: alCentro(MODELO.TALLER, 3.18, 0.5), crisol: alCentro(MODELO.CRISOL, 0.93, 1.2), mata: alCentro(MODELO.MATA, 0.54, 1.1), farola: alCentro(MODELO.FAROLA, 2.5, 0.6), marcador_circuito: alCentro(MODELO.MARCADOR_CIRCUITO, 2.96, 0.42), archivo_barrio: alCentro(MODELO.ARCHIVO_BARRIO, 2.9, 0.42), embajada: alCentro(MODELO.EMBAJADA, 3.11, 0.6),
  espejo: simple(MODELO.ESPEJO, 1.2, null, 0.6), barca: simple(MODELO.BARCA, 1.2, null, 0.75), obrero: simple(MODELO.OBRERO, 0.5), dron: simple(MODELO.DRON, 0.35, null, 1.3), enviado: simple(MODELO.ENVIADO, 0.8), llave_telar: simple(MODELO.LLAVE_TELAR, 0.8, null, 0.5), maleta: simple(MODELO.MALETA, 0.8, null, 0.5), bomba_brasa: simple(MODELO.BOMBA_BRASA, 0.9, null, 0.5),
});
