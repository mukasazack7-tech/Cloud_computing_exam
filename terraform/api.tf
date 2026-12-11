resource "aws_dynamodb_table" "notices" {
  name         = "${var.hub_name}-${var.stage}-notices"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "noticeId"

  attribute {
    name = "noticeId"
    type = "S"
  }
}

resource "aws_dynamodb_table" "tickets" {
  name         = "${var.hub_name}-${var.stage}-tickets"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "ticketId"

  attribute {
    name = "ticketId"
    type = "S"
  }
}

data "archive_file" "api_bundle" {
  type        = "zip"
  source_file = "${path.module}/../backend/api.js"
  output_path = "${path.module}/api_bundle.zip"
}

data "aws_iam_policy_document" "lambda_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "api_lambda" {
  name               = "${var.hub_name}-${var.stage}-api-role"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

resource "aws_iam_role_policy_attachment" "lambda_basic" {
  role       = aws_iam_role.api_lambda.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

data "aws_iam_policy_document" "api_db_access" {
  statement {
    effect = "Allow"
    actions = [
      "dynamodb:Scan",
      "dynamodb:GetItem",
      "dynamodb:PutItem",
      "dynamodb:Query"
    ]
    resources = [
      aws_dynamodb_table.notices.arn,
      aws_dynamodb_table.tickets.arn
    ]
  }
}

resource "aws_iam_role_policy" "api_db_access" {
  name   = "${var.hub_name}-${var.stage}-db-policy"
  role   = aws_iam_role.api_lambda.id
  policy = data.aws_iam_policy_document.api_db_access.json
}

resource "aws_lambda_function" "hub_api" {
  function_name    = "${var.hub_name}-${var.stage}-api"
  role             = aws_iam_role.api_lambda.arn
  handler          = "api.handler"
  runtime          = "nodejs22.x"
  filename         = data.archive_file.api_bundle.output_path
  source_code_hash = data.archive_file.api_bundle.output_base64sha256
  timeout          = 10

  environment {
    variables = {
      NOTICES_TABLE = aws_dynamodb_table.notices.name
      TICKETS_TABLE = aws_dynamodb_table.tickets.name
    }
  }
}

resource "aws_apigatewayv2_api" "hub_http" {
  name          = "${var.hub_name}-${var.stage}-http"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "OPTIONS"]
    allow_headers = ["Content-Type"]
    max_age       = 300
  }
}

resource "aws_apigatewayv2_integration" "hub_lambda" {
  api_id                 = aws_apigatewayv2_api.hub_http.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.hub_api.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "any" {
  api_id    = aws_apigatewayv2_api.hub_http.id
  route_key = "ANY /{proxy+}"
  target    = "integrations/${aws_apigatewayv2_integration.hub_lambda.id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.hub_http.id
  name        = "$default"
  auto_deploy = true
}

resource "aws_lambda_permission" "http_api" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.hub_api.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.hub_http.execution_arn}/*/*"
}
