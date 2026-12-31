// Dos puestos adicionales para las salas de dos parejas.
export default 'ALTER TABLE miembro DROP CONSTRAINT miembro_puesto_check, ADD CONSTRAINT miembro_puesto_check CHECK (puesto BETWEEN 0 AND 3);';
