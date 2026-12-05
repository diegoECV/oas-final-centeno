resource "aws_db_subnet_group" "postgres" {
  name       = "${var.cluster_name}-rds-subnets"
  subnet_ids = module.vpc.private_subnets
}

resource "aws_security_group" "rds" {
  name        = "${var.cluster_name}-rds-sg"
  description = "Permite trafico PostgreSQL 5432 exclusivamente desde los nodos privados de EKS"
  vpc_id      = module.vpc.vpc_id

  ingress {
    description     = "PostgreSQL desde nodos EKS"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [module.eks.node_security_group_id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_instance" "postgres" {
  identifier     = "${var.cluster_name}-db"
  engine         = "postgres"
  engine_version = "16.11"
  instance_class = var.rds_instance_class

  allocated_storage = 20
  storage_type      = "gp3"
  storage_encrypted = true

  db_name  = "mesacanete"
  username = "mesaadmin"
  password = random_password.rds.result

  db_subnet_group_name   = aws_db_subnet_group.postgres.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  multi_az            = false
  publicly_accessible = false

  # Evita dejar snapshots huerfanos al ejecutar terraform destroy
  backup_retention_period  = 0
  skip_final_snapshot      = true
  delete_automated_backups = true
  apply_immediately        = true
}
