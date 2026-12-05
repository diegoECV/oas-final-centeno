# ADR-002: Base de Datos Amazon RDS PostgreSQL Privada con Esquemas Separados

- **Fecha:** 2026-12-04 · **Estado:** Aceptado

## Contexto
Los tres microservicios requieren persistencia relacional y aislamiento de datos (ningún microservicio debe leer directamente tablas de otro), manteniendo el consumo dentro de los créditos del plan gratuito de AWS.

## Opciones Evaluadas
1. **Tres instancias Amazon RDS separadas:** máximo aislamiento físico, pero triplica el costo (~$43 USD/mes) y consume más recursos.
2. **PostgreSQL dentro de EKS como StatefulSet:** reduce costo de RDS, pero exige administración manual de backups, parches y no cumple el requisito de base de datos gestionada en Amazon RDS.
3. **Una instancia Amazon RDS PostgreSQL 16 (`db.t4g.micro`, Single-AZ, 20 GB `gp3`, privada) con esquemas lógicos separados:** cada microservicio opera exclusivamente sobre su esquema (`restaurantes_schema`, `clientes_schema`, `reservas_schema`).

## Decisión
Se eligió la **Opción 3**: Amazon RDS PostgreSQL `db.t4g.micro` en subredes privadas (`Publicly accessible: No`), con Security Group restringido exclusivamente al puerto `5432` desde el Security Group de los nodos EKS, y credenciales gestionadas en **AWS Secrets Manager** sincronizadas vía **External Secrets Operator**.

## Consecuencias y Costo
- **Positivas:** Servicio administrado sin exposición a Internet, aislamiento lógico de datos por microservicio y cero credenciales en Git.
- **Negativas:** Al ser `Single-AZ`, una falla de zona de disponibilidad provocaría breve indisponibilidad; aceptable para entorno académico con presupuesto acotado.
- **Costo:** ~$14.34 USD/mes encendido 24/7 (`db.t4g.micro` + 20 GB `gp3`) + $0.40 USD/mes del secreto en Secrets Manager.
