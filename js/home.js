import { loadFamily, pill, figureFor, showError } from "./common.js";

loadFamily().then((data) => {
  const quote = document.querySelector("#origin-quote");
  if (quote) quote.prepend(pill("family-story"));
  const host = document.querySelector("#featured");
  const h = document.createElement("h2");
  h.textContent = "The records, up close";
  const p = document.createElement("p");
  p.textContent = "These two pages are the heart of what we can prove about Paul Borgese, Tom's father. Tap a picture to enlarge it. His full page holds every date, including the ones that disagree.";
  host.append(h, p);
  for (const id of ["img-draft", "img-petition"]) {
    host.appendChild(figureFor(data.imageById[id], data));
  }
  const more = document.createElement("p");
  const a = document.createElement("a");
  a.href = "person.html?id=paul-borgese-1895";
  a.textContent = "Open Paul Borgese's page";
  more.appendChild(a);
  host.appendChild(more);
}).catch(showError);
