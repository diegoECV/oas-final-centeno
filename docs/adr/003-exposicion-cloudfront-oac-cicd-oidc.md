# ADR-003: Exposición con CloudFront (OAC) + ALB y CI/CD con GitHub Actions OIDC

- **Fecha:** 2026-12-04 · **Estado:** Aceptado

## Contexto
La aplicación requiere servir un frontend estático de forma segura desde un bucket S3 privado, consumir las 3 APIs del clúster EKS bajo un mismo dominio sin problemas de CORS y desplegar cambios desde GitHub sin almacenar llaves de acceso permanentes de AWS.

## Opciones Evaluadas
1. **Servir frontend en S3 público + llamadas directas al ALB:** expone el bucket S3 públicamente, carece de HTTPS/CDN y obliga a gestionar CORS entre dos dominios.
2. **CloudFront con Origin Access Control (OAC) frente a S3 privado + comportamiento `/api/*` hacia el ALB, y GitHub Actions con OIDC:** unifica frontend y APIs bajo un único dominio HTTPS `*.cloudfront.net`, mantiene S3 privado y elimina credenciales estáticas en CI/CD.

## Decisión
Se seleccionó la **Opción 2**: distribución de CloudFront con OAC hacia el bucket S3 privado para `/*` y comportamiento sin caché (`CachingDisabled`) en `/api/*` apuntando al ALB Ingress de EKS; además de un pipeline de GitHub Actions que asume un rol IAM de mínimo privilegio mediante **OIDC**.

## Consecuencias y Costo
- **Positivas:** HTTPS automático en `*.cloudfront.net`, menor latencia global para archivos estáticos, cero llaves `AKIA...` en GitHub y seguridad de extremo a extremo.
- **Negativas:** El tiempo de creación/eliminación de CloudFront añade ~4–6 minutos al ciclo de `terraform apply` y `destroy`.
- **Costo:** CloudFront incluye 1 TB/mes en capa gratuita (~$0 USD en pruebas); ALB ~$18 USD/mes 24/7; OIDC e IAM $0 USD.
