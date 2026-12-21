import { encyclopediaName, pillEl, searchHaystack } from "./archive.js";

fetch("data/public-index.json").then((r) => {
  if (!r.ok) throw new Error("Could not load public-index");
  return r.json();
}).then((index) => {
  const list = document.querySelector("#people");
  const input = document.querySelector("#find");
  const people = (index.people || []).slice().sort((a, b) => a.name.localeCompare(b.name));
  function draw() {
    const q = (input.value || "").trim().toLowerCase();
    list.textContent = "";
    for (const person of people) {
      if (q && !searchHaystack(person, index.sources).includes(q)) continue;
      const a = document.createElement("a");
      a.href = `person.html?id=${encodeURIComponent(person.id)}`;
      const name = document.createElement("span");
      name.textContent = encyclopediaName(person);
      a.append(name, pillEl(person.living ? "living" : person.confidence));
      list.appendChild(a);
    }
  }
  input.addEventListener("input", draw);
  const params = new URLSearchParams(location.search);
  if (params.get("q")) input.value = params.get("q");
  draw();
}).catch((err) => {
  const main = document.querySelector("main");
  const p = document.createElement("p");
  p.className = "callout";
  p.textContent = "The people list did not load. " + err.message;
  main?.prepend(p);
});
