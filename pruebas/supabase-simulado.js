// Supabase simulado para probar la app sin conexión real.
(function () {
  const hoy = '2026-12-20';
  const db = {
    teatros: [
      { id: 't1', nombre: 'Teatro Radio City', ciudad: 'Mar del Plata', provincia: 'Buenos Aires', direccion: 'San Luis 1750', capacidad: 1400, a_verificar: true, catering: 'llevar', catering_notas: 'Agua y frutas', contacto_nombre: 'Marta', contacto_telefono: '0223 155 123456', latitud: -38.0055, longitud: -57.5426 },
      { id: 't2', nombre: 'Teatro El Círculo', ciudad: 'Rosario', provincia: 'Santa Fe', direccion: 'Laprida 1223', capacidad: 1300, a_verificar: false, latitud: -32.9442, longitud: -60.6505 },
      { id: 't3', nombre: 'Teatro Mercedes Sosa', ciudad: 'San Miguel de Tucumán', provincia: 'Tucumán', capacidad: 1200, a_verificar: true, latitud: -26.8083, longitud: -65.2176 },
    ],
    funciones: [
      { id: 'f0', fecha: '2025-12-12', hora: '21:00:00', teatro_id: 't2', ciudad: 'Rosario', estado: 'realizada', tipo: 'teatro', entradas_vendidas: 1000, asistentes: 1050 },
      { id: 'f1', fecha: '2026-10-10', hora: '21:00:00', teatro_id: 't2', ciudad: 'Rosario', estado: 'realizada', tipo: 'teatro', entradas_vendidas: 1100, asistentes: 1150 },
      { id: 'f2', fecha: '2027-01-15', hora: '21:00:00', teatro_id: 't2', ciudad: 'Rosario', estado: 'confirmada', tipo: 'teatro', entradas_vendidas: 400,
        prueba_sonido: '18:00:00', hora_salida: '09:30:00', hora_llegada: '14:00:00', traslado: 'Micro desde Retiro', hotel: 'Hotel Ros Tower',
        link_entradas: 'https://entradas.ejemplo.com/rosario', contactos: [{ nombre: 'Juan Técnico', rol: 'Técnico local', telefono: '341 555 1234' }] },
      { id: 'f3', fecha: '2027-02-20', hora: '21:00:00', teatro_id: 't1', ciudad: 'Mar del Plata', estado: 'opcion', tipo: 'teatro', opcion_vence: '2026-12-22' },
      { id: 'p1', fecha: '2027-01-30', hora: '22:00:00', teatro_id: null, ciudad: 'Pilar', provincia: 'Buenos Aires', estado: 'confirmada', tipo: 'privado', cliente: 'Banco Ejemplo', lugar: 'Salón Los Robles', latitud: -34.45, longitud: -58.91 },
    ],
    finanzas: [
      { funcion_id: 'f0', recaudacion: 9000000, gastos: 3000000 },
      { funcion_id: 'f1', recaudacion: 15000000, gastos: 4000000, gastos_detalle: { micro: 1500000, hotel: 2500000 } },
    ],
    gastos_gira: [{ id: 'g1', fecha: '2026-10-05', rubro: 'publicidad', concepto: 'Campaña redes', monto: 800000 }],
    contactos: [{ id: 'c1', nombre: 'Laura Prensa', rol: 'Prensa', provincia: 'Santa Fe', ciudad: 'Rosario', telefono: '341 444 5555' }],
    comentarios: [{ id: 'k1', funcion_id: 'f2', autor: 'equipo@x.com', texto: 'El teatro pide el rider actualizado', creado_en: '2026-12-18T15:00:00Z' }],
    ventas: [
      { funcion_id: 'f1', fecha: '2026-09-10', vendidas: 300 }, { funcion_id: 'f1', fecha: '2026-09-25', vendidas: 700 }, { funcion_id: 'f1', fecha: '2026-10-09', vendidas: 1100 },
      { funcion_id: 'f2', fecha: '2026-12-10', vendidas: 150 }, { funcion_id: 'f2', fecha: '2026-12-18', vendidas: 400 },
    ],
  };
  const claves = { finanzas: ['funcion_id'], ventas: ['funcion_id', 'fecha'] };
  window.__db = db;
  let n = 100;
  const lector = location.hash.includes('lector');
  const email = lector ? 'equipo@x.com' : 'admin@x.com';
  function q(table) {
    const st = { op: 'select', data: null, filtros: [], single: false };
    const p = {
      select() { return p; }, order() { return p; }, single() { st.single = true; return p; },
      eq(k, v) { st.filtros.push((r) => r[k] === v); return p; },
      in(k, vs) { st.filtros.push((r) => vs.includes(r[k])); return p; },
      insert(d) { st.op = 'insert'; st.data = d; return p; },
      update(d) { st.op = 'update'; st.data = d; return p; },
      upsert(d) { st.op = 'upsert'; st.data = d; return p; },
      delete() { st.op = 'delete'; return p; },
      then(res, rej) {
        if (!navigator.onLine) return Promise.reject(new TypeError('Failed to fetch')).then(res, rej);
        const rows = db[table];
        let out = { data: null, error: null };
        const pasa = (r) => st.filtros.every((fn) => fn(r));
        const soloAdmin = ['finanzas', 'gastos_gira'].includes(table);
        if (st.op === 'select') out.data = soloAdmin && lector ? [] : rows.filter(pasa);
        else if (lector && !(table === 'comentarios' && st.op === 'insert')) out.error = { message: 'new row violates row-level security policy' };
        else if (st.op === 'insert') { const r = { id: 'n' + (n++), creado_en: new Date().toISOString(), ...st.data }; rows.push(r); out.data = r; }
        else if (st.op === 'update') { rows.filter(pasa).forEach((r) => Object.assign(r, st.data)); out.data = rows.find(pasa); }
        else if (st.op === 'upsert') {
          const k = claves[table];
          const r = rows.find((x) => k.every((c) => x[c] === st.data[c]));
          if (r) Object.assign(r, st.data); else rows.push({ ...st.data });
        } else if (st.op === 'delete') db[table] = rows.filter((r) => !pasa(r));
        return Promise.resolve(out).then(res, rej);
      },
    };
    return p;
  }
  const files = { f2: [{ name: '1700-rider.pdf', id: 'x' }] };
  const storage = { from() { return {
    list: (fid) => Promise.resolve({ data: (files[fid] || []).slice(), error: null }),
    createSignedUrls: (r) => Promise.resolve({ data: r.map((x) => ({ signedUrl: 'https://x/' + x })) }),
    upload: () => Promise.resolve({ error: null }), remove: () => Promise.resolve({ error: null }),
  }; } };
  window.supabase = { createClient() {
    let cb; const session = { user: { id: 'u1', email } };
    return {
      from: q, storage,
      rpc: (fn) => {
        if (!navigator.onLine) return Promise.reject(new TypeError('Failed to fetch'));
        if (fn === 'gira_publica') {
          return Promise.resolve({ data: db.funciones.filter((f) => f.estado === 'confirmada' && f.tipo === 'teatro' && f.fecha >= hoy)
            .map((f) => { const t = db.teatros.find((x) => x.id === f.teatro_id); return { fecha: f.fecha, hora: f.hora, ciudad: f.ciudad, provincia: t?.provincia, lugar: t?.nombre, link_entradas: f.link_entradas }; }), error: null });
        }
        return Promise.resolve({ data: !lector, error: null });
      },
      channel() { const c = { on() { return c; }, subscribe() { return c; } }; return c; }, removeChannel() {},
      auth: { onAuthStateChange(f) { cb = f; setTimeout(() => f('INITIAL_SESSION', location.pathname.includes('publica') ? null : session), 0); },
        getSession: () => Promise.resolve({ data: { session } }),
        signInWithPassword: () => Promise.resolve({ error: { message: 'Invalid login credentials' } }),
        signOut: () => { cb('SIGNED_OUT', null); return Promise.resolve(); }, updateUser: () => Promise.resolve({ error: null }) },
    };
  } };
})();
