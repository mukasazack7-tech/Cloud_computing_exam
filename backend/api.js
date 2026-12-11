const crypto = require("node:crypto");

const INITIAL_NOTICES = [
  {
    noticeId: "ntc-1",
    headline: "Regional Chapter Coordination Meeting",
    category: "operations",
    priority: "upcoming",
    publishedDate: "2026-12-10",
    details: "All regional coordinators will meet online at 10:00 EAT to finalize Q1 2027 community outreach targets."
  },
  {
    noticeId: "ntc-2",
    headline: "Civic Digital Literacy Workshop Series",
    category: "workshops",
    priority: "upcoming",
    publishedDate: "2026-12-12",
    details: "Three-day practical training on cloud collaboration, online safety, and public data tools."
  },
  {
    noticeId: "ntc-3",
    headline: "Updated Procurement & Transparency Charter",
    category: "governance",
    priority: "urgent",
    publishedDate: "2026-12-08",
    details: "All chapter leads must acknowledge the updated 2026 transparency guidelines prior to grant disbursement."
  },
  {
    noticeId: "ntc-4",
    headline: "Crestview Serverless Hub Deployed on AWS",
    category: "operations",
    priority: "advisory",
    publishedDate: "2026-12-11",
    details: "Crestview Hub now runs on S3, API Gateway, AWS Lambda, and DynamoDB with automated GitHub Actions CI/CD."
  }
];

function respond(statusCode, payload) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    },
    body: JSON.stringify(payload)
  };
}

function getClient(deps) {
  if (deps.docClient) return deps.docClient;
  const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
  const { DynamoDBDocumentClient } = require("@aws-sdk/lib-dynamodb");
  return DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION || "eu-north-1" }));
}

function buildApiHandler(deps = {}) {
  const noticesTable = deps.noticesTable || process.env.NOTICES_TABLE || "crestview-notices";
  const ticketsTable = deps.ticketsTable || process.env.TICKETS_TABLE || "crestview-tickets";

  return async function handler(event) {
    const method = (event.requestContext?.http?.method || event.httpMethod || "GET").toUpperCase();
    const path = event.rawPath || event.path || "/";

    if (method === "OPTIONS") return respond(204, {});

    const docClient = getClient(deps);
    const { ScanCommand, PutCommand } = deps.commands || require("@aws-sdk/lib-dynamodb");

    try {
      if (method === "GET" && path === "/api/status") {
        return respond(200, { ok: true, service: "crestview-hub-api", time: new Date().toISOString() });
      }

      if (method === "GET" && path === "/api/notices") {
        const res = await docClient.send(new ScanCommand({ TableName: noticesTable }));
        let items = res.Items || [];
        if (items.length === 0) {
          for (const seed of INITIAL_NOTICES) {
            await docClient.send(new PutCommand({ TableName: noticesTable, Item: seed }));
          }
          items = [...INITIAL_NOTICES];
        }
        items.sort((a, b) => String(b.publishedDate).localeCompare(String(a.publishedDate)));
        return respond(200, { items });
      }

      if (method === "POST" && path === "/api/notices") {
        const body = JSON.parse(event.body || "{}");
        const headline = String(body.headline || "").trim();
        const category = String(body.category || "operations").trim().toLowerCase();
        const priority = String(body.priority || "advisory").trim().toLowerCase();
        const details = String(body.details || "").trim();

        if (headline.length < 4 || details.length < 10) {
          return respond(400, { error: "Headline (4+ chars) and details (10+ chars) are required." });
        }
        if (!["operations", "workshops", "governance"].includes(category)) {
          return respond(400, { error: "Invalid category." });
        }

        const item = {
          noticeId: `ntc-${crypto.randomUUID().slice(0, 8)}`,
          headline,
          category,
          priority,
          details,
          publishedDate: new Date().toISOString().slice(0, 10),
          createdAt: new Date().toISOString()
        };
        await docClient.send(new PutCommand({ TableName: noticesTable, Item: item }));
        return respond(201, { item });
      }

      if (method === "GET" && path === "/api/tickets") {
        const res = await docClient.send(new ScanCommand({ TableName: ticketsTable }));
        const items = (res.Items || []).sort((a, b) =>
          String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
        );
        return respond(200, { items: items.slice(0, 10) });
      }

      if (method === "POST" && path === "/api/tickets") {
        const body = JSON.parse(event.body || "{}");
        const name = String(body.name || "").trim();
        const email = String(body.email || "").trim();
        const department = String(body.department || "operations").trim();
        const description = String(body.description || "").trim();

        if (name.length < 2) return respond(400, { error: "Name must be at least 2 characters." });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respond(400, { error: "Invalid email." });
        if (description.length < 10) return respond(400, { error: "Description must be 10+ characters." });

        const item = {
          ticketId: `tkt-${crypto.randomUUID().slice(0, 8)}`,
          name,
          email,
          department,
          description,
          createdDate: new Date().toISOString().slice(0, 10),
          createdAt: new Date().toISOString()
        };
        await docClient.send(new PutCommand({ TableName: ticketsTable, Item: item }));
        return respond(201, { item });
      }

      return respond(404, { error: "Endpoint not found" });
    } catch (err) {
      return respond(500, { error: err.message || "Server error" });
    }
  };
}

exports.buildApiHandler = buildApiHandler;
exports.handler = buildApiHandler();
