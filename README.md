# Crestview Civic & Community Hub — CNW 2203 Cloud Computing Project

**Student:** Mukasa Zakalia  
**Registration Number:** SEP24BCS/4516U/H  
**Course:** CNW 2203 — Cloud Computing Project Examination (UTAMU)  

---

## Overview

**Crestview Civic & Community Hub** is a multi-page, serverless cloud portal built for community chapter coordination, notice publishing, document distribution, and stakeholder support ticketing.

- **Frontend (`app/`):** Multi-page static web application (`index.html`, `notices.html`, `library.html`, `organisation.html`, `support.html`, `404.html`) hosted on **Amazon S3**.
- **Backend (`backend/api.js`):** Serverless Node.js 22 **AWS Lambda** API exposed via **Amazon API Gateway HTTP API** (`/api/status`, `/api/notices`, `/api/tickets`).
- **Database:** **Amazon DynamoDB** (`crestview-hub-prod-notices` and `crestview-hub-prod-tickets`, `PAY_PER_REQUEST`).
- **IaC (`terraform/`):** Declarative Terraform (`provider.tf`, `vars.tf`, `storage.tf`, `api.tf`, `iam_oidc.tf`, `outputs.tf`).
- **CI/CD (`.github/workflows/`):** `verify.yml` (CI tests & Terraform checks) and `release.yml` (OIDC-authenticated S3 deployment).

---

## Running Tests Locally

```bash
node --test tests/hub.test.js tests/api.test.js
```

---

## Provisioning Infrastructure (Terraform)

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
# Edit github_repo in terraform.tfvars
terraform fmt -check -recursive
terraform init
terraform validate
terraform plan -out=tfplan
terraform apply tfplan
```

---

## Academic Integrity

Submitted individually by **Mukasa Zakalia (`SEP24BCS/4516U/H`)**. AI-assisted tools were used for scaffolding, test generation, and documentation drafting, with all code and deployments reviewed and verified by the student.
