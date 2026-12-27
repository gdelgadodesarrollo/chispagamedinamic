// Cómo se ven de cerca los habitantes: la cara (ojos que miran y pestañean, cejas y boca), la piel, el pelo a hebras, las telas con su
// dibujo, la paja y el cuero. Todo se calcula con las coordenadas de reposo del modelo (herramientas/arte/gente.py), así va pegado al
// cuerpo y se ve nítido a cualquier distancia. Sin texturas.

/** Qué superficie lleva cada material del modelo. Los números siguen a los de cuerpos.js. */
export const DE_PERSONA = Object.freeze({ PELO: 23, PIEL: 24, CAMISA: 25, PRENDA: 26, PANTALON: 27, ADORNO: 28, LINO: 29, PAJA: 30, CUERO: 31 });
export const MATERIAL_DE_PERSONA = Object.freeze({
  pelo: DE_PERSONA.PELO, piel: DE_PERSONA.PIEL, camisa: DE_PERSONA.CAMISA, manga: DE_PERSONA.CAMISA, prenda: DE_PERSONA.PRENDA, pantalon: DE_PERSONA.PANTALON,
  adorno: DE_PERSONA.ADORNO, lino: DE_PERSONA.LINO, paja: DE_PERSONA.PAJA, cuero: DE_PERSONA.CUERO,
});
/** Por orden de oficio: así se escogen el color de los ojos y el dibujo de la ropa. */
export const OFICIOS = Object.freeze(['AGRICULTORA', 'MECANICO', 'MEDICA', 'CARTOGRAFO', 'COCINERO', 'GUARDIA']);
const FAENA = 64, HABLA = 10;
/** Lo que se le ve puesto (un bit por oficio, y la herramienta solo mientras trabaja) y quién es. */
export function aspectoDePersona(p) {
  const i = Math.max(0, OFICIOS.indexOf(p.oficio)), parada = (p.anda || 0) < 0.5;
  return { viste: (p.lleva ? p.lleva.reduce((n, o) => n + (1 << OFICIOS.indexOf(o)), 0) : 1 << i) + (p.actividad === 'TRABAJAR' && parada ? FAENA : 0), cual: i + (p.actividad === 'SOCIALIZAR' && parada ? HABLA : 0) };
}
/** Si una pieza la lleva puesta. `de`: de quién es (0, de todos), como la deja gente.py en la parte entera de la segunda coordenada. */
export const laLleva = (viste, de) => ((de & (FAENA - 1)) === 0 || (de & viste & (FAENA - 1)) !== 0) && ((de & FAENA) === 0 || (viste & FAENA) !== 0);
/** Los triángulos de un modelo de varios, juntos por dueño. -> { indices, tramos: [{ de, desde, n }] }: así no se procesa lo que no se ve. */
export function porDuenos({ vertices, indices }, numerosPorVertice) {
  const f = new Float32Array(vertices), montones = new Map();
  for (let i = 0; i < indices.length; i += 3) { const de = Math.floor(f[indices[i] * numerosPorVertice + 7]); if (!montones.has(de)) montones.set(de, []); montones.get(de).push(indices[i], indices[i + 1], indices[i + 2]); }
  const sale = new Uint16Array(indices.length), tramos = []; let desde = 0;
  for (const de of [...montones.keys()].sort((a, b) => a - b)) { const m = montones.get(de); sale.set(m, desde); tramos.push({ de, desde, n: m.length }); desde += m.length; }
  return { indices: sale, tramos };
}

// Dónde tiene cada cosa la cara, en el modelo
const OJO = Object.freeze({ x: 0.056, y: 1.056, ancho: 0.0300, alto: 0.0380 });
/** Para el dibujo de recambio: ojos y boca, y ya. */
export const GLSL_CARA_SENCILLA = `vec3 caraSencilla(vec3 q, vec3 color){
  if (q.z < 0.045 || q.y < 0.93) return color; float w = fwidth(q.x) + 1e-5; vec2 e = vec2(abs(q.x) - ${OJO.x.toFixed(3)}, q.y - ${OJO.y.toFixed(3)});
  color = mix(color, vec3(0.012, 0.014, 0.022), smoothstep(w, -w, (length(e / vec2(0.022, 0.029)) - 1.0) * 0.022)); return mix(color, color * 0.25, smoothstep(w, -w, abs(q.y - 0.983 - 7.0 * q.x * q.x) - 0.0028) * step(abs(q.x), 0.030));
}`;

export const GLSL_PERSONA = `
const vec3 IRIS[6] = vec3[6](vec3(0.075, 0.300, 0.085), vec3(0.260, 0.115, 0.030), vec3(0.060, 0.230, 0.480), vec3(0.330, 0.155, 0.030), vec3(0.120, 0.270, 0.380), vec3(0.050, 0.330, 0.330));
const vec3 CEJA[6] = vec3[6](vec3(0.170, 0.052, 0.020), vec3(0.018, 0.015, 0.017), vec3(0.052, 0.024, 0.014), vec3(0.018, 0.013, 0.012), vec3(0.200, 0.115, 0.040), vec3(0.055, 0.055, 0.070));
float raya(float d, float g, float w){ return smoothstep(g + w, g - w, abs(d)); }        // línea de medio grosor g, con el borde suave
float cuadro(float x, float w){ return clamp((0.25 - abs(fract(x) - 0.5)) / max(w, 1e-4) + 0.5, 0.0, 1.0); } // franjas iguales, sin dientes de sierra
/** Pinta la cara sobre la piel. \`nq\`: la normal en el modelo; en los ojos pasa a ser la del globo. */
void pintarCara(vec3 q, int cual, float habla, inout vec3 color, inout vec3 nq, inout float rug, inout float carne, inout vec3 emite){
  if (q.z < 0.040 || q.y < 0.925 || q.y > 1.150) return;
  float w = max(fwidth(q.x), fwidth(q.y)) * 0.75 + 1e-5, s = q.x < 0.0 ? -1.0 : 1.0, ax = abs(q.x), t = uT * uViva; vec3 base = color;
  vec2 m = (vec2(ax, q.y) - vec2(0.088, 1.004)) * vec2(30.0, 40.0); color = mix(color, color * vec3(1.36, 0.60, 0.56), 0.62 * exp(-dot(m, m)));                       // mejillas
  m = (vec2(q.x, q.y) - vec2(0.0, 1.024)) * 52.0; color = mix(color, color * vec3(1.26, 0.70, 0.66), 0.55 * exp(-dot(m, m)) * smoothstep(0.128, 0.145, q.z));          // punta de la nariz
  if (cual == 0) { vec2 c = floor(vec2(ax, q.y) * 118.0), f = fract(vec2(ax, q.y) * 118.0) - 0.5; float a = azar(c + s * 7.0); vec2 z = (vec2(ax, q.y) - vec2(0.060, 1.016)) * vec2(26.0, 46.0); color = mix(color, color * vec3(0.72, 0.52, 0.42), step(0.52, a) * smoothstep(0.34, 0.16, length(f - 0.4 * (vec2(fract(a * 17.0), fract(a * 31.0)) - 0.5))) * exp(-dot(z, z)) * 0.75); } // pecas
  // Boca: sonrisa cerrada, o hablando
  float abre = habla * (0.35 + 0.65 * abs(sin(t * 7.3 + float(cual)) * sin(t * 3.1))), yb = 0.9805 + 13.0 * q.x * q.x, media = 0.0300;
  float boca = length(vec2(q.x / (0.0175), (q.y - 0.9815) / (0.0010 + 0.0125 * abre))) - 1.0; float hueco = habla * smoothstep(w / 0.012, -w / 0.012, boca); color = mix(color, mix(vec3(0.085, 0.010, 0.012), vec3(0.46, 0.085, 0.085), smoothstep(0.980, 0.972, q.y)), hueco);
  float labio = raya(q.y - yb, 0.0027 * (1.0 - pow(min(ax / media, 1.0), 4.0)) + 0.0004, w) * smoothstep(media + 0.002, media - 0.002, ax) * (1.0 - habla); color = mix(color, base * vec3(0.30, 0.13, 0.12), labio * 0.92);
  color *= 1.0 - 0.16 * exp(-pow((q.y - 0.9705) / 0.0055, 2.0)) * smoothstep(0.022, 0.0, ax); // sombra bajo el labio
  // Ojos. e: desde el centro del ojo, con x hacia fuera
  vec2 e = vec2(ax - ${OJO.x.toFixed(3)}, q.y - ${OJO.y.toFixed(3)}), r = vec2(${OJO.ancho.toFixed(4)}, ${OJO.alto.toFixed(4)}); float ojo = length(e / r), dentro = smoothstep(1.0 + w / r.x, 1.0 - w / r.x, ojo);
  float ciclo = fract(uT * 0.19 + float(cual) * 0.37), cierra = uViva * (smoothstep(0.0, 0.012, ciclo) - smoothstep(0.022, 0.045, ciclo)), tapa = mix(0.0325, -0.0235, cierra) - mix(11.0, -7.0, cierra) * e.x * e.x - 0.03 * e.x * (1.0 - cierra);
  float bajo = -0.0335 + 14.0 * e.x * e.x; vec2 paseo = vec2(sin(t * 0.37 + float(cual) * 2.1) + 0.6 * sin(t * 0.91), 0.7 * sin(t * 0.29 + float(cual))) * 0.0020, ci = vec2(-0.0020 + s * paseo.x, -0.0015 + paseo.y), i = (e - ci) * vec2(1.0, 0.90); float d = length(i), R = 0.0232;
  if (ojo < 1.35) {
    float visto = dentro * smoothstep(-w, w, tapa - e.y);
    vec3 blanco = vec3(0.80, 0.82, 0.85) * mix(0.42, 1.0, smoothstep(0.0, 0.0200, tapa - e.y)) * mix(0.72, 1.0, smoothstep(1.0, 0.70, ojo)), iris = IRIS[cual] * mix(0.42, 2.35, smoothstep(0.016, -0.020, i.y)) * (0.82 + 0.36 * azar(vec2(floor(atan(i.y, i.x) * 9.0), float(cual)))) * mix(1.0, 0.16, smoothstep(0.74, 0.98, d / R));
    vec3 c = mix(blanco, iris, smoothstep(w, -w, d - R)); c = mix(c, vec3(0.006, 0.007, 0.011), smoothstep(w, -w, d - 0.0118)); c *= mix(0.55, 1.0, smoothstep(-0.002, 0.012, tapa - e.y));
    float luz = smoothstep(w, -w, length(i - vec2(-0.0082 * s, 0.0098)) - 0.0056) + 0.55 * smoothstep(w, -w, length(i - vec2(0.0080 * s, -0.0105)) - 0.0030);
    vec3 parpado = base * vec3(0.90, 0.80, 0.78) * mix(1.0, 0.80, smoothstep(0.010, 0.0, e.y - tapa)); color = mix(color, parpado, dentro * (1.0 - smoothstep(-w, w, tapa - e.y))); color = mix(color, c, visto); emite += vec3(0.95, 0.97, 1.0) * luz * visto * 0.85;
    rug = mix(rug, 0.16, visto); carne *= 1.0 - visto; nq = normalize(mix(nq, normalize(vec3(s * e.x / r.x * 0.75, e.y / r.y * 0.62, 0.95)), dentro * 0.85));
    float larga = cual == 0 || cual == 2 || cual == 5 ? 1.0 : 0.0, ala = smoothstep(0.006, 0.032, e.x), g = 0.0030 + (0.0011 + 0.0021 * larga) * ala, sube = 0.0040 * larga * ala; // pestañas: más largas hacia fuera
    color = mix(color, vec3(0.020, 0.014, 0.016), raya(e.y - tapa - sube, g, w) * smoothstep(1.16 + 0.16 * larga * ala + w / r.x, 1.10 + 0.16 * larga * ala, ojo)); color = mix(color, base * vec3(0.52, 0.34, 0.32), 0.55 * raya(e.y - bajo, 0.0010, w) * step(ojo, 1.12) * (1.0 - cierra));
  }
  // Cejas, cada quien las suyas
  float gorda = cual == 1 || cual == 4 ? 0.0072 : cual == 3 ? 0.0058 : 0.0044, cx = ax - 0.058, arco = 1.1145 + 0.0020 * sin(t * 0.8 + float(cual)) - 8.5 * cx * cx - (cual == 1 ? 0.10 : 0.07) * cx + 0.004 * habla * sin(t * 2.3); float k = cx / 0.031;
  color = mix(color, CEJA[cual] * (0.85 + 0.3 * azar(floor(q.xy * vec2(520.0, 160.0)))), raya(q.y - arco, gorda * (1.0 - 0.55 * smoothstep(-0.3, 1.0, k)) * sqrt(max(1.0 - pow(abs(k), 5.0), 0.0)), w) * step(abs(k), 1.0) * 0.94);
}
/** Relieve de pliegues suaves: cuánto se inclina la tela. */
vec2 pliegues(vec2 p){ const vec2 E = vec2(0.09, 0.0); float a = ruido(p) + 0.5 * ruido(p * 2.3 + 4.7); return vec2(ruido(p + E.xy) + 0.5 * ruido((p + E.xy) * 2.3 + 4.7) - a, ruido(p + E.yx) + 0.5 * ruido((p + E.yx) * 2.3 + 4.7) - a) / E.x; }
/** \`q\`, \`nq\`: sitio y normal en el modelo. \`hebra\`: hacia dónde va el pelo, en el modelo. \`carne\`: cuánta luz se cuela por la piel. \`pelusa\`: borde de tela o de pelo. */
void vestir(int trama, vec3 q, inout vec3 nq, float suyo, float quien, float nv, inout vec3 color, inout float metal, inout float rug, inout float ao, out vec3 hebra, out float seda, out float carne, out float pelusa, inout vec3 emite){
  int cual = int(mod(quien + 0.5, float(${HABLA}))); float habla = step(${(HABLA - 0.5).toFixed(1)}, quien); hebra = vec3(0.0); seda = carne = pelusa = 0.0; vec3 a = abs(nq); vec2 uv = a.y > max(a.x, a.z) ? q.xz : a.x > a.z ? q.zy : q.xy; float w = max(fwidth(uv.x), fwidth(uv.y)) + 1e-5;
  if (trama == ${DE_PERSONA.PIEL}) {
    carne = 1.0; rug = 0.50; color *= 0.95 + 0.10 * ruido(uv * 34.0); if (abs(q.x) > 0.136 && q.y > 1.0) color *= vec3(1.16, 0.84, 0.80); if (q.y < 0.46) color = mix(color, color * vec3(1.18, 0.78, 0.74), smoothstep(0.452, 0.425, q.y)); // orejas y nudillos
    pintarCara(q, cual, habla, color, nq, rug, carne, emite);
  } else if (trama == ${DE_PERSONA.PELO}) {
    float g = atan(q.x, q.z + 0.030); vec3 baja = vec3(q.x, -0.05 - 1.3 * max(1.24 - q.y, 0.0), q.z + 0.030); hebra = normalize(baja - nq * dot(baja, nq) + vec3(0.0, -1e-4, 0.0)); pelusa = 0.8;
    if (cual == 3) { float r = ruido(q.xy * 74.0) * ruido(q.zy * 78.0 + 3.0) + 0.5 * ruido(q.xz * 120.0); color *= mix(0.45, 1.75, smoothstep(0.15, 0.85, r)); nq = normalize(nq + 0.55 * (vec3(ruido(q.yz * 86.0), ruido(q.xz * 86.0 + 9.0), ruido(q.xy * 86.0 + 5.0)) - 0.5)); rug = 0.85; ao *= mix(0.6, 1.0, r); } // rizos
    else { float fina = smoothstep(0.0030, 0.0008, w), h = ruido(vec2(g * 21.0 + suyo * 9.0, q.y * 7.0)) * 0.55 + mix(0.5, ruido(vec2(g * 64.0, q.y * 13.0)), fina) * 0.45; color *= mix(0.55, 1.42, h); vec3 lado = cross(nq, hebra); nq = normalize(nq + lado * (h - 0.5) * 0.55); seda = mix(0.35, 1.0, h); rug = 0.62; }
  } else if (trama == ${DE_PERSONA.PAJA}) {
    bool cesta = q.z < -0.090 && q.y < 1.0; float r = length(q.xz + vec2(0.0, cesta ? 0.182 : 0.012)), g = atan(q.x, q.z + (cesta ? 0.182 : 0.012)); vec2 p = cesta ? vec2(g * 9.0, q.y * 78.0) : vec2(g * (a.y > 0.6 ? 26.0 : 22.0), (a.y > 0.6 ? r : q.y) * 104.0); float fila = floor(p.y), v = max(fwidth(p.y), 1e-3), cerca = smoothstep(1.1, 0.35, v);
    float cruza = sin((p.x + fila * 0.5) * 6.2832), lomo = 1.0 - pow(abs(fract(p.y) - 0.5) * 2.0, 2.0); color *= mix(1.0, (0.62 + 0.52 * lomo) * (0.90 + 0.20 * cruza) * (0.88 + 0.24 * azar(vec2(fila, floor(p.x + fila * 0.5)))), cerca); nq = normalize(nq + (cesta || a.y < 0.6 ? vec3(0.0, 1.0, 0.0) : vec3(q.x, 0.0, q.z) / max(r, 1e-3)) * (fract(p.y) - 0.5) * 0.9 * cerca); rug = 0.78; pelusa = 0.25;
  } else if (trama == ${DE_PERSONA.CUERO}) {
    float c = ruido(uv * 150.0) * 0.5 + ruido(uv * 62.0 + 7.0) * 0.5, usa = smoothstep(0.55, 0.95, ruido(uv * 19.0 + suyo * 30.0)); color *= 0.80 + 0.40 * c; color = mix(color, color * 1.55 + 0.012, usa * 0.5); rug = clamp(0.44 + 0.22 * c - 0.10 * usa, 0.2, 0.9); nq = normalize(nq + vec3(c - 0.5, ruido(uv.yx * 140.0) - 0.5, 0.0) * 0.16 * smoothstep(0.004, 0.001, w));
  } else { // telas
    vec2 p = uv * vec2(13.0, 21.0) + suyo * 17.0, cae = pliegues(p); vec3 T = a.y > max(a.x, a.z) || a.z >= a.x ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0), S = a.y > max(a.x, a.z) ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0); bool dura = (trama == ${DE_PERSONA.ADORNO} && cual == 1) || (trama == ${DE_PERSONA.PRENDA} && cual == 5);
    if (dura) { rug = cual == 1 ? 0.30 : 0.36; metal = cual == 5 ? 0.45 : 0.0; float roce = smoothstep(0.70, 0.92, ruido(uv * 23.0)) * smoothstep(0.45, 0.8, ruido(uv * vec2(160.0, 44.0))); color = mix(color, color * 1.5 + 0.02, roce * 0.5); return; } // casco y coraza
    if (trama == ${DE_PERSONA.CAMISA} && cual == 0) color = mix(vec3(0.66, 0.62, 0.52), color, 0.5 * (cuadro(uv.x * 19.0, w * 19.0) + cuadro(uv.y * 19.0, w * 19.0)));                       // cuadros
    if (trama == ${DE_PERSONA.CAMISA} && cual == 3 && abs(q.x) < 0.150) color = mix(color, vec3(0.050, 0.075, 0.170), cuadro(q.y * 27.0, w * 27.0));                                       // rayas marineras
    if (trama == ${DE_PERSONA.PANTALON} && cual == 4) color = mix(color, vec3(0.42, 0.41, 0.39), 0.42 * cuadro(uv.x * 42.0, w * 42.0) * cuadro(uv.y * 42.0, w * 42.0));                   // cocina
    if (trama == ${DE_PERSONA.ADORNO} && cual == 3) { float c = cuadro(q.y * 15.0 + 0.3, w * 15.0); color = mix(color, vec3(0.78, 0.66, 0.46), c * 0.85); float punto = abs(fract(uv.x * 62.0 + abs(fract(uv.y * 62.0) - 0.5)) - 0.5) * 2.0, cerca = smoothstep(0.010, 0.003, w); color *= mix(1.0, 0.70 + 0.45 * punto, cerca); nq = normalize(nq + T * (punto - 0.5) * 0.5 * cerca); pelusa = 0.9; } // bufanda de punto
    if (trama == ${DE_PERSONA.ADORNO} && cual == 4 && q.y < 0.60) color = mix(color, vec3(0.80, 0.72, 0.58), smoothstep(w, -w, abs(fract(q.x * 21.0 + 0.5) - 0.5) / 21.0 - 0.0030));     // rayas del mandil
    if (trama == ${DE_PERSONA.ADORNO} && cual == 5 && q.y < 0.60) color = mix(color, vec3(0.80, 0.54, 0.20), raya(q.y - 0.378 - 0.25 * q.x * q.x, 0.0065, w));                          // ribete de la capa
    if (trama == ${DE_PERSONA.PRENDA} && cual == 1) { float f = max(raya(q.y - 0.612, 0.0125, w), raya(q.y - 0.690, 0.0125, w)); color = mix(color, vec3(0.80, 0.82, 0.78) * (0.94 + 0.06 * sin(q.y * 1500.0) * smoothstep(0.0022, 0.0006, w)), f); metal = 0.35 * f; } // franjas que devuelven la luz
    bool vaquero = cual == 0 && trama != ${DE_PERSONA.CAMISA} && trama != ${DE_PERSONA.ADORNO}; float hilo = smoothstep(0.0022, 0.0006, w), sarga = vaquero ? sin((uv.x + uv.y) * 1900.0) : sin(uv.x * 2100.0) * sin(uv.y * 2100.0); color *= 1.0 + 0.10 * sarga * hilo;
    if (vaquero) color *= mix(0.90, 1.14, ruido(uv * vec2(46.0, 11.0)) * 0.6 + 0.4 * ruido(uv * 7.0)); color *= 0.96 + 0.08 * ruido(uv * 9.0 + suyo * 5.0);
    nq = normalize(nq - (T * cae.x + S * cae.y) * (trama == ${DE_PERSONA.LINO} ? 0.07 : 0.10)); rug = mix(0.90, 0.45, metal); pelusa = max(pelusa, 0.55);
  }
}
/** Lo que la luz hace de más: se cuela por la piel, resbala por el pelo y se queda en la pelusa de los bordes. \`libre\`: si le da el Sol al borde. */
vec3 luzDePersona(vec3 n, vec3 v, vec3 T, vec3 color, float ao, float sol, float libre, float seda, float carne, float pelusa){
  float cae = dot(n, SOL), nv = max(dot(n, v), 0.0); vec3 c = vec3(0.0);
  if (carne > 0.0) c += color * C_SOL * vec3(0.62, 0.17, 0.09) * carne * libre * smoothstep(-0.40, 0.06, cae) * (1.0 - smoothstep(0.06, 0.55, cae)) * 0.55;
  if (seda > 0.0) { vec3 h = normalize(SOL + v); float a = dot(T, h), b = dot(normalize(T + n * 0.22), h); c += C_SOL * sol * (0.055 * pow(max(1.0 - a * a, 0.0), 60.0) + (0.035 + color) * 0.42 * pow(max(1.0 - b * b, 0.0), 22.0)) * seda * smoothstep(-0.1, 0.4, cae); }
  if (pelusa > 0.0) { float borde = pow(1.0 - nv, 3.0) * pelusa; c += color * borde * (delCielo(n, 7.0) * ao * 0.55 + C_SOL * libre * (0.16 + 0.75 * pow(max(dot(-v, SOL), 0.0), 2.0))); }
  return c;
}`;
