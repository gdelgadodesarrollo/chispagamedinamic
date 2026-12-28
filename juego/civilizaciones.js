// Las siete civilizaciones que atacan el refugio. Los nombres salen de leyendas, fauna y habla popular de América Latina, el Caribe y Europa; nunca de pueblos reales.
// Cada una tiene su tropa, su ventaja, su debilidad y avanza de edad durante la partida.
// Aquí solo hay datos: cómo se comporta cada unidad está en tropa.js y cómo se ve, en vista-tropa.js.

/** Unidades nuevas. `como`: a qué clase de siempre se parecen para las torres. `contra`: qué hacer, en pocas palabras. */
export const UNIDADES = Object.freeze({
  // Los Bachacos (la Colmena)
  CRIA: { nombre: 'Bachaquito', plural: 'bachaquitos', peso: 15, como: 'SOLDADO', pista: 'son muchísimas y corren', contra: 'daño en grupo', hp: 13, vel: 2.3, dano: 3, cada: 0.9, oro: 2, tam: 0.95, radio: 0.26, alcance: 0.45 },
  CHINCHE: { nombre: 'Chipo', plural: 'chipos', como: 'BRUTO', pista: 'al caer suelta tres bachaquitos', contra: 'remátala lejos del refugio', hp: 105, vel: 1.15, dano: 14, cada: 1.4, oro: 13, tam: 1.35, radio: 0.5, alcance: 0.7, empuja: true, suelta: 3 },
  TEJEDOR: { nombre: 'Arañamona', plural: 'arañamonas', peso: 115, como: 'BRUTO', pista: 'enreda torres: dispararán a la mitad hasta que Chispa pase a limpiarlas', contra: 'Chispa junto a la torre', hp: 74, vel: 1.4, dano: 8, cada: 1.1, oro: 14, tam: 1.2, radio: 0.45, alcance: 0.6, teje: { alcance: 5, dura: 9, cada: 6, frena: 0.45 } },
  LOMBRIZ: { nombre: 'Gusarapo', plural: 'gusarapos', peso: 140, como: 'BRUTO', pista: 'cava un túnel y sale detrás de tus primeras barreras', contra: 'defiende cerca del refugio, o usa la torre sísmica', hp: 120, vel: 1.3, dano: 15, cada: 1.4, oro: 17, tam: 1.3, radio: 0.5, alcance: 0.7, empuja: true, cava: [0.28, 0.62] },
  // Los Molinos (mecánicos)
  OPERARIO: { nombre: 'Molinero', plural: 'molineros', como: 'SOLDADO', pista: 'pocos y duros', contra: 'cualquier torre bien mejorada', hp: 46, vel: 1.4, dano: 9, cada: 1.1, oro: 7, tam: 1.05, radio: 0.4, alcance: 0.6 },
  LAPA: { nombre: 'Lapa', plural: 'lapas', peso: 125, como: 'BLINDADO', pista: 'se cierra a ratos y casi nada le hace daño', contra: 'el pulso la abre; la torre perforante la atraviesa', hp: 92, vel: 1.2, dano: 12, cada: 1.3, oro: 17, tam: 1.15, radio: 0.5, alcance: 0.7, cierra: { abierta: 3, cerrada: 1.9, deja: 0.12 } },
  BOMBA: { nombre: 'Triquitraque', plural: 'triquitraques', peso: 95, como: 'SOLDADO', pista: 'revienta contra tus barreras; si cae antes, revienta entre los suyos', contra: 'derríbala cuando vaya rodeada de los suyos', hp: 62, vel: 2.1, dano: 60, cada: 1, oro: 11, tam: 1.05, radio: 0.42, alcance: 0.6, estalla: { radio: 2.5, suyos: 60, muro: 85, apaga: 3.5 } },
  REPARADOR: { nombre: 'Hojalatero', plural: 'hojalateros', como: 'BRUTO', pista: 'cura a los que tiene cerca', contra: 've a por él con Chispa', hp: 80, vel: 1.35, dano: 6, cada: 1.2, oro: 17, tam: 1.15, radio: 0.42, alcance: 0.6, cura: { radio: 3.2, parte: 0.045 } },
  ARIETE: { nombre: 'Carnero de hierro', plural: 'carneros de hierro', peso: 190, como: 'BRUTO', pista: 'embiste la primera barrera y se queda aturdido', contra: 'pégale justo después de embestir', hp: 165, vel: 1.1, dano: 26, cada: 1.6, oro: 22, tam: 1.45, radio: 0.6, alcance: 0.8, empuja: true, embiste: { desde: 6, brio: 3, golpe: 3.2, mareo: 3 } },
  // Los Espantos (espectros)
  ANIMA: { nombre: 'Ánima sola', plural: 'ánimas solas', como: 'SOLDADO', pista: 'el primer disparo las atraviesa', contra: 'torres que disparen rápido', hp: 23, vel: 1.75, dano: 5, cada: 1, oro: 4, tam: 1.05, radio: 0.34, alcance: 0.55, alto: 0.5, esquiva: 1 },
  SOMBRA: { nombre: 'Sayona', plural: 'sayonas', peso: 105, como: 'BRUTO', pista: 'las torres no la ven si no tiene cerca a Chispa', contra: 'acércate con Chispa, o usa el faro', hp: 84, vel: 1.45, dano: 15, cada: 1.3, oro: 17, tam: 1.3, radio: 0.45, alcance: 0.7, oculta: { chispa: 5.5, dura: 3 } },
  POSEEDOR: { nombre: 'Tara bruja', plural: 'taras brujas', peso: 135, como: 'VOLADOR', pista: 'posee una torre y la vuelve contra ti', contra: 'párate junto a la torre y la recuperas', hp: 48, vel: 1.9, dano: 7, cada: 1.2, oro: 15, tam: 1.15, radio: 0.4, alcance: 0.6, alto: 1.3, vuela: true, posee: 8 },
  // Los Filibusteros (piratas)
  GRUMETE: { nombre: 'Grumete', plural: 'grumetes', como: 'SOLDADO', pista: 'desembarcan a mitad del camino', contra: 'mira la marca roja: ahí caerá la nave', hp: 26, vel: 1.9, dano: 5, cada: 1, oro: 5, tam: 1.05, radio: 0.34, alcance: 0.55, desembarca: true },
  BUCANERO: { nombre: 'Bucanero', plural: 'bucaneros', como: 'BRUTO', pista: 'cada golpe al refugio te quita oro', contra: 'hielo y barreras', hp: 135, vel: 1.15, dano: 16, cada: 1.4, oro: 20, tam: 1.35, radio: 0.52, alcance: 0.75, empuja: true, saquea: 9, desembarca: true },
  ARTILLERO: { nombre: 'Cañonero', plural: 'cañoneros', peso: 135, como: 'BLINDADO', pista: 'dispara desde lejos y apaga tus torres', contra: 'sal a por él, o usa torres de largo alcance', hp: 88, vel: 1.15, dano: 13, cada: 1.4, oro: 18, tam: 1.2, radio: 0.48, alcance: 0.7, dispara: { alcance: 6.2, cada: 4.2, apaga: 2.4, muro: 26 } },
  // Las Meigas (astrales)
  REFLEJO: { nombre: 'Trasgo', plural: 'trasgos', peso: 36, como: 'SOLDADO', pista: 'la mitad son ilusiones que se rompen de un golpe', contra: 'daño en grupo o el faro', hp: 28, vel: 1.75, dano: 6, cada: 1, oro: 5, tam: 1.05, radio: 0.34, alcance: 0.55, alto: 0.35, engana: true },
  PORTERO: { nombre: 'Meiga', plural: 'meigas', peso: 150, como: 'BRUTO', pista: 'salta hacia delante con los que tiene cerca, incluso sobre barreras', contra: 'el pulso le corta el salto', hp: 125, vel: 1.05, dano: 13, cada: 1.4, oro: 21, tam: 1.25, radio: 0.5, alcance: 0.7, alto: 0.5, salta: { cada: 8, avisa: 1.6, metros: 4.5, radio: 2.8 } },
  // Los Careyes (titanes)
  CANGREJO: { nombre: 'Juey', plural: 'jueyes', como: 'SOLDADO', pista: 'cortan las barreras el doble de rápido', contra: 'que no lleguen a tocarlas', hp: 34, vel: 1.6, dano: 6, cada: 1, oro: 5, tam: 1.05, radio: 0.38, alcance: 0.6, corta: 2 },
  TORTUGA: { nombre: 'Carey', plural: 'careyes', como: 'GIGANTE', pista: 'cubre a los que van cerca: reciben la mitad de tus torres', contra: 'torre perforante, o Chispa por detrás', hp: 330, vel: 0.85, dano: 28, cada: 2, oro: 46, tam: 1.9, radio: 0.8, alcance: 1, empuja: true, cubre: { radio: 3.1, deja: 0.5 } },
  YUNQUE: { nombre: 'Cangrejo moro', plural: 'cangrejos moros', como: 'GIGANTE', pista: 'cuando está malherido, corre', contra: 'guarda el pulso para el final', hp: 290, vel: 0.9, dano: 32, cada: 1.9, oro: 42, tam: 1.75, radio: 0.75, alcance: 1, empuja: true, furia: { bajo: 0.5, brio: 1.9 } },
  // Los Caimanes (devoradores, con los varanos de siempre)
  TIZON: { nombre: 'Iguana candela', plural: 'iguanas candela', peso: 125, como: 'BLINDADO', pista: 'escupe fuego de lejos a tus barreras y torres', contra: 'sal a por él, o hielo', hp: 78, vel: 1.4, dano: 11, cada: 1.2, oro: 16, tam: 1.25, radio: 0.45, alcance: 0.7, dispara: { alcance: 5.4, cada: 3.4, apaga: 1.8, muro: 30 } },
  // Piezas de los jefes
  ESTANDARTE: { nombre: 'Estandarte', plural: 'estandartes', como: 'BRUTO', hp: 150, vel: 0, dano: 0, cada: 9, oro: 0, tam: 1.3, radio: 0.6, alcance: 0, pieza: true },
  HUEVO: { nombre: 'Huevo', plural: 'huevos', como: 'BRUTO', hp: 95, vel: 0, dano: 0, cada: 9, oro: 0, tam: 1.2, radio: 0.55, alcance: 0, pieza: true },
  ANILLO: { nombre: 'Anillo del Minhocão', plural: 'anillos', como: 'BRUTO', hp: 135, vel: 0.7, dano: 0, cada: 9, oro: 8, tam: 2.1, radio: 0.8, alcance: 0, pieza: true },
  CANONAZO: { nombre: 'Trabuco de la carreta', plural: 'trabucos', como: 'BLINDADO', hp: 170, vel: 0, dano: 0, cada: 9, oro: 14, tam: 1.2, radio: 0.6, alcance: 0, alto: 1.1, pieza: true },
  GENERADOR: { nombre: 'Farol de la carreta', plural: 'faroles', como: 'BLINDADO', hp: 230, vel: 0, dano: 0, cada: 9, oro: 20, tam: 1.2, radio: 0.6, alcance: 0, alto: 1.1, pieza: true },
  // Jefes nuevos
  ARANA: { nombre: 'La Araña de Nazca', plural: 'arañas de Nazca', pista: 'esconde huevos y teje tus torres', hp: 1250, vel: 0.68, dano: 60, cada: 2.4, oro: 260, tam: 2.9, radio: 1.15, alcance: 1.4, empuja: true, area: 3, jefe: { cada: 10 } },
  GUSANO: { nombre: 'El Minhocão', plural: 'minhocões', pista: 'rompe sus anillos: sin ellos no tiene coraza', hp: 697, vel: 0.72, dano: 65, cada: 2.5, oro: 260, tam: 2.6, radio: 1.1, alcance: 1.4, empuja: true, area: 3, jefe: { cada: 13 }, anillos: 5 },
  FORTALEZA: { nombre: 'La Carreta sin Bueyes', plural: 'carretas sin bueyes', pista: 'se desmonta por piezas: primero el farol', hp: 765, vel: 0.56, dano: 75, cada: 2.8, oro: 280, tam: 3.4, radio: 1.35, alcance: 1.5, empuja: true, area: 3.2, jefe: { cada: 6 } },
  VERDUGO: { nombre: 'El Silbón', plural: 'silbones', pista: 'va a por Chispa: cuando silbe, sal del círculo y se queda clavado', hp: 1250, vel: 0.74, dano: 60, cada: 2.3, oro: 260, tam: 3.0, radio: 0.8, alcance: 1.2, empuja: true, area: 2.6, jefe: { cada: 6.5 } },
  GEMELO: { nombre: 'Los Señores de Xibalbá', plural: 'señores de Xibalbá', pista: 'si cae uno solo, el otro lo levanta', hp: 800, vel: 0.74, dano: 45, cada: 2.2, oro: 140, tam: 2.4, radio: 0.95, alcance: 1.3, alto: 0.6, empuja: true, area: 2.4, jefe: { cada: 9 } },
  GEMELA: { nombre: 'Los Señores de Xibalbá', plural: 'señores de Xibalbá', hp: 800, vel: 0.74, dano: 45, cada: 2.2, oro: 140, tam: 2.4, radio: 0.95, alcance: 1.3, alto: 0.6, empuja: true, area: 2.4, jefe: { cada: 9 }, pieza: true },
});

/** Las cuatro defensas que se aprenden contra una civilización. Se ofrecen gratis en las partidas donde ella ataca. */
export const DEFENSAS = Object.freeze({
  SISMO: { nombre: 'Sísmica', texto: 'Sacude el suelo: alcanza a los que van bajo tierra', bueno: 'bachaquitos y túneles', malo: 'voladores', dano: 1.2, cada: 1.5, area: 1.9, resto: 0.65, hondo: true, civ: true, contra: { SOLDADO: 1.2, BRUTO: 1.1, VOLADOR: 0.1, LADRON: 0.1, GIGANTE: 0.85, JEFE: 0.9 } },
  PERFORA: { nombre: 'Perforante', texto: 'Atraviesa escudos y caparazones', bueno: 'corazas y gigantes', malo: 'grupos pequeños y rápidos', dano: 1.55, cada: 1.35, atraviesa: true, perfora: true, civ: true, contra: { SOLDADO: 0.75, VOLADOR: 0.5, BLINDADO: 1.3, GIGANTE: 1.4, JEFE: 1.15 } },
  FARO: { nombre: 'Faro', texto: 'Descubre sombras e ilusiones para todas las torres', bueno: 'espantos y meigas', malo: 'gigantes', dano: 0.85, cada: 0.8, alcance: 1.2, revela: true, civ: true, contra: { ANIMA: 1.4, SOMBRA: 1.4, POSEEDOR: 1.5, REFLEJO: 1.35, PORTERO: 1.2, GIGANTE: 0.7, JEFE: 0.9 } },
  ARPON: { nombre: 'Arpón', texto: 'Tira de ellos hacia atrás y tumba ladrones', bueno: 'filibusteros y voladores', malo: 'gigantes', dano: 1.15, cada: 1.15, alcance: 1.1, tira: 1.3, civ: true, contra: { VOLADOR: 1.7, LADRON: 1.9, GRUMETE: 1.25, BUCANERO: 1.25, ARTILLERO: 1.4, GIGANTE: 0.7, JEFE: 0.8 } },
});

/**
 * La ficha de cada una. `raso`: su soldado; `fuerte`: su unidad pesada; `segunda` y `tercera`: lo que estrena en cada edad.
 * `desde`: el nivel del viaje en que puede salir.
 */
export const CIVILIZACIONES = Object.freeze({
  DEVORADORES: { nombre: 'Los Caimanes del Orinoco', tierra: 'Llanos de Colombia y Venezuela', icono: '🐊', color: '#ff6b4a', desde: 1, ventaja: 'Mucho músculo y fuego a distancia', debil: 'El hielo los para en seco', unica: 'TIZON', raso: 'SOLDADO', fuerte: 'BRUTO', segunda: 'TIZON', tercera: 'VOLADOR', defensa: null, jefes: ['JEFE', 'DEVORAMUNDOS', 'VERDUGO'], grito: 'Huele a sancocho y vienen con hambre' },
  COLMENA: { nombre: 'Los Bachacos', tierra: 'Amazonía', icono: '🐜', fuerza: 0.84, color: '#ffb13d', desde: 2, ventaja: 'Son incontables y cavan túneles', debil: 'El daño en grupo los barre', unica: 'LOMBRIZ', raso: 'CRIA', fuerte: 'CHINCHE', segunda: 'TEJEDOR', tercera: 'LOMBRIZ', defensa: 'SISMO', jefes: ['ARANA', 'COLMENA', 'GUSANO'], grito: 'Se te metió el bachaquero en la casa' },
  PIRATAS: { nombre: 'Los Filibusteros de La Tortuga', tierra: 'Mar Caribe', icono: '🏴‍☠️', color: '#5cc8ff', desde: 3, ventaja: 'Desembarcan a mitad del camino y saquean', debil: 'Poca vida: si no tocan tierra firme, no son nada', unica: 'BUCANERO', raso: 'GRUMETE', fuerte: 'BUCANERO', segunda: 'ARTILLERO', tercera: 'LADRON', defensa: 'ARPON', jefes: ['COLECCIONISTA', 'MERCADER', 'VERDUGO'], grito: 'Velas negras: escondan los reales' },
  MECANICOS: { nombre: 'Los Molinos de La Mancha', tierra: 'España', icono: '⚙️', fuerza: 1.1, color: '#ffd23f', desde: 4, ventaja: 'Corazas, reparaciones y máquinas de asedio', debil: 'Son pocos: rayo, pulso y perforante', unica: 'ARIETE', raso: 'OPERARIO', fuerte: 'LAPA', segunda: 'BOMBA', tercera: 'ARIETE', apoyo: 'REPARADOR', defensa: 'PERFORA', jefes: ['FORTALEZA', 'RELOJERO'], grito: 'No son molinos, amigo Sancho' },
  ESPECTROS: { nombre: 'Los Espantos del Llano', tierra: 'Leyendas llaneras', icono: '👻', color: '#b48cff', desde: 6, ventaja: 'Invisibles para tus torres y las poseen', debil: 'Chispa los descubre con solo acercarse', unica: 'SOMBRA', raso: 'ANIMA', fuerte: 'SOMBRA', segunda: 'POSEEDOR', tercera: 'SOMBRA', defensa: 'FARO', jefes: ['ESPEJO', 'VERDUGO', 'MERCADER'], grito: 'Si el silbido suena lejos, es que está cerca' },
  TITANES: { nombre: 'Los Careyes', tierra: 'Las Antillas', icono: '🦀', color: '#7be08a', desde: 7, ventaja: 'Pocos, enormes y arrasan las barreras', debil: 'Son lentos: hielo, veneno y tiempo', unica: 'TORTUGA', raso: 'CANGREJO', fuerte: 'YUNQUE', segunda: 'TORTUGA', tercera: 'GIGANTE', defensa: 'PERFORA', jefes: ['DEVORAMUNDOS', 'FORTALEZA', 'GUSANO'], grito: 'Despacito, pero lo aplastan todo' },
  ASTRALES: { nombre: 'Las Meigas', tierra: 'Galicia', icono: '🧙', fuerza: 1.18, color: '#8ff0ff', desde: 9, ventaja: 'Ilusiones, saltos y ataques falsos', debil: 'Un golpe rompe cada ilusión; el pulso corta sus saltos', unica: 'PORTERO', raso: 'REFLEJO', fuerte: 'PORTERO', segunda: 'POSEEDOR', tercera: 'BLINDADO', defensa: 'FARO', jefes: ['GEMELO', 'RELOJERO', 'ESPEJO'], grito: 'Haberlas, haylas' },
});
/** El orden en que se conocen: la primera vez que se juega un nivel siempre toca la suya, y dos seguidos nunca coinciden. */
export const ESTRENO = Object.freeze([null, 'DEVORADORES', 'COLMENA', 'PIRATAS', 'MECANICOS', 'DEVORADORES', 'ESPECTROS', 'TITANES', 'COLMENA', 'ASTRALES', 'MECANICOS', 'ESPECTROS', 'PIRATAS', 'TITANES', 'DEVORADORES', 'COLMENA', 'PIRATAS', 'ASTRALES', 'MECANICOS', 'ESPECTROS', 'ASTRALES']);
/** Las edades: la primera son las oleadas 1 y 2; la segunda, la 3 y la 4; después, la tercera. */
export const EDADES = Object.freeze([null, { nombre: 'Edad I', texto: 'exploradores' }, { nombre: 'Edad II', texto: 'estrena unidades' }, { nombre: 'Edad III', texto: 'saca todo lo que tiene' }]);
export const edadDe = (n) => (n < 3 ? 1 : n < 5 ? 2 : 3);
/** Qué parte de la vida de la oleada va a cada papel, según el momento: ninguna oleada se parece a la anterior. */
export const RECETA = Object.freeze({
  1: { raso: 1 }, 2: { raso: 0.55, fuerte: 0.45 }, 3: { raso: 0.5, segunda: 0.5 }, 4: { raso: 0.15, fuerte: 0.45, segunda: 0.2, tercera: 0.2 }, 5: { raso: 0.3, segunda: 0.25, tercera: 0.45 }, 6: { raso: 0.4, fuerte: 0.3, tercera: 0.3 },
});
/** El jefe de cada nivel la primera vez: los trece salen antes de repetirse mucho. En los picos (5, 10, 15 y 20) va con toda su fuerza. */
/** Quién sale la primera vez en cada nivel. Pasado el 20 van rotando, sin repetir seguidos. */
const RUEDA = ['ESPECTROS', 'PIRATAS', 'TITANES', 'COLMENA', 'ASTRALES', 'DEVORADORES', 'MECANICOS'];
export const bandoDe = (n) => ESTRENO[n] || RUEDA[(n + 6) % 7], jefeDe = (n) => (n < JEFE_ESTRENO.length ? JEFE_ESTRENO[n] : n % 20 === 0 ? 'ESTELAR' : CIVILIZACIONES[bandoDe(n)].jefes[Math.floor(n / 7) % CIVILIZACIONES[bandoDe(n)].jefes.length]);
export const JEFE_ESTRENO = Object.freeze([null, null, 'ARANA', 'COLECCIONISTA', 'FORTALEZA', 'JEFE', 'VERDUGO', 'DEVORAMUNDOS', 'GUSANO', 'ESPEJO', 'RELOJERO', 'MERCADER', 'VERDUGO', 'FORTALEZA', 'DEVORAMUNDOS', 'COLMENA', 'COLECCIONISTA', 'GEMELO', 'RELOJERO', 'JEFE', 'ESTELAR']);
