// All text from leads is inserted with textContent, never innerHTML, so a malicious lead cannot run code.
const $ = (id) => document.getElementById(id);
const FILTERS = [["", "All"], ["AUTO_QUALIFIED", "Auto-Qualified"], ["NEEDS_REVIEW", "Needs Review"],
                 ["APPROVED", "Approved"], ["REJECTED", "Rejected"]];
const PRESETS = [
  ["Qualified sales", "email", "fwd: hi!! got your contact from a friend. we run a 40-person logistics startup called FreightPulse (freightpulse.com) and our ops team is drowning in manual whatsapp orders. can we hop on a call this week? need to fix this before Q1. - Neha, neha@freightpulse.com"],
  ["Needs review", "dm", "hey do u guys build custom ai agents? we might need one for our clinic soon, let me know pricing. reach me at doc.rahul99@gmail.com"],
  ["Spam", "form", "BUY CHEAP FOLLOWERS NOW CLICK HERE!!!"],
];
const EDITABLE = ["contact_name", "email", "company_name", "company_domain", "intent", "urgency", "budget", "summary"];
const CHOICES = { intent: ["SALES", "PARTNERSHIP", "SUPPORT", "SPAM", "UNKNOWN"], urgency: ["HIGH", "MEDIUM", "LOW"] };
let filter = "";

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function say(text) {
  $("message").textContent = text;
  $("message").hidden = !text;
}

async function api(path, options = {}) {
  if (options.json) {
    options.body = JSON.stringify(options.json);
    options.headers = { "Content-Type": "application/json" };
  }
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`);
  return data;
}

// Disables the button while working and shows any error to the user.
async function busy(button, work) {
  if (button) button.disabled = true;
  try { say(""); await work(); }
  catch (e) { say(e.message); if ($("detail").open) alert(e.message); }
  finally { if (button) button.disabled = false; }
}

const badge = (status) => el("span", { className: `badge ${status}`, textContent: status.replace("_", " ") });

async function loadLeads() {
  const wanted = filter;
  const leads = await api("/api/leads" + (wanted ? `?status=${wanted}` : ""));
  if (wanted !== filter) return;   // the user switched tabs while we were waiting
  const rows = leads.map((lead) => {
    const x = lead.extracted;
    const open = el("button", { textContent: x.contact_name || x.email || "Unknown" });
    const row = el("tr", { onclick: () => busy(null, () => showLead(lead.lead_id)) },
      el("td", {}, open), el("td", { textContent: x.company_name || "-" }), el("td", { textContent: x.intent }),
      el("td", {}, badge(lead.status)), el("td", { textContent: lead.webhook_status.replace("_", " ") }),
      el("td", { textContent: new Date(lead.created_at).toLocaleString() }));
    return row;
  });
  $("leads").replaceChildren(...(rows.length ? rows : [el("tr", {}, el("td", { colSpan: 6, textContent: "No leads in this view yet." }))]));
}

async function showLead(id) {
  const lead = await api(`/api/leads/${id}`);
  const box = $("detail");
  const review = lead.status === "NEEDS_REVIEW";
  const inputs = {};
  const fields = el("div", { className: "grid" });
  for (const key of EDITABLE) {
    const input = CHOICES[key]
      ? el("select", {}, ...CHOICES[key].map((v) => el("option", { textContent: v })))
      : el("input");
    input.value = lead.extracted[key] ?? "";
    input.disabled = !review;
    inputs[key] = input;
    fields.append(el("label", {}, key.replace("_", " "), input));
  }
  const act = (label, path, getBody, primary) => {
    const button = el("button", { textContent: label, className: primary ? "primary" : "" });
    button.onclick = () => busy(button, async () => {
      await api(`/api/leads/${id}/${path}`, { method: "POST", json: getBody?.() });
      await showLead(id);
      await loadLeads();
    });
    return button;
  };
  const actions = el("div", { className: "row" });
  if (review) {
    actions.append(act("Approve", "approve", () => {
      const edited = { ...lead.extracted };
      for (const key of EDITABLE) edited[key] = inputs[key].value.trim() || (key === "summary" ? "" : null);
      return { extracted: edited };
    }, true), act("Reject", "reject"));
  }
  if (["AUTO_QUALIFIED", "APPROVED"].includes(lead.status)) actions.append(act("Retry webhook", "retry-webhook"));
  actions.append(el("button", { textContent: "Close", onclick: () => box.close() }));

  const block = (title, value) => [el("h3", { textContent: title }),
    el("pre", { textContent: typeof value === "string" ? value : JSON.stringify(value, null, 2) })];
  box.replaceChildren(
    el("div", { className: "row between" }, el("h2", { textContent: "Lead detail" }), badge(lead.status)),
    el("p", { textContent: lead.routing_reason }), ...block("Raw input", lead.raw_text),
    el("h3", { textContent: "Extracted fields" }), fields, actions,
    ...block("Enrichment", lead.enrichment),
    ...block("Execution trace", lead.trace.map((t) => `${t.at}  [${t.step}]  ${t.detail}`).join("\n")),
    ...block("Webhook attempts", lead.webhook_attempts), ...block("Extracted JSON", lead.extracted));
  if (!box.open) box.showModal();
}

async function watchBatch(id) {
  let batch;
  try { batch = await api(`/api/batches/${id}`); }
  catch (e) { say(`${e.message}. Retrying...`); setTimeout(() => watchBatch(id), 5000); return; }
  const done = batch.rows.filter((r) => !["PENDING", "PROCESSING"].includes(r.status)).length;
  const failed = batch.rows.filter((r) => r.status === "FAILED").length;
  $("progress").hidden = false;
  $("progress").max = batch.rows.length;
  $("progress").value = done;
  $("batch-summary").textContent = `${batch.state}: ${done}/${batch.rows.length} rows finished, ${failed} failed`;
  $("batch-rows").replaceChildren(...batch.rows.map((r) => el("li", {
    textContent: `Row ${r.row}: ${r.status} ${r.lead_status || ""} ${r.error || ""}` })));
  await busy(null, loadLeads);
  if (batch.state === "RUNNING") setTimeout(() => watchBatch(id), 2000);
}

$("presets").append(...PRESETS.map(([label, source, text]) => el("button", {
  textContent: label, type: "button", onclick: () => { $("source").value = source; $("raw").value = text; } })));

$("filters").append(...FILTERS.map(([value, label]) => {
  const button = el("button", { textContent: label, className: value === filter ? "active" : "" });
  button.onclick = () => {
    filter = value;
    for (const b of $("filters").children) b.classList.toggle("active", b === button);
    busy(null, loadLeads);
  };
  return button;
}));

$("lead-form").onsubmit = (event) => {
  event.preventDefault();
  busy(event.submitter, async () => {
    say("Processing the lead...");
    const lead = await api("/api/ingest", { method: "POST", json: { source: $("source").value, raw_text: $("raw").value } });
    await loadLeads();
    if (lead.duplicate) say("This lead was already submitted. Showing the existing record.");
    else say("");
    await showLead(lead.lead_id);
  });
};

$("csv-form").onsubmit = (event) => {
  event.preventDefault();
  busy(event.submitter, async () => {
    const form = new FormData();
    form.append("file", $("file").files[0]);
    const batch = await api("/api/batches", { method: "POST", body: form });
    watchBatch(batch.batch_id);
  });
};

$("settings-form").onsubmit = (event) => {
  event.preventDefault();
  busy(event.submitter, async () => {
    await api("/api/settings", { method: "PUT", json: { webhook_url: $("webhook").value } });
    say("Webhook saved.");
  });
};

$("refresh").onclick = (e) => busy(e.target, loadLeads);
$("export").onclick = () => { location.href = "/api/export.csv" + (filter ? `?status=${filter}` : ""); };

busy(null, async () => {
  $("webhook").value = (await api("/api/settings")).webhook_url;
  await loadLeads();
});
