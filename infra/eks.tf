module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "~> 20.24"

  cluster_name    = var.cluster_name
  cluster_version = var.kubernetes_version

  vpc_id     = module.vpc.vpc_id
  subnet_ids = module.vpc.private_subnets

  cluster_endpoint_public_access           = true
  enable_cluster_creator_admin_permissions = true
  enable_irsa                              = true

  cluster_enabled_log_types = ["api", "audit", "authenticator"]

  cluster_addons = {
    coredns    = { most_recent = true }
    kube-proxy = { most_recent = true }
    vpc-cni    = { most_recent = true }
    amazon-cloudwatch-observability = {
      most_recent              = true
      service_account_role_arn = module.cloudwatch_irsa_role.iam_role_arn
    }
  }

  eks_managed_node_groups = {
    mesacanete_nodes = {
      name           = "mesa-nodes"
      ami_type       = "AL2023_x86_64_STANDARD"
      instance_types = [var.node_instance_type]
      subnet_ids     = module.vpc.private_subnets

      min_size     = 1
      desired_size = 2
      max_size     = 3

      capacity_type = "ON_DEMAND"
      disk_size     = 20
    }
  }

  access_entries = {
    github_actions = {
      principal_arn = aws_iam_role.github_actions.arn
      policy_associations = {
        admin = {
          policy_arn = "arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy"
          access_scope = {
            type       = "namespace"
            namespaces = ["mesacanete-prod"]
          }
        }
      }
    }
  }
}
