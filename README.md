# Agenda de Gira

App web (pensada para el celular) para organizar las giras nacionales de un espectáculo:

- **Calendario de funciones** con vista mensual y vista lista, y estados *Opción / Confirmada / Cancelada / Realizada*.
- **Base de teatros** de Argentina (600+ localidades) con dirección, capacidad, contacto y notas.
- **Usuarios:** administrador (edita todo) y equipo (solo lectura).
- **Tiempo real:** los cambios se ven al instante en todos los celulares.
- **Avisos de conflicto:** dos funciones el mismo día o ciudades a más de 600 km en días seguidos.
- **Mapa de la gira** con el recorrido y los kilómetros entre ciudades.
- **Por función:** logística (traslado, hotel, prueba de sonido), checklist técnico, entradas vendidas vs. capacidad y documentos adjuntos.
- **Historial por teatro:** cuántas veces fuimos y cuánta gente vino.
- **Cierre de función:** después de cada show se carga el público real; al programar una fecha se ve cómo fue la última vez.
- **Eventos privados** (empresas, fiestas, festivales, municipios) con cliente, lugar y organizador, y su propia pestaña.
- **Funciona sin internet** (solo lectura): la app y los últimos datos quedan guardados en el celular.
- **Hoja de ruta del día** para el equipo (WhatsApp o PDF), **link de entradas** y **curva de venta** comparada con la vez anterior.
- **Opciones con vencimiento**, **contactos por fecha** y **agenda de contactos** por provincia.
- **Comentarios del equipo** en cada fecha y **plantillas de checklist**.
- **Rentabilidad por plaza**, **gastos generales de gira**, **comparación por año** y **exportar a Excel** (lo económico, solo administradores).
- **Página pública de la gira** (`publica.html`) con las fechas confirmadas y links de entradas, para redes.
- **Recaudación y gastos por función**, visibles solo para administradores (protegidos en la base de datos).
- **Recordatorios:** funciones de los próximos 7 días con cosas pendientes.
- **Números:** estadísticas de público por provincia, por mes y teatros con mejor ocupación.
- **Exportar** a Google Calendar / iPhone y **compartir por WhatsApp**.

Hecha con HTML/CSS/JavaScript, sin compilación. Publicada en GitHub Pages con base de datos en Supabase (plan gratuito).

👉 **Instalación paso a paso:** ver [GUIA.md](GUIA.md).

## Estructura

| Archivo | Qué es |
|---|---|
| `index.html` | Página principal |
| `js/app.js` | Toda la lógica de la app |
| `js/config.js` | Dirección y clave pública de Supabase |
| `css/styles.css` | Estilos |
| `sw.js` | Service worker: permite abrir la app sin internet |
| `supabase/instalacion.sql` | Tablas, permisos y carga inicial de teatros (con comentarios) |
| `supabase/instalar.sql` | Lo mismo, sin comentarios (para pegar desde el celular) |
| `supabase/actualizacion-2.sql` | Actualización para los extras (versión 2) |
| `supabase/actualizacion-3.sql` | Actualización para cierre de funciones (versión 3) |
| `supabase/actualizacion-4.sql` | Recaudación solo para administradores (versión 4) |
| `supabase/actualizacion-5.sql` | Eventos privados (versión 5) |
| `supabase/actualizacion-6.sql` | Plan de mejoras (versión 6) |
| `publica.html` | Página pública de la gira |
| `pruebas/` | Prueba automática con Supabase simulado |
