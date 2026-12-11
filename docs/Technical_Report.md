# Technical Report: Design and Automated Cloud Deployment of the Crestview Civic & Community Hub

**University:** Universal Technology and Management University (UTAMU)  
**School:** Technology, Computing and Engineering  
**Programme:** BSc. Computer Science (Year 3, Semester 2)  
**Course Code & Title:** CNW 2203 — Cloud Computing Project Examination  
**Student Name:** Mukasa Zakalia  
**Registration Number:** SEP24BCS/4516U/H  
**Submission Date:** December 2026  
**GitHub Repository URL:** `https://github.com/mukasazack7-tech/Cloud_computing_exam`  
**Deployed Application URL:** `http://crestview-hub-prod-a22fa570.s3-website.eu-north-1.amazonaws.com`  
**Backend API URL:** `https://vifzfidvya.execute-api.eu-north-1.amazonaws.com`  

---

## 1. Project Requirements & Cloud Architecture (Item One)

### 1.1 Background
Community-based organisations require a reliable, low-cost digital platform to coordinate regional chapters, broadcast operational bulletins, share policy manuals, and manage stakeholder support requests. Manual server administration and ad-hoc FTP uploads introduce human error and downtime. **Crestview Civic & Community Hub** solves this using a serverless AWS architecture provisioned declaratively with Terraform and delivered automatically via GitHub Actions.

### 1.2 Five Core Requirements
1. **Multi-Page Community Information & Notice Publishing (Functional):** Provide dedicated pages for overview (`index.html`), searchable/filterable notices (`notices.html`), policy document library (`library.html`), governance (`organisation.html`), and support ticketing (`support.html`).
2. **Persistent Serverless Data Storage (Functional):** Persist community notices and stakeholder support tickets in Amazon DynamoDB via an AWS Lambda + API Gateway backend.
3. **Release & Build Traceability (Functional):** Expose `release` and `buildId` metadata in the UI footer/hero and `/build.json` for post-deployment verification.
4. **Reproducible Infrastructure as Code (Non-Functional):** Define all S3, DynamoDB, Lambda, API Gateway, and IAM OIDC resources in Terraform without manual console provisioning.
5. **Keyless Least-Privilege CI/CD (Non-Functional):** Authenticate GitHub Actions to AWS using OpenID Connect (`sts:AssumeRoleWithWebIdentity`) bound to the target repository and `main` branch.

### 1.3 Architecture & Tool Justification
- **Amazon S3 Static Website Hosting:** Eliminates OS patching, scales automatically, and costs pennies per month.
- **AWS Lambda + API Gateway HTTP API + DynamoDB (`PAY_PER_REQUEST`):** True serverless pay-per-use backend with zero idle cost.
- **Terraform & GitHub Actions + OIDC:** Enforces code formatting, validation, and automated testing before deploying with temporary STS credentials.

---

## 2. Multi-Page Web Application & Serverless Backend (Item Two)
- **Frontend (`app/`):** Built in HTML5, CSS3 (`theme.css`), and modular JavaScript (`hub.js`, `config.js`) with an emerald/slate visual system.
- **Backend (`backend/api.js`):** Node.js 22.x Lambda function exposing `/api/status`, `/api/notices`, and `/api/tickets` backed by `crestview-hub-prod-notices` and `crestview-hub-prod-tickets` in DynamoDB.

---

## 3. Infrastructure as Code with Terraform (Item Three)
- `provider.tf`: Configures Terraform `>= 1.6.0`, AWS provider `~> 5.0`, and `default_tags` (`Owner = "Mukasa Zakalia"`, `RegNo = "SEP24BCS-4516U-H"`).
- `storage.tf`: Configures S3 bucket, versioning, public access block, website routing (`index.html` / `404.html`), and read-only bucket policy.
- `api.tf`: Provisions DynamoDB tables, Lambda execution role, Lambda function, and API Gateway HTTP API.
- `iam_oidc.tf`: Provisions the GitHub OIDC provider and least-privilege `crestview-hub-prod-gha-release` role.
- **State Security:** `.gitignore` excludes `*.tfstate`, `*.tfstate.*`, `.terraform/`, `*.tfvars`, and `api_bundle.zip`.

---

## 4. CI/CD Pipeline with GitHub Actions & OIDC (Item Four)
- `.github/workflows/verify.yml`: Runs `node --test tests/hub.test.js tests/api.test.js`, `build.json` validation, `terraform fmt -check`, and `terraform validate`.
- `.github/workflows/release.yml`: Re-runs verification (`precheck`), assumes the AWS IAM role via OIDC (`id-token: write`), syncs `app/` to S3, and verifies the live site.

---

## 5. Testing & Verification (Item Five)
- **8/8 Automated Tests Passed:** `tests/hub.test.js` (4 frontend/structure tests) and `tests/api.test.js` (4 Lambda/DynamoDB handler tests).
- **Controlled Failure Handling:** Any failing test or Terraform syntax error causes `verify.yml` / `precheck` to exit `1`, blocking `publish` from deploying to AWS.

---

## 6. Security, Cost & Academic Integrity (Item Six)
Submitted individually by **Mukasa Zakalia (`SEP24BCS/4516U/H`)** for CNW 2203. AI-assisted tools were used for scaffolding, test generation, and report drafting, with all code and deployments verified by the student.
