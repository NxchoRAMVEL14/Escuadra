/* Escuadra · Pruebas físicas del proyecto (v1.28.4; examen de FreeCAD 2D en Imprimir, v1.28.7). En Proyecto, la tarjeta «🧪 Pruebas físicas y bitácora de fallas»:
   1) Rúbricas de evaluación física (garras; brazos y grúas), una hoja por equipo con su nombre, proyecto e integrantes ya
      escritos, o en blanco. Los criterios y puntos se pueden editar (para el 3er parcial).
   2) Capturar los puntos de cada aspecto por equipo: el total pasa a Calificaciones como actividad de Libreta, Proyecto y
      Bitácora (el 40 %) a cada integrante.
   3) Bitácora de pruebas y análisis de fallas, por equipo o por alumno (eliges al imprimir). Capturas lo que respondan;
      las 3 mejoras de la Fase 3 aparecen en el equipo en el proyecto del parcial siguiente, para palomearlas.
   Las rúbricas y la bitácora son las que diseñó el docente (Especialidad en Mecatrónica, 3er semestre). */
(function () {
  'use strict';
  const E = window.E, u = E.u, S = E.store, D = E.data, C = E.calc, esc = u.esc;
  const V = E.views, A = E.actions, CH = E.changes, H = E.h;
  const card = H.card, btn = H.btn;
  const PF = E.pruebas = {};
  const KD = (g, pid) => 'prueba:' + g.id + ':' + pid, KR = 'rubFisica';
  const PJ = () => E.proyecto;
  if (E.undo && E.undo.NOMBRE) ['pfi-dest', 'pfi-pt', 'pfi-tipo', 'pfi-campo', 'pfi-bit', 'pfi-ok', 'pfi-mej', 'pfi-rub', 'pfi-rub-add', 'pfi-rub-del', 'pfi-rub-orig'].forEach(k => { E.undo.NOMBRE[k] = 'prueba del proyecto'; });

  /* ---------- rúbricas (las del docente; se pueden editar) ---------- */
  const RUB0 = {
    brazo: { t: 'Brazos Robóticos y Grúas', asp: [
      ['fid', 'Fidelidad al Diseño (FreeCAD)', 'Las dimensiones físicas del modelo coinciden con los planos de FreeCAD. Se respeta una tolerancia de ±1 cm en eslabones y estructura base.', 20],
      ['mov', 'Movilidad y Transmisión', 'El mecanismo tiene buena movilidad; las articulaciones giran o se extienden de manera fluida, sin atascarse, utilizando su sistema de actuadores correctamente.', 15],
      ['ens', 'Ensamblaje Limpio', 'Diseño mecánico funcional: las piezas no chocan entre sí al realizar el recorrido máximo de sus grados de libertad.', 15],
      ['lev', 'Prueba de Levantamiento', 'Logra levantar la carga progresiva y sostenerla a 5 cm de la mesa durante al menos 10 segundos sin que la estructura colapse o se doble.', 25],
      ['tra', 'Prueba de Traslado', 'Completa el circuito (mover 3 objetos distintos del Punto A al Punto B) demostrando control y precisión, sin tirar ni dañar la carga.', 25]] },
    garra: { t: 'Garras Robóticas', asp: [
      ['fid', 'Fidelidad al Diseño (FreeCAD)', 'Las dimensiones de las mordazas, engranes o ejes coinciden con los planos de FreeCAD. Se respeta una tolerancia estricta de ±1 cm.', 20],
      ['mov', 'Movilidad y Apertura', 'La apertura y cierre de la garra es suave, uniforme y responde correctamente al mecanismo de accionamiento sin necesidad de forzarlo.', 15],
      ['ens', 'Ensamblaje Limpio', 'Las mordazas y eslabones de la garra cierran de forma alineada y no chocan o se estorban internamente al operar su recorrido.', 15],
      ['trac', 'Prueba de Tracción', 'Mantiene un agarre firme sobre el objeto cilíndrico, generando fricción y resistiendo la fuerza de tracción hacia abajo sin que el objeto resbale.', 25],
      ['toq', 'Prueba del Toque Delicado', 'Logra sujetar, levantar y soltar el objeto frágil (vaso plástico o cascarón) sin deformarlo, aplastarlo o dejarlo caer.', 25]] },
    // v1.51.0: 3er parcial, el mismo mecanismo ahora hidráulico y con 1 motor: pruebas funcionales (ver la guía de pruebas)
    // v1.52.0: cargas con botellas de agua (1 ml = 1 g), carga sostenida 30 s y precisión y confiabilidad con 5 traslados al blanco
    garra3: { t: 'Garras Hidráulicas con Motor', asp: hm('Las mordazas, eslabones y base coinciden con los planos de FreeCAD (±1 cm). Diferencias de 1 a 2 cm: 5 pts.',
      'El motor hace su movimiento (giro de muñeca, de la base o desplazamiento), arranca y para al momento con su interruptor y en ambos sentidos si así se diseñó. Cables fijos y aislados. Funciona pero con cables sueltos o falla a veces: 8 pts.',
      ['car', 'Prueba de Agarre Progresivo', 'Sujeta la botella de 600 ml, la levanta a 5 cm de la mesa y la sostiene 10 s resistiendo un tirón suave hacia abajo. Con 100 ml de agua = 6 pts · 200 ml = 12 pts · 300 ml = 20 pts.', 20],
      'Toma la botella con 200 ml de la zona A y la deposita en el blanco')},
    brazo3: { t: 'Brazos Robóticos Hidráulicos con Motor', asp: hm('Eslabones, articulaciones y base coinciden con los planos de FreeCAD (±1 cm). Diferencias de 1 a 2 cm: 5 pts.',
      'El motor gira la base (o mueve su articulación), arranca y para al momento con su interruptor y en ambos sentidos si así se diseñó. Cables fijos y aislados. Funciona pero con cables sueltos o falla a veces: 8 pts.',
      ['car', 'Prueba de Carga Progresiva', 'Levanta la botella de 600 ml a 5 cm de la mesa y la sostiene 10 s sin que la estructura se doble. Con 100 ml de agua = 6 pts · 200 ml = 12 pts · 300 ml = 20 pts.', 20],
      'Lleva la botella con 200 ml de la zona A al blanco')},
    grua3: { t: 'Grúas Hidráulicas con Motor', asp: hm('Torre, pluma y base coinciden con los planos de FreeCAD (±1 cm). Diferencias de 1 a 2 cm: 5 pts.',
      'El motor (malacate o giro de la torre) sube y baja la carga o gira la grúa, arranca y para al momento con su interruptor. Cables fijos y aislados. Funciona pero con cables sueltos o falla a veces: 8 pts.',
      ['car', 'Prueba de Izaje', 'Sube la botella de 600 ml a 10 cm de la mesa y la sostiene 10 s sin que la grúa se incline. Con 100 ml de agua = 6 pts · 200 ml = 12 pts · 300 ml = 20 pts.', 20],
      'Levanta la botella con 200 ml en la zona A y la baja en el blanco')}
  };
  // aspectos que comparten las tres: diseño, hidráulica, motor, carga sostenida, precisión y confiabilidad, explicación
  function hm(fid, mot, carga, como) {
    return [['fid', 'Fidelidad al Diseño (FreeCAD)', fid, 10],
      ['hid', 'Sistema Hidráulico', 'Al accionar cada jeringa 5 veces completas no hay fugas (papel seco debajo) ni aire: el émbolo de salida responde al mismo tiempo. Mangueras fijas y sin dobleces. Una fuga pequeña o un poco de aire: 8 pts.', 15],
      ['mot', 'Motor y su Control', mot, 15], carga,
      ['sos', 'Carga Sostenida (30 s)', 'Con la botella de 200 ml levantada, en 30 s no baja más de 1 cm (se mide con una regla junto a la botella): 10 pts · baja de 1 a 3 cm: 5 pts · baja más o se cae: 0. Si baja sola, hay aire o fuga en el circuito.', 10],
      ['pre', 'Precisión y Confiabilidad', como + ' 5 veces seguidas (máximo 1 minuto cada una). Cada vez: en el círculo central (Ø 6 cm) = 4 pts · en el anillo (Ø 12 cm) = 2 pts · fuera, se cae o la ayudan con la mano = 0.', 20],
      ['exp', 'Explicación del Funcionamiento', 'Cada integrante responde una pregunta (principio de Pascal, qué jeringa da más fuerza o más recorrido, cómo se controla el motor, qué mejorarían). Todos responden bien: 10 pts · algunos: 5 pts.', 10]];
  }
  const norm = r => ({ t: r.t, asp: r.asp.map(a => Array.isArray(a) ? { id: a[0], t: a[1], c: a[2], pts: a[3] } : a) });
  PF.rub = k => { const c = (S.get(KR) || {})[k]; return c && Array.isArray(c.asp) ? Object.assign({ propio: true }, c) : Object.assign({ propio: false }, norm(RUB0[k])); };
  const TIPOS = { garra: 'Garra', brazo: 'Brazo', grua: 'Grúa' };
  const rubDe = tipo => tipo === 'garra' ? 'garra' : 'brazo';   // la grúa usa la rúbrica de brazos y grúas
  // v1.51.0: qué pruebas lleva el parcial: las mecánicas del 2º o las funcionales de hidráulica y motor (3º). Se puede cambiar.
  PF.SETS = { base: 'Mecánicas (2º parcial)', hm: 'Hidráulica y 1 motor (3er parcial)' };
  PF.set = (g, pid) => { const s = PF.doc(g, pid).set; if (PF.SETS[s]) return s; let k = ''; try { k = E.clases.smKey(g, pid); } catch (e) { } return k === 'II-3' || /HIDRAUL/.test(u.norm((def(g, pid) || {}).nombre || '')) ? 'hm' : 'base'; };
  const rk = (g, pid, tipo) => PF.set(g, pid) === 'hm' ? (tipo === 'garra' ? 'garra3' : tipo === 'grua' ? 'grua3' : 'brazo3') : rubDe(tipo);
  PF.rk = rk;
  const llaves = (g, pid) => PF.set(g, pid) === 'hm' ? ['garra3', 'brazo3', 'grua3'] : ['garra', 'brazo'];
  PF.max = k => PF.rub(k).asp.reduce((s, a) => s + Number(a.pts || 0), 0);

  /* ---------- datos por equipo ---------- */
  PF.doc = (g, pid) => S.get(KD(g, pid)) || {};
  PF.eq = (g, pid, eqId) => ((PF.doc(g, pid).eq || {})[eqId]) || {};
  const def = (g, pid) => (PJ() && PJ().def(g, pid)) || { nombre: 'Proyecto' };
  const equipos = (g, pid) => ((PJ() && PJ().doc(g, pid).equipos) || []).filter(e => (e.al || []).length);
  // tipo de mecanismo: el que elegiste, o el que se lee en el nombre de su proyecto
  // solo se adivina si el nombre dice un solo tipo («Garra o brazo articulado» no basta: se elige)
  const lee = s => { const n = u.norm(s || ''), h = [/GARRA|PINZA|MORDAZA/.test(n) && 'garra', /BRAZO/.test(n) && 'brazo', /GRUA/.test(n) && 'grua'].filter(Boolean); return h.length === 1 ? h[0] : null; };
  PF.tipo = (g, pid, eq) => { const t = PF.eq(g, pid, eq.id).tipo; if (TIPOS[t]) return t; const pr = PJ() && PJ().previo ? PJ().previo(g, pid, eq) : null; return lee(eq.proy) || (pr && PF.tipo(g, pr.pid, pr.eq)) || lee(def(g, pid).nombre); };
  PF.total = (g, pid, eq) => { const x = PF.eq(g, pid, eq.id), t = PF.tipo(g, pid, eq); if (!t || !x.pts) return null; const as = PF.rub(rk(g, pid, t)).asp; if (!as.some(a => x.pts[a.id] != null && x.pts[a.id] !== '')) return null; return as.reduce((s, a) => s + Math.min(Number(a.pts || 0), Number(x.pts[a.id] || 0)), 0); };
  const integrantes = (g, eq) => (eq.al || []).map(id => D.alumno(g, id)).filter(Boolean);
  const upd = (pid, fn) => { const g = D.grupoActual(); S.update(KD(g, pid), d => { d.eq = d.eq || {}; fn(d, g); }, {}); };
  const updEq = (pid, eqId, fn) => upd(pid, d => { const x = d.eq[eqId] = d.eq[eqId] || {}; fn(x, d); });

  // la calificación va a una actividad de Libreta, Proyecto y Bitácora (trabajos), en base 100
  // v1.28.6: los puntos pueden ir a una actividad que ya tengas (ej. «Proyecto vs 2 pruebas») o a una nueva
  PF.destinos = (g, pid) => { const ids = {}, L = []; [pid, C.parcialActual().id].forEach(q => C.acts(g, q).forEach(a => { if (C.esTrab(a) && !ids[a.id]) { ids[a.id] = 1; L.push(a); } })); return L; };
  PF.destino = (g, pid) => { const dd = PF.doc(g, pid), id = dd.actId; if (id && S.get('act:' + g.id + ':' + id)) return id; if (dd.nueva) return null; const es = x => /PRUEBA/.test(u.norm(x.nombre || '')) && !/REGLAMENTO|LIBRETA/.test(u.norm(x.nombre || '')), L = PF.destinos(g, pid), pa = C.parcialActual(), act = E.proyecto ? E.proyecto.canon(g, pa.id) === pid : true, a = L.find(x => x.parcial === pid && es(x)) || (act ? L.find(es) : null); return a ? a.id : null; };   // v1.57.0: la del mismo parcial (la de otro parcial solo si es el proyecto de ahora)
  PF.sync = (g, pid, eqId) => {
    const eq = equipos(g, pid).find(e => e.id === eqId); if (!eq) return; const np = E.proyecto && E.proyecto.np(g, pid, eqId), tot = PF.total(g, pid, eq), t = PF.tipo(g, pid, eq);
    // v1.57.0: si no presentó el proyecto, 0 a cada integrante
    if (!np && (tot == null || !t)) return;
    const mx = np ? 100 : PF.max(rk(g, pid, t)), cal = np ? 0 : mx ? Math.round(tot / mx * 1000) / 10 : 0, x = PF.eq(g, pid, eqId), pp = C.parcial(pid);
    let fecha = x.f || u.today(); if (pp && (fecha < pp.inicio || fecha > pp.fin)) fecha = pp.fin;   // la actividad queda en el parcial del proyecto
    let id = PF.destino(g, pid), a = id && S.get('act:' + g.id + ':' + id);
    if (a && PF.doc(g, pid).actId !== id) upd(pid, d => { d.actId = id; });
    if (!a) {
      id = u.uid('act'); const pa = C.parcialActual(fecha);
      S.put('act:' + g.id + ':' + id, { id: id, parcial: pa.id, categoria: C.separa(pa.id) ? 'proyecto' : 'trabajos', nombre: 'Prueba física del proyecto · ' + def(g, pid).nombre, peso: 1, max: 100, fecha: fecha, instrumento: 'R', cuenta: true, notas: {}, prueba: pid }, { silent: true });
      upd(pid, d => { d.actId = id; });
    }
    // se guarda en la escala de esa actividad (si vale 20 puntos, 90 % = 18)
    S.update('act:' + g.id + ':' + id, act => { act.notas = act.notas || {}; const v = Math.round(cal / 100 * C.maxPts(act) * 100) / 100; integrantes(g, eq).forEach(al => { act.notas[al.id] = v; }); });
  };
  // v1.57.0: al quitar «No presentó» sin rúbrica capturada, se borra el 0 que se había puesto
  PF.quitaCero = (g, pid, eqId) => { const eq = equipos(g, pid).find(e => e.id === eqId), id = PF.destino(g, pid); if (!eq || !id || !S.get('act:' + g.id + ':' + id)) return; if (PF.total(g, pid, eq) != null && PF.tipo(g, pid, eq)) { PF.sync(g, pid, eqId); return; } S.update('act:' + g.id + ':' + id, act => { integrantes(g, eq).forEach(al => { if (act.notas && act.notas[al.id] === 0) delete act.notas[al.id]; }); }); };
  CH['pfi-dest'] = el => {
    const g = D.grupoActual(), pid = el.dataset.pid, viejo = PF.destino(g, pid), av = viejo && S.get('act:' + g.id + ':' + viejo);
    if (el.value === (viejo || 'nueva')) return;
    // quita de la actividad anterior lo que puso la prueba (para que no cuente dos veces)
    if (av) { if (av.prueba === pid) S.del('act:' + g.id + ':' + viejo); else S.update('act:' + g.id + ':' + viejo, act => { equipos(g, pid).forEach(eq => { if (PF.total(g, pid, eq) != null) integrantes(g, eq).forEach(al => { if (act.notas) delete act.notas[al.id]; }); }); }); }
    if (el.value === 'nueva') { upd(pid, d => { d.actId = null; d.nueva = true; }); }
    else upd(pid, d => { d.actId = el.value; d.nueva = false; });
    equipos(g, pid).forEach(eq => PF.sync(g, pid, eq.id));
    const a = S.get('act:' + g.id + ':' + (PF.doc(g, pid).actId || '')); u.toast(a ? 'Los puntos van a «' + a.nombre + '»' : 'Se creará «Prueba física del proyecto» al capturar', 'ok', 3500);
  };

  /* ---------- hojas para imprimir ---------- */
  const CSS = '<style>.pfi{font:9.5pt/1.3 Arial,Helvetica,sans-serif;color:#000}.pfi h1{font-size:14pt;margin:0;text-align:center;letter-spacing:.02em}.pfi .sub{text-align:center;margin:1mm 0 3mm;font-size:10pt;color:#333}' +
    '.pfi .lin{display:flex;gap:6mm;margin:0 0 2.5mm}.pfi .lin span{flex:1;border-bottom:1px solid #000;padding:0 1mm 1px;min-height:5mm}.pfi .lin span.ck{flex:none;min-height:0;padding:0;border:1px solid #000;margin:0 1.5mm 0 4mm}.pfi .lin b{white-space:nowrap}' +
    '.pfi table{border-collapse:collapse;width:100%}.pfi th,.pfi td{border:1px solid #000;padding:2mm;vertical-align:middle}.pfi th{background:#dde6e5;font-size:8.5pt}.pfi td.a{width:28mm;font-weight:bold;font-size:9pt}.pfi td.n{width:19mm;text-align:center;font-size:12pt;font-weight:bold}.pfi td.o{width:21mm;text-align:center;font-size:12pt}' +
    '.pfi .tot{display:flex;justify-content:flex-end;gap:3mm;margin:3mm 0;font-weight:bold;font-size:11pt}.pfi .tot span{min-width:30mm;border-bottom:1.5px solid #000;text-align:center}.pfi .obs{border:1px solid #000;min-height:28mm;padding:2mm;font-size:9pt}' +
    '.pfi .fase{background:#dde6e5;font-weight:bold;padding:1.2mm 2mm;margin:3mm 0 1.5mm;border-left:4px solid #0e5e5a}.pfi .q{margin:1.5mm 0 .5mm}.pfi .r{border-bottom:1px dotted #555;min-height:5.2mm;margin:0 0 .7mm;padding:0 1mm;font-family:inherit}.pfi .ck{display:inline-block;width:3.2mm;height:3.2mm;border:1px solid #000;margin:0 1mm 0 3mm;vertical-align:-.4mm;text-align:center;line-height:3mm;font-size:8pt}' +
    '.pfx h1{font-size:15pt;text-align:center;margin:0;letter-spacing:.3px}.pfx .sub{text-align:center;font-size:10.5pt;margin:1mm 0 2mm}.pfx .rl{border-top:1.5px solid #000;margin-bottom:2mm}' +
    '.pfx .dat{display:flex;gap:5mm;align-items:flex-end;font-size:10pt;margin-bottom:1.5mm}.pfx .dat .n{flex:1}.pfx .nom{border-bottom:1px solid #000;font-weight:bold;padding:0 1mm;font-size:10.5pt;min-height:5.5mm}.pfx .fl{border-bottom:1px solid #000;display:inline-block;min-width:22mm}' +
    '.pfx .ins{background:#f3f6fa;border:1px solid #c9d2dc;border-radius:1.5mm;padding:2mm 3.5mm;font-size:9pt;line-height:1.3;margin-top:1.5mm}.pfx .ins ol{margin:0;padding-left:5mm}.pfx code{font-family:monospace;font-size:8.5pt}' +
    '.pfx .plano{display:block;width:92%;border:1px solid #444;margin:2mm auto}.pfx table{font-size:9pt}.pfx th{background:#eef2f7}.pfx td{padding:1.1mm 2mm}.pfx th{padding:1.2mm 2mm}.pfx td.v{text-align:center;width:20mm;white-space:nowrap}.pfx td.pt{width:28mm}.pfx tr.suma td{font-weight:bold;text-align:right}.pfx tr.suma td.v{text-align:center}' +
    '.pfi .mej{border:1px solid #000;padding:1.2mm 2.5mm;margin-top:2mm;font-size:9pt}.pfi .mej b{display:block;margin-bottom:.6mm}.pfi .mej .mi{display:flex;gap:1.5mm;align-items:baseline;min-height:5.2mm}.pfi .mej .nm{font-weight:bold}.pfi .mej .ln{flex:1;border-bottom:1px solid #777;height:4mm}.pfi .mej .ck{flex:none;margin:0 1.5mm 0 0}' +
    '.pfi .pie{font-size:7.5pt;color:#444;margin-top:3mm}.pfi-hoja{page-break-after:always;break-inside:avoid;box-sizing:border-box}.pfi-hoja:last-child{page-break-after:auto}</style>';
  const pie = g => '<p class="pie">' + esc((g.carrera ? 'Especialidad en ' + u.cap(String(g.carrera).toLowerCase().replace(/^t[eé]cnico en /, '').replace(/\s+\d{4}$/, '')) : 'Especialidad') + ' - ' + (g.semestre || '') + 'er Semestre · ' + g.nombre) + '</p>';
  const proyEq = (g, pid, eq) => (PJ() && PJ().proyDe ? PJ().proyDe(g, pid, eq) : eq.proy) || '';
  const nomEq = (eq, g, pid) => eq ? eq.nombre + (g ? (proyEq(g, pid, eq) ? ' · ' + proyEq(g, pid, eq) : '') : (eq.proy ? ' · ' + eq.proy : '')) : '';
  PF.hojaRubrica = (g, pid, eq, k, conPts) => {
    const r = PF.rub(k), x = eq ? PF.eq(g, pid, eq.id) : {}, pts = conPts && x.pts ? x.pts : {}, tot = conPts && eq ? PF.total(g, pid, eq) : null;
    return '<div class="pfi pfi-hoja"><h1>' + (/3$/.test(k) ? 'RÚBRICA DE PRUEBA FUNCIONAL' : 'RÚBRICA DE EVALUACIÓN FÍSICA') + '</h1><p class="sub">' + esc(r.t) + '</p>' +
      '<div class="lin"><b>Equipo:</b><span>' + esc(nomEq(eq, g, pid)) + '</span><b>Fecha:</b><span style="flex:.45">' + (conPts && x.f ? esc(u.fCorta(x.f)) : '') + '</span></div>' +
      (eq ? '<div class="lin"><b>Integrantes:</b><span style="font-size:8.5pt">' + integrantes(g, eq).map(a => esc(a.nombre)).join(', ') + '</span></div>' : '<div class="lin"><b>Integrantes:</b><span></span></div>') +
      '<table><thead><tr><th>Aspecto a Evaluar</th><th>Criterio de Desempeño</th><th>Puntos<br>Posibles</th><th>Puntos<br>Obtenidos</th></tr></thead><tbody>' +
      r.asp.map((a, i) => '<tr><td class="a">' + (i + 1) + '. ' + esc(a.t) + '</td><td>' + esc(a.c) + '</td><td class="n">' + a.pts + '</td><td class="o">' + (pts[a.id] != null && pts[a.id] !== '' ? esc(pts[a.id]) : '') + '</td></tr>').join('') + '</tbody></table>' +
      '<div class="tot">Calificación Total:<span>' + (tot != null ? tot + ' / ' + PF.max(k) : '') + '</span></div>' +
      '<div class="obs"><b>Observaciones / Comentarios del Docente:</b><br>' + (conPts && x.obs ? esc(x.obs) : '') + '</div>' + mejRub(g, pid, eq) + pie(g) + '</div>';
  };
  // v1.28.9: en la rúbrica van sus mejoras: las que comprometieron hacia el siguiente parcial (o renglones para escribirlas)
  // y, si vienen de un parcial anterior, las que prometieron allá para palomear si las hicieron
  const sigParcial = (g, pid) => { const p0 = C.parcial(pid) || {}; return ((PJ() && PJ().parciales(g)) || []).filter(p => p.inicio > p0.inicio).sort((a, b) => a.inicio < b.inicio ? -1 : 1)[0] || null; };
  function mejRub(g, pid, eq) {
    let h = ''; const sig = sigParcial(g, pid);
    const ant = eq ? PF.mejoras(g, pid, eq) : [], hech = eq ? (((PF.doc(g, pid).hechas || {})[eq.id]) || {}) : {};
    if (ant.length) h += '<div class="mej"><b>Mejoras que comprometieron en el ' + esc(ant[0].p) + ' (¿las hicieron?)</b>' + ant.map(m => '<div class="mi">' + ck(!!hech[m.k]) + esc(m.t) + '</div>').join('') + '</div>';
    if (sig) { const mej = eq ? ((PF.eq(g, pid, eq.id).bit || {}).mej || []) : [];
      h += '<div class="mej"><b>Plan de mejora hacia el ' + esc(sig.nombre) + '</b>' + [0, 1, 2].map(i => '<div class="mi"><span class="nm">' + (i + 1) + '.</span>' + (mej[i] ? esc(mej[i]) : '<span class="ln"></span>') + '</div>').join('') + '</div>'; }
    return h;
  }
  const ck = on => '<span class="ck">' + (on ? '✓' : '') + '</span>';
  const lineas = (txt, n) => txt ? '<div class="r">' + esc(txt) + '</div>' : Array.from({ length: n }, () => '<div class="r"></div>').join('');
  PF.hojaBitacora = (g, pid, eq, alumno, conResp) => {
    const t = eq ? PF.tipo(g, pid, eq) : null, b = conResp && eq ? (PF.eq(g, pid, eq.id).bit || {}) : {}, sn = v => ck(v === 'si') + ' SÍ ' + ck(v === 'no') + ' NO', hmx = PF.set(g, pid) === 'hm', Q = PF.bitQ(hmx);
    return '<div class="pfi pfi-hoja"><h1>BITÁCORA DE PRUEBAS Y ANÁLISIS DE FALLAS</h1><p class="sub">Reporte Técnico ' + (alumno ? 'del Alumno' : 'del Equipo') + '</p>' +
      (alumno ? '<div class="lin"><b>Nombre:</b><span>' + esc(alumno.nombre) + '</span><b>No.</b><span style="flex:.12">' + alumno.num + '</span></div>' : '') +
      '<div class="lin"><b>Nombre del Equipo:</b><span>' + esc(nomEq(eq, g, pid)) + '</span></div>' +
      '<div class="lin"><b>Integrantes:</b><span style="font-size:8.5pt">' + (eq ? integrantes(g, eq).map(a => esc(a.nombre)).join(', ') : '') + '</span></div>' +
      '<div class="lin"><b>Tipo de Mecanismo:</b>' + ck(t === 'garra') + 'Garra ' + ck(t === 'brazo') + 'Brazo ' + ck(t === 'grua') + 'Grúa <b style="margin-left:4mm">Material Principal:</b><span>' + esc(b.mat || '') + '</span></div>' +
      '<div class="fase">Fase 1: Reporte de Pruebas Físicas</div>' +
      '<p class="q"><b>Prueba 1 (Fuerza / Carga):</b> ¿Se logró el objetivo? ' + sn(b.p1ok) + '</p><p class="q"><i>¿Qué parte del mecanismo sufrió más estrés mecánico o se dobló durante el esfuerzo?</i></p>' + lineas(b.p1, 2) +
      '<p class="q"><b>Prueba 2 (Precisión / Control):</b> ¿Se logró el objetivo? ' + sn(b.p2ok) + '</p><p class="q"><i>¿Qué dificultad específica tuvieron al intentar controlar el movimiento con precisión?</i></p>' + lineas(b.p2, 2) +
      '<div class="fase">Fase 2: Análisis Estructural y de Diseño</div>' +
      ['col', 'tol', 'fri'].map((k, i) => '<p class="q"><b>' + (i + 1) + '. ' + Q[k][0] + ':</b> <i>' + Q[k][1] + '</i></p>' + lineas(b[k], 2)).join('') +
      '<div class="fase">' + (hmx ? 'Fase 3: Conclusiones y Mejoras' : 'Fase 3: Plan de Mejora Continua (Hacia el 3er Parcial)') + '</div>' +
      '<p class="q">' + (hmx ? 'Menciona 3 mejoras técnicas que le harían a su mecanismo si lo volvieran a construir (ej. sellar mejor las mangueras, cambiar la jeringa por una más grande, reforzar el soporte del motor).' : 'Menciona 3 modificaciones técnicas que le harán a su mecanismo para mejorar su resistencia y precisión (ej. reforzar la base, cambiar el eje, modificar los planos en FreeCAD).') + '</p>' +
      [0, 1, 2].map(i => '<p class="q"><b>' + (i + 1) + '.</b></p>' + lineas((b.mej || [])[i], 1)).join('') + pie(g) + '</div>';
  };
  PF.bitQ = hmx => hmx ? { col: ['Hidráulica', '¿Hubo fugas o aire en el circuito? ¿En qué jeringa o manguera? ¿Cómo lo corrigieron?'], tol: ['Motor', '¿El motor respondió bien con su control? ¿Se trabó, se calentó o le faltó fuerza? ¿Por qué?'], fri: ['Colisiones y fricción', '¿Alguna pieza chocó o se atoró al moverse con la hidráulica o el motor? ¿En qué parte?'] }
    : { col: ['Colisiones', '¿Hubo alguna pieza que chocara con otra y limitara el movimiento? ¿En qué articulación?'], tol: ['Tolerancias', 'Al medir su proyecto físico y compararlo con FreeCAD, ¿hubo variaciones mayores a 1 cm? ¿Por qué creen que ocurrió al momento de cortar o ensamblar?'], fri: ['Fricción', '¿Las articulaciones se movían fluidas o estaban muy apretadas/flojas?'] };
  /* ---------- v1.51.0: guía de pruebas funcionales (para el docente) y hoja de registro durante las pruebas ---------- */
  PF.EST = [
    ['0', 'Revisión previa', 'Con todo apagado: miden 3 piezas contra sus planos de FreeCAD, revisan que el circuito esté lleno y purgado, y que el motor y sus cables estén fijos.', '2 min', 'Fidelidad'],
    ['1', 'Hidráulica', 'Papel absorbente bajo las mangueras. Accionan cada jeringa 5 veces completas. Observa si el papel se moja (fuga) y si la jeringa de salida responde al mismo tiempo (sin aire).', '2 min', 'Sistema hidráulico'],
    ['2', 'Motor', 'Lo encienden y apagan 3 veces con su interruptor (y en ambos sentidos si lo diseñaron así). Debe arrancar y parar al momento, sin trabarse ni calentarse, y sin cables sueltos.', '1 min', 'Motor y su control'],
    ['3', 'Carga progresiva', 'Botella de 600 ml con 100 ml, luego 200 ml y luego 300 ml de agua. Garra y brazo la levantan a 5 cm; la grúa a 10 cm. Sostener 10 s (la garra, con un tirón suave). Anota la mayor que lograron.', '3 min', 'Agarre / Carga / Izaje'],
    ['4', 'Carga sostenida', 'Con la botella de 200 ml levantada, pon una regla parada junto a ella y mide cuánto baja en 30 s. Si baja sola, hay aire o una fuga.', '1 min', 'Carga sostenida'],
    ['5', 'Precisión y confiabilidad', 'Botella de 200 ml de la zona A al blanco, 5 veces seguidas (1 min máximo cada una). Anota cada una: C (centro), A (anillo) o F (fuera o se cayó). Confiabilidad = cuántas de 5 quedaron en el blanco.', '5 min', 'Precisión y confiabilidad'],
    ['6', 'Explicación', 'Una pregunta a cada integrante (en la hoja de registro vienen ideas). Todos deben poder explicar su proyecto.', '2 min', 'Explicación']];
  PF.PREG = ['¿Qué dice el principio de Pascal y dónde lo usan en su proyecto?', '¿Qué jeringa da más fuerza: la chica o la grande? ¿Y cuál da más recorrido?', 'Si empujan la jeringa chica 4 cm, ¿se mueve igual la grande? ¿Por qué?', '¿Por qué la botella baja sola si hay aire o una fuga?', '¿Cómo controlan el motor? ¿Cómo lo harían girar al revés?', '¿Qué pieza sufrió más esfuerzo con la botella de 300 ml?', '¿Por qué no siempre cae en el centro del blanco? ¿Qué cambiarían para que sea más preciso?', 'Si lo volvieran a hacer, ¿qué mejorarían primero?'];
  PF.hojaGuia = (g, pid) => {
    const eqs = equipos(g, pid);
    const p1 = '<div class="pfi pfi-hoja"><h1>GUÍA DE PRUEBAS FUNCIONALES</h1><p class="sub">Proyecto hidráulico con 1 motor (garra, brazo o grúa) · para el docente</p>' +
      '<div class="fase">Antes de empezar</div><p class="q"><b>Materiales:</b> 3 botellas iguales de 600 ml con 100, 200 y 300 ml de agua (mide con una taza medidora y marca cada una con plumón; 1 ml de agua pesa 1 g, más unos 20 g de la botella), la hoja del blanco impresa a tamaño real, regla de 30 cm, cronómetro, cinta métrica o vernier, toallas de papel y cinta adhesiva.</p>' +
      '<p class="q"><b>Mesa de pruebas:</b> pega con cinta la hoja del blanco (zona A y blanco a 15 cm, centro a centro). Antes, revisa con una regla que la línea de 10 cm de la hoja mida 10 cm (imprime al 100 %, sin «ajustar a la página»). Para las alturas, una regla parada junto a la carga: 5 cm para garra y brazo, 10 cm para la grúa.</p>' +
      '<div class="fase">Estaciones (unos 16 minutos por equipo)</div><table><thead><tr><th>#</th><th>Prueba</th><th>Qué hacen y qué observas</th><th>Tiempo</th><th>Aspecto de la rúbrica</th></tr></thead><tbody>' +
      PF.EST.map(e => '<tr><td style="text-align:center;font-weight:bold">' + e[0] + '</td><td class="a" style="width:22mm">' + esc(e[1]) + '</td><td>' + esc(e[2]) + '</td><td style="text-align:center;white-space:nowrap">' + e[3] + '</td><td style="font-size:8pt;width:26mm">' + esc(e[4]) + '</td></tr>').join('') + '</tbody></table>' +
      '<div class="fase">Reglas</div><p class="q">• En la carga progresiva tienen 2 intentos por botella y cuenta el mejor; los 5 traslados son seguidos y cuentan todos (ahí se mide la confiabilidad).<br>• Solo un integrante opera en cada prueba; se turnan para que todos operen alguna.<br>• Si algo se rompe o se sale el agua, tienen 5 minutos para arreglarlo y repetir esa prueba una sola vez; si no, cuenta lo que lograron.<br>• No se vale sostener o empujar el mecanismo ni la botella con la mano.<br>• Califica en la rúbrica del equipo al momento; al final la capturas en Escuadra (Proyecto → Pruebas funcionales).</p>' + pie(g) + '</div>';
    const filas = (eqs.length ? eqs : Array.from({ length: 6 }, () => null)), cel = '<td style="width:7mm"></td>';
    const p2 = '<div class="pfi pfi-hoja"><h1>REGISTRO DURANTE LAS PRUEBAS</h1><p class="sub">Anota lo que lograron; luego pásalo a la rúbrica de cada equipo</p>' +
      '<table><thead><tr><th rowspan="2">Equipo</th><th rowspan="2">Fugas / aire</th><th rowspan="2">Motor</th><th rowspan="2">Carga máx. (ml)</th><th rowspan="2">Baja en 30 s (cm)</th><th colspan="5">Traslados al blanco (C / A / F)</th><th rowspan="2">De 5 en el blanco</th><th rowspan="2">Notas</th></tr><tr><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th></tr></thead><tbody>' +
      filas.map(eq => '<tr style="height:14mm"><td class="a" style="width:26mm">' + (eq ? esc(eq.nombre) + '<br><small style="font-weight:normal">' + esc(TIPOS[PF.tipo(g, pid, eq)] || '') + '</small>' : '') + '</td><td></td><td></td><td></td><td></td>' + cel + cel + cel + cel + cel + '<td style="width:13mm"></td><td style="width:26mm"></td></tr>').join('') + '</tbody></table>' +
      '<p class="q" style="font-size:8.5pt">C = centro (4 pts) · A = anillo (2 pts) · F = fuera o se cayó (0). Precisión = puntos de los 5 traslados (de 20). Confiabilidad = cuántos de 5 quedaron en el blanco (C o A).</p>' +
      '<div class="fase">Preguntas para la explicación (una a cada integrante)</div><ol style="margin:1mm 0 0 5mm;padding:0">' + PF.PREG.map(q => '<li class="q">' + esc(q) + '</li>').join('') + '</ol>' + pie(g) + '</div>';
    return [p1, p2];
  };
  // hoja del blanco a tamaño real (horizontal): zona A de 8 × 8 cm y blanco de Ø 6 y Ø 12 cm, centros a 15 cm
  PF.hojaBlanco = g => '<div class="pfi"><h1 style="font-size:12pt">BLANCO DE PRECISIÓN · tamaño real</h1><p class="sub" style="margin-bottom:2mm">Imprime al 100 % (sin «ajustar a la página») y revisa que la línea de abajo mida 10 cm. Pégala con cinta en la mesa.</p>' +
    '<svg xmlns="http://www.w3.org/2000/svg" width="255mm" height="140mm" viewBox="0 -5 255 140" style="display:block">' +
    '<rect x="5" y="20" width="80" height="80" fill="none" stroke="#000" stroke-width="0.8" stroke-dasharray="3 2"/><text x="45" y="64" font-size="14" font-family="Arial" text-anchor="middle" font-weight="bold">ZONA A</text><text x="45" y="74" font-size="5" font-family="Arial" text-anchor="middle">aquí empieza la botella</text>' +
    '<circle cx="195" cy="60" r="60" fill="none" stroke="#000" stroke-width="0.8"/><circle cx="195" cy="60" r="30" fill="#e8e8e8" stroke="#000" stroke-width="0.8"/><line x1="189" y1="60" x2="201" y2="60" stroke="#000" stroke-width="0.4"/><line x1="195" y1="54" x2="195" y2="66" stroke="#000" stroke-width="0.4"/>' +
    '<text x="195" y="76" font-size="4.5" font-family="Arial" text-anchor="middle">CENTRO · 4 pts</text><text x="195" y="82" font-size="3.5" font-family="Arial" text-anchor="middle">Ø 6 cm</text><text x="195" y="16" font-size="4.5" font-family="Arial" text-anchor="middle">ANILLO Ø 12 cm · 2 pts</text>' +
    '<line x1="45" y1="112" x2="195" y2="112" stroke="#000" stroke-width="0.4" stroke-dasharray="2 2"/><text x="120" y="110" font-size="4.5" font-family="Arial" text-anchor="middle">15 cm de centro a centro</text>' +
    '<line x1="5" y1="128" x2="105" y2="128" stroke="#000" stroke-width="0.8"/><line x1="5" y1="125" x2="5" y2="131" stroke="#000" stroke-width="0.8"/><line x1="105" y1="125" x2="105" y2="131" stroke="#000" stroke-width="0.8"/><text x="110" y="130" font-size="4.5" font-family="Arial">esta línea mide 10 cm</text></svg>' + pie(g) + '</div>';
    // alto y ancho útiles de una hoja carta con margen de 10 mm (arriba se reservan 19 mm para el logo)
  const MARGEN = 10, ANCHO_MM = 215.9 - 2 * MARGEN, ALTO_MM = 279.4 - MARGEN - (MARGEN + 19) - 3;
  PF.ajusta = hojas => {
    const box = document.createElement('div'), mm = 96 / 25.4;
    box.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;width:' + ANCHO_MM + 'mm';
    box.innerHTML = CSS + hojas.join(''); document.body.appendChild(box);
    try {
      return [...box.querySelectorAll('.pfi-hoja')].map(h => {
        const alto = h.getBoundingClientRect().height / mm;
        if (alto > ALTO_MM) { const z = Math.max(0.6, Math.floor(ALTO_MM / alto * 1000) / 1000); h.style.zoom = String(z); h.style.width = (ANCHO_MM / z).toFixed(2) + 'mm'; h.dataset.zoom = String(z); }
        return h.outerHTML;
      });
    } finally { box.remove(); }
  };
  const imprime = (g, hojas, titulo) => E.print.run(CSS + PF.ajusta(hojas).join(''), { title: titulo + ' · ' + g.nombre, margin: MARGEN + 'mm' });
  A['pfi-print'] = el => {
    const g = D.grupoActual(), pid = el.dataset.pid, que = el.dataset.q, eqs = equipos(g, pid), hojas = [];
    if (que === 'rub') {
      const sin = eqs.filter(eq => !PF.tipo(g, pid, eq)); if (sin.length) { u.toast('Elige si es garra, brazo o grúa: ' + sin.map(e => e.nombre).join(', '), 'err', 5000); return; }
      eqs.forEach(eq => hojas.push(PF.hojaRubrica(g, pid, eq, rk(g, pid, PF.tipo(g, pid, eq)), el.dataset.c === '1'))); imprime(g, hojas, PF.set(g, pid) === 'hm' ? 'Rúbricas de prueba funcional' : 'Rúbricas de prueba física');
    } else if (que === 'rub0') { hojas.push(PF.hojaRubrica(g, pid, null, el.dataset.k)); imprime(g, hojas, 'Rúbrica ' + PF.rub(el.dataset.k).t); }
    else if (que === 'rub1') { const eq = eqs.find(e => e.id === el.dataset.eq); if (!eq || !PF.tipo(g, pid, eq)) return; imprime(g, [PF.hojaRubrica(g, pid, eq, rk(g, pid, PF.tipo(g, pid, eq)), true)], 'Rúbrica · ' + eq.nombre); }
    else if (que === 'guia') { imprime(g, PF.hojaGuia(g, pid), 'Guía de pruebas funcionales'); }
    else if (que === 'blanco') { E.print.run(CSS + PF.hojaBlanco(g), { title: 'Blanco de precisión · ' + g.nombre, margin: '8mm', landscape: true }); }
    else if (que === 'bitEq') { eqs.forEach(eq => hojas.push(PF.hojaBitacora(g, pid, eq, null))); imprime(g, hojas, 'Bitácora de pruebas por equipo'); }
    else if (que === 'bitAl') { eqs.forEach(eq => integrantes(g, eq).forEach(a => hojas.push(PF.hojaBitacora(g, pid, eq, a)))); imprime(g, hojas, 'Bitácora de pruebas por alumno'); }
    else if (que === 'bit0') { hojas.push(PF.hojaBitacora(g, pid, null, null)); imprime(g, hojas, 'Bitácora de pruebas'); }
  };

  /* ---------- v1.28.7: examen práctico de FreeCAD 2D (Imprimir): una hoja por alumno con su nombre y la rúbrica ---------- */
  const FC_IMG = 'examen-freecad2d.jpg';
  PF.hojaExamenFC = (g, nombre) => '<div class="pfi pfi-hoja pfx"><h1>ACADEMIA DE MECATRÓNICA</h1><p class="sub">Examen Práctico de Dibujo Asistido por Computadora</p><div class="rl"></div>' +
    '<div class="dat"><div class="n"><b>Nombre del Alumno:</b><div class="nom">' + esc(nombre || '') + '</div></div><div><b>Fecha:</b> <span class="fl"></span></div><div><b>Calificación:</b> <span class="fl" style="min-width:18mm"></span> / 100</div></div>' +
    '<div style="font-size:10pt"><b>Grupo:</b> ' + esc(g.semestre || '3') + '° Semestre</div>' +
    '<div class="ins"><b>Instrucciones:</b><ol><li>Abre el software <b>FreeCAD</b> y crea un nuevo documento.</li><li>Ingresa al banco de trabajo <b>Sketcher</b> y crea un nuevo croquis en el plano <b>XY (Planta)</b>.</li>' +
    '<li>Modela la placa mostrada en el plano inferior. <b>El centro del barreno principal (Ø32) o la esquina inferior izquierda deben estar anclados al origen.</b></li><li>Aplica primero las <b>restricciones geométricas</b> (simetría, igualdad, tangencia) para dar forma lógica a la pieza.</li>' +
    '<li>Aplica las cotas dimensionales exactamente como se indican (todas en milímetros).</li><li>El croquis debe quedar <b>totalmente restringido (color verde)</b>.</li><li>Guarda tu archivo como <code>EXAMEN_Apellido_Nombre.FCStd</code> y notifica al profesor.</li></ol></div>' +
    '<img class="plano" src="' + FC_IMG + '" alt="Plano de la placa">' +
    '<table><tr><th>Criterio de Evaluación</th><th>Valor</th><th>Puntos obtenidos</th></tr>' +
    [['Posicionamiento y Origen:', 'El croquis está correctamente anclado al origen del plano coordenado.', 20], ['Restricciones Geométricas:', 'Uso correcto y lógico de tangencias, simetrías, paralelismo e igualdades.', 30], ['Precisión Dimensional:', 'Las cotas ingresadas corresponden exactamente al plano (radios, diámetros y distancias).', 30], ['Resolución:', 'El croquis está 100% definido (Fully Constrained - líneas en verde) sin conflictos.', 20]]
      .map(r => '<tr><td><b>' + r[0] + '</b> ' + r[1] + '</td><td class="v">' + r[2] + ' pts</td><td class="pt"></td></tr>').join('') + '<tr class="suma"><td>TOTAL:</td><td class="v">100 pts</td><td></td></tr></table></div>';
  A['pfi-fc'] = el => {
    const g = D.grupoActual(); if (!g) return; const q = el.dataset.q, al = D.alumnos(g); let noms;
    if (q === 'grupo') { if (!al.length) { u.toast('Primero importa tu lista de alumnos', 'err'); return; } noms = al.map(a => a.nombre); }
    else if (q === 'uno') { const sel = document.getElementById('pfi-fc-al'), a = sel && al.find(x => x.id === sel.value); if (!a) return; noms = [a.nombre]; }
    else noms = [''];
    const im = new Image(), va = () => imprime(g, noms.map(n => PF.hojaExamenFC(g, n)), 'Examen práctico FreeCAD 2D' + (q === 'grupo' ? '' : q === 'uno' ? ' · ' + noms[0] : ' (en blanco)'));
    im.onload = va; im.onerror = () => { u.toast('No cargó el plano del examen (examen-freecad2d.jpg). Revisa que el archivo esté subido.', 'err', 6000); }; im.src = FC_IMG;
  };

  /* ---------- capturar: puntos de la rúbrica y respuestas de la bitácora ---------- */
  const capturaHTML = (g, pid, eq) => {
    const x = PF.eq(g, pid, eq.id), t = PF.tipo(g, pid, eq), b = x.bit || {}, d = 'data-pid="' + pid + '" data-eq="' + eq.id + '"';
    const sel = '<label class="fld"><span>Tipo de mecanismo</span><select data-ch="pfi-tipo" ' + d + '>' + (t ? '' : '<option value="">Elegir…</option>') + Object.keys(TIPOS).map(k => '<option value="' + k + '"' + (k === t ? ' selected' : '') + '>' + TIPOS[k] + '</option>').join('') + '</select></label>';
    if (!t) return '<p class="small">' + esc(integrantes(g, eq).map(a => u.corto(a.nombre)).join(', ')) + '</p>' + sel + '<p class="muted small">Elige el tipo para saber qué rúbrica usar.</p>';
    const r = PF.rub(rk(g, pid, t)), tot = PF.total(g, pid, eq), Q = PF.bitQ(PF.set(g, pid) === 'hm'), tx = (k, lbl, n) => '<label class="fld"><span>' + lbl + '</span><textarea rows="' + (n || 2) + '" data-ch="pfi-bit" ' + d + ' data-k="' + k + '">' + esc(b[k] || '') + '</textarea></label>';
    const sn = (k, lbl) => '<div class="fld"><span>' + lbl + '</span><div class="row gap">' + ['si', 'no'].map(v => '<label class="switch sm"><input type="radio" name="pfi-' + k + '" value="' + v + '" data-ch="pfi-bit" ' + d + ' data-k="' + k + '"' + (b[k] === v ? ' checked' : '') + '><span>' + (v === 'si' ? 'Sí' : 'No') + '</span></label>').join('') + '</div></div>';
    return '<p class="small">' + esc(integrantes(g, eq).map(a => u.corto(a.nombre)).join(', ')) + '</p><div class="fgrid">' + sel + '<label class="fld"><span>Fecha de la prueba</span><input type="date" data-ch="pfi-campo" ' + d + ' data-k="f" value="' + esc(x.f || u.today()) + '"></label></div>' +
      '<h4>📋 ' + esc(r.t) + '</h4><ul class="pfi-cap">' + r.asp.map((a, i) => '<li><span><b>' + (i + 1) + '. ' + esc(a.t) + '</b><small class="muted">' + esc(a.c) + '</small></span><span class="row gap"><input class="inp" inputmode="decimal" style="width:64px;text-align:center" data-ch="pfi-pt" ' + d + ' data-a="' + a.id + '" data-max="' + a.pts + '" value="' + esc(x.pts && x.pts[a.id] != null ? x.pts[a.id] : '') + '" aria-label="Puntos de ' + esc(a.t) + '"><small>/ ' + a.pts + '</small></span></li>').join('') + '</ul>' +
      '<p class="pfi-tot">Calificación total: <b id="pfi-tot">' + (tot == null ? '—' : tot + ' / ' + PF.max(rk(g, pid, t))) + '</b></p>' +
      '<label class="fld"><span>Observaciones del docente</span><textarea rows="2" data-ch="pfi-campo" ' + d + ' data-k="obs">' + esc(x.obs || '') + '</textarea></label>' +
      '<p class="muted small">El total pasa a Calificaciones («' + esc((S.get('act:' + g.id + ':' + (PF.destino(g, pid) || '')) || {}).nombre || 'Prueba física del proyecto') + '») a cada integrante.</p>' +
      '<details class="sub"><summary>📝 Bitácora de pruebas y fallas (lo que respondieron)</summary>' +
      '<label class="fld"><span>Material principal</span><input data-ch="pfi-bit" ' + d + ' data-k="mat" value="' + esc(b.mat || '') + '" placeholder="Ej. MDF de 3 mm"></label>' +
      sn('p1ok', 'Prueba 1 (Fuerza / Carga): ¿se logró?') + tx('p1', '¿Qué parte sufrió más estrés o se dobló?') + sn('p2ok', 'Prueba 2 (Precisión / Control): ¿se logró?') + tx('p2', '¿Qué dificultad tuvieron para controlar el movimiento?') +
      tx('col', '1. ' + Q.col[0]) + tx('tol', '2. ' + Q.tol[0]) + tx('fri', '3. ' + Q.fri[0]) +
      '<h4>Fase 3: ' + (PF.set(g, pid) === 'hm' ? 'Conclusiones y mejoras' : 'Plan de mejora (hacia el siguiente parcial)') + '</h4>' + [0, 1, 2].map(i => '<label class="fld"><span>Mejora ' + (i + 1) + '</span><input data-ch="pfi-mej" ' + d + ' data-i="' + i + '" value="' + esc((b.mej || [])[i] || '') + '" placeholder="' + ['Ej. reforzar la base', 'Ej. cambiar el eje por uno de 6 mm', 'Ej. corregir los planos en FreeCAD'][i] + '"></label>').join('') +
      '<p class="muted small">Las mejoras salen en este equipo en el proyecto del parcial siguiente, para palomearlas.</p></details>' +
      '<div class="row gap wrap mt">' + btn('🖨 Imprimir su rúbrica con puntos', 'pfi-print', d + ' data-q="rub1"', 'small') + btn('✓ Listo', 'pfi-cerrar', '', 'primary') + '</div>';
  };
  A['pfi-cap'] = el => { const g = D.grupoActual(), eq = equipos(g, el.dataset.pid).find(e => e.id === el.dataset.eq); if (!eq) return; E.ui.pfCap = { pid: el.dataset.pid, eq: eq.id }; E.modal.open('🧪 ' + eq.nombre + (eq.proy ? ' · ' + eq.proy : ''), capturaHTML(g, el.dataset.pid, eq)); };
  A['pfi-cerrar'] = () => { E.ui.pfCap = null; E.modal.close(); };
  const repinta = (pid, eqId) => { const g = D.grupoActual(), eq = equipos(g, pid).find(e => e.id === eqId); if (eq) E.modal.body(capturaHTML(g, pid, eq)); };
  CH['pfi-tipo'] = el => { updEq(el.dataset.pid, el.dataset.eq, x => { x.tipo = el.value; }); const g = D.grupoActual(); PF.sync(g, el.dataset.pid, el.dataset.eq); if (E.ui.pfCap) repinta(el.dataset.pid, el.dataset.eq); };
  CH['pfi-pt'] = el => {
    const v = el.value.trim().replace(',', '.'), mx = Number(el.dataset.max), n = v === '' ? '' : Number(v);
    if (v !== '' && (!isFinite(n) || n < 0 || n > mx)) { u.toast('Escribe de 0 a ' + mx + ' puntos', 'err'); el.select && el.select(); return; }
    updEq(el.dataset.pid, el.dataset.eq, x => { x.pts = x.pts || {}; x.pts[el.dataset.a] = n; if (!x.f) x.f = u.today(); });
    const g = D.grupoActual(); PF.sync(g, el.dataset.pid, el.dataset.eq);
    const eq = equipos(g, el.dataset.pid).find(e => e.id === el.dataset.eq), tot = eq && PF.total(g, el.dataset.pid, eq), o = document.getElementById('pfi-tot'); if (o) o.textContent = tot == null ? '—' : tot + ' / ' + PF.max(rk(g, el.dataset.pid, PF.tipo(g, el.dataset.pid, eq)));
    const L = [...document.querySelectorAll('[data-ch=pfi-pt]')], i = L.indexOf(el); if (L[i + 1]) { L[i + 1].focus(); L[i + 1].select && L[i + 1].select(); }
  };
  CH['pfi-campo'] = el => { updEq(el.dataset.pid, el.dataset.eq, x => { x[el.dataset.k] = el.value.trim(); }); if (el.dataset.k === 'f') { const g = D.grupoActual(), id = PF.doc(g, el.dataset.pid).actId; if (id && S.get('act:' + g.id + ':' + id)) S.update('act:' + g.id + ':' + id, a => { a.fecha = el.value || a.fecha; }); } };
  CH['pfi-bit'] = el => updEq(el.dataset.pid, el.dataset.eq, x => { x.bit = x.bit || {}; x.bit[el.dataset.k] = el.value.trim(); });
  CH['pfi-mej'] = el => updEq(el.dataset.pid, el.dataset.eq, x => { x.bit = x.bit || {}; const m = (x.bit.mej || ['', '', '']).slice(); m[Number(el.dataset.i)] = el.value.trim(); x.bit.mej = m; });

  /* ---------- editar las rúbricas (para el 3er parcial o lo que necesites) ---------- */
  const rubEdHTML = () => (E.ui.pfRubKeys || ['garra', 'brazo']).map(k => { const r = PF.rub(k); return '<details class="sub"' + (E.ui.pfRubK === k ? ' open' : '') + '><summary>' + esc(r.t) + ' · ' + PF.max(k) + ' puntos</summary>' +
    '<label class="fld"><span>Título</span><input data-ch="pfi-rub" data-k="' + k + '" data-f="t" value="' + esc(r.t) + '"></label>' +
    r.asp.map((a, i) => '<div class="pfi-ra"><div class="row gap"><input class="inp" data-ch="pfi-rub" data-k="' + k + '" data-i="' + i + '" data-f="t" value="' + esc(a.t) + '" aria-label="Aspecto ' + (i + 1) + '"><input class="inp" inputmode="decimal" style="width:64px;text-align:center" data-ch="pfi-rub" data-k="' + k + '" data-i="' + i + '" data-f="pts" value="' + a.pts + '" aria-label="Puntos">' + btn('🗑', 'pfi-rub-del', 'data-k="' + k + '" data-i="' + i + '" aria-label="Quitar aspecto"', 'small ghost') + '</div><textarea rows="2" data-ch="pfi-rub" data-k="' + k + '" data-i="' + i + '" data-f="c" aria-label="Criterio">' + esc(a.c) + '</textarea></div>').join('') +
    '<div class="row gap wrap">' + btn('➕ Agregar aspecto', 'pfi-rub-add', 'data-k="' + k + '"', 'small') + (r.propio ? btn('↺ Volver a la original', 'pfi-rub-orig', 'data-k="' + k + '"', 'small ghost') : '') + '</div></details>'; }).join('') + '<p class="muted small">Si ya capturaste puntos, cambiar los puntos posibles recalcula la calificación la próxima vez que captures a ese equipo.</p>';
  A['pfi-rub-ed'] = el => { const g = D.grupoActual(); E.ui.pfRubKeys = el && el.dataset && el.dataset.pid && g ? llaves(g, el.dataset.pid) : ['garra', 'brazo']; E.modal.open('✏️ Rúbricas de prueba ' + (E.ui.pfRubKeys[0] === 'garra3' ? 'funcional' : 'física'), rubEdHTML()); };
  const updRub = (k, fn) => { S.update(KR, d => { if (!d[k] || !Array.isArray(d[k].asp)) d[k] = norm(RUB0[k]); fn(d[k]); }, {}); E.ui.pfRubK = k; E.modal.body(rubEdHTML()); };
  CH['pfi-rub'] = el => { const k = el.dataset.k, f = el.dataset.f, v = el.value.trim(); if (!v) { u.toast('No lo dejes vacío', 'err'); E.modal.body(rubEdHTML()); return; } if (f === 'pts' && !(Number(v) > 0)) { u.toast('Escribe los puntos', 'err'); E.modal.body(rubEdHTML()); return; }
    updRub(k, r => { if (el.dataset.i == null) r[f] = v; else { const a = r.asp[Number(el.dataset.i)]; if (a) a[f] = f === 'pts' ? Number(v) : v; } }); };
  A['pfi-rub-add'] = el => updRub(el.dataset.k, r => { r.asp.push({ id: u.uid('asp'), t: 'Nuevo aspecto', c: 'Describe el criterio de desempeño.', pts: 10 }); });
  A['pfi-rub-del'] = el => { const r = PF.rub(el.dataset.k); if (r.asp.length <= 1 || !confirm('¿Quitar «' + r.asp[Number(el.dataset.i)].t + '»?')) return; updRub(el.dataset.k, x => { x.asp.splice(Number(el.dataset.i), 1); }); };
  A['pfi-rub-orig'] = el => { if (!confirm('¿Volver a la rúbrica original?')) return; S.update(KR, d => { delete d[el.dataset.k]; }, {}); E.modal.body(rubEdHTML()); };

  /* ---------- plan de mejora: las mejoras de un parcial salen en el siguiente ---------- */
  // mejoras capturadas en otros parciales de los equipos que tienen a alguno de estos integrantes
  PF.mejoras = (g, pid, eq) => {
    const mios = new Set(eq.al || []), out = [];
    ((PJ() && PJ().parciales(g)) || []).filter(p => p.id !== pid && p.inicio < (C.parcial(pid) || {}).inicio).forEach(p => {
      const dp = PF.doc(g, p.id); (equipos(g, p.id)).forEach(e2 => { const m = (((dp.eq || {})[e2.id] || {}).bit || {}).mej || []; if (!m.some(Boolean) || !(e2.al || []).some(a => mios.has(a))) return; m.forEach((t, i) => { if (t) out.push({ k: p.id + '|' + e2.id + '|' + i, t: t, de: e2.nombre, p: p.nombre }); }); });
    });
    return out;
  };
  A['pfi-mej-ok'] = el => upd(el.dataset.pid, d => { d.hechas = d.hechas || {}; const h = d.hechas[el.dataset.eq] = d.hechas[el.dataset.eq] || {}; if (h[el.dataset.k]) delete h[el.dataset.k]; else h[el.dataset.k] = u.today(); });
  if (E.undo && E.undo.NOMBRE) E.undo.NOMBRE['pfi-mej-ok'] = 'plan de mejora';

  /* ---------- en Proyecto ---------- */
  PF.tarjeta = (g, pid) => {
    const eqs = equipos(g, pid); if (!eqs.length) return ''; const d = 'data-pid="' + pid + '"', st = PF.set(g, pid), hmx = st === 'hm';
    return card('<h3>🧪 ' + (hmx ? 'Pruebas funcionales: hidráulica y motor' : 'Pruebas físicas y bitácora de fallas') + '</h3><p class="muted small">' + (hmx ? 'Siete pruebas por equipo (diseño, hidráulica, motor, carga con botellas de agua, carga sostenida 30 s, precisión y confiabilidad con 5 traslados al blanco, y explicación), con su rúbrica de garra, brazo o grúa. Imprime la guía, la hoja de registro y el blanco a tamaño real.' : 'Rúbrica de evaluación física por equipo (garras; brazos y grúas) y bitácora de pruebas.') + ' Toca un equipo para capturar sus puntos (pasan a Calificaciones) y lo que respondieron en la bitácora.</p>' +
      '<label class="fld"><span>Pruebas de este parcial</span><select data-ch="pfi-set" ' + d + '>' + Object.keys(PF.SETS).map(k => '<option value="' + k + '"' + (k === st ? ' selected' : '') + '>' + PF.SETS[k] + '</option>').join('') + '</select></label>' +
      '<ul class="pfi-eqs">' + eqs.map(eq => { const t = PF.tipo(g, pid, eq), tot = PF.total(g, pid, eq), b = PF.eq(g, pid, eq.id).bit || {}, mej = (b.mej || []).filter(Boolean).length;
        return '<li><button type="button" class="pfi-eqb" data-act="pfi-cap" ' + d + ' data-eq="' + eq.id + '"><b>' + esc(eq.nombre) + '</b>' + (eq.proy ? ' <small>' + esc(eq.proy) + '</small>' : '') + '<small class="muted">' + (t ? TIPOS[t] : '⚠️ elige el tipo') + (mej ? ' · ' + mej + ' mejoras' : '') + '</small></button><span class="chip ' + (E.proyecto && E.proyecto.np(g, pid, eq.id) ? 'bad' : tot == null ? '' : 'ok') + '">' + (E.proyecto && E.proyecto.np(g, pid, eq.id) ? '🚫 No presentó · 0' : tot == null ? 'sin capturar' : tot + ' / ' + PF.max(rk(g, pid, t))) + '</span></li>'; }).join('') + '</ul>' +
      (() => { const des = PF.destino(g, pid); return '<label class="fld"><span>Los puntos van a esta actividad de Calificaciones</span><select data-ch="pfi-dest" ' + d + '>' + PF.destinos(g, pid).map(a => '<option value="' + a.id + '"' + (a.id === des ? ' selected' : '') + '>' + esc(a.nombre) + ' · peso ' + (a.peso || 1) + '</option>').join('') + '<option value="nueva"' + (des ? '' : ' selected') + '>➕ Una actividad nueva («Prueba física del proyecto»)</option></select></label>'; })() +
      '<div class="row gap wrap">' + (hmx ? btn('🖨 Guía de pruebas y registro', 'pfi-print', d + ' data-q="guia"', 'primary small') + btn('🎯 Blanco de precisión (tamaño real)', 'pfi-print', d + ' data-q="blanco"', 'small') : '') + btn('🖨 Rúbricas (una por equipo)', 'pfi-print', d + ' data-q="rub"', (hmx ? '' : 'primary ') + 'small') + btn('🖨 Bitácora por equipo', 'pfi-print', d + ' data-q="bitEq"', 'small') + btn('🖨 Bitácora por alumno', 'pfi-print', d + ' data-q="bitAl"', 'small') + '</div>' +
      '<details class="sub"><summary>Más: en blanco, con puntos y editar rúbricas</summary><div class="row gap wrap">' + btn('🖨 Rúbricas con los puntos capturados', 'pfi-print', d + ' data-q="rub" data-c="1"', 'small') + llaves(g, pid).map(k => btn('🖨 Rúbrica de ' + ({ garra: 'garras', brazo: 'brazos y grúas', garra3: 'garras', brazo3: 'brazos', grua3: 'grúas' })[k] + ' en blanco', 'pfi-print', d + ' data-q="rub0" data-k="' + k + '"', 'small ghost')).join('') + btn('🖨 Bitácora en blanco', 'pfi-print', d + ' data-q="bit0"', 'small ghost') + btn('✏️ Editar rúbricas', 'pfi-rub-ed', d, 'small ghost') + '</div></details>');
  };
  CH['pfi-set'] = el => { upd(el.dataset.pid, d => { d.set = el.value; }); const g = D.grupoActual(); equipos(g, el.dataset.pid).forEach(eq => PF.sync(g, el.dataset.pid, eq.id)); u.toast(el.value === 'hm' ? 'Rúbricas de hidráulica y motor' : 'Rúbricas mecánicas del 2º parcial', 'ok'); };
  const mejHTML = (g, pid, eq) => {
    const L = PF.mejoras(g, pid, eq); if (!L.length) return ''; const h = ((PF.doc(g, pid).hechas || {})[eq.id]) || {};
    return '<div class="pfi-mej"><b>🔧 Plan de mejora (del ' + esc(L[0].p) + ')</b><ul>' + L.map(m => '<li><button type="button" class="pfi-mejb' + (h[m.k] ? ' ok' : '') + '" data-act="pfi-mej-ok" data-pid="' + pid + '" data-eq="' + eq.id + '" data-k="' + esc(m.k) + '">' + (h[m.k] ? '✓' : '○') + '</button>' + esc(m.t) + (m.de !== eq.nombre ? ' <small class="muted">(' + esc(m.de) + ')</small>' : '') + '</li>').join('') + '</ul></div>';
  };
  if (V.proyecto) {
    const vp = V.proyecto;
    V.proyecto = function (pid) {
      const o = vp.apply(null, arguments), g = D.grupoActual(); if (!o || !g || !PJ() || /Algo falló|Primero importa|Configura|No hay grupo/.test(o.h)) return o;
      const ps = PJ().parciales(g), act = C.parcialActual(), p = ps.some(x => x.id === pid) ? pid : (ps.find(x => x.id === PJ().canon(g, act.id)) || ps[0] || {}).id;
      if (!p || E.ui.pjEdit === p || E.ui.pjEt === p) return o;
      equipos(g, p).forEach(eq => {
        const ancla = '<label class="fld mt"><span>Nota del equipo (qué les falta, acuerdos)</span><input data-ch="pj-nota" data-pid="' + p + '" data-eq="' + eq.id + '"', i = o.h.indexOf(ancla); if (i < 0) return;
        const tot = PF.total(g, p, eq), extra = (tot != null ? '<p class="small">🧪 ' + (PF.set(g, p) === 'hm' ? 'Prueba funcional' : 'Prueba física') + ': <b>' + tot + ' / ' + PF.max(rk(g, p, PF.tipo(g, p, eq))) + '</b></p>' : '') + mejHTML(g, p, eq);
        if (extra) o.h = o.h.slice(0, i) + extra + o.h.slice(i);
      });
      const j = o.h.indexOf('<section class="card pj-card'); const t = PF.tarjeta(g, p);
      o.h = j >= 0 ? o.h.slice(0, j) + t + o.h.slice(j) : o.h + t;
      return o;
    };
  }
  if (V.imprimir) { const vf = V.imprimir; V.imprimir = function () { const o = vf.apply(null, arguments), g = D.grupoActual(); if (!o || !g || /Algo falló/.test(o.h)) return o; const al = D.alumnos(g);
    o.h += card('<h3>📐 Examen práctico de FreeCAD 2D</h3><p class="muted small">Una hoja por alumno con su nombre, el plano de la placa y la rúbrica de 100 puntos, todo en una carta' + (al.length ? ' (' + al.length + ' hojas)' : '') + '.</p><div class="row gap wrap">' + btn('🖨 Todo el grupo', 'pfi-fc', (al.length ? '' : 'disabled ') + 'data-q="grupo"', 'primary small') + btn('🖨 En blanco', 'pfi-fc', 'data-q="blanco"', 'small') + '</div>' +
      (al.length ? '<div class="row gap wrap mt"><select id="pfi-fc-al" class="inp">' + al.map(a => '<option value="' + a.id + '">' + esc(a.nombre) + '</option>').join('') + '</select>' + btn('🖨 Solo este alumno', 'pfi-fc', 'data-q="uno"', 'small') + '</div>' : '')); return o; }; }
  if (V.imprimir) { const vi = V.imprimir; V.imprimir = function () { const o = vi.apply(null, arguments), g = D.grupoActual(); if (!o || !g || /Algo falló/.test(o.h) || !PJ()) return o; const p0 = C.parcialActual(), pid = PJ().canon(g, p0.id); if (!equipos(g, pid).length) return o;
    o.h += card('<h3>🧪 Pruebas físicas del proyecto</h3><p class="muted small">Rúbricas de evaluación física y bitácora de pruebas, ya con equipo, proyecto e integrantes. Para capturar puntos, ve a Proyecto.</p><div class="row gap wrap">' + (PF.set(g, pid) === 'hm' ? btn('🖨 Guía de pruebas y registro', 'pfi-print', 'data-pid="' + pid + '" data-q="guia"', 'small') : '') + btn('🖨 Rúbricas (una por equipo)', 'pfi-print', 'data-pid="' + pid + '" data-q="rub"', 'primary small') + btn('🖨 Bitácora de pruebas por equipo', 'pfi-print', 'data-pid="' + pid + '" data-q="bitEq"', 'small') + btn('🖨 Bitácora de pruebas por alumno', 'pfi-print', 'data-pid="' + pid + '" data-q="bitAl"', 'small') + '</div>'); return o; }; }
})();
