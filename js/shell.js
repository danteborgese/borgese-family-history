const SIZES = ["100%", "125%", "150%", "175%"];
const KEY = "borgese-text-size";

function applySize(size) {
  document.documentElement.style.fontSize = size;
  const button = document.querySelector("#text-size");
  if (button) button.setAttribute("aria-label", `Text size ${size}`);
}

const saved = localStorage.getItem(KEY) || "100%";
applySize(SIZES.includes(saved) ? saved : "100%");

document.querySelector("#text-size")?.addEventListener("click", () => {
  const current = document.documentElement.style.fontSize || "100%";
  const next = SIZES[(SIZES.indexOf(current) + 1) % SIZES.length];
  localStorage.setItem(KEY, next);
  applySize(next);
});

const theme = document.querySelector('meta[name="theme-color"]');
export function setTheme(color) {
  if (theme) theme.setAttribute("content", color);
}

const nav = document.querySelector(".top nav");
if (nav && !document.querySelector("#nav-menu")) {
  const menu = document.createElement("button");
  menu.id = "nav-menu";
  menu.type = "button";
  menu.className = "nav-toggle";
  menu.textContent = "Menu";
  menu.setAttribute("aria-expanded", "false");
  menu.setAttribute("aria-controls", "site-nav");
  nav.id = "site-nav";
  nav.before(menu);
  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    menu.setAttribute("aria-expanded", open ? "true" : "false");
  });
}

document.querySelector("#open-search")?.addEventListener("click", openSearch);

function openSearch() {
  const back = document.createElement("div");
  back.className = "search-back";
  const panel = document.createElement("div");
  panel.className = "search-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Search");
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = "Find a person or a record";
  input.setAttribute("aria-label", "Find a person or a record");
  const list = document.createElement("div");
  panel.append(input, list);
  back.appendChild(panel);
  document.body.appendChild(back);
  setTheme("#2a2825");
  input.focus();
  let people = [];
  let sources = [];
  fetch("data/public-index.json").then((r) => r.json()).then((index) => {
    people = (index.people || []).map((person) => ({
      id: person.id,
      living: person.living,
      displayName: person.name,
      alsoKnownAs: [...(person.also_known_as || []), person.birth_name].filter(Boolean)
    }));
    sources = (index.sources || []).map((source) => ({
      id: source.id,
      title: source.title,
      covers: source.summary || ""
    }));
    draw();
  });
  function draw() {
    const q = input.value.trim().toLowerCase();
    list.textContent = "";
    if (q.length < 1) return;
    for (const person of people) {
      const hay = [person.displayName, ...(person.alsoKnownAs || [])].join(" ").toLowerCase();
      if (!hay.includes(q)) continue;
      const a = document.createElement("a");
      a.href = `person.html?id=${encodeURIComponent(person.id)}`;
      a.textContent = person.living ? `${person.displayName} · living, name only` : person.displayName;
      list.appendChild(a);
    }
    for (const source of sources) {
      const hay = `${source.title} ${source.covers || ""}`.toLowerCase();
      if (!hay.includes(q)) continue;
      const a = document.createElement("a");
      a.href = `sources.html#${encodeURIComponent(source.id)}`;
      a.textContent = source.title;
      list.appendChild(a);
      if (list.children.length > 24) break;
    }
  }
  input.addEventListener("input", draw);
  function close() {
    back.remove();
    setTheme("#fbf9f6");
  }
  back.addEventListener("click", (event) => { if (event.target === back) close(); });
  document.addEventListener("keydown", function onKey(event) {
    if (event.key === "Escape") {
      close();
      document.removeEventListener("keydown", onKey);
    }
  });
}

document.querySelectorAll("[data-open-filters]").forEach((button) => {
  button.addEventListener("click", () => {
    const sheet = document.querySelector("#filter-sheet");
    const back = document.querySelector("#filter-back");
    if (!sheet || !back) return;
    sheet.hidden = false;
    back.hidden = false;
    setTheme("#2a2825");
  });
});

export function closeSheet() {
  const sheet = document.querySelector("#filter-sheet");
  const back = document.querySelector("#filter-back");
  if (sheet) sheet.hidden = true;
  if (back) back.hidden = true;
  if (!document.querySelector(".viewer:not([hidden])")) setTheme("#fbf9f6");
}
document.querySelector("#filter-back")?.addEventListener("click", closeSheet);
