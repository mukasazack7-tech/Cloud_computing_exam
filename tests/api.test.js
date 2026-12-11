const test = require("node:test");
const assert = require("node:assert/strict");
const { buildApiHandler } = require("../backend/api.js");

function mockCommands() {
  return {
    ScanCommand: class ScanCommand {
      constructor(input) {
        this.input = input;
      }
    },
    PutCommand: class PutCommand {
      constructor(input) {
        this.input = input;
      }
    }
  };
}

function mockDb() {
  const tables = { notices: [], tickets: [] };
  return {
    tables,
    async send(cmd) {
      const key = cmd.input.TableName.includes("tickets") ? "tickets" : "notices";
      if (cmd.constructor.name === "ScanCommand") return { Items: tables[key] };
      if (cmd.constructor.name === "PutCommand") {
        tables[key].push(cmd.input.Item);
        return {};
      }
      throw new Error("Unsupported command");
    }
  };
}

test("GET /api/status returns ok", async () => {
  const handler = buildApiHandler({ docClient: mockDb(), commands: mockCommands() });
  const res = await handler({ requestContext: { http: { method: "GET" } }, rawPath: "/api/status" });
  assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(res.body).ok, true);
});

test("GET /api/notices seeds initial notices when empty", async () => {
  const db = mockDb();
  const handler = buildApiHandler({ docClient: db, commands: mockCommands() });
  const res = await handler({ requestContext: { http: { method: "GET" } }, rawPath: "/api/notices" });
  assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(res.body).items.length, 4);
  assert.equal(db.tables.notices.length, 4);
});

test("POST /api/notices validates and saves notice", async () => {
  const db = mockDb();
  const handler = buildApiHandler({ docClient: db, commands: mockCommands() });
  const bad = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/api/notices",
    body: JSON.stringify({ headline: "No", details: "Short" })
  });
  assert.equal(bad.statusCode, 400);

  const ok = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/api/notices",
    body: JSON.stringify({
      headline: "Annual Civic Assembly",
      category: "governance",
      priority: "upcoming",
      details: "Members will convene online to review the 2027 budget."
    })
  });
  assert.equal(ok.statusCode, 201);
  assert.equal(db.tables.notices.length, 1);
});

test("POST /api/tickets validates and saves ticket", async () => {
  const db = mockDb();
  const handler = buildApiHandler({ docClient: db, commands: mockCommands() });
  const ok = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/api/tickets",
    body: JSON.stringify({
      name: "Mukasa Zakalia",
      email: "zakalia@example.org",
      department: "operations",
      description: "Requesting access to the chapter onboarding manual."
    })
  });
  assert.equal(ok.statusCode, 201);
  assert.equal(db.tables.tickets.length, 1);
});
