output "site_bucket" {
  value = aws_s3_bucket.hub_site.id
}

output "site_url" {
  value = "http://${aws_s3_bucket_website_configuration.hub_site.website_endpoint}"
}

output "api_url" {
  value = aws_apigatewayv2_api.hub_http.api_endpoint
}

output "lambda_name" {
  value = aws_lambda_function.hub_api.function_name
}

output "oidc_role_arn" {
  value = aws_iam_role.gha_release.arn
}
