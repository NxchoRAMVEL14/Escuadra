#!/usr/bin/env python3
"""Sube la versión: release.py VERSION 'cambios (changelog)' 'título corto' 'dónde' 'para qué'
app.js (E.VERSION y E.CHANGELOG), sw.js (VERSION), ayuda-data.js (título de Novedades y fila nueva arriba de la tabla)."""
import sys, re, json, datetime
SRC = '/home/claude/escuadra'
ver, cl, tit, donde, para = sys.argv[1:6]
hoy = datetime.date.today().isoformat()
p = SRC + '/app.js'; s = open(p, encoding='utf-8').read()
old = re.search(r"E\.VERSION = '([^']+)'", s).group(1)
s = s.replace("E.VERSION = '" + old + "'", "E.VERSION = '" + ver + "'", 1)
ent = "{ v: '" + ver + "', f: '" + hoy + "', t: '" + cl.replace('\\', '\\\\').replace("'", "\\'") + "' },\n            "
s = s.replace("E.CHANGELOG = [\n            ", "E.CHANGELOG = [\n            " + ent, 1)
open(p, 'w', encoding='utf-8').write(s)
p = SRC + '/sw.js'; s = open(p, encoding='utf-8').read(); s = s.replace("escuadra-v" + old, "escuadra-v" + ver); open(p, 'w', encoding='utf-8').write(s)
p = SRC + '/ayuda-data.js'; a = open(p, encoding='utf-8').read(); i = a.index('='); d = json.loads(a[i + 1:].strip().rstrip(';'))
for x in d['secciones']:
    if x['id'] == 'novedades':
        x['t'] = x['t'].replace('v' + old, 'v' + ver); h = x['html'].replace('a la v' + old, 'a la v' + ver)
        k = h.index('<tbody>\n') + len('<tbody>\n')
        x['html'] = h[:k] + '<tr>\n<td>' + tit + ' (v' + ver + ')</td>\n<td>' + donde + '</td>\n<td>' + para + '</td>\n</tr>\n' + h[k:]
open(p, 'w', encoding='utf-8').write(a[:i + 1] + ' ' + json.dumps(d, ensure_ascii=False) + ';\n')
print('Version', old, '->', ver)
