# Caso de Negocio · MesaCañete

## 1. Problema y Usuarios

En la provincia de Cañete (San Vicente, Imperial, Lunahuaná, Cerro Azul, Asia y Mala), el turismo gastronómico crece cada fin de semana y feriado largo, pero la mayoría de restaurantes locales aún gestiona sus reservaciones de mesas por WhatsApp o llamadas telefónicas. Esto produce sobreventa de mesas en horas punta, pérdida de reservas por falta de confirmación inmediata y nula visibilidad de la disponibilidad real por distrito.

**MesaCañete** resuelve este problema mediante una plataforma web cloud-native en AWS que centraliza el catálogo de restaurantes de Cañete, el registro de comensales y la confirmación automática de mesas en tiempo real, escalando automáticamente ante picos de reservas en fines de semana y feriados.

**Usuarios del sistema:**
- **Comensales / Turistas:** consultan restaurantes por distrito, se registran y reservan mesas con confirmación inmediata.
- **Administradores de restaurantes:** registran nuevos locales, actualizan su disponibilidad de mesas y revisan reservas confirmadas o cancelaciones.

---

## 2. Casos de Uso (Demostrables de Punta a Punta)

1. **CU1 — Gestión de Restaurantes:** Registrar un nuevo restaurante en un distrito de Cañete y consultar la lista con mesas disponibles (`POST /api/restaurantes`, `GET /api/restaurantes`).
2. **CU2 — Registro de Clientes:** Registrar nuevos comensales y consultar el padrón de clientes (`POST /api/clientes`, `GET /api/clientes`).
3. **CU3 — Reservación de Mesa (flujo multi-microservicio):** Un cliente reserva una mesa en un restaurante. `reservas-service` consulta a `clientes-service` para validar al comensal, invoca a `restaurantes-service` para verificar y descontar una mesa disponible, y guarda la reserva confirmada en `reservas_schema`.
4. **CU4 — Consulta y Cancelación de Reservas:** Listar reservas confirmadas y cancelar una reserva (`DELETE /api/reservas/:id`), invocando nuevamente a `restaurantes-service` para devolver la mesa al inventario disponible.

---

## 3. Tabla de Microservicios

| Microservicio | Responsabilidad única | Endpoints principales | Esquema y datos propios (RDS) |
| :--- | :--- | :--- | :--- |
| `restaurantes-service` | Catálogo de restaurantes de Cañete y control de mesas disponibles | `GET /api/restaurantes`, `POST /api/restaurantes`, `PATCH /api/restaurantes/:id/mesas`, `GET /api/restaurantes/health` | `restaurantes_schema.restaurantes` |
| `clientes-service` | Registro y validación de comensales | `GET /api/clientes`, `GET /api/clientes/:id`, `POST /api/clientes`, `GET /api/clientes/health` | `clientes_schema.clientes` |
| `reservas-service` | Orquestación y persistencia de reservaciones (con HPA y CI/CD) | `GET /api/reservas`, `POST /api/reservas`, `DELETE /api/reservas/:id`, `GET /api/reservas/health` | `reservas_schema.reservas` |
