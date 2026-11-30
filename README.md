# OptiCita: agenda en línea para Óptica Sinú Visión

Proyecto académico del curso **Análisis y Diseño de Sistemas** (Corporación Universitaria Iberoamericana).
Es la versión funcional del prototipo de la Actividad 2: la vitrina y el agendamiento del paciente, y el panel de la óptica.

> Óptica Sinú Visión es un negocio **ficticio**. Los pacientes, citas y profesionales de la demo son inventados.

## Estructura 

Son tres proyectos independientes en un mismo repositorio:

| Carpeta | Qué es | Puerto local |
|---|---|---|
| `backend/` | API REST en Node.js + Express. Arquitectura hexagonal (puertos y adaptadores) | 4200 |
| `storefront/` | Vitrina del paciente en React + Vite: servicios, registro, agendar en 4 pasos, mis citas. Incluye la maquetación HTML/CSS de la Actividad 2 en `public/maquetacion/` | 5284 |
| `frontend/` | Panel de la óptica en React + Vite: agenda del día, agenda semanal, servicios, profesionales, informe | 5283 |

### Backend: módulos hexagonales

```
backend/src/
  core/                      auth (JWT), database (driver, memoria, MySQL), http (errores), middlewares, time (hora de Montería)
  modules/
    auth/          domain (Account, puerto) · application (registro, login, me) · infrastructure (adaptadores memory/mysql, rutas)
    catalog/       servicios (crear, editar, ocultar)
    professionals/ horario semanal y bloqueos
    appointments/  disponibilidad, agendar, reprogramar, cancelar, asistencia (reglas en domain/)
    reports/       informe de inasistencias y exportación CSV
    settings/      datos públicos de la óptica
```

Cada módulo sigue la misma regla: el **dominio** valida, los **casos de uso** reciben el repositorio por el constructor y los **adaptadores** (`memory-*.repository.js` y `mysql-*.repository.js`) implementan el puerto.

### Dos modos de datos

- `DB_DRIVER=memory` (por defecto): no necesita base de datos. Arranca con datos de demostración alrededor de la fecha de hoy. **Los cambios se pierden al reiniciar.** Es el modo ideal para Vercel y para mostrar el proyecto.
- `DB_DRIVER=mysql`: usa MySQL 8. Crear la base y ejecutar `npm run db:setup`, que crea las tablas de `db/schema.sql` y carga los mismos datos de demo.

## Reglas de negocio implementadas

- Solo se ofrecen horas dentro del horario del profesional, fuera de bloqueos y festivos de Colombia, con 60 min de anticipación.
- Sin doble reserva: la hora se vuelve a validar al guardar. En MySQL se usa una transacción con `SELECT ... FOR UPDATE`.
- La duración del servicio (15/30/45/60 min) define cuántos espacios ocupa.
- El paciente puede reprogramar o cancelar hasta 2 horas antes. El personal puede hacerlo siempre.
- La asistencia ("Asistió" / "No asistió") se marca solo cuando la cita ya empezó, y se puede deshacer.
- Hay un solo inicio de sesión: el rol (paciente, profesional o admin) se detecta solo. El personal que ingresa por la vitrina pasa directo al panel.
- La profesional solo ve su propia agenda y su propio informe.
- Tasa de inasistencia = no asistió ÷ (atendidas + no asistió).

## Correr en local

Requisito: Node.js 20 o superior.

```bash
# 1) API
cd backend && npm install && npm run dev          # http://localhost:4200/api/health
# 2) Vitrina (otra terminal)
cd storefront && npm install && npm run dev       # http://localhost:5284
# 3) Panel (otra terminal)
cd frontend && npm install && npm run dev         # http://localhost:5283
```

Las variables de cada proyecto están en su `.env.example`; sin `.env` se usan los valores locales.

Pruebas del backend (16 pruebas, dominio y API de punta a punta):

```bash
cd backend && npm test
```

### Cuentas de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Paciente | andrea@correo.com | Paciente2026* |
| Profesional | laura@opticita.co | Optica2026* |
| Administradora | admin@opticita.co | Admin2026* |

También se puede crear una cuenta de paciente nueva desde "Crear cuenta".

## Despliegue en Vercel (3 proyectos desde el mismo repositorio)

1. Subir la carpeta `opticita/` a un repositorio de GitHub.
2. En Vercel, **Add New → Project**, importar el repositorio **tres veces**, cambiando el **Root Directory** cada vez:

| Proyecto Vercel | Root Directory | Framework | Variables de entorno |
|---|---|---|---|
| `opticita-api` | `backend` | Other | `JWT_ACCESS_SECRET` (texto largo aleatorio), `CORS_ORIGIN` (URLs de vitrina y panel, separadas por coma), `DB_DRIVER=memory` |
| `opticita` | `storefront` | Vite | `VITE_API_URL=https://opticita-api.vercel.app/api`, `VITE_PANEL_URL=https://opticita-panel.vercel.app` |
| `opticita-panel` | `frontend` | Vite | `VITE_API_URL=https://opticita-api.vercel.app/api`, `VITE_STOREFRONT_URL=https://opticita.vercel.app` |

3. Desplegar primero la API, copiar su URL, y luego desplegar los dos frontends. Cuando se conozcan las URLs finales, actualizar `CORS_ORIGIN` en la API y volver a desplegarla.

Notas:
- `backend/vercel.json` envía todas las rutas a `api/index.js`, que exporta la app de Express como función serverless.
- `storefront/vercel.json` y `frontend/vercel.json` reescriben las rutas a `index.html` (React Router).
- En modo memoria, cada instancia serverless tiene su propia copia de los datos. Sirve para demostrar, no para producción. Para datos persistentes, usar `DB_DRIVER=mysql` con una base en la nube (por ejemplo Aiven, Railway o PlanetScale) y `DB_SSL=true`.

## Seguridad básica

- Contraseñas con bcrypt. JWT HS256 de 8 h. En producción se exige `JWT_ACCESS_SECRET`.
- Helmet, CORS con lista blanca y límite de 10 intentos de inicio de sesión cada 15 minutos.
- Los errores internos (MySQL, red) nunca llegan al cliente: este recibe un mensaje genérico.
- CSV protegido contra inyección de fórmulas en Excel.
- Datos personales según la Ley 1581 de 2012: el registro exige la autorización de tratamiento de datos.

## Enlaces publicados

- Vitrina del paciente: https://opticita-ibero.vercel.app
- Panel de la óptica: https://opticita-ibero-panel.vercel.app
- API: https://opticita-ibero-api.vercel.app/api/health
- Maquetación HTML/CSS de la Actividad 2: https://opticita-ibero.vercel.app/maquetacion/index.html (agrega `?wf=1` para ver el wireframe o `?v1=1` para ver la versión anterior a las pruebas)
