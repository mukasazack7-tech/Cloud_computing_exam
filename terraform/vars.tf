variable "aws_region" {
  description = "AWS region for Crestview Hub infrastructure."
  type        = string
  default     = "eu-north-1"
}

variable "hub_name" {
  description = "Project prefix for resource naming."
  type        = string
  default     = "crestview-hub"
}

variable "stage" {
  description = "Deployment stage."
  type        = string
  default     = "prod"
}

variable "github_repo" {
  description = "GitHub repository in 'owner/repo' format for OIDC deployment."
  type        = string
  default     = "YOUR_GITHUB_USERNAME/YOUR_REPO_NAME"
}

variable "deploy_branch" {
  description = "Branch permitted to assume the OIDC role."
  type        = string
  default     = "main"
}

variable "create_oidc_provider" {
  description = "Set to false if the target AWS account already has token.actions.githubusercontent.com."
  type        = bool
  default     = true
}
