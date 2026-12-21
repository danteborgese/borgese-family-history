const PAGE = document.body.dataset.page || "";

export function setTheme(color) {
  const theme = document.querySelector('meta[name="theme-color"]');
  if (theme) theme.setAttribute("content", color);
}

function currentFile() {
  const file = location.pathname.split("/").pop() || "index.html";
  return file === "" ? "index.html" : file;
}

function navCurrent(href) {
  const file = currentFile();
  if (href === "index.html") return file === "index.html" || file === "tree.html" || file === "fan.html";
  if (href === "people.html") return file === "people.html" || file === "person.html";
  return file === href;
}

function buildHeader() {
  if (document.querySelector(".site-header")) return;
  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <a class="brand" href="index.html">
      <span class="brand-mark" aria-hidden="true">B</span>
      <span class="brand-name">Borgese Family Archive</span>
    </a>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="site-nav" id="site-nav" aria-label="Sections">
      <a href="tree.html">Tree</a>
      <a href="people.html">People</a>
      <a href="timeline.html">Timeline</a>
      <a href="sources.html">Sources</a>
      <a href="crest.html">Crest</a>
      <a href="gallery.html">Gallery</a>
    </nav>
    <form class="archive-search" role="search">
      <input id="archive-q" type="search" placeholder="Search names, towns, years" aria-label="Search archive by name, town, or year" autocomplete="off">
      <div class="search-results" id="search-results" hidden></div>
    </form>
  `;
  const skip = document.querySelector(".skip");
  if (skip) skip.after(header);
  else document.body.prepend(header);

  header.querySelectorAll(".site-nav a").forEach((link) => {
    if (navCurrent(link.getAttribute("href"))) link.setAttribute("aria-current", "page");
  });

  const toggle = header.querySelector(".nav-toggle");
  toggle.addEventListener("click", () => {
    const open = header.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
}

function buildBottomNav() {
  if (document.querySelector(".bottom-nav")) return;
  const nav = document.createElement("nav");
  nav.className = "bottom-nav";
  nav.setAttribute("aria-label", "Phone sections");
  nav.innerHTML = `
    <a href="tree.html">Tree</a>
    <a href="people.html">People</a>
    <a href="timeline.html">Timeline</a>
    <a href="sources.html">Sources</a>
  `;
  nav.querySelectorAll("a").forEach((link) => {
    if (navCurrent(link.getAttribute("href"))) link.setAttribute("aria-current", "page");
  });
  document.body.appendChild(nav);
}

function hideLegacyChrome() {
  document.querySelectorAll("header.top").forEach((el) => { el.hidden = true; });
}

async function wireSearch() {
  const input = document.querySelector("#archive-q");
  const box = document.querySelector("#search-results");
  if (!input || !box) return;
  let index = null;
  async function load() {
    if (index) return index;
    const response = await fetch("data/public-index.json");
    index = await response.json();
    return index;
  }
  function close() {
    box.hidden = true;
    box.textContent = "";
  }
  input.addEventListener("input", async () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 1) {
      close();
      return;
    }
    const data = await load();
    box.textContent = "";
    let shown = 0;
    for (const person of data.people || []) {
      const hay = [
        person.name,
        person.birth_name,
        ...(person.also_known_as || []),
        ...(person.married_names || []),
        ...(person.places || []),
        person.living ? "" : person.birth_date,
        person.living ? "" : person.death_date
      ].join(" ").toLowerCase();
      if (!hay.includes(q)) continue;
      const a = document.createElement("a");
      a.href = `person.html?id=${encodeURIComponent(person.id)}`;
      a.textContent = person.living ? person.name : person.name;
      const small = document.createElement("small");
      small.textContent = person.living ? "Living · name only" : (person.places || []).slice(0, 2).join(" · ");
      a.appendChild(small);
      box.appendChild(a);
      shown += 1;
      if (shown >= 8) break;
    }
    for (const source of data.sources || []) {
      if (shown >= 12) break;
      const hay = `${source.title} ${source.summary || ""} ${source.date_covered || ""}`.toLowerCase();
      if (!hay.includes(q)) continue;
      const a = document.createElement("a");
      a.href = `sources.html#${encodeURIComponent(source.id)}`;
      a.textContent = source.title;
      box.appendChild(a);
      shown += 1;
    }
    box.hidden = shown === 0;
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".archive-search")) close();
  });
}

hideLegacyChrome();
buildHeader();
buildBottomNav();
wireSearch();
setTheme("#FAF8F4");
void PAGE;
