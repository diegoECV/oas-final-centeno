variable "aws_region" {
  description = "Región AWS donde se despliega MesaCañete"
  type        = string
  default     = "us-east-2"
}

variable "cluster_name" {
  description = "Nombre del clúster Amazon EKS"
  type        = string
  default     = "mesacanete-eks-centeno"
}

variable "kubernetes_version" {
  description = "Versión de Kubernetes con soporte estándar vigente en EKS"
  type        = string
  default     = "1.37"
}

variable "vpc_cidr" {
  description = "Bloque CIDR de la VPC"
  type        = string
  default     = "10.10.0.0/16"
}

variable "node_instance_type" {
  description = "Tipo de nodo elegible en capa gratuita (t3.small o c7i-flex.large)"
  type        = string
  default     = "c7i-flex.large"

  validation {
    condition     = contains(["t3.small", "c7i-flex.large"], var.node_instance_type)
    error_message = "Solo se permiten t3.small o c7i-flex.large."
  }
}

variable "rds_instance_class" {
  description = "Clase de instancia Amazon RDS PostgreSQL (capa gratuita)"
  type        = string
  default     = "db.t4g.micro"
}

variable "project_tag" {
  type    = string
  default = "AP10"
}

variable "student_tag" {
  type    = string
  default = "centeno-diego"
}

variable "github_repo" {
  type    = string
  default = "diegoECV/oas-final-centeno"
}

variable "alert_email" {
  description = "Correo para alertas CloudWatch SNS y AWS Budget"
  type        = string
  default     = "diego.centeno@vallegrande.edu.pe"
}

variable "alb_dns_name" {
  description = "DNS del ALB creado por el Ingress de Kubernetes (para conectar /api/* en CloudFront)"
  type        = string
  default     = ""
}

variable "alb_arn_suffix" {
  description = "ARN suffix del ALB (app/...) para la alarma CloudWatch de errores 5XX"
  type        = string
  default     = ""
}
