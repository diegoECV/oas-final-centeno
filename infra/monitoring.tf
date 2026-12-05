# Tema SNS + Suscripcion por correo para alarmas de CloudWatch
resource "aws_sns_topic" "alerts" {
  name = "${var.cluster_name}-alerts"
}

resource "aws_sns_topic_subscription" "email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

# Alarma 1: CPU alta en Amazon RDS PostgreSQL
resource "aws_cloudwatch_metric_alarm" "rds_cpu_high" {
  alarm_name          = "mesacanete-rds-cpu-high"
  alarm_description   = "Alerta cuando el CPU de RDS PostgreSQL supera el 70% durante 1 minuto"
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 1
  metric_name         = "CPUUtilization"
  namespace           = "AWS/RDS"
  period              = 60
  statistic           = "Average"
  threshold           = 70
  treat_missing_data  = "notBreaching"

  dimensions = {
    DBInstanceIdentifier = aws_db_instance.postgres.identifier
  }

  alarm_actions = [aws_sns_topic.alerts.arn]
  ok_actions    = [aws_sns_topic.alerts.arn]
}

# Alarma 2: Conexiones elevadas en Amazon RDS PostgreSQL
resource "aws_cloudwatch_metric_alarm" "rds_connections_high" {
  alarm_name          = "mesacanete-rds-connections-high"
  alarm_description   = "Alerta cuando RDS supera 50 conexiones simultaneas"
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 1
  metric_name         = "DatabaseConnections"
  namespace           = "AWS/RDS"
  period              = 60
  statistic           = "Average"
  threshold           = 50
  treat_missing_data  = "notBreaching"

  dimensions = {
    DBInstanceIdentifier = aws_db_instance.postgres.identifier
  }

  alarm_actions = [aws_sns_topic.alerts.arn]
  ok_actions    = [aws_sns_topic.alerts.arn]
}

# Alarma 3: Errores HTTP 5XX en el Application Load Balancer (activa al vincular ALB)
resource "aws_cloudwatch_metric_alarm" "alb_5xx_errors" {
  count               = var.alb_arn_suffix != "" ? 1 : 0
  alarm_name          = "mesacanete-alb-5xx-errors"
  alarm_description   = "Alerta cuando el ALB registra al menos 1 error HTTP 5XX del backend"
  comparison_operator = "GreaterThanOrEqualToThreshold"
  evaluation_periods  = 1
  metric_name         = "HTTPCode_Target_5XX_Count"
  namespace           = "AWS/ApplicationELB"
  period              = 60
  statistic           = "Sum"
  threshold           = 1
  treat_missing_data  = "notBreaching"

  dimensions = {
    LoadBalancer = var.alb_arn_suffix
  }

  alarm_actions = [aws_sns_topic.alerts.arn]
  ok_actions    = [aws_sns_topic.alerts.arn]
}
