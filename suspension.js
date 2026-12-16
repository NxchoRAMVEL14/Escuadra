/* Escuadra · Suspensiones (v1.40.0): en la ficha del alumno anotas desde cuándo está suspendido y qué día regresa.
   Los días de clase de en medio se marcan solos como falta en el pase de lista (también si la lista ya se había pasado).
   Si alguno de esos días le pones justificante (J), se respeta. Al quitar la suspensión, esos días vuelven a asistencia. */
(function () {
  'use strict';
  const E = window.E, u = E.u, S = E.store, D = E.data, C = E.calc, esc = u.esc;
  const V = E.views, A = E.actions, CH = E.changes, H = E.h, card = H.card, btn = H.btn;
  const SU = E.susp = {}, K = gid => 'susp:' + gid;

  SU.lista = g => (g && S.get(K(g.id || g))) || [];
  // suspendido del día «desde» al día anterior a «regresa»
  SU.en = (gid, aid, f) => (S.get(K(gid)) || []).find(x => x.aid === aid && f >= x.desde && f < x.regresa) || null;
  SU.hoy = (g, f) => SU.lista(g).filter(x => f >= x.desde && f < x.regresa);
  SU.diasClase = (g, s) => { const out = []; for (let f = s.desde; f < s.regresa && out.length < 120; f = u.addDays(f, 1)) if (C.esClase ? C.esClase(g, f) : true) out.push(f); return out; };

  // cada vez que se guarda una lista, quien está suspendido ese día queda con falta (salvo justificante)
  const aplica = (key, data) => {
    const m = /^asis:(.+):(\d{4}-\d{2}-\d{2})$/.exec(key); if (!m || !data || typeof data !== 'object') return data;
    const L = (S.get(K(m[1])) || []).filter(x => m[2] >= x.desde && m[2] < x.regresa); if (!L.length) return data;
    L.forEach(x => { if (data[x.aid] === 'J') return; Object.keys(data).forEach(k => { if (k.indexOf(x.aid + '|') === 0) delete data[k]; }); data[x.aid] = 'F'; });
    return data;
  };
  const put0 = S.put;
  S.put = function (key, data, opt) { if (typeof key === 'string' && key.indexOf('asis:') === 0) data = aplica(key, data); return put0.call(this, key, data, opt); };

  // pone (o quita) la falta en las listas ya pasadas dentro del periodo
  const repasa = (g, s, quitar) => { const pre = 'asis:' + g.id + ':'; let n = 0;
    S.keys(pre).forEach(k => { const f = k.slice(pre.length); if (f < s.desde || f >= s.regresa) return; const d = S.get(k); if (!d) return;
      if (quitar) { if (d[s.aid] === 'F') { d[s.aid] = 'A'; S.put(k, d); n++; } } else { if (d[s.aid] !== 'F' && d[s.aid] !== 'J') n++; S.put(k, d); } });
    return n; };

  SU.alumnoHTML = (g, a) => { const L = SU.lista(g).filter(x => x.aid === a.id).sort((x, y) => y.desde < x.desde ? -1 : 1), hoy = u.today(), act = L.find(x => hoy >= x.desde && hoy < x.regresa);
    return card('<h3>🚫 Suspensión' + (act ? ' <span class="chip bad">suspendido</span>' : '') + '</h3>' +
      (act ? '<p class="small"><b>Regresa el ' + esc(u.fLarga(act.regresa)) + '.</b> Mientras, en el pase de lista lleva falta sola.</p>' : '') +
      (L.length ? '<ul class="plain small">' + L.map(x => { const n = SU.diasClase(g, x).length; return '<li class="row between gap"><span>Del ' + esc(u.fCorta(x.desde)) + ', regresa el ' + esc(u.fCorta(x.regresa)) + ' · ' + n + ' día' + (n === 1 ? '' : 's') + ' de clase' + (x.motivo ? ' · ' + esc(x.motivo) : '') + '</span><button type="button" class="linkbtn small" data-act="su-quita" data-id="' + x.id + '">Quitar</button></li>'; }).join('') + '</ul>' : '') +
      '<details class="sub"' + (L.length ? '' : ' open') + '><summary class="small">' + (L.length ? 'Anotar otra suspensión' : 'Anotar una suspensión') + '</summary><div class="fgrid"><label class="fld"><span>Desde</span><input class="inp" type="date" id="su-desde" value="' + hoy + '"></label><label class="fld"><span>Regresa el</span><input class="inp" type="date" id="su-reg" value="' + u.addDays(hoy, 3) + '"></label></div>' +
      '<label class="fld"><span>Motivo (opcional, solo lo ves tú)</span><input class="inp" id="su-mot" placeholder="Ej. indisciplina, acuerdo de dirección"></label><div class="row gap mt">' + btn('Guardar suspensión', 'su-guarda', 'data-aid="' + a.id + '"', 'primary small') + '</div>' +
      '<p class="muted small">Los días de clase desde la fecha de inicio hasta un día antes de que regrese se marcan solos como falta en el pase de lista, también si ya la habías pasado. Si le pones justificante (J) a algún día, se respeta.</p></details>'); };
  A['su-guarda'] = el => { const g = D.grupoActual(), aid = el.dataset.aid, de = (document.getElementById('su-desde') || {}).value, re = (document.getElementById('su-reg') || {}).value, mo = ((document.getElementById('su-mot') || {}).value || '').trim();
    if (!de || !re) { u.toast('Pon desde cuándo y qué día regresa', 'err'); return; } if (re <= de) { u.toast('El regreso debe ser después del inicio', 'err'); return; }
    const s = { id: u.uid('su'), aid: aid, desde: de, regresa: re, motivo: mo };
    S.update(K(g.id), l => { l.push(s); return l; }, []); const n = repasa(g, s), d = SU.diasClase(g, s).length;
    // v1.54.0: «bajarle 1 punto en ese parcial» (viene palomeado)
    const ck = document.getElementById('su-menos1'), pp = ck && ck.checked ? D.parciales().find(x => de >= x.inicio && de <= x.fin) : null;
    if (pp && !SU.menos(g, pp.id, aid)) SU.ponMenos(g, pp.id, aid, 1);
    u.toast('Suspensión guardada: ' + d + ' día' + (d === 1 ? '' : 's') + ' de clase con falta' + (n ? ' (' + n + ' lista' + (n === 1 ? '' : 's') + ' corregida' + (n === 1 ? '' : 's') + ')' : '') + (pp ? ' y 1 punto menos en el ' + pp.nombre : ''), 'ok', 3200); };
  A['su-quita'] = el => { if (!confirm('¿Quitar la suspensión? Las faltas de esos días vuelven a asistencia (corrige en la lista si de verdad faltó).')) return; const g = D.grupoActual(), s = SU.lista(g).find(x => x.id === el.dataset.id); if (!s) return;
    S.update(K(g.id), l => l.filter(x => x.id !== s.id), []); repasa(g, s, true); u.toast('Suspensión quitada', 'ok'); };

  // ficha del alumno
  if (V.alumno) { const va = V.alumno; V.alumno = function (id) { const o = va.apply(null, arguments), g = D.grupoActual(), a = g && D.alumno(g, id); if (o && a && !/Algo falló/.test(o.h)) o.h = E.fichaInsert(o.h, SU.alumnoHTML(g, a)); return o; }; }
  // pase de lista: aviso de quién está suspendido ese día
  if (V.lista) { const vl = V.lista; V.lista = function (fecha) { const o = vl.apply(null, arguments), g = D.grupoActual(); if (!o || !o.h || !g) return o; const f = fecha || C.fechaListaDefault(g, u.today()), L = SU.hoy(g, f); if (!L.length) return o;
    const al = D.alumnos(g), nm = x => { const a = al.find(y => y.id === x.aid); return a ? a.num + '. ' + u.corto(a.nombre) : '—'; };
    const av = card('<p class="small">🚫 <b>Suspendido' + (L.length > 1 ? 's' : '') + ':</b> ' + L.map(x => esc(nm(x)) + ' (regresa el ' + esc(u.fCorta(x.regresa)) + ')').join(' · ') + '. Su falta se pone sola al guardar la lista.</p>');
    const b = o.h.indexOf('class="datebar"'), i = b >= 0 ? o.h.indexOf('</button></div>', b) : -1; o.h = i > 0 ? o.h.slice(0, i + 15) + av + o.h.slice(i + 15) : av + o.h; return o; }; }
  // Inicio: quién está suspendido hoy
  if (V.inicio) { const vi = V.inicio; V.inicio = function () { const o = vi.apply(null, arguments), g = D.grupoActual(); if (!o || !o.h || !g) return o; const L = SU.hoy(g, u.today()); if (!L.length) return o;
    const al = D.alumnos(g); o.h = card('<p class="small">🚫 Hoy suspendido' + (L.length > 1 ? 's' : '') + ': ' + L.map(x => { const a = al.find(y => y.id === x.aid); return a ? '<a href="#/alumno/' + a.id + '">' + esc(a.num + '. ' + u.corto(a.nombre)) + '</a> (regresa el ' + esc(u.fCorta(x.regresa)) + ')' : ''; }).join(' · ') + '</p>') + o.h; return o; }; }

  /* ---------- v1.54.0: punto menos por suspensión (base 10) ----------
     Por acuerdo de dirección, a quien suspenden por acumulación de reportes se le baja 1 punto (de 10) en el parcial,
     además de sus faltas. Se guarda por parcial y alumno en «menos:GRUPO» y se resta en C.cal, así llega igual a
     Calificaciones, la final del semestre, el acta, la boleta y la entrega de calificaciones. */
  const KM = gid => 'menos:' + gid;
  SU.menos = (g, pid, aid) => { const d = g && S.get(KM(g.id || g)); const n = d && d[pid] && d[pid][aid]; return Number(n) || 0; };
  SU.menosDoc = g => (g && S.get(KM(g.id))) || {};
  SU.ponMenos = (g, pid, aid, n) => S.update(KM(g.id), d => { d[pid] = d[pid] || {}; if (n > 0) d[pid][aid] = n; else delete d[pid][aid]; return d; }, {});
  const cal0 = C.cal;
  C.cal = function (g, pid, aid) {
    const r = cal0.apply(this, arguments), n = SU.menos(g, pid, aid);
    if (!n || !r || r.final == null) return r;
    return Object.assign({}, r, { antesMenos: r.final, menos: n, final: Math.max(0, r.final - 10 * n) });
  };
  // suspensiones que caen dentro de un parcial
  SU.enParcial = (g, p) => SU.lista(g).filter(x => x.desde <= p.fin && x.regresa > p.inicio);
  SU.menosHTML = (g, a) => {
    const ps = D.parciales();
    return '<div class="mt"><p class="small"><b>Punto menos por suspensión</b> (de 10, además de sus faltas):</p><div class="row gap wrap">' +
      ps.map(p => { const n = SU.menos(g, p.id, a.id), k = cal0.call(C, g, p.id, a.id).final; return '<label class="fld" style="min-width:8.5em"><span>' + esc(p.nombre) + (k != null ? ' · ' + C.oficial(k) + (n ? ' → ' + C.oficial(Math.max(0, k - 10 * n)) : '') : '') + '</span><select data-ch="su-menos" data-aid="' + a.id + '" data-pid="' + p.id + '">' + [0, 1, 2].map(v => '<option value="' + v + '"' + (v === n ? ' selected' : '') + '>' + (v ? '−' + v + ' punto' + (v > 1 ? 's' : '') : 'Sin descuento') + '</option>').join('') + '</select></label>'; }).join('') + '</div></div>';
  };
  CH['su-menos'] = el => { const g = D.grupoActual(); SU.ponMenos(g, el.dataset.pid, el.dataset.aid, Number(el.value) || 0); u.toast(Number(el.value) ? 'Se le bajan ' + el.value + ' punto' + (el.value > 1 ? 's' : '') + ' en el parcial' : 'Sin descuento', 'ok'); if (E.render) E.render(); };
  const aHTML0 = SU.alumnoHTML;
  SU.alumnoHTML = (g, a) => { let h = aHTML0(g, a);
    h = h.replace(/(<div class="row gap mt">)(<button[^>]*data-act="su-guarda")/, '<label class="ck mt"><input type="checkbox" id="su-menos1" checked><span>Bajarle 1 punto (de 10) en ese parcial</span></label>$1$2');
    const L = SU.lista(g).some(x => x.aid === a.id), M = D.parciales().some(p => SU.menos(g, p.id, a.id));
    if (L || M) { const i = h.lastIndexOf('<details class="sub"'); h = i > 0 ? h.slice(0, i) + SU.menosHTML(g, a) + h.slice(i) : h.replace(/<\/div>\s*$/, SU.menosHTML(g, a) + '</div>'); }
    return h; };

  // Más → Punto menos por suspensión: aplicarlo a varios de una vez (por ejemplo, la lista que manda dirección)
  V.menos = pid => {
    const g = D.grupoActual(); if (!g) return H.noGroup(); const al = D.alumnos(g).filter(a => a.activo !== false); if (!al.length) return H.needAlumnos('Punto menos');
    const ps = D.parciales(), p = ps.find(x => x.id === pid) || ps.find(x => x.id === (E.ui.menosP || '')) || C.parcialActual() || ps[ps.length - 1];
    const sus = SU.enParcial(g, p), sug = new Set(sus.map(x => x.aid)), dm = SU.menosDoc(g)[p.id] || {};
    const fila = a => { const n = Number(dm[a.id]) || 0, k = cal0.call(C, g, p.id, a.id).final, ss = sus.filter(x => x.aid === a.id);
      return '<li><label class="ck"><input type="checkbox" data-ch="su-menos-ck" data-aid="' + a.id + '" data-pid="' + p.id + '"' + (n ? ' checked' : '') + '><span><b>' + a.num + '. ' + esc(a.nombre) + '</b>' + (n ? ' <span class="chip bad">−' + n + '</span>' : '') +
        (ss.length ? ' <span class="chip warn">suspendido ' + ss.map(x => esc(u.fCorta(x.desde)) + '–' + esc(u.fCorta(u.addDays(x.regresa, -1)))).join(', ') + '</span>' : '') +
        '<br><small class="muted">' + esc(p.nombre) + ': ' + (k == null ? 'sin calificación' : C.oficial(k) + (n ? ' → <b>' + C.oficial(Math.max(0, k - 10 * n)) + '</b>' : '')) + '</small></span></label></li>'; };
    const conM = al.filter(a => dm[a.id]), resto = al.filter(a => !dm[a.id]).sort((x, y) => (sug.has(y.id) - sug.has(x.id)) || (x.num - y.num));
    const pend = al.filter(a => sug.has(a.id) && !dm[a.id]).length;
    const h = card('<h3>➖ Punto menos por suspensión</h3><p class="small">Por acumulación de reportes, a los suspendidos se les baja <b>1 punto (de 10)</b> en el parcial, además de sus faltas (esas ya se ponen solas con la suspensión). Se resta de la calificación del parcial, así sale igual en Calificaciones, la final, el acta y la boleta.</p>' +
      '<label class="fld"><span>Parcial</span><select data-ch="su-menos-p">' + ps.map(x => '<option value="' + x.id + '"' + (x.id === p.id ? ' selected' : '') + '>' + esc(x.nombre) + ' (' + esc(u.fCorta(x.inicio)) + ' al ' + esc(u.fCorta(x.fin)) + ')</option>').join('') + '</select></label>' +
      '<div class="fs-kpi"><div class="bad"><b>' + conM.length + '</b><span>Con punto menos</span></div><div class="warn"><b>' + sug.size + '</b><span>Suspendidos en el parcial</span></div></div>' +
      (pend ? btn('➖ Bajar 1 punto ' + (pend > 1 ? 'a los ' + pend + ' suspendidos' : 'al suspendido') + ' de este parcial', 'su-menos-sug', 'data-pid="' + p.id + '"', 'primary') : '')) +
      card('<ul class="plain">' + conM.concat(resto).map(fila).join('') + '</ul><p class="muted small">Palomea a quien se le baja el punto. Para bajar 2 puntos o quitarlo en otro parcial, abre la ficha del alumno (Suspensión).</p>');
    return { t: 'Punto menos', h: h };
  };
  CH['su-menos-p'] = el => { E.ui.menosP = el.value; location.hash = '#/menos/' + el.value; };
  CH['su-menos-ck'] = el => { const g = D.grupoActual(); SU.ponMenos(g, el.dataset.pid, el.dataset.aid, el.checked ? Math.max(1, SU.menos(g, el.dataset.pid, el.dataset.aid)) : 0); if (E.render) E.render(); };
  A['su-menos-sug'] = el => { const g = D.grupoActual(), p = D.parciales().find(x => x.id === el.dataset.pid); if (!p) return; let n = 0;
    SU.enParcial(g, p).forEach(x => { if (!SU.menos(g, p.id, x.aid)) { SU.ponMenos(g, p.id, x.aid, 1); n++; } });
    u.toast(n + ' alumno' + (n === 1 ? '' : 's') + ' con 1 punto menos en el ' + p.nombre, 'ok', 3200); if (E.render) E.render(); };
})();
