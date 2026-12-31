export const CUPO = 4;
export const plazas = (s) => s.parejas ? CUPO : 2;
export function lado(s, puesto) {
  return puesto === 0 || puesto === s.aliado ? 0 : 1;
}
export function personaje(s, puesto) {
  const plazasB = [1, 2, 3].filter(i => i !== s.aliado);
  return Number(puesto === s.aliado || puesto === plazasB[1]);
}
