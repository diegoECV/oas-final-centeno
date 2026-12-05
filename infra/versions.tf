terraform {
  required_version = ">= 1.10.0"

  backend "s3" {
    bucket       = "mesacanete-tfstate-410614196100-us-east-2"
    key          = "ap10/terraform.tfstate"
    region       = "us-east-2"
    encrypt      = true
    use_lockfile = true
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.65"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Proyecto    = var.project_tag
      Alumno      = var.student_tag
      ManagedBy   = "Terraform"
      Application = "MesaCanete"
    }
  }
}
