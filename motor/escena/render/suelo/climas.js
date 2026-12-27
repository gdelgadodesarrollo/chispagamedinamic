// El aire de cada mundo lejano. La colonia es la misma ciudad modelada; lo que cambia es la luz: qué color tienen el cielo, el Sol, el mar y lo que
// crece. El mundo de casa no lleva clima y se ve exactamente como siempre. `verde`: a qué color va la vegetación y cuánto (0 nada, 1 del todo).
const f = Object.freeze, clima = (cielo, sol, mar, verde) => f({ cielo: f(cielo), sol: f(sol), mar: f(mar), verde: f(verde) });
export const CASA = clima([1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1, 0]);
export const CLIMAS = f({
  BRASA: clima([1.24, 0.74, 0.56], [1.12, 0.84, 0.64], [5.0, 0.55, 0.32], [1.50, 0.66, 0.30, 0.85]), // ceniza y rescoldo
  NIVAL: clima([0.90, 1.00, 1.18], [0.86, 0.96, 1.14], [1.4, 1.10, 1.45], [1.90, 2.15, 2.50, 0.88]), // escarcha
  AMBAR: clima([1.20, 0.99, 0.70], [1.08, 0.95, 0.74], [3.2, 0.92, 0.60], [1.75, 1.10, 0.34, 0.88]), // llanura de oro
  ESCAMA: clima([0.84, 1.07, 0.80], [0.92, 1.02, 0.78], [1.0, 1.15, 0.50], [0.34, 1.16, 0.38, 0.80]), // selva cerrada
  KERA: clima([0.82, 1.04, 1.12], [0.98, 1.00, 1.02], [0.8, 1.35, 1.25], [0.26, 1.25, 1.05, 0.85]), // prados de coral
  VELA: clima([1.02, 0.88, 1.24], [1.02, 0.92, 1.14], [3.4, 0.62, 1.55], [1.20, 0.74, 1.80, 0.86]), // cristal violeta
  TRONO: clima([0.98, 0.60, 0.78], [1.06, 0.68, 0.64], [5.0, 0.35, 0.75], [1.15, 0.36, 0.72, 0.90]), // tierra quemada del imperio
});
/** Los uniformes de luz-dia.js para ese mundo. */
export const tonosDe = (clave) => { const c = CLIMAS[clave] || CASA; return { uTonoCielo: c.cielo, uTonoSol: c.sol, uTonoMar: c.mar, uVerde: c.verde }; };
