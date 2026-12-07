/** Text and fields for a person card. Living people get a name and nothing else. */

export function cardModel(person) {
  const aka = (person.alsoKnownAs || []).filter(Boolean);
  if (person.living) {
    return {
      living: true,
      name: person.displayName,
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
    name: person.displayName,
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
