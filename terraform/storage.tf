resource "random_id" "suffix" {
  byte_length = 4
}

resource "aws_s3_bucket" "hub_site" {
  bucket        = "${var.hub_name}-${var.stage}-${random_id.suffix.hex}"
  force_destroy = false
}

resource "aws_s3_bucket_versioning" "hub_site" {
  bucket = aws_s3_bucket.hub_site.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "hub_site" {
  bucket                  = aws_s3_bucket.hub_site.id
  block_public_acls       = true
  ignore_public_acls      = true
  block_public_policy     = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_website_configuration" "hub_site" {
  bucket = aws_s3_bucket.hub_site.id

  index_document {
    suffix = "index.html"
  }

  error_document {
    key = "404.html"
  }
}

data "aws_iam_policy_document" "site_read" {
  statement {
    sid       = "AllowPublicStaticRead"
    effect    = "Allow"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.hub_site.arn}/*"]

    principals {
      type        = "*"
      identifiers = ["*"]
    }
  }
}

resource "aws_s3_bucket_policy" "hub_site" {
  bucket     = aws_s3_bucket.hub_site.id
  policy     = data.aws_iam_policy_document.site_read.json
  depends_on = [aws_s3_bucket_public_access_block.hub_site]
}
