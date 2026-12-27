// Chispa: fénec astronauta con cuerno de unicornio, modelado con campos de distancia (raymarching 3D).
// Todo el personaje es matemática: cada parte es una primitiva suave; el rig se controla con uniformes.

export const CHISPA_FS = `#version 300 es
precision highp float;
uniform vec4 uVista;          // rectángulo del viewport (px, origen abajo-izquierda)
uniform float uEscala;        // píxeles por unidad
uniform float uT;
uniform mat3 uCuerpoT;        // transpuesta de la rotación del cuerpo (vista -> cuerpo)
uniform mat3 uCabezaT;        // transpuesta de la rotación de la cabeza (cuerpo -> cabeza)
uniform vec3 uEstira;         // estirar/aplastar
uniform mat3 uOrejaIT, uOrejaDT;
uniform vec4 uOjos;           // párpado sup I, D, párpado inf I, D (0 abierto .. 1 cerrado)
uniform vec4 uCejas;          // ángulo I, D, altura I, D
uniform vec4 uMirada;         // pupila xy, tamaño, modo (0 normal, 1 espiral, 2 corazones, 3 estrellas)
uniform vec4 uBoca;           // apertura, sonrisa (-1..1), asimetría, modo (0 normal, 1 dientes, 2 lengua, 3 "o")
uniform vec3 uManoI, uManoD, uPieI, uPieD;
uniform vec4 uCola[6];
uniform vec4 uColaCaja;
uniform vec4 uCuerno;         // brillo, tono, chispa, -
uniform vec3 uPecho;          // color emisivo del emblema
uniform vec2 uPropulsor;
uniform float uRubor, uContorno, uSorpresaCasco;
uniform vec4 uTraje, uDetalle, uLuzTraje; // vista previa de aspectos: color y cuánto tiñe (0: traje original)
#ifdef ROPA                    // ropa de la Tierra: 1 montaña, 2 playa, 3 archipiélago, 4 bosque (chispaConRopa)
uniform float uPuesta;         // 0-1: cuánto lleva puesta la ropa; el casco se retira a la vez
#endif
uniform float uTele;           // 0-1: el telescopio, que sale tramo a tramo
uniform vec4 uSolV;            // luz del Sol del fondo: hacia dónde queda (marco de la vista) y cuánta
uniform vec4 uReflA[4];       // reflejos del visor: hacia dónde queda cada uno y su tamaño (0: ninguno)
uniform vec4 uReflB[4];       // su color y su forma: el rumbo de una nave, 10 un planeta, 20 con anillo
uniform float uFrio;          // 0-1: los reptilianos del ciclo cósmico la enfrían (más azul, gris y apagada)
// Reptilianos del ciclo cósmico (mascota/reptiles.js): el mismo personaje y el mismo rig, con otra anatomía y otro
// sombreado. Es un uniforme, así que la rama no cuesta nada a Chispa.
uniform float uReptil;        // 0 Chispa, 1 reptiliano
uniform vec3 uOjoRep;         // color de los ojos del reptiliano (verde ácido o ámbar)
uniform float uVisRep;        // la tripulación aparece y se desvanece con su nave
out vec4 o;

// ---------------------------------------------------------------- primitivas
float sdElipsoide(vec3 p, vec3 r){ float k0 = length(p / r); float k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
float sdCapsula(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float sdToro(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }
float sdCajaRed(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float sdConoY(vec3 p, float r1, float r2, float h){
  float b = (r1 - r2) / h; float a = sqrt(1.0 - b * b);
  vec2 q = vec2(length(p.xz), p.y);
  float k = dot(q, vec2(-b, a));
  if (k < 0.0) return length(q) - r1;
  if (k > a * h) return length(q - vec2(0.0, h)) - r2;
  return dot(q, vec2(a, b)) - r1;
}
float sdConoAB(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 ba = b - a; float l2 = dot(ba, ba); float rr = r1 - r2; float a2 = l2 - rr * rr; float il2 = 1.0 / l2;
  vec3 pa = p - a; float y = dot(pa, ba); float z = y - l2;
  vec3 xv = pa * l2 - ba * y; float x2 = dot(xv, xv); float y2 = y * y * l2; float z2 = z * z * l2;
  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
vec2 opU(vec2 a, vec2 b){ return a.x < b.x ? a : b; }

// ---------------------------------------------------------------- anatomía (marco de reposo)
const vec3 CUELLO = vec3(0.0, 0.02, 0.0);
const vec3 HC = vec3(0.0, 0.44, 0.0);              // centro de la cabeza
const vec3 OJO_I = HC + vec3(-0.172, 0.015, 0.33);
const vec3 OJO_D = HC + vec3(0.172, 0.015, 0.33);
const float R_OJO = 0.104;
const vec3 OREJA_I = HC + vec3(-0.25, 0.25, -0.04);
const vec3 OREJA_D = HC + vec3(0.25, 0.25, -0.04);
const vec3 CUERNO_B = HC + vec3(0.0, 0.335, 0.165);
const vec3 CUERNO_E = vec3(0.0, 0.9578, 0.2873);   // eje normalizado
const float CUERNO_L = 0.44;
const vec3 CASCO_C = HC + vec3(0.0, 0.02, 0.03);
const float CASCO_R = 0.60;
const vec3 HOMBRO_I = vec3(-0.27, -0.15, 0.0), HOMBRO_D = vec3(0.27, -0.15, 0.0);
const vec3 CADERA_I = vec3(-0.13, -0.47, 0.03), CADERA_D = vec3(0.13, -0.47, 0.03);
const vec3 BOQ_I = vec3(-0.12, -0.47, -0.34), BOQ_D = vec3(0.12, -0.47, -0.34);

// Material: 1 piel, 2 oreja interior, 3 ojo, 4 nariz, 5 cuerno, 6 traje, 7 metal, 8 guante/bota,
//           9 cola, 10 mochila, 11 tupé, 12 junta luminosa, 13 ceja, 14 párpado
vec3 enCabeza(vec3 p){ return uCabezaT * (p - CUELLO) + CUELLO; }

float sdOreja(vec3 q){
  // cono aplanado (frente = +z local)
  vec3 r = vec3(q.x, q.y, q.z / 0.36);
  return sdConoY(r, 0.17, 0.034, 0.57) * 0.40;
}

vec2 parpados(vec3 ph, vec2 r);
vec2 cabezaChispaResto(vec3 ph, vec2 r);
#ifdef ROPA
// ---------------------------------------------------------------- ropa de la Tierra
// 17 gorro o sombrero, 18 cinta y borlas, 19 bufanda, pañuelo o collar, 20 montura de las gafas de buceo, 21 tubo, 22 chaleco.
const vec3 EJE_GORRO = vec3(0.0, 0.9578, -0.2873);
vec2 ropaCabeza(vec3 ph){
  float f = (1.0 - uPuesta) * 0.12; vec3 q = ph - HC; vec2 r = vec2(1e9, 17.0);
  if (ROPA == 1) {
    float d = sdElipsoide(q, vec3(0.500, 0.440, 0.460)), y = dot(q, EJE_GORRO); d = max(d, 0.185 - y) - 0.012 + 0.006 * sin(atan(q.x, q.z + 0.05) * 34.0) * smoothstep(0.5, 0.2, y);
    r = vec2(d, 17.0);
    r = opU(r, vec2(max(sdElipsoide(q, vec3(0.525, 0.465, 0.485)), abs(y - 0.205) - 0.050) - 0.014, 18.0));
    vec3 b = q - vec3(0.0, 0.52, -0.20); r = opU(r, vec2(length(b) - 0.118 - 0.012 * sin(b.x * 60.0) * sin(b.y * 60.0) * sin(b.z * 60.0), 18.0));
  } else if (ROPA == 2 || ROPA == 4) {
    bool paja = ROPA == 2; float y = dot(q, EJE_GORRO) - 0.225, z = dot(q, vec3(0.0, 0.2873, 0.9578)), rr = length(vec2(q.x, z + 0.03)), ala = paja ? 0.70 : 0.63;
    float o = paja ? 0.012 * sin(atan(q.x, z) * 5.0) : 0.05 * smoothstep(0.25, 0.7, abs(q.x)), d = max(abs(y - o * smoothstep(0.40, 0.70, rr) + 0.03 * smoothstep(0.42, 0.70, rr)) - 0.012, rr - ala) * 0.8;
    d = max(d, 0.36 - rr);
    float copa = sdElipsoide(vec3(q.x, y - 0.02, z + 0.03), vec3(0.455, paja ? 0.27 : 0.30, 0.435)); if (!paja) copa = max(copa, -(length(vec2(q.x, y - 0.40)) - 0.13));
    r = vec2(min(d, max(copa, -y)) - 0.008, 17.0);
    r = opU(r, vec2(max(sdElipsoide(vec3(q.x, y - 0.02, z + 0.03), vec3(0.472, 0.30, 0.452)), abs(y - 0.055) - 0.038) - 0.006, 18.0));
  } else if (ROPA == 3) {
    // Gafas de buceo: solo la montura, para que se le sigan viendo los ojos; y el tubo a un lado.
    vec2 e = abs(q.xy - vec2(0.0, 0.025)) - vec2(0.225, 0.075); float caja = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.075; float d = max(abs(caja) - 0.020, abs(q.z - 0.375 + q.x * q.x * 0.9) - 0.075);
    r = vec2(d - 0.012, 20.0);
    float cinta = max(abs(sdElipsoide(q, vec3(0.478, 0.418, 0.438))) - 0.012, abs(q.y - 0.03) - 0.032); r = opU(r, vec2(max(cinta, q.z - 0.30), 20.0));
    vec3 t = vec3(-q.x, q.yz); float tu = min(sdCapsula(t, vec3(0.46, -0.10, 0.22), vec3(0.50, 0.42, 0.10), 0.034), sdCapsula(t, vec3(0.46, -0.10, 0.22), vec3(0.25, -0.24, 0.36), 0.030)); r = opU(r, vec2(tu, 21.0));
  }
  r.x += f; return r;
}
vec2 ropaCuerpo(vec3 p){
  float f = (1.0 - uPuesta) * 0.12; vec2 r = vec2(1e9, 19.0);
  if (ROPA == 1) {
    float a = atan(p.x, p.z), d = sdToro(p - vec3(0.0, -0.005, 0.02), vec2(0.285, 0.095)) + 0.006 * sin(a * 26.0 + p.y * 30.0);
    d = smin(d, sdCajaRed(p - vec3(0.15, -0.27, 0.315 - (p.y + 0.27) * 0.05), vec3(0.075, 0.20, 0.035), 0.03), 0.04); r = vec2(d, 19.0);
  } else if (ROPA == 2) {
    float a = atan(p.x, p.z), n = 15.0, k = (floor(a / 6.2832 * n) + 0.5) / n * 6.2832; vec3 c = vec3(sin(k) * 0.325, -0.035 - 0.115 * max(0.0, cos(k)), 0.02 + cos(k) * 0.325), q = p - c;
    r = vec2((length(q) - 0.070 - 0.016 * cos(atan(q.y, dot(q, vec3(cos(k), 0.0, -sin(k)))) * 5.0)) * 0.7, 19.0);
  } else if (ROPA == 3) {
    float d = sdElipsoide(p - vec3(0.0, -0.255, 0.0), vec3(0.365, 0.285, 0.325)); d = max(d, 0.045 - abs(p.x) - step(p.z, 0.0)); d = max(d, p.y + 0.055); d = max(d, 0.13 - length(p - vec3(sign(p.x) * 0.36, -0.15, 0.0)));
    r = vec2(d - 0.012, 22.0); float cinta = max(max(sdElipsoide(p - vec3(0.0, -0.255, 0.0), vec3(0.385, 0.30, 0.345)), abs(abs(p.y + 0.27) - 0.075) - 0.018), 0.13 - length(p - vec3(sign(p.x) * 0.36, -0.15, 0.0))); r = opU(r, vec2(cinta, 18.0));
  } else if (ROPA == 4) {
    float d = sdToro(p - vec3(0.0, 0.0, 0.02), vec2(0.285, 0.072)); vec2 q = vec2(abs(p.x), p.y + 0.04); float pico = max(max(q.x * 0.80 - (q.y + 0.20) * 0.62, q.y), -(q.y + 0.22)); d = smin(d, max(pico, abs(p.z - 0.325 + p.x * p.x * 1.2) - 0.022), 0.03);
    r = vec2(d, 19.0); r = opU(r, vec2(length(p - vec3(0.0, -0.06, 0.365)) - 0.040, 18.0));
  }
  r.x += f; return r;
}
#endif
vec2 mapaCabeza(vec3 ph){
  // cráneo + mejillas esponjosas + hocico
  float d = sdElipsoide(ph - HC, vec3(0.465, 0.405, 0.425));
  d = smin(d, sdElipsoide(ph - (HC + vec3(-0.25, -0.13, 0.12)), vec3(0.215, 0.165, 0.19)), 0.09);
  d = smin(d, sdElipsoide(ph - (HC + vec3(0.25, -0.13, 0.12)), vec3(0.215, 0.165, 0.19)), 0.09);
  d = smin(d, sdElipsoide(ph - (HC + vec3(0.0, -0.125, 0.33)), vec3(0.145, 0.105, 0.125)), 0.07);
  // orejas gigantes de fénec, fundidas con el cráneo
  d = smin(d, sdOreja(uOrejaIT * (ph - OREJA_I)), 0.035);
  d = smin(d, sdOreja(uOrejaDT * (ph - OREJA_D)), 0.035);
  vec2 r = vec2(d, 1.0);
  // nariz
  r = opU(r, vec2(sdElipsoide(ph - (HC + vec3(0.0, -0.085, 0.452)), vec3(0.05, 0.034, 0.03)), 4.0));
  // ojos
  r = opU(r, vec2(length(ph - OJO_I) - R_OJO, 3.0));
  r = opU(r, vec2(length(ph - OJO_D) - R_OJO, 3.0));
  r = parpados(ph, r);
  // cejas
  for (int i = 0; i < 2; i++) {
    float lado = i == 0 ? -1.0 : 1.0;
    float ang = (i == 0 ? uCejas.x : uCejas.y);
    float alt = (i == 0 ? uCejas.z : uCejas.w);
    vec3 c = (i == 0 ? OJO_I : OJO_D) + vec3(lado * 0.005, 0.138 + alt * 0.04, 0.035);
    vec3 dir = vec3(-lado * cos(ang), -sin(ang), 0.0);   // de fuera hacia dentro: ángulo > 0 = ceño
    r = opU(r, vec2(sdCapsula(ph, c - dir * 0.05, c + dir * 0.05, 0.0175), 13.0));
  }
  r = cabezaChispaResto(ph, r);
#ifdef ROPA
  r = opU(r, ropaCabeza(ph));
#endif
  return r;
}
// párpados (superior baja con el parpadeo; inferior sube al sonreír). Inclinados por la ceja.
vec2 parpados(vec3 ph, vec2 r){
  for (int i = 0; i < 2; i++) {
    float lado = i == 0 ? -1.0 : 1.0;
    vec3 q = ph - (i == 0 ? OJO_I : OJO_D);
    float sup = i == 0 ? uOjos.x : uOjos.y;
    float inf = i == 0 ? uOjos.z : uOjos.w;
    float ang = -(i == 0 ? uCejas.x : uCejas.y) * 0.55 * lado;
    vec3 n = vec3(sin(ang), cos(ang), 0.0);
    // párpado superior con borde curvo; el inferior sube en arco (ojos felices "^") y se une al
    // superior cuando el ojo se cierra del todo
    float hs = mix(0.135, -0.03, sup);
    float xn = clamp(q.x / R_OJO, -1.0, 1.0), arco = 1.0 - xn * xn;
    float hi = max(mix(-0.14, 0.03, inf), hs - (1.0 - sup) * 0.32);
    float casco = length(q) - (R_OJO + 0.012);
    float pSup = max(casco, (hs - arco * 0.018 * sup) - dot(q, n));
    float pInf = max(casco, q.y - hi - arco * 0.05 * inf);
    r = opU(r, vec2(min(pSup, pInf), 14.0));
  }
  return r;
}
vec2 cabezaChispaResto(vec3 ph, vec2 r){
  // tupé de crin arcoíris alrededor de la base del cuerno
  float tu = length(ph - (HC + vec3(-0.095, 0.36, 0.12))) - 0.085;
  tu = smin(tu, length(ph - (HC + vec3(0.0, 0.395, 0.085))) - 0.088, 0.05);
  tu = smin(tu, length(ph - (HC + vec3(0.095, 0.36, 0.12))) - 0.08, 0.05);
  tu = smin(tu, length(ph - (HC + vec3(0.0, 0.33, 0.20))) - 0.07, 0.05);
  r = opU(r, vec2(tu, 11.0));
  // cuerno espiral
  vec3 qc = ph - CUERNO_B;
  vec3 e = CUERNO_E;
  vec3 ux = normalize(cross(e, vec3(1.0, 0.0, 0.0)));
  vec3 uy = cross(e, ux);
  vec3 lc = vec3(dot(qc, ux), dot(qc, e), dot(qc, uy));
  float h = clamp(lc.y / CUERNO_L, 0.0, 1.0);
  float giro = atan(lc.z, lc.x);
  float estria = 0.0075 * (1.0 - h) * sin(giro * 2.0 + lc.y * 42.0);
  r = opU(r, vec2(sdConoY(lc, 0.068, 0.010, CUERNO_L) * 0.8 - estria, 5.0));
  // collar del casco
#ifdef ROPA
  r = opU(r, vec2(sdToro(ph - vec3(0.0, 0.0, 0.03), vec2(0.37, 0.052)) + uPuesta * 0.10, 7.0));
#else
  r = opU(r, vec2(sdToro(ph - vec3(0.0, 0.0, 0.03), vec2(0.37, 0.052)), 7.0));
#endif
  return r;
}

vec2 mapaCuerpo(vec3 p){
  // torso con traje
  float d = sdElipsoide(p - vec3(0.0, -0.27, 0.0), vec3(0.305, 0.30, 0.265));
  vec2 r = vec2(d, 6.0);
  // brazos y guantes
  r = opU(r, vec2(sdCapsula(p, HOMBRO_I, uManoI, 0.07), 6.0));
  r = opU(r, vec2(sdCapsula(p, HOMBRO_D, uManoD, 0.07), 6.0));
  r = opU(r, vec2(length(p - uManoI) - 0.083, 8.0));
  r = opU(r, vec2(length(p - uManoD) - 0.083, 8.0));
  // piernas y botas
  r = opU(r, vec2(sdCapsula(p, CADERA_I, uPieI, 0.074), 6.0));
  r = opU(r, vec2(sdCapsula(p, CADERA_D, uPieD, 0.074), 6.0));
  r = opU(r, vec2(sdElipsoide(p - uPieI - vec3(0.0, -0.01, 0.02), vec3(0.092, 0.072, 0.11)), 8.0));
  r = opU(r, vec2(sdElipsoide(p - uPieD - vec3(0.0, -0.01, 0.02), vec3(0.092, 0.072, 0.11)), 8.0));
  // mochila propulsora
  r = opU(r, vec2(sdCajaRed(p - vec3(0.0, -0.21, -0.31), vec3(0.225, 0.22, 0.10), 0.07), 10.0));
  vec3 qb = p - BOQ_I; float bi = max(length(qb.xz) - 0.055, abs(qb.y) - 0.055) - 0.008;
  qb = p - BOQ_D; float bd = max(length(qb.xz) - 0.055, abs(qb.y) - 0.055) - 0.008;
  r = opU(r, vec2(min(bi, bd), 7.0));
#ifdef ROPA
  r = opU(r, ropaCuerpo(p));
#endif
  return r;
}

// ---------------------------------------------------------------- reptiliano
// Mismo esqueleto (cabeza, ojos, hombros y caderas en los mismos sitios) para reutilizar el rig: cráneo alto que se
// alarga hacia atrás, hocico largo con mandíbula marcada, arcos sobre los ojos, cresta de púas y cuernos en las sienes.
// Material 15: hueso de la cresta y los cuernos.
vec2 mapaCabezaRep(vec3 ph){
  float d = sdElipsoide(ph - (HC + vec3(0.0, 0.08, -0.06)), vec3(0.30, 0.42, 0.40));
  d = smin(d, sdElipsoide(ph - (HC + vec3(0.0, 0.24, -0.28)), vec3(0.20, 0.30, 0.30)), 0.12);
  d = smin(d, sdElipsoide(ph - (HC + vec3(0.0, -0.10, 0.27)), vec3(0.19, 0.145, 0.31)), 0.10);
  d = smin(d, sdElipsoide(ph - (HC + vec3(0.0, -0.205, 0.17)), vec3(0.18, 0.075, 0.27)), 0.06);
  for (int i = 0; i < 2; i++) {
    float lado = i == 0 ? -1.0 : 1.0;
    vec3 o = i == 0 ? OJO_I : OJO_D;
    d = smin(d, sdCapsula(ph, o + vec3(-lado * 0.07, 0.105, -0.03), o + vec3(lado * 0.10, 0.075, -0.01), 0.045), 0.04);
  }
  vec2 r = vec2(d, 1.0);
  float pu = 1e9;
  for (int i = 0; i < 4; i++) {
    float f = float(i) / 3.0;
    vec3 b = HC + vec3(0.0, 0.43 - f * 0.02, 0.02 - f * 0.40);
    pu = min(pu, sdConoAB(ph, b, b + vec3(0.0, 0.19 - f * 0.05, -0.11), 0.055, 0.006));
  }
  vec3 qs = vec3(abs(ph.x), ph.y, ph.z);
  pu = min(pu, sdConoAB(qs, HC + vec3(0.21, 0.24, -0.06), HC + vec3(0.37, 0.44, -0.34), 0.05, 0.007));
  r = opU(r, vec2(pu, 15.0));
  r = opU(r, vec2(length(ph - OJO_I) - R_OJO * 0.92, 3.0));
  r = opU(r, vec2(length(ph - OJO_D) - R_OJO * 0.92, 3.0));
  r = parpados(ph, r);
  // gorguera alta de la túnica
  r = opU(r, vec2(sdToro(ph - vec3(0.0, 0.0, -0.02), vec2(0.30, 0.045)), 7.0));
  return r;
}
vec2 mapaCuerpoRep(vec3 p){
  float d = sdElipsoide(p - vec3(0.0, -0.27, 0.0), vec3(0.26, 0.33, 0.22));
  d = smin(d, sdElipsoide(p - vec3(0.0, -0.07, -0.03), vec3(0.34, 0.12, 0.18)), 0.10);
  vec2 r = vec2(d, 6.0);
  r = opU(r, vec2(sdCapsula(p, vec3(0.0, -0.04, 0.0), vec3(0.0, 0.18, 0.02), 0.095), 1.0));
  r = opU(r, vec2(sdCapsula(p, HOMBRO_I, uManoI, 0.052), 1.0));
  r = opU(r, vec2(sdCapsula(p, HOMBRO_D, uManoD, 0.052), 1.0));
  // manos con garras: palma y tres dedos en punta hacia delante y abajo
  for (int i = 0; i < 2; i++) {
    vec3 m = i == 0 ? uManoI : uManoD;
    float g = length(p - m) - 0.058;
    for (int k = 0; k < 3; k++) { float a = (float(k) - 1.0) * 0.045; g = smin(g, sdConoAB(p, m + vec3(a, -0.02, 0.03), m + vec3(a * 1.6, -0.10, 0.10), 0.022, 0.003), 0.02); }
    r = opU(r, vec2(g, 8.0));
  }
  r = opU(r, vec2(sdCapsula(p, CADERA_I, uPieI, 0.065), 1.0));
  r = opU(r, vec2(sdCapsula(p, CADERA_D, uPieD, 0.065), 1.0));
  r = opU(r, vec2(sdElipsoide(p - uPieI - vec3(0.0, -0.015, 0.05), vec3(0.075, 0.055, 0.14)), 8.0));
  r = opU(r, vec2(sdElipsoide(p - uPieD - vec3(0.0, -0.015, 0.05), vec3(0.075, 0.055, 0.14)), 8.0));
  return r;
}

float colaD(vec3 p, out float s){
  float d = 1e9; s = 0.0;
  for (int i = 0; i < 5; i++) {
    float di = sdConoAB(p, uCola[i].xyz, uCola[i + 1].xyz, uCola[i].w, uCola[i + 1].w);
    if (di < d) { s = (float(i) + 0.5) / 5.0; }
    d = smin(d, di, 0.06);
  }
  return d;
}

// Telescopio de tres tramos, del visor hacia delante.
const vec3 TELE_P = vec3(0.13, 0.40, 0.60);
const float TELE_L = 0.66;
float telescopio(vec3 p){
  vec3 q = p - TELE_P; q.y -= q.z * 0.05;
  float l = uTele * TELE_L, ra = length(q.xy);
  float d = min(max(ra - 0.056, abs(q.z - l * 0.2) - l * 0.2 - 0.03), min(max(ra - 0.076, abs(q.z - l * 0.52) - l * 0.18), max(ra - 0.098, abs(q.z - l * 0.85) - l * 0.17)));
  d = min(d, max(ra - 0.080, abs(q.z + 0.025) - 0.02));
  d = min(d, max(ra - 0.112, abs(q.z - l) - 0.018));
  return d - 0.005;
}
vec2 mapa(vec3 pb){
  vec3 p = pb / uEstira;
  float k = min(uEstira.x, min(uEstira.y, uEstira.z));
  vec3 ph = enCabeza(p);
  vec2 r = vec2(1e9, 0.0);
  float bc = length(ph - (HC + vec3(0.0, 0.25, 0.0))) - 1.05;
  bool rep = uReptil > 0.5;
  r = bc > 0.08 ? vec2(bc, 1.0) : rep ? mapaCabezaRep(ph) : mapaCabeza(ph);
  float bb = length(p - vec3(0.0, -0.30, -0.05)) - 0.95;
  r = opU(r, bb > 0.08 ? vec2(bb, 6.0) : rep ? mapaCuerpoRep(p) : mapaCuerpo(p));
  float bt = length(p - uColaCaja.xyz) - uColaCaja.w;
  if (!rep && bt < 0.08) { float s; float dc = colaD(p, s); r = opU(r, vec2(dc + sin(s * 60.0 + uT * 2.0) * 0.004, 9.0)); }
  else if (!rep) r = opU(r, vec2(bt, 9.0));
  if (uTele > 0.0) r = opU(r, vec2(telescopio(p), 16.0));
  r.x *= k;
  return r;
}

#ifdef ROPA
// En bucle y con un límite que no se conoce al compilar: así la geometría vestida entra una vez en el programa y no diez.
uniform int uCero;
vec3 normal(vec3 p){
  vec3 n = vec3(0.0); for (int i = uCero; i < 4; i++) { vec3 e = 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0); n += e * mapa(p + 0.0012 * e).x; }
  return normalize(n);
}
float oclusion(vec3 p, vec3 n){
  float occ = 0.0, sca = 1.0; for (int i = uCero; i < 5; i++) { float h = 0.012 + 0.07 * float(i) / 4.0; occ += (h - mapa(p + h * n).x) * sca; sca *= 0.82; }
  return clamp(1.0 - 2.6 * occ, 0.0, 1.0);
}
#else
vec3 normal(vec3 p){
  const vec2 e = vec2(1.0, -1.0) * 0.0009;
  return normalize(e.xyy * mapa(p + e.xyy).x + e.yyx * mapa(p + e.yyx).x + e.yxy * mapa(p + e.yxy).x + e.xxx * mapa(p + e.xxx).x);
}
float oclusion(vec3 p, vec3 n){
  float occ = 0.0, sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.012 + 0.07 * float(i) / 4.0;
    occ += (h - mapa(p + h * n).x) * sca;
    sca *= 0.82;
  }
  return clamp(1.0 - 2.6 * occ, 0.0, 1.0);
}

#endif

// ---------------------------------------------------------------- color
vec3 arcoiris(float x){
  // crin de unicornio en tonos pastel
  vec3 c0 = vec3(1.00, 0.62, 0.78), c1 = vec3(1.00, 0.80, 0.62), c2 = vec3(1.00, 0.95, 0.62), c3 = vec3(0.62, 0.95, 0.80), c4 = vec3(0.62, 0.84, 1.00), c5 = vec3(0.80, 0.68, 1.00);
  x = fract(x) * 6.0;
  if (x < 1.0) return mix(c0, c1, x);
  if (x < 2.0) return mix(c1, c2, x - 1.0);
  if (x < 3.0) return mix(c2, c3, x - 2.0);
  if (x < 4.0) return mix(c3, c4, x - 3.0);
  if (x < 5.0) return mix(c4, c5, x - 4.0);
  return mix(c5, c0, x - 5.0);
}
vec3 entorno(vec3 d){
  float y = d.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.05, 0.05, 0.12), vec3(0.30, 0.26, 0.62), smoothstep(0.1, 1.0, y));
  c += vec3(0.13, 0.83, 0.93) * pow(max(0.0, dot(d, normalize(vec3(0.9, 0.1, 0.3)))), 6.0) * 1.1;
  c += vec3(0.94, 0.55, 0.95) * pow(max(0.0, dot(d, normalize(vec3(-0.9, -0.1, 0.3)))), 6.0) * 0.8;
  return c;
}
float sdSeg2(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float sdCorazon(vec2 p){
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  return sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float sdEstrella5(vec2 p, float r, float rf){
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

#ifdef ROPA
// Color de la ropa. m: material; q: punto respecto a la cabeza o al cuerpo.
vec3 colorRopa(float m, vec3 q, vec3 p){
  float an = atan(q.x, q.z + 0.03), y = dot(q, EJE_GORRO);
  if (m < 17.5) {
    if (ROPA == 1) { float z = abs(fract(an * 4.4563) - 0.5) * 0.05; return mix(vec3(0.80, 0.10, 0.16), vec3(0.98, 0.95, 0.90), smoothstep(0.012, 0.006, abs(y - 0.33 - z))); }
    if (ROPA == 2) return mix(vec3(0.78, 0.56, 0.26), vec3(1.0, 0.86, 0.54), 0.5 + 0.5 * sin(length(vec2(q.x, q.z)) * 150.0) * sin(an * 60.0));
    return vec3(0.50, 0.37, 0.20) * (0.9 + 0.2 * sin(q.x * 90.0) * sin(q.z * 90.0));
  }
  if (m < 18.5) { if (ROPA == 1) return vec3(0.98, 0.95, 0.90); if (ROPA == 2) return vec3(0.95, 0.22, 0.42); if (ROPA == 3) return vec3(0.96, 0.96, 0.92); return p.y < 0.0 ? vec3(0.90, 0.66, 0.25) : vec3(0.22, 0.13, 0.07); }
  if (m < 19.5) {
    if (ROPA == 1) return mix(vec3(0.80, 0.10, 0.16), vec3(0.98, 0.95, 0.90), step(0.5, fract(p.y < -0.13 ? p.y * 9.0 : atan(p.x, p.z) * 2.55)));
    if (ROPA == 2) { float k = floor(atan(p.x, p.z) / 6.2832 * 15.0); return k == floor(k / 3.0) * 3.0 ? vec3(1.0, 0.30, 0.50) : mod(k, 3.0) == 1.0 ? vec3(1.0, 0.82, 0.25) : vec3(1.0, 0.96, 0.94); }
    vec2 g = fract(p.xy * 17.0) - 0.5; return mix(vec3(0.82, 0.20, 0.12), vec3(1.0, 0.93, 0.80), smoothstep(0.20, 0.12, length(g)));
  }
  if (m < 20.5) return vec3(0.10, 0.62, 0.78); if (m < 21.5) return mix(vec3(1.0, 0.82, 0.12), vec3(1.0, 0.35, 0.15), step(0.30, q.y)); return vec3(1.0, 0.42, 0.10);
}
// La tela del traje bajo la ropa: abrigo, camisa de flores, neopreno o camisa de explorar.
vec3 telaTraje(vec3 alb, float m, vec3 p){
  vec3 c = alb; bool pierna = p.y < -0.44;
  if (m < 6.5) {
    if (ROPA == 1) c = pierna ? vec3(0.13, 0.20, 0.36) : vec3(0.16, 0.42, 0.66) * (0.72 + 0.28 * abs(sin(p.y * 32.0)));
    if (ROPA == 2) { vec2 g = vec2(atan(p.x, p.z) * 3.2, p.y * 9.0), i = floor(g), f = fract(g) - 0.5; float a = atan(f.y, f.x); c = pierna ? vec3(0.98, 0.90, 0.72) : mix(vec3(0.05, 0.62, 0.66), mod(i.x + i.y, 2.0) < 1.0 ? vec3(1.0, 0.95, 0.88) : vec3(1.0, 0.55, 0.40), smoothstep(0.03, -0.03, length(f) - 0.24 - 0.09 * cos(a * 5.0))); }
    if (ROPA == 3) c = mix(vec3(0.05, 0.16, 0.34), vec3(0.10, 0.75, 0.80), smoothstep(0.012, 0.004, abs(abs(p.x) - 0.34) - 0.006));
    if (ROPA == 4) c = pierna ? vec3(0.34, 0.26, 0.15) : vec3(0.40, 0.44, 0.22);
  } else if (m < 8.5) c = ROPA == 1 ? (p.y < -0.56 ? vec3(0.36, 0.20, 0.10) : vec3(0.80, 0.10, 0.16)) : ROPA == 2 ? vec3(1.0, 0.955, 0.915) : ROPA == 3 ? (p.y < -0.56 ? vec3(1.0, 0.82, 0.12) : vec3(1.0, 0.955, 0.915)) : (p.y < -0.56 ? vec3(0.33, 0.19, 0.09) : vec3(0.62, 0.44, 0.22));
  else c = ROPA == 4 ? vec3(0.45, 0.28, 0.13) : ROPA == 1 ? vec3(0.95, 0.55, 0.12) : alb;
  return mix(alb, c, uPuesta);
}
#endif
vec3 colorOjo(vec3 ph, vec3 n, vec3 rd, float lado, vec3 lKey){
  vec3 c = lado < 0.0 ? OJO_I : OJO_D;
  vec3 e = normalize(ph - c);
  vec3 g = normalize(vec3(uMirada.x * 0.55 + lado * 0.08, uMirada.y * 0.5 + 0.02, 1.0));
  float ang = acos(clamp(dot(e, g), -1.0, 1.0));
  // coordenadas 2D sobre el ojo para patrones
  vec3 ux = normalize(cross(vec3(0.0, 1.0, 0.0), g)), uy = cross(g, ux);
  vec2 uv = vec2(dot(e, ux), dot(e, uy)) / (1.0 + dot(e, g));
  vec3 col = vec3(0.035, 0.03, 0.09);
  float iris = 0.62, pupila = 0.30 * uMirada.z;
  if (uMirada.w < 0.5) {
    if (ang < iris) {
      float t = ang / iris;
      vec3 ci = mix(vec3(0.16, 0.78, 0.92), vec3(0.42, 0.20, 0.88), smoothstep(-0.4, 0.5, uv.y));
      ci *= 0.55 + 0.45 * (0.5 + 0.5 * sin(atan(uv.y, uv.x) * 22.0)) * t;
      col = mix(ci, vec3(0.05, 0.03, 0.12), smoothstep(0.82, 1.0, t));
      col = mix(vec3(0.015, 0.01, 0.04), col, smoothstep(pupila - 0.03, pupila + 0.01, ang));
    }
  } else if (uMirada.w < 1.5) {
    float a = atan(uv.y, uv.x), rr = length(uv);
    float s = sin(a + rr * 34.0 - uT * 9.0);
    col = mix(vec3(0.05, 0.03, 0.12), vec3(0.85, 0.75, 1.0), smoothstep(-0.2, 0.2, s) * smoothstep(0.75, 0.6, rr));
  } else if (uMirada.w < 2.5) {
    float h = sdCorazon(vec2(uv.x, -uv.y + 0.05) * 1.7 * vec2(1.0, -1.0) + vec2(0.0, 0.55));
    col = mix(col, vec3(1.0, 0.36, 0.62), smoothstep(0.03, -0.02, h));
    col += vec3(1.0, 0.5, 0.75) * smoothstep(0.1, 0.0, abs(h)) * 0.35;
  } else {
    float h = sdEstrella5(uv * 1.6, 0.55, 0.45);
    col = mix(col, vec3(1.0, 0.92, 0.45), smoothstep(0.03, -0.02, h));
  }
  // destellos: reflejo real de las luces + brillo pintado (mirada viva)
  vec3 rf = reflect(rd, n);
  float d1 = dot(rf, normalize(vec3(-0.42, 0.55, 0.72)));
  float d2 = dot(rf, normalize(vec3(0.45, -0.35, 0.82)));
  col += vec3(1.0) * smoothstep(0.935, 0.955, d1) * 1.25;
  col += vec3(0.85, 0.95, 1.0) * smoothstep(0.982, 0.99, d2) * 0.9;
  col += entorno(rf) * 0.10;
  return col;
}

// Ojo reptiliano: iris luminoso con vetas, pupila de rendija vertical (se estrecha con uMirada.z) y anillo oscuro.
vec3 colorOjoRep(vec3 ph, vec3 n, vec3 rd, float lado){
  vec3 c = lado < 0.0 ? OJO_I : OJO_D;
  vec3 e = normalize(ph - c);
  vec3 g = normalize(vec3(uMirada.x * 0.55 + lado * 0.08, uMirada.y * 0.5 + 0.02, 1.0));
  vec3 ux = normalize(cross(vec3(0.0, 1.0, 0.0), g)), uy = cross(g, ux);
  vec2 uv = vec2(dot(e, ux), dot(e, uy)) / (1.0 + dot(e, g));
  float r = length(uv);
  vec3 col = uOjoRep * (0.75 + 0.7 * smoothstep(0.6, 0.0, r));
  col *= 0.72 + 0.28 * sin(atan(uv.y, uv.x) * 18.0 + r * 30.0);
  float ancho = 0.045 * uMirada.z * (1.0 - smoothstep(0.0, 0.55, abs(uv.y)));
  col = mix(vec3(0.0), col, smoothstep(-0.008, 0.012, abs(uv.x) - ancho));
  col = mix(col, vec3(0.015, 0.02, 0.01), smoothstep(0.58, 0.78, r));
  vec3 rf = reflect(rd, n);
  col += vec3(1.0) * smoothstep(0.94, 0.96, dot(rf, normalize(vec3(-0.42, 0.55, 0.72)))) * 0.7;
  return col * 1.5;
}

// ---------------------------------------------------------------- render
float rayoSegmento(vec3 ro, vec3 rd, vec3 a, vec3 b, out float s){
  vec3 ba = b - a, oa = ro - a;
  float baba = dot(ba, ba), bard = dot(ba, rd), baoa = dot(ba, oa), rdoa = dot(rd, oa);
  float den = baba - bard * bard;
  float tt = den > 1e-6 ? (baoa * bard - rdoa * baba) / den : 0.0;
  tt = max(tt, 0.0);
  s = clamp((baoa + tt * bard) / baba, 0.0, 1.0);
  vec3 pr = ro + rd * tt, ps = a + ba * s;
  return length(pr - ps);
}

void main(){
  vec2 pix = gl_FragCoord.xy - uVista.xy - uVista.zw * 0.5;
  vec2 uv = pix / uEscala;
  const float DCAM = 9.0;
  vec3 roV = vec3(0.0, 0.0, DCAM);
  vec3 rdV = normalize(vec3(uv, -DCAM));
  vec3 ro = uCuerpoT * roV, rd = uCuerpoT * rdV;
  vec3 lKey = uCuerpoT * normalize(vec3(-0.55, 0.72, 0.62));
  vec3 lRel = uCuerpoT * normalize(vec3(0.75, 0.25, -0.55));
  vec3 lFill = uCuerpoT * normalize(vec3(0.5, -0.65, 0.45));
  float pixU = 1.0 / uEscala;

  // esfera envolvente del personaje
  vec3 bc = vec3(0.0, 0.15, -0.05);
  float B = dot(ro - bc, rd), C = dot(ro - bc, ro - bc) - 1.75 * 1.75;
  float disc = B * B - C;
  vec4 res = vec4(0.0);
  float t = 0.0, tFin = -1.0;
  if (disc > 0.0) { t = max(0.0, -B - sqrt(disc)); tFin = -B + sqrt(disc); }
  bool toco = false; vec2 h = vec2(0.0); float dmin = 1e9, tdmin = 0.0;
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
    vec3 n = normal(p);
    vec3 v = -rd;
    vec3 pr = p / uEstira;          // marco de reposo
    vec3 ph = enCabeza(pr);
    float ao = oclusion(p, n);
    float ndl = dot(n, lKey);
    float dif = clamp((ndl + 0.3) / 1.3, 0.0, 1.0);
    float rel = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 2.5) * clamp(dot(n, lRel) * 0.5 + 0.6, 0.0, 1.0);
    float fil = clamp(dot(n, lFill) * 0.5 + 0.5, 0.0, 1.0);
    vec3 hv = normalize(lKey + v);
    float m = h.y;
    vec3 alb = vec3(1.0); float brillo = 0.15, rugos = 24.0; vec3 emis = vec3(0.0); float metal = 0.0;
    bool rep = uReptil > 0.5;
    if (rep) {
      // escamas: celdas desplazadas en filas; vientre y garganta más claros; dorso casi negro con verde
      vec3 q = m < 1.5 || m > 8.5 && m < 9.5 ? (m < 1.5 && length(ph - HC) < 0.75 ? ph : pr) : pr;
      vec2 ce = vec2(q.x * 26.0 + q.z * 9.0, q.y * 30.0);
      ce.x += step(1.0, mod(floor(ce.y), 2.0)) * 0.5;
      float escama = smoothstep(0.30, 0.48, length(fract(ce) - 0.5));
      vec3 dorso = vec3(0.055, 0.085, 0.060), vientre = vec3(0.30, 0.31, 0.17);
      float claro = smoothstep(0.05, 0.25, ph.z - HC.z) * smoothstep(-0.05, -0.22, ph.y - HC.y);
      if (m < 1.5 || (m > 8.5 && m < 9.5) || (m > 12.5 && m < 14.5)) {
        alb = mix(dorso, vientre, claro) * (1.0 - escama * 0.55);
        brillo = 0.35; rugos = 28.0;
        // boca: rendija a lo largo del hocico; con la risa se abre y enseña los dientes
        vec2 mq = (ph - (HC + vec3(0.0, -0.19, 0.0))).xy;
        float frente = smoothstep(0.32, 0.42, ph.z - HC.z);
        float abre = uBoca.x;
        float linea = smoothstep(0.007, 0.003, abs(mq.y + mq.x * mq.x * 0.6 * uBoca.y)) * step(abs(mq.x), 0.13);
        if (abre > 0.03) {
          vec2 rad = vec2(0.115, 0.012 + 0.06 * abre);
          float eb = length((mq - vec2(0.0, -rad.y * 0.6)) / rad);
          if (eb < 1.0) {
            vec3 dentro = vec3(0.22, 0.02, 0.04);
            float diente = step(0.5, fract(mq.x * 42.0)) * step(rad.y * 0.45, abs(mq.y + rad.y * 0.6));
            alb = mix(alb, mix(dentro, vec3(0.82, 0.80, 0.62), diente), frente);
            emis += uOjoRep * (1.0 - diente) * 0.25 * abre * frente;
            linea = 0.0;
          }
        }
        alb = mix(alb, vec3(0.01, 0.015, 0.01), linea * frente);
      } else if (m < 3.5) {
        col = colorOjoRep(ph, uCabezaT * n, uCabezaT * rd, ph.x < 0.0 ? -1.0 : 1.0);
        res = vec4(col, 1.0);
      } else if (m < 6.5) {
        // túnica negra violácea con un ribete que brilla del color de sus ojos
        alb = vec3(0.035, 0.025, 0.045); brillo = 0.4; rugos = 30.0;
        float ribete = smoothstep(0.014, 0.004, abs(abs(pr.x) - 0.11)) * step(pr.y, -0.06) * step(0.0, pr.z);
        emis += uOjoRep * ribete * 0.55;
      } else if (m < 7.5) {
        alb = vec3(0.32, 0.24, 0.12); metal = 1.0; brillo = 0.9; rugos = 50.0;
      } else if (m < 8.5) {
        alb = vec3(0.10, 0.09, 0.06); brillo = 0.6; rugos = 40.0;
      } else {
        // hueso de la cresta: puntas que brillan apenas
        alb = vec3(0.16, 0.15, 0.11); brillo = 0.3; rugos = 20.0;
        emis += uOjoRep * smoothstep(0.55, 0.62, ph.y - HC.y) * 0.25;
      }
#ifdef ROPA
    } else if (m > 16.5) {
      alb = colorRopa(m, ph - HC, pr); brillo = m > 19.5 ? 0.6 : 0.04; rugos = m > 19.5 ? 40.0 : 8.0;
#endif
    } else if (m > 15.5) {
      // latón del telescopio y lente que brilla
      vec3 q = pr - TELE_P; q.y -= q.z * 0.05;
      float l = uTele * TELE_L, ra = length(q.xy);
      alb = mix(vec3(0.98, 0.72, 0.34), vec3(0.30, 0.16, 0.42), step(l * 0.68, q.z) * step(q.z, l - 0.02)); metal = 0.75; brillo = 1.0; rugos = 60.0;
      if (q.z > l - 0.005 && ra < 0.088) { alb = vec3(0.10, 0.18, 0.34); metal = 0.2; emis = vec3(0.25, 0.75, 1.0) * (0.35 + 0.65 * smoothstep(0.088, 0.03, ra)); }
    } else if (m < 1.5) {
      // piel crema con toque pastel; mejillas sonrojadas
      alb = vec3(1.0, 0.955, 0.915);
      alb = mix(alb, vec3(1.0, 0.86, 0.93), smoothstep(0.1, 0.5, ph.y - HC.y - 0.0) * 0.35);
      for (int i = 0; i < 2; i++) {
        float lado = i == 0 ? -1.0 : 1.0;
        float dr = length((ph - (HC + vec3(lado * 0.255, -0.12, 0.36))).xy);
        alb = mix(alb, vec3(1.0, 0.56, 0.70), smoothstep(0.085, 0.02, dr) * uRubor * step(0.2, ph.z - HC.z));
      }
      // interior de las orejas (arcoíris pastel)
      for (int i = 0; i < 2; i++) {
        vec3 q = (i == 0 ? uOrejaIT * (ph - OREJA_I) : uOrejaDT * (ph - OREJA_D));
        if (q.y > 0.05 && q.z > 0.0) {
          float w = mix(0.13, 0.025, clamp(q.y / 0.55, 0.0, 1.0));
          float dentro = smoothstep(0.012, -0.012, abs(q.x) - w * 0.75);
          alb = mix(alb, arcoiris(q.y * 1.1 + 0.02 * float(i)) * 1.02, dentro * step(q.y, 0.53));
        }
      }
      // boca, bigotes y línea del hocico (calcomanías sobre el hocico)
      vec2 mq = (ph - (HC + vec3(0.0, -0.192, 0.40))).xy;
      float frente = smoothstep(0.24, 0.30, ph.z - HC.z);
      float abierta = uBoca.x;
      float sonr = uBoca.y;
      float w = 0.05;
      float mx = mq.x - uBoca.z * 0.012;
      float curva = abs(mx) < w ? -0.02 * sonr * abs(sin(3.14159 * mx / w)) - (sonr < 0.0 ? sonr * 0.03 * (1.0 - pow(mx / w, 2.0)) : 0.0) : 0.0;
      curva += uBoca.z * mx * 0.25;
      float dl = abs(mq.y - curva) / sqrt(1.0 + 0.6) ;
      float linea = (abs(mx) < w * 1.05 ? smoothstep(0.0065, 0.0025, dl) : 0.0);
      linea = max(linea, smoothstep(0.006, 0.002, sdSeg2(mq, vec2(0.0, 0.0), vec2(0.0, 0.055))));
      vec3 cBoca = vec3(0.30, 0.12, 0.28);
      if (abierta > 0.02 || uBoca.w > 2.5) {
        vec2 rad = uBoca.w > 2.5 ? vec2(0.024, 0.032) * (0.6 + abierta) : vec2(0.028 + 0.035 * abierta, 0.012 + 0.05 * abierta);
        vec2 cc = vec2(uBoca.z * 0.012, -0.012 - rad.y * 0.75);
        float e = length((mq - cc) / rad);
        if (e < 1.0) {
          vec3 dentro = vec3(0.36, 0.07, 0.16);
          if ((mq.y - cc.y) < -rad.y * 0.25 && uBoca.w < 0.5) dentro = mix(dentro, vec3(1.0, 0.48, 0.62), 0.85);
          if (uBoca.w > 0.5 && uBoca.w < 1.5 && abs(mq.y - cc.y) < rad.y * 0.42) dentro = mix(vec3(0.97), vec3(0.75), step(0.82, fract(mq.x * 70.0)));
          alb = mix(alb, dentro, frente);
          linea = 0.0;
        }
        linea = max(linea, smoothstep(0.08, 0.0, abs(e - 1.0)) * frente);
      }
      if (uBoca.w > 1.5 && uBoca.w < 2.5) {
        float e = length((mq - vec2(0.012, -0.04)) / vec2(0.024, 0.034));
        if (e < 1.0 && mq.y < -0.012) { alb = mix(alb, vec3(1.0, 0.45, 0.6), frente); linea = 0.0; }
        linea = max(linea, smoothstep(0.1, 0.0, abs(e - 1.0)) * step(mq.y, -0.012) * frente);
      }
      alb = mix(alb, cBoca, linea * frente);
      // bigotes
      for (int i = 0; i < 3; i++) {
        float y0 = -0.155 + float(i) * 0.022;
        for (int s = 0; s < 2; s++) {
          float lado = s == 0 ? -1.0 : 1.0;
          vec2 a = vec2(lado * 0.12, y0), b = vec2(lado * 0.24, y0 + (float(i) - 1.0) * 0.03 + 0.01);
          float db = sdSeg2((ph - HC).xy, a, b);
          alb = mix(alb, vec3(0.62, 0.52, 0.80), smoothstep(0.004, 0.0015, db) * smoothstep(0.18, 0.26, ph.z - HC.z) * 0.8);
        }
      }
      rugos = 10.0; brillo = 0.05;
    } else if (m < 2.5) {
      alb = arcoiris(0.3);
    } else if (m < 3.5) {
      col = colorOjo(ph, uCabezaT * n, uCabezaT * rd, ph.x < 0.0 ? -1.0 : 1.0, lKey);
      res = vec4(col, 1.0);
    } else if (m < 4.5) {
      alb = vec3(0.20, 0.12, 0.30); brillo = 0.7; rugos = 60.0;
    } else if (m < 5.5) {
      // cuerno nacarado iridiscente + brillo propio
      vec3 qc = ph - CUERNO_B;
      float hy = dot(qc, CUERNO_E) / CUERNO_L;
      float fr = 1.0 - abs(dot(n, v));
      alb = mix(vec3(1.0, 0.97, 0.92), arcoiris(hy * 1.3 + fr * 0.6 + uT * 0.05 + uCuerno.y), 0.55);
      brillo = 0.9; rugos = 50.0;
      emis = arcoiris(hy + uT * 0.2 + uCuerno.y) * uCuerno.x * (0.6 + 0.4 * hy);
    } else if (m < 6.5) {
      // traje blanco de vinilo con detalles de marca
      alb = vec3(0.95, 0.955, 0.985);
      brillo = 0.55; rugos = 40.0;
      vec2 pc = (pr - vec3(0.0, -0.215, 0.26)).xy;
      if (pr.z > 0.12 && pr.y < 0.0 && length(pr.xy - vec2(0.0, -0.27)) < 0.30) {
        // emblema: símbolo de reinicio luminoso
        float rr = length(pc), a = atan(pc.y, pc.x);
        float anillo = abs(rr - 0.068) - 0.012;
        float hueco = step(0.25, a) * step(a, 1.30);
        float dE = hueco > 0.5 ? 1.0 : anillo;
        // punta de flecha al final del hueco, apuntando en el sentido del giro
        vec2 pf = pc - vec2(cos(0.25), sin(0.25)) * 0.068;
        vec2 tg = vec2(-sin(0.25), cos(0.25));
        vec2 ff = vec2(dot(pf, tg), dot(pf, vec2(cos(0.25), sin(0.25))));
        float tri = max(abs(ff.y) * 0.9 + ff.x - 0.022, -ff.x - 0.004);
        dE = min(dE, tri);
        emis += uPecho * smoothstep(0.004, -0.002, dE) * 2.0;
        emis += uPecho * exp(-max(dE, 0.0) * 140.0) * 0.5;
        alb = mix(alb, vec3(0.08, 0.07, 0.18), smoothstep(0.122, 0.116, length(pc)) * 0.92);
      }
      // cinturón y franjas
      if (abs(pr.y + 0.43) < 0.018 && length(pr.xz) < 0.4) { alb = vec3(0.45, 0.25, 0.9); }
      float franja = smoothstep(0.012, 0.004, abs(abs(pr.x) - 0.215)) * step(pr.y, -0.08) * step(0.0, pr.z);
      emis += vec3(0.13, 0.83, 0.93) * franja * 0.9;
    } else if (m < 7.5) {
      alb = vec3(0.78, 0.80, 0.88); metal = 1.0; brillo = 1.0; rugos = 70.0;
      // franja luminosa del collar y brillo interior de las toberas
      if (pr.y > -0.1) emis += vec3(0.13, 0.83, 0.93) * smoothstep(0.012, 0.0, abs(enCabeza(pr).y - 0.0)) * 1.4;
      else {
        float lado = pr.x < 0.0 ? uPropulsor.x : uPropulsor.y;
        float abajo = smoothstep(-0.48, -0.53, pr.y);
        emis += mix(vec3(0.4, 0.9, 1.0), vec3(1.0, 0.6, 0.95), 0.4) * abajo * (0.3 + lado * 2.5);
      }
    } else if (m < 8.5) {
      alb = mix(vec3(0.50, 0.26, 0.95), vec3(0.70, 0.58, 1.0), smoothstep(-0.6, 0.0, pr.y));
      brillo = 0.6; rugos = 36.0;
      if (pr.y < -0.6) emis += vec3(0.13, 0.83, 0.93) * smoothstep(-0.69, -0.71, pr.y) * 0.6;
    } else if (m < 9.5) {
      float s; colaD(pr, s);
      alb = mix(arcoiris(s * 0.95 + 0.02), vec3(1.0, 0.98, 0.97), smoothstep(0.82, 0.98, s));
      rugos = 8.0; brillo = 0.04;
    } else if (m < 10.5) {
      alb = mix(vec3(0.94, 0.94, 0.99), vec3(0.62, 0.48, 0.98), step(0.0, -pr.z - 0.40) * 0.0 + smoothstep(0.02, 0.0, abs(pr.y + 0.21) - 0.06) * 0.85);
      brillo = 0.6; rugos = 40.0;
      float luz1 = smoothstep(0.022, 0.012, length(pr.xy - vec2(-0.09, -0.06))) * step(pr.z, -0.38);
      float luz2 = smoothstep(0.022, 0.012, length(pr.xy - vec2(0.09, -0.06))) * step(pr.z, -0.38);
      emis += vec3(0.13, 0.83, 0.93) * luz1 * (0.6 + 0.4 * sin(uT * 4.0)) * 2.0 + vec3(0.94, 0.5, 0.95) * luz2 * (0.6 + 0.4 * sin(uT * 4.0 + 2.0)) * 2.0;
    } else if (m < 11.5) {
      alb = arcoiris((ph.x - HC.x) * 1.6 + 0.4 + (ph.y - HC.y) * 0.8); rugos = 10.0; brillo = 0.08;
    } else if (m < 12.5) {
      alb = vec3(0.7); emis = vec3(0.3, 0.95, 1.0) * 1.4;
    } else if (m < 13.5) {
      alb = vec3(0.56, 0.44, 0.80); rugos = 12.0; brillo = 0.1;
    } else {
      alb = vec3(1.0, 0.95, 0.915); rugos = 10.0; brillo = 0.05;
      // línea de pestañas en el borde del párpado
      for (int i = 0; i < 2; i++) {
        float lado = i == 0 ? -1.0 : 1.0;
        vec3 q = ph - (i == 0 ? OJO_I : OJO_D);
        if (length(q) < R_OJO + 0.02 && q.z > 0.0) {
          float sup = i == 0 ? uOjos.x : uOjos.y;
          float inf = i == 0 ? uOjos.z : uOjos.w;
          float ang = -(i == 0 ? uCejas.x : uCejas.y) * 0.55 * lado;
          float hs = mix(0.135, -0.03, sup);
          float xn = clamp(q.x / R_OJO, -1.0, 1.0), arco = 1.0 - xn * xn;
          float bord = abs(dot(q, vec3(sin(ang), cos(ang), 0.0)) - (hs - arco * 0.018 * sup));
          alb = mix(alb, vec3(0.28, 0.16, 0.36), smoothstep(0.012, 0.004, bord) * step(0.05, sup));
          float hi = max(mix(-0.14, 0.03, inf), hs - (1.0 - sup) * 0.32);
          float bordI = abs(q.y - hi - arco * 0.05 * inf);
          alb = mix(alb, vec3(0.45, 0.30, 0.52), smoothstep(0.009, 0.003, bordI) * step(0.25, inf) * 0.7);
        }
      }
    }
#ifdef ROPA
    if ((m > 5.5 && m < 6.5) || (m > 7.5 && m < 8.5) || (m > 9.5 && m < 10.5)) { alb = telaTraje(alb, m, pr); emis *= 1.0 - uPuesta * (m < 9.0 ? 1.0 : 0.5); brillo *= 1.0 - 0.75 * uPuesta; }
#endif
    // Aspecto del traje: lo claro toma el color del traje, lo morado el del detalle y las luces cian la suya.
    if (uTraje.a > 0.0 && ((m > 5.5 && m < 8.5) || (m > 9.5 && m < 10.5))) {
      float lum = dot(alb, vec3(0.3, 0.6, 0.1)), morado = smoothstep(0.12, 0.35, alb.b - alb.g);
      if (metal < 0.5 && lum > 0.12) alb = mix(alb, uTraje.rgb * (0.35 + 0.65 * lum), uTraje.a * (1.0 - morado));
      alb = mix(alb, uDetalle.rgb, uDetalle.a * morado);
      emis = mix(emis, uLuzTraje.rgb * max(emis.r, max(emis.g, emis.b)), uLuzTraje.a);
    }
    if (m < 2.5 || m > 3.5) {
      float esp = pow(max(dot(n, hv), 0.0), rugos) * brillo;
      vec3 refl = entorno(reflect(rd, n));
      vec3 luz = vec3(1.0, 0.97, 0.93) * dif * 1.05 + vec3(0.42, 0.36, 0.85) * fil * 0.38 + vec3(0.25, 0.32, 0.5) * 0.25;
      col = alb * luz * mix(1.0, 0.25, metal) * ao;
      col += refl * mix(0.06 * brillo, 0.85, metal) * alb * ao;
      col += esp * vec3(1.0) * 1.2;
      col += (uReptil > 0.5 ? uOjoRep * 0.35 : vec3(0.30, 0.85, 1.0)) * rel * 0.55 * ao;
      col += alb * vec3(1.0, 0.7, 0.8) * pow(1.0 - abs(dot(n, v)), 2.0) * 0.12 * (uReptil < 0.5 && (m < 1.5 || m > 13.5) ? 1.0 : 0.0);
      if (uSolV.w > 0.0) col += alb * vec3(1.0, 0.72, 0.40) * uSolV.w * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 1.6) * smoothstep(-0.1, 0.8, dot(n, uCuerpoT * uSolV.xyz)) * 1.1 * ao;   // el Sol del fondo le enciende el borde
      col += emis;
      res = vec4(col, 1.0);
    }
  }

  // ------------------------------------------------ casco de cristal (analítico)
#ifdef ROPA
  float casco = 1.0 - uPuesta; vec4 sinCasco = res;   // en la Tierra se respira: el casco se retira
  if (casco > 0.01) {
#else
  if (uReptil < 0.5) {
#endif
    vec3 cc = CUELLO + transpose(uCabezaT) * (CASCO_C - CUELLO);
    vec3 roC = ro / uEstira - cc;
    vec3 rdC = normalize(rd / uEstira);
    float b = dot(roC, rdC), c = dot(roC, roC) - CASCO_R * CASCO_R;
    float dsc = b * b - c;
    float tContenido = toco ? length((ro + rd * t) / uEstira - ro / uEstira) : 1e9;
    if (dsc > 0.0) {
      float t0 = -b - sqrt(dsc), t1 = -b + sqrt(dsc);
      vec3 pe = roC + rdC * t0;
      float yCab = (uCabezaT * (pe + cc - CUELLO) + CUELLO).y;
      if (t0 > 0.0 && t0 < tContenido && yCab > 0.03) {
        vec3 n = normalize(pe);
        float cosi = abs(dot(n, -rdC));
        float F = 0.035 + 0.965 * pow(1.0 - cosi, 5.0);
        vec3 r = reflect(rdC, n);
        vec3 rv = transpose(uCuerpoT) * r; // reflejo en espacio de vista: los brillos no giran con el cuerpo
        vec3 refl = entorno(r);
        vec3 iri = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + (1.0 - cosi) * 1.6 + uT * 0.03));
        float vent = smoothstep(0.30, 0.36, rv.y) * smoothstep(0.80, 0.74, rv.y) * smoothstep(-0.78, -0.70, rv.x) * smoothstep(-0.18, -0.26, rv.x) * step(0.0, rv.z);
        float punto = smoothstep(0.975, 0.985, dot(rv, normalize(vec3(0.55, 0.62, 0.56))));
        float borde = pow(1.0 - cosi, 3.0);
        vec3 brilloV = vec3(1.0) * (vent * 0.85 + punto * 0.9);
        if (uSolV.w > 0.0) {   // el Sol de verdad, reflejado en el visor, y su resplandor por el borde
          float s = dot(rv, uSolV.xyz);
          brilloV += vec3(1.0, 0.80, 0.50) * uSolV.w * (smoothstep(0.945, 0.98, s) * 1.3 + pow(max(s, 0.0), 10.0) * 0.6 + borde * smoothstep(0.0, 0.9, dot(transpose(uCuerpoT) * n, uSolV.xyz)) * 0.8);
          punto = max(punto, smoothstep(0.93, 0.98, s) * uSolV.w);
        }
        vec4 cerca = vec4(0.0);   // rgb: el color de lo reflejado; a: cuánto tapa
        for (int i = 0; i < 4; i++) {   // planetas y naves cercanos: silueta curvada, de bordes algo blandos, encendida por el Sol
          float tam = uReflA[i].w;
          if (tam <= 0.0) break;
          vec3 q = rv - uReflA[i].xyz;
          if (dot(q, q) > 9.0 * tam * tam) continue;
          vec2 e = q.xy / tam;
          float forma = uReflB[i].w;
          if (forma < 9.0) { float cx = cos(forma), sx = sin(forma); e = vec2(e.x * cx + e.y * sx, (e.y * cx - e.x * sx) * 3.2); }
          float dist = length(forma < 9.0 ? vec3(e, 0.0) : vec3(e, q.z / tam));
          float disco = 1.0 - smoothstep(0.72, 1.12, dist);
          vec2 alSol = uSolV.w > 0.0 ? normalize(uSolV.xy - uReflA[i].xy + 1e-4) : vec2(0.0, 1.0);
          float luz = forma < 9.0 ? 1.0 : 0.62 + 0.38 * smoothstep(-0.7, 0.6, dot(e, alSol));
          if (forma > 15.0) { float an = length(vec2(e.x * 0.95 + e.y * 0.3, (e.y * 0.95 - e.x * 0.3) * 3.4)); disco = max(disco, 0.6 * smoothstep(1.25, 1.4, an) * (1.0 - smoothstep(1.9, 2.1, an))); }
          float bandas = forma < 9.0 ? 1.0 : 0.88 + 0.12 * sin(e.y * 11.0 + float(i) * 2.0);
          // Lo grande tiñe (sumando se quemaría sobre la cara blanca); lo pequeño es solo un brillo, que teñido parecería una mancha.
          float grande = forma < 9.0 ? 0.0 : smoothstep(0.12, 0.34, tam);
          brilloV += uReflB[i].rgb * disco * luz * (1.0 - grande) * 0.4;
          float peso = disco * grande * (0.50 + 0.4 * F + 0.2 * borde);
          cerca = vec4(mix(cerca.rgb, uReflB[i].rgb * luz * bandas, peso / max(peso + cerca.a, 1e-3)), max(cerca.a, peso));
        }
        vec3 glass = refl * F * 1.4 + iri * borde * 0.32 + brilloV + vec3(0.6, 0.85, 1.0) * borde * 0.25;
        if (res.a > 0.0) {
          res.rgb = res.rgb * mix(vec3(0.93, 0.97, 1.0), vec3(1.0), 0.3) * (1.0 - F * 0.5) + glass;
        } else {
          float a = clamp(0.09 + F * 0.8 + borde * 0.25 + vent * 0.7 + punto, 0.0, 1.0);
          res = vec4(glass, a);
        }
        res = mix(res, vec4(cerca.rgb, 1.0), min(cerca.a, 0.75));
      }
      // contorno fino del cristal
    } else {
      float dl = sqrt(max(c - b * b + CASCO_R * CASCO_R, 0.0)) - CASCO_R;  // distancia del rayo a la esfera
      float k = smoothstep(pixU * 1.6, 0.0, dl);
      if (res.a == 0.0) res = vec4(vec3(0.55, 0.85, 1.0) * 0.55 * k, 0.55 * k);
    }
#ifdef ROPA
    res = mix(sinCasco, res, casco);
#endif
  }

  // ------------------------------------------------ silueta: antialias y contorno "pegatina"
  if (!toco && res.a < 0.99) {
    float k = min(uEstira.x, min(uEstira.y, uEstira.z));
    float d = dmin / k;
    float ancho = pixU * 2.4 * uContorno;
    float cont = 1.0 - smoothstep(ancho * 0.45, ancho, d);
    vec4 c = vec4((uReptil > 0.5 ? vec3(0.01, 0.03, 0.01) : vec3(0.07, 0.04, 0.15) * 0.8) * cont, 0.80 * cont);
    res = vec4(res.rgb + c.rgb * (1.0 - res.a), res.a + c.a * (1.0 - res.a));
  }

  // ------------------------------------------------ halo de los ojos del reptiliano (aditivo)
  if (uReptil > 0.5) {
    vec3 roE = ro / uEstira, rdE = normalize(rd / uEstira);
    for (int i = 0; i < 2; i++) {
      vec3 e = CUELLO + transpose(uCabezaT) * ((i == 0 ? OJO_I : OJO_D) + vec3(0.0, 0.0, 0.06) - CUELLO);
      float de = length(cross(rdE, e - roE));
      res.rgb += uOjoRep * exp(-de * 26.0) * 0.45 * (1.0 - (i == 0 ? uOjos.x : uOjos.y) * 0.8);
    }
  }
  // ------------------------------------------------ brillo del cuerno (aditivo)
  if (uReptil < 0.5) {
    vec3 tip = CUELLO + transpose(uCabezaT) * (CUERNO_B + CUERNO_E * CUERNO_L * 0.85 - CUELLO);
    vec3 base = CUELLO + transpose(uCabezaT) * (CUERNO_B - CUELLO);
    float s; float d = rayoSegmento(ro / uEstira, normalize(rd / uEstira), base, tip, s);
    vec3 cg = arcoiris(s + uT * 0.3 + uCuerno.y);
    res.rgb += cg * exp(-d * 22.0) * uCuerno.x * 0.55;
    res.rgb += vec3(1.0) * exp(-length(ro / uEstira + normalize(rd / uEstira) * max(0.0, dot(tip - ro / uEstira, normalize(rd / uEstira))) - tip) * 60.0) * uCuerno.z * 1.5;
  }
  if (uFrio > 0.001) {
    float lum = dot(res.rgb, vec3(0.299, 0.587, 0.114));
    res.rgb = mix(res.rgb, vec3(lum) * vec3(0.70, 0.86, 1.22), uFrio * 0.78) * (1.0 - uFrio * 0.28);
  }
  // alfa premultiplicado válido: los brillos aditivos también cubren (la composición de Windows lo exige)
  res.rgb = min(res.rgb, vec3(1.0));
  o = vec4(res.rgb, clamp(max(res.a, max(res.r, max(res.g, res.b))), 0.0, 1.0));
  if (uReptil > 0.5) o *= uVisRep;
}`;

// La libreta de Chispa (libreta-chispa.js): tapas moradas, espiral y dos páginas que se llenan de garabatos sin significado.
export const LIBRETA_FS = `#version 300 es
precision highp float;
uniform vec4 uVista; uniform float uSale, uAbierta, uTrazos; uniform vec3 uLapiz; out vec4 o;
float caja(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, c = b - a; return length(q - c * clamp(dot(q, c) / dot(c, c), 0.0, 1.0)); }
void pon(inout vec4 a, float d, vec3 c, float px){ float k = smoothstep(px, -px, d); a = mix(a, vec4(c, 1.0), k); }
void main(){
  vec2 p = (gl_FragCoord.xy - uVista.xy) / uVista.zw * 2.0 - 1.0; float px = 2.0 / uVista.z; vec4 a = vec4(0.0); vec2 lap = uLapiz.xy;
  float s = max(uSale, 0.001); p /= s; lap /= s; px /= s; p.y -= 0.02; vec2 q = vec2(p.x, p.y + 0.10 * p.x * p.x);
  float w = mix(0.02, 0.44, uAbierta);
  pon(a, min(caja(q - vec2(0.22, 0.0), vec2(0.25, 0.30), 0.04), caja(q + vec2(w * 0.5 + 0.0, 0.0), vec2(w * 0.5 + 0.03, 0.30), 0.04)), vec3(0.20, 0.09, 0.42), px * 1.5);
  pon(a, min(caja(q - vec2(0.22, 0.0), vec2(0.235, 0.285), 0.04), caja(q + vec2(w * 0.5, 0.0), vec2(w * 0.5 + 0.015, 0.285), 0.04)), vec3(0.46, 0.25, 0.86), px * 1.5);
  if (uAbierta > 0.25) {
    for (int i = 0; i < 2; i++) {
      float lado = i == 0 ? -1.0 : 1.0; vec2 h = q - vec2(lado * 0.22, 0.0); float an = i == 0 ? 0.20 * uAbierta : 0.20; if (i == 0) h.x = q.x + w * 0.5;
      float d = caja(h, vec2(an, 0.25), 0.02); pon(a, d, vec3(0.98, 0.96, 0.90) * (0.90 + 0.10 * smoothstep(0.0, 0.15, abs(q.x))), px * 1.5);
      if (d < -0.02) for (int j = 0; j < 6; j++) {   // renglones: una onda que avanza, sin letras
        float n = float(j) + float(i) * 6.0, u = clamp(uTrazos * 12.0 - n, 0.0, 1.0), y = 0.175 - float(j) * 0.07, x = (h.x + 0.155) / 0.31, largo = 0.62 + 0.38 * fract(sin(n * 12.9) * 43.7);
        float onda = 0.013 * sin(h.x * 95.0 + n * 2.0) * (0.5 + 0.5 * sin(h.x * 31.0 + n * 5.0)); if (x > 0.0 && x < u * largo) pon(a, abs(h.y - y - onda) - 0.0062, mix(vec3(0.16, 0.14, 0.42), vec3(0.75, 0.20, 0.45), step(0.8, fract(n * 0.37))), px); }
    }
  }
  for (int i = 0; i < 6; i++) pon(a, abs(length((q - vec2(0.0, 0.22 - float(i) * 0.088)) * vec2(0.75, 1.0)) - 0.020) - 0.0055, vec3(0.80, 0.82, 0.90), px);
  if (uLapiz.z > 0.5) { vec2 punta = lap + vec2(-0.06, -0.12), fin = lap + vec2(0.13, 0.22); pon(a, seg(p, punta, fin) - 0.026, vec3(0.28, 0.15, 0.05), px * 1.5); pon(a, seg(p, punta + (fin - punta) * 0.18, fin) - 0.018, vec3(1.0, 0.74, 0.16), px); pon(a, seg(p, fin - (fin - punta) * 0.10, fin) - 0.020, vec3(1.0, 0.45, 0.60), px); }
  o = vec4(a.rgb * a.a, a.a);
}`;

// Chispa vestida para un sitio de la Tierra. Es otro programa: el de siempre no carga con la ropa ni tarda más en compilar.
export const ROPAS = Object.freeze({ montana: 1, playa: 2, archipielago: 3, bosque: 4 });
export const chispaConRopa = (ropa) => CHISPA_FS.replace('#version 300 es\n', `#version 300 es\n#define ROPA ${ROPAS[ropa]}\n`);

export const VS_PANTALLA = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

// ---------------------------------------------------------------- partículas y sombra
export const PART_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos;     // x, y (px), tamaño, rotación
layout(location=1) in vec4 aCol;     // rgb, alfa
layout(location=2) in vec2 aTipo;    // tipo, aditivo (0/1)
uniform vec2 uRes;
out vec4 vCol; flat out vec2 vTipo; out float vRot;
void main(){
  vec2 p = aPos.xy / uRes * 2.0 - 1.0; p.y = -p.y;
  gl_Position = vec4(p, 0.0, 1.0);
  gl_PointSize = aPos.z;
  vCol = aCol; vTipo = aTipo; vRot = aPos.w;
}`;

export const PART_FS = `#version 300 es
precision highp float;
in vec4 vCol; flat in vec2 vTipo; in float vRot;
out vec4 o;
float sdCorazon(vec2 p){
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  return sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float sdEstrella5(vec2 p, float r, float rf){
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  q.y = -q.y;
  float c = cos(vRot), s = sin(vRot);
  q = mat2(c, -s, s, c) * q;
  float t = vTipo.x;
  float a = 0.0;
  if (t < 0.5) {                        // plasma: núcleo blanco y halo de color
    float d2 = dot(q, q);
    a = exp(-d2 * 4.0);
    vec3 c = min(mix(vCol.rgb, vec3(1.0), exp(-d2 * 14.0) * 0.7) * a * vCol.a, vec3(1.0));
    o = vec4(c, max(c.r, max(c.g, c.b)));
    return;
  } else if (t < 1.5) {                 // destello de 4 puntas
    vec2 aq = abs(q);
    float d = min(aq.x * 6.0 + aq.y, aq.y * 6.0 + aq.x);
    a = smoothstep(1.0, 0.0, d) + exp(-dot(q, q) * 9.0) * 0.6;
    vec3 c = min(vCol.rgb * a * vCol.a, vec3(1.0));
    o = vec4(c, max(c.r, max(c.g, c.b)));
    return;
  } else if (t < 2.5) {                 // corazón
    float d = sdCorazon(q * 1.25 + vec2(0.0, 0.55));
    a = smoothstep(0.06, -0.02, d);
    vec3 col = mix(vCol.rgb, vec3(1.0), smoothstep(-0.25, -0.5, d) * 0.0);
    col += vec3(1.0) * smoothstep(0.2, 0.0, length(q - vec2(-0.32, 0.18))) * 0.5;
    o = vec4(col * a, a) * vCol.a;
    return;
  } else if (t < 3.5) {                 // gota de sudor / lágrima
    vec2 p = q * vec2(1.6, 1.25) + vec2(0.0, 0.2);
    float d = length(p) - 0.55;
    d = min(d, max(abs(p.x) - (0.55 - (p.y) * 0.7) * 0.6, -p.y) );
    a = smoothstep(0.05, -0.03, d) * step(-0.9, p.y);
    vec3 col = vCol.rgb + vec3(0.5) * smoothstep(0.25, 0.0, length(p - vec2(-0.15, -0.1)));
    o = vec4(col * a, a) * vCol.a;
    return;
  } else if (t < 4.5) {                 // símbolo de enojo (venas en cruz)
    vec2 p = abs(q);
    float d = 1e9;
    for (int i = 0; i < 2; i++) {
      vec2 c0 = vec2(0.55, 0.55);
      d = min(d, abs(length(p - c0) - 0.38) - 0.09);
    }
    d = max(d, -min(p.x, p.y) + 0.06);
    a = smoothstep(0.05, -0.03, d) * step(length(q), 0.98);
    o = vec4(vCol.rgb * a, a) * vCol.a;
    return;
  } else if (t < 5.5) {                 // estrella de mareo
    float d = sdEstrella5(q, 0.8, 0.45);
    a = smoothstep(0.06, -0.03, d);
    vec3 col = mix(vCol.rgb, vec3(1.0), smoothstep(0.0, -0.3, d) * 0.4);
    o = vec4(col * a, a) * vCol.a;
    return;
  } else if (t < 6.5) {                 // confeti
    vec2 p = abs(q);
    a = step(p.x, 0.75) * step(p.y, 0.32);
    o = vec4(vCol.rgb * a, a) * vCol.a;
    return;
  } else if (t < 7.5) {                 // nube de vapor
    float d2 = dot(q, q);
    a = smoothstep(1.0, 0.2, d2) * 0.8;
    o = vec4(vCol.rgb * a, a) * vCol.a;
    return;
  } else if (t < 8.5) {                 // nota musical
    vec2 p = q;
    float cab = length((p - vec2(-0.25, -0.45)) * vec2(1.0, 1.35)) - 0.3;
    float palo = max(abs(p.x - 0.03) - 0.07, abs(p.y + 0.0) - 0.5);
    float band = max(abs(p.x - 0.3) - 0.27, abs(p.y - 0.42 + (p.x - 0.03) * 0.3) - 0.1);
    float d = min(cab, min(palo, band));
    a = smoothstep(0.05, -0.03, d);
    o = vec4(vCol.rgb * a, a) * vCol.a;
    return;
  } else if (t < 9.5) {                 // sombra suave (elipse)
    float d2 = dot(q * vec2(1.0, 2.6), q * vec2(1.0, 2.6));
    a = exp(-d2 * 2.2) * vCol.a;
    o = vec4(vCol.rgb * a, a);
  } else {                              // letra Z (ronquidos)
    vec2 p = q * 1.25;
    float d = min(max(abs(p.x) - 0.5, abs(p.y - 0.5)), max(abs(p.x) - 0.5, abs(p.y + 0.5)));
    d = min(d, max(abs(p.x + p.y) * 0.7071, abs(p.y) - 0.5));
    a = smoothstep(0.16, 0.09, d);
    o = vec4(vCol.rgb * a, a) * vCol.a;
  }
}`;
