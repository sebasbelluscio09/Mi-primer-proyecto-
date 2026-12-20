// Prueba de punta a punta (Supabase simulado). Uso: node pruebas/prueba-completa.js <carpeta-temporal>
// La carpeta temporal necesita Leaflet en <carpeta>/lf/package/dist (npm pack leaflet@1.9.4) y recibe las capturas.
const { chromium, devices } = require('playwright');
const fs = require('fs'); const path = require('path');
const ROOT = '/home/user/Mi-primer-proyecto-'; const SP = process.argv[2];
const log = (...a) => console.log(...a);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, acceptDownloads: true });
  const errs = [];
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.hostname === 'cdn.jsdelivr.net') return r.fulfill({ body: fs.readFileSync(ROOT + '/pruebas/supabase-simulado.js', 'utf8'), contentType: 'text/javascript' });
    if (u.hostname === 'unpkg.com') return r.fulfill({ path: SP + '/lf/package/dist/' + path.basename(u.pathname) });
    if (u.hostname === 'nominatim.openstreetmap.org') return r.fulfill({ body: '[{"lat":"-31.4","lon":"-64.18"}]', contentType: 'application/json' });
    if (u.hostname === 'app.local') { const f = path.join(ROOT, u.pathname); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); }
    return r.fulfill({ status: 204 });
  });
  await ctx.addInitScript(() => {
    const D = Date;
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super('2026-12-20T12:00:00'); } static now() { return new D('2026-12-20T12:00:00').getTime(); } };
    navigator.serviceWorker && Object.defineProperty(navigator, 'serviceWorker', { value: undefined });
  });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('dialog', (d) => d.accept());
  await p.goto('http://app.local/index.html'); await p.waitForSelector('.grilla');

  // Recordatorios: opción que vence
  log('banners:', await p.$$eval('.aviso-banner', (e) => e.map((x) => x.textContent.replace(/\s+/g, ' ').trim())));
  await p.click('.aviso-banner.recordatorio');
  log('recordatorios:', await p.$$eval('.faltan li', (e) => e.map((x) => x.textContent)));
  await p.click('[data-action=cerrar]');

  // Función con curva de venta, hoja de ruta, contactos, plantilla, comentarios
  await p.click('[data-action=calModo][data-modo=lista]');
  await p.click('[data-action=verFuncion][data-id=f2]'); await p.waitForSelector('.curva svg');
  log('analisis venta:', (await p.textContent('#ventas .aviso-box')).trim());
  log('link entradas:', await p.getAttribute('.link-entradas a', 'href'));
  log('wa incluye entradas:', decodeURIComponent(await p.getAttribute('a.whatsapp', 'href')).includes('Entradas: https://entradas'));
  await p.locator('#ventas').screenshot({ path: SP + '/curva.png' });
  await p.fill('form[data-form=venta] input', '650'); await p.click('form[data-form=venta] button'); await p.waitForTimeout(400);
  log('venta guardada:', await p.evaluate(() => window.__db.ventas.find((v) => v.funcion_id === 'f2' && v.fecha === '2026-12-20')?.vendidas),
    'entradas_vendidas:', await p.evaluate(() => window.__db.funciones.find((f) => f.id === 'f2').entradas_vendidas));
  log('contactos fecha:', await p.locator('#contactos-fecha .contacto-fila').count());
  await p.selectOption('select[data-change=desdeAgenda]', 'c1'); log('desde agenda nombre:', await p.inputValue('form[data-form=contactoFecha] input[name=nombre]'), await p.inputValue('form[data-form=contactoFecha] select[name=rol]'));
  await p.click('form[data-form=contactoFecha] button'); await p.waitForTimeout(200);
  log('contactos fecha despues:', await p.locator('#contactos-fecha .contacto-fila').count(), 'wa link:', await p.getAttribute('#contactos-fecha a[href^="https://wa.me"]', 'href'));
  await p.selectOption('select[data-change=plantilla]', 'festival'); await p.waitForTimeout(200);
  log('checklist tras plantilla:', (await p.textContent('.checklist .small')).trim());
  log('comentarios:', await p.locator('.comentario').count());
  await p.fill('form[data-form=comentario] input', 'Llego 14 h'); await p.click('form[data-form=comentario] button'); await p.waitForTimeout(200);
  log('comentarios despues:', await p.locator('.comentario').count(), 'autor:', (await p.locator('.comentario b').last().textContent()));
  await p.screenshot({ path: SP + '/detalle.png', fullPage: false });
  await p.click('[data-action=hojaRuta]'); await p.waitForSelector('.hoja');
  log('hoja horarios:', await p.$$eval('.hoja-tabla td.hora', (e) => e.map((x) => x.textContent)));
  log('hoja wa:', decodeURIComponent(await p.getAttribute('a.whatsapp', 'href')).split('\n').slice(0, 2).join(' | '));
  await p.locator('.modal').screenshot({ path: SP + '/hoja.png' });
  await p.emulateMedia({ media: 'print' }); await p.screenshot({ path: SP + '/hoja-print.png' }); await p.emulateMedia({ media: 'screen' });
  await p.click('[data-action=volverFuncion]');

  // Finanzas con rubros
  await p.click('[data-action=editarFinanzas]');
  await p.fill('input[name=recaudacion]', '12000000'); await p.fill('input[name=g_micro]', '1000000'); await p.fill('input[name=g_hotel]', '500000');
  await p.click('form[data-form=finanzas] [type=submit]'); await p.waitForTimeout(400);
  log('finanzas:', await p.evaluate(() => JSON.stringify(window.__db.finanzas.find((r) => r.funcion_id === 'f2'))));
  await p.click('[data-action=editarFuncion]');
  await p.fill('input[name=link_entradas]', 'www.otra.com/x'); await p.fill('input[name=hora_salida]', '08:00');
  await p.click('form[data-form=funcion] [type=submit]'); await p.waitForTimeout(400);
  log('funcion guardada:', await p.evaluate(() => { const f = window.__db.funciones.find((x) => x.id === 'f2'); return [f.link_entradas, f.hora_salida, f.opcion_vence].join(' | '); }));

  // Export CSV
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-action=exportarCsv]')]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  log('csv:', dl.suggestedFilename(), csv.split('\r\n').length - 1, 'filas;', csv.split('\r\n')[0].slice(1, 90));

  // Números
  await p.click('[data-tab=estadisticas]'); await p.waitForTimeout(200);
  log('resultado:', (await p.locator('.tiles.privado').last().textContent()).replace(/\s+/g, ' ').trim());
  log('tabla años:', await p.$$eval('.tabla-comp tbody tr', (e) => e.map((x) => x.textContent.replace(/\s+/g, ' ').trim())));
  await p.click('[data-action=nuevoGastoGira]'); await p.fill('input[name=monto]', '300000'); await p.fill('input[name=concepto]', 'Micro Rosario → Córdoba');
  await p.click('form[data-form=gastoGira] [type=submit]'); await p.waitForTimeout(300);
  log('gastos gira:', await p.locator('.gasto-fila').count());
  await p.screenshot({ path: SP + '/numeros.png', fullPage: true });

  // Teatros y contactos
  await p.click('[data-tab=teatros]'); await p.waitForTimeout(100);
  log('progreso:', (await p.textContent('.progreso .small')).trim());
  await p.check('[data-change=soloVerificar]'); log('solo a verificar:', await p.locator('#lista-teatros .card').count());
  await p.click('[data-action=dirModo][data-modo=contactos]'); log('fab:', await p.textContent('.fab'));
  await p.click('.fab'); await p.fill('form[data-form=contacto] input[name=nombre]', 'Pedro Chofer'); await p.fill('form[data-form=contacto] input[name=telefono]', '11 5555 0000');
  await p.click('form[data-form=contacto] [type=submit]'); await p.waitForTimeout(300);
  log('contactos agenda:', await p.locator('#lista-contactos .contacto-fila').count());
  await p.fill('[data-input=buscaContacto]', 'pedro'); log('busqueda:', await p.locator('#lista-contactos .contacto-fila').count());
  await p.screenshot({ path: SP + '/contactos.png' });

  // Cuenta: página pública
  await p.click('[data-tab=cuenta]'); log('link publica:', await p.getAttribute('a[href$="publica.html"]', 'href'));

  // Página pública
  const pp = await ctx.newPage(); pp.on('pageerror', (e) => errs.push('publica: ' + e.message));
  await pp.goto('http://app.local/publica.html'); await pp.waitForSelector('.fecha');
  log('publica:', await pp.$$eval('.fecha', (e) => e.map((x) => x.textContent.replace(/\s+/g, ' ').trim())));
  await pp.screenshot({ path: SP + '/publica.png' });

  // Equipo (solo lectura)
  const p2 = await ctx.newPage(); p2.on('pageerror', (e) => errs.push('lector: ' + e.message));
  await p2.goto('http://app.local/index.html#lector'); await p2.waitForSelector('.grilla');
  await p2.click('[data-action=calModo][data-modo=lista]'); await p2.click('[data-action=verFuncion][data-id=f2]'); await p2.waitForSelector('.curva svg');
  log('lector: venta form', await p2.locator('form[data-form=venta]').count(), 'plantilla', await p2.locator('[data-change=plantilla]').count(),
    'agregar contacto', await p2.locator('form[data-form=contactoFecha]').count(), 'plata', await p2.locator('.solo-vos').count(),
    'comentario form', await p2.locator('form[data-form=comentario]').count(), 'hoja', await p2.locator('[data-action=hojaRuta]').count());
  await p2.fill('form[data-form=comentario] input', 'Ok!'); await p2.click('form[data-form=comentario] button'); await p2.waitForTimeout(200);
  log('lector comento:', await p2.locator('.comentario').count());
  await p2.click('[data-action=cerrar]'); await p2.click('[data-tab=estadisticas]');
  log('lector numeros: tiles', await p2.locator('.tile').count(), 'secciones', await p2.$$eval('.seccion-titulo', (e) => e.map((x) => x.textContent.trim())));
  log('lector numeros plata:', await p2.locator('.solo-vos, .privado').count(), 'tabla años (debe ser 0):', await p2.locator('.tabla-comp').count());
  const [dl2] = await Promise.all([p2.waitForEvent('download'), p2.click('[data-action=exportarCsv]')]);
  const csv2 = fs.readFileSync(await dl2.path(), 'utf8');
  log('lector csv sin plata ni público:', !csv2.includes('Recaudación') && !csv2.includes('Asistentes'));

  log('ERRORS', errs);
  await b.close();
})();
