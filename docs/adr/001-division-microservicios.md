# ADR-001: División de Microservicios y Fronteras de Dominio

- **Fecha:** 2026-12-04 · **Estado:** Aceptado

## Contexto
MesaCañete necesita administrar restaurantes por distrito, comensales y reservaciones de mesas en horarios punta sin que un pico de consultas de reservas degrade la administración de locales o clientes.

## Opciones Evaluadas
1. **Monolito único en Node.js:** despliegue más simple, pero obliga a escalar todo el sistema ante picos de reservas y acopla las tablas en un solo despliegue.
2. **Tres microservicios por subdominio (`restaurantes-service`, `clientes-service`, `reservas-service`):** separa responsabilidades claras, permite escalar independientemente `reservas-service` con HPA y mantiene APIs REST cohesivas.
3. **Cinco o más microservicios granulares (incluyendo notificaciones y reseñas):** incrementa innecesariamente la memoria del clúster y el costo operativo para el alcance del proyecto.

## Decisión
Se adoptó la **Opción 2**: tres microservicios independientes en Node.js con Express, comunicados internamente mediante Services `ClusterIP` de Kubernetes (`reservas-service` invoca a `clientes-service` y `restaurantes-service` por HTTP).

## Consecuencias y Costo
- **Positivas:** Despliegues y escalado independientes (HPA exclusivo en `reservas-service`), aislamiento de fallos y contratos REST claros.
- **Negativas:** Introduce latencia de red interna (~2–5 ms) y exige manejo de errores HTTP entre servicios.
- **Costo:** 3 repositorios ECR privados (~$0.30/mes) y ~300m CPU / 384 MiB RAM en requests totales dentro de los 2 nodos EKS existentes ($0 adicional en cómputo base).
