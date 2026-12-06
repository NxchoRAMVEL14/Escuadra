/* Escuadra · Ejercicios de diagrama escalera (v1.51.0; v1.52.0: 27 ejercicios de la vida real, con temporizadores y
   contadores CTU/CTD, y elección al azar) para los puntos extra del examen teórico. Cada ejercicio trae su enunciado,
   la lista de entradas y salidas, y la solución, que se dibuja con rieles, contactos NA/NC a la izquierda y la carga a la
   derecha (la misma notación del elevador y de las clases de «Diagrama de escalera»). */
(function () {
  'use strict';
  const E = window.E, esc = E.u.esc;
  const ES = E.escEj = {};
  // solución: renglones { s: [ ['NA'|'NC', nombre] | { p: [[...], [...]] } ], o: [nombre, 'bob'|'ton'|'ctu'|'ctd'|'res', valor] }
  // cat: b = lógica básica, t = temporizador, c = contador
  const PAR = (a, b, c) => ({ p: [a, b, c].filter(Boolean).map(x => [x]) });
  ES.BANCO = [
    // ---------- v1.51.0 ----------
    { id: 'e1', niv: 1, cat: 'b', t: 'Foco con un botón', q: 'Al presionar el botón B1 se enciende el foco L1. Al soltarlo, el foco se apaga.',
      io: [['B1', 'Botón NA'], ['L1', 'Foco']], sol: [{ s: [['NA', 'B1']], o: ['L1'] }] },
    { id: 'e2', niv: 1, cat: 'b', t: 'Seguridad a dos manos (Y)', q: 'La prensa (motor KM1) solo baja si el operador presiona B1 Y B2 al mismo tiempo. Si suelta cualquiera de los dos, se detiene.',
      io: [['B1', 'Botón NA (mano izquierda)'], ['B2', 'Botón NA (mano derecha)'], ['KM1', 'Motor de la prensa']], sol: [{ s: [['NA', 'B1'], ['NA', 'B2']], o: ['KM1'] }] },
    { id: 'e3', niv: 1, cat: 'b', t: 'Timbre de dos puertas (O)', q: 'El timbre H1 suena si presionan el botón B1 (puerta de enfrente) O el botón B2 (puerta de atrás).',
      io: [['B1', 'Botón NA (puerta de enfrente)'], ['B2', 'Botón NA (puerta de atrás)'], ['H1', 'Timbre']], sol: [{ s: [PAR(['NA', 'B1'], ['NA', 'B2'])], o: ['H1'] }] },
    { id: 'e4', niv: 1, cat: 'b', t: 'Paro de emergencia', q: 'La bomba KM1 funciona mientras el interruptor S1 esté activado, pero se detiene si presionan el paro de emergencia PE (que es NC).',
      io: [['PE', 'Paro de emergencia NC'], ['S1', 'Interruptor NA'], ['KM1', 'Bomba']], sol: [{ s: [['NC', 'PE'], ['NA', 'S1']], o: ['KM1'] }] },
    { id: 'e5', niv: 2, cat: 'b', t: 'Arranque y paro con autorretención', q: 'El motor KM1 arranca al presionar ARR y sigue encendido aunque se suelte el botón. Se apaga al presionar PARO.',
      io: [['ARR', 'Botón de arranque NA'], ['PARO', 'Botón de paro NC'], ['KM1', 'Motor (con su contacto auxiliar KM1)']], sol: [{ s: [['NC', 'PARO'], PAR(['NA', 'ARR'], ['NA', 'KM1'])], o: ['KM1'] }] },
    { id: 'e6', niv: 2, cat: 'b', t: 'Focos piloto verde y rojo', q: 'Con el interruptor S1 activado funciona el motor KM1 y se enciende el foco verde LV. Con S1 desactivado, el motor se apaga y se enciende el foco rojo LR. Usa contactos del motor KM1 para los focos.',
      io: [['S1', 'Interruptor NA'], ['KM1', 'Motor'], ['LV', 'Foco verde'], ['LR', 'Foco rojo']], sol: [{ s: [['NA', 'S1']], o: ['KM1'] }, { s: [['NA', 'KM1']], o: ['LV'] }, { s: [['NC', 'KM1']], o: ['LR'] }] },
    { id: 'e7', niv: 2, cat: 't', t: 'Temporizador a la conexión', q: 'Al activar el interruptor S1, el foco L1 se enciende 5 segundos después. Al desactivar S1, el foco se apaga.',
      io: [['S1', 'Interruptor NA'], ['T1', 'Temporizador TON de 5 s'], ['L1', 'Foco']], sol: [{ s: [['NA', 'S1']], o: ['T1', 'ton', '5 s'] }, { s: [['NA', 'T1']], o: ['L1'] }] },
    { id: 'e8', niv: 3, cat: 'b', t: 'Bomba hidráulica con sensor', q: 'La bomba hidráulica KM1 arranca con ARR y se queda encendida. Se apaga si presionan PARO o si el sensor de presión S1 (NC) detecta presión alta.',
      io: [['ARR', 'Botón de arranque NA'], ['PARO', 'Botón de paro NC'], ['S1', 'Sensor de presión NC'], ['KM1', 'Bomba (con su contacto auxiliar KM1)']], sol: [{ s: [['NC', 'PARO'], ['NC', 'S1'], PAR(['NA', 'ARR'], ['NA', 'KM1'])], o: ['KM1'] }] },
    // ---------- v1.52.0: la vida real ----------
    { id: 'e9', niv: 1, cat: 'b', t: 'La luz del refrigerador', q: 'La luz L1 del refrigerador se enciende cuando abren la puerta y se apaga al cerrarla. Ojo: el sensor S1 se activa cuando la puerta está CERRADA. ¿Lo pones NA o NC?',
      io: [['S1', 'Sensor de puerta (se activa con la puerta cerrada)'], ['L1', 'Luz del refrigerador']], sol: [{ s: [['NC', 'S1']], o: ['L1'] }] },
    { id: 'e10', niv: 1, cat: 'b', t: 'Extractor del baño', q: 'El extractor KM1 del baño se enciende con el apagador S1 O de forma automática cuando el sensor de humedad SH detecta vapor de la regadera.',
      io: [['S1', 'Apagador NA'], ['SH', 'Sensor de humedad NA'], ['KM1', 'Extractor']], sol: [{ s: [PAR(['NA', 'S1'], ['NA', 'SH'])], o: ['KM1'] }] },
    { id: 'e18', niv: 1, cat: 'b', t: 'Luz de la cochera', q: 'La luz L1 de la cochera se enciende solo si es de noche (sensor de luz SN) Y el sensor de movimiento SM detecta a alguien.',
      io: [['SN', 'Sensor de noche NA'], ['SM', 'Sensor de movimiento NA'], ['L1', 'Luz de la cochera']], sol: [{ s: [['NA', 'SN'], ['NA', 'SM']], o: ['L1'] }] },
    { id: 'e20', niv: 1, cat: 'b', t: 'Riego del jardín', q: 'La bomba de riego KM1 se enciende con el interruptor S1, pero no debe regar si está lloviendo: el sensor de lluvia SLL se activa cuando llueve.',
      io: [['S1', 'Interruptor NA'], ['SLL', 'Sensor de lluvia (se activa con lluvia)'], ['KM1', 'Bomba de riego']], sol: [{ s: [['NA', 'S1'], ['NC', 'SLL']], o: ['KM1'] }] },
    { id: 'e11', niv: 2, cat: 'b', t: 'Cafetera', q: 'La resistencia R1 de la cafetera calienta solo si el interruptor S1 está encendido, el sensor SA detecta agua en el depósito y el termostato TE todavía no llega a 95 °C (TE se activa al llegar a 95 °C).',
      io: [['S1', 'Interruptor NA'], ['SA', 'Sensor de agua NA'], ['TE', 'Termostato (se activa a 95 °C)'], ['R1', 'Resistencia']], sol: [{ s: [['NA', 'S1'], ['NA', 'SA'], ['NC', 'TE']], o: ['R1'] }] },
    { id: 'e12', niv: 2, cat: 'b', t: 'Lavadora con tapa', q: 'El motor KM1 de la lavadora arranca con ARR y sigue funcionando al soltar el botón. Se detiene con PARO o si abren la tapa (el sensor S1 está activado mientras la tapa está cerrada).',
      io: [['ARR', 'Botón de arranque NA'], ['PARO', 'Botón de paro NC'], ['S1', 'Sensor de tapa (activado con tapa cerrada)'], ['KM1', 'Motor (con su contacto KM1)']], sol: [{ s: [['NA', 'S1'], ['NC', 'PARO'], PAR(['NA', 'ARR'], ['NA', 'KM1'])], o: ['KM1'] }] },
    { id: 'e13', niv: 2, cat: 'b', t: 'Portón eléctrico', q: 'Al presionar B1, el motor KM1 abre el portón y sigue aunque se suelte el botón. Se detiene solo al llegar al final de carrera FC1, o con el botón PARO.',
      io: [['B1', 'Botón abrir NA'], ['PARO', 'Botón de paro NC'], ['FC1', 'Final de carrera (portón abierto)'], ['KM1', 'Motor (con su contacto KM1)']], sol: [{ s: [['NC', 'PARO'], ['NC', 'FC1'], PAR(['NA', 'B1'], ['NA', 'KM1'])], o: ['KM1'] }] },
    { id: 'e15', niv: 2, cat: 'b', t: 'Alarma de la casa', q: 'Con la alarma armada (interruptor S1), la sirena H1 suena si se abre la puerta (SP) O la ventana (SV), y sigue sonando aunque las cierren. Solo se calla al desarmar S1.',
      io: [['S1', 'Interruptor de armado NA'], ['SP', 'Sensor de puerta NA'], ['SV', 'Sensor de ventana NA'], ['H1', 'Sirena (con su contacto H1)']], sol: [{ s: [['NA', 'S1'], PAR(['NA', 'SP'], ['NA', 'SV'], ['NA', 'H1'])], o: ['H1'] }] },
    { id: 'e14', niv: 3, cat: 'b', t: 'Bomba de la cisterna al tinaco', q: 'La bomba KM1 sube agua de la cisterna al tinaco. Arranca cuando el tinaco está bajo (SB) y sigue hasta que se llena (SA). Si la cisterna se queda sin agua (SC deja de detectar), no debe trabajar.',
      io: [['SB', 'Nivel bajo del tinaco (se activa si está bajo)'], ['SA', 'Nivel alto del tinaco (se activa lleno)'], ['SC', 'Sensor de agua en la cisterna NA'], ['KM1', 'Bomba (con su contacto KM1)']], sol: [{ s: [['NA', 'SC'], ['NC', 'SA'], PAR(['NA', 'SB'], ['NA', 'KM1'])], o: ['KM1'] }] },
    { id: 'e16', niv: 3, cat: 'b', t: 'Robot que tiende la cama', q: 'Al presionar ARR: el motor M1 estira la sábana hasta tocar FC1; cuando FC1 se activa, M2 pone la cobija hasta tocar FC2; cuando FC2 se activa, M3 acomoda la almohada hasta tocar FC3. Los finales de carrera se quedan activados al llegar.',
      io: [['ARR', 'Botón de arranque NA'], ['FC1, FC2, FC3', 'Finales de carrera de cada paso'], ['M1', 'Motor de la sábana (con su contacto M1)'], ['M2', 'Motor de la cobija'], ['M3', 'Motor de la almohada']],
      sol: [{ s: [['NC', 'FC1'], PAR(['NA', 'ARR'], ['NA', 'M1'])], o: ['M1'] }, { s: [['NA', 'FC1'], ['NC', 'FC2']], o: ['M2'] }, { s: [['NA', 'FC2'], ['NC', 'FC3']], o: ['M3'] }] },
    { id: 'e21', niv: 3, cat: 'b', t: 'Persiana que sube y baja', q: 'Con BS la persiana sube (KM1) y con BB baja (KM2); cada motor sigue al soltar el botón. Sube hasta FCA (arriba) y baja hasta FCB (abajo). Nunca deben funcionar los dos a la vez y PARO detiene todo.',
      io: [['BS', 'Botón subir NA'], ['BB', 'Botón bajar NA'], ['PARO', 'Botón de paro NC'], ['FCA', 'Final de carrera arriba'], ['FCB', 'Final de carrera abajo'], ['KM1', 'Motor sube (contactos KM1)'], ['KM2', 'Motor baja (contactos KM2)']],
      sol: [{ s: [['NC', 'PARO'], ['NC', 'FCA'], ['NC', 'KM2'], PAR(['NA', 'BS'], ['NA', 'KM1'])], o: ['KM1'] }, { s: [['NC', 'PARO'], ['NC', 'FCB'], ['NC', 'KM1'], PAR(['NA', 'BB'], ['NA', 'KM2'])], o: ['KM2'] }] },
    { id: 'e17', niv: 3, cat: 't', t: 'Semáforo peatonal', q: 'El foco rojo peatonal LR está encendido. Cuando alguien presiona B1, se apaga el rojo y se enciende el verde LV durante 10 segundos; después regresa el rojo.',
      io: [['B1', 'Botón del peatón NA'], ['CR1', 'Relevador de memoria'], ['T1', 'Temporizador TON de 10 s'], ['LV', 'Foco verde peatonal'], ['LR', 'Foco rojo peatonal']],
      sol: [{ s: [['NC', 'T1'], PAR(['NA', 'B1'], ['NA', 'CR1'])], o: ['CR1'] }, { s: [['NA', 'CR1']], o: ['T1', 'ton', '10 s'] }, { s: [['NA', 'CR1']], o: ['LV'] }, { s: [['NC', 'CR1']], o: ['LR'] }] },
    { id: 'e19', niv: 3, cat: 't', t: 'Horno de microondas', q: 'Al presionar INICIO con la puerta cerrada (SP activado), el magnetrón KM1 funciona 30 segundos y se apaga solo. Si abren la puerta, se apaga de inmediato.',
      io: [['INICIO', 'Botón NA'], ['SP', 'Sensor de puerta (activado con puerta cerrada)'], ['T1', 'Temporizador TON de 30 s'], ['KM1', 'Magnetrón (con su contacto KM1)']],
      sol: [{ s: [['NA', 'SP'], ['NC', 'T1'], PAR(['NA', 'INICIO'], ['NA', 'KM1'])], o: ['KM1'] }, { s: [['NA', 'KM1']], o: ['T1', 'ton', '30 s'] }] },
    // ---------- v1.52.0: contadores ----------
    { id: 'c1', niv: 2, cat: 'c', t: 'Caja de 6 botellas', q: 'El sensor S1 da un pulso por cada botella que entra a la caja. Al llegar a 6 se enciende el foco L1 de «caja llena». El botón RST reinicia la cuenta para la siguiente caja.',
      io: [['S1', 'Sensor de botellas NA'], ['RST', 'Botón de reinicio NA'], ['C1', 'Contador CTU de 6 (su contacto se activa al llegar a 6)'], ['L1', 'Foco «caja llena»']],
      sol: [{ s: [['NA', 'S1']], o: ['C1', 'ctu', '6'] }, { s: [['NA', 'C1']], o: ['L1'] }, { s: [['NA', 'RST']], o: ['C1', 'res'] }] },
    { id: 'c4', niv: 2, cat: 'c', t: 'Máquina de dulces', q: 'La máquina entrega un dulce después de 3 monedas. El sensor S1 cuenta las monedas; al llegar a 3, el motor KM1 gira para soltar el dulce. Cuando el dulce cae, el sensor S2 reinicia la cuenta (y el motor se detiene).',
      io: [['S1', 'Sensor de monedas NA'], ['S2', 'Sensor de dulce entregado NA'], ['C1', 'Contador CTU de 3'], ['KM1', 'Motor que entrega']],
      sol: [{ s: [['NA', 'S1']], o: ['C1', 'ctu', '3'] }, { s: [['NA', 'C1']], o: ['KM1'] }, { s: [['NA', 'S2']], o: ['C1', 'res'] }] },
    { id: 'c5', niv: 3, cat: 'c', t: 'Banda que cuenta 12 piezas', q: 'La banda KM1 arranca con ARR y sigue al soltar el botón. El sensor S1 cuenta las piezas que pasan y la banda se detiene sola al contar 12 (o con PARO). RST reinicia la cuenta.',
      io: [['ARR', 'Botón de arranque NA'], ['PARO', 'Botón de paro NC'], ['S1', 'Sensor de piezas NA'], ['RST', 'Botón de reinicio NA'], ['C1', 'Contador CTU de 12'], ['KM1', 'Motor de la banda (contacto KM1)']],
      sol: [{ s: [['NC', 'PARO'], ['NC', 'C1'], PAR(['NA', 'ARR'], ['NA', 'KM1'])], o: ['KM1'] }, { s: [['NA', 'S1']], o: ['C1', 'ctu', '12'] }, { s: [['NA', 'RST']], o: ['C1', 'res'] }] },
    { id: 'c6', niv: 3, cat: 'c', t: 'Gancho de la grúa: 5 vueltas (CTD)', q: 'Al presionar BAJAR, el motor KM1 baja el gancho y sigue al soltar el botón. El sensor S1 da un pulso por vuelta del tambor. El contador C1 empieza en 5 y baja 1 por vuelta; su contacto se activa al llegar a 0 y el motor se detiene. RST vuelve a cargar 5.',
      io: [['BAJAR', 'Botón NA'], ['PARO', 'Botón de paro NC'], ['S1', 'Sensor de vueltas NA'], ['RST', 'Botón de recarga NA'], ['C1', 'Contador CTD de 5 (se activa en 0)'], ['KM1', 'Motor del malacate (contacto KM1)']],
      sol: [{ s: [['NC', 'PARO'], ['NC', 'C1'], PAR(['NA', 'BAJAR'], ['NA', 'KM1'])], o: ['KM1'] }, { s: [['NA', 'S1']], o: ['C1', 'ctd', '5'] }, { s: [['NA', 'RST']], o: ['C1', 'res'] }] },
    { id: 'c3', niv: 3, cat: 'c', t: 'Torniquete del estadio (CTD)', q: 'Hay 50 boletos. El contador C1 empieza en 50 y baja 1 cada vez que pasa una persona (S1); su contacto se activa al llegar a 0. Mientras haya lugar, el torniquete está liberado (KM1); al acabarse, se bloquea y se enciende el foco rojo LR. RST vuelve a cargar 50.',
      io: [['S1', 'Sensor del torniquete NA'], ['RST', 'Botón de recarga NA'], ['C1', 'Contador CTD de 50 (se activa en 0)'], ['KM1', 'Liberar torniquete'], ['LR', 'Foco «cupo lleno»']],
      sol: [{ s: [['NA', 'S1']], o: ['C1', 'ctd', '50'] }, { s: [['NC', 'C1']], o: ['KM1'] }, { s: [['NA', 'C1']], o: ['LR'] }, { s: [['NA', 'RST']], o: ['C1', 'res'] }] },
    { id: 'c2', niv: 3, cat: 'c', t: 'Estacionamiento de 10 lugares', q: 'El sensor de entrada SE suma 1 (CTU) y el de salida SS resta 1 (CTD) en el MISMO contador C1, con valor de 10. Cuando hay 10 coches se enciende el letrero rojo LR «LLENO»; si hay lugar, el verde LV «HAY LUGAR». RST reinicia.',
      io: [['SE', 'Sensor de entrada NA'], ['SS', 'Sensor de salida NA'], ['RST', 'Botón de reinicio NA'], ['C1', 'Contador de 10 (CTU y CTD); se activa al llegar a 10'], ['LR', 'Letrero «LLENO»'], ['LV', 'Letrero «HAY LUGAR»']],
      sol: [{ s: [['NA', 'SE']], o: ['C1', 'ctu', '10'] }, { s: [['NA', 'SS']], o: ['C1', 'ctd', '10'] }, { s: [['NA', 'C1']], o: ['LR'] }, { s: [['NC', 'C1']], o: ['LV'] }, { s: [['NA', 'RST']], o: ['C1', 'res'] }] }
  ];
  ES.NIV = { 1: 'sencillo', 2: 'intermedio', 3: 'reto' };
  ES.CAT = { b: 'lógica', t: 'temporizador', c: 'contador' };
  ES.get = id => ES.BANCO.find(x => x.id === id);
  // qué tipo de ejercicio va en cada lugar: de lo sencillo al reto, y siempre un contador
  const PLAN = { 2: [e => e.niv <= 2 && e.cat !== 'c', e => e.cat === 'c'], 3: [e => e.niv === 1, e => e.niv === 2 && e.cat !== 'c', e => e.cat === 'c'], 4: [e => e.niv === 1, e => e.niv === 2 && e.cat !== 'c', e => e.niv === 3 && e.cat !== 'c', e => e.cat === 'c'] };
  // al azar con la semilla del examen; primero los que el grupo no ha visto en otros exámenes
  ES.azar = (n, rnd, evitar) => {
    const ev = new Set(evitar || []), out = [], plan = PLAN[n] || PLAN[3], toma = L => { if (!L.length) return null; return L[Math.floor(rnd() * L.length)]; };
    plan.forEach(f => { const L = ES.BANCO.filter(e => f(e) && out.indexOf(e.id) < 0), nuevo = L.filter(e => !ev.has(e.id)), x = toma(nuevo.length ? nuevo : L); if (x) out.push(x.id); });
    while (out.length < n) { const L = ES.BANCO.filter(e => out.indexOf(e.id) < 0); const x = toma(L.filter(e => !ev.has(e.id)).length ? L.filter(e => !ev.has(e.id)) : L); if (!x) break; out.push(x.id); }
    return out;
  };
  ES.defecto = n => ES.azar(n, Math.random, []);
  ES.FRASE = 'Estos ejercicios son de puntos extra. Si los resuelves bien, te ayudan a subir tu calificación; si no te salen, no pasa nada: no te quitan ningún punto. ¡Inténtalo con calma!';

  /* ---------- dibujo ---------- */
  const CW = 64, BR = 42, W = 560, RL = 30, RR = W - 30, CX = RR - 58;
  const T = (x, y, s, a) => '<text x="' + x + '" y="' + y + '" font-size="12" font-family="Arial,Helvetica,sans-serif" text-anchor="' + (a || 'middle') + '" fill="#000">' + esc(s) + '</text>';
  const L = (x1, y1, x2, y2) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#000" stroke-width="1.4"/>';
  const ancho = s => s.reduce((w, it) => w + (Array.isArray(it) ? CW : Math.max.apply(null, it.p.map(ancho))), 0);
  const alto = s => s.reduce((h, it) => Array.isArray(it) ? h : Math.max(h, it.p.reduce((a, b) => a + alto(b), 0)), 1);
  function serie(s, x, y) {
    let h = '';
    s.forEach(it => {
      if (Array.isArray(it)) {
        h += L(x, y, x + 24, y) + L(x + 24, y - 11, x + 24, y + 11) + L(x + 40, y - 11, x + 40, y + 11) + L(x + 40, y, x + CW, y) + T(x + 32, y - 16, it[1]);
        if (it[0] === 'NC') h += L(x + 19, y + 11, x + 45, y - 11);
        x += CW;
      } else {
        const gw = Math.max.apply(null, it.p.map(ancho)); let dy = 0;
        it.p.forEach((b, k) => { const yb = y + dy * BR; if (k) h += L(x, y, x, yb) + L(x + gw, y, x + gw, yb); h += serie(b, x, yb); const wb = ancho(b); if (wb < gw) h += L(x + wb, yb, x + gw, yb); dy += alto(b); });
        x += gw;
      }
    });
    return h;
  }
  const CAJA = { ton: v => 'TON ' + (v || ''), ctu: v => 'CTU ' + (v || ''), ctd: v => 'CTD ' + (v || ''), res: () => 'RES' };
  ES.svg = (sol, op) => {
    op = op || {}; let y = 34, h = '';
    sol.forEach((r, i) => {
      const w = ancho(r.s), k = r.o[1], caja = CAJA[k];
      h += T(12, y + 4, String(i + 1)) + serie(r.s, RL, y) + L(RL + w, y, caja ? CX - 30 : CX - 13, y);
      if (caja) h += '<rect x="' + (CX - 30) + '" y="' + (y - 13) + '" width="60" height="26" fill="none" stroke="#000" stroke-width="1.4"/>' + T(CX, y + 4, caja(r.o[2])) + T(CX, y - 18, r.o[0]) + L(CX + 30, y, RR, y);
      else h += '<circle cx="' + CX + '" cy="' + y + '" r="13" fill="none" stroke="#000" stroke-width="1.4"/>' + T(CX, y - 18, r.o[0]) + L(CX + 13, y, RR, y);
      y += alto(r.s) * BR + 22;
    });
    const H = y - 8;
    return '<svg class="esc-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + (op.ancho || '100%') + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagrama escalera">' + L(RL, 8, RL, H - 4) + L(RR, 8, RR, H - 4) + T(RL - 4, 8, 'L1', 'end') + T(RR + 4, 8, 'N', 'start') + h + '</svg>';
  };
  // alto que ocupa la solución (para dejar el mismo espacio en blanco, con un poco de holgura)
  ES.alto = sol => sol.reduce((s, r) => s + alto(r.s) * BR + 22, 26);
  // área en blanco para que el alumno dibuje: solo los rieles
  ES.blanco = alto => '<svg class="esc-svg" viewBox="0 0 ' + W + ' ' + alto + '" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Espacio para el diagrama">' + L(RL, 14, RL, alto - 4) + L(RR, 14, RR, alto - 4) + T(RL - 4, 12, 'L1', 'end') + T(RR + 4, 12, 'N', 'start') + '</svg>';
  ES.ioHTML = e => '<table class="esc-io"><tr><th>Símbolo</th><th>Qué es</th></tr>' + e.io.map(x => '<tr><td><b>' + esc(x[0]) + '</b></td><td>' + esc(x[1]) + '</td></tr>').join('') + '</table>';
})();
