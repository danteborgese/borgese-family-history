import { loadFamily, pill, showError } from "./common.js";

loadFamily().then((data) => {
  const list = document.querySelector("#people");
  const input = document.querySelector("#find");
  const people = data.people.slice().sort((a, b) => a.displayName.localeCompare(b.displayName));
  function draw() {
    const q = input.value.trim().toLowerCase();
    list.textContent = "";
    for (const person of people) {
      const hay = [person.displayName, ...(person.alsoKnownAs || [])].join(" ").toLowerCase();
      if (q && !hay.includes(q)) continue;
      const a = document.createElement("a");
      a.href = `person.html?id=${encodeURIComponent(person.id)}`;
      const name = document.createElement("span");
      name.textContent = person.displayName;
      a.appendChild(name);
      a.appendChild(pill(person.living ? "living" : person.confidence));
      list.appendChild(a);
    }
  }
  input.addEventListener("input", draw);
  draw();
}).catch(showError);
