// v1.57.0: «No presentó proyecto» por equipo en cada parcial: 0 en el proyecto a cada integrante y sin avisos de atraso
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const OUT = (process.env.OUT_DIR || '/tmp/escuadra-pruebas') + '/t195';
mkdirSync(OUT, { recursive: true });
const PORT = process.env.PORT || 8765;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 420, height: 880 }, locale: 'es-MX', timezoneId: 'America/Mexico_City' });
await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('config.js')) return r.fulfill({ body: 'window.ESCUADRA_CONFIG={supabaseUrl:"",supabaseAnonKey:""};', contentType: 'application/javascript' }); if (u.startsWith('http://localhost')) return r.continue(); return r.abort(); });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
await p.clock.install({ time: new Date('2026-12-17T08:00:00-06:00') });
const ok = (nombre, cond, extra) => console.log((cond ? 'OK   ' : 'FALLA') + ' ' + nombre + (extra !== undefined ? ' → ' + extra : ''));
const esp = ms => p.waitForTimeout(ms), ev = (fn, x) => p.evaluate(fn, x), txt = () => ev(() => document.getElementById('view').innerText);
await p.goto('http://localhost:' + PORT + '/#/alumnos'); await esp(1500);
await ev(n => { document.getElementById('imp-paste').value = n.join('\n'); document.querySelector('[data-act=import-paste]').click(); }, ['Ana Pérez Lara', 'Beto Soto Mena', 'Carla Díaz Ortiz', 'Dani Luna Vera', 'Eli Rojas Paz', 'Fer Cruz Ruiz']); await esp(400);
await ev(() => { const b = document.querySelector('[data-act=import-confirm]'); if (b) b.click(); window.print = () => { }; }); await esp(400);
const gid = await ev(() => window.E.data.grupoActual().id);
// equipos de 2 en el proyecto del 3.er parcial
await ev(() => { location.hash = '#/proyecto'; }); await esp(500);
await ev(() => { const k = document.getElementById('pj-k'); k.value = '2'; document.querySelector('[data-act=pj-armar][data-m=azar]').click(); }); await esp(300);
await ev(() => document.querySelector('[data-act=pj-edit-ok]').click()); await esp(300);
const pid = await ev(() => { const E = window.E, g = E.data.grupoActual(); const pid = E.proyecto.canon(g, E.calc.parcialActual().id); const d = E.proyecto.doc(g, pid); E.store.update('proy:' + g.id + ':' + pid, x => { x.etapas = x.etapas || {}; x.etapas[d.equipos[0].id] = { [E.proyecto.metas(g, pid)[0].id]: { st: 'ok' } }; }, {}); return pid; });
await ev(pid => { location.hash = '#/proyecto/' + pid; }, pid); await esp(500);
const eqs = await ev(pid => window.E.proyecto.doc(window.E.data.grupoActual(), pid).equipos.map(e => ({ id: e.id, n: e.nombre, al: e.al })), pid);
ok('cada equipo trae el botón «No presentó proyecto»', (await ev(() => document.querySelectorAll('[data-act=pj-np]').length)) === eqs.length, eqs.length);
const E1 = eqs[0];
await ev(eid => document.querySelector('[data-act=pj-np][data-eq="' + eid + '"]').click(), E1.id); await esp(500);
let r = await ev(([pid, E1]) => { const E = window.E, S = E.store, g = E.data.grupoActual(), id = E.pruebas.destino(g, pid), a = id && S.get('act:' + g.id + ':' + id); return { np: E.proyecto.np(g, pid, E1.id), act: !!a, par: a && a.parcial, notas: a ? E1.al.map(x => a.notas[x]) : [], otros: a ? Object.keys(a.notas).length : 0, cal: E.calc.cal(g, a.parcial, E1.al[0]) }; }, [pid, E1]);
ok('marca al equipo y pone 0 en la calificación del proyecto a sus integrantes (solo a ellos)', r.np && r.act && r.notas.every(v => v === 0) && r.otros === E1.al.length, JSON.stringify(r.notas));
ok('la actividad queda en el parcial del proyecto', r.par === (await ev(pid => window.E.calc.parcial(pid).id, pid)), r.par);
let v = await txt();
ok('la tarjeta dice «No presentó» y el botón cambia a quitarlo', /No presentó el proyecto\./.test(v) && /Sí presentó \(quitar\)/.test(v) && /1 no presentó/.test(v), '');
await ev(() => { location.hash = '#/inicio'; }); await esp(600);
v = await txt();
ok('Inicio ya no lo muestra como atrasado', !new RegExp(E1.n + '\\b').test(v.slice(v.indexOf('equipos atrasados'), v.indexOf('equipos atrasados') + 600)) || !/equipos atrasados/.test(v), '');
// en las pruebas del proyecto
await ev(pid => { location.hash = '#/proyecto/' + pid; }, pid); await esp(500);
ok('en Pruebas del proyecto sale «No presentó · 0»', /No presentó · 0/.test(await txt()));
// quitar
await ev(eid => document.querySelector('[data-act=pj-np][data-eq="' + eid + '"]').click(), E1.id); await esp(500);
r = await ev(([pid, E1]) => { const E = window.E, S = E.store, g = E.data.grupoActual(), id = E.pruebas.destino(g, pid), a = id && S.get('act:' + g.id + ':' + id); return { np: E.proyecto.np(g, pid, E1.id), notas: a ? E1.al.map(x => a.notas[x]) : null }; }, [pid, E1]);
ok('«Sí presentó» lo quita y borra el 0', !r.np && r.notas && r.notas.every(x => x === undefined), JSON.stringify(r));
// en el 1.er parcial también
const p1 = await ev(() => { const E = window.E, g = E.data.grupoActual(); return E.proyecto.parciales(g)[0].id; });
await ev(p1 => { location.hash = '#/proyecto/' + p1; }, p1); await esp(500);
const hay1 = await ev(() => !!document.querySelector('[data-act=pj-np]') || !!document.querySelector('[data-act=pj-armar]'));
if (await ev(() => !!document.querySelector('[data-act=pj-armar]'))) { await ev(() => { const k = document.getElementById('pj-k'); k.value = '3'; document.querySelector('[data-act=pj-armar][data-m=azar]').click(); }); await esp(300); await ev(() => document.querySelector('[data-act=pj-edit-ok]').click()); await esp(400); }
await ev(() => document.querySelector('[data-act=pj-np]').click()); await esp(500);
const r1 = await ev(p1 => { const E = window.E, S = E.store, g = E.data.grupoActual(), d = E.proyecto.doc(g, p1), eq = d.equipos.find(e => E.proyecto.np(g, p1, e.id)), id = E.pruebas.destino(g, p1), a = id && S.get('act:' + g.id + ':' + id); return { ok: !!eq, par: a && a.parcial, n: a ? eq.al.map(x => a.notas[x]) : [] }; }, p1);
ok('también en el 1.er parcial, con la actividad en ese parcial', hay1 && r1.ok && r1.par === p1 && r1.n.every(x => x === 0), JSON.stringify(r1));
await p.screenshot({ path: OUT + '/np.png', fullPage: true });
ok('sin errores de página', errs.length === 0, errs.join(' | '));
await b.close();
