// Arma ayuda/manual-escuadra.pdf desde ayuda-data.js (el mismo contenido del botón ?): portada, contenido y una sección por página.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const SRC = '/home/claude/escuadra';
const a = readFileSync(SRC + '/ayuda-data.js', 'utf8'), d = JSON.parse(a.slice(a.indexOf('=') + 1).trim().replace(/;\s*$/, ''));
const ver = readFileSync(SRC + '/app.js', 'utf8').match(/E\.VERSION = '([^']+)'/)[1];
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], hoy = new Date();
const css = `@page{size:Letter;margin:16mm 15mm 18mm}body{font-family:Arial,Helvetica,sans-serif;color:#152626;font-size:10pt;line-height:1.45}
h1{font-size:26pt;color:#0f5c5a;margin:60mm 0 4mm}h3{font-size:15pt;color:#0f5c5a;margin:0 0 3mm}h4{font-size:11.5pt;margin:4mm 0 1.5mm}
.sec{break-before:page}img{max-width:100%;height:auto;max-height:110mm;display:block;margin:3mm auto;border:1px solid #ccd;border-radius:2mm}
table{border-collapse:collapse;width:100%;font-size:8.5pt;margin:2mm 0}th,td{border-bottom:1px solid #dde;padding:1.4mm 2mm;text-align:left;vertical-align:top}th{color:#0f5c5a}
.ay-new{background:#f6b324;color:#3b2a00;border-radius:3mm;padding:0 2mm;font-size:7.5pt;vertical-align:middle}.toc{columns:1;font-size:11pt}.toc li{margin:1mm 0}code{background:#eef3f2;padding:0 1mm}`;
const html = '<!doctype html><html><head><meta charset="utf-8"><base href="file://' + SRC + '/"><style>' + css + '</style></head><body>' +
  '<h1>Manual de uso de Escuadra</h1><p style="font-size:13pt">Control docente · versión ' + ver + ' · ' + MES[hoy.getMonth()] + ' de ' + hoy.getFullYear() + '</p><p>Técnico en Mecatrónica · CETAC 19</p>' +
  '<div class="sec"><h3>Contenido</h3><ol class="toc">' + d.secciones.map(s => '<li>' + s.t.replace(/^\d+\.\s*/, '') + (s.nuevo ? ' ✨' : '') + '</li>').join('') + '</ol></div>' +
  d.secciones.map(s => '<div class="sec">' + s.html + '</div>').join('') + '</body></html>';
writeFileSync('/tmp/_manual.html', html);
const b = await chromium.launch(), p = await b.newPage();
await p.goto('file:///tmp/_manual.html'); await p.waitForTimeout(800);
await p.pdf({ path: SRC + '/ayuda/manual-escuadra.pdf', format: 'Letter', displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="font-size:7pt;color:#777;width:100%;text-align:center">Manual de Escuadra v' + ver + ' · <span class="pageNumber"></span> de <span class="totalPages"></span></div>', margin: { top: '16mm', bottom: '18mm', left: '15mm', right: '15mm' } });
await p.evaluate(() => { document.title = 'x'; });
await b.close();
console.log('manual v' + ver);
