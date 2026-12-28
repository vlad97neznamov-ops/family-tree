// Копия древа для тех, у кого база в Google не отвечает: берём то, что видно любому без входа,
// и оставляем только имена, даты жизни и родство. Запуск: node kopiya-dreva.mjs <файл базы> <файл копии>
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const FIELDS = ["firstName", "middleName", "lastName", "maidenName", "gender", "birthDate", "deathDate", "aliveOk",
  "fatherId", "motherId", "spouseIds", "siblingIds", "autoDad", "noDad", "private"];

const [src, out] = process.argv.slice(2);
const base = JSON.parse(readFileSync(src, "utf8"));
if (base.error || !Array.isArray(base.people)) throw new Error("База не прислала древо: " + (base.error || "нет списка людей"));

const people = base.people
  .map(({ id, data }) => ({ id, data: Object.fromEntries(FIELDS.filter((f) => (Array.isArray(data[f]) ? data[f].length : String(data[f] ?? "").trim())).map((f) => [f, data[f]])) }))
  .sort((a, b) => (a.id < b.id ? -1 : 1));

const old = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : { people: [] };
if (!people.length || people.length < old.people.length * 0.7) throw new Error(`Людей стало подозрительно мало: ${people.length} вместо ${old.people.length}`);
if (JSON.stringify(old.people) === JSON.stringify(people)) { console.log("Без изменений"); process.exit(0); }

mkdirSync(dirname(out), { recursive: true });
const date = new Date().toISOString().slice(0, 10);
writeFileSync(out, `{"date":"${date}","people":[\n${people.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
console.log(`Записано людей: ${people.length}`);
