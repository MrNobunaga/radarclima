import fs from "node:fs";
import path from "node:path";

const dir = path.resolve("data");
const file = path.join(dir, "database.json");
fs.mkdirSync(dir, { recursive: true });

export function loadDb() {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch { return { offers: [], seen: {}, history: {} }; }
}
export function saveDb(db) {
  fs.writeFileSync(file, JSON.stringify(db, null, 2));
}
