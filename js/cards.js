/** Text and fields for a person card. Living people get a name and nothing else. */

function treeName(person) {
  const raw = person.name || person.displayName || "";
  return raw.replace(/\s*\([^)]*\)\s*$/, "").trim() || raw;
}

export function cardModel(person) {
  const aka = (person.alsoKnownAs || []).filter(Boolean);
  if (person.living) {
    return {
      living: true,
      name: treeName(person),
      aka,
      lines: [],
      marker: "living",
      note: ""
    };
  }
  const lines = [];
  if (person.birth) {
    lines.push(dateLine("Born", person.birth));
    for (const alt of person.birth.alternates || []) {
      lines.push(`Also recorded: ${alt.date}`);
    }
  } else {
    lines.push("Birth not in our notes.");
  }
  if (person.death) {
    lines.push(dateLine("Died", person.death));
    for (const alt of person.death.alternates || []) {
      lines.push(`Also recorded: ${alt.date}`);
    }
  } else {
    lines.push("Death not in our notes.");
  }
  return {
    living: false,
    name: person.name || person.displayName,
    aka,
    lines,
    marker: person.confidence || "",
    note: ""
  };
}

function dateLine(word, block) {
  const place = block.place ? `, ${block.place}` : "";
  return `${word}: ${block.date || "date not recorded"}${place}`;
}

export function cardPlain(person) {
  const model = cardModel(person);
  const aka = model.aka.length ? `Also known as ${model.aka.join(", ")}` : "";
  return [model.name, aka, ...model.lines].filter(Boolean).join("\n");
}

export function portraitFor(person, images) {
  return (images || []).find((img) => img.kind === "portrait" && img.personId === person.id) || null;
}

export function initials(name) {
  const parts = String(name || "").split(/\s+/).filter((part) => /[A-Za-z]/.test(part));
  const letters = parts.slice(0, 2).map((part) => part[0].toUpperCase());
  return letters.join("") || "?";
}

export function compactYear(date) {
  if (!date) return "";
  const years = String(date).match(/\d{4}/g);
  if (!years) return String(date).length <= 22 ? String(date) : "";
  if (/about/i.test(date) && years.length === 1) return `about ${years[0]}`;
  return years.join(" or ");
}

export function compactPlace(place) {
  if (!place) return "";
  const first = String(place).split(". ")[0].replace(/\.$/, "").trim();
  if (first.length <= 42) return first;
  const chunk = first.split(",")[0].trim();
  return chunk.length <= 28 ? chunk : "";
}

/** A place line for a tree card. Long notes stay on the person page. */
export function cardPlace(place) {
  if (!place) return "";
  let first = String(place).split(". ")[0].replace(/\.$/, "").trim();
  if (/^(not named|unknown|place unknown)\b/i.test(first)) return "";
  if (/\b(nana|could not|index|census|obituary|hospital|story)\b/i.test(first)) return "";
  if (first.length > 24) first = first.split(",")[0].trim();
  if (!first || first.length > 24 || /^(not named|the |last |heritage)\b/i.test(first)) return "";
  return first;
}

export function treeDateLine(block, prefix) {
  if (!block) return prefix === "b." ? "Birth not recorded" : "Death not recorded";
  let year = compactYear(block.date);
  if (/^before\b/i.test(block.date || "") && year) year = `before ${year}`;
  const alts = (block.alternates || []).map((alt) => compactYear(alt.date)).filter(Boolean);
  const years = [year, ...alts.filter((item) => item && item !== year)].filter(Boolean).join(" or ");
  const place = cardPlace(block.place);
  if (!years && (block.date || "").length > 22) {
    return place ? `${prefix} ${place}` : (prefix === "b." ? "Birth not recorded" : "Death not recorded");
  }
  let text = [prefix, years, place].filter(Boolean).join(" ");
  if (text.length > 36 && alts.length && year) {
    text = [prefix, `${year} and other dates`, place].filter(Boolean).join(" ");
  }
  return text;
}
