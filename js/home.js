import { appendMarkdown } from "./common.js";
import {
  branchLabel,
  branchOf,
  encyclopediaName,
  familyOf,
  generationBucket,
  lifespanLine,
  lifespanYears,
  pillEl,
  shortName,
  sourcesFor,
  verbatimFrom
} from "./archive.js";

const FEATURED = [
  "tommaso-borgese-misilmeri",
  "paul-borgese-1895",
  "josephine-farinella-1904",
  "thomas-borgese-1915",
  "rosalia-borgese-hackensack",
  "thomas-borgese-1929",
  "angelo-saracco",
  "palmerina-soave",
  "enrico-mariotti-1878",
  "maria-della-costanza",
  "carlo-mirto",
  "giovanni-saracco-1903",
  "elisa-mariotti-1907",
  "gloria-borgese",
  "joseph-borgese",
  "peter-anthony-borgese",
  "andrew-borgese",
  "dante-borgese"
];

const state = {
  index: null,
  peopleById: {},
  branch: "all",
  selected: "giovanni-saracco-1903",
  jump: "all",
  drawerOpen: false
};

async function loadIndex() {
  const response = await fetch("data/public-index.json");
  if (!response.ok) throw new Error("Could not load public-index");
  return response.json();
}

function visiblePeople() {
  return FEATURED.map((id) => state.peopleById[id]).filter(Boolean).filter((person) => {
    if (state.branch !== "all" && branchOf(person) !== state.branch && !(person.id === "gloria-borgese" && state.branch === "saracco")) {
      return false;
    }
    if (state.jump === "all") return true;
    return generationBucket(person) === state.jump;
  });
}

function generations(people) {
  const rows = [
    { id: "early", label: "Earliest records", note: "People whose notes place them before 1903" },
    { id: "mid", label: "1903–1914", note: "Mid-century records" },
    { id: "later", label: "1915–1972", note: "Confirmed obituaries and later records" },
    { id: "undated", label: "Years not recorded", note: "No birth or death year in the notes" },
    { id: "living", label: "Living family", note: "Names and family links only" }
  ];
  return rows.map((row) => ({
    ...row,
    people: people.filter((person) => generationBucket(person) === row.id)
  })).filter((row) => row.people.length);
}

function renderTree() {
  const board = document.querySelector("#generation-tree");
  if (!board) return;
  board.textContent = "";
  for (const row of generations(visiblePeople())) {
    const wrap = document.createElement("div");
    wrap.className = "gen-row";
    wrap.id = `gen-${row.id}`;
    const label = document.createElement("div");
    label.className = "gen-label";
    label.textContent = row.label;
    const nodes = document.createElement("div");
    nodes.className = "gen-nodes";
    for (const person of row.people) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `tree-node ${branchOf(person)}${person.living ? " is-living" : ""}${person.id === state.selected ? " is-selected" : ""}`;
      button.dataset.id = person.id;
      const name = document.createElement("strong");
      name.textContent = shortName(person);
      const meta = document.createElement("span");
      meta.className = "meta";
      if (person.living) meta.textContent = "Living · name only";
      else meta.textContent = [lifespanYears(person), (person.places || [])[0]].filter(Boolean).join(" · ") || "Years not in our notes";
      button.append(name, meta);
      button.addEventListener("click", () => selectPerson(person.id));
      nodes.appendChild(button);
    }
    wrap.append(label, nodes);
    board.appendChild(wrap);
  }
}

function selectPerson(id) {
  state.selected = id;
  state.drawerOpen = true;
  renderTree();
  renderDrawer();
}

function renderDrawer() {
  const host = document.querySelector("#person-drawer");
  if (!host) return;
  const person = state.peopleById[state.selected];
  const mobile = window.matchMedia("(max-width: 900px)").matches;
  host.textContent = "";
  if (!person || (mobile && !state.drawerOpen)) {
    host.hidden = true;
    host.classList.remove("mobile-sheet");
    return;
  }
  host.hidden = false;
  const kicker = document.createElement("p");
  kicker.className = "branch-kicker";
  kicker.textContent = branchLabel(branchOf(person));
  const title = document.createElement("h2");
  title.textContent = shortName(person);
  const years = document.createElement("p");
  years.className = "citation";
  years.textContent = person.living ? "Living · name and family links only" : lifespanLine(person);
  host.append(kicker, title, years, pillEl(person.living ? "living" : person.confidence));

  const family = familyOf(person, state.peopleById);
  const list = document.createElement("ul");
  list.className = "fact-list";
  const add = (label, people) => {
    if (!people.length) return;
    const li = document.createElement("li");
    li.append(`${label}: `);
    people.forEach((item, index) => {
      if (index) li.append(", ");
      const a = document.createElement("a");
      a.href = `person.html?id=${encodeURIComponent(item.id)}`;
      a.textContent = item.living ? item.name : shortName(item);
      li.appendChild(a);
    });
    list.appendChild(li);
  };
  add("Parents", family.parents);
  add("Spouse", family.spouses);
  add("Children", family.children);
  if (!person.living && person.death_place) {
    const li = document.createElement("li");
    li.textContent = `Place: ${person.death_place}`;
    list.appendChild(li);
  }
  host.appendChild(list);

  if (!person.living) {
    const sources = sourcesFor(person, state.index.sources);
    const primary = sources.find((source) => source.type === "obituary") || sources[0];
    if (primary) {
      const box = document.createElement("div");
      box.className = "drawer-source";
      const quote = verbatimFrom(primary.summary);
      box.textContent = quote ? `${primary.title}. ${quote}` : `${primary.title}. ${primary.summary || ""}`;
      host.appendChild(box);
    }
  } else {
    const note = document.createElement("p");
    note.className = "quiet";
    note.textContent = "Living relatives appear as names and family links only.";
    host.appendChild(note);
  }

  const open = document.createElement("a");
  open.className = "btn";
  open.href = `person.html?id=${encodeURIComponent(person.id)}`;
  open.textContent = `Open ${shortName(person)}'s page`;
  host.appendChild(open);

  if (mobile) {
    host.classList.add("mobile-sheet");
    const close = document.createElement("button");
    close.type = "button";
    close.className = "chip";
    close.textContent = "Close preview";
    close.addEventListener("click", () => {
      state.drawerOpen = false;
      renderDrawer();
    });
    host.appendChild(close);
  } else {
    host.classList.remove("mobile-sheet");
  }
}

function wireFilters() {
  document.querySelectorAll("[data-branch]").forEach((button) => {
    button.addEventListener("click", () => {
      state.branch = button.dataset.branch;
      document.querySelectorAll("[data-branch]").forEach((other) => {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      renderTree();
    });
  });
  document.querySelectorAll("[data-jump]").forEach((button) => {
    button.addEventListener("click", () => {
      state.jump = button.dataset.jump;
      document.querySelectorAll("[data-jump]").forEach((other) => {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      renderTree();
      const target = document.querySelector(`#gen-${state.jump === "all" ? "early" : state.jump}`);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      const view = button.dataset.view;
      document.querySelectorAll("[data-view]").forEach((other) => {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      const gen = document.querySelector("#panel-generations");
      const fan = document.querySelector("#panel-fan");
      const full = document.querySelector("#panel-full");
      if (gen) gen.hidden = view !== "generations";
      if (fan) fan.hidden = view !== "fan";
      if (full) full.hidden = view !== "full";
    });
  });
}

loadIndex().then((index) => {
  state.index = index;
  state.peopleById = Object.fromEntries((index.people || []).map((person) => [person.id, person]));
  const params = new URLSearchParams(location.search);
  if (params.get("id") && state.peopleById[params.get("id")]) state.selected = params.get("id");
  wireFilters();
  renderTree();
  renderDrawer();
  const count = document.querySelector("#archive-count");
  if (count) {
    count.textContent = `${index.counts.people} people · ${index.counts.sources} sources · ${index.counts.stories} stories · ${index.counts.photos} photographs`;
  }
}).catch((err) => {
  const main = document.querySelector("main");
  const p = document.createElement("p");
  p.className = "callout";
  p.textContent = "The family pages did not load. Start a small web server in this folder and try again. " + err.message;
  main?.prepend(p);
});

void appendMarkdown;
void encyclopediaName;
