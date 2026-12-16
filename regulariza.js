/* Escuadra · v1.53.0 · Regularización (curso y examen para los que reprueban el semestre)
   1) Quién va: la app sugiere a los que no juntaron los puntos del semestre (Cierre de semestre) y tú palomeas.
   2) Curso (por omisión 4 y 5 de enero): asistencia de cada día, plan del curso para el docente y guía de repaso por alumno
      con sus temas débiles y práctica de diagrama escalera.
   3) Examen (por omisión 6 de enero): se genera con los temas de los 3 parciales y ejercicios de escalera que sí cuentan;
      versiones A y B, clave y captura en Examen. No toca las calificaciones de los parciales.
   4) Acta de regularización (PDF y Excel) para entregar (por omisión el 7): la calificación del examen reemplaza la final,
      de 5 a 10, sin decimales, y de 5.5 a 5.9 queda en 5, como la da el sistema de control escolar. */
(function () {
  'use strict';
  const E = window.E, u = E.u, S = E.store, D = E.data, C = E.calc, esc = u.esc;
  const V = E.views, A = E.actions, CH = E.changes, H = E.h, card = H.card, btn = H.btn, link = H.link;
  const RG = E.regul = {}, K = g => 'regul:' + g.id;
  const activos = g => D.alumnos(g).filter(a => a.activo !== false);
  // fechas por omisión: el 4, 5, 6 y 7 de enero que siguen
  RG.FDEF = () => { const h = u.today(), y = Number(h.slice(0, 4)) + (h.slice(5, 7) >= '08' ? 1 : 0); return { c1: y + '-01-04', c2: y + '-01-05', ex: y + '-01-06', ent: y + '-01-07' }; };
  RG.doc = g => { const d = S.get(K(g)) || {}; d.f = Object.assign(RG.FDEF(), d.f || {}); d.sel = d.sel || {}; d.asis = d.asis || {}; d.man = d.man || {}; return d; };
  const upd = (g, fn) => S.update(K(g), d => { d.f = d.f || RG.doc(g).f; d.sel = d.sel || {}; d.asis = d.asis || {}; d.man = d.man || {}; fn(d); }, {});
  RG.fila = (g, a) => E.finsem ? E.finsem.fila(g, a) : (() => { const r = C.finalSem(g, a.id); return { a: a, of: r.parciales.map(v => v == null ? null : C.oficial(v)), suma: r.suma, meta: r.meta, faltan: r.faltan, final: r.final == null ? null : C.oficial(r.final), est: !r.completo ? 'inc' : r.aprobado ? 'ok' : 'ext' }; })();
  RG.sugerido = (g, a) => RG.fila(g, a).est === 'ext';
  RG.va = (g, a, d) => { d = d || RG.doc(g); return d.sel[a.id] != null ? !!d.sel[a.id] : RG.sugerido(g, a); };
  RG.lista = g => { const d = RG.doc(g); return activos(g).filter(a => RG.va(g, a, d)); };
  RG.examen = g => { const d = RG.doc(g); return d.exId && E.examen ? E.examen.get(g, d.exId) : null; };
  // resultado de un alumno: el examen (o la calificación que escribas tú) reemplaza la final del semestre
  RG.res = (g, a, d, ex) => {
    d = d || RG.doc(g); ex = ex === undefined ? RG.examen(g) : ex; const f = RG.fila(g, a), X = E.examen;
    let pts = null, np = false; const r = ex && (ex.res || {})[a.id];
    if (r && r.np) np = true; else if (ex && X) { const p = X.puntaje(ex, a.id); if (p != null) pts = p / (Number(ex.total) || 100) * 100; }
    const man = d.man[a.id], cal = man != null && man !== '' ? C.oficial(Number(man) * 10) : pts != null ? C.oficial(pts) : null;
    const as = d.asis[a.id] || {}, curso = (as.c1 ? 1 : 0) + (as.c2 ? 1 : 0);
    return { a: a, f: f, pts: pts, np: np, man: man != null && man !== '', cal: cal, final: cal != null ? cal : f.final, ok: cal != null && cal >= C.min10(), curso: curso };
  };
  const RES = x => x.cal != null ? (x.ok ? ['Acreditó', 'ok'] : ['No acreditó', 'bad']) : x.np ? ['No presentó', 'bad'] : ['Pendiente', 'warn'];
  const fl = (s, d) => s ? u.fLarga(s) : d;
  const tema = id => (E.TEMAS || []).find(x => x.id === id), tTit = id => { const t = tema(id); return t ? t.titulo : id; };

  /* ---------- temas del semestre (lo visto en los 3 parciales), del más débil al más fuerte ---------- */
  RG.temas = g => {
    const X = E.examen, h = {}; if (!X) return [];
    D.parciales().forEach(p => { let t = {}; try { t = X.temasVistos(g, p.id, u.addDays(p.fin, 1)); } catch (e) { } Object.keys(t).forEach(k => { h[k] = (h[k] || 0) + t[k]; }); });
    if (!Object.keys(h).length) X.list(g).forEach(ex => (ex.items || []).forEach(it => { const b = (E.BANCO || []).find(x => x.id === it.id); if (b && b.tema) h[b.tema] = (h[b.tema] || 0) + 1; }));
    let deb = {}; try { deb = X.debilidad(g); } catch (e) { }
    return Object.keys(h).map(t => ({ t: t, h: h[t], p: deb[t] })).sort((a, b) => ((a.p == null ? 0.75 : a.p) - (b.p == null ? 0.75 : b.p)) || b.h - a.h);
  };
  RG.horas = g => { const X = E.examen, h = {}; D.parciales().forEach(p => { let t = {}; try { t = X.temasVistos(g, p.id, u.addDays(p.fin, 1)); } catch (e) { } Object.keys(t).forEach(k => { h[k] = (h[k] || 0) + t[k]; }); });
    if (!Object.keys(h).length) RG.temas(g).forEach(x => { h[x.t] = x.h; }); return h; };

  /* ---------- examen de regularización ---------- */
  RG.generar = (g, o) => {
    const X = E.examen, d = RG.doc(g), ps = D.parciales(), id = u.uid('exa'), xn = Math.max(0, Math.min(4, o.xn)), xp = Math.max(1, Math.min(20, o.xp)), total = 100;
    const horas = RG.horas(g); if (!Object.keys(horas).length) return null;
    const r = X.generar(g, { pid: ps[ps.length - 1].id, fecha: d.f.ex, n: o.n, total: total - xn * xp, dur: o.dur, mezcla: 'eq', abiertas: 2, repaso: false, seed: id, horas: horas });
    if (!r.items.length) return null;
    const xt = xn && E.escEj ? Object.assign(X.extraAzar(g, id, xn, true), { pts: xp, cuenta: true }) : null;
    S.put('exa:' + g.id + ':' + id, { id: id, parcial: ps[ps.length - 1].id, titulo: 'Examen de regularización', fecha: d.f.ex, dur: o.dur, total: total, mezcla: 'eq', abiertas: 2, seed: id, items: r.items, horas: r.horas, rep: [], extra: xt, regul: true, creado: new Date().toISOString(), res: {} });
    upd(g, x => { x.exId = id; });
    return id;
  };

  /* ---------- vista ---------- */
  V.regul = () => {
    const g = D.grupoActual(); if (!g) return H.noGroup(); const al = activos(g); if (!al.length) return H.needAlumnos('Regularización');
    const d = RG.doc(g), L = al.filter(a => RG.va(g, a, d)), ex = RG.examen(g), hoy = u.today(), ps = D.parciales();
    const faltan = u.diffDays(hoy, d.f.ex);
    let h = card('<h3>📚 Regularización · ' + esc(g.nombre) + '</h3><p class="small">Para los que reprueban el semestre: curso, examen y acta. La calificación del examen <b>reemplaza la final</b> (de 5 a 10, sin decimales; de 5.5 a 5.9 queda en 5, como en el sistema de control escolar). Acredita con ' + C.min10() + ' o más.</p>' +
      '<div class="fgrid"><label class="fld"><span>Curso · día 1</span><input type="date" value="' + d.f.c1 + '" data-ch="rg-f" data-k="c1"></label><label class="fld"><span>Curso · día 2</span><input type="date" value="' + d.f.c2 + '" data-ch="rg-f" data-k="c2"></label>' +
      '<label class="fld"><span>Examen</span><input type="date" value="' + d.f.ex + '" data-ch="rg-f" data-k="ex"></label><label class="fld"><span>Entregar calificaciones</span><input type="date" value="' + d.f.ent + '" data-ch="rg-f" data-k="ent"></label></div>' +
      '<label class="fld"><span>Horario (cuando lo confirmen)</span><input value="' + esc(d.horario || '') + '" placeholder="Pendiente por confirmar" data-ch="rg-hor"></label>' +
      '<div class="fs-kpi"><div class="bad"><b>' + L.length + '</b><span>Van</span></div><div><b>' + (faltan >= 0 ? faltan : 0) + '</b><span>Días para el examen</span></div><div class="ok"><b>' + L.filter(a => RG.res(g, a, d, ex).ok).length + '</b><span>Acreditaron</span></div></div>');
    // 1) quién va
    const filas = al.map(a => ({ a: a, f: RG.fila(g, a), va: RG.va(g, a, d), sug: RG.sugerido(g, a) })).sort((x, y) => (y.sug - x.sug) || (x.a.num - y.a.num));
    h += card('<h3>1 · ¿Quién va?</h3><p class="small">Ya vienen palomeados los que no juntaron ' + (C.min10() * ps.length) + ' puntos entre los ' + ps.length + ' parciales. Quita o agrega a quien tú decidas.</p><ul class="plain">' +
      filas.map(x => '<li><label class="ck"><input type="checkbox" data-ch="rg-sel" data-aid="' + x.a.id + '"' + (x.va ? ' checked' : '') + '><span><b>' + x.a.num + '. ' + esc(x.a.nombre) + '</b> <span class="chip ' + (x.f.est === 'ext' ? 'bad' : x.f.est === 'inc' ? 'warn' : 'ok') + '">' + (x.f.est === 'ext' ? 'Reprueba' : x.f.est === 'inc' ? 'Incompleto' : 'Aprueba') + '</span><br><small class="muted">Parciales ' + x.f.of.map(v => v == null ? '—' : v).join(', ') + ' · juntó ' + x.f.suma + ' de ' + x.f.meta + ' · final ' + (x.f.final == null ? '—' : x.f.final) + '</small></span></label></li>').join('') + '</ul>' +
      btn('↺ Solo los que reprueban', 'rg-sug', '', 'small ghost'));
    if (!L.length) return { t: 'Regularización', h: h + card('<p class="small">Nadie va a regularización. Si alguien debe ir, palomealo arriba.</p>') };
    // 2) curso
    h += card('<h3>2 · Curso · ' + fl(d.f.c1, 'día 1') + ' y ' + fl(d.f.c2, 'día 2') + '</h3><p class="small">Marca quién vino cada día.</p><div class="tbl-wrap"><table class="fs-t"><thead><tr><th>No.</th><th>Alumno</th><th>' + u.fCorta(d.f.c1) + '</th><th>' + u.fCorta(d.f.c2) + '</th></tr></thead><tbody>' +
      L.map(a => { const as = d.asis[a.id] || {}; return '<tr><td>' + a.num + '</td><td style="text-align:left">' + esc(u.corto(a.nombre)) + '</td>' + ['c1', 'c2'].map(k => '<td><input type="checkbox" aria-label="Asistió" data-ch="rg-as" data-aid="' + a.id + '" data-k="' + k + '"' + (as[k] ? ' checked' : '') + '></td>').join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="row gap wrap mt">' + btn('🖨 Plan del curso', 'rg-imp', 'data-q="plan"', 'primary small') + btn('🖨 Guía de repaso por alumno', 'rg-imp', 'data-q="guia"', 'small') + btn('🖨 Lista de asistencia', 'rg-imp', 'data-q="lista"', 'small') + '</div>' +
      '<p class="muted small">El plan reparte en los dos días los temas del semestre, empezando por los que más le costaron al grupo, y termina con práctica de diagrama escalera y un simulacro. La guía trae los temas débiles de cada alumno y dos ejercicios de escalera para practicar.</p>');
    h += proyHTML(g, d);
    // 3) examen
    if (!ex) h += card('<h3>3 · Examen · ' + fl(d.f.ex, '') + '</h3><p class="small">Se arma con los temas de los ' + ps.length + ' parciales (más preguntas de lo que más les costó) y ejercicios de diagrama escalera que <b>sí cuentan</b>. Tiene versión A y B y su clave.</p>' +
      '<div class="fgrid"><label class="fld"><span>Preguntas</span><input id="rg-n" type="number" min="8" max="40" value="20"></label><label class="fld"><span>Ejercicios de escalera</span><select id="rg-xn">' + [0, 1, 2, 3, 4].map(n => '<option value="' + n + '"' + (n === 2 ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
      '<label class="fld"><span>Puntos por ejercicio de escalera</span><input id="rg-xp" type="number" min="1" max="20" value="10"></label><label class="fld"><span>Duración (min)</span><input id="rg-dur" type="number" min="30" max="180" value="100"></label></div>' +
      btn('📝 Generar examen de regularización', 'rg-gen', '', 'primary'));
    else { const cap = L.filter(a => { const r = (ex.res || {})[a.id]; return r && (r.np || (r.m && Object.keys(r.m).length)); }).length, dI = 'data-id="' + ex.id + '"';
      h += card('<h3>3 · Examen · ' + fl(d.f.ex, '') + '</h3><p class="small">' + (ex.items || []).length + ' preguntas' + (ex.extra ? ' y ' + (ex.extra.ids || []).length + ' ejercicios de escalera (' + ex.extra.pts + ' pts c/u, sí cuentan)' : '') + ' · ' + ex.total + ' puntos · capturados ' + cap + ' de ' + L.length + '.</p>' +
        '<div class="row gap wrap">' + btn('🖨 Versión A', 'ex-print', dI + ' data-v="A"', 'primary small') + btn('🖨 Versión B', 'ex-print', dI + ' data-v="B"', 'small') + btn('🖨 Clave', 'ex-clave', dI, 'small') + link('✍️ Capturar resultados', 'examen/' + ex.id + '/captura', 'small') + link('Ver o cambiar preguntas', 'examen/' + ex.id, 'small ghost') + '</div>' +
        '<details class="sub"><summary>Hacer otro examen</summary><p class="small">Borra este y genera uno nuevo (se pierden sus resultados capturados).</p>' + btn('🗑 Borrar este examen', 'rg-exdel', '', 'small ghost') + '</details>'); }
    // 4) calificaciones y acta
    const R = L.map(a => RG.res(g, a, d, ex));
    h += card('<h3>4 · Calificaciones y acta · entregar ' + fl(d.f.ent, '') + '</h3><p class="small">La calificación sale del examen. Si calificas de otra forma, escríbela en «Tu calificación» (de 5 a 10) y manda sobre el examen.</p><div class="tbl-wrap"><table class="fs-t"><thead><tr><th>No.</th><th>Alumno</th><th>Final sem.</th><th>Curso</th><th>Examen</th><th>Tu calificación</th><th>Final</th><th>Resultado</th></tr></thead><tbody>' +
      R.map(x => { const st = RES(x); return '<tr><td>' + x.a.num + '</td><td style="text-align:left">' + esc(u.corto(x.a.nombre)) + '</td><td>' + (x.f.final == null ? '—' : x.f.final) + '</td><td>' + x.curso + '/2</td><td>' + (x.np ? 'NP' : x.pts == null ? '—' : u.round(x.pts, 1)) + '</td>' +
        '<td><input type="number" min="5" max="10" step="1" style="width:4.2em" value="' + esc(d.man[x.a.id] == null ? '' : d.man[x.a.id]) + '" data-ch="rg-man" data-aid="' + x.a.id + '" aria-label="Tu calificación"></td><td><b>' + (x.cal == null ? '—' : x.cal) + '</b></td><td><span class="chip ' + st[1] + '">' + st[0] + '</span></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="row gap wrap mt">' + btn('🖨 Acta de regularización (PDF)', 'rg-imp', 'data-q="acta"', 'primary') + btn('⬇️ Excel', 'rg-xlsx', '', '') + '</div>' +
      (R.some(x => x.cal == null && !x.np) ? '<p class="muted small">⚠️ ' + R.filter(x => x.cal == null && !x.np).length + ' sin calificación: captúralos antes de entregar.</p>' : ''));
    return { t: 'Regularización', h: h };
  };

  /* ---------- v1.55.0: proyectar el curso como en clase ----------
     Un recorrido por día con el proyector de las clases: portada, agenda, cada tema (intensivo: lo esencial, conceptos,
     ejemplo y 2 preguntas; completo: todo el tema), ejercicios del banco, diagrama escalera (enunciado y luego su
     solución) y, el día 2, un simulacro del examen. También cada tema por separado. */
  const ESC_DIA = [['e3', 'e4', 'e5', 'e8'], ['e7', 'c1', 'c6', 'e13']];
  const blanco = h => '<div style="background:#fff;border-radius:12px;padding:1.2vh 1.5vw;width:min(92vw,140vh);margin:0 auto;box-sizing:border-box">' + h + '</div>';
  RG.slidesEsc = (ids, n) => {
    const ES = E.escEj, out = []; if (!ES) return out;
    ids.map(id => ES.get(id)).filter(Boolean).slice(0, n).forEach((e, i) => {
      const io = '<table class="pj-io" style="border-collapse:collapse;margin:.6em 0;font-size:clamp(.9rem,1.9vw,1.6rem)">' + e.io.map(x => '<tr><td style="padding:.2em .8em .2em 0;border-bottom:2px solid currentColor;white-space:nowrap"><b>' + esc(x[0]) + '</b></td><td style="padding:.2em .8em;border-bottom:2px solid currentColor">' + esc(x[1]) + '</td></tr>').join('') + '</table>';
      out.push({ k: 'html', h: 'Diagrama escalera ' + (i + 1) + ' · ' + e.t, html: '<p class="pj-q sm">' + esc(e.q) + '</p>' + io + '<p class="pj-foot">Dibújalo en tu libreta y luego vemos la solución.</p>' });
      out.push({ k: 'html', h: 'Solución · ' + e.t, html: blanco(ES.svg(e.sol)) });
    });
    return out;
  };
  const qBanco = (b, rnd) => { const x = E.ejer.pregunta(b, rnd); return { k: 'q', q: x.q, opts: x.opts, ok: x.ok, a: x.a }; };
  RG.slidesTema = (tid, modo) => {
    const t = tema(tid); if (!t || !E.proj) return [];
    let s = E.proj.slides(t);
    if (modo !== 'completo') { let nq = 0; s = s.filter(x => x.k === 'cover' || x.k === 'list' || x.k === 'terms' || (x.k === 'q' && nq++ < 2)); }
    const ej = E.ejer ? E.ejer.items(tid).slice().sort((a, b) => a.niv - b.niv).slice(0, modo === 'completo' ? 4 : 2) : [], rnd = Math.random;
    ej.forEach((b, i) => { const q = qBanco(b, rnd); q.h = 'Ejercicio ' + (i + 1) + ' de ' + ej.length + ' · ' + t.titulo; s.push(q); });
    return s;
  };
  RG.slidesDia = (g, n, modo) => {
    const d = RG.doc(g), ts = RG.dias(g)[n - 1] || [], f = n === 1 ? d.f.c1 : d.f.c2;
    const s = [{ k: 'cover', h: 'Curso de regularización · Día ' + n, sub: u.fLarga(f) + (d.horario ? ' · ' + d.horario : ''), p: n === 1 ? 'Repasamos lo que más costó del semestre. Pon atención, pregunta todo y resuelve cada ejercicio en tu libreta.' : 'Hoy terminamos los temas, practicamos temporizadores y contadores y hacemos un simulacro del examen.' },
    ];
    const ag = ts.map(x => tTit(x.t)).concat([n === 1 ? 'Diagrama escalera: NA, NC, paro y autorretención' : 'Diagrama escalera: temporizador y contadores']).concat(n === 2 ? ['Simulacro del examen'] : []), np = Math.ceil(ag.length / 6);
    for (let k = 0; k < np; k++) s.push({ k: 'list', h: 'Hoy vemos' + (np > 1 ? ' (' + (k + 1) + ' de ' + np + ')' : ''), items: ag.slice(k * 6, k * 6 + 6) });
    ts.forEach(x => { s.push.apply(s, RG.slidesTema(x.t, modo)); });
    s.push({ k: 'cover', h: 'Diagrama escalera', sub: n === 1 ? 'Contactos NA y NC, lógica Y / O, paro y autorretención' : 'Temporizador TON y contadores CTU y CTD', p: 'En el examen vienen ejercicios así y sí cuentan.' });
    s.push.apply(s, RG.slidesEsc(ESC_DIA[n - 1], modo === 'completo' ? 4 : 3));
    if (n === 2) s.push.apply(s, RG.slidesSim(g));
    s.push({ k: 'vida', h: n === 1 ? 'Mañana seguimos' : 'El examen', p: n === 1 ? 'Repasa en casa los temas de hoy y tu guía. Mañana: el resto de los temas, temporizadores, contadores y simulacro.' : u.fLarga(d.f.ex) + (d.horario ? ', ' + d.horario : '') + '. Acreditas con ' + C.min10() + ' o más. Trae lápiz, borrador y calculadora. ¡Tú puedes!' });
    return s;
  };
  // simulacro: una pregunta del banco de cada tema del semestre (hasta 10), de lo que más les costó
  RG.slidesSim = g => {
    if (!E.ejer) return []; const T = RG.temas(g), qs = [];
    T.forEach(x => { if (qs.length >= 10) return; const b = E.ejer.items(x.t).filter(y => y.tipo !== 'ab').sort((a, c) => a.niv - c.niv)[0]; if (b) qs.push([b, x.t]); });
    if (!qs.length) return [];
    const s = [{ k: 'cover', h: 'Simulacro del examen', sub: qs.length + ' preguntas · una de cada tema', p: 'Contesta en tu libreta sin ver la respuesta. Al final cuenta tus aciertos.' }];
    qs.forEach((y, i) => { const q = qBanco(y[0]); q.h = 'Simulacro ' + (i + 1) + ' de ' + qs.length + ' · ' + tTit(y[1]); s.push(q); });
    s.push({ k: 'vida', h: '¿Cuántas acertaste?', p: 'Si sacaste ' + Math.ceil(qs.length * 0.7) + ' o más, vas bien. Las que fallaste son las que repasas hoy en casa.' });
    return s;
  };
  function proyHTML(g, d) {
    const D2 = RG.dias(g), modo = E.ui.rgModo || 'intensivo', nT = id => { const t = tema(id); return t ? esc(t.titulo) : esc(id); };
    return card('<h3>📽 Proyectar el curso</h3><p class="small">Como en clase: pantalla completa, flechas o toque para avanzar, 🎲 alumno al azar (solo entre los que van a regularización) y 🌓 claro u oscuro. Las preguntas y los diagramas muestran la respuesta al tocar.</p>' +
      '<div class="cl-seg">' + [['intensivo', '⚡ Intensivo'], ['completo', 'Completo']].map(m => btn(m[1], 'rg-modo', 'data-m="' + m[0] + '"', 'small' + (modo === m[0] ? ' on ok' : ''))).join('') + '</div>' +
      '<p class="muted small">' + (modo === 'intensivo' ? 'Intensivo: de cada tema lo esencial, conceptos clave, el ejemplo, 2 preguntas y 2 ejercicios; 3 diagramas escalera por día.' : 'Completo: cada tema como en tus clases (con figuras y videos), 4 ejercicios por tema y 4 diagramas escalera por día.') + '</p>' +
      '<div class="row gap wrap">' + btn('📽 Día 1 · ' + u.fCorta(d.f.c1) + ' (' + D2[0].length + ' temas)', 'rg-proj', 'data-q="d1"', 'primary') + btn('📽 Día 2 · ' + u.fCorta(d.f.c2) + ' (' + D2[1].length + ' temas)', 'rg-proj', 'data-q="d2"', 'primary') + '</div>' +
      '<div class="row gap wrap mt">' + btn('🪜 Solo diagrama escalera', 'rg-proj', 'data-q="esc"', 'small') + btn('📝 Simulacro del examen', 'rg-proj', 'data-q="sim"', 'small') + '</div>' +
      '<details class="sub"><summary>Un tema a la vez</summary>' + D2.map((ts, i) => '<p class="small mt"><b>Día ' + (i + 1) + '</b></p><ul class="plain">' + ts.map(x => '<li class="row gap wrap"><span style="flex:1">' + nT(x.t) + (x.p != null ? ' <small class="muted">(' + Math.round(x.p * 100) + ' %)</small>' : '') + '</span>' + btn('📽', 'rg-proj', 'data-q="t" data-id="' + x.t + '" aria-label="Proyectar el tema"', 'small') + (E.ejer && E.ejer.hay(x.t) ? btn('📝', 'rg-proj', 'data-q="ej" data-id="' + x.t + '" aria-label="Ejercicios del tema"', 'small ghost') : '') + '</li>').join('') + '</ul>').join('') + '</details>');
  }
  A['rg-modo'] = el => { E.ui.rgModo = el.dataset.m; if (E.render) E.render(); };
  A['rg-proj'] = el => {
    const g = D.grupoActual(), q = el.dataset.q, modo = E.ui.rgModo || 'intensivo'; if (!E.proj) return; let t, s;
    if (q === 'd1' || q === 'd2') { const n = q === 'd1' ? 1 : 2; t = { id: 'regul-' + q, titulo: 'Curso de regularización · Día ' + n }; s = RG.slidesDia(g, n, modo); }
    else if (q === 'esc') { t = { id: 'regul-esc', titulo: 'Diagrama escalera' }; s = [{ k: 'cover', h: 'Diagrama escalera', sub: 'Curso de regularización', p: 'Del más sencillo a temporizadores y contadores.' }].concat(RG.slidesEsc(ESC_DIA[0].concat(ESC_DIA[1]), 8)); }
    else if (q === 'sim') { t = { id: 'regul-sim', titulo: 'Simulacro del examen' }; s = RG.slidesSim(g); }
    else if (q === 'ej') { const tm = tema(el.dataset.id); t = { id: 'regul-ej-' + el.dataset.id, titulo: 'Ejercicios: ' + (tm ? tm.titulo : el.dataset.id) }; s = E.ejer ? E.ejer.slides(el.dataset.id) : []; }
    else { const tm = tema(el.dataset.id); t = { id: 'regul-' + el.dataset.id, titulo: tm ? tm.titulo : el.dataset.id }; s = RG.slidesTema(el.dataset.id, modo); }
    if (!s || !s.length) { u.toast('No hay contenido para proyectar todavía', 'err'); return; }
    E.proj.abrir(t, s);
  };

  /* ---------- cambios ---------- */
  CH['rg-f'] = el => { const g = D.grupoActual(); if (!el.value) return; upd(g, d => { d.f[el.dataset.k] = el.value; }); const ex = RG.examen(g); if (ex && el.dataset.k === 'ex') S.update('exa:' + g.id + ':' + ex.id, x => { x.fecha = el.value; }); if (E.render) E.render(); };
  CH['rg-hor'] = el => { const g = D.grupoActual(); upd(g, d => { d.horario = el.value.trim(); }); };
  CH['rg-sel'] = el => { const g = D.grupoActual(); upd(g, d => { d.sel[el.dataset.aid] = el.checked; }); if (E.render) E.render(); };
  A['rg-sug'] = () => { const g = D.grupoActual(); upd(g, d => { d.sel = {}; }); if (E.render) E.render(); };
  CH['rg-as'] = el => { const g = D.grupoActual(); upd(g, d => { const a = d.asis[el.dataset.aid] = d.asis[el.dataset.aid] || {}; if (el.checked) a[el.dataset.k] = 1; else delete a[el.dataset.k]; }); };
  CH['rg-man'] = el => { const g = D.grupoActual(), v = el.value === '' ? '' : Math.max(5, Math.min(10, Math.floor(Number(el.value)))); upd(g, d => { if (v === '' || isNaN(v)) delete d.man[el.dataset.aid]; else d.man[el.dataset.aid] = v; }); if (E.render) E.render(); };
  A['rg-gen'] = () => {
    const g = D.grupoActual(), v = id => (document.getElementById(id) || {}).value;
    const id = RG.generar(g, { n: Math.max(8, Math.min(40, Number(v('rg-n')) || 20)), xn: Number(v('rg-xn')) || 0, xp: Number(v('rg-xp')) || 10, dur: Number(v('rg-dur')) || 100 });
    if (!id) { u.toast('No encontré temas con preguntas en el banco para este semestre', 'err', 5000); return; }
    u.toast('Examen de regularización listo: imprime la A, la B y la clave', 'ok', 4500); if (E.render) E.render();
  };
  A['rg-exdel'] = () => { const g = D.grupoActual(), ex = RG.examen(g); if (!ex || !confirm('¿Borrar el examen de regularización y sus resultados?')) return; S.del('exa:' + g.id + ':' + ex.id); upd(g, d => { delete d.exId; }); if (E.render) E.render(); };

  /* ---------- impresiones ---------- */
  const enc = (g, tit) => { const c = D.cfg(); return '<h2>' + esc(tit) + '</h2><p class="fs-sub">' + esc((c.plantel || 'CETAC 19') + ' · Grupo ' + g.nombre + (g.modulo ? ' · ' + g.modulo : '') + (c.ciclo ? ' · Ciclo ' + c.ciclo : '')) + '</p>'; };
  const cuando = d => 'Curso: ' + u.fLarga(d.f.c1) + ' y ' + u.fLarga(d.f.c2) + ' · Examen: ' + u.fLarga(d.f.ex) + (d.horario ? ' · Horario: ' + d.horario : ' · Horario por confirmar');
  RG.dias = g => { const T = RG.temas(g), m = Math.ceil(T.length / 2); return [T.slice(0, m), T.slice(m)]; };
  RG.plan = g => {
    const d = RG.doc(g), T = RG.temas(g), L = RG.lista(g), mitad = Math.ceil(T.length / 2), pc = x => x.p == null ? '' : ' <span class="tiny">(el grupo: ' + Math.round(x.p * 100) + ' %)</span>';
    const dia = (f, ts, extra) => '<h3 style="margin:4mm 0 1mm">' + esc(u.fLarga(f)) + '</h3><ol>' + ts.map(x => '<li>' + esc(tTit(x.t)) + pc(x) + '</li>').join('') + extra.map(x => '<li><b>' + esc(x) + '</b></li>').join('') + '</ol>';
    return '<div class="pr fs-pr">' + enc(g, 'Plan del curso de regularización') + '<p class="fs-sub">' + esc(cuando(d)) + '</p>' +
      '<p>Temas de los ' + D.parciales().length + ' parciales, primero los que más le costaron al grupo. Cada tema: explicación corta, un ejemplo resuelto y 2 o 3 ejercicios que ellos resuelven.</p>' +
      dia(d.f.c1, T.slice(0, mitad), ['Diagrama escalera: contactos NA y NC, lógica Y / O, paro de emergencia y arranque-paro con autorretención (resolver 3 ejercicios en el pizarrón)']) +
      dia(d.f.c2, T.slice(mitad), ['Diagrama escalera: temporizador TON y contadores CTU y CTD (2 ejercicios)', 'Simulacro del examen (30 min) y revisión de dudas']) +
      '<h3 style="margin:4mm 0 1mm">Alumnos (' + L.length + ')</h3><p>' + L.map(a => a.num + '. ' + esc(a.nombre)).join(' · ') + '</p></div>';
  };
  RG.guia = g => {
    const d = RG.doc(g), L = RG.lista(g), ES = E.escEj, m = C.min10();
    return L.map((a, i) => {
      const f = RG.fila(g, a), td = E.casa ? E.casa.temasDebiles(g, a) : { ts: [] }, ts = td.ts.length ? td.ts : RG.temas(g).slice(0, 3).map(x => x.t);
      const ej = ES ? ES.azar(2, (() => { let s = (i + 7) * 9973; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(), []).slice(0, 2) : [];
      return '<div class="pr fs-pr" style="' + (i ? 'page-break-before:always;break-before:page' : '') + '">' + enc(g, 'Guía de repaso · regularización') +
        '<p><b>' + a.num + '. ' + esc(a.nombre) + '</b></p><p class="fs-sub">' + esc(cuando(d)) + '</p>' +
        '<p>Tus parciales: ' + f.of.map(v => v == null ? '—' : v).join(', ') + ' · final ' + (f.final == null ? '—' : f.final) + '. <b>Para acreditar necesitas sacar ' + m + ' o más en el examen</b> (su calificación reemplaza tu final).</p>' +
        '<h3 style="margin:3mm 0 1mm">Repasa primero</h3><ol>' + ts.map(t => '<li>' + esc(tTit(t)) + '</li>').join('') + '</ol>' +
        '<h3 style="margin:3mm 0 1mm">Practica diagrama escalera</h3><p class="tiny">Dibuja entre los rieles: contactos (NA o NC) a la izquierda y la carga a la derecha. En el examen vienen ejercicios parecidos y sí cuentan.</p>' +
        ej.map((id, k) => { const e = ES.get(id); return '<div style="break-inside:avoid;margin:2mm 0"><p><b>' + (k + 1) + '. ' + esc(e.t) + '.</b> ' + esc(e.q) + '</p><div style="display:flex;gap:3mm"><div style="flex:0 0 52mm;font-size:8.5pt">' + ES.ioHTML(e) + '</div><div style="flex:1;border:1px solid #888;border-radius:1.5mm;padding:1mm">' + ES.blanco(Math.max(110, Math.round(ES.alto(e.sol) * 1.2) + 20)) + '</div></div></div>'; }).join('') +
        '<style>.esc-io{border-collapse:collapse;width:100%}.esc-io th,.esc-io td{border:1px solid #000;padding:.6mm 1.2mm;text-align:left}.esc-io th{background:#eee}</style></div>';
    }).join('');
  };
  RG.listaAs = g => { const d = RG.doc(g), L = RG.lista(g);
    return '<div class="pr fs-pr">' + enc(g, 'Lista de asistencia · curso de regularización') + '<p class="fs-sub">' + esc(cuando(d)) + '</p><table class="fs-t"><thead><tr><th>No.</th><th>Alumno</th><th>' + esc(u.fCorta(d.f.c1)) + '</th><th>' + esc(u.fCorta(d.f.c2)) + '</th><th>Examen ' + esc(u.fCorta(d.f.ex)) + '</th><th style="width:38mm">Firma</th></tr></thead><tbody>' +
      L.map(a => '<tr style="height:9mm"><td>' + a.num + '</td><td style="text-align:left">' + esc(a.nombre) + '</td><td></td><td></td><td></td><td></td></tr>').join('') + '</tbody></table></div>'; };
  RG.acta = g => { const d = RG.doc(g), ex = RG.examen(g), R = RG.lista(g).map(a => RG.res(g, a, d, ex)), c = D.cfg(), ps = D.parciales();
    return '<div class="pr fs-pr">' + enc(g, 'Acta de calificaciones de regularización') + '<p class="fs-sub">' + esc('Curso: ' + u.fLarga(d.f.c1) + ' y ' + u.fLarga(d.f.c2) + ' · Examen: ' + u.fLargaA(d.f.ex)) + '</p>' +
      '<table class="fs-t"><thead><tr><th>No.</th><th>Alumno</th>' + ps.map(p => '<th>' + esc(p.nombre) + '</th>').join('') + '<th>Final del semestre</th><th>Curso (días)</th><th>Calificación de regularización</th><th>Resultado</th></tr></thead><tbody>' +
      R.map(x => '<tr><td>' + x.a.num + '</td><td style="text-align:left">' + esc(x.a.nombre) + '</td>' + x.f.of.map(v => '<td>' + (v == null ? '—' : v) + '</td>').join('') + '<td>' + (x.f.final == null ? '—' : x.f.final) + '</td><td>' + x.curso + '/2</td><td><b>' + (x.cal == null ? (x.np ? 'NP' : '') : x.cal) + '</b></td><td>' + RES(x)[0] + '</td></tr>').join('') + '</tbody></table>' +
      '<p class="fs-sub">La calificación del examen de regularización reemplaza la final del semestre: de 5 a 10, sin decimales (de 5.5 a 5.9 queda en 5). Acredita con ' + C.min10() + ' o más. NP = no presentó (conserva su calificación final).</p>' +
      '<div style="display:flex;justify-content:space-around;margin-top:22mm;text-align:center;font-size:9pt"><div style="border-top:1px solid #000;width:65mm;padding-top:1mm">' + esc(c.docente || 'Docente') + '<br>Docente</div><div style="border-top:1px solid #000;width:65mm;padding-top:1mm">Control escolar<br>Recibió</div></div></div>'; };
  A['rg-imp'] = el => { const g = D.grupoActual(), q = el.dataset.q;
    if (!RG.lista(g).length) { u.toast('Nadie va a regularización', 'err'); return; }
    if (q === 'plan') E.print.run(RG.plan(g), { title: 'Plan del curso de regularización' });
    else if (q === 'guia') E.print.run(RG.guia(g), { title: 'Guías de repaso · regularización' });
    else if (q === 'lista') E.print.run(RG.listaAs(g), { title: 'Asistencia · regularización' });
    else E.print.run(RG.acta(g), { title: 'Acta de regularización · ' + g.nombre, landscape: true }); };
  RG.filas = g => { const d = RG.doc(g), ex = RG.examen(g), ps = D.parciales();
    return [['No.', 'Alumno'].concat(ps.map(p => p.nombre), ['Final del semestre', 'Días de curso', 'Puntos del examen', 'Calificación de regularización', 'Resultado'])]
      .concat(RG.lista(g).map(a => { const x = RG.res(g, a, d, ex); return [x.a.num, x.a.nombre].concat(x.f.of.map(v => v == null ? '' : v), [x.f.final == null ? '' : x.f.final, x.curso, x.pts == null ? (x.np ? 'NP' : '') : u.round(x.pts, 1), x.cal == null ? (x.np ? 'NP' : '') : x.cal, RES(x)[0]]); })); };
  A['rg-xlsx'] = async () => { const g = D.grupoActual(), rows = RG.filas(g), nom = ('Regularizacion_' + (g.grupo || g.nombre) + '_' + u.today()).replace(/[^A-Za-z0-9_-]+/g, '_');
    if (rows.length < 2) { u.toast('Nadie va a regularización', 'err'); return; }
    try { if (!window.XLSX) { u.toast('Preparando Excel…'); await u.loadScript(E.XLSX_CDN); } const X = window.XLSX, ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 5 }, { wch: 40 }].concat(rows[0].slice(2).map(() => ({ wch: 14 }))); const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Regularización'); X.writeFile(wb, nom + '.xlsx'); u.toast('Excel descargado', 'ok'); }
    catch (e) { const csv = rows.map(r => r.map(x => { const s = x == null ? '' : String(x); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n'), b = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nom + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); u.toast('Sin internet para Excel: descargué un CSV que abre Excel', 'ok', 5000); } };

  /* ---------- enlaces desde Cierre de semestre e Inicio ---------- */
  if (V.finsem) { const vf = V.finsem; V.finsem = function () { const o = vf.apply(null, arguments), g = D.grupoActual(); if (o && o.h && g && activos(g).some(a => RG.sugerido(g, a))) o.h += card('<p class="small">📚 <b>Regularización:</b> curso, examen y acta de los que reprueban. ' + link('Organizarla', 'regul', 'small primary') + '</p>'); return o; }; }
  if (V.inicio) { const vi = V.inicio; V.inicio = function () { const o = vi.apply(null, arguments), g = D.grupoActual(); if (!o || !o.h || !g) return o;
    try { const d = S.get(K(g)); if (d) { const f = RG.doc(g).f, hoy = u.today(), n = RG.lista(g).length; if (n && hoy >= u.addDays(f.c1, -21) && hoy <= f.ent) o.h += card('<p class="small">📚 <b>Regularización (' + n + '):</b> curso ' + esc(u.fCorta(f.c1)) + ' y ' + esc(u.fCorta(f.c2)) + ', examen ' + esc(u.fCorta(f.ex)) + ', entregar ' + esc(u.fCorta(f.ent)) + '. ' + link('Abrir', 'regul', 'small') + '</p>'); } } catch (e) { }
    return o; }; }
})();
