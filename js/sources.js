import { loadFamily, pill, showError, appendMarkdown } from "./common.js";
import "./shell.js";

const filters = { kind: "all", decade: "any", person: "any", place: "any" };

loadFamily().then((data) => {
  const places = [
    "Misilmeri", "Palermo", "Castelnuovo Belbo", "Pesaro", "Genoa", "New York",
    "Queens", "Astoria", "Hackensack", "Manhattan", "Woods Hole", "Greenwich",
    "Montreal", "Flushing", "Pinelawn", "Cattolica"
  ];
  const personSelect = document.querySelector("#filter-person");
  const placeSelect = document.querySelector("#filter-place");
  for (const person of data.people.slice().sort((a, b) => a.displayName.localeCompare(b.displayName))) {
    const opt = document.createElement("option");
    opt.value = person.id;
    opt.textContent = person.displayName;
    personSelect.appendChild(opt);
  }
  for (const place of places) {
    const opt = document.createElement("option");
    opt.value = place;
    opt.textContent = place;
    placeSelect.appendChild(opt);
  }
  const decades = new Set();
  for (const source of data.sources) {
    for (const year of yearsIn(source)) decades.add(year.slice(0, 3) + "0");
  }
  const decadeSelect = document.querySelector("#filter-decade");
  for (const decade of [...decades].sort()) {
    const opt = document.createElement("option");
    opt.value = decade;
    opt.textContent = decade + "s";
    decadeSelect.appendChild(opt);
  }
  document.querySelectorAll("[data-kind]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-kind]").forEach((other) => other.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      filters.kind = button.dataset.kind;
    });
  });
  document.querySelector("#apply-filters").addEventListener("click", () => {
    filters.decade = decadeSelect.value;
    filters.person = personSelect.value;
    filters.place = placeSelect.value;
    document.querySelector("#filter-sheet").hidden = true;
    document.querySelector("#filter-back").hidden = true;
    const theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute("content", "#fbf9f6");
    draw(data);
  });
  draw(data);
  const hash = location.hash.slice(1);
  if (hash) document.getElementById(hash)?.scrollIntoView();
}).catch(showError);

function yearsIn(source) {
  return `${source.title} ${source.covers || ""}`.match(/\d{4}/g) || [];
}

function bucket(source) {
  const text = `${source.title} ${source.covers || ""}`.toLowerCase();
  if (source.kind === "podcast") return "podcast";
  if (source.kind === "story") return "story";
  if (source.kind === "history") return "history";
  if (/obituar|newspaper|enterprise|daily news/.test(text)) return "newspaper";
  if (/passenger|ship|arrival|ellis/.test(text)) return "ship";
  if (/census/.test(text)) return "census";
  if (/birth|marriage|draft|naturalization|petition|death|cemetery|grave/.test(text)) return "vital";
  return "record";
}

function draw(data) {
  const list = document.querySelector("#source-list");
  list.textContent = "";
  let shown = 0;
  for (const source of data.sources) {
    if (filters.kind !== "all" && bucket(source) !== filters.kind && source.kind !== filters.kind) continue;
    const years = yearsIn(source);
    if (filters.decade !== "any" && !years.some((year) => year.startsWith(filters.decade.slice(0, 3)))) continue;
    if (filters.place !== "any") {
      const hay = `${source.title} ${source.covers || ""}`;
      if (!hay.toLowerCase().includes(filters.place.toLowerCase())) continue;
    }
    if (filters.person !== "any") {
      const person = data.peopleById[filters.person];
      const names = [person.displayName, ...(person.alsoKnownAs || [])];
      const hay = `${source.title} ${source.covers || ""}`.toLowerCase();
      if (!names.some((name) => hay.includes(name.toLowerCase()))) continue;
    }
    shown += 1;
    const article = document.createElement("article");
    article.className = "source-card";
    article.id = source.id;
    const year = years[0] || "";
    if (year) {
      const when = document.createElement("p");
      when.className = "quiet";
      when.textContent = year;
      article.appendChild(when);
    }
    const mark = source.kind === "story" ? "family-story" : source.kind === "history" ? "history" : source.kind === "podcast" ? "podcast" : "confirmed";
    article.appendChild(pill(mark));
    const h = document.createElement("h3");
    h.textContent = source.title;
    article.appendChild(h);
    if (source.covers) {
      const p = document.createElement("p");
      appendMarkdown(p, source.covers);
      article.appendChild(p);
    }
    if (source.url) {
      const a = document.createElement("a");
      a.href = source.url;
      a.textContent = "Open the record";
      article.appendChild(a);
    }
    list.appendChild(article);
  }
  document.querySelector("#source-count").textContent = `${shown} sources`;
}
