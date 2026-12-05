resource "random_password" "rds" {
  length  = 20
  special = false
}

resource "aws_secretsmanager_secret" "rds" {
  name                    = "mesacanete/rds/credentials"
  description             = "Credenciales privadas de Amazon RDS PostgreSQL para MesaCanete"
  recovery_window_in_days = 0
}

resource "aws_secretsmanager_secret_version" "rds" {
  secret_id = aws_secretsmanager_secret.rds.id
  secret_string = jsonencode({
    host     = aws_db_instance.postgres.address
    port     = tostring(aws_db_instance.postgres.port)
    dbname   = aws_db_instance.postgres.db_name
    username = aws_db_instance.postgres.username
    password = random_password.rds.result
  })
}
