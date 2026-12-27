// Lo que vuela cada uno en el universo desconocido: vida, piezas, cañones y tamaño. Cada uno con lo suyo; ninguno es un caza con otro nombre.
// Cifras de diseño: se comparan con pilotos de prueba en pruebas/exploracion-robot.test.js.
const f = Object.freeze, arma = (dano, cada, rapidez, vida = 1) => f({ dano, cada, rapidez, vida });
export const QUIEN = f({
  depredador: f({ vida: 250, radio: 0.62, escala: 0.62, piezas: f({ MOTOR: 'MOTOR_PERSECUCION', PROPULSORES: 'PROPULSORES_AGILES' }), arma: arma(5, 0.4, 20), brio: 0.95 }),
  escurridizo: f({ vida: 210, radio: 0.5, escala: 0.6, piezas: f({ PROPULSORES: 'PROPULSORES_VECTORIALES', REACTOR: 'REACTOR_FRIO' }), arma: arma(4, 0.5, 18), brio: 1.02 }),
  contrabandista: f({ vida: 320, radio: 0.72, escala: 0.85, piezas: f({ MOTOR: 'MOTOR_CARGA' }), arma: arma(6, 0.6, 17), brio: 1 }),
  verdugo: f({ vida: 360, radio: 0.66, escala: 0.66, piezas: f({ MOTOR: 'MOTOR_FUSION', PROPULSORES: 'PROPULSORES_AGILES', REACTOR: 'REACTOR_FUSION' }), arma: arma(9, 0.14, 24), brio: 0.95 }),
  coleccionista: f({ vida: 420, radio: 0.8, escala: 0.8, piezas: f({ PROPULSORES: 'PROPULSORES_AGILES', BLINDAJE: 'BLINDAJE_PESADO', REACTOR: 'REACTOR_FRIO' }), arma: arma(7, 0.3, 19), brio: 0.95 }),
  buitre: f({ vida: 130, radio: 0.5, escala: 0.6, piezas: f({ PROPULSORES: 'PROPULSORES_AGILES' }), arma: arma(5, 0.34, 18), brio: 0.88 }),
  cazarrecompensas: f({ vida: 300, radio: 0.6, escala: 0.75, piezas: f({ MOTOR: 'MOTOR_PERSECUCION', PROPULSORES: 'PROPULSORES_AGILES', REACTOR: 'REACTOR_FRIO' }), arma: arma(8, 0.26, 22), brio: 0.97 }),
  furtivo: f({ vida: 110, radio: 0.46, escala: 0.6, piezas: f({}), arma: arma(6, 0.7, 24), brio: 0.85 }),
  velero: f({ vida: 150, radio: 0.62, escala: 0.62, piezas: f({ PROPULSORES: 'PROPULSORES_VECTORIALES' }), arma: arma(5, 0.2, 26, 0.8), brio: 0.9 }),
  yunque: f({ vida: 260, radio: 0.7, escala: 0.8, piezas: f({ MOTOR: 'MOTOR_CARGA', BLINDAJE: 'BLINDAJE_PESADO' }), arma: arma(12, 0.7, 15, 1.3), brio: 0.85 }),
  visitante_rojo: f({ vida: 180, radio: 0.6, escala: 0.8, piezas: f({ PROPULSORES: 'PROPULSORES_AGILES', REACTOR: 'REACTOR_FRIO' }), arma: arma(7, 0.4, 28, 0.8), brio: 0.95 }),
  zangano: f({ vida: 34, radio: 0.34, escala: 0.45, piezas: f({ PROPULSORES: 'PROPULSORES_AGILES' }), arma: arma(3, 0.55, 17), brio: 0.85 }),
  esquife: f({ vida: 160, radio: 0.5, escala: 0.6, piezas: f({ PROPULSORES: 'PROPULSORES_AGILES', REACTOR: 'REACTOR_FRIO' }), arma: arma(5, 0.3, 22), brio: 0.95 }),
  boya_puesto: f({ vida: 160, radio: 0.5, escala: 0.7, piezas: f({ PROPULSORES: 'PROPULSORES_AGILES', REACTOR: 'REACTOR_FRIO' }), arma: arma(5, 0.3, 22), brio: 0.95 }),
  gemelo_a: f({ vida: 380, radio: 1.3, escala: 1.4, piezas: f({ MOTOR: 'MOTOR_PERSECUCION', PROPULSORES: 'PROPULSORES_AGILES', REACTOR: 'REACTOR_FRIO' }), arma: arma(6, 0.24, 20), brio: 0.9 }),
  gemelo_b: f({ vida: 380, radio: 1.3, escala: 1.4, piezas: f({ PROPULSORES: 'PROPULSORES_VECTORIALES', REACTOR: 'REACTOR_FRIO' }), arma: arma(14, 0.9, 15, 1.4), brio: 0.85 }),
});
/** Los modelos que pueden salir con cada uno, para tenerlos listos antes de que se vean. Lo de la zona (parajes y piedra) va aparte. */
/** En qué viene quien vuela contigo: el rival que se te unió, en su propia nave; Keth, en la suya, ya sin cañones; quien se quedó sin nada, en un esquife. */
const NAVE_DE = f({ DEPREDADOR: 'depredador', ESCURRIDIZO: 'escurridizo', CONTRABANDISTA: 'contrabandista', VERDUGO: 'verdugo', COLECCIONISTA: 'coleccionista', KETH: 'explorador', BOYA: 'boya_puesto' });
export const naveDe = (tipo) => NAVE_DE[tipo] || 'esquife';
export const TRAE = f({
  DEPREDADOR: f(['depredador', 'gabarra', 'caja_lastre']), ESCURRIDIZO: f(['escurridizo', 'puntal']), CONTRABANDISTA: f(['contrabandista', 'gabarra', 'caja_lastre', 'puntal']), VERDUGO: f(['verdugo', 'boya_retencion']), COLECCIONISTA: f(['coleccionista', 'caja_lastre', 'boya_retencion', 'nodo_mando']),
  MERCANTE: f(['gabarra', 'buitre', 'caja_lastre']), FANTASMA: f(['fantasma', 'nodo_mando', 'puntal']), TORMENTA: f(['aguja_hielo', 'farallon', 'puntal']), BATALLA: f(['velero', 'yunque', 'vaina_socorro']), GUSANO: f(['mojon', 'nodo_mando']), ERRANTE: f(['mojon', 'arbol_cristal', 'farallon']), SENAL: f(['vaina_socorro', 'furtivo', 'gabarra', 'boya_casa']), CRIATURA: f(['ballenata', 'furtivo']), CAZARRECOMPENSAS: f(['cazarrecompensas', 'boya_casa']),
  VERDE: f(['visitante_verde']), AZUL: f(['visitante_azul']), VIOLETA: f(['visitante_violeta']), DORADO: f(['visitante_dorado']), ROJO: f(['visitante_rojo', 'boya_casa']), NEGRO: f(['visitante_negro', 'aguja_hielo']),
  DEVORADOR: f(['devorador']), COSECHADORA: f(['cosechadora', 'caja_lastre']), ECLIPSE: f(['eclipse', 'faro_solar']), ARQUITECTO: f(['arquitecto', 'muro_arquitecto']), GEMELOS: f(['gemelo_a', 'gemelo_b', 'boya_retencion']), GUARDIAN: f(['guardian', 'estela_signo', 'ruina_callada']), REINA: f(['reina', 'zangano', 'nodo_mando']), DESTRUCTOR: f(['destructor', 'barcaza_vida', 'camilla', 'furtivo', 'cazarrecompensas']),
});
/** La figura con la que se enseña cada uno en el panel. */
const FIGURA = f({ ERRANTE: 'arbol_cristal' });
export const figuraDe = (familia) => FIGURA[familia] || TRAE[familia]?.[0] || null;
