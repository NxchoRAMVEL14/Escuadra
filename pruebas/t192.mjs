// v1.53.0: regularización (quién va, curso, examen con escalera que cuenta, acta PDF y Excel) y la regla de 5.5 a 5.9
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
const OUT = (process.env.OUT_DIR || '/tmp/escuadra-pruebas') + '/t192';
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
// impresiones del curso
const imp = async q => { await ev(q => document.querySelector('[data-act=rg-imp][data-q=' + q + ']').click(), q); await esp(400); return ev(() => { const r = document.getElementById('print-root'); return { t: r.innerText, svg: r.querySelectorAll('.esc-svg').length, pr: r.querySelectorAll('.pr').length }; }); };
let r = await imp('plan');
ok('plan del curso: dos días con temas, escalera y simulacro', /Plan del curso de regularización/.test(r.t) && /Simulacro/.test(r.t) && /TON/.test(r.t) && /9:00 a 13:00/.test(r.t) && /Beto Soto Mena/.test(r.t), '');
r = await imp('guia');
ok('guía de repaso: una por alumno con sus temas y 2 ejercicios de escalera', r.pr === 2 && r.svg === 4 && /Para acreditar necesitas sacar/.test(r.t) && /Repasa primero/.test(r.t), r.pr + ' · ' + r.svg);
r = await imp('lista');
ok('lista de asistencia del curso con firma', /Lista de asistencia/.test(r.t) && /Firma/.test(r.t) && /Carla Díaz Ortiz/.test(r.t));
// examen
await ev(() => { location.hash = '#/regul'; }); await esp(500);
await ev(() => document.querySelector('[data-act=rg-gen]').click()); await esp(800);
const ex = await ev(() => window.E.regul.examen(window.E.data.grupoActual()));
const tot = ex ? ex.items.reduce((s, it) => s + it.pts, 0) : 0;
ok('examen de regularización: 20 preguntas de 80 pts y 2 de escalera de 10 que sí cuentan', ex && ex.regul && ex.items.length === 20 && Math.abs(tot - 80) < 0.01 && ex.extra.cuenta && ex.extra.ids.length === 2 && ex.extra.idsB.length === 2 && ex.extra.pts === 10 && ex.total === 100 && ex.fecha === '2027-01-06', ex && (ex.items.length + ' · ' + tot));
const nTemas = await ev(() => Object.keys(window.E.regul.horas(window.E.data.grupoActual())).length);
ok('con temas de todo el semestre', nTemas >= 3, nTemas);
await ev(() => document.querySelector('[data-act=ex-print][data-v=A]').click()); await esp(400);
r = await ev(() => { const r = document.getElementById('print-root'); return { t: r.innerText, rieles: r.querySelectorAll('.esc-svg').length }; });
ok('versión A: la escalera dice que sí cuenta y no trae la frase de puntos extra', /Diagrama escalera/.test(r.t) && /sí cuentan/.test(r.t) && !/no pasa nada/.test(r.t) && /Ejercicio 1\./.test(r.t) && r.rieles === 2, r.rieles);
// resultados: Beto todo bien (100) · Carla la mitad de las preguntas y nada de escalera
await ev(([id, B, Cc]) => { const E = window.E, S = E.store, g = E.data.grupoActual(); S.update('exa:' + g.id + ':' + id, d => { d.res = {}; d.res[B] = { v: 'A', m: {}, x: {} }; d.items.forEach(it => { d.res[B].m[it.id] = 1; }); d.extra.ids.forEach(x => { d.res[B].x[x] = 1; }); d.res[Cc] = { v: 'B', m: {} }; d.items.forEach((it, i) => { d.res[Cc].m[it.id] = i < 12 ? 1 : 0; }); }, {}); }, [ex.id, BETO, CARLA]);
const res = await ev(([B, Cc]) => { const E = window.E, g = E.data.grupoActual(), R = E.regul; return [B, Cc].map(id => { const x = R.res(g, E.data.alumno(g, id)); return [Math.round(x.pts), x.cal, x.ok, x.curso]; }); }, [BETO, CARLA]);
const ptsC = await ev(([id, Cc]) => { const E = window.E, g = E.data.grupoActual(), ex = E.examen.get(g, id); return ex.items.slice(0, 12).reduce((s, it) => s + it.pts, 0); }, [ex.id, CARLA]);
ok('el examen reemplaza la final: Beto 10 acredita; Carla sin decimales y hacia abajo', res[0][1] === 10 && res[0][2] === true && res[0][3] === 1 && res[1][1] === Math.max(5, Math.floor(ptsC / 10 + 1e-9)) && res[1][2] === (res[1][1] >= 7), JSON.stringify(res) + ' · ' + ptsC);
const toca = await ev(([id, n]) => { const E = window.E, S = E.store, g = E.data.grupoActual(); E.examen.sync(g, E.examen.get(g, id)); return { acts: S.keys('act:' + g.id + ':').length, fin: E.calc.finalSem(g, E.data.alumnos(g)[1].id).suma }; }, [ex.id]);
ok('no toca las calificaciones de los parciales', toca.acts === info.acts && toca.fin === info.fin[1].suma, JSON.stringify(toca));
await ev(id => { location.hash = '#/examen/' + id; }, ex.id); await esp(500);
ok('en el examen dice que es de regularización (sin elegir actividad)', /Examen de regularización: sus resultados van a/.test(await txt()) && !(await ev(() => !!document.querySelector('[data-ch=ex-dest]'))));
// calificación a mano manda sobre el examen
await ev(() => { location.hash = '#/regul'; }); await esp(500);
await ev(aid => { const i = document.querySelector('[data-ch=rg-man][data-aid="' + aid + '"]'); i.value = '8'; i.dispatchEvent(new Event('change', { bubbles: true })); }, CARLA); await esp(400);
const cm = await ev(aid => { const E = window.E, g = E.data.grupoActual(), x = E.regul.res(g, E.data.alumno(g, aid)); return [x.cal, x.ok]; }, CARLA);
ok('tu calificación manda sobre el examen', cm[0] === 8 && cm[1] === true, JSON.stringify(cm));
v = await txt();
ok('tabla final: 2 acreditaron', /Acreditó/.test(v) && (await ev(() => document.querySelectorAll('.fs-kpi div')[2].innerText)).startsWith('2'));
await p.screenshot({ path: OUT + '/regul.png', fullPage: true });
r = await imp('acta');
ok('acta de regularización con firmas y la regla de 5.5 a 5.9', /Acta de calificaciones de regularización/.test(r.t) && /Acreditó/.test(r.t) && /5\.5 a 5\.9 queda en 5/.test(r.t) && /Control escolar/.test(r.t) && /Beto Soto Mena/.test(r.t) && !/Ana Pérez/.test(r.t), '');
// Excel (sin internet en la prueba: baja el CSV de respaldo)
await ev(() => { location.hash = '#/regul'; }); await esp(400);
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), ev(() => document.querySelector('[data-act=rg-xlsx]').click())]);
const ruta = OUT + '/' + dl.suggestedFilename(); await dl.saveAs(ruta); const csv = readFileSync(ruta, 'utf8');
ok('Excel (o CSV si no hay internet) con la calificación de regularización', /Regularizacion_/.test(dl.suggestedFilename()) && /Calificación de regularización/.test(csv) && /Beto Soto Mena/.test(csv) && /Acreditó/.test(csv), dl.suggestedFilename());
// avisos
await ev(() => { location.hash = '#/inicio'; }); await esp(600);
ok('Inicio recuerda las fechas', /Regularización \(2\)/.test(await txt()));
await ev(() => { location.hash = '#/finsem'; }); await esp(600);
ok('Cierre de semestre lleva a Regularización', /Organizarla/.test(await txt()));
ok('sin errores de página', errs.length === 0, errs.join(' | '));
await b.close();
