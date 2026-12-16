// v1.55.0: proyectar el curso de regularización como en clase; el plan y la guía con títulos de tema (no claves)
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
const OUT = (process.env.OUT_DIR || '/tmp/escuadra-pruebas') + '/t194';
mkdirSync(OUT, { recursive: true });
const PORT = process.env.PORT || 8765;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 420, height: 880 }, locale: 'es-MX', timezoneId: 'America/Mexico_City', acceptDownloads: true });
await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('config.js')) return r.fulfill({ body: 'window.ESCUADRA_CONFIG={supabaseUrl:"",supabaseAnonKey:""};', contentType: 'application/javascript' }); if (u.startsWith('http://localhost')) return r.continue(); return r.abort(); });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept()); p.on('popup', pp => pp.close().catch(() => { }));
await p.clock.install({ time: new Date('2026-12-15T09:00:00-06:00') });
const ok = (nombre, cond, extra) => console.log((cond ? 'OK   ' : 'FALLA') + ' ' + nombre + (extra !== undefined ? ' → ' + extra : ''));
const esp = ms => p.waitForTimeout(ms), ev = (fn, x) => p.evaluate(fn, x), txt = () => ev(() => document.getElementById('view').innerText);
await p.goto('http://localhost:' + PORT + '/#/inicio'); await esp(1500);
await ev(() => { location.hash = '#/alumnos'; }); await esp(400);
await ev(n => { document.getElementById('imp-paste').value = n.join('\n'); document.querySelector('[data-act=import-paste]').click(); }, ['Ana Pérez Lara', 'Beto Soto Mena', 'Carla Díaz Ortiz', 'Dani Luna Vera']); await esp(300);
await ev(() => { const b = document.querySelector('[data-act=import-confirm]'); if (b) b.click(); window.print = () => { }; window.E.store.update('config', c => { c.vistaImpresion = false; c.vaciasCero = false; }, {}); }); await esp(400);
// Ana 9/9/9 aprueba · Beto 7/7/6 y Carla 6/6/6 no juntan 21 · Dani sin el 3.º
const info = await ev(() => { const E = window.E, S = E.store, g = E.data.grupoActual(), al = E.data.alumnos(g), ps = E.data.parciales(), C = E.calc;
  const tabla = [[95, 95, 95], [75, 75, 65], [65, 65, 65], [85, 85, null]];
  const man = {}; al.forEach((a, j) => { man[a.id] = { cal: tabla[j][0] / 10 }; }); S.update('manual:' + g.id, m => { m[ps[0].id] = { activo: true, alumnos: man }; }, {});
  ps.forEach((pp, i) => { if (i === 0) return; const notas = {}; al.forEach((a, j) => { if (tabla[j][i] != null) notas[a.id] = tabla[j][i]; }); S.put('act:' + g.id + ':ex' + i, { id: 'ex' + i, parcial: pp.id, categoria: 'examen', nombre: 'Examen ' + (i + 1), peso: 1, max: 100, fecha: pp.inicio, cuenta: true, notas: notas, instrumento: 'Exa' }, { silent: true }); });
  S.update('config', c => { c.pond = { examen: 100, trabajo: 0, libreta: 0, participacion: 0, asistencia: 0, proyecto: 0 }; c.pondP = {}; }, {});
  return { gid: g.id, al: al.map(a => a.id), fin: al.map(a => C.finalSem(g, a.id)), acts: S.keys('act:' + g.id + ':').length };
});
const [ANA, BETO, CARLA, DANI] = info.al;
ok('datos de prueba', info.fin[0].aprobado === true && info.fin[1].aprobado === false && info.fin[2].aprobado === false && info.fin[3].completo === false, JSON.stringify(info.fin.map(x => [x.suma, x.aprobado])));

// regla: de 5.5 a 5.9 nunca sube a 6, ni con redondeo normal
const rr = await ev(() => { const E = window.E, C = E.calc, S = E.store; const a = [C.oficial(55), C.oficial(59), C.oficial(69)]; S.update('config', c => { c.redondeo = 'normal'; }, {}); const n = [C.oficial(55), C.oficial(59.9), C.oficial(65), C.oficial(75), C.oficial(64)]; S.update('config', c => { c.redondeo = 'abajo'; }, {}); return a.concat(n).join(','); });
ok('de 5.5 a 5.9 queda en 5 (hacia abajo y con redondeo normal); 6.5 sí sube a 7 en normal', rr === '5,5,6,5,5,7,8,6', rr);

ok('Regularización está en el menú Más', await ev(() => { location.hash = '#/mas'; return new Promise(r => setTimeout(() => r(/Regularización/.test(document.getElementById('view').innerText)), 500)); }));
await ev(() => { location.hash = '#/regul'; }); await esp(600);
let v = await txt();
const sel = await ev(() => [...document.querySelectorAll('[data-ch=rg-sel]')].filter(c => c.checked).map(c => c.dataset.aid));
ok('sugeridos: los que no juntaron los puntos (Beto y Carla)', sel.length === 2 && sel.includes(BETO) && sel.includes(CARLA) && /Van/.test(v), sel.length);
const fd = await ev(gid => window.E.regul.doc(window.E.data.grupoActual()).f, info.gid);
ok('fechas por omisión: curso 4 y 5, examen 6, entrega 7 de enero', fd.c1 === '2027-01-04' && fd.c2 === '2027-01-05' && fd.ex === '2027-01-06' && fd.ent === '2027-01-07', JSON.stringify(fd));
await ev(aid => { const c = document.querySelector('[data-ch=rg-sel][data-aid="' + aid + '"]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }, DANI); await esp(400);
ok('agregar a otro alumno a mano', (await ev(() => window.E.regul.lista(window.E.data.grupoActual()).length)) === 3);
await ev(() => document.querySelector('[data-act=rg-sug]').click()); await esp(400);
ok('volver a solo los que reprueban', (await ev(() => window.E.regul.lista(window.E.data.grupoActual()).length)) === 2);
await ev(aid => { const c = document.querySelector('[data-ch=rg-as][data-aid="' + aid + '"][data-k=c1]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }, BETO); await esp(200);
await ev(() => { const h = document.querySelector('[data-ch=rg-hor]'); h.value = '9:00 a 13:00'; h.dispatchEvent(new Event('change', { bubbles: true })); }); await esp(200);

const abre = async q => { await ev(q => { const b = document.querySelector('[data-act=rg-proj][data-q=' + q + ']'); b.click(); }, q); await esp(500);
  return ev(() => { const P = window.E.proj, el = document.getElementById('proj'); return { vis: el && !el.hidden, n: P.s.length, t: P.t && P.t.titulo, k: P.s.map(x => x.k).join(','), h: P.s.map(x => x.h || '').join(' | ') }; }); };
const cierra = () => ev(() => window.E.proj.close());
let r = await abre('d1');
ok('Día 1: se abre el proyector con portada, agenda, temas, ejercicios y escalera', r.vis && /Día 1/.test(r.t) && /^cover,list/.test(r.k) && /Diagrama escalera 1/.test(r.h) && /Solución/.test(r.h) && /Ejercicio 1 de/.test(r.h) && r.n > 15, r.n + ' diapositivas');
const k1 = r.n; await cierra();
r = await abre('d2');
ok('Día 2: temporizador, contadores y simulacro', r.vis && /Día 2/.test(r.t) && /Temporizador a la conexión/.test(r.h) && /Caja de 6 botellas|Gancho de la grúa/.test(r.h) && /Simulacro 1 de/.test(r.h), r.n + ' diapositivas');
// recorrer el día 2 completo sin errores y con la solución dibujada
const recorre = await ev(async () => { const P = window.E.proj; let svg = 0; for (let i = 0; i < P.s.length; i++) { P.i = i; P.rev = true; P.draw(); if (document.querySelector('#proj .esc-svg')) svg++; } return svg; });
ok('todas las diapositivas se dibujan (con las soluciones de escalera)', recorre >= 3, recorre);
await cierra();
await ev(() => document.querySelector('[data-act=rg-modo][data-m=completo]').click()); await esp(400);
r = await abre('d1');
ok('modo completo trae más diapositivas que el intensivo', r.n > k1, r.n + ' > ' + k1);
await cierra();
r = await abre('esc');
ok('solo diagrama escalera: 8 ejercicios con su solución', r.vis && (r.h.match(/Solución/g) || []).length === 8, r.n);
await cierra();
r = await abre('sim');
ok('simulacro del examen', r.vis && /Simulacro del examen/.test(r.t) && /Simulacro 1 de/.test(r.h), r.n);
await cierra();
const t1 = await ev(() => { document.querySelector('details.sub').open = true; const b = document.querySelector('[data-act=rg-proj][data-q=t]'); b.click(); return b.dataset.id; }); await esp(400);
r = await ev(() => ({ vis: !document.getElementById('proj').hidden, t: window.E.proj.t.titulo, h0: window.E.proj.s[0].h }));
const tit1 = await ev(id => window.E.TEMAS.find(x => x.id === id).titulo, t1);
ok('un tema a la vez, con su título', r.vis && r.t === tit1 && r.h0 === tit1, tit1);
await cierra();
// impresiones con títulos, no claves
await ev(() => document.querySelector('[data-act=rg-imp][data-q=plan]').click()); await esp(400);
const plan = await ev(() => document.getElementById('print-root').innerText);
const claves = await ev(() => window.E.TEMAS.map(t => t.id));
ok('el plan impreso trae los títulos de los temas (no las claves)', plan.includes(tit1) && !claves.some(c => plan.includes(c)), '');
await ev(() => { location.hash = '#/regul'; }); await esp(400);
await ev(() => document.querySelector('[data-act=rg-imp][data-q=guia]').click()); await esp(400);
const guia = await ev(() => document.getElementById('print-root').innerText);
ok('la guía por alumno trae títulos (no claves)', /Repasa primero/.test(guia) && !claves.some(c => guia.includes(c)), '');
// v1.56.0: el dado solo elige entre los que van a regularización
await ev(() => { location.hash = '#/regul'; }); await esp(400);
await ev(() => document.querySelector('[data-act=rg-proj][data-q=d1]').click()); await esp(400);
const vistos = new Set(); for (let k = 0; k < 25; k++) { const nom = await ev(() => { document.querySelector('[data-act=proj-azar]').click(); return document.querySelector('#pj-azar b').textContent; }); vistos.add(nom); }
await cierra();
ok('el dado del curso solo elige a los de regularización', [...vistos].every(n => n === 'Beto Soto Mena' || n === 'Carla Díaz Ortiz') && vistos.size === 2, [...vistos].join(', '));
ok('sin errores de página', errs.length === 0, errs.join(' | '));
await b.close();
