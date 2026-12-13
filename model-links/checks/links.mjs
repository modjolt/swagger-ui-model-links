// Drives the built Swagger UI bundle in headless Chrome against a small fake API (specs.mjs) given
// as OpenAPI 3.0 and as Swagger 2.0, plus a large OpenAPI 3.0 spec whose Schemas list is virtualized.
//
//   node links.mjs links      with deepLinking: true, a schema URL (#/components/schemas/Address,
//                             #/definitions/Address) opens that schema expanded and scrolled into view;
//                             expanding a schema puts its URL in the address bar; the type name of a
//                             $ref property (plain, array items, nested, in an operation's response)
//                             has a link that jumps to the schema, expanded and in view       (proof)
//   node links.mjs unchanged  with deepLinking: false the Schemas section, inline expansion and an
//                             operation's schema view are DOM-identical to stock v5.36.0, and with
//                             deepLinking: true the operation and tag links and in-place expansion of a
//                             referenced type behave as stock (stock-dom.json)                (guard)
//   node links.mjs record     writes stock-dom.json (run on stock only)
//
// Needs the bundle built into $MODJOLT_BUILD/app (the build command does that) and Google Chrome
// or Chromium (set CHROME to its path if it is somewhere unusual).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { oas3, swagger2, oas3big } from "./specs.mjs";

const SPECS = { oas3, swagger2, oas3big };
const HERE = path.dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2];
if (!["links", "unchanged", "record"].includes(mode)) {
  console.error("usage: node links.mjs links|unchanged|record");
  process.exit(2);
}
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "app");
if (!fs.existsSync(path.join(ROOT, "swagger-ui-bundle.js"))) {
  console.error(`no built bundle at ${ROOT} (run the build first)`);
  process.exit(2);
}
const BASELINE = path.join(HERE, "stock-dom.json");

const findChrome = () => {
  const found = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  ].filter(Boolean).find((c) => fs.existsSync(c));
  if (!found) { console.error("no Chrome/Chromium found; set CHROME"); process.exit(2); }
  return found;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const fail = (msg) => { console.error(`FAIL: ${msg}`); cleanup(); process.exit(1); };

// ---- a tiny static server: the built bundle, a test page and the two specs ----------------
const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Swagger UI</title>
<link rel="stylesheet" href="/swagger-ui.css"></head><body><div id="swagger-ui"></div>
<div style="height: 1000px"></div><!-- room below, so the last schemas can scroll to the top -->
<script src="/swagger-ui-bundle.js"></script><script>
const q = new URLSearchParams(location.search);
window.ui = SwaggerUIBundle({ url: "/specs/" + q.get("spec") + ".json", dom_id: "#swagger-ui",
  presets: [SwaggerUIBundle.presets.apis], layout: "BaseLayout", deepLinking: q.get("dl") === "1" });
</script></body></html>`;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".map": "application/json" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/check.html") { res.writeHead(200, { "content-type": "text/html" }); return res.end(PAGE); }
  const m = /^\/specs\/(\w+)\.json$/.exec(p);
  if (m && SPECS[m[1]]) {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify(SPECS[m[1]]));
  }
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- headless Chrome over the DevTools protocol ----------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "model-links-chrome-"));
const chrome = spawn(findChrome(), [
  // --no-sandbox: the check already runs inside the operating-system sandbox
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking",
  "--disable-sync", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,900",
  `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
process.on("uncaughtException", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 280_000);
chrome.on("exit", (code, sig) => { if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`); });

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let nextId = 1;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`no answer from Chrome to ${method}`)); }, 20_000);
  pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(expr)) return; } catch {}
    await sleep(200);
  }
  let state = "";
  try { state = await evaluate(`location.href + " | " + document.querySelectorAll(".opblock").length + " operations | " + document.querySelectorAll(".models .model-container").length + " schemas | " + (document.body.innerText || "").replace(/\\s+/g, " ").slice(0, 300)`); } catch (e) { state = String(e); }
  fail(`waited ${ms / 1000}s for ${what} (page: ${state})`);
};
const click = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(400);
};
const clickEl = async (elExpr, what) => {
  const box = await evaluate(`(() => { const el = (${elExpr}); if (!el) return null;
    el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) fail(`could not find ${what}`);
  await click(box.x, box.y);
};
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });

// ---- helpers that run in the page --------------------------------------------------------
const H = `
  const norm = (s) => (s || "").replace(/[\\s\\u200b]+/g, " ").trim();
  const ops = () => [...document.querySelectorAll(".opblock")];
  const findOp = (k) => ops().find((op) => norm(op.querySelector(".opblock-summary-method")?.textContent) + " " +
    norm(op.querySelector(".opblock-summary-path")?.textContent).replace(/ /g, "") === k);
  const schema = (n) => [...document.querySelectorAll(".models .model-container")]
    .find((c) => norm(c.querySelector(".model-title")?.textContent).replace(/^#\\S*\\s*/, "") === n);
  const row = (box, prop) => [...box.querySelectorAll("tr.property-row")]
    .find((r) => norm(r.querySelector("td")?.textContent).replace(/\\*$/, "").trim() === prop);
  const linkTo = (scope, n) => scope && [...scope.querySelectorAll("a")].find((a) => a.getAttribute("aria-label") === "Go to schema " + n);
  const seen = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (!(r.width > 0 && r.height > 0 && cs.visibility === "visible" && Number(cs.opacity) > 0)) return false;
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!hit && (hit === el || el.contains(hit)); };
`;
const NOPS = { oas3: 4, swagger2: 4, oas3big: 1 };
const load = async (spec, dl, hash = "") => {
  await send("Page.navigate", { url: "about:blank" });
  await sleep(150);
  await send("Page.navigate", { url: `${origin}/check.html?spec=${spec}&dl=${dl ? 1 : 0}${hash}` });
  await waitFor(`(() => { ${H} return ops().length === ${NOPS[spec]} && document.querySelectorAll(".models .model-container").length > 0; })()`, `the ${spec} page`);
  await sleep(800);
};
const base = (spec) => (spec === "swagger2" ? "#/definitions/" : "#/components/schemas/");
const clickSchemaTitle = (n) => clickEl(`(() => { ${H} return schema(${JSON.stringify(n)})?.querySelector("button.model-box-control"); })()`, `the title of schema ${n}`);
const isExpanded = (n, prop) => `(() => { ${H} const c = schema(${JSON.stringify(n)}); return !!c && !!row(c, ${JSON.stringify(prop)}); })()`;
// where a schema is: expanded (shows its first property), its title in view near the top, on top
const where = (n, prop) => evaluate(`(() => { ${H} const c = schema(${JSON.stringify(n)}); if (!c) return { missing: true };
  const t = c.querySelector(".model-title"); const r = t.getBoundingClientRect();
  return { expanded: !!row(c, ${JSON.stringify(prop)}), top: Math.round(r.top), seen: seen(t), hash: location.hash, h: innerHeight }; })()`);
const expectJump = async (spec, n, prop, what) => {
  const want = base(spec) + n;
  const ok = `(() => { ${H} const c = schema(${JSON.stringify(n)}); if (!c || !row(c, ${JSON.stringify(prop)})) return false;
    const t = c.querySelector(".model-title"); const r = t.getBoundingClientRect();
    return location.hash === ${JSON.stringify(want)} && r.top >= -2 && r.top <= innerHeight * 0.6 && seen(t); })()`;
  const end = Date.now() + 15_000;
  while (Date.now() < end) { if (await evaluate(ok)) break; await sleep(200); }
  const w = await where(n, prop);
  if (w.missing) fail(`${spec} ${what}: schema ${n} is not in the Schemas section at all (hash ${await evaluate("location.hash")})`);
  if (!w.expanded) fail(`${spec} ${what}: schema ${n} is not expanded (address bar hash "${w.hash}")`);
  if (w.hash !== want) fail(`${spec} ${what}: the address bar hash is "${w.hash}", expected "${want}"`);
  if (!(w.top >= -2 && w.top <= w.h * 0.6) || !w.seen) fail(`${spec} ${what}: schema ${n} is not scrolled into view (title at y=${w.top} of ${w.h}, visible: ${w.seen})`);
  await sleep(1200); // must stay there
  const w2 = await where(n, prop);
  if (!w2.expanded || w2.hash !== want || !(w2.top >= -2 && w2.top <= w2.h * 0.6)) fail(`${spec} ${what}: schema ${n} did not stay expanded and in view (${JSON.stringify(w2)})`);
};
const clickLink = async (scopeExpr, n, what) => {
  const has = await evaluate(`(() => { ${H} const s = (${scopeExpr}); if (!s) return "no scope"; const a = linkTo(s, ${JSON.stringify(n)});
    if (!a) return "none"; a.scrollIntoView({ block: "center" }); return seen(a) ? "ok" : "hidden"; })()`);
  if (has === "no scope") fail(`${what}: could not find where the link should be`);
  if (has === "none") fail(`${what}: there is no link to the ${n} schema`);
  if (has === "hidden") fail(`${what}: the link to the ${n} schema is not visible or is covered`);
  await clickEl(`(() => { ${H} return linkTo((${scopeExpr}), ${JSON.stringify(n)}); })()`, `${what}: the link to ${n}`);
};

if (mode === "links") {
  for (const spec of ["oas3", "swagger2"]) {
    const b = base(spec);
    // 1. a schema URL opens that schema, expanded and in view
    await load(spec, true, b + "Address");
    await expectJump(spec, "Address", "street", `opening the URL ${b}Address`);

    // 2. expanding a schema puts its URL in the address bar; each schema has a visible link to itself
    await load(spec, true);
    await clickSchemaTitle("Pet");
    await waitFor(isExpanded("Pet", "category"), "Pet to expand", 15_000);
    await sleep(300);
    const h2 = await evaluate("location.hash");
    if (h2 !== b + "Pet") fail(`${spec}: after expanding Pet the address bar hash is "${h2}", expected "${b}Pet"`);
    const self = await evaluate(`(() => { ${H} const a = linkTo(schema("Pet"), "Pet"); return a ? { href: a.getAttribute("href"), seen: seen(a) } : null; })()`);
    if (!self) fail(`${spec}: schema Pet has no shareable link to itself`);
    if (self.href !== b + "Pet" || !self.seen) fail(`${spec}: Pet's own link is ${JSON.stringify(self)}, expected a visible link to ${b}Pet`);

    // 3. a $ref property: Pet.category -> Category
    await clickLink(`(() => row(schema("Pet"), "category"))()`, "Category", `${spec} Pet.category`);
    await expectJump(spec, "Category", "name", "clicking Pet.category's type");

    // 4. an array of $ref: Pet.tags -> Tag (the array expanded in place first, as stock does)
    await clickEl(`(() => { ${H} return row(schema("Pet"), "tags")?.querySelector("button.model-box-control"); })()`, "Pet.tags");
    await clickLink(`(() => row(schema("Pet"), "tags"))()`, "Tag", `${spec} Pet.tags items`);
    await expectJump(spec, "Tag", "label", "clicking the item type of Pet.tags");

    // 5. a nested $ref: Pet.owner (expanded in place) -> Owner.address -> Address
    await clickEl(`(() => { ${H} return row(schema("Pet"), "owner")?.querySelector("button.model-box-control"); })()`, "Pet.owner");
    await waitFor(`(() => { ${H} const r = row(schema("Pet"), "owner"); return !!r && !!row(r, "address"); })()`, "Pet.owner to expand in place", 15_000);
    const hInline = await evaluate("location.hash");
    if (hInline !== b + "Tag") fail(`${spec}: expanding Pet.owner in place changed the hash to "${hInline}"`);
    await clickLink(`(() => row(row(schema("Pet"), "owner"), "address"))()`, "Address", `${spec} Pet.owner.address`);
    await expectJump(spec, "Address", "street", "clicking Owner.address's type inside Pet");

    // 6. from an operation's response schema
    await load(spec, true);
    await clickEl(`(() => { ${H} return findOp("GET /pets/{petId}")?.querySelector(".opblock-summary-control"); })()`, "GET /pets/{petId}");
    await waitFor(`(() => { ${H} return !!findOp("GET /pets/{petId}")?.querySelector(".responses-wrapper"); })()`, "GET /pets/{petId} to expand", 15_000);
    const tab = spec === "oas3" ? "Schema" : "Model";
    await clickEl(`(() => { ${H} const op = findOp("GET /pets/{petId}"); const r = op.querySelector("tr.response[data-code='200']");
      return [...r.querySelectorAll("button")].find((x) => norm(x.textContent) === ${JSON.stringify(tab)}); })()`, `the ${tab} tab of the 200 response`);
    await clickLink(`(() => findOp("GET /pets/{petId}").querySelector("tr.response[data-code='200']"))()`, "Pet", `${spec} GET /pets/{petId} 200 response`);
    await expectJump(spec, "Pet", "category", "clicking the response type of GET /pets/{petId}");
    console.log(`ok ${spec}: ${b}Address opens Address; expanding Pet sets ${b}Pet; links from Pet.category, Pet.tags[], Pet.owner.address and a response jump to the schema, expanded and in view`);
  }

  // 7. a virtualized Schemas list (120 schemas): open by URL, and jump to a schema not rendered yet
  await load("oas3big", true, "#/components/schemas/Item110");
  await expectJump("oas3big", "Item110", "label", "opening the URL #/components/schemas/Item110 (virtualized list)");
  await load("oas3big", true);
  await clickSchemaTitle("Item000");
  await waitFor(isExpanded("Item000", "last"), "Item000 to expand", 15_000);
  const mounted = await evaluate(`(() => { ${H} return !!schema("Item119"); })()`);
  await clickLink(`(() => row(schema("Item000"), "last"))()`, "Item119", "oas3big Item000.last");
  await expectJump("oas3big", "Item119", "label", `clicking Item000.last's type (virtualized list, target ${mounted ? "rendered" : "not rendered"} before)`);
  console.log(`ok oas3big (virtualized): #/components/schemas/Item110 opens Item110; Item000.last jumps to Item119 (it was ${mounted ? "" : "not "}rendered before the click)`);
  cleanup();
  process.exit(0);
}

// ---- guard: snapshots compared with stock ----
// the test server's port and the random ids of the Example/Schema tabs differ from run to run
const stable = (s) => s && s.split(origin).join("ORIGIN").replace(/(id|aria-controls|aria-labelledby)="[A-Za-z0-9+\/]{7}="/g, '$1="ID"');
const html = async (expr) => stable(await evaluate(`(() => { ${H} const el = (${expr}); return el ? el.outerHTML : null; })()`));
const snapshot = async () => {
  const out = {};
  for (const spec of ["oas3", "swagger2"]) {
    const b = base(spec);
    // deepLinking off (the default): everything as stock, the hash left alone
    await load(spec, false, b + "Pet");
    out[`${spec} dl=off load ${b}Pet: hash`] = await evaluate("location.hash");
    out[`${spec} dl=off Schemas section`] = await html(`document.querySelector(".models")`);
    await clickSchemaTitle("Pet");
    await waitFor(isExpanded("Pet", "category"), "Pet to expand", 15_000);
    await sleep(300);
    out[`${spec} dl=off Pet expanded`] = await html(`schema("Pet")`);
    out[`${spec} dl=off Pet expanded: hash`] = await evaluate("location.hash");
    await clickEl(`(() => { ${H} return row(schema("Pet"), "owner")?.querySelector("button.model-box-control"); })()`, "Pet.owner");
    await waitFor(`(() => { ${H} const r = row(schema("Pet"), "owner"); return !!r && !!row(r, "address"); })()`, "Pet.owner to expand in place", 15_000);
    await sleep(300);
    out[`${spec} dl=off Pet.owner expanded in place`] = await html(`schema("Pet")`);
    await clickEl(`(() => { ${H} return findOp("GET /pets/{petId}")?.querySelector(".opblock-summary-control"); })()`, "GET /pets/{petId}");
    await waitFor(`(() => { ${H} return !!findOp("GET /pets/{petId}")?.querySelector(".responses-wrapper"); })()`, "GET /pets/{petId} to expand", 15_000);
    const tab = spec === "oas3" ? "Schema" : "Model";
    await clickEl(`(() => { ${H} const r = findOp("GET /pets/{petId}").querySelector("tr.response[data-code='200']");
      return [...r.querySelectorAll("button")].find((x) => norm(x.textContent) === ${JSON.stringify(tab)}); })()`, `the ${tab} tab`);
    await sleep(500);
    out[`${spec} dl=off GET /pets/{petId} 200 response schema`] = await html(`findOp("GET /pets/{petId}").querySelector("tr.response[data-code='200']")`);

    // deepLinking on: operation and tag links work as stock
    const state = () => evaluate(`(() => { ${H} return JSON.stringify({ hash: location.hash,
      openOps: ops().filter((o) => o.classList.contains("is-open")).map((o) => o.id),
      openTags: [...document.querySelectorAll(".opblock-tag-section.is-open h3")].map((h) => h.id || norm(h.textContent)) }); })()`);
    await load(spec, true, "#/pets/addPet");
    await waitFor(`(() => { ${H} return findOp("POST /pets")?.classList.contains("is-open"); })()`, "POST /pets to open from its link", 15_000);
    await sleep(300);
    out[`${spec} dl=on load #/pets/addPet`] = await state();
    out[`${spec} dl=on POST /pets summary`] = await html(`findOp("POST /pets").querySelector(".opblock-summary")`);
    await clickEl(`(() => { ${H} return findOp("GET /owners/{ownerId}")?.querySelector(".opblock-summary-control"); })()`, "GET /owners/{ownerId}");
    await sleep(500);
    out[`${spec} dl=on click GET /owners/{ownerId}`] = await state();
    await load(spec, true, "#/owners");
    out[`${spec} dl=on load #/owners`] = await state();
    // deepLinking on: clicking a referenced type's name still expands it in place (text as stock)
    await load(spec, true);
    await clickSchemaTitle("Pet");
    await waitFor(isExpanded("Pet", "category"), "Pet to expand", 15_000);
    await clickEl(`(() => { ${H} return row(schema("Pet"), "owner")?.querySelector("button.model-box-control"); })()`, "Pet.owner");
    await waitFor(`(() => { ${H} const r = row(schema("Pet"), "owner"); return !!r && !!row(r, "address"); })()`, "Pet.owner to expand in place", 15_000);
    await sleep(300);
    out[`${spec} dl=on Pet.owner expanded in place: text`] = await evaluate(`(() => { ${H} return schema("Pet").innerText; })()`);
  }
  return out;
};

const got = await snapshot();
if (mode === "record") {
  fs.writeFileSync(BASELINE, JSON.stringify(got, null, 1) + "\n");
  console.log(`recorded ${Object.keys(got).length} stock snapshots in ${BASELINE}`);
  cleanup(); process.exit(0);
}
const stock = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
const bad = [];
for (const [k, want] of Object.entries(stock)) {
  if (got[k] !== want) {
    const a = got[k] || ""; let i = 0;
    while (i < a.length && a[i] === want[i]) i++;
    bad.push(`${k}: differs from stock at char ${i}: stock "${String(want).slice(Math.max(0, i - 60), i + 80)}" vs now "${a.slice(Math.max(0, i - 60), i + 80)}"`);
  }
}
if (bad.length) fail(bad.join("\n"));
console.log(`ok: ${Object.keys(stock).length} snapshots equal stock v5.36.0 (deepLinking off: Schemas section, expanded and in-place-expanded Pet, a response schema, hash untouched; deepLinking on: operation and tag links, in-place expansion; OpenAPI 3.0 and Swagger 2.0)`);
cleanup();
process.exit(0);
