output "cluster_name" {
  value = module.eks.cluster_name
}

output "vpc_id" {
  value = module.vpc.vpc_id
}

output "rds_endpoint" {
  value = aws_db_instance.postgres.address
}

output "rds_publicly_accessible" {
  value = aws_db_instance.postgres.publicly_accessible
}

output "secrets_manager_secret_name" {
  value = aws_secretsmanager_secret.rds.name
}

output "ecr_repositories" {
  value = { for k, v in aws_ecr_repository.services : k => v.repository_url }
}

output "frontend_bucket_name" {
  value = aws_s3_bucket.frontend.bucket
}

output "cloudfront_domain_name" {
  value = aws_cloudfront_distribution.frontend.domain_name
}

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.frontend.id
}

output "lb_controller_role_arn" {
  value = module.lb_controller_irsa_role.iam_role_arn
}

output "eso_role_arn" {
  value = module.eso_irsa_role.iam_role_arn
}

output "github_actions_role_arn" {
  value = aws_iam_role.github_actions.arn
}

output "sns_topic_arn" {
  value = aws_sns_topic.alerts.arn
}
