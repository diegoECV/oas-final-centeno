# MesaCañete · Arquitectura Cloud de Microservicios en AWS (S13 | AP10)

**Estudiante:** Diego Edmilson Centeno Vivas  
**Curso:** OAS – Orquestadores y Automatización de Software  
**Caso de negocio:** Plataforma de reservación de mesas para restaurantes en toda la provincia de Cañete  
**Video demostrativo (6–8 min):** *(Pendiente de insertar enlace de YouTube no listado / Google Drive)*

---

## Estructura del Repositorio

```text
oas-final-centeno/
├── services/
│   ├── restaurantes-service/   # Catálogo de restaurantes y mesas disponibles (:3001)
│   ├── clientes-service/       # Padrón de comensales (:3002)
│   └── reservas-service/       # Orquestación de reservas + HPA + CI/CD (:3003)
├── frontend/                   # SPA estática en S3 privado + CloudFront (OAC)
├── docker-compose.yml          # Ejecución completa en local con PostgreSQL 16
├── infra/                      # 100 % Terraform (estado remoto S3 con use_lockfile)
├── k8s/                        # Manifiestos EKS, ExternalSecret, ALB Ingress y HPA
├── .github/workflows/          # Pipeline CI/CD con GitHub Actions + OIDC
├── docs/
│   ├── caso.md                 # Caso de negocio, casos de uso y tabla de servicios
│   ├── costos.md               # Registro de créditos y AWS Pricing Calculator
│   ├── arquitectura.drawio     # Diagrama editable con iconos oficiales de AWS
│   ├── arquitectura.png        # Imagen exportada del diagrama
│   ├── adr/                    # 3 Registros de Decisión de Arquitectura (ADR)
│   └── informe.pdf             # Informe técnico final (<= 15 páginas)
└── README.md
```

---

## 1. Prueba Local sin Costo (Docker Compose)

```bash
docker compose up -d --build
docker compose ps
# Abrir http://localhost:8088 y probar los 4 casos de uso
docker compose down -v
```

---

## 2. Despliegue Completo en AWS (`us-east-2`)

```bash
# 1. Aprovisionar VPC, EKS, RDS privado, ECR, S3+CloudFront, Secrets Manager, IAM/OIDC y SNS
terraform -chdir=infra init
terraform -chdir=infra apply -auto-approve

# 2. Conectar kubectl e instalar complementos (metrics-server, ALB Controller, External Secrets)
aws eks update-kubeconfig --region us-east-2 --name mesacanete-eks-centeno
helm upgrade --install metrics-server metrics-server/metrics-server -n kube-system --wait
helm upgrade --install aws-load-balancer-controller eks/aws-load-balancer-controller -n kube-system ...
helm upgrade --install external-secrets external-secrets/external-secrets -n external-secrets --create-namespace --wait

# 3. Subir imágenes v1.0.0 a ECR y aplicar manifiestos K8s
kubectl apply -f k8s/

# 4. Conectar /api/* en CloudFront al ALB y subir frontend al bucket S3 privado
ALB_DNS=$(kubectl get ingress mesacanete-ingress -n mesacanete-prod -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')
ALB_SUFFIX=$(aws elbv2 describe-load-balancers --region us-east-2 --query "LoadBalancers[?DNSName=='${ALB_DNS}'].LoadBalancerArn" --output text | sed 's|.*loadbalancer/||')
terraform -chdir=infra apply -auto-approve -var="alb_dns_name=${ALB_DNS}" -var="alb_arn_suffix=${ALB_SUFFIX}"
aws s3 cp frontend/index.html s3://mesacanete-frontend-410614196100-us-east-2/index.html
```

---

## 3. Destrucción Completa (Sin Recursos Huérfanos)

```bash
kubectl delete ingress mesacanete-ingress -n mesacanete-prod --ignore-not-found
kubectl delete namespace mesacanete-prod --ignore-not-found
sleep 60
terraform -chdir=infra destroy -auto-approve
# Verificar consola vacía: EKS, RDS (+ snapshots), ALB, NAT Gateway, EBS y CloudFront
```
