# Agenda de Gira — contexto para Claude

Leé esto antes de hacer cualquier cosa. Es la memoria del proyecto entre sesiones.

## Quién es el usuario y cómo trabajar con él

- Productor teatral argentino que arma las giras nacionales de un humorista. **No sabe programar.**
- Escribe en español rioplatense (vos). Respondé siempre en español simple, sin jerga técnica.
- Usa casi todo **desde el iPhone** (Safari) y manda **capturas de pantalla**. Guialo paso a paso, de a un paso por mensaje cuando tenga que tocar algo (Supabase, GitHub), con **links directos** a la pantalla exacta.
- Le gusta que le propongas mejoras por iniciativa propia: al terminar algo, sugerí 2-3 ideas concretas (ver "Plan de mejoras") y preguntá cuáles quiere.
- Pedile confirmación antes de cambios grandes o que afecten datos; los cambios chicos de la app hacelos directamente.
- Lo que él ve: la app publicada y Supabase. No le muestres código salvo que lo pida.

## Dónde vive todo

| Qué | Dónde |
|---|---|
| App publicada | https://sebasbelluscio09.github.io/Mi-primer-proyecto-/ |
| Repositorio | github.com/sebasbelluscio09/Mi-primer-proyecto- |
| Rama publicada | `claude/theater-tour-app-mjdit1` (GitHub Pages: "Deploy from a branch", carpeta raíz). `main` NO se usa; pasarla a main es opcional y el usuario no lo pidió. |
| Supabase | proyecto `beobwlamthenaidcixvf` (región São Paulo, plan gratuito). URL y clave *publishable* están en `js/config.js` (son públicas, está bien). |
| Editor SQL (link para el usuario) | https://supabase.com/dashboard/project/beobwlamthenaidcixvf/sql/new |
| Usuarios (link para el usuario) | https://supabase.com/dashboard/project/beobwlamthenaidcixvf/auth/users |
| Archivo "raw" para copiar SQL desde el celular | `https://raw.githubusercontent.com/sebasbelluscio09/Mi-primer-proyecto-/claude/theater-tour-app-mjdit1/supabase/<archivo>.sql` |

Desde el contenedor de Claude **no hay acceso de red a Supabase** (proxy 403): no se puede consultar la base real. Se prueba localmente (ver "Cómo probar").

## Arquitectura

- Sitio estático sin compilación: `index.html`, `css/styles.css`, `js/app.js` (todo el código, vanilla JS en un IIFE), `js/config.js`.
- `@supabase/supabase-js@2.117.3` (UMD desde jsDelivr). Leaflet 1.9.4 desde unpkg (se carga solo al abrir el Mapa). Mapas de OpenStreetMap. Geocodificación con Nominatim (solo al guardar teatros).
- Ingreso con **email + contraseña** (no magic link: el SMTP gratuito de Supabase no manda a externos). El admin crea usuarios en Supabase → Add user → "Auto Confirm User". **Registro público desactivado** ("Allow new users to sign up" apagado).
- Roles: tabla `admins(email)` + función `es_admin()`. Todo usuario logueado lee; solo admin escribe (RLS en todas las tablas).
- **Cache de Safari**: GitHub Pages cachea ~10 min. En cada cambio de CSS/JS **subí el número `?v=N` en `index.html`** (hoy `v=12`; `sw.js` VERSION `v10`).

### Base de datos (Supabase)

Scripts en `supabase/`, ejecutados por el usuario en este orden (todos re-ejecutables):
1. `instalar.sql` (= `instalacion.sql` sin comentarios): `admins`, `teatros`, `funciones`, RLS, realtime, 57 teatros iniciales "a verificar".
2. `actualizacion-2.sql`: funciones.{traslado, hotel, prueba_sonido, checklist jsonb, entradas_vendidas}; teatros.{catering ('teatro'|'llevar'), catering_notas}; coordenadas de los 57 teatros; bucket privado `documentos` + políticas.
3. `actualizacion-3.sql`: funciones.{asistentes, invitaciones, comentario_cierre}.
4. `actualizacion-4.sql`: tabla `finanzas(funcion_id, recaudacion, gastos, notas)` con RLS **solo admin** (el equipo no la puede leer).
6. `actualizacion-6.sql`: funciones.{link_entradas, opcion_vence, hora_salida, hora_llegada, contactos jsonb}; finanzas.gastos_detalle jsonb (rubros de RUBROS; `gastos` = suma); tablas `ventas(funcion_id, fecha, vendidas)` (lee todos, escribe admin), `gastos_gira` (solo admin), `comentarios` (todos leen; cada uno inserta/borra lo propio por email del JWT; admin borra todo), `contactos` (agenda: todos leen, admin escribe); función `gira_publica()` security definer con grant a `anon` (solo confirmadas tipo teatro desde hoy, hora Argentina).
5. `actualizacion-5.sql`: funciones.tipo ('teatro'|'privado', default teatro) + datos de evento privado: evento_tipo, cliente, lugar, direccion, provincia, contacto_nombre/telefono/email, latitud/longitud (se geocodifica al guardar).

Reglas para SQL nuevo:
- Archivo nuevo `supabase/actualizacion-N.sql`, **sin comentarios `--`** (al pegarlos desde el iPhone se rompen) e **idempotente** (`if not exists`, `drop policy if exists`, etc.).
- Probalo antes en Postgres local (ver abajo). Agregá el paso en `GUIA.md` y la fila en `README.md`.
- Al usuario: link raw para copiar + link al editor SQL + "Run" → "Run query" (el aviso de "destructive operation" es normal).
- Si la app usa columnas nuevas, el error "column does not exist" ya se traduce a "Falta ejecutar la actualización".

## Funciones que ya existen (no rehacer)

- Calendario mensual y lista, estados Opción / Confirmada / Cancelada / Realizada, filtros.
- Teatros: alta, edición y baja (solo admin), búsqueda, "a verificar", contacto, **catering**, ubicación (auto por ciudad o por dirección), **historial** (veces, promedio, mejor, total).
- Función: logística, checklist técnico (8 ítems base, editable), entradas vs capacidad, documentos adjuntos (Storage), WhatsApp, agendar (Google Calendar / .ics), exportar toda la gira (.ics).
- Avisos: dos funciones el mismo día; ciudades a más de 600 km en días seguidos.
- Mapa con recorrido numerado y km en línea recta.
- **Cierre de función**: aviso de confirmadas ya pasadas → asistentes, vendidas, invitaciones, comentario → pasa a Realizada.
- Al programar en un teatro se muestra cómo fue la última vez.
- Pestaña **Números**: público total, promedio, ocupación, por provincia, por mes, mejores teatros.
- **Recaudación / gastos / neto** solo para el admin (en función, cierre y Números). Nunca va en WhatsApp ni en el .ics.
- **Eventos privados** (empresas, fiestas, festivales, municipios): en el formulario se elige 🎭 Teatro / 🎤 Evento privado; en Calendario hay un tercer botón "🎤 Privados" con su lista y botón "+ Privado". En privados, "Recaudación" se llama **Cachet** (misma tabla `finanzas`), no hay sección Entradas y el cierre no exige asistentes. Se marcan con 🎤 en calendario, tarjetas, WhatsApp y .ics.
- **Sin internet**: `sw.js` (service worker) guarda la app y las librerías (red primero para archivos propios, cache primero para CDNs y mosaicos del mapa; nunca intercepta Supabase). La app guarda una copia de los datos en `localStorage` (`gira-copia-v1`) en cada carga exitosa; sin red la usa en modo **solo lectura** con una barra "📴 Sin conexión". Todo guardado/borrado pasa por `sinConexion()`. Al cerrar sesión se borra la copia. Si cambiás la lista de archivos de la app, subí `VERSION` en `sw.js`.
- **Recordatorios** (solo admin): funciones de los próximos 7 días con algo pendiente + opciones que vencen en 3 días o menos (`opcion_vence`).
- **Versión 6 (plan de mejoras A–C, hecho el 20/12/2026)**: hoja de ruta (modal `.hoja`, WhatsApp + imprimir con CSS `@media print`); link de entradas (botones abrir/copiar, va en WhatsApp y página pública); horarios salida/llegada; contactos por fecha (`funciones.contactos`, se pueden elegir de la agenda); agenda de contactos (Teatros → 📇 Contactos); plantillas de checklist (`PLANTILLAS_CHECKLIST`); curva de venta SVG con comparación contra la última realizada del mismo teatro (aviso si viene ≥20% abajo); comentarios del equipo; gastos por rubro en 💰; gastos generales de gira, resultado final, rentabilidad por plaza y gastos por rubro en Números (admin); comparación por año (**solo admin**, pedido del usuario); exportar CSV (`;`, con BOM, sin plata para el equipo); progreso de teatros verificados + filtro; página pública `publica.html` (textos en `js/config.js`: TITULO_PUBLICO, SUBTITULO_PUBLICO; link en Cuenta).
- El equipo (no admin) ve calendario, mapa y detalle de funciones en modo lectura; no ve Teatros, recaudación ni recordatorios. En **Números** el equipo solo ve cuántas funciones se hicieron y cuántas vienen: público (totales, promedio, ocupación, por provincia, por mes), mejores teatros y comparación por año son **solo admin** (pedido del usuario). Su Excel sale sin columnas de público ni plata. (El detalle de cada función todavía les muestra entradas/asistentes: preguntarle si también quiere ocultarlo.)

## Cómo probar (antes de cada push)

- `node --check js/app.js`.
- **Prueba completa guardada en el repo**: `pruebas/prueba-completa.js` + `pruebas/supabase-simulado.js` (todas las tablas). Preparar Leaflet: `mkdir -p <tmp>/lf && cd <tmp>/lf && npm pack leaflet@1.9.4 && tar xzf leaflet-1.9.4.tgz`; correr `node pruebas/prueba-completa.js <tmp>` desde la raíz. Imprime resultados y deja capturas en `<tmp>`. Si agregás algo, extendé el simulador y la prueba.
- Playwright con Supabase falso: interceptar `cdn.jsdelivr.net` y servir un stub de `window.supabase` (from/select/insert/update/upsert/delete, rpc es_admin, storage, auth). Fijar la fecha con un `addInitScript` que reemplace `Date`. Probar como admin y como equipo (`#lector`). Mirar capturas a 390px de ancho.
- SQL: Postgres 16 local (`/usr/lib/postgresql/16/bin`, socket en `/var/tmp/pgt` porque la ruta del scratchpad es muy larga), con stubs de roles `anon`/`authenticated`, `auth.jwt()`, publicación `supabase_realtime` y `storage.buckets/objects`. Correr todos los scripts en orden dos veces y verificar RLS con `set role authenticated; set request.jwt.claims = '{"email":"..."}'`.

## Pendiente con el usuario (retomar acá)

- **Sumar al equipo (4 personas)**: el usuario todavía no tenía sus emails. Pasos: crear cada usuario en Supabase (Add user → Create new user, contraseña provisoria, "Auto Confirm User"; NO agregarlos a `admins`) y mandarles por WhatsApp la placa `material/placa-equipo.png` + un mensaje aparte con link, email y contraseña provisoria.
- La placa se regenera con `material/generar-placa.js` (Playwright + `qrcode-generator` en el scratchpad; Inter como fuente, sin emojis porque el Chromium del contenedor no tiene fuente de emojis a color).
- **Pegar `actualizacion-6.sql`** en Supabase (si todavía no lo confirmó): sin eso fallan contactos por fecha, ventas, comentarios, gastos por rubro, agenda y la página pública.

## Plan de mejoras

Etapas A, B y C y el pulido **ya están hechos** (versión 6, ver "Funciones que ya existen").
Pendientes (más técnicos, cada uno necesita algo de configuración del usuario en Supabase):
1. 🔴 **Notificaciones al celular** (Web Push en la app instalada + Edge Function programada + claves VAPID como secretos). En iPhone solo funciona con la app agregada a inicio (iOS 16.4+).
2. 🔴 **Calendario suscripto que se actualiza solo** (Edge Function que sirve un .ics con un token secreto en la URL).
3. 🔴 **Cola de cambios sin conexión** (hoy sin señal es solo lectura; ojo con conflictos si el equipo edita lo mismo).
Otras ideas: verificar los teatros "a verificar" uno por uno con el usuario; foto/logo del espectáculo en la página pública; dominio propio.
- Mantenimiento: si pasan 7 días sin uso, Supabase pausa el proyecto (se reactiva con "Restore project"); avisarle antes de pausas largas entre giras.
