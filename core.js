/* Escuadra · núcleo: utilidades, almacenamiento local, sincronización con Supabase y cálculos. */
(function () {
  'use strict';
  const E = window.E = window.E || {};
  const LS_DOCS = 'escuadra.docs.v1';
  const LS_META = 'escuadra.meta.v1';
  const EPOCH = '2000-01-01T00:00:00.000Z';
  const SUPA_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  E.XLSX_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';

  /* ---------------- utilidades ---------------- */
  const u = E.u = {
    esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
    uid(p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); },
    now() { return new Date().toISOString(); },
    pad(n) { return String(n).padStart(2, '0'); },
    ymd(d) { return d.getFullYear() + '-' + u.pad(d.getMonth() + 1) + '-' + u.pad(d.getDate()); },
    parse(s) { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); },
    today() { return u.ymd(new Date()); },
    addDays(s, n) { const d = u.parse(s); d.setDate(d.getDate() + n); return u.ymd(d); },
    diffDays(a, b) { return Math.round((u.parse(b) - u.parse(a)) / 86400000); },
    dow(s) { return u.parse(s).getDay(); },
    DIAS: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    DIAS3: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
    MESES: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); },
    fLarga(s) { const d = u.parse(s); return u.DIAS[d.getDay()].toLowerCase() + ' ' + d.getDate() + ' de ' + u.MESES[d.getMonth()]; },
    fLargaA(s) { return u.fLarga(s) + ' de ' + u.parse(s).getFullYear(); },
    fFecha(s) { const d = u.parse(s); return u.pad(d.getDate()) + ' de ' + u.MESES[d.getMonth()] + ' de ' + d.getFullYear(); },
    fCorta(s) { const d = u.parse(s); return d.getDate() + ' ' + u.MESES[d.getMonth()].slice(0, 3); },
    fDM(s) { const d = u.parse(s); return u.pad(d.getDate()) + '/' + u.pad(d.getMonth() + 1); },
    round(n, d) { const f = Math.pow(10, d || 0); return Math.round((Number(n) + Number.EPSILON) * f) / f; },
    get(o, path) { return String(path).split('.').reduce((a, k) => a == null ? undefined : a[k], o); },
    set(o, path, v) {
      const ks = String(path).split('.'); let a = o;
      for (let i = 0; i < ks.length - 1; i++) { const k = ks[i]; if (a[k] == null || typeof a[k] !== 'object') a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; }
      a[ks[ks.length - 1]] = v;
    },
    clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); },
    shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
    norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(); },
    // lista oficial: APELLIDOS NOMBRES. Respeta partículas («DE LA ROSA», «MARÍA DE JESÚS»).
    partesNombre(n) {
      const PART = ['DE', 'DEL', 'LA', 'LAS', 'LOS', 'Y', 'SAN', 'SANTA', 'MC', 'VAN', 'VON', 'DA', 'DOS'];
      const es = w => PART.indexOf(u.norm(w)) >= 0, p = String(n || '').trim().split(/\s+/).filter(Boolean); let i = 0;
      const toma = () => { const w = []; while (i < p.length - 1 && es(p[i])) w.push(p[i++]); if (i < p.length) w.push(p[i++]); return w.join(' '); };
      const ap1 = p.length > 1 ? toma() : '', ap2 = p.length - i >= 2 ? toma() : '', nom = p.slice(i).join(' ');
      const cw = s => String(s).toLowerCase().split(' ').map(w => es(w) ? w : u.cap(w)).join(' ');
      return { ap1: cw(ap1), ap2: cw(ap2), nom: cw(nom || ap1) };
    },
    // «Juan Pérez»: primer nombre y primer apellido
    corto(n, mayus) { const x = u.partesNombre(n), s = x.ap1 ? x.nom.split(' ')[0] + ' ' + x.ap1 : x.nom; return mayus ? s.toUpperCase() : s; },
    toast(msg, kind, ms) {
      const box = document.getElementById('toasts'); if (!box) { console.log(msg); return; }
      const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg; box.appendChild(t);
      setTimeout(() => t.remove(), ms || 3400);
    },
    async copy(text) {
      try { await navigator.clipboard.writeText(text); return true; } catch (e) {
        const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) { } ta.remove(); return ok;
      }
    },
    download(name, content, mime) {
      const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'application/octet-stream' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    },
    loadScript(src) {
      return new Promise((res, rej) => {
        const s = document.createElement('script'); s.src = src; s.async = true;
        s.onload = () => res(); s.onerror = () => rej(new Error('No se pudo cargar ' + src + ' (¿sin internet?)'));
        document.head.appendChild(s);
      });
    }
  };

  /* ---------------- almacenamiento por documentos ---------------- */
  // v1.24: los datos viven en IndexedDB (cientos de MB, se escribe sin trabar la pantalla). La primera vez se pasan
  // solos desde localStorage (límite ~5 MB); si el navegador no tiene IndexedDB, se sigue usando localStorage.
  const IDB_NAME = 'escuadra', IDB_STORE = 'kv', IDB_KEY = 'docs';
  const idb = {
    db: null,
    open() {
      return new Promise((res, rej) => {
        if (!('indexedDB' in window)) { rej(new Error('Sin IndexedDB')); return; }
        let r; try { r = indexedDB.open(IDB_NAME, 1); } catch (e) { rej(e); return; }
        r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(IDB_STORE)) r.result.createObjectStore(IDB_STORE); };
        r.onsuccess = () => { this.db = r.result; this.db.onversionchange = () => { try { this.db.close(); } catch (e) { } this.db = null; }; res(this.db); };
        r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('IndexedDB bloqueada'));
      });
    },
    get(k) { return new Promise((res, rej) => { const t = this.db.transaction(IDB_STORE, 'readonly'), q = t.objectStore(IDB_STORE).get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
    set(k, v) { return new Promise((res, rej) => { const t = this.db.transaction(IDB_STORE, 'readwrite'); t.objectStore(IDB_STORE).put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Escritura cancelada')); }); },
    borrar() { return new Promise(res => { try { if (this.db) this.db.close(); const r = indexedDB.deleteDatabase(IDB_NAME); r.onsuccess = r.onerror = r.onblocked = () => res(); } catch (e) { res(); } }); }
  };
  E.idb = idb;
  const lsDocs = () => { try { return JSON.parse(localStorage.getItem(LS_DOCS) || 'null'); } catch (e) { return null; } };
  // junta dos copias: gana la versión más reciente de cada documento
  const junta = (a, b) => { const o = Object.assign({}, a || {}); Object.keys(b || {}).forEach(k => { const x = o[k], y = b[k]; if (!x || Date.parse(y.ts) > Date.parse(x.ts)) o[k] = y; }); return o; };
  let wBusy = false, wAgain = false;
  const S = E.store = {
    docs: {}, listeners: [], modo: 'local', _kv: 0, _kc: Object.create(null),
    // carga los datos (async): IndexedDB si existe; migra lo que hubiera en localStorage y lo borra de ahí al confirmar
    async load() {
      const ls = lsDocs();
      try {
        await idb.open(); const enIdb = await idb.get(IDB_KEY);
        this.docs = enIdb && ls ? junta(enIdb, ls) : (enIdb || ls || {}); this.modo = 'idb';
        if (ls) { await idb.set(IDB_KEY, this.docs); const ver = await idb.get(IDB_KEY); if (ver && Object.keys(ver).length >= Object.keys(this.docs).length) { try { localStorage.removeItem(LS_DOCS); } catch (e) { } } }
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { }
      } catch (e) { console.warn('IndexedDB no disponible, uso localStorage', e); idb.db = null; this.modo = 'local'; this.docs = ls || {}; }
      this.invalidar();
    },
    persist() {
      if (this.modo === 'idb' && idb.db) {
        if (wBusy) { wAgain = true; return; }
        wBusy = true;
        idb.set(IDB_KEY, this.docs).catch(e => { console.error(e); u.toast('No se pudo guardar en este dispositivo: ' + e.message, 'err', 6000); })
          .finally(() => { wBusy = false; if (wAgain) { wAgain = false; this.persist(); } });
        return;
      }
      try { localStorage.setItem(LS_DOCS, JSON.stringify(this.docs)); } catch (e) { u.toast('No se pudo guardar en este dispositivo: ' + e.message, 'err', 6000); }
    },
    async espacio() { try { const s = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; return { modo: this.modo, usado: s ? s.usage : null, cuota: s ? s.quota : null, docs: Object.keys(this.docs).length }; } catch (e) { return { modo: this.modo, docs: Object.keys(this.docs).length }; } },
    get(key) { const d = this.docs[key]; return d && !d.deleted ? d.data : undefined; },
    put(key, data, opt) {
      this.docs[key] = { data: data, ts: u.now(), dirty: true, deleted: false };
      this.invalidar();
      this.persist(); if (E.sync) E.sync.schedule(); if (!(opt && opt.silent)) this.emit(key);
    },
    seed(key, data) { if (!this.docs[key]) { this.docs[key] = { data: data, ts: EPOCH, dirty: false, deleted: false }; this.invalidar(); } },
    del(key) {
      if (!this.docs[key]) return;
      this.docs[key] = { data: null, ts: u.now(), dirty: true, deleted: true };
      this.invalidar();
      this.persist(); if (E.sync) E.sync.schedule(); this.emit(key);
    },
    // Cualquier cambio en docs debe llamar a invalidar(). keys() guarda por prefijo la lista de claves vivas en orden de inserción.
    invalidar() { this._kv++; this._kc = Object.create(null); },
    keys(prefix) {
      const hit = this._kc[prefix];
      if (hit && hit.v === this._kv && hit.src === this.docs) return hit.list.slice();
      const list = Object.keys(this.docs).filter(k => k.indexOf(prefix) === 0 && !this.docs[k].deleted);
      this._kc[prefix] = { v: this._kv, src: this.docs, list: list };
      return list.slice();
    },
    list(prefix) { return this.keys(prefix).map(k => this.docs[k].data).filter(Boolean); },
    update(key, fn, fallback) { const cur = u.clone(this.get(key) !== undefined ? this.get(key) : fallback); const r = fn(cur); this.put(key, r === undefined ? cur : r); },
    on(fn) { this.listeners.push(fn); },
    emit(key) { this.listeners.forEach(f => { try { f(key); } catch (e) { console.error(e); } }); },
    dirtyCount() { return Object.values(this.docs).filter(d => d.dirty).length; }
  };

  /* ---------------- sincronización (Supabase, última escritura gana) ---------------- */
  const Y = E.sync = {
    client: null, user: null, state: 'local', msg: 'Solo en este dispositivo', timer: null, busy: false, started: false,
    meta() { try { return JSON.parse(localStorage.getItem(LS_META) || '{}') || {}; } catch (e) { return {}; } },
    setMeta(m) { localStorage.setItem(LS_META, JSON.stringify(Object.assign(this.meta(), m))); },
    creds() { const c = window.ESCUADRA_CONFIG || {}; const m = this.meta(); return { url: String(c.supabaseUrl || m.url || '').trim(), key: String(c.supabaseAnonKey || m.key || '').trim() }; },
    setState(s, msg) { this.state = s; this.msg = msg; S.emit('__sync'); },
    // traduce los errores de Supabase a qué paso de la guía revisar
    explica(e) {
      const m = String((e && (e.message || e.error_description)) || e || '');
      if (/escuadra_docs|42P01|does not exist|schema cache/i.test(m)) return 'Falta crear la tabla: corre el SQL del paso 2.';
      if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos (paso 3).';
      if (/Email not confirmed/i.test(m)) return 'Tu usuario no está confirmado: créalo con "Auto Confirm User" (paso 3).';
      if (/Invalid API key|No API key|apikey|JWT/i.test(m)) return 'La llave no es la correcta: copia la "anon public" o "publishable" (paso 5).';
      if (/Failed to fetch|NetworkError|Load failed|ERR_NAME/i.test(m)) return 'No se pudo llegar a Supabase: revisa la URL (paso 5) o tu internet.';
      return m;
    },
    async init() {
      const cr = this.creds();
      if (!cr.url || !cr.key) { this.setState('local', 'Solo en este dispositivo · conecta Supabase en Ajustes'); return; }
      try {
        if (!window.supabase) await u.loadScript(SUPA_CDN);
        this.client = window.supabase.createClient(cr.url, cr.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'escuadra-auth' } });
        const r = await this.client.auth.getSession();
        this.user = (r.data && r.data.session && r.data.session.user) || null;
        this.client.auth.onAuthStateChange((_e, session) => {
          const prev = this.user; this.user = (session && session.user) || null;
          if (this.user && !prev) this.now(); if (!this.user) this.setState('auth', 'Inicia sesión para sincronizar');
        });
        if (this.user) this.now(); else this.setState('auth', 'Inicia sesión para sincronizar');
        if (!this.started) {
          this.started = true;
          window.addEventListener('online', () => this.now());
          setInterval(() => this.now(), 90000);
          document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.now(); });
        }
      } catch (e) { console.error(e); this.setState('error', 'No se pudo conectar con Supabase: ' + this.explica(e)); }
    },
    schedule() { clearTimeout(this.timer); this.timer = setTimeout(() => this.now(), 2500); },
    async login(email, pw) {
      if (!this.client) await this.init();
      if (!this.client) throw new Error('Primero guarda la URL y la llave de Supabase');
      const r = await this.client.auth.signInWithPassword({ email: email, password: pw });
      if (r.error) throw r.error;
      this.user = r.data.user; await this.now();
    },
    async logout() { if (this.client) await this.client.auth.signOut(); this.user = null; this.setState('auth', 'Sesión cerrada'); },
    async now() {
      if (!this.client || !this.user || this.busy) return;
      if (!navigator.onLine) { this.setState('offline', 'Sin internet · ' + S.dirtyCount() + ' cambios por subir'); return; }
      this.busy = true; this.setState('syncing', 'Sincronizando…');
      try {
        await this.pull(); await this.push();
        this.setMeta({ lastSyncAt: u.now() });
        this.setState('ok', 'Sincronizado ' + new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));
        if (E.respaldo) setTimeout(() => E.respaldo.trasSync(), 1500);
      } catch (e) { console.error(e); this.setState('error', 'Error al sincronizar: ' + this.explica(e)); }
      finally { this.busy = false; }
    },
    async pull() {
      let since = this.meta().lastPull || '1970-01-01T00:00:00Z'; let changed = false;
      for (let page = 0; page < 50; page++) {
        const r = await this.client.from('escuadra_docs').select('key,data,deleted,client_ts,updated_at').gt('updated_at', since).not('key', 'like', 'respaldo:%').order('updated_at', { ascending: true }).limit(1000);
        if (r.error) throw r.error;
        const rows = r.data || [];
        rows.forEach(row => {
          if (String(row.key).indexOf('respaldo:') === 0) return;   // v1.28: los respaldos diarios se quedan en la nube
          const loc = S.docs[row.key]; const rts = Date.parse(row.client_ts); const lts = loc ? Date.parse(loc.ts) : 0;
          if (!loc || (!loc.dirty && rts !== lts) || (loc.dirty && rts > lts)) {
            S.docs[row.key] = { data: row.data, ts: new Date(rts).toISOString(), dirty: false, deleted: !!row.deleted }; changed = true;
          }
        });
        if (rows.length) since = rows[rows.length - 1].updated_at;
        if (rows.length < 1000) break;
      }
      this.setMeta({ lastPull: since });
      if (changed) { S.invalidar(); S.persist(); S.emit('__pull'); }
    },
    async push() {
      const entries = Object.entries(S.docs).filter(e => e[1].dirty);
      for (let i = 0; i < entries.length; i += 200) {
        const chunk = entries.slice(i, i + 200);
        const rows = chunk.map(e => ({ user_id: this.user.id, key: e[0], data: e[1].data, deleted: !!e[1].deleted, client_ts: e[1].ts }));
        const r = await this.client.from('escuadra_docs').upsert(rows, { onConflict: 'user_id,key' });
        if (r.error) throw r.error;
        chunk.forEach(e => { const cur = S.docs[e[0]]; if (cur && cur.ts === e[1].ts) cur.dirty = false; });
      }
      if (entries.length) S.persist();
    }
  };

  E.SCHEMA_SQL = `-- Escuadra · base de datos en Supabase
-- Pega TODO esto en Supabase → SQL Editor → New query → Run. Solo se corre una vez.
-- Cada fila es un "documento" de la app (configuración, grupo, lista de un día, actividad, planeación…).
-- Las reglas RLS hacen que SOLO tu usuario pueda leer o escribir tus datos.

create table if not exists public.escuadra_docs (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  key        text        not null,
  data       jsonb,
  deleted    boolean     not null default false,
  client_ts  timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create index if not exists escuadra_docs_user_updated on public.escuadra_docs (user_id, updated_at);

-- updated_at lo pone el servidor (sirve para bajar solo lo nuevo)
create or replace function public.escuadra_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists escuadra_docs_touch on public.escuadra_docs;
create trigger escuadra_docs_touch before insert or update on public.escuadra_docs
for each row execute function public.escuadra_touch();

alter table public.escuadra_docs enable row level security;

drop policy if exists "escuadra: leer lo mío"     on public.escuadra_docs;
drop policy if exists "escuadra: crear lo mío"    on public.escuadra_docs;
drop policy if exists "escuadra: editar lo mío"   on public.escuadra_docs;
drop policy if exists "escuadra: borrar lo mío"   on public.escuadra_docs;

create policy "escuadra: leer lo mío"   on public.escuadra_docs for select using (auth.uid() = user_id);
create policy "escuadra: crear lo mío"  on public.escuadra_docs for insert with check (auth.uid() = user_id);
create policy "escuadra: editar lo mío" on public.escuadra_docs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "escuadra: borrar lo mío" on public.escuadra_docs for delete using (auth.uid() = user_id);`;

  /* ---------------- acceso a datos ---------------- */
  // grupo con el que trabajas en ESTE aparato (cada celular o compu puede estar en un grupo distinto)
  let gLoc = null; try { gLoc = localStorage.getItem('escuadra.grupo'); } catch (e) { gLoc = null; }
  let cfgC = null, cfgV = -1;
  const D = E.data = {
    // v1.28: se arma una vez por cada cambio de datos (antes se armaba miles de veces al dibujar Inicio: ~90 ms en un celular de gama media).
    // No modifiques el objeto que regresa: para cambiar un ajuste usa S.update('config', …).
    cfg() { if (cfgC && cfgV === S._kv) return cfgC; const raw = S.get('config') || {}; const d = E.DEFAULTS.config; cfgC = Object.assign({}, d, raw, (raw.minAprob == null || (Number(raw.minAprob) === 60 && !raw.minAprobFijo)) ? { minAprob: 70 } : {}, { pond: Object.assign({}, d.pond, raw.pond || {}), pondP: (() => { const o = Object.assign({}, d.pondP || {}); Object.keys(raw.pondP || {}).forEach(k => { o[k] = Object.assign({}, o[k] || {}, raw.pondP[k] || {}); }); return o; })() }); cfgV = S._kv; return cfgC; },
    // fechas de parciales: las del semestre (Ajustes); un grupo archivado conserva las suyas
    parciales() { const g = D.grupoActual(); return (g && g.archivado && Array.isArray(g.parciales) && g.parciales.length ? g.parciales : null) || S.get('parciales') || E.DEFAULTS.parciales; },
    grupos() { return S.list('grupo:').sort((a, b) => String(a.id).localeCompare(String(b.id))); },
    gruposActivos() { return D.grupos().filter(g => !g.archivado); },
    grupo(id) { return id ? S.get('grupo:' + id) : null; },
    grupoActual() {
      const g = gLoc && D.grupo(gLoc); if (g) return g;
      const a = D.grupo(D.cfg().grupoActivo); if (a && !a.archivado) return a;
      const act = D.gruposActivos(); return act[0] || D.grupos()[0] || null;
    },
    setGrupo(id) { gLoc = id || null; try { if (id) localStorage.setItem('escuadra.grupo', id); else localStorage.removeItem('escuadra.grupo'); } catch (e) { } },
    // clave del submódulo de un parcial: «II-2», «IV-1»…
    smKey(g, pid) { const n = g && (g.submodulos || {})[pid]; return n ? (g.modulo || 'II') + '-' + n : null; },
    alumnos(g, todos) { return ((g && g.alumnos) || []).filter(a => todos || a.activo !== false).slice().sort((a, b) => a.num - b.num); },
    alumno(g, id) { return ((g && g.alumnos) || []).find(a => a.id === id); },
    submodulo(g, pid) {
      if (!g) return null; const m = E.PROGRAMA.modulos[g.modulo]; const n = g.submodulos && g.submodulos[pid];
      if (!m || !n || !m.sub[n]) return null;
      return Object.assign({ num: n, modulo: g.modulo, moduloNombre: m.nombre }, m.sub[n]);
    },
    manual(g, pid) { const m = (S.get('manual:' + g.id) || {})[pid]; return m || { activo: false, alumnos: {} }; },
    planes(gid) { return S.list('plan:').filter(p => !gid || p.grupoId === gid).sort((a, b) => String(a.parcial).localeCompare(String(b.parcial))); },
    mejoras() { return S.get('mejoras') || []; },
    favs() { return S.get('favs') || []; }
  };

  /* ---------------- cálculos ---------------- */
  // caché del máximo de participación; se limpia con cualquier cambio de datos
  let partCache = {}; S.on(() => { partCache = {}; });
  E.TARDE_OPC = [1, 0.9, 0.8, 0.75, 0.7, 0.6, 0.5];   // cuánto puede valer lo entregado tarde
  const C = E.calc = {
    KEYS: ['examen', 'proyecto', 'trabajos', 'asistencia', 'participacion'],
    parcial(pid) { return D.parciales().find(p => p.id === pid); },
    parcialActual(f) { f = f || u.today(); const ps = D.parciales(); return ps.find(p => f >= p.inicio && f <= p.fin) || ps.find(p => f < p.inicio) || ps[ps.length - 1]; },
    bloquesDia(g, f) { const d = u.dow(f); return ((g && g.horario) || []).filter(b => Number(b.dia) === d).sort((a, b) => String(a.inicio).localeCompare(String(b.inicio))); },
    horasDia(g, f) { return C.bloquesDia(g, f).reduce((a, b) => a + Number(b.horas || 0), 0); },
    esAsueto(f) { return D.parciales().some(p => (p.asuetos || []).indexOf(f) >= 0); },
    enParcial(f) { return D.parciales().some(p => f >= p.inicio && f <= p.fin); },
    esClase(g, f) { return !!g && C.horasDia(g, f) > 0 && !C.esAsueto(f) && C.enParcial(f) && (!g.inicioDocente || f >= g.inicioDocente); },
    inicioEfectivo(g, p) { return g && g.inicioDocente && g.inicioDocente > p.inicio ? g.inicioDocente : p.inicio; },
    clases(g, p) {
      const out = []; if (!g || !p) return out;
      for (let f = C.inicioEfectivo(g, p); f <= p.fin; f = u.addDays(f, 1)) { const h = C.horasDia(g, f); if (h > 0 && !C.esAsueto(f)) out.push({ fecha: f, horas: h }); }
      return out;
    },
    siguienteClase(g, f) { for (let i = 1; i <= 150; i++) { const d = u.addDays(f, i); if (C.esClase(g, d)) return d; } return null; },
    claseAnterior(g, f) { for (let i = 1; i <= 150; i++) { const d = u.addDays(f, -i); if (C.esClase(g, d)) return d; } return null; },
    fechaListaDefault(g, hoy) { if (C.esClase(g, hoy)) return hoy; return C.claseAnterior(g, hoy) || C.siguienteClase(g, hoy) || hoy; },
    horas(g, p) {
      const cl = C.clases(g, p), hoy = u.today(); const sm = D.submodulo(g, p.id);
      let disp = 0, imp = 0, di = 0; cl.forEach(c => { disp += c.horas; if (c.fecha <= hoy) { imp += c.horas; di++; } });
      return { disp: disp, imp: imp, dias: cl.length, diasImp: di, programa: sm ? sm.horas : null };
    },
    // la unidad de asistencia es la clase de 50 min: cada hora del bloque es una clase
    minHM(hm, m) { const [h, mi] = String(hm).split(':').map(Number), t = h * 60 + mi + m; return u.pad(Math.floor(t / 60) % 24) + ':' + u.pad(t % 60); },
    // receso fijo del CETAC 19: 10:00–10:30. Una clase de 50 min nunca lo cruza: si le tocaría, empieza a las 10:30
    RECESO: [600, 630],
    hmAMin(hm) { const p = String(hm || '0:0').split(':'); return Number(p[0]) * 60 + Number(p[1] || 0); },
    minAHM(t) { return u.pad(Math.floor(t / 60) % 24) + ':' + u.pad(t % 60); },
    // horas de inicio y fin de n clases de 50 min desde inicio, saltando el receso
    // si el bloque termina antes de completar la clase (por ejemplo, 10:30 a 11:00), la última clase termina a su hora real
    horasClases(inicio, n, finBloque) {
      const [rA, rB] = C.RECESO, out = [], tope = finBloque ? C.hmAMin(finBloque) : Infinity; let t = C.hmAMin(inicio);
      for (let i = 0; i < n; i++) {
        if (t < rB && t + 50 > rA) t = Math.max(t, rB);
        if (t >= tope) break;
        out.push({ ini: C.minAHM(t), fin: C.minAHM(Math.min(t + 50, tope)) }); t += 50;
      }
      return out;
    },
    // minutos de un bloque que caen fuera del receso (para calcular las horas de un bloque)
    minutosSinReceso(ini, fin) { const [rA, rB] = C.RECESO, a = C.hmAMin(ini), b = C.hmAMin(fin), solape = Math.max(0, Math.min(b, rB) - Math.max(a, rA)); return Math.max(0, b - a - solape); },
    clasesDia(g, f) { const out = []; C.bloquesDia(g, f).forEach(b => { const n = Math.max(1, Math.ceil(Number(b.horas) || 1)); C.horasClases(b.inicio, n, b.fin).forEach((h, s) => out.push({ k: b.inicio + '#' + s, ini: h.ini, fin: h.fin, lugar: b.lugar || 'aula' })); }); return out; },
    // v1.27.25: por omisión la asistencia cuenta por DÍA (1 día = 1 asistencia o 1 falta); con Ajustes → asisPorClase cuenta cada clase de 50 min.
    // En modo día se devuelve una sola «clase» especial (*dia:k1,k2…) y C.marca la resuelve con las marcas de todas las clases del día.
    porClase() { return !!D.cfg().asisPorClase; },
    clasesCuenta(g, f) { const cl = C.clasesDia(g, f); if (!C.porClase()) return ['*dia:' + cl.map(x => x.k).join(',')]; return cl.length ? cl.map(x => x.k) : [null]; },
    // marca del día: si faltó a todas sus clases es falta; si fue al menos a una, cuenta como asistencia (A, o R/J si así vino)
    marcaDia(doc, aid, ks) {
      const ms = ks.length ? ks.map(k => C.marca(doc, aid, k)) : [C.marca(doc, aid, null)];
      if (ms.every(m => m === ms[0])) return ms[0];
      const si = ['A', 'R', 'J'].filter(m => ms.indexOf(m) >= 0 && C.cuenta(m));
      if (si.length) return si[0];
      return ['F', 'J', 'R'].find(m => ms.indexOf(m) >= 0) || 'F';
    },
    // la marca del día aplica a todas sus clases; una excepción (aid|clase) cambia solo esa clase
    marca(doc, aid, k) { doc = doc || {}; if (k && k.indexOf('*dia:') === 0) return C.marcaDia(doc, aid, k.slice(5).split(',').filter(Boolean)); if (k && doc[aid + '|' + k] != null) return doc[aid + '|' + k]; return doc[aid] || 'A'; },
    ambito(f) { return ((E.ui && E.ui.listaCls) || {})[f] || null; },
    setMarca(g, f, aid, st, k) {
      S.update('asis:' + g.id + ':' + f, doc => {
        if (!Object.keys(doc).length) D.alumnos(g).forEach(a => { doc[a.id] = 'A'; });
        if (k) doc[aid + '|' + k] = st;
        else { Object.keys(doc).forEach(x => { if (x.indexOf(aid + '|') === 0) delete doc[x]; }); doc[aid] = st; }
      }, {});
    },
    // v1.29.1: eventos en asueto (desfile, ceremonia…): se pasa lista ese día; si «no cuenta para asistencia», la lista solo sirve para dar puntos
    eventos(g) { return (g && S.get('eventos:' + g.id)) || {}; },
    evento(g, f) { return C.eventos(g)[f] || null; },
    fechasEvento(g) { return Object.keys(C.eventos(g)).sort(); },
    fechasRegistradas(g, p) { const pre = 'asis:' + g.id + ':', ev = C.eventos(g); return S.keys(pre).map(k => k.slice(pre.length)).filter(f => f >= p.inicio && f <= p.fin && !(ev[f] && ev[f].asis === false)).sort(); },
    fechasLista(g, p) { const set = {}; C.clases(g, p).forEach(c => { set[c.fecha] = 1; }); C.fechasRegistradas(g, p).forEach(f => { set[f] = 1; }); return Object.keys(set).sort(); },
    cuenta(st) { const c = D.cfg(); return st === 'A' || (st === 'R' && c.retardoCuenta) || (st === 'J' && c.justCuenta); },
    asis(g, p, aid) {
      const r = { ses: 0, a: 0, f: 0, ret: 0, j: 0, hs: 0, ha: 0, hf: 0, racha: 0, pct: null, fechasF: [] };
      C.fechasRegistradas(g, p).forEach(f => {
        const doc = S.get('asis:' + g.id + ':' + f) || {}; let falto = false;
        C.clasesCuenta(g, f).forEach(k => {
          const st = C.marca(doc, aid, k); r.ses++; r.hs++; if (st === 'R') r.ret++; if (st === 'J') r.j++;
          if (C.cuenta(st)) { r.a++; r.ha++; r.racha = 0; } else { r.f++; r.hf++; r.racha++; falto = true; }
        });
        if (falto) r.fechasF.push(f);
      });
      if (r.ses) r.pct = r.a / r.ses * 100;
      return r;
    },
    partRegistrada(g, p) { const pre = 'part:' + g.id + ':'; return S.keys(pre).some(k => { const f = k.slice(pre.length); return f >= p.inicio && f <= p.fin; }) || C.acts(g, p.id).some(a => a.extra && Object.keys(a.extra).length); },
    // participaciones del parcial: las del pase de lista + los puntos extra (⭐) de las actividades
    part(g, p, aid) {
      const pre = 'part:' + g.id + ':'; let n = 0;
      S.keys(pre).forEach(k => { const f = k.slice(pre.length); if (f < p.inicio || f > p.fin) return; n += Number((S.get(k) || {})[aid] || 0); });
      C.acts(g, p.id).forEach(a => { n += Number((a.extra || {})[aid] || 0); });
      return n;
    },
    partExtra(g, p, aid) { return C.acts(g, p.id).reduce((s, a) => s + Number((a.extra || {})[aid] || 0), 0); },
    // el alumno que más participa en el parcial (para la participación relativa)
    partMax(g, p) {
      const k = g.id + '|' + p.id; if (partCache[k] != null) return partCache[k];
      return (partCache[k] = D.alumnos(g).reduce((m, a) => Math.max(m, C.part(g, p, a.id)), 0));
    },
    // participación en base 100: relativa al que más participa (por omisión) o contra una meta fija
    partPct(g, p, np) {
      const c = D.cfg(); if (!C.partRegistrada(g, p)) return null;
      if (c.partModo === 'meta') return Math.min(100, np / (Number(c.metaPart) || 10) * 100);
      const mx = C.partMax(g, p); return mx > 0 ? Math.min(100, np / mx * 100) : null;
    },
    acts(g, pid) {
      return S.list('act:' + g.id + ':').filter(a => a.parcial === pid)
        .sort((a, b) => String(a.fecha || '9999').localeCompare(String(b.fecha || '9999')) || String(a.nombre).localeCompare(String(b.nombre)));
    },
    // puntos máximos de una actividad (ej. examen de 94 puntos); 100 si no se indica
    maxPts(a) { const m = Number(a && a.max); return m > 0 ? m : 100; },
    // v1.24: una actividad creada sola desde el guion no cuenta mientras no tenga ninguna calificación
    sinCal(a) { return !!(a && a.auto) && !Object.keys(a.notas || {}).some(k => a.notas[k] !== '' && a.notas[k] != null); },
    // calificación de una actividad convertida a base 100 (null si no tiene)
    // (opciones en Ajustes: E.TARDE_OPC) lo entregado tarde vale «sobre 75» (o lo que elijas): la calificación se multiplica por el valor que tenía lo tardío al marcarlo
    tardeVale() { const v = Number(D.cfg().tardeValor); return v > 0 && v <= 1 ? v : 0.75; },
    tardeF(a, aid) { const t = a && a.tarde && a.tarde[aid]; if (!t) return 1; const f = Number(t); return f > 0 && f <= 1 ? f : C.tardeVale(); },
    nota(a, aid) { const v = a && a.notas && a.notas[aid]; if (v === '' || v == null || isNaN(Number(v))) return null; return Math.max(0, Math.min(100, Number(v) / C.maxPts(a) * 100 * C.tardeF(a, aid))); },
    actStats(a, al) {
      let cap = 0, s = 0; al.forEach(x => { const v = C.nota(a, x.id); if (v != null) { cap++; s += v; } });
      return { capturadas: cap, faltan: al.length - cap, prom: cap ? s / cap : null };
    },
    // v1.30.0: porcentajes del parcial. Si el parcial tiene los suyos (Ajustes → Calificación) se usan esos; si no, los de siempre.
    // «proyecto» es un rubro propio solo donde pesa más de 0; donde no, sus actividades cuentan dentro de «trabajos» (como antes).
    // el 3er parcial de cada semestre usa «tercero» si no tiene los suyos
    esTercero(pid) { const ps = D.parciales(); return ps.length >= 3 && ps.findIndex(p => p.id === pid) === 2; },
    pondDe(pid) { const pp = D.cfg().pondP || {}; return pp[pid] && pp[pid].activo !== false ? pp[pid] : (pp[pid] && pp[pid].activo === false) ? null : (C.esTercero(pid) && pp.tercero && pp.tercero.activo !== false ? pp.tercero : null); },
    pond(pid) { const c = D.cfg(), o = C.pondDe(pid); const w = Object.assign({ proyecto: 0 }, o || c.pond); C.KEYS.forEach(k => { w[k] = Number(w[k] || 0); }); return w; },
    propio(pid) { return !!C.pondDe(pid); },
    separa(pid) { return C.pond(pid).proyecto > 0; },
    enCat(a, cat, pid) { return a.categoria === cat || (cat === 'trabajos' && a.categoria === 'proyecto' && !C.separa(pid)); },
    esTrab(a) { return a && (a.categoria === 'trabajos' || a.categoria === 'proyecto'); },
    catLbl(cat, pid) { return cat === 'proyecto' ? 'Proyecto' : cat === 'trabajos' ? (pid && C.separa(pid) ? 'Tareas y ejercicios' : 'Libreta, proyecto y bitácora') : cat === 'examen' ? 'Examen' : cat === 'asistencia' ? 'Asistencia' : cat === 'participacion' ? 'Participación' : cat === 'diagnostico' ? 'Diagnóstico' : cat; },
    pondTxt(pid) { const w = C.pond(pid); return C.KEYS.filter(k => w[k] > 0).map(k => C.catLbl(k, pid) + ' ' + w[k] + ' %').join(' · '); },
    promCat(g, pid, cat, aid) {
      const c = D.cfg(); const as = C.acts(g, pid).filter(a => C.enCat(a, cat, pid) && a.cuenta !== false && !C.sinCal(a));
      if (!as.length) return null; let sw = 0, s = 0;
      const hoy = u.today();
      as.forEach(a => {
        const w = Number(a.peso || 1); let v = C.nota(a, aid);
        // vacío = 0 solo si ya pasó la fecha de entrega; si no, aún no cuenta
        if (v == null) { if (!c.vaciasCero || !a.fecha || a.fecha >= hoy) return; v = 0; }
        s += v * w; sw += w;
      });
      return sw ? s / sw : null;
    },
    cal(g, pid, aid) {
      const c = D.cfg(); const p = C.parcial(pid); const man = D.manual(g, pid);
      if (man.activo) {
        const r = (man.alumnos || {})[aid] || {};
        return { manual: true, final: (r.cal === '' || r.cal == null) ? null : C.of100(Number(r.cal)), asis: r.asis, fal: r.fal, enCurso: false, comp: {} };
      }
      const comp = { examen: C.promCat(g, pid, 'examen', aid), proyecto: C.separa(pid) ? C.promCat(g, pid, 'proyecto', aid) : null, trabajos: C.promCat(g, pid, 'trabajos', aid) };
      const as = C.asis(g, p, aid); comp.asistencia = as.pct;
      const np = C.part(g, p, aid); comp.participacion = C.partPct(g, p, np);
      // v1.32.0: bonos de eventos (p. ej. la Expo): completar participación o puntos extra, solo si el docente lo decide
      const bono = (C.bonos || []).reduce((acc, f) => { try { const r = f(g, pid, aid); if (r) { acc.extra += Number(r.extra || 0); acc.part = acc.part || !!r.part; acc.t.push(r.t); } } catch (e) { } return acc; }, { extra: 0, part: false, t: [] });
      if (bono.part) comp.participacion = 100;
      let sw = 0, s = 0; const falta = [];
      const pw = C.pond(pid); C.KEYS.forEach(k => { const w = pw[k]; if (!w) return; if (comp[k] == null) { falta.push(k); return; } s += comp[k] * w; sw += w; });
      // v1.29.0: calificación oficial: base 10, entera (7.5 → 8) y mínima 5; se guarda ×10 para que los umbrales (60, 80) sigan igual
      const bruta = sw ? Math.min(100, s / sw + (bono.extra ? bono.extra * 10 : 0)) : null, final = C.of100(bruta);
      return { manual: false, comp: comp, bruta: bruta, final: final, bono: bono.t.length ? bono : null, enCurso: falta.length > 0, falta: falta, np: np, as: as };
    },
    // v1.31.0: la final del semestre sale de las calificaciones oficiales de cada parcial (5 a 10): con 3 parciales se aprueba
    // juntando al menos 3 × el mínimo (21 con mínimo 7); la final es su promedio, sin decimales y con el mismo redondeo
    finalSem(g, aid) {
      const v = D.parciales().map(p => C.cal(g, p.id, aid).final), ok = v.filter(x => x != null), of = ok.map(x => C.oficial(x));
      const suma = of.reduce((a, b) => a + b, 0), meta = C.min10() * v.length;
      return { parciales: v, final: ok.length ? C.of100(suma / of.length * 10) : null, completo: ok.length === v.length, suma: suma, meta: meta, faltan: Math.max(0, meta - suma), aprobado: ok.length === v.length ? suma >= meta : null };
    },
    bonos: [],
    min10() { return Math.round((Number(D.cfg().minAprob) || 70) / 10); },
    abajo() { return D.cfg().redondeo !== 'normal'; },
    // v1.29.0: calificación de 5 a 10, sin decimales, nunca 0. v1.31.0: hacia abajo por omisión (6.9 → 6); en Ajustes puede ser normal (7.5 → 8)
    // v1.53.0: como el sistema de control escolar, de 5.5 a 5.9 nunca sube a 6 (aunque el redondeo sea normal)
    oficial(v) { if (v == null || v === '' || isNaN(Number(v))) return null; const x = Number(v) / 10; return Math.max(5, Math.min(10, C.abajo() || x < 6 ? Math.floor(x + 1e-9) : u.round(x, 0))); },
    of100(v) { const o = C.oficial(v); return o == null ? null : o * 10; },
    c10(v) { const o = C.oficial(v); return o == null ? '—' : String(o); },
    escala(v) { return C.oficial(v); },
    // quiénes van en el acta: los activos y las bajas que siguen en la lista oficial (las que quitó una lista nueva llevan número 900+)
    actaAlumnos(g) { return D.alumnos(g, true).filter(a => a.activo !== false || Number(a.num) < 900); },
    // ¿la baja aplica en este parcial? Sin fecha de baja: en todos. Con fecha: en los parciales que todavía no se subían
    // a la plataforma cuando lo diste de baja (fecha de captura en o después de la baja)
    bajaEn(a, p) { return !!a && a.activo === false && (!a.bajaF || (p.captura || p.fin) >= a.bajaF); },
    actaFila(g, aid) {
      const al = D.alumno ? D.alumno(g, aid) : null, row = [], hoy = u.today(); let suma = 0, n = 0;
      D.parciales().forEach(p => {
        // alumno dado de baja («no viene»): asistencia 2 y calificación 5, como pide control escolar
        if (C.bajaEn(al, p) && p.inicio <= hoy) { const d = C.fechasLista ? C.fechasLista(g, p).length : 0; row.push(5, 2, Math.max(0, d - 2)); suma += 5; n++; return; }
        const k = C.cal(g, p.id, aid); let as = '', fa = '';
        if (k.manual) { as = k.asis == null ? '' : k.asis; fa = k.fal == null ? '' : k.fal; }
        else { const a = C.asis(g, p, aid); if (a.ses) { as = a.a; fa = a.f; } }
        const o = C.oficial(k.final); if (o != null) { suma += o; n++; }
        row.push(o == null ? '' : o, as, fa);
      });
      row.push(n ? Math.max(5, C.abajo() || suma / n < 6 ? Math.floor(suma / n + 1e-9) : u.round(suma / n, 0)) : '');
      return row;
    },
    riesgos(g, p) {
      const c = D.cfg(); const out = []; if (!g || !p) return out;
      D.alumnos(g).forEach(a => {
        const as = C.asis(g, p, a.id);
        if (as.racha >= 2) out.push({ id: a.id, nombre: a.nombre, kind: 'bad', txt: as.racha + ' faltas seguidas' });
        else if (as.ses >= 3 && as.pct != null && as.pct < c.minAsis) out.push({ id: a.id, nombre: a.nombre, kind: 'warn', txt: 'Asistencia ' + Math.round(as.pct) + '%' });
        const k = C.cal(g, p.id, a.id);
        if (!k.manual && k.final != null && k.final < c.minAprob && C.acts(g, p.id).length) out.push({ id: a.id, nombre: a.nombre, kind: 'bad', txt: 'Va en ' + C.c10(k.final) + (k.enCurso ? '*' : '') });
      });
      return out;
    },
    avisos(hoy) {
      const out = []; const ps = D.parciales(); const g = D.grupoActual();
      ps.forEach(p => {
        const dc = u.diffDays(hoy, p.captura);
        if (dc >= 0 && dc <= 7) out.push({ key: 'cap-' + p.id, nivel: dc <= 2 ? 'bad' : 'warn', txt: (dc === 0 ? 'Hoy' : 'En ' + dc + (dc === 1 ? ' día' : ' días')) + ' capturas calificaciones del ' + p.nombre + ' (' + u.fCorta(p.captura) + ').' });
        const df = u.diffDays(hoy, p.fin);
        if (df >= 0 && df <= 5) out.push({ key: 'fin-' + p.id, nivel: 'warn', txt: 'El ' + p.nombre + ' cierra el ' + u.fLarga(p.fin) + ': aplica examen y cierra proyecto y bitácora.' });
        const di = u.diffDays(hoy, p.inicio);
        if (g && di > 0 && di <= 7 && !D.planes(g.id).some(pl => pl.parcial === p.id)) out.push({ key: 'plan-' + p.id, nivel: 'info', txt: 'El ' + p.nombre + ' inicia en ' + di + ' días y aún no tiene planeación.' });
      });
      const man = u.addDays(hoy, 1); if (C.esAsueto(man)) out.push({ key: 'asu-' + man, nivel: 'info', txt: 'Mañana es asueto: no hay clases.' });
      return out;
    }
  };

  /* ---------------- planeaciones ---------------- */
  const ORD = { P1: '1er', P2: '2do', P3: '3er' };
  // elementos transversales que el programa marca con X en los renglones del submódulo (los más frecuentes de cada grupo)
  const transvDe = sm => {
    const cols = E.TX_COLS || [], cnt = cols.map(() => 0); let n = 0;
    (sm.ac || []).forEach(a => (a.tx || []).forEach(r => { n++; r.forEach(i => { cnt[i]++; }); }));
    if (!n) return { fund: ['Pensamiento Matemático'], amp: [], hvyt: ['Colaboración y trabajo en equipo', 'Resolución de problemas'], cocends: [] };
    const elige = (a, b, min, max) => { const ids = []; for (let i = a; i <= b; i++) if (cnt[i]) ids.push(i); ids.sort((x, y) => cnt[y] - cnt[x]); const fuertes = ids.filter(i => cnt[i] >= n * 0.4); return (fuertes.length >= min ? fuertes : ids.slice(0, min)).slice(0, max).map(i => cols[i]); };
    return { fund: elige(0, 7, 2, 4), amp: elige(8, 10, 0, 2), hvyt: elige(11, 22, 2, 4), cocends: elige(23, 26, 0, 2) };
  };
  const TEC = { Encuadre: 'Encuadre y evaluación diagnóstica', 'Teoría': 'Exposición dialogada con proyector', 'Práctica': 'Práctica guiada y supervisada', 'Cómputo': 'Práctica en simulador (centro de cómputo)', Taller: 'Práctica en taller', Proyecto: 'Aprendizaje basado en proyectos', 'Evaluación': 'Evaluación y retroalimentación', 'Formación': 'Formación socioemocional (HVyT)' };
  // apertura, desarrollo y cierre a partir de las clases que caen en el parcial
  const secDe = (g, pid, h) => {
    let pl = null; try { pl = E.clases && E.clases.tiene(g, pid) ? E.clases.plan(g, pid) : null; } catch (e) { pl = null; }
    if (!pl) return null;
    const out = { a: { h: 0, f: [], it: [] }, d: { h: 0, f: [], it: [] }, c: { h: 0, f: [], it: [] } };
    pl.bloques.forEach(b => { if (b.perdida) return; b.parts.forEach(pt => { const x = out[pt.it.m]; x.h += pt.h; x.f.push(b.fecha); if (x.it.indexOf(pt.it) < 0 && !x.it.some(y => y.id === pt.it.id)) x.it.push(pt.it); }); });
    const tot = out.a.h + out.d.h + out.c.h; if (!tot) return null;
    const ap = Math.max(1, Math.round(out.a.h / tot * h)), ci = Math.max(1, Math.round(out.c.h / tot * h));
    const per = x => { const fs = x.f.slice().sort(); return fs.length ? u.fFecha(fs[0]) + (fs[fs.length - 1] !== fs[0] ? ' al ' + u.fFecha(fs[fs.length - 1]) : '') : ''; };
    const m = (x, horas) => ({ periodo: per(x), horas: horas, desc: x.it.map(i => i.t).join('; ') + '.', tecnicas: Array.from(new Set(x.it.map(i => TEC[i.tipo]).filter(Boolean))), evidencias: Array.from(new Set(x.it.map(i => i.ev).filter(Boolean))).slice(0, 6) });
    return { a: m(out.a, ap), d: m(out.d, Math.max(0, h - ap - ci)), c: m(out.c, ci) };
  };
  E.planes = {
    nueva(g, pid) {
      const p = C.parcial(pid); const sm = D.submodulo(g, pid); const m = E.PROGRAMA.modulos[g.modulo]; const c = D.cfg();
      if (!sm) throw new Error('Configura el submódulo de este parcial en Ajustes → Grupo.');
      const h = C.horas(g, p).disp; const ap = Math.max(1, Math.round(h * 0.1)), ci = Math.max(1, Math.round(h * 0.17)), de = Math.max(0, h - ap - ci);
      const ei = Math.round(h * 0.25), pk = (E.mods && E.mods.pack(g.modulo + '-' + sm.num)) || {}, pp = pk.plan || {}, sq = secDe(g, pid, h);
      const pags = sm.ac.map(a => a.pag).filter(Boolean), pgs = pags.length ? ', pp. ' + Math.min.apply(null, pags) + '-' + (Math.max.apply(null, pags) + 1) : '';
      const mom = (k, def, x) => Object.assign({ periodo: '', horas: def, ei: '', desc: '', tecnicas: [], evidencias: [] }, x || {}, { ei: '' });
      const rec = pk.recursos || (g.modulo === 'II' ? { material: ['FreeCAD 1.x'], equipo: ['Computadoras del plantel con FreeCAD'] } : { material: [], equipo: [] });
      return {
        id: u.uid('plan'), grupoId: g.id, parcial: pid, modulo: g.modulo, sm: sm.num, estado: 'Borrador', origen: 'Generada desde el programa 2024' + (sq ? ' y la secuencia de Clases' : ''),
        ident: { parcialTxt: ORD[pid] || pid, elaboracion: 'Individual', docente: c.docente, fechas: u.fFecha(p.inicio) + ' al ' + u.fFecha(p.fin), grupoTxt: g.grupo, horasMD: h, horasEI: ei, horasTot: h + ei },
        resModulo: m.resultados.slice(), resSM: (m.resultados[Number(sm.num)] || sm.nombre) + '.',
        proceso: sm.ac.map(a => a.titulo), desarrollo: [].concat.apply([], sm.ac.map(a => a.desarrollo || [])),
        transv: transvDe(sm),
        paec: pp.paec || '', paecEvid: pp.paecEvid || '', uac: [{}, {}, {}],
        estrategia: { diag: pp.diag || 'Cuestionario diagnóstico', form: pp.form || 'Supervisión y retroalimentación durante las prácticas', sum: pp.sum || 'Evaluación práctica del producto final y defensa' },
        practicas: pp.practicas ? pp.practicas.slice() : ['Demostrativa: ', 'Guiada: ', 'Supervisada: ', 'Autónoma: '],
        secuencia: {
          apertura: Object.assign(mom('a', ap, sq && sq.a), { eval: { H: true }, instr: { GO: true, Exa: true }, otro: '', pond: 10 }),
          desarrollo: Object.assign(mom('d', de, sq && sq.d), { eval: { C: true, H: true }, instr: { LC: true }, otro: '', pond: 40 }),
          cierre: Object.assign(mom('c', ci, sq && sq.c), { eval: { A: true, H: true }, instr: { R: true, Exa: true }, otro: '', pond: 50 })
        },
        recursos: { material: (rec.material || []).slice(), equipo: (rec.equipo || []).slice(), fuentes: [E.FUENTE_PROGRAMA + ', Módulo ' + g.modulo + pgs + '.'].concat(m.fuentes || []) },
        valida: { elaboro: c.docente, reviso: '', avalo: '' }, notas: ''
      };
    },
    ajustarHoras(pl) {
      const g = D.grupo(pl.grupoId) || D.grupoActual(); const p = C.parcial(pl.parcial); if (!g || !p) return pl;
      const disp = C.horas(g, p).disp; const s = pl.secuencia || {}; const ks = ['apertura', 'desarrollo', 'cierre'];
      const tot = ks.reduce((a, k) => a + Number((s[k] || {}).horas || 0), 0) || 1;
      let acc = 0; ks.forEach(k => { s[k] = s[k] || {}; if (k !== 'desarrollo') { s[k].horas = Math.max(1, Math.round(Number(s[k].horas || 0) / tot * disp)); acc += s[k].horas; } });
      s.desarrollo.horas = Math.max(0, disp - acc);
      const ei = Math.round(disp * 0.25);
      pl.ident = Object.assign({}, pl.ident, { horasMD: disp, horasEI: ei, horasTot: disp + ei });
      return pl;
    },
    validar(pl) {
      const out = []; const g = D.grupo(pl.grupoId); const p = C.parcial(pl.parcial); const m = E.PROGRAMA.modulos[pl.modulo]; const sm = m && m.sub[pl.sm];
      if (!sm) { out.push({ n: 'bad', t: 'El submódulo no existe en el programa.' }); return out; }
      out.push({ n: 'ok', t: 'Módulo ' + pl.modulo + ' "' + m.nombre + '" y Submódulo ' + pl.sm + ' "' + sm.nombre + '" según el programa 2024 (p. ' + m.pag + ').' });
      const s = pl.secuencia || {}; const ks = ['apertura', 'desarrollo', 'cierre'];
      const pond = ks.reduce((a, k) => a + Number((s[k] || {}).pond || 0), 0);
      out.push(pond === 100 ? { n: 'ok', t: 'Las ponderaciones suman 100 %.' } : { n: 'bad', t: 'Las ponderaciones suman ' + pond + ' % (deben sumar 100 %).' });
      const hs = ks.reduce((a, k) => a + Number((s[k] || {}).horas || 0), 0); const md = Number((pl.ident || {}).horasMD || 0);
      if (hs !== md) out.push({ n: 'warn', t: 'Los momentos suman ' + hs + ' h y la identificación dice ' + md + ' h de mediación docente.' });
      if (g && p) {
        const h = C.horas(g, p);
        if (hs > h.disp) out.push({ n: 'bad', t: 'Planeaste ' + hs + ' h, pero tu calendario solo tiene ' + h.disp + ' h de clase en el ' + p.nombre + '. Usa "Ajustar horas".' });
        else out.push({ n: 'ok', t: 'Cabe en tu calendario: ' + hs + ' de ' + h.disp + ' h disponibles.' });
        if (sm.horas && h.disp < sm.horas) out.push({ n: 'info', t: 'El programa marca ' + sm.horas + ' h para este submódulo y tu calendario da ' + h.disp + ' h: prioriza las actividades clave.' });
      }
      const proc = u.norm((pl.proceso || []).join(' | '));
      const faltan = sm.ac.filter(a => proc.indexOf(u.norm(a.titulo).slice(0, 30)) < 0);
      out.push(faltan.length ? { n: 'warn', t: 'No aparecen estas actividades clave del programa: ' + faltan.map(a => '"' + a.titulo + '"').join(', ') + '.' } : { n: 'ok', t: 'Incluye las ' + sm.ac.length + ' actividades clave del submódulo.' });
      if (!(pl.desarrollo || []).length) out.push({ n: 'bad', t: '"Desarrollo de la competencia" está vacío.' });
      const tv = pl.transv || {};
      if (!(tv.hvyt || []).length) out.push({ n: 'warn', t: 'Marca al menos una Habilidad para la Vida y el Trabajo.' });
      if (!(tv.fund || []).length) out.push({ n: 'warn', t: 'Marca al menos un recurso del Currículum fundamental.' });
      if (!pl.paec) out.push({ n: 'warn', t: 'Falta el nombre de la evidencia articuladora o PAEC.' });
      if (!(pl.ident || {}).fechas) out.push({ n: 'warn', t: 'Faltan las fechas de inicio y cierre.' });
      out.push({ n: 'info', t: 'Tu calificación real del parcial es ' + C.pondTxt(pl.parcial || (pl.ident || {}).parcial || C.parcialActual().id) + '. La planeación pondera por momento didáctico; si coordinación pide que coincidan, ajústalo aquí.' });
      return out;
    }
  };

  /* ---------------- datos iniciales ---------------- */
  E.seed = function () {
    S.seed('config', {});
    S.seed('parciales', u.clone(E.DEFAULTS.parciales));
    S.seed('grupo:3AMEC', u.clone(E.DEFAULTS.grupo3AMEC));
    S.seed('manual:3AMEC', { P1: { activo: true, alumnos: {} } });
    (E.PLAN_SEEDS || []).forEach(p => S.seed('plan:' + p.id, u.clone(p)));
    S.persist();
  };

  // Repara una importación equivocada: renglones de código pegados como nombres de alumnos.
  E.esNombreRaro = n => /[\[\]{}"]|:\s*\[|^\s*[\],]+\s*$/.test(String(n || ''));
  E.reparar = function () {
    let total = 0;
    // v1.16.1: lo entregado tarde vale 75 % («sobre 75»); antes solo servía para proyectar en «Para aprobar»
    const cf0 = S.get('config'); if (cf0 && !cf0.tardeV1161) S.update('config', c => { c.tardeValor = 0.75; c.tardeV1161 = true; }, {});
    S.keys('grupo:').forEach(k => {
      const g = S.get(k); if (!g || !Array.isArray(g.alumnos)) return;
      const malos = g.alumnos.filter(a => E.esNombreRaro(a.nombre)); if (!malos.length) return;
      total += malos.length;
      S.update(k, gr => {
        gr.alumnos = gr.alumnos.filter(a => !E.esNombreRaro(a.nombre));
        // quienes esa importación dejó como baja vuelven a estar activos con su número original
        gr.alumnos.forEach(a => { if (a.activo === false && Number(a.num) >= 900) { a.activo = true; a.num = Number(a.num) - 900; } });
      });
    });
    if (total) setTimeout(() => u.toast('Reparé tu lista: quité ' + total + ' renglones que no eran alumnos.', 'ok', 7000), 800);
    // v1.4: lugar de cada bloque; este semestre los viernes (4 h) son en el centro de cómputo
    const g3 = S.get('grupo:3AMEC');
    if (g3 && Array.isArray(g3.horario) && g3.horario.length && !g3.horario.some(b => b.lugar)) {
      S.update('grupo:3AMEC', gr => { gr.horario.forEach(b => { b.lugar = Number(b.dia) === 5 ? 'computo' : 'aula'; }); });
    }
    return total;
  };

  /* ---------------- notificaciones del sistema ---------------- */
  E.notify = {
    async pedir() {
      if (!('Notification' in window)) { u.toast('Este navegador no permite notificaciones', 'err'); return; }
      const r = await Notification.requestPermission();
      u.toast(r === 'granted' ? 'Notificaciones activadas' : 'No se activaron las notificaciones', r === 'granted' ? 'ok' : 'err');
      if (r === 'granted') E.notify.check(true);
      if (E.render) E.render();
    },
    check(force) {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const hoy = u.today(); let sent = {}; try { sent = JSON.parse(localStorage.getItem('escuadra.notif') || '{}'); } catch (e) { }
      C.avisos(hoy).forEach(m => {
        const k = m.key + '@' + hoy; if (sent[k] && !force) return; sent[k] = 1;
        const show = () => { try { new Notification('Escuadra', { body: m.txt, icon: 'icon-192.png', tag: m.key }); } catch (e) { } };
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready.then(reg => reg.showNotification('Escuadra', { body: m.txt, icon: 'icon-192.png', tag: m.key })).catch(show);
        } else show();
      });
      localStorage.setItem('escuadra.notif', JSON.stringify(sent));
    }
  };
})();
