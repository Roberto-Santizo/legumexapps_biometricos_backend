# Cambio: la posición del empleado ahora vive en `last_name`

## Resumen

- La **posición** del empleado ya **no** se relaciona con el catálogo `pers_position` (`/api/position`).
- La posición es **texto libre** y se guarda en el campo **`last_name`** del empleado (en ZKBioAccess es el campo "apellidos").
- Desaparece `position_id` de todos los requests y responses de empleados y tareas.
- Al enviar `position_id` en cualquier body, la API responde **400** (`property position_id should not exist`), porque la validación rechaza propiedades no declaradas.
- El catálogo `/api/position` **sigue existiendo**, pero ya no está ligado a empleados. El frontend puede usarlo solo como lista de sugerencias (autocompletar) si quiere; la API **no valida** que la posición exista en el catálogo.

---

## Empleados

### `POST /api/employees` (multipart/form-data)

| Campo | Antes | Ahora |
|---|---|---|
| `lastName` | Apellidos | **Posición** (texto libre, mín. 5 caracteres). Se guarda en `last_name` |
| `position_id` | Opcional, ID de `pers_position` | **Eliminado** (enviarlo → 400) |

Se eliminaron estos errores:
- 400 "La posición `<code>` ya cuenta con un empleado asignado"
- 404 "La posición con ID `<position_id>` no existe"

### `PATCH /api/employees/:id` (multipart/form-data)

Igual que el create: sin `position_id` (antes era requerido en Swagger); `lastName` = posición.

### Respuestas de empleado
`GET /api/employees`, `GET /api/employees/:pin`, búsqueda por línea y por departamento.

```jsonc
// Antes
{
  "last_name": "Pérez López",
  "position": "POS-001",          // code de pers_position o "Sin posición asignada"
  "position_id": "4028...0600"
}

// Ahora
{
  "last_name": "POS-001",
  "position": "POS-001"           // mismo valor que last_name
}
```

- `position_id` **ya no viene**.
- `position` se mantiene para compatibilidad y siempre es igual a `last_name`.
- Ya no existe el texto "Sin posición asignada".

---

## Tareas

### `POST /api/tasks/creation` (alta)

| Campo | Antes | Ahora |
|---|---|---|
| `lastName` | Apellidos | **Posición** (texto libre). Se guarda en `last_name` al ejecutar |
| `position_id` | Opcional | **Eliminado** (enviarlo → 400) |

### `POST /api/tasks/movement` (movimiento) — cambio principal

| Campo | Antes | Ahora |
|---|---|---|
| `position_id` | Requerido, ID de `pers_position` | **Eliminado** (enviarlo → 400) |
| `position` | — | **Nuevo, requerido**. String no vacío con la nueva posición |

```jsonc
// Antes
{ "pin": "10045", "position_id": "4028...0600", "auth_dept_id": "...", "accLevelIds": "...", "scheduled_at": "2026-12-10", "planification_id": "..." }

// Ahora
{ "pin": "10045", "position": "POS-002", "auth_dept_id": "...", "accLevelIds": "...", "scheduled_at": "2026-12-10", "planification_id": "..." }
```

Al ejecutarse la tarea (cron 05:00), el `last_name` del empleado se reemplaza por `position`. El `name` no cambia.

### `PATCH /api/tasks/:id`

| Tipo de tarea | Campos de payload permitidos (antes) | Ahora |
|---|---|---|
| alta | `position_id`, `auth_dept_id`, `accLevelIds`, `name`, `lastName` | `auth_dept_id`, `accLevelIds`, `name`, `lastName` |
| movimiento | `position_id`, `auth_dept_id`, `accLevelIds` | **`position`**, `auth_dept_id`, `accLevelIds` |
| baja | `type` | `type` (sin cambio) |

- En alta, la posición se edita con `lastName`.
- Mandar un campo que no aplica al tipo → 400 "Los campos `<campos>` no aplican a una tarea de tipo `<tipo>`".
- Mandar `position_id` → 400 (propiedad no permitida).

### `payload` y `previous` en las respuestas de tareas

```jsonc
// payload de movimiento — antes
{ "pin": "10045", "position": "POS-001", "position_id": "4028...0600", "deptCode": "PROD01", "accLevelIds": "...", "name": "...", "lastName": "..." }
// payload de movimiento — ahora
{ "pin": "10045", "position": "POS-001", "deptCode": "PROD01", "accLevelIds": "..." }

// payload de alta — ahora (sin position_id)
{ "pin": "10045", "name": "Juan Carlos", "lastName": "POS-001", "deptCode": "PROD01", "accLevelIds": "..." }

// previous (movimiento ejecutado) — ahora (sin position_id)
{ "code": "10045", "position": "POS-001", "department": "Producción", "deptCode": "PROD01" }
```

Las tareas creadas antes de este cambio pueden traer todavía `position_id` en `payload`/`previous`. El frontend debe ignorarlo.

### Carga por Excel — `POST /api/tasks/upload/:type`

**`creation` (altas): cambia el orden de columnas. Se elimina la columna "posición".**

| Col. | Antes | Ahora |
|---|---|---|
| A | posición (opcional) | código |
| B | código | nombre |
| C | nombre | **posición** (va a `last_name`) |
| D | apellidos | código de departamento |
| E | código de departamento | nivel de acceso |
| F | nivel de acceso | fecha programada |
| G | fecha programada | semana |
| H | semana | año |
| I | año | — |

**`movement` (movimientos): mismas columnas.** La columna A (posición) ahora es texto libre y **ya no se valida** contra el catálogo. Desaparece el error "La posición con código `<code>` no existe".

**`inactivate`**: sin cambios.

Hay que actualizar las plantillas Excel de altas que se descargan o documentan en el frontend.

---

## Dashboard

| Endpoint | Cambio |
|---|---|
| `GET /api/dashboard/summary` | Se eliminan `positions_total`, `positions_occupied`, `positions_vacant` |
| `GET /api/dashboard/employees` | Se eliminan `with_position`, `without_position` |
| `GET /api/dashboard/positions` | **Endpoint eliminado** (→ 404) |

---

## Catálogo de posiciones `/api/position`

- Las respuestas de `GET /api/position` y `GET /api/position/:id` ya **no** traen `employee`.
- `PATCH /api/position/:id` ya no se bloquea por "cuenta con un empleado asignado".
- El resto (crear, listar, carga Excel) no cambia.

---

## Permisos

Snapshot que se guarda al crear o editar un permiso:

| Campo de respuesta | Antes | Ahora |
|---|---|---|
| `employee.name` | `name + last_name` | Solo `name` |
| `employee.position` | Nombre de `pers_position` o `null` | `last_name` del empleado |
| `substitute.name` | `name + last_name` | Solo `name` |

Los permisos creados antes conservan su snapshot anterior.

---

## Checklist frontend

- [ ] Formulario crear/editar empleado: quitar el select de posición (`position_id`); el campo `lastName` pasa a llamarse "Posición" (input de texto, mín. 5 caracteres). Opcional: autocompletar con `/api/position`.
- [ ] Tablas y detalle de empleados: mostrar `last_name`/`position` como posición; quitar el uso de `position_id` y del texto "Sin posición asignada".
- [ ] Formulario de alta programada: quitar `position_id`; `lastName` = "Posición".
- [ ] Formulario de movimiento: reemplazar el select `position_id` por un input `position` (requerido).
- [ ] Edición de tareas: usar `position` (movimiento) o `lastName` (alta); no enviar `position_id`.
- [ ] Vista de tareas: leer `payload.position` y `previous.position`; ignorar `position_id` si aparece en tareas antiguas.
- [ ] Plantilla Excel de altas: nuevo orden de columnas (sin "posición" al inicio).
- [ ] Dashboard: quitar los widgets de posiciones ocupadas/vacantes, con/sin posición y la llamada a `/dashboard/positions`.
- [ ] Catálogo de posiciones: quitar la columna "empleado asignado".
- [ ] Permisos: el nombre mostrado ya no incluye apellidos; la posición viene de `last_name`.
