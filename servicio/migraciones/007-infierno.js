// Se admite la dificultad Infierno. Solo amplía lo permitido: las filas que ya hay siguen valiendo.
const SON = "CHECK (dificultad IN ('NORMAL', 'DIFICIL', 'PESADILLA', 'INFIERNO'))";
export default ['escenario', 'progreso'].map((t) => `ALTER TABLE ${t} DROP CONSTRAINT ${t}_dificultad_check, ADD CONSTRAINT ${t}_dificultad_check ${SON};`).join('\n');
