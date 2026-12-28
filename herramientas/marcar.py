# Marca casillas del plan y añade una fila al registro. Uso: python herramientas/marcar.py "00.1 00.2" "F00 cerrada" "evidencia" "siguiente"
import sys, re, datetime
F = 'docs/PLAN-ESTRELLA-ROBADA.md'; s = open(F, encoding='utf-8', newline='').read().replace('\r\n', '\n')
for k in sys.argv[1].split():
    a = f'- [ ] **{k}**'; assert s.count(a) == 1, k; s = s.replace(a, f'- [x] **{k}**')
if len(sys.argv) > 4:
    m = '\n**Formato para nuevas entradas**'; assert s.count(m) == 1
    s = s.replace(m, f'| {datetime.date.today()} | {sys.argv[2]} | {sys.argv[3]} | {sys.argv[4]} |\n{m}').replace('|\n\n| 20', '|\n| 20')
open(F, 'w', encoding='utf-8', newline='').write(s)
