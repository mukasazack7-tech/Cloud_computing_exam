const SEED_NOTICES = [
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

const LIBRARY_DOCS = [
  {
    docId: "doc-1",
    title: "Chapter Operations Field Manual",
    docType: "manual",
    format: "PDF • 1.5 MB",
    description: "Standard operating procedures for regional chapter leads and event volunteers."
  },
  {
    docId: "doc-2",
    title: "Community Micro-Grant Application Template",
    docType: "template",
    format: "DOCX • 280 KB",
    description: "Structured proposal form for funding local civic workshops and equipment."
  },
  {
    docId: "doc-3",
    title: "2026 Civic Impact & Governance Brief",
    docType: "brief",
    format: "PDF • 920 KB",
    description: "Annual summary of community programmes, attendance metrics, and budget transparency."
  },
  {
    docId: "doc-4",
    title: "Volunteer Code of Conduct & Safety Guide",
    docType: "manual",
    format: "PDF • 640 KB",
    description: "Safeguarding, ethics, and incident reporting guidelines for all Crestview volunteers."
  }
];

function selectNotices(list, category = "all", keyword = "") {
  const cat = String(category || "all").toLowerCase().trim();
  const q = String(keyword || "").toLowerCase().trim();
  return list.filter((n) => {
    const okCat = cat === "all" || String(n.category).toLowerCase() === cat;
    const okQ =
      !q ||
      String(n.headline).toLowerCase().includes(q) ||
      String(n.details).toLowerCase().includes(q);
    return okCat && okQ;
  });
}

function selectDocuments(list, docType = "all", keyword = "") {
  const t = String(docType || "all").toLowerCase().trim();
  const q = String(keyword || "").toLowerCase().trim();
  return list.filter((d) => {
    const okType = t === "all" || String(d.docType).toLowerCase() === t;
    const okQ =
      !q ||
      String(d.title).toLowerCase().includes(q) ||
      String(d.description).toLowerCase().includes(q);
    return okType && okQ;
  });
}

function checkTicketPayload({ name, email, description }) {
  const n = String(name || "").trim();
  const e = String(email || "").trim();
  const d = String(description || "").trim();
  if (n.length < 2) return { valid: false, reason: "Name must be at least 2 characters." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return { valid: false, reason: "Enter a valid email address." };
  if (d.length < 10) return { valid: false, reason: "Description must be at least 10 characters." };
  return { valid: true, reason: null };
}

function esc(val) {
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getHubApi() {
  if (typeof window !== "undefined" && window.HUB_CONFIG && window.HUB_CONFIG.apiBaseUrl) {
    return String(window.HUB_CONFIG.apiBaseUrl).replace(/\/$/, "");
  }
  return "";
}

async function callHubApi(path, opts = {}) {
  const base = getHubApi();
  if (!base || typeof fetch !== "function") return null;
  const res = await fetch(`${base}${path}`, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function bootHub() {
  if (typeof document === "undefined") return;

  const menuBtn = document.getElementById("menu-toggle");
  const mainMenu = document.getElementById("main-menu");
  if (menuBtn && mainMenu) {
    menuBtn.addEventListener("click", () => {
      const open = mainMenu.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  let notices = [...SEED_NOTICES];

  function paintHome() {
    const homeGrid = document.getElementById("home-notices");
    if (homeGrid) {
      homeGrid.innerHTML = notices
        .slice(0, 3)
        .map(
          (n) => `
          <article class="panel">
            <div class="panel-meta">
              <span class="pill ${n.priority === "urgent" ? "pill-urgent" : ""}">${esc(n.category)}</span>
              <span>${esc(n.publishedDate)}</span>
            </div>
            <h3>${esc(n.headline)}</h3>
            <p>${esc(n.details)}</p>
          </article>`
        )
        .join("");
    }
    const statN = document.getElementById("stat-notices");
    const statD = document.getElementById("stat-docs");
    if (statN) statN.textContent = String(notices.length);
    if (statD) statD.textContent = String(LIBRARY_DOCS.length);
  }

  let activeCat = "all";
  const noticesGrid = document.getElementById("notices-grid");
  const noticesNone = document.getElementById("notices-none");
  const noticeQuery = document.getElementById("notice-query");

  function paintNotices() {
    if (!noticesGrid) return;
    const rows = selectNotices(notices, activeCat, noticeQuery ? noticeQuery.value : "");
    if (rows.length === 0) {
      noticesGrid.innerHTML = "";
      if (noticesNone) noticesNone.hidden = false;
      return;
    }
    if (noticesNone) noticesNone.hidden = true;
    noticesGrid.innerHTML = rows
      .map(
        (n) => `
        <article class="panel">
          <div class="panel-meta">
            <span class="pill ${n.priority === "urgent" ? "pill-urgent" : ""}">${esc(n.category)} &bull; ${esc(n.priority)}</span>
            <span>${esc(n.publishedDate)}</span>
          </div>
          <h3>${esc(n.headline)}</h3>
          <p>${esc(n.details)}</p>
        </article>`
      )
      .join("");
  }

  document.querySelectorAll("[data-notice-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-notice-cat]").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      activeCat = btn.getAttribute("data-notice-cat") || "all";
      paintNotices();
    });
  });

  if (noticeQuery) noticeQuery.addEventListener("input", paintNotices);

  const noticeForm = document.getElementById("notice-form");
  const noticeStatus = document.getElementById("notice-status");
  if (noticeForm && noticeStatus) {
    noticeForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const headline = document.getElementById("n-title").value.trim();
      const category = document.getElementById("n-cat").value;
      const priority = document.getElementById("n-priority").value;
      const details = document.getElementById("n-details").value.trim();

      noticeStatus.classList.remove("ok", "err");
      if (headline.length < 4 || details.length < 10) {
        noticeStatus.textContent = "Provide a headline (4+ chars) and details (10+ chars).";
        noticeStatus.classList.add("err");
        return;
      }
      try {
        const res = await callHubApi("/api/notices", {
          method: "POST",
          body: JSON.stringify({ headline, category, priority, details })
        });
        const item = res?.item || {
          noticeId: `local-${Date.now()}`,
          headline,
          category,
          priority,
          details,
          publishedDate: new Date().toISOString().slice(0, 10)
        };
        notices.unshift(item);
        noticeStatus.textContent = res?.item ? "Notice saved to DynamoDB." : "Notice added locally.";
        noticeStatus.classList.add("ok");
        noticeForm.reset();
        paintNotices();
        paintHome();
      } catch (err) {
        noticeStatus.textContent = err.message;
        noticeStatus.classList.add("err");
      }
    });
  }

  // Library page
  let activeDocType = "all";
  let currentDoc = null;
  const libraryGrid = document.getElementById("library-grid");
  const docQuery = document.getElementById("doc-query");
  const docDialog = document.getElementById("doc-dialog");
  const dlgDownload = document.getElementById("dlg-download");

  function paintDocs() {
    if (!libraryGrid) return;
    const rows = selectDocuments(LIBRARY_DOCS, activeDocType, docQuery ? docQuery.value : "");
    libraryGrid.innerHTML = rows
      .map(
        (d) => `
        <article class="panel">
          <div class="panel-meta"><span class="pill">${esc(d.docType)}</span><span>${esc(d.format)}</span></div>
          <h3>${esc(d.title)}</h3>
          <p>${esc(d.description)}</p>
          <button type="button" class="btn btn-outline" data-doc-id="${esc(d.docId)}">Inspect Document</button>
        </article>`
      )
      .join("");
  }

  document.querySelectorAll("[data-doc-type]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-doc-type]").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      activeDocType = btn.getAttribute("data-doc-type") || "all";
      paintDocs();
    });
  });

  if (docQuery) docQuery.addEventListener("input", paintDocs);

  if (libraryGrid && docDialog) {
    libraryGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-doc-id]");
      if (!btn) return;
      const doc = LIBRARY_DOCS.find((x) => x.docId === btn.getAttribute("data-doc-id"));
      if (!doc) return;
      currentDoc = doc;
      document.getElementById("dlg-type").textContent = doc.docType;
      document.getElementById("dlg-title").textContent = doc.title;
      document.getElementById("dlg-desc").textContent = doc.description;
      document.getElementById("dlg-format").textContent = `Format: ${doc.format}`;
      docDialog.hidden = false;
    });
    docDialog.querySelectorAll("[data-close-dialog]").forEach((el) => {
      el.addEventListener("click", () => {
        docDialog.hidden = true;
      });
    });
    if (dlgDownload) {
      dlgDownload.addEventListener("click", () => {
        if (!currentDoc) return;
        const blob = new Blob([`${currentDoc.title}\n${currentDoc.format}\n\n${currentDoc.description}\n`], {
          type: "text/plain;charset=utf-8"
        });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${currentDoc.docId}.txt`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
    }
  }

  // Support tickets
  const ticketForm = document.getElementById("ticket-form");
  const ticketStatus = document.getElementById("ticket-status");
  const ticketHistory = document.getElementById("ticket-history");

  function paintTickets(items) {
    if (!ticketHistory || !Array.isArray(items)) return;
    ticketHistory.innerHTML = items
      .slice(0, 6)
      .map((t) => `<li><strong>${esc(t.department)}</strong> — ${esc(t.name)} (${esc(t.createdDate)})</li>`)
      .join("");
  }

  if (ticketForm && ticketStatus) {
    ticketForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("t-name").value;
      const email = document.getElementById("t-email").value;
      const department = document.getElementById("t-dept").value;
      const description = document.getElementById("t-desc").value;
      const check = checkTicketPayload({ name, email, description });

      ticketStatus.classList.remove("ok", "err");
      if (!check.valid) {
        ticketStatus.textContent = check.reason;
        ticketStatus.classList.add("err");
        return;
      }
      try {
        const res = await callHubApi("/api/tickets", {
          method: "POST",
          body: JSON.stringify({ name, email, department, description })
        });
        ticketStatus.textContent = res?.item ? "Ticket logged to DynamoDB." : "Ticket recorded locally.";
        ticketStatus.classList.add("ok");
        ticketForm.reset();
        const latest = await callHubApi("/api/tickets");
        if (latest?.items) paintTickets(latest.items);
      } catch (err) {
        ticketStatus.textContent = err.message;
        ticketStatus.classList.add("err");
      }
    });
  }

  callHubApi("/api/notices")
    .then((data) => {
      if (data && Array.isArray(data.items) && data.items.length > 0) {
        notices = data.items;
        paintHome();
        paintNotices();
      }
    })
    .catch(() => {});

  if (ticketHistory) {
    callHubApi("/api/tickets")
      .then((data) => {
        if (data?.items) paintTickets(data.items);
      })
      .catch(() => {});
  }

  if (typeof fetch === "function") {
    fetch("build.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        if (!b) return;
        const rEl = document.getElementById("hub-release");
        const bEl = document.getElementById("hub-build");
        const frEl = document.getElementById("foot-release");
        const fbEl = document.getElementById("foot-build");
        if (rEl) rEl.textContent = `v${b.release}`;
        if (bEl) bEl.textContent = b.buildId;
        if (frEl) frEl.textContent = `v${b.release}`;
        if (fbEl) fbEl.textContent = b.buildId;
      })
      .catch(() => {});
  }

  paintHome();
  paintNotices();
  paintDocs();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", bootHub);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    SEED_NOTICES,
    LIBRARY_DOCS,
    selectNotices,
    selectDocuments,
    checkTicketPayload
  };
}
