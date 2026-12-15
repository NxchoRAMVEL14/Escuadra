#!/usr/bin/env python3
"""Arma la versión para publicar: copia escuadra/ a dist/escuadra, junta los scripts del bloque app:inicio…app:fin en
escuadra.min.js (comprimido con esbuild) y deja el service worker con la lista de archivos que de verdad se usan."""
import re, os, shutil, subprocess, json, sys
SRC = '/home/claude/escuadra'; DST = '/home/claude/dist/escuadra'
if os.path.exists(DST): shutil.rmtree(DST)
shutil.copytree(SRC, DST, ignore=shutil.ignore_patterns('.git', '.github', '_manual.html', 'node_modules'))
idx = open(os.path.join(SRC, 'index.html'), encoding='utf-8').read()
i = idx.index('<!-- app:inicio'); j = idx.index('<!-- app:fin -->') + len('<!-- app:fin -->')
files = re.findall(r'<script src="([^"]+)"></script>', idx[i:j])
src = ''.join('/* ---- ' + f + ' ---- */\n' + open(os.path.join(SRC, f), encoding='utf-8').read().rstrip() + '\n;\n' for f in files)
open('/tmp/escuadra.all.js', 'w', encoding='utf-8').write(src)
r = subprocess.run(['node', '-e', '''
const esb = require('/opt/npm-tools/node_modules/esbuild'); const fs = require('fs');
const out = esb.transformSync(fs.readFileSync('/tmp/escuadra.all.js', 'utf8'), { minify: true, target: 'es2019', charset: 'utf8', legalComments: 'none' });
fs.writeFileSync(process.argv[1], '/* Escuadra · app comprimida (generada por bundle.py desde los archivos fuente) */\\n' + out.code);
''', os.path.join(DST, 'escuadra.min.js')], capture_output=True, text=True)
if r.returncode: print(r.stderr); sys.exit(1)
ver = re.search(r"E\.VERSION = '([^']+)'", open(os.path.join(SRC, 'app.js'), encoding='utf-8').read()).group(1)
open(os.path.join(DST, 'index.html'), 'w', encoding='utf-8').write(idx[:i] + '<script src="escuadra.min.js?v=' + ver + '"></script>' + idx[j:])
sw = open(os.path.join(SRC, 'sw.js'), encoding='utf-8').read()
m = re.search(r"const SHELL = (\[.*?\]);", sw, re.S); shell = json.loads(m.group(1).replace("'", '"'))
shell = [x for x in shell if x not in files]
if 'escuadra.min.js' not in shell: shell.insert(4, 'escuadra.min.js')
sw = sw.replace(m.group(0), 'const SHELL = ' + json.dumps(shell, ensure_ascii=False).replace('"', "'") + ';')
open(os.path.join(DST, 'sw.js'), 'w', encoding='utf-8').write(sw)
miss = [x for x in shell if x != './' and not os.path.exists(os.path.join(DST, x))]
a = len(src.encode()); b = os.path.getsize(os.path.join(DST, 'escuadra.min.js'))
print('archivos juntados:', len(files), '·', round(a / 1024), 'KB →', round(b / 1024), 'KB', '· faltan en SHELL:', miss)
