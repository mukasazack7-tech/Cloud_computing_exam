const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  SEED_NOTICES,
  LIBRARY_DOCS,
  selectNotices,
  selectDocuments,
  checkTicketPayload
} = require("../app/hub.js");

const APP_DIR = path.join(__dirname, "..", "app");

test("selectNotices filters by category and keyword", () => {
  assert.equal(selectNotices(SEED_NOTICES, "all", "").length, SEED_NOTICES.length);
  const workshops = selectNotices(SEED_NOTICES, "workshops", "");
  assert.ok(workshops.every((n) => n.category === "workshops"));
  const searched = selectNotices(SEED_NOTICES, "all", "Procurement");
  assert.equal(searched.length, 1);
  assert.equal(searched[0].noticeId, "ntc-3");
});

test("selectDocuments filters by docType and keyword", () => {
  const manuals = selectDocuments(LIBRARY_DOCS, "manual", "");
  assert.equal(manuals.length, 2);
  const searched = selectDocuments(LIBRARY_DOCS, "all", "Micro-Grant");
  assert.equal(searched.length, 1);
  assert.equal(searched[0].docId, "doc-2");
});

test("checkTicketPayload validates name, email, and description", () => {
  assert.equal(
    checkTicketPayload({
      name: "Mukasa Zakalia",
      email: "zakalia@example.org",
      description: "Need access to the Q4 chapter manual."
    }).valid,
    true
  );
  assert.equal(checkTicketPayload({ name: "M", email: "zakalia@example.org", description: "Valid text here" }).valid, false);
  assert.equal(checkTicketPayload({ name: "Mukasa", email: "bad-email", description: "Valid text here" }).valid, false);
  assert.equal(checkTicketPayload({ name: "Mukasa", email: "zakalia@example.org", description: "short" }).valid, false);
});

test("build.json and all multi-page HTML files are valid", () => {
  const build = JSON.parse(fs.readFileSync(path.join(APP_DIR, "build.json"), "utf8"));
  assert.ok(build.release && build.buildId);

  const pages = ["index.html", "notices.html", "library.html", "organisation.html", "support.html", "404.html"];
  for (const file of pages) {
    const html = fs.readFileSync(path.join(APP_DIR, file), "utf8");
    assert.ok(html.includes("Crestview"), `Missing Crestview branding in ${file}`);
  }
});
