# Technical Report: Design, Infrastructure-as-Code Provisioning, and CI/CD Automation of Crestview Civic & Community Hub on AWS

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

## Executive Summary

This report documents the architecture, implementation, Infrastructure as Code (IaC) provisioning, automated testing, and Continuous Integration / Continuous Deployment (CI/CD) automation of **Crestview Civic & Community Hub**. Designed for community chapter coordination, operational notice publishing, policy document sharing, and stakeholder support ticketing, the system hosts a responsive multi-page web application on **Amazon S3**, runs a serverless backend on **AWS Lambda**, **Amazon API Gateway (HTTP API)**, and **Amazon DynamoDB**, provisions all infrastructure declaratively via **Terraform**, and automates verification and deployment through **GitHub Actions** using keyless **OpenID Connect (OIDC)** authentication.

---

## 1. Project Requirements & Cloud Architecture (Item One)

### 1.1 Project Background
Community organisations often depend on manual file transfers or static spreadsheets to share notices and policy manuals with regional chapters. That manual approach causes version inconsistencies, broken links, and security exposure from shared credentials. **Crestview Civic & Community Hub** eliminates manual deployment steps by pairing a serverless AWS stack with an automated Git-driven CI/CD pipeline.

### 1.2 Five Core Functional & Non-Functional Requirements
1. **Multi-Page Community Information & Notice Publishing (Functional):** Provide dedicated pages for overview (`index.html`), searchable/filterable notices (`notices.html`), policy document library (`library.html`), governance (`organisation.html`), and support ticketing (`support.html`).
2. **Persistent Serverless Data Storage (Functional):** Persist community notices and stakeholder support tickets in Amazon DynamoDB (`crestview-hub-prod-notices` and `crestview-hub-prod-tickets`) via an AWS Lambda + API Gateway backend.
3. **Release & Build Traceability (Functional):** Expose `release` (`1.0.0`) and `buildId` (`2026.12.11-001`) metadata in both the UI and `/build.json` for post-deployment verification.
4. **Reproducible Infrastructure as Code (Non-Functional):** Define all S3, DynamoDB, Lambda, API Gateway, and IAM OIDC resources declaratively in Terraform without manual console provisioning.
5. **Keyless Least-Privilege CI/CD (Non-Functional):** Authenticate GitHub Actions to AWS using OpenID Connect (`sts:AssumeRoleWithWebIdentity`) bound strictly to `mukasazack7-tech/Cloud_computing_exam` on `refs/heads/main`.

### 1.3 Cloud Architecture Overview

```text
Developer (Mukasa Zakalia) — Git, Node.js v24, Terraform v1.17.2
   |-- git push / PR --> GitHub (mukasazack7-tech/Cloud_computing_exam)
   |                        |-- verify.yml  -> node --test & terraform fmt/validate
   |                        '-- release.yml -> OIDC AssumeRole -> aws s3 sync app/
   '-- terraform apply --------------------> AWS (eu-north-1)
                                               |-- IAM OIDC Provider & crestview-hub-prod-gha-release
                                               |-- Amazon S3 (crestview-hub-prod-a22fa570)
                                               '-- API Gateway (vifzfidvya) -> Lambda -> DynamoDB
```

### 1.4 Justification of AWS Services and Tools

| Layer | Technology | Functionality, Automation & Cost Justification |
| :--- | :--- | :--- |
| **Frontend Hosting** | **Amazon S3 Static Website** | 11 nines durability, zero OS patching, native `index.html`/`404.html` routing, and versioning at pennies/month vs. ~$8–$15/month for EC2. |
| **Backend Compute** | **AWS Lambda (`nodejs22.x`)** | Serverless execution with built-in AWS SDK v3, automatic scaling, and zero idle cost. |
| **API Layer** | **API Gateway HTTP API** | Low-latency HTTPS routing with native CORS and `$default` auto-deploy. |
| **Database** | **Amazon DynamoDB (`PAY_PER_REQUEST`)** | Serverless NoSQL storage for notices and tickets with zero capacity planning and generous Free Tier. |
| **IaC & CI/CD** | **Terraform + GitHub Actions OIDC** | Reproducible HCL infrastructure, automated pre-deployment verification, and ephemeral STS credentials without static keys. |

---

## 2. Multi-Page Web Application & Serverless Backend (Item Two)

### 2.1 Multi-Page Frontend (`app/`)
Built with HTML5, CSS3 (`theme.css`), and modular JavaScript (`hub.js`, `config.js`):
- **Home (`index.html`):** Organisation mission, live hub stats, module cards, recent notices, and release/build badge.
- **Notices (`notices.html`):** Category filtering (`Operations`, `Workshops`, `Governance`), keyword search, priority badges, and DynamoDB-backed notice publishing.
- **Library (`library.html`):** Document filtering (`Manuals`, `Templates`, `Briefs`), search, inspection modal, and `.txt` brief download.
- **Organisation (`organisation.html`):** Governance overview, service hours, and interactive FAQ.
- **Support Desk (`support.html`):** Validated ticket submission form persisted to DynamoDB and live recent ticket list.

[IMAGE:screenshots/1.png|Figure 1: Live Crestview Civic & Community Hub Homepage]

[IMAGE:screenshots/2.png|Figure 2: Live Community Notice Board (notices.html)]

[IMAGE:screenshots/3.png|Figure 3: Live Policy & Resource Library (library.html)]

[IMAGE:screenshots/4.png|Figure 4: Live Stakeholder Support Desk (support.html)]

[IMAGE:screenshots/5.png|Figure 5: Live Release & Build Identifier (/build.json)]

### 2.2 Serverless Backend API (`backend/api.js`)
Implemented as `crestview-hub-prod-api` on AWS Lambda (`nodejs22.x`) behind API Gateway HTTP API (`https://vifzfidvya.execute-api.eu-north-1.amazonaws.com`), exposing `GET /api/status`, `GET /api/notices`, `POST /api/notices`, `GET /api/tickets`, and `POST /api/tickets`.

[IMAGE:screenshots/6.png|Figure 6: Live Backend API /api/status Response]

[IMAGE:screenshots/7.png|Figure 7: Live Backend API /api/notices Response from DynamoDB]

---

## 3. Infrastructure as Code Using Terraform (Item Three)

### 3.1 Terraform Configuration Structure
- `provider.tf`: Pins Terraform `>= 1.6.0`, `hashicorp/aws ~> 5.0`, `hashicorp/random ~> 3.6`, `hashicorp/archive ~> 2.4`, and sets `default_tags` (`Owner = "Mukasa Zakalia"`, `RegNo = "SEP24BCS-4516U-H"`).
- `storage.tf`: Provisions `aws_s3_bucket.hub_site` (`crestview-hub-prod-a22fa570`), versioning, public access block, static website configuration (`index.html`/`404.html`), and public read policy.
- `api.tf`: Provisions DynamoDB tables (`crestview-hub-prod-notices`, `crestview-hub-prod-tickets`), Lambda execution role, Lambda function (`crestview-hub-prod-api`), and API Gateway HTTP API (`vifzfidvya`).
- `iam_oidc.tf`: Configures `crestview-hub-prod-gha-release` IAM role with OIDC trust policy scoped to `repo:mukasazack7-tech/Cloud_computing_exam:ref:refs/heads/main`.

[IMAGE:screenshots/11.jpg|Figure 8: AWS S3 Console showing crestview-hub-prod-a22fa570]

[IMAGE:screenshots/12.png|Figure 9: AWS Lambda Console showing crestview-hub-prod-api]

[IMAGE:screenshots/13.png|Figure 10: AWS DynamoDB Console showing notices and tickets tables]

[IMAGE:screenshots/14.png|Figure 11: AWS API Gateway Console showing crestview-hub-prod-http]

### 3.2 Terraform Workflow Commands & State Management
| Command | Purpose |
| :--- | :--- |
| `terraform fmt -check -recursive` | Enforces canonical HCL formatting across all `.tf` files. |
| `terraform init` | Downloads AWS, Random, and Archive provider plugins and initializes state. |
| `terraform validate` | Validates HCL syntax and resource references locally. |
| `terraform plan -out=tfplan` | Previews exact additions, modifications, or deletions before applying. |
| `terraform apply tfplan` | Provisions/updates AWS resources and records state in `terraform.tfstate`. |

**State Protection:** `terraform.tfstate` contains sensitive resource ARNs and account metadata and is excluded from Git via `.gitignore` (`*.tfstate`, `*.tfstate.*`, `.terraform/`, `*.tfvars`, `api_bundle.zip`).

---

## 4. CI/CD Pipeline Using GitHub Actions & OIDC (Item Four)

- **CI Workflow (`.github/workflows/verify.yml`):** Runs on every push and pull request; executes `node --test tests/hub.test.js tests/api.test.js`, validates `app/build.json`, and runs `terraform fmt -check` and `terraform validate`.
- **CD Workflow (`.github/workflows/release.yml`):** Runs on pushes/merges to `main`; executes `precheck`, assumes `crestview-hub-prod-gha-release` via OIDC (`id-token: write`), syncs `app/` to S3, and verifies the live endpoint.

[IMAGE:screenshots/8.png|Figure 12: GitHub Repository (mukasazack7-tech/Cloud_computing_exam)]

[IMAGE:screenshots/9.png|Figure 13: GitHub Actions CI/CD Workflow Runs]

[IMAGE:screenshots/10.png|Figure 14: GitHub Actions Repository Variables Configuration]

[IMAGE:screenshots/15.png|Figure 15: AWS IAM Role crestview-hub-prod-gha-release Trust & Policy]

[IMAGE:screenshots/16.png|Figure 16: AWS IAM OIDC Identity Provider]

---

## 5. Testing and Verification (Item Five)

Using Node.js `node:test`, **8 automated tests** verify both frontend and backend functionality:
- `tests/hub.test.js` (4 tests): Notice filtering, library document filtering, ticket payload validation, `build.json` and multi-page HTML integrity.
- `tests/api.test.js` (4 tests): `/api/status`, `/api/notices` seeding, `POST /api/notices` validation/persistence, and `POST /api/tickets` validation/persistence.

```text
✔ GET /api/status returns ok
✔ GET /api/notices seeds initial notices when empty
✔ POST /api/notices validates and saves notice
✔ POST /api/tickets validates and saves ticket
✔ selectNotices filters by category and keyword
✔ selectDocuments filters by docType and keyword
✔ checkTicketPayload validates name, email, and description
✔ build.json and all multi-page HTML files are valid
tests 8 | pass 8 | fail 0
```

**Controlled Failure Handling:** Any failing unit test or invalid Terraform syntax causes `verify.yml` / `precheck` to exit `1`, blocking `publish` from deploying broken artifacts.

---

## 6. Security, Cost Considerations & Academic Integrity (Item Six)

- **Security:** Keyless OIDC authentication, branch-scoped IAM trust policy, least-privilege DynamoDB/S3 policies, and `.gitignore` protection for state files.
- **Cost:** Serverless S3 + Lambda + API Gateway + DynamoDB on-demand stays near **$0.00/month** within AWS Free Tier limits.
- **Academic Integrity:** Submitted individually by **Mukasa Zakalia (`SEP24BCS/4516U/H`)** for CNW 2203. AI-assisted tools were used for scaffolding, test design, and report structuring; all code, infrastructure, and live deployments were reviewed and verified by the student.
