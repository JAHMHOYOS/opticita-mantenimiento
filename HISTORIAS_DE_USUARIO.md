# Historias de usuario: mantenimiento de OptiCita

Actividad 4, Mantenimiento de Software (Corporación Universitaria Iberoamericana).

Sobre el proyecto base OptiCita (agenda en línea de la óptica ficticia Sinú Visión) se definieron cinco historias de usuario de mantenimiento. Cada historia se implementa en su propia rama (`hu-0X-...`), se sube con `git push` y se integra a `main` mediante un *pull request*. HU-04 y HU-05 quedan pendientes para una siguiente iteración.

| ID | Historia | Tipo de mantenimiento | Estado | Rama |
|---|---|---|---|---|
| HU-01 | Filtrar el historial por citas a las que no asistí | Perfectivo | Implementada (PR #6) | `hu-01-filtro-no-asistio` |
| HU-02 | Buscar una cita por paciente o código en la agenda semanal | Perfectivo | Implementada (PR #7) | `hu-02-buscar-agenda` |
| HU-03 | Exportar el precio de cada cita en el CSV del informe | Adaptativo | Implementada (PR #8) | `hu-03-csv-precio` |
| HU-04 | Ver preguntas frecuentes en la vitrina | Perfectivo | Pendiente | — |
| HU-05 | Conocer el servicio más solicitado en el informe | Perfectivo | Pendiente | — |

---

## HU-01. Filtrar el historial por citas a las que no asistí

**Como** paciente,
**quiero** filtrar mi historial de citas por las que marcaron como "No asistió",
**para** saber cuántas veces falté y no perder mis próximos controles.

Criterios de aceptación:
1. En "Mis citas", el historial muestra la pestaña **No asistió** junto a Todas, Atendidas y Canceladas.
2. Cada pestaña muestra entre paréntesis cuántas citas tiene.
3. Al elegir **No asistió** solo se listan citas con ese estado.

## HU-02. Buscar una cita por paciente o código en la agenda semanal

**Como** recepcionista o administradora de la óptica,
**quiero** escribir el nombre del paciente o el código de la cita (OPT-00037) en la agenda semanal,
**para** encontrar la cita rápido cuando el paciente llama.

Criterios de aceptación:
1. La agenda semanal tiene un campo de búsqueda.
2. La búsqueda no distingue mayúsculas ni tildes ("andrea" encuentra "Andrea Pérez").
3. Solo quedan visibles las citas que coinciden; si no hay ninguna, se informa al usuario.

## HU-03. Exportar el precio de cada cita en el CSV del informe

**Como** administradora,
**quiero** que el archivo CSV del informe incluya el precio del servicio de cada cita,
**para** cuadrar los ingresos en Excel sin buscar los precios a mano.

Criterios de aceptación:
1. El CSV trae una columna **Precio** después de **Servicio**.
2. El precio sale como número entero sin puntos ni signo ($45000), para que Excel lo sume.
3. Hay una prueba automática que valida la nueva columna.

## HU-04. Ver preguntas frecuentes en la vitrina

**Como** paciente que visita la página,
**quiero** leer las preguntas frecuentes (qué llevar al examen, cuánto dura, cómo cancelar),
**para** resolver mis dudas sin escribir a la óptica.

Criterios de aceptación:
1. La página de inicio de la vitrina tiene la sección **Preguntas frecuentes** con al menos cuatro preguntas.
2. Cada pregunta se abre y se cierra al hacer clic (acordeón con `<details>`).
3. La sección se ve bien en celular.

## HU-05. Conocer el servicio más solicitado en el informe

**Como** administradora,
**quiero** que el informe me diga cuál fue el servicio más solicitado del periodo,
**para** planear los turnos de los profesionales.

Criterios de aceptación:
1. La API del informe (`GET /api/reports/summary`) devuelve `totals.topService` con el nombre y el número de citas del servicio más pedido.
2. Si no hay citas en el periodo, `topService` es `null`.
3. Hay una prueba automática que lo valida.
