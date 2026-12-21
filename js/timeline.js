import { loadFamily, pill, sourceList, figureFor, showError, fillQuoted } from "./common.js";

loadFamily().then((data) => {
  const list = document.querySelector("#timeline");
  const buttons = [...document.querySelectorAll("[data-filter]")];
  let mode = "all";
  const items = data.timeline.slice().sort((a, b) => a.sort - b.sort);
  function draw() {
    list.textContent = "";
    let openedUndated = false;
    for (const item of items) {
      if (mode === "family" && item.kind !== "family") continue;
      if (mode === "context" && item.kind !== "context") continue;
      if (mode === "confirmed" && item.confidence !== "confirmed") continue;
      if (item.undated && !openedUndated) {
        openedUndated = true;
        const h = document.createElement("h2");
        h.textContent = "Told without a year";
        const p = document.createElement("p");
        p.className = "quiet";
        p.textContent = "Nana remembers these things and does not remember the year. They are not pinned to a fake date.";
        list.append(h, p);
      }
      list.appendChild(renderEvent(item, data));
    }
  }
  for (const button of buttons) {
    button.addEventListener("click", () => {
      mode = button.dataset.filter;
      for (const other of buttons) other.setAttribute("aria-pressed", other === button ? "true" : "false");
      draw();
    });
  }
  draw();
}).catch(showError);

function renderEvent(item, data) {
  const li = document.createElement("li");
  li.className = "event" + (item.kind === "context" ? " context" : "") + (item.approx ? " approx" : "");
  const when = document.createElement("div");
  when.className = "when";
  when.textContent = item.yearLabel;
  const body = document.createElement("div");
  body.className = "body";
  body.appendChild(pill(item.kind === "context" ? "history" : item.confidence));
  const h = document.createElement("h3");
  h.textContent = item.title;
  const p = document.createElement("p");
  fillQuoted(p, item.text, item.quotes);
  body.append(h, p);
  if (item.conflict) {
    const box = document.createElement("p");
    box.className = "conflict";
    box.textContent = "Two dates or two places are in the records. Both stay on the page.";
    body.appendChild(box);
  }
  if (item.personIds) {
    const links = document.createElement("p");
    item.personIds.forEach((id, index) => {
      const person = data.peopleById[id];
      if (!person) return;
      if (person.living) {
        if (index) links.append(document.createTextNode(" · "));
        const a = document.createElement("a");
        a.href = `person.html?id=${encodeURIComponent(person.id)}`;
        a.textContent = person.displayName;
        links.appendChild(a);
        return;
      }
      if (index) links.append(document.createTextNode(" · "));
      const a = document.createElement("a");
      a.href = `person.html?id=${encodeURIComponent(id)}`;
      a.textContent = person.displayName;
      links.appendChild(a);
    });
    body.appendChild(links);
  }
  if (item.imageIds && item.imageIds.length) {
    for (const imageId of item.imageIds) {
      const image = data.imageById[imageId];
      if (image) body.appendChild(figureFor(image, data));
    }
  }
  if (item.kind === "family") body.appendChild(sourceList(item.sourceIds, data));
  else {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = "This is general history, so a reader can picture the year. It is not a fact about the family.";
    body.appendChild(note);
  }
  li.append(when, body);
  return li;
}
