import { appendMarkdown } from "./common.js";
import { branchOf, pillEl } from "./archive.js";

const filters = { kind: "all", q: "" };

Promise.all([
  fetch("data/public-index.json").then((r) => {
    if (!r.ok) throw new Error("Could not load public-index");
    return r.json();
  }),
  fetch("data/timeline.json").then((r) => (r.ok ? r.json() : [])).catch(() => [])
]).then(([index, timeline]) => {
  const peopleById = Object.fromEntries((index.people || []).map((person) => [person.id, person]));
  document.querySelectorAll("[data-kind]").forEach((button) => {
    button.addEventListener("click", () => {
      filters.kind = button.dataset.kind;
      document.querySelectorAll("[data-kind]").forEach((other) => {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      draw(index, peopleById);
    });
  });
  const local = document.querySelector("#source-filter");
  local?.addEventListener("input", () => {
    filters.q = local.value.trim().toLowerCase();
    draw(index, peopleById);
  });
  draw(index, peopleById);
  drawChronology(index, timeline, peopleById);
  const hash = location.hash.slice(1);
  if (hash) document.getElementById(hash)?.scrollIntoView();
}).catch((err) => {
  const main = document.querySelector("main");
  const p = document.createElement("p");
  p.className = "callout";
  p.textContent = "The sources did not load. " + err.message;
  main?.prepend(p);
});

function bucket(source) {
  if (source.type === "obituary" || source.type === "newspaper") return "obituaries";
  if (source.type === "gravestone") return "gravestones";
  if (["civil-record", "census", "manifest"].includes(source.type)) return "civil";
  if (source.type === "podcast" || source.type === "interview") return "oral";
  return "other";
}

function draw(index, peopleById) {
  const list = document.querySelector("#source-list");
  list.textContent = "";
  let shown = 0;
  const rank = (source) => {
    if (source.id === "src-general-history-context") return 9;
    if (source.confidence === "confirmed" && source.type === "obituary") return 0;
    if (source.confidence === "confirmed") return 1;
    if (source.type === "obituary" || source.type === "gravestone") return 2;
    return 3;
  };
  const sources = (index.sources || []).slice().sort((a, b) => {
    const diff = rank(a) - rank(b);
    if (diff) return diff;
    return String(b.date_covered || "").localeCompare(String(a.date_covered || ""));
  });
  for (const source of sources) {
    if (filters.kind === "confirmed" && source.confidence !== "confirmed") continue;
    if (filters.kind !== "all" && filters.kind !== "confirmed" && bucket(source) !== filters.kind) continue;
    const hay = `${source.title} ${source.summary || ""} ${source.date_covered || ""}`.toLowerCase();
    if (filters.q && !hay.includes(filters.q)) continue;
    shown += 1;
    const article = document.createElement("article");
    article.className = "source-card" + ((source.people || []).some((id) => peopleById[id] && branchOf(peopleById[id]) === "saracco") ? " olive" : "");
    article.id = source.id;
    const bar = document.createElement("div");
    bar.className = "bar";
    const body = document.createElement("div");
    body.className = "body";
    const cite = document.createElement("p");
    cite.className = "citation";
    cite.textContent = [source.date_covered, source.type].filter(Boolean).join(" · ");
    const h = document.createElement("h3");
    h.textContent = source.title;
    const p = document.createElement("p");
    appendMarkdown(p, source.summary || "");
    body.append(cite, h, p);
    const side = document.createElement("div");
    side.className = "side";
    side.appendChild(pillEl(source.confidence));
    if (source.url) {
      const a = document.createElement("a");
      a.href = source.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Open scan";
      side.appendChild(document.createElement("br"));
      side.appendChild(a);
    }
    article.append(bar, body, side);
    list.appendChild(article);
  }
  const count = document.querySelector("#source-count");
  if (count) count.textContent = `${shown} records · ${(index.sources || []).filter((s) => s.confidence === "confirmed").length} confirmed`;
}

function drawChronology(index, timeline, peopleById) {
  const host = document.querySelector("#confirmed-chrono");
  if (!host) return;
  host.textContent = "";
  const items = (timeline || [])
    .filter((item) => item.kind === "family" && item.confidence === "confirmed" && !item.undated)
    .slice()
    .sort((a, b) => a.sort - b.sort)
    .slice(0, 8);
  for (const item of items) {
    const a = document.createElement("a");
    a.href = "timeline.html";
    const year = (String(item.yearLabel).match(/\d{4}/) || ["—"])[0];
    const person = (item.personIds || []).map((id) => peopleById[id] || peopleById[id.replace("giovanni-saracco", "giovanni-saracco-1903")]).find(Boolean);
    if (person && branchOf(person) === "borgese") a.classList.add("borgese");
    const strong = document.createElement("strong");
    strong.textContent = year;
    const span = document.createElement("span");
    span.textContent = item.title;
    a.append(strong, document.createElement("br"), span);
    host.appendChild(a);
  }
}
