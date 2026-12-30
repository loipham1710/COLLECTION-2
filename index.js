const SHEET_URLS = {
  diecast: "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/gviz/tq?tqx=out:csv&sheet=DIECAST",
  pokemon: "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/gviz/tq?tqx=out:csv&sheet=POK%C3%89MON",
  digimon: "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/gviz/tq?tqx=out:csv&sheet=DIGIMON",
  mecha: "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/gviz/tq?tqx=out:csv&sheet=MECHA",
  dinosaurs: "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/gviz/tq?tqx=out:csv&sheet=DINOSAURS"
};

function parseCsvLine(line) {
  const out = [];
  let cur = "", inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { inQuotes = !inQuotes; continue; }
    if (ch === "," && !inQuotes) { out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function parsePriceVnd(raw) {
  const cleaned = String(raw || "").replace(/\s+/g, "").replace(",", ".").replace(/[^0-9.]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? Math.round(num * 1000) : 0;
}

async function syncFromGoogleSheets() {
  for (const [catId, url] of Object.entries(SHEET_URLS)) {
    const res = await fetch(url, { cache: "no-store" });
    const text = await res.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) continue;

    const headers = parseCsvLine(lines[0]).map(h => h.toUpperCase());
    const idx = (name) => headers.indexOf(name);

    state.items[catId] = lines.slice(1).map((line, i) => {
      const cols = parseCsvLine(line);
      const name = cols[idx("NAME")] || cols[idx("POKEMON")] || cols[idx("DIGIMON")] || "";
      if (!name) return null;

      const tags = [
        cols[idx("YEAR")],
        cols[idx("SERIES")],
        cols[idx("COUNTRY")],
        cols[idx("SIZE")]
      ].filter(Boolean);

      return {
        id: `${catId}_${i + 1}`,
        name,
        manufacturer: cols[idx("MANUFACTURER")] || "",
        brand: cols[idx("BRAND")] || "",
        cls: cols[idx("CLASS")] || cols[idx("TYPE")] || "",
        extra: cols[idx("YEAR")] || cols[idx("GENERATION")] || cols[idx("MOVIE")] || cols[idx("CLASS")] || "",
        price: parsePriceVnd(cols[idx("PRICE")]),
        tags,
        image: cols[idx("IMAGE")] || "" // thêm cột IMAGE trong Sheet nếu muốn pop up ảnh
      };
    }).filter(Boolean);
  }
  saveState();
  render();
}
