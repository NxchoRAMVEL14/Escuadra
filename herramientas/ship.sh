#!/bin/bash
# ship.sh VERSION [filtro]: arma dist, corre las pruebas (todas o las del filtro) y deja el zip en /home/claude/out
set -e
V=$1; F=$2
python3 /home/claude/tools/bundle.py
mkdir -p /home/claude/dist/escuadra/pruebas/node_modules
ln -sfn /opt/npm-tools/node_modules/playwright /home/claude/dist/escuadra/pruebas/node_modules/playwright
ln -sfn /opt/npm-tools/node_modules/playwright-core /home/claude/dist/escuadra/pruebas/node_modules/playwright-core
cd /home/claude/dist/escuadra && OUT_DIR=/tmp/escuadra-pruebas node pruebas/correr.mjs $F > /tmp/suite.txt 2>&1; grep -A6 "❌" /tmp/suite.txt || true; tail -2 /tmp/suite.txt
cd /home/claude/dist && rm -f /home/claude/out/escuadra-v$V.zip && zip -qr /home/claude/out/escuadra-v$V.zip escuadra -x "escuadra/pruebas/node_modules/*" "escuadra/_manual_tmp.html" && ls -la /home/claude/out/escuadra-v$V.zip
