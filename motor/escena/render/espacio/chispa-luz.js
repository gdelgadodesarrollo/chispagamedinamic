// Chispa en el juego: el mismo sombreador de la mascota, retocado para verla casi siempre de espaldas. Aquí nunca hay reptiliano ni
// telescopio: sin esas ramas, y con un solo sitio desde el que se llama al campo de distancia en cada bucle, Direct3D lo compila en la
// décima parte de tiempo. El sombreador de la mascota no cambia. `uMarco`: 1 dentro del marco de luz de la órbita, 0 a la pantalla.
import { GLSL_PELICULA } from './glsl.js';
import { TAMANO_ARMA } from '../../arma-chispa.js';

// `uCero` vale siempre 0, pero el compilador no lo sabe y no puede desenrollar los bucles.
const COMPILA_ANTES = [
  ['uniform float uReptil;', 'const float uReptil = 0.0;'],
  ['uniform vec3 uOjoRep;', 'const vec3 uOjoRep = vec3(0.0);'],
  ['uniform float uVisRep;', 'const float uVisRep = 1.0;'],
  ['uniform float uTele;', 'const float uTele = 0.0; uniform int uCero; uniform highp sampler3D uPelo; uniform float uDia;'],
  ['bool rep = uReptil > 0.5;\n  r =', 'const bool rep = false;\n  r ='],
  ['bool rep = uReptil > 0.5;\n    if', 'const bool rep = false;\n    if'],
];

/** Trama del pelo: valores al azar en un cubo que se repite, siempre los mismos. Quien dibuja a Chispa la pone antes en su unidad. */
const LADO_PELO = 32;
export const UNIDAD_PELO = 11;
export function crearPelo(gl) {
  const d = new Uint8Array(LADO_PELO ** 3); let s = 0x1D872B41; for (let i = 0; i < d.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = s >>> 24; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, LADO_PELO, LADO_PELO, LADO_PELO, 0, gl.RED, gl.UNSIGNED_BYTE, d);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  gl.bindTexture(gl.TEXTURE_3D, null); return t;
}
export function ponerPelo(gl, t) { gl.activeTexture(gl.TEXTURE0 + UNIDAD_PELO); gl.bindTexture(gl.TEXTURE_3D, t); gl.activeTexture(gl.TEXTURE0); }

// ------------------------------------------------------------------ la forma
const FORMA = [
  // La crin sigue desde el tupé hasta la nuca: siete mechones que se pisan, más finos hacia abajo. De frente no asoma.
  ['vec3 enCabeza(vec3 p){', `float ruidoP(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return textureLod(uPelo, (i + f + 0.5) / ${LADO_PELO}.0, 0.0).r; }
float cono(vec3 p, vec3 a, vec3 b, float r1, float r2, out float hq){ vec3 ba = b - a, pa = p - a; hq = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * hq) - mix(r1, r2, hq); }
float reinicio(vec2 p){
  float r = length(p), a = atan(p.y, p.x), d = step(0.25, a) * step(a, 1.30) > 0.5 ? 1.0 : abs(r - 0.060) - 0.0105;
  vec2 u = vec2(cos(0.25), sin(0.25)), q = p - u * 0.060, f = vec2(dot(q, vec2(-u.y, u.x)), dot(q, u)); return min(d, max(abs(f.y) * 0.9 + f.x - 0.020, -f.x - 0.004));
}
vec3 colaR = vec3(0.0), colaE = vec3(0.0), luzPropia = vec3(0.0); float colaS = 0.0;
const float CRIN_PASO = 0.36;
float crinD(vec3 ph){
  vec3 q = ph - HC; float cual = clamp(floor((atan(-q.z, q.y) - 0.08) / CRIN_PASO) - 1.0, 0.0, 4.0), d = 1e9, hq;
  for (int k = uCero; k < 3; k++) {
    float i = cual + float(k), th = 0.08 + i * CRIN_PASO, lado = mod(i, 2.0) * 2.0 - 1.0, g = 1.0 - 0.045 * i;
    vec3 fuera = vec3(0.0, cos(th), -sin(th)), baja = vec3(0.0, fuera.z, -fuera.y), b = HC + vec3(lado * 0.022, fuera.y * 0.375, fuera.z * 0.392);
    d = smin(d, cono(ph, b, b + fuera * 0.070 + baja * 0.205 + vec3(lado * 0.052 + sin(uT * 1.7 + i * 0.9) * 0.012, 0.0, 0.0), 0.108 * g, 0.024 * g, hq), 0.034);
  }
  return d;
}
vec3 enCabeza(vec3 p){`],
  // Nariz, ojos, párpados y cejas solo cuentan por delante: de espaldas, que es casi siempre, no se miden.
  ['  // nariz\n', '  if (ph.z > HC.z) {\n'], ['  r = cabezaChispaResto(ph, r);\n#ifdef', '  }\n  r = cabezaChispaResto(ph, r);\n#ifdef'],
  ['  r = opU(r, vec2(tu, 11.0));', `  float craneo = sdElipsoide(ph - HC, vec3(0.465, 0.405, 0.425));
  r = opU(r, vec2(smin(tu, craneo > 0.26 ? craneo - 0.15 : crinD(ph), 0.04), 11.0));`],
  // Un cojín cierra el cuello del traje: sin él se veía el cielo entre la cabeza y el cuerpo.
  ['  r = opU(r, vec2(sdToro(ph - vec3(0.0, 0.0, 0.03), vec2(0.37, 0.052)), 7.0));', `  r = opU(r, vec2(sdToro(ph - vec3(0.0, 0.0, 0.03), vec2(0.37, 0.052)), 7.0));
  r = opU(r, vec2(sdElipsoide(ph - vec3(0.0, -0.014, 0.03), vec3(0.365, 0.060, 0.365)), 8.0));`],
  // Mochila con una bombona a cada lado y toberas en campana.
  ['  r = opU(r, vec2(sdCajaRed(p - vec3(0.0, -0.21, -0.31), vec3(0.225, 0.22, 0.10), 0.07), 10.0));', `  r = opU(r, vec2(sdCajaRed(p - vec3(0.0, -0.21, -0.31), vec3(0.200, 0.215, 0.10), 0.055), 10.0));
  r = opU(r, vec2(sdCapsula(vec3(abs(p.x) - 0.236, p.y + 0.225, p.z + 0.318), vec3(0.0, -0.112, 0.0), vec3(0.0, 0.106, 0.0), 0.064), 10.0));`],
  ['float bi = max(length(qb.xz) - 0.055, abs(qb.y) - 0.055) - 0.008;', 'float bi = max(length(qb.xz) - 0.044 + qb.y * 0.36, abs(qb.y) - 0.055) * 0.92 - 0.006;'],
  ['float bd = max(length(qb.xz) - 0.055, abs(qb.y) - 0.055) - 0.008;', 'float bd = max(length(qb.xz) - 0.044 + qb.y * 0.36, abs(qb.y) - 0.055) * 0.92 - 0.006;'],
  // La cola: el sitio a lo largo se mide de verdad en cada tramo y se mezcla, y el pelo hace mechones que la recorren hasta la punta.
  [`  float d = 1e9; s = 0.0;
  for (int i = 0; i < 5; i++) {
    float di = sdConoAB(p, uCola[i].xyz, uCola[i + 1].xyz, uCola[i].w, uCola[i + 1].w);
    if (di < d) { s = (float(i) + 0.5) / 5.0; }
    d = smin(d, di, 0.06);
  }
  return d;`,
  `  float d = 1e9, peso = 1e-6; s = 0.0; colaR = vec3(1e-5); colaE = vec3(1e-5);
  for (int i = uCero; i < 5; i++) {
    vec3 a = uCola[i].xyz, ba = uCola[i + 1].xyz - a; float hq, di = cono(p, a, uCola[i + 1].xyz, uCola[i].w, uCola[i + 1].w * (i == 4 ? 0.28 : 1.0), hq), w = exp(-max(di, 0.0) * 30.0);
    s += w * (float(i) + hq) / 5.0; colaR += w * (p - a - ba * hq); colaE += w * ba; peso += w; d = smin(d, di, 0.13);
  }
  s /= peso; colaS = s; colaR = normalize(colaR); colaE = normalize(colaE); return d;`],
  // El arma (arma-chispa.js) ocupa el sitio del telescopio, que aquí no se usa.
  ['vec2 mapa(vec3 pb){', `uniform vec4 uArmaP; uniform mat3 uArmaT; uniform vec3 uArmaC;
float cajaA(vec3 q, vec3 h, float r){ vec3 d = abs(q) - h + r; return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - r; }
// El arma, en sus propios ejes: x a un lado, y arriba, z hacia la boca. Dos raíles alrededor de una varilla de energía, con cajón, culata y cargador.
vec2 armaChispa(vec3 q){
  float l = uArmaC.z; vec3 a = vec3(abs(q.x), q.yz);
  float o = cajaA(a - vec3(0.0, 0.045, 0.03), vec3(0.054, 0.058, 0.19), 0.018);
  o = min(o, cajaA(a - vec3(0.0, 0.035, -0.215), vec3(0.046, 0.066, 0.062), 0.020));
  o = min(o, cajaA(a - vec3(0.040, 0.050, 0.40 * l), vec3(0.013, 0.046, 0.27 * l), 0.008));
  o = min(o, sdCapsula(q, vec3(0.0, 0.0, 0.0), vec3(0.0, -0.13, -0.045), 0.027));
  o = min(o, cajaA(a - vec3(0.0, 0.050, 0.665 * l), vec3(0.062, 0.062, 0.032), 0.014));
  vec2 r = vec2(o, 16.0);
  float b = cajaA(a - vec3(0.0, 0.114, 0.07), vec3(0.040, 0.017, 0.20), 0.012);
  b = min(b, cajaA(a - vec3(0.062, 0.050, 0.02), vec3(0.008, 0.036, 0.13), 0.006));
  b = min(b, cajaA(a - vec3(0.0, -0.002, 0.50 * l), vec3(0.034, 0.014, 0.11 * l), 0.008));
  r = opU(r, vec2(b, 16.3));
  float e = max(length(q.xy - vec2(0.0, 0.050)) - 0.019, abs(q.z - 0.42 * l) - 0.27 * l);
  e = min(e, length(vec2(length(q.xy - vec2(0.0, 0.050)) - 0.056, abs(abs(q.z - 0.43 * l) - 0.085 * l))) - 0.0085);
  e = min(e, sdCapsula(q, vec3(0.0, -0.040, 0.10), vec3(0.0, -0.040, 0.20), 0.030));
  e = min(e, max(length(q.xy - vec2(0.0, 0.040)) - 0.030, abs(q.z + 0.274) - 0.008));
  e = min(e, cajaA(q - vec3(0.0, 0.146, -0.02), vec3(0.013, 0.018, 0.040), 0.006));
  return opU(r, vec2(e, 16.6));
}
vec2 mapa(vec3 pb){`],
  ['if (uTele > 0.0) r = opU(r, vec2(telescopio(p), 16.0));', `if (uArmaP.w > 0.0) {
    vec3 q = uArmaT * (p - uArmaP.xyz) / TAMANO_ARMA; float lejos = length(q - vec3(0.0, 0.03, 0.20)) - 0.56; vec2 a = lejos > 0.08 ? vec2(lejos, 16.0) : armaChispa(q); a.x *= TAMANO_ARMA; r = opU(r, a);
  }`.replaceAll('TAMANO_ARMA', TAMANO_ARMA.toFixed(2))],
  ['r = opU(r, vec2(dc + sin(s * 60.0 + uT * 2.0) * 0.004, 9.0));', 'r = opU(r, vec2((dc - (dc < 0.06 ? 0.030 * (ruidoP(colaR * 4.2 + colaE * s * 4.5) - 0.42) * smoothstep(0.0, 0.25, s) * smoothstep(1.0, 0.86, s) : 0.0)) * 0.86, 9.0));'],
];

// ------------------------------------------------------------------ el recorrido
const RECORRIDO = [
  // Un solo bucle para todo lo que mide distancias: acercarse, la normal, el roce y la sombra que Chispa se hace a sí misma. La figura
  // entra una vez en el programa y no cuatro. Un rayo que casi toca cuenta en parte, y donde hay pelo asoman además mechas sueltas.
  [`  bool toco = false; vec2 h = vec2(0.0); float dmin = 1e9, tdmin = 0.0;
  for (int i = 0; i < 120; i++) {
    if (t > tFin) break;
    h = mapa(ro + rd * t);
    if (h.x < dmin) { dmin = h.x; tdmin = t; }
    if (h.x < 0.0007) { toco = true; break; }
    t += h.x * 0.9;
  }

  vec3 col = vec3(0.0);
  float alfa = 0.0;
  if (toco) {
    vec3 p = ro + rd * t;
    vec3 n = normal(p);`,
  `  bool toco = false, peludo = false; vec2 h = vec2(0.0); float dmin = 1e9, tdmin = 0.0, mmin = 0.0, cubre = 1.0, occ = 0.0, sca = 1.0, ts = 0.04, pasa = 1.0, sP = 0.0, sMin = 0.0;
  vec3 p = ro, n = vec3(0.0), rMin = vec3(0.0), eMin = vec3(0.0), rP = vec3(0.0), eP = vec3(0.0); int fase = 0, vez = 0;
  for (int i = uCero; i < 150; i++) {
    if (fase == 0 && (t > tFin || i > 124)) {
      if (dmin > 0.034) break;
      float sale = 0.0; peludo = mmin < 1.5 || (mmin > 8.5 && mmin < 9.5) || (mmin > 10.5 && mmin < 11.5);
      if (peludo) {
        vec3 c = rMin * 9.0 + eMin * sMin * 34.0; float largo = 0.026;
        if (mmin < 1.5 || mmin > 9.5) { vec3 pf = enCabeza((ro + rd * tdmin) / uEstira) - HC; float lejos = length(pf), or = smoothstep(0.50, 0.56, lejos); c = pf / lejos * mix(40.0, 26.0, or) + vec3(0.0, lejos * 24.0 * or, 0.0); largo = mix(0.017, 0.0055, or); }
        sale = largo * pow(ruidoP(c), 1.6);
      }
      if (dmin - sale > pixU) break;
      toco = true; cubre = clamp(1.0 - (dmin - sale) / pixU, 0.0, 1.0); t = tdmin; h = vec2(dmin, mmin); fase = 1; p = ro + rd * t;
    }
    float hr = 0.012 + 0.09 * float(vez) / 4.0; vec3 e = 2.0 * vec3(((vez + 3) >> 1) & 1, (vez >> 1) & 1, vez & 1) - 1.0;
    vec2 m = mapa(fase == 0 ? ro + rd * t : fase == 1 ? p + e * 0.0009 : fase == 2 ? p + hr * n : p + n * 0.008 + lKey * ts); vez++;
    if (fase == 0) {
      if (m.x < dmin) { dmin = m.x; tdmin = t; mmin = m.y; rMin = colaR; eMin = colaE; sMin = colaS; }
      if (m.x < 0.0007) { toco = true; h = m; p = ro + rd * t; fase = 1; vez = 0; peludo = false; } else { t += m.x * 0.9; vez = 0; }
    } else if (fase == 1) { n += e * m.x; if (vez == 4) { n = normalize(n); rP = colaR; eP = colaE; sP = colaS; fase = 2; vez = 0; } }
    else if (fase == 2) { occ += (hr - m.x) * sca; sca *= 0.82; if (vez == 5) { if (dot(n, lKey) < -0.05) break; fase = 3; vez = 0; } }
    else { pasa = min(pasa, 11.0 * m.x / ts); ts += clamp(m.x, 0.04, 0.20); if (pasa < 0.02 || ts > 1.4 || vez == 9) break; }
  }

  vec3 col = vec3(0.0);
  float alfa = 0.0;
  if (toco) {
    float sombraP = smoothstep(0.0, 1.0, max(pasa, 0.0)), det = clamp(1.7 - pixU * 96.0, 0.0, 1.0), fina = clamp(1.7 - pixU * 220.0, 0.0, 1.0);   // de lejos, el pelo fino no se dibuja: temblaría`],
  ['    float ao = oclusion(p, n);', '    float ao = clamp(1.0 - 2.2 * occ, 0.0, 1.0);'],
  ['  // ------------------------------------------------ casco de cristal (analítico)', '  if (cubre < 1.0) res = peludo ? res * cubre : mix(vec4(vec3(0.056, 0.032, 0.12), 0.80), res, cubre);\n  // ------------------------------------------------ casco de cristal (analítico)'],
  ['0.80 * cont);', '0.80 * cont) * (peludo ? 0.35 : 1.0);'],
];

// ------------------------------------------------------------------ los colores
const COLOR = [
  // Nuca algo más rosada que la coronilla y orejas que acaban en lila: se recortan contra el cielo.
  ['      alb = mix(alb, vec3(1.0, 0.86, 0.93), smoothstep(0.1, 0.5, ph.y - HC.y - 0.0) * 0.35);',
    `      alb = mix(alb, vec3(1.0, 0.86, 0.93), smoothstep(0.1, 0.5, ph.y - HC.y - 0.0) * 0.35);
      alb = mix(alb, vec3(0.97, 0.76, 0.84), smoothstep(0.16, -0.30, ph.y - HC.y) * smoothstep(0.10, -0.22, ph.z) * 0.50);
      alb = mix(alb, vec3(0.78, 0.58, 0.98), smoothstep(0.26, 0.56, ph.x < 0.0 ? (uOrejaIT * (ph - OREJA_I)).y : (uOrejaDT * (ph - OREJA_D)).y) * 0.66);`],
  ['dentro * step(q.y, 0.53));', 'dentro * smoothstep(0.05, 0.18, q.y) * smoothstep(0.56, 0.47, q.y) * smoothstep(0.0, 0.03, q.z));'],
  ['      float s; colaD(pr, s);\n      alb = mix(arcoiris(s * 0.95 + 0.02), vec3(1.0, 0.98, 0.97), smoothstep(0.82, 0.98, s));', '      float s = sP; vec3 pastel = arcoiris(s * 0.95 + 0.02); alb = mix(pastel * mix(vec3(1.0), pastel, 0.45), vec3(1.0, 0.98, 0.97), smoothstep(0.80, 0.97, s));'],
  ['      alb = arcoiris((ph.x - HC.x) * 1.6 + 0.4 + (ph.y - HC.y) * 0.8);', `      float atras = atan(HC.z - ph.z, ph.y - HC.y); vec3 pastel = arcoiris(mix((ph.x - HC.x) * 1.6 + 0.4 + (ph.y - HC.y) * 0.8, 0.74 + atras * 0.115 + ph.x * 0.7, smoothstep(0.0, 0.5, atras)));
      alb = pastel * mix(vec3(1.0), pastel, 0.4);`],
  // El traje: fuelles en codos y rodillas, puños y tobillos de color con su aro de luz, y costuras a los lados.
  ['      // cinturón y franjas\n', `      float cerca = 1e9, falta = 0.0; vec3 eje = vec3(0.0);
      for (int i = uCero; i < 4; i++) {
        vec3 a = i == 0 ? HOMBRO_I : i == 1 ? HOMBRO_D : i == 2 ? CADERA_I : CADERA_D, b = (i == 0 ? uManoI : i == 1 ? uManoD : i == 2 ? uPieI : uPieD) - a;
        float hq = clamp(dot(pr - a, b) / dot(b, b), 0.0, 1.0), dq = length(pr - a - b * hq); if (dq < cerca) { cerca = dq; falta = (1.0 - hq) * length(b); eje = normalize(b); }
      }
      if (cerca < 0.0765) {
        float fuelle = smoothstep(0.135, 0.150, falta) * smoothstep(0.235, 0.215, falta); n = normalize(n + eje * sin(falta * 250.0) * 0.45 * fuelle); alb *= 1.0 - 0.20 * fuelle * (0.5 + 0.5 * cos(falta * 250.0));
        alb = mix(alb, vec3(0.45, 0.25, 0.90), smoothstep(0.128, 0.124, falta) * smoothstep(0.094, 0.098, falta)); emis += vec3(0.13, 0.83, 0.93) * smoothstep(0.0055, 0.002, abs(falta - 0.092)) * 0.9;
      } else alb *= 1.0 - 0.30 * smoothstep(0.0055, 0.002, abs(pr.z + 0.035)) * step(pr.y, 0.0);
      // cinturón y franjas
`],
  // Acero oscuro, blindaje claro con filo morado y energía que se calienta al disparar: de cian a blanco cálido.
  ['      vec3 q = pr - TELE_P; q.y -= q.z * 0.05;\n      float l = uTele * TELE_L, ra = length(q.xy);', `      vec3 q = uArmaT * (pr - uArmaP.xyz) / ${TAMANO_ARMA.toFixed(2)}; float l = uArmaC.z, ra = 1.0;`],
  ['      alb = mix(vec3(0.98, 0.72, 0.34), vec3(0.30, 0.16, 0.42), step(l * 0.68, q.z) * step(q.z, l - 0.02)); metal = 0.75; brillo = 1.0; rugos = 60.0;', `      vec3 energia = mix(vec3(0.16, 0.86, 1.0), vec3(1.0, 0.74, 0.42), uArmaC.y * uArmaC.y); float junta = smoothstep(0.004, 0.0015, abs(abs(q.z - 0.03) - 0.10));
      if (m < 16.15) { alb = vec3(0.105, 0.115, 0.145) * (1.0 - 0.55 * junta); metal = 0.55; brillo = 1.0; rugos = 46.0; float dentro = smoothstep(0.075, 0.02, length(q.xy - vec2(0.0, 0.05))) * step(0.24, q.z); emis += energia * dentro * (0.35 + 2.6 * uArmaC.x + 0.8 * uArmaC.y); emis += vec3(1.0, 0.36, 0.10) * uArmaC.y * uArmaC.y * smoothstep(0.52, 0.70, q.z / l) * 0.8; }
      else if (m < 16.45) { alb = mix(vec3(0.90, 0.91, 0.96), vec3(0.42, 0.22, 0.86), smoothstep(0.012, 0.008, abs(q.z - 0.225))) * (1.0 - 0.5 * junta); metal = 0.1; brillo = 0.8; rugos = 52.0; }
      else { alb = vec3(0.10, 0.20, 0.26); metal = 0.1; brillo = 0.6; rugos = 40.0; emis += energia * (1.0 + 0.18 * sin(uT * 5.0 - q.z * 22.0) + 3.4 * uArmaC.x + 0.9 * uArmaC.y); }`],
  ['      if (q.z > l - 0.005 && ra < 0.088) { alb = vec3(0.10, 0.18, 0.34); metal = 0.2; emis = vec3(0.25, 0.75, 1.0) * (0.35 + 0.65 * smoothstep(0.088, 0.03, ra)); }\n', ''],
  // La mochila lleva detrás el símbolo de reinicio, que delante va en el pecho; las bombonas, la punta morada y dos aros.
  ['      emis += vec3(0.13, 0.83, 0.93) * luz1 *', `      if (abs(pr.x) > 0.206) {
        float yb = abs(pr.y + 0.228); alb = mix(mix(vec3(0.94, 0.94, 0.99), vec3(0.45, 0.25, 0.90), smoothstep(0.108, 0.113, yb)), vec3(0.34, 0.36, 0.48), smoothstep(0.011, 0.007, abs(yb - 0.082)));
      } else if (pr.z < -0.36) {
        vec2 pm = vec2(-pr.x, pr.y + 0.215), pl = abs(pm) - vec2(0.140, 0.150); float dm = reinicio(pm), junta = abs(length(max(pl, 0.0)) + min(max(pl.x, pl.y), 0.0) - 0.022);
        alb *= 1.0 - 0.45 * smoothstep(0.0055, 0.002, junta); alb = mix(alb, vec3(0.07, 0.06, 0.17), smoothstep(0.106, 0.100, length(pm)) * 0.94);
        emis += uPecho * (smoothstep(0.004, -0.002, dm) * 1.9 + exp(-max(dm, 0.0) * 120.0) * 0.45);
      }
      emis += vec3(0.13, 0.83, 0.93) * luz1 *`],
];

// ------------------------------------------------------------------ la luz
const LUZ = [
  // La luz principal viene de donde está el Sol de la escena, un poco hacia la cámara para que la espalda no quede a oscuras.
  ['vec3 lKey = uCuerpoT * normalize(vec3(-0.55, 0.72, 0.62));', 'vec3 lKey = uCuerpoT * normalize(uSolV.w > 0.0 ? uSolV.xyz + vec3(-0.16, 0.40, 1.05) : vec3(-0.55, 0.72, 0.62));'],
  // Pelo: cada mecha nace en la coronilla (en la cola y la crin, a lo largo) y tiene relieve, brillo sedoso y pelusa en el borde.
  ['      float esp = pow(max(dot(n, hv), 0.0), rugos) * brillo;', `      float pelo = m < 1.5 ? mix(0.12, 1.0, smoothstep(0.34, 0.0, ph.z - HC.z)) : m > 15.5 ? 0.0 : m > 13.5 ? 0.2 : (m > 8.5 && m < 9.5) || (m > 10.5 && m < 11.5) ? 1.0 : 0.0, seda = 0.0, hondo = 0.5;
      if (pelo > 0.0) {
        bool enCola = m > 8.5 && m < 9.5, enCrin = m > 10.5 && m < 11.5; vec3 q = ph - HC, nq = enCola ? n : uCabezaT * n, c0, c1, bi, hebra; float ds;
        if (enCola) { hebra = eP; bi = cross(eP, rP); ds = 0.05 * 0.14; c0 = rP * 11.0 + eP * sP * 6.0; c1 = normalize(rP + bi * 0.05) * 11.0 + eP * sP * 6.0; }
        else if (enCrin) { vec2 yz = normalize(q.yz); bi = vec3(1.0, 0.0, 0.0); hebra = vec3(0.0, yz.y, -yz.x); ds = 0.004; c0 = vec3(q.x * 58.0, q.yz * 7.0); c1 = c0 + vec3(58.0 * ds, 0.0, 0.0); }
        else if (length(q) > 0.53) {
          mat3 oT = ph.x < 0.0 ? uOrejaIT : uOrejaDT; vec3 qo = oT * (ph - (ph.x < 0.0 ? OREJA_I : OREJA_D)); bi = transpose(oT) * vec3(1.0, 0.0, 0.0); hebra = transpose(oT) * vec3(0.0, 1.0, 0.0);
          ds = 0.004; c0 = vec3(qo.x * 54.0, qo.y * 13.0, step(0.0, qo.z) * 7.0); c1 = c0 + vec3(54.0 * ds, 0.0, 0.0); pelo *= 0.7 * smoothstep(0.53, 0.60, length(q));
        } else {
          float rp = max(length(q.xz), 0.05); vec3 dir = vec3(q.x, 0.0, q.z) / rp; bi = vec3(dir.z, 0.0, -dir.x); hebra = vec3(0.0, -1.0, 0.0); ds = 0.03 * rp;
          dir = normalize(dir + bi * (ruidoP(q * 9.0) - 0.5) * 0.20); c0 = dir * 30.0 + vec3(0.0, q.y * 24.0, 0.0); c1 = normalize(dir + bi * 0.03) * 30.0 + vec3(0.0, q.y * 24.0, 0.0); pelo *= smoothstep(0.53, 0.48, length(q));
        }
        vec2 fs = vec2(0.0); for (int k = uCero; k < 4; k++) { bool sobre = (k & 1) == 1, gruesa = k < 2; float x = ruidoP((sobre ? c1 : c0) * (gruesa ? 1.0 : 2.3) + (gruesa ? 0.0 : 5.0)) * (gruesa ? 0.62 : 0.38 * fina); if (sobre) fs.y += x; else fs.x += x; }
        hondo = fs.x + 0.19 * (1.0 - fina); vec3 g = bi * (fs.y - fs.x) * det / ds; nq = normalize(nq - (g - nq * dot(g, nq)) * (enCrin ? 0.010 : 0.0062) * pelo); hebra = normalize(hebra - nq * dot(hebra, nq) + nq * (hondo - 0.5) * 0.6);
        if (!enCola) { nq = transpose(uCabezaT) * nq; hebra = transpose(uCabezaT) * hebra; }
        n = nq; float tl = dot(hebra, lKey), tv = dot(hebra, v); seda = pow(max(sqrt(max(1.0 - tl * tl, 0.0)) * sqrt(max(1.0 - tv * tv, 0.0)) - tl * tv, 0.0), 22.0); alb *= mix(1.0, 0.80 + 0.30 * hondo, pelo);
      }
      ndl = dot(n, lKey); dif = clamp((ndl + 0.3) / 1.3, 0.0, 1.0) * mix(1.0, 0.46 + 0.54 * sombraP, smoothstep(-0.05, 0.25, ndl)); fil = clamp(dot(n, lFill) * 0.5 + 0.5, 0.0, 1.0);
      float esp = pow(max(dot(n, hv), 0.0), rugos) * brillo * (0.3 + 0.7 * sombraP);`],
  // Con el hombro de la salida cabe más luz. El relleno es la claridad azulada del planeta; a pie (`uDia`), la del cielo por arriba y la del suelo por abajo.
  ['vec3(1.0, 0.97, 0.93) * dif * 1.05 + vec3(0.42, 0.36, 0.85) * fil * 0.38 + vec3(0.25, 0.32, 0.5) * 0.25', 'vec3(1.0, 0.97, 0.92) * dif * 1.20 + mix(vec3(0.42, 0.52, 0.82) * fil * 0.44 + vec3(0.30, 0.33, 0.46) * 0.42, mix(vec3(0.50, 0.42, 0.34), vec3(0.76, 0.79, 0.90), n.y * 0.5 + 0.5) * 0.86, uDia)'],
  ['* rel * 0.55 * ao;', '* rel * (0.55 - 0.45 * uDia) * ao;'],
  // En los huecos la luz rebota entre superficies claras: la sombra tira a lila, no a gris.
  ['      col = alb * luz * mix(1.0, 0.25, metal) * ao;', '      col = alb * luz * mix(1.0, 0.25, metal) * mix(alb * vec3(0.44, 0.34, 0.62), vec3(1.0), ao);'],
  ['      col += alb * vec3(1.0, 0.7, 0.8) * pow(1.0 - abs(dot(n, v)), 2.0) * 0.12 *', `      col += (seda * (0.35 + 0.9 * hondo) * dif * 0.26 + alb * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.4) * (0.25 + dif) * 0.34) * vec3(1.0, 0.92, 0.92) * pelo;
      if (uSolV.w > 0.0 && m < 1.5) col += vec3(1.0, 0.40, 0.42) * pow(clamp(dot(rd, uCuerpoT * uSolV.xyz), 0.0, 1.0), 2.0) * smoothstep(0.50, 0.68, length(ph - HC)) * 0.40 * uSolV.w;   // las orejas, a contraluz
      luzPropia = emis * 0.5;
      col += alb * vec3(1.0, 0.7, 0.8) * pow(1.0 - abs(dot(n, v)), 2.0) * 0.12 *`],
  // El casco: una media luna de luz junto al borde del lado del Sol y su destello, en vez de la ventana de un estudio pegada a la cabeza.
  ['        float vent = smoothstep(0.30, 0.36, rv.y) * smoothstep(0.80, 0.74, rv.y) * smoothstep(-0.78, -0.70, rv.x) * smoothstep(-0.18, -0.26, rv.x) * step(0.0, rv.z);\n        float punto = smoothstep(0.975, 0.985, dot(rv, normalize(vec3(0.55, 0.62, 0.56))));',
    `        vec3 nv = transpose(uCuerpoT) * n; float ra = max(length(nv.xy), 1e-3), ca = dot(nv.xy / ra, normalize(uSolV.xy + vec2(-1e-3, 0.45)));
        float vent = smoothstep(0.80, 0.86, ra) * smoothstep(0.945, 0.90, ra) * smoothstep(0.76, 0.98, ca), punto = smoothstep(0.80, 0.85, ra) * smoothstep(0.92, 0.88, ra) * smoothstep(0.975, 0.995, -ca) * 0.5;`],
  ['vec3(1.0) * (vent * 0.85 + punto * 0.9)', 'vec3(1.0) * (vent * 0.60 + punto * 0.6)'],
  ['(smoothstep(0.945, 0.98, s) * 1.3 + pow(max(s, 0.0), 10.0) * 0.6 +', '(smoothstep(0.9935, 0.9985, s) * 1.6 + pow(max(s, 0.0), 90.0) * 0.40 +'],
  ['punto = max(punto, smoothstep(0.93, 0.98, s) * uSolV.w);', 'punto = max(punto, smoothstep(0.992, 0.9985, s) * uSolV.w); luzPropia += vec3(1.0, 0.86, 0.62) * smoothstep(0.9935, 0.9985, s) * uSolV.w * 3.0;'],
  // Lo que pasa del blanco no se corta aquí, sino con un hombro suave al sacarlo.
  ['  res.rgb = min(res.rgb, vec3(1.0));\n', ''],
];
const CAMBIOS = Object.freeze([...COMPILA_ANTES, ...FORMA, ...RECORRIDO, ...COLOR, ...LUZ]);
// En el marco de luz, el blanco puro se queda justo por debajo de lo que brilla: si no, la nariz y los guantes harían halo. Lo que alumbra
// por sí mismo (emblema, aros, luces, destello del casco) va aparte y sí lo hace.
const SALIDA = `uniform float uMarco;
vec3 hombro(vec3 c){ return mix(c, 0.70 + 0.30 * (1.0 - exp(-(c - 0.70) / 0.30)), step(0.70, c)); }
void main(){
  pintarla(); if (o.a < 0.004) discard;
  vec3 c = hombro(o.rgb / o.a); o = vec4((uMarco > 0.5 ? aLuz(c * vec3(0.885, 0.895, 0.91)) + luzPropia : c) * o.a, o.a);
}`;

/** Los cambios que ya no encuentran su sitio en el sombreador: si la mascota lo reescribe, la prueba lo dice. */
export const sinSitio = (fs) => CAMBIOS.filter(([de]) => !fs.includes(de)).map(([de]) => de);

/** El sombreador de Chispa para el juego, a partir del de la mascota. */
export const chispaDeJuego = (fs) => `${CAMBIOS.reduce((s, [de, a]) => s.replace(de, () => a), fs).replace('void main(){', `${GLSL_PELICULA}\nvoid pintarla(){`)}\n${SALIDA}`;
