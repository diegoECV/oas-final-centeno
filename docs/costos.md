# Registro de Créditos y Control de Costos AWS (AP10)

**Cuenta AWS:** `410614196100` (Free Plan) · **Región:** `us-east-2`  
**Etiquetas aplicadas a todos los recursos:** `Proyecto=AP10`, `Alumno=centeno-diego`  
**Alerta configurada:** AWS Budget a `$10.00 USD/mes` hacia `diego.centeno@vallegrande.edu.pe`.

## Registro de Sesiones en AWS

| Sesión | Fecha | Hora inicio | Hora destroy | Horas encendido | Saldo créditos inicio (USD) | Saldo créditos fin (USD) | Consumo estimado sesión | Observaciones |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | 2026-12-04 | 20:20 | *(al finalizar)* | ~2.0 h | ~$99.00 | ~$98.20 | ~$0.75 USD | Despliegue completo AP10, pruebas HPA/CI-CD/SNS, video y `terraform destroy` |

## Estimación Mensual 24/7 (AWS Pricing Calculator · `us-east-2` · 730 h/mes)

| Servicio AWS | Configuración | Costo mensual estimado (USD) |
| :--- | :--- | :---: |
| Amazon EKS Control Plane | 1 clúster v1.37 (soporte estándar) | $73.00 |
| Amazon EC2 (Node Group) | 2 nodos `c7i-flex.large` On-Demand | $123.52 |
| Amazon RDS PostgreSQL | `db.t4g.micro`, Single-AZ, 20 GB `gp3` | $14.34 |
| NAT Gateway | 1 NAT Gateway único + tráfico moderado | $33.08 |
| Application Load Balancer | 1 ALB internet-facing (~1 LCU) | $18.00 |
| S3 + CloudFront + ECR + Secrets Manager + SNS/CW | Frontend estático + 3 repos ECR + 1 secreto + 2 alarmas | $3.50 |
| **Total estimado 24/7** | **Equivalente a ~$8.85 USD/día (~$0.37/hora)** | **$265.44 USD/mes** |
