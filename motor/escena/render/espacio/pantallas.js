// Lo que se ve en las pantallas de la cabina, dibujado con líneas en el sombreador. En `vUv.x`, la parte entera entre dos es qué pantalla
// es y el resto, de izquierda a derecha; en `vUv.y`, de arriba abajo (herramientas/arte/cabina.py, `pantalla`).
export const PANTALLA = Object.freeze({ SISTEMAS: 0, ENERGIA: 1, RADAR: 2, TEXTO: 3, MAPA: 4 });
export const GLSL_PANTALLA = `
float raya(float d, float g, float w){ return clamp((g - abs(d)) / w + 0.5, 0.0, 1.0); }
vec3 enPantalla(vec2 uv, float t){
  int cual = int(floor(uv.x * 0.5)); vec2 p = vec2(uv.x - float(cual) * 2.0, uv.y), w = max(fwidth(uv), vec2(1e-4)) * 1.2; p.x = clamp(p.x, 0.0, 1.0);
  const vec3 AZUL = vec3(0.10, 0.78, 0.86), CALIDO = vec3(1.0, 0.56, 0.16), FONDO = vec3(0.004, 0.022, 0.030);
  vec2 c = p - 0.5; vec3 s = FONDO * (1.35 - 1.6 * dot(c, c));
  if (cual == ${PANTALLA.RADAR}) {
    vec2 q = c * 2.0; float r = length(q), wr = max(w.x, w.y) * 2.0, a = atan(q.x, q.y) / 6.28318 + 0.5, barre = fract(a - t * 0.22), g = fract(a * 36.0) - 0.5;
    float aro = raya(r - 0.30, 0.004, wr) * 0.45 + raya(r - 0.60, 0.004, wr) * 0.45 + raya(r - 0.93, 0.007, wr) * 0.9, cruz = (raya(q.x, 0.003, wr) + raya(q.y, 0.003, wr)) * step(r, 0.93) * 0.30;
    float marcas = raya(g / 36.0 * 6.28318 * r, 0.004, wr) * step(0.86, r) * step(r, 0.92) * 0.6, haz = step(r, 0.92) * pow(barre, 7.0) * 0.38;
    vec2 yo = abs(vec2(q.x, q.y - 0.01)); float nave = clamp((0.050 - (yo.x * 1.5 + abs(q.y) * 0.9)) / wr + 0.5, 0.0, 1.0);
    return (s + AZUL * (aro + cruz + marcas + haz)) * smoothstep(1.02, 0.97, r) + CALIDO * nave * 0.9;
  }
  vec2 borde = min(p, 1.0 - p); float marco = max(raya(borde.x - 0.022, 0.003, w.x) * step(0.03, borde.y), raya(borde.y - 0.035, 0.005, w.y) * step(0.02, borde.x)) * 0.28;
  float reja = max(raya(fract(p.x * 12.0) - 0.5, 0.012, w.x * 12.0), raya(fract(p.y * 8.0) - 0.5, 0.014, w.y * 8.0)) * 0.055; s += AZUL * (marco + reja);
  if (cual == ${PANTALLA.SISTEMAS} || cual == ${PANTALLA.ENERGIA}) { // abajo, una curva que corre; el resto lo ocupan las barras
    float x = p.x * 9.0 + t * 0.9 + float(cual) * 4.0, y = 0.885 + 0.040 * sin(x) * sin(x * 0.37 + 1.0) + 0.012 * sin(x * 4.3), dentro = step(0.05, p.x) * step(p.x, 0.95); vec3 k = cual == 0 ? AZUL : CALIDO;
    s += k * dentro * (raya(p.y - y, 0.006, w.y * 1.6) * 0.85 + 0.13 * step(y, p.y) * step(p.y, 0.945));
  } else if (cual == ${PANTALLA.TEXTO}) { // renglones de un parte que sube despacio
    float f = p.y * 11.0 + t * 0.35, n = floor(f), y = fract(f), largo = 0.25 + 0.60 * azar(vec2(n, 3.0)), l = floor(p.x * 34.0), hay = step(0.22, azar(vec2(l, n))) * step(0.07, p.x) * step(p.x, largo);
    float trazo = hay * raya(y - 0.5, 0.20, w.y * 11.0) * raya(fract(p.x * 34.0) - 0.5, 0.36, w.x * 34.0); s += (azar(vec2(n, 8.0)) > 0.82 ? CALIDO : AZUL) * trazo * 0.50 * step(0.06, borde.y);
  } else { // la carta: órbitas y rumbo
    vec2 q = c * vec2(1.6, 1.0); float r = length(q - vec2(0.10, 0.05)), wr = max(w.x * 1.6, w.y); s += AZUL * (raya(r - 0.16, 0.003, wr) + raya(r - 0.30, 0.003, wr) * 0.6 + raya(r - 0.46, 0.003, wr) * 0.4 + clamp((0.07 - r) / wr + 0.5, 0.0, 1.0) * 0.45) * step(0.05, borde.y) * step(0.04, borde.x);
    vec2 n = vec2(0.10, 0.05) + 0.30 * vec2(cos(t * 0.15), sin(t * 0.15)); s += CALIDO * clamp((0.022 - length(q - n)) / wr + 0.5, 0.0, 1.0);
  }
  return s * (0.93 + 0.07 * sin(p.y * 420.0)) ;
}`;
