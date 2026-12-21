import { loadFamily, mountPanzoom, showError } from "./common.js";
import { cardModel, treeDateLine, initials, portraitFor } from "./cards.js";

const CARD_W = 156;
const CARD_H = 136;
const SPOUSE = 16;
const ROW = 188;
const TOP = 36;
const LABEL_W = 248;
const GAP = 40;

const GEN = {
  5: "Great-great-great-grandparents",
  4: "Great-great-grandparents",
  3: "Great-grandparents",
  2: "Grandparents",
  1: "Parents",
  0: "Dante and Gio"
};

if (typeof document !== "undefined") loadFamily().then((data) => {
  const chart = document.querySelector("#chart");
  const viewport = document.querySelector("#tree-view");
  const params = new URLSearchParams(location.search);
  let expanded = params.get("siblings") === "open";
  let pan;

  function render() {
    const model = build(data, expanded);
    chart.style.width = model.width + "px";
    chart.style.height = model.height + "px";
    chart.textContent = "";
    chart.appendChild(drawSvg(model));
    for (const card of model.cards) chart.appendChild(drawCard(card, data));
    for (const button of model.buttons) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "chart-plus";
      el.style.left = button.x + "px";
      el.style.top = button.y + "px";
      el.textContent = expanded ? "−" : "+";
      el.setAttribute("aria-label", expanded ? "Hide brothers and sisters" : `Show ${button.count} brothers and sisters`);
      el.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        expanded = !expanded;
        document.querySelector("#zoom-sibs").textContent = expanded ? "Hide brothers and sisters" : "Show brothers and sisters";
        render();
      });
      chart.appendChild(el);
    }
    if (!pan) {
      pan = mountPanzoom(viewport);
      document.querySelector("#zoom-in").addEventListener("click", () => pan.zoomBy(1.15));
      document.querySelector("#zoom-out").addEventListener("click", () => pan.zoomBy(1 / 1.15));
      document.querySelector("#zoom-fit").addEventListener("click", () => layoutViewportAndFit());
      document.querySelector("#zoom-sibs").addEventListener("click", () => {
        expanded = !expanded;
        document.querySelector("#zoom-sibs").textContent = expanded ? "Hide brothers and sisters" : "Show brothers and sisters";
        render();
      });
      window.addEventListener("resize", () => layoutViewportAndFit());
    }
    requestAnimationFrame(() => layoutViewportAndFit());
  }

  function layoutViewportAndFit() {
    const phone = window.innerWidth <= 700;
    if (phone) viewport.style.height = phoneViewportLimit() + "px";
    else viewport.style.height = "";
    const fitted = pan.fitToContent(16);
    if (!fitted) return;
    const limit = phone ? phoneViewportLimit() : viewport.clientHeight;
    const needed = Math.ceil(fitted.contentH * fitted.scale + 32);
    const next = Math.min(limit, Math.max(needed, phone ? 96 : 240));
    if (Math.abs(viewport.clientHeight - next) > 2) {
      viewport.style.minHeight = "0px";
      viewport.style.height = next + "px";
      pan.fitToContent(16);
    }
  }

  function phoneViewportLimit() {
    const docTop = viewport.getBoundingClientRect().top + window.scrollY;
    const cap = window.innerHeight * 0.7;
    const onScreen = Math.max(220, window.innerHeight - docTop - 8);
    return Math.round(Math.min(cap, onScreen));
  }

  render();
}).catch(showError);

function build(data, expanded) {
  const cards = [];
  const wires = [];
  const buttons = [];
  const byId = {};

  function add(id, x, y) {
    const card = { id, x, y, w: CARD_W, h: CARD_H };
    cards.push(card);
    byId[id] = card;
    return card;
  }

  const taSibs = expanded ? others(data, "union-tommaso-angela", ["paul-borgese-1895"]) : [];
  const roseSibs = expanded ? others(data, "union-rose", ["josephine-farinella-1904"]) : [];
  const elisaSibs = expanded ? others(data, "union-maria-enrico", ["elisa-mariotti-1907"]) : [];
  const giovanniSibs = expanded ? others(data, "union-angelo-palmarina", ["giovanni-saracco-1903"]) : [];
  const tomSibs = expanded ? others(data, "union-tom-gloria", ["andrew-borgese"]) : [];

  const leftExtra = (taSibs.length + tomSibs.length) * (CARD_W + 12);
  const roseExtra = roseSibs.length * (CARD_W + 12);
  const giovanniExtra = giovanniSibs.length * (CARD_W + 12);
  const leftPad = LABEL_W + 24 + leftExtra;
  const sideGap = 300 + roseExtra + giovanniExtra;

  const y = (gen) => TOP + (5 - gen) * ROW;
  const paulX = leftPad;
  const josephineX = paulX + CARD_W + SPOUSE;

  const paul = add("paul-borgese-1895", paulX, y(3));
  const josephine = add("josephine-farinella-1904", josephineX, y(3));

  const paulC = center(paul);
  const josephineC = center(josephine);
  const taW = CARD_W * 2 + SPOUSE;
  let taX = paulC - taW / 2;
  let roseX = josephineC - CARD_W / 2;
  if (taX + taW + GAP > roseX) roseX = taX + taW + GAP;

  const tommaso = add("tommaso-borgese-misilmeri", taX, y(4));
  const angela = add("angela-portanova", taX + CARD_W + SPOUSE, y(4));
  const frank = add("francesco-farinella", roseX, y(4));
  const rose = add("rosa-leone", roseX + CARD_W + SPOUSE, y(4));

  // Angelo's parents' block is wider than Giovanni and Elisa and is centered
  // on them, so it sticks out to the left. Keep that block clear of Rosa.
  const sibPitch = CARD_W + 12;
  const roseSibRight = roseSibs.length
    ? josephine.x + josephine.w + 12 + (roseSibs.length - 1) * sibPitch + CARD_W
    : josephine.x + josephine.w;
  const giovanniX = Math.max(
    josephine.x + josephine.w + sideGap,
    rose.x + rose.w + GAP + taW / 2 + 14,
    roseSibRight + GAP + giovanniSibs.length * sibPitch
  );
  const elisaX = giovanniX + CARD_W + SPOUSE;
  const giovanni = add("giovanni-saracco-1903", giovanniX, y(3));
  const elisa = add("elisa-mariotti-1907", elisaX, y(3));

  const geLeft = giovanniX;
  const geRight = elisaX + CARD_W;
  const geCenter = (geLeft + geRight) / 2;
  const nanaParentsW = taW * 2 + 28;
  const angeloX = geCenter - nanaParentsW / 2;
  const enricoX = angeloX + taW + 28;
  const angelo = add("angelo-saracco", angeloX, y(4));
  const palmarina = add("palmerina-soave", angeloX + CARD_W + SPOUSE, y(4));
  const enrico = add("enrico-mariotti-1878", enricoX, y(4));
  const maria = add("maria-della-costanza", enricoX + CARD_W + SPOUSE, y(4));

  const mariaC = center(maria);
  const luciaX = mariaC - taW / 2;
  const lucia = add("lucia-cherry", luciaX, y(5));
  const husband = add("della-costanza-husband", luciaX + CARD_W + SPOUSE, y(5));
  const higher = y(4) - ROW * 2;
  const francesco = add("francesco-saracco", angeloX + (CARD_W + SPOUSE) / 2, higher);
  const fortunato = add("fortunato-mariotti", enricoX, higher);
  const filomena = add("filomena-mariotti", enricoX + CARD_W + SPOUSE, higher);

  const pjMid = marriageMid(paul, josephine);
  const geMid = marriageMid(giovanni, elisa);
  const meet = (pjMid + geMid) / 2;
  const tomX = meet - SPOUSE / 2 - CARD_W;
  const gloriaX = meet + SPOUSE / 2;
  const tom = add("thomas-borgese-1929", tomX, y(2));
  const gloria = add("gloria-borgese", gloriaX, y(2));

  const tgMid = marriageMid(tom, gloria);
  const andrewX = tgMid - CARD_W / 2;
  const andrew = add("andrew-borgese", andrewX, y(1));
  const jeanne = add("jeanne-collins", andrewX + CARD_W + SPOUSE, y(1));

  const ajMid = marriageMid(andrew, jeanne);
  const dante = add("dante-borgese", ajMid - CARD_W - 8, y(0));
  const gio = add("gio-borgese", ajMid + 8, y(0));

  marry(wires, data, "union-paul-josephine", paul, josephine);
  marry(wires, data, "union-giovanni-elisa", giovanni, elisa);
  marry(wires, data, "union-tommaso-angela", tommaso, angela);
  marry(wires, data, "union-angelo-palmarina", angelo, palmarina);
  marry(wires, data, "union-maria-enrico", enrico, maria);
  marry(wires, data, "union-lucia", lucia, husband);
  marry(wires, data, "union-rose", frank, rose);
  marry(wires, data, "union-fortunato-filomena", fortunato, filomena);
  marry(wires, data, "union-tom-gloria", tom, gloria);
  marry(wires, data, "union-andrew-jeanne", andrew, jeanne);

  descend(wires, buttons, data, "union-tommaso-angela", [tommaso, angela], [paul], "paul-borgese-1895", taSibsPlace);
  descend(wires, buttons, data, "union-rose", [frank, rose], [josephine], "josephine-farinella-1904");
  descend(wires, buttons, data, "union-francesco-saracco", [francesco], [angelo], "angelo-saracco");
  descend(wires, buttons, data, "union-fortunato-filomena", [fortunato, filomena], [enrico], "enrico-mariotti-1878");
  descend(wires, buttons, data, "union-angelo-palmarina", [angelo, palmarina], [giovanni], "giovanni-saracco-1903");
  descend(wires, buttons, data, "union-maria-enrico", [enrico, maria], [elisa], "elisa-mariotti-1907");
  descend(wires, buttons, data, "union-lucia", [lucia, husband], [maria], "maria-della-costanza");
  descend(wires, buttons, data, "union-paul-josephine", [paul, josephine], [tom], "thomas-borgese-1929");
  descend(wires, buttons, data, "union-giovanni-elisa", [giovanni, elisa], [gloria], "gloria-borgese");
  descend(wires, buttons, data, "union-tom-gloria", [tom, gloria], [andrew], "andrew-borgese");
  descend(wires, buttons, data, "union-andrew-jeanne", [andrew, jeanne], [dante, gio], null);

  function taSibsPlace() {}

  if (expanded) {
    placeRowLeft(taSibs, paul, y(3), wires, cards, data, "union-tommaso-angela", [tommaso, angela], paul);
    placeRowRight(roseSibs, josephine, y(3), wires, cards, data, "union-rose", [rose], josephine);
    placeRowRight(elisaSibs, elisa, y(3), wires, cards, data, "union-maria-enrico", [enrico, maria], elisa);
    placeRowLeft(giovanniSibs, giovanni, y(3), wires, cards, data, "union-angelo-palmarina", [angelo, palmarina], giovanni);
    placeRowLeft(tomSibs, andrew, y(1), wires, cards, data, "union-tom-gloria", [tom, gloria], andrew);
    branchFromSibling(data, wires, cards, taSibs, y(3));
  }

  const labels = Object.entries(GEN).map(([gen, text]) => ({ text, x: 8, y: y(Number(gen)) + 8 }));
  const size = cropToContent(cards, wires, buttons, labels);
  const model = { cards, wires, buttons, labels, width: size.width, height: size.height };
  audit(model);
  return model;
}

function cropToContent(cards, wires, buttons, labels) {
  const pad = 14;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const point = (x, y) => {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };
  for (const card of cards) {
    point(card.x, card.y);
    point(card.x + card.w, card.y + card.h);
  }
  for (const wire of wires) {
    if (wire.kind === "h") {
      point(Math.min(wire.x1, wire.x2), wire.y);
      point(Math.max(wire.x1, wire.x2), wire.y);
    } else if (wire.kind === "v") {
      point(wire.x1, Math.min(wire.y1, wire.y2));
      point(wire.x2, Math.max(wire.y1, wire.y2));
    }
  }
  for (const button of buttons) {
    point(button.x, button.y);
    point(button.x + 32, button.y + 32);
  }
  for (const label of labels) {
    point(label.x, label.y - 2);
    point(label.x + labelWidth(label.text), label.y + 22);
  }
  const dx = pad - minX;
  const dy = pad - minY;
  for (const card of cards) {
    card.x += dx;
    card.y += dy;
  }
  for (const wire of wires) {
    if (wire.kind === "h") {
      wire.x1 += dx;
      wire.x2 += dx;
      wire.y += dy;
    } else if (wire.kind === "v") {
      wire.x1 += dx;
      wire.x2 += dx;
      wire.y1 += dy;
      wire.y2 += dy;
    }
  }
  for (const button of buttons) {
    button.x += dx;
    button.y += dy;
  }
  for (const label of labels) {
    label.x += dx;
    label.y += dy;
  }
  return {
    width: Math.ceil(maxX - minX + pad * 2),
    height: Math.ceil(maxY - minY + pad * 2)
  };
}

function audit(model) {
  const misses = [];
  for (const wire of model.wires) {
    if (wire.kind === "h") {
      const onCard = model.cards.some((card) => {
        const y = card.y + card.h / 2;
        const bottom = card.y + card.h;
        const yMatch = Math.abs(wire.y - y) < 1.5 || Math.abs(wire.y - bottom) < 1.5;
        const xMatch = Math.abs(wire.x1 - card.x) < 1.5 || Math.abs(wire.x1 - (card.x + card.w)) < 1.5
          || Math.abs(wire.x2 - card.x) < 1.5 || Math.abs(wire.x2 - (card.x + card.w)) < 1.5
          || (wire.x1 >= card.x - 1 && wire.x1 <= card.x + card.w + 1);
        return yMatch && xMatch;
      });
      const onVert = model.wires.some((other) => other.kind === "v"
        && (Math.abs(other.y1 - wire.y) < 1.5 || Math.abs(other.y2 - wire.y) < 1.5)
        && other.x1 >= Math.min(wire.x1, wire.x2) - 1 && other.x1 <= Math.max(wire.x1, wire.x2) + 1);
      if (!onCard && !onVert) misses.push(`h ${Math.round(wire.x1)},${Math.round(wire.y)}`);
    }
    if (wire.kind === "v") {
      const endTop = model.cards.some((card) => Math.abs(wire.x2 - (card.x + card.w / 2)) < 1.5 && Math.abs(wire.y2 - card.y) < 1.5);
      const endBar = model.wires.some((other) => other.kind === "h" && Math.abs(other.y - wire.y2) < 1.5
        && wire.x2 >= Math.min(other.x1, other.x2) - 1 && wire.x2 <= Math.max(other.x1, other.x2) + 1);
      if (!endTop && !endBar) misses.push(`v-end ${Math.round(wire.x2)},${Math.round(wire.y2)}`);
    }
  }
  if (misses.length) throw new Error("Connector misses a card: " + misses.slice(0, 6).join("; "));
  const piled = overlapping(model.cards, 1);
  if (piled.length) throw new Error("Cards overlap: " + piled.slice(0, 6).join("; "));
  const plusSize = 28;
  const pluses = model.buttons.map((button) => ({ x: button.x, y: button.y, w: plusSize, h: plusSize, id: button.unionId }));
  const plusPile = overlapping(pluses, 1);
  if (plusPile.length) throw new Error("Couple buttons overlap: " + plusPile.slice(0, 4).join("; "));
}

function overlapping(rects, gap) {
  const hits = [];
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > gap && oy > gap) hits.push(`${a.id} and ${b.id} (${Math.round(ox)}×${Math.round(oy)})`);
    }
  }
  return hits;
}

function others(data, unionId, directIds) {
  const union = data.unions.find((item) => item.id === unionId);
  const direct = new Set(directIds);
  return union.children.filter((child) => !direct.has(child.id)).map((child) => child.id);
}

function placeRowLeft(ids, anchor, y, wires, cards, data, unionId, parents, directCard) {
  ids.forEach((id, index) => {
    const x = anchor.x - (ids.length - index) * (CARD_W + 12);
    const card = { id, x, y, w: CARD_W, h: CARD_H };
    cards.push(card);
    remember(wires, card);
  });
  const placed = ids.map((id) => findCard(wires, id)).concat([directCard]);
  siblingWire(wires, data, unionId, parents, placed);
}

function placeRowRight(ids, anchor, y, wires, cards, data, unionId, parents, directCard) {
  ids.forEach((id, index) => {
    const x = anchor.x + anchor.w + 12 + index * (CARD_W + 12);
    const card = { id, x, y, w: CARD_W, h: CARD_H };
    cards.push(card);
    remember(wires, card);
  });
  const placed = [directCard].concat(ids.map((id) => findCard(wires, id)));
  siblingWire(wires, data, unionId, parents, placed);
}

function remember(wires, card) {
  wires._cards = wires._cards || {};
  wires._cards[card.id] = card;
}

function findCard(wires, id) {
  return wires._cards[id];
}

function branchFromSibling(data, wires, cards, sibIds, sibY) {
  for (const id of sibIds) {
    const sib = findCard(wires, id);
    if (!sib) continue;
    const unions = (data.marriagesOf[id] || []).filter((union) => union.children.length || union.partners.length > 1);
    for (const union of unions) {
      const partners = union.partners.filter((pid) => pid !== id);
      let spouse = null;
      partners.forEach((pid, index) => {
        const card = { id: pid, x: sib.x + (index + 1) * (CARD_W + SPOUSE), y: sibY, w: CARD_W, h: CARD_H };
        cards.push(card);
        remember(wires, card);
        spouse = card;
        marryPair(wires, data, union, sib, card);
      });
      union.children.forEach((child, index) => {
        const card = {
          id: child.id,
          x: sib.x + index * (CARD_W + 12),
          y: sibY + ROW,
          w: CARD_W,
          h: CARD_H
        };
        cards.push(card);
        remember(wires, card);
        const origin = marriagePoint(sib, spouse);
        elbow(wires, origin.x, origin.y, center(card), card.y, child.confidence !== "confirmed");
      });
    }
  }
}

function center(card) {
  return card.x + card.w / 2;
}

function marriageMid(left, right) {
  return (left.x + left.w + right.x) / 2;
}

function marriagePoint(left, right) {
  if (!right) return { x: center(left), y: left.y + left.h };
  return { x: marriageMid(left, right), y: left.y + left.h / 2 };
}

function marry(wires, data, unionId, left, right) {
  const union = data.unions.find((item) => item.id === unionId) || { confidence: "likely", children: [] };
  wires.push({
    kind: "h",
    x1: left.x + left.w,
    x2: right.x,
    y: left.y + left.h / 2,
    dashed: union.confidence !== "confirmed"
  });
}

function marryPair(wires, data, union, left, right) {
  wires.push({
    kind: "h",
    x1: left.x + left.w,
    x2: right.x,
    y: left.y + left.h / 2,
    dashed: union.confidence !== "confirmed"
  });
}

function descend(wires, buttons, data, unionId, parents, children, directId) {
  const union = data.unions.find((item) => item.id === unionId) || { confidence: "likely", children: [] };
  const link = directId ? union.children.find((child) => child.id === directId) : union.children[0];
  const dashed = !link || link.confidence !== "confirmed";
  const origin = parents.length === 1 ? { x: center(parents[0]), y: parents[0].y + parents[0].h } : marriagePoint(parents[0], parents[1]);
  const targets = children.map((card) => center(card));
  const barY = Math.min(...children.map((card) => card.y)) - 26;
  wires.push({ kind: "v", x1: origin.x, y1: origin.y, x2: origin.x, y2: barY, dashed });
  const left = Math.min(origin.x, ...targets);
  const right = Math.max(origin.x, ...targets);
  wires.push({ kind: "h", x1: left, x2: Math.max(left, right), y: barY, dashed });
  children.forEach((card) => {
    wires.push({ kind: "v", x1: center(card), y1: barY, x2: center(card), y2: card.y, dashed });
  });
  const hidden = union.children.filter((child) => !children.some((card) => card.id === child.id));
  if (hidden.length && parents.length) {
    buttons.push({
      unionId,
      x: origin.x - 16,
      y: origin.y + 8,
      count: hidden.length
    });
  }
}

function siblingWire(wires, data, unionId, parents, cards) {
  const union = data.unions.find((item) => item.id === unionId);
  const dashed = union.children.some((child) => child.confidence !== "confirmed");
  const targets = cards.map((card) => center(card));
  const barY = cards[0].y - 26;
  wires.push({
    kind: "h",
    x1: Math.min(...targets),
    x2: Math.max(...targets),
    y: barY,
    dashed
  });
  for (const card of cards) {
    wires.push({ kind: "v", x1: center(card), y1: barY, x2: center(card), y2: card.y, dashed });
  }
}

function elbow(wires, x1, y1, x2, y2, dashed) {
  const barY = y2 - 26;
  wires.push({ kind: "v", x1, y1, x2: x1, y2: barY, dashed });
  wires.push({ kind: "h", x1, x2, y: barY, dashed });
  wires.push({ kind: "v", x1: x2, y1: barY, x2, y2, dashed });
}

function labelWidth(text) {
  if (typeof document === "undefined") return Math.ceil(text.length * 7.2);
  const canvas = labelWidth.canvas || (labelWidth.canvas = document.createElement("canvas"));
  const ctx = canvas.getContext("2d");
  ctx.font = "700 12px 'Avenir Next', 'Segoe UI', sans-serif";
  return Math.ceil(ctx.measureText(text).width);
}

export { build as buildTree };

function drawSvg(model) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "chart-svg");
  svg.setAttribute("width", model.width);
  svg.setAttribute("height", model.height);
  svg.setAttribute("viewBox", `0 0 ${model.width} ${model.height}`);
  for (const label of model.labels) {
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", label.x);
    text.setAttribute("y", label.y + 18);
    text.setAttribute("class", "chart-gen");
    text.textContent = label.text;
    svg.appendChild(text);
  }
  for (const wire of model.wires) {
    if (wire.kind === "card") {
      model.cards.push(wire.card);
      continue;
    }
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const d = wire.kind === "h"
      ? `M ${wire.x1} ${wire.y} L ${wire.x2} ${wire.y}`
      : `M ${wire.x1} ${wire.y1} L ${wire.x2} ${wire.y2}`;
    path.setAttribute("d", d);
    path.setAttribute("class", wire.dashed ? "wire dashed" : "wire");
    svg.appendChild(path);
  }
  return svg;
}

function drawCard(card, data) {
  const person = data.peopleById[card.id];
  const model = cardModel(person);
  const a = document.createElement("a");
  a.className = "node" + (model.living ? " is-living" : "");
  a.href = `person.html?id=${encodeURIComponent(person.id)}`;
  a.style.left = card.x + "px";
  a.style.top = card.y + "px";
  a.style.width = card.w + "px";
  const face = document.createElement("span");
  face.className = "node-photo";
  const portrait = portraitFor(person, data.images);
  if (portrait && !person.living) {
    const img = document.createElement("img");
    img.src = portrait.file;
    img.alt = "";
    face.appendChild(img);
  } else {
    face.textContent = initials(person.displayName);
    face.title = "No photo yet";
  }
  const name = document.createElement("strong");
  name.textContent = model.name;
  a.append(face, name);
  if (!model.living) {
    const dot = document.createElement("span");
    dot.className = `dot dot-${model.marker}`;
    dot.title = { confirmed: "Confirmed", likely: "Likely", possible: "Possible", "family-story": "Family story" }[model.marker] || "Family story";
    a.appendChild(dot);
    a.appendChild(yearLine(person.birth, "b."));
    a.appendChild(yearLine(person.death, "d."));
  }
  return a;
}

function yearLine(block, prefix) {
  const span = document.createElement("span");
  span.className = "node-year";
  span.textContent = treeDateLine(block, prefix);
  return span;
}

// buttons are filled after svg because expanded state is toggled outside
function drawButtons(buttons, onToggle) {
  return buttons.map((button) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "chart-plus";
    el.style.left = button.x + "px";
    el.style.top = button.y + "px";
    el.textContent = "+";
    el.setAttribute("aria-label", `Show ${button.count} brothers and sisters`);
    el.addEventListener("click", (event) => {
      event.stopPropagation();
      event.preventDefault();
      onToggle();
    });
    return el;
  });
}

// The render() above expects model.buttons to already be elements.
// Rebuild render to attach toggles here by patching build's buttons into elements in render.
// Done in the patched render at the bottom of this file if needed.
void drawButtons;
