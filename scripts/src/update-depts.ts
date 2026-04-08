import { db, departmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function main() {
  await db.update(departmentsTable)
    .set({ name: "Montajlı İmalat 1" })
    .where(eq(departmentsTable.name, "Montajlı İmalat"));

  const existing = await db.select().from(departmentsTable);
  console.log("Existing:", existing.map(d => d.name));
  const existingNames = new Set(existing.map(d => d.name));

  const toAdd = [
    { name: "Montajlı İmalat 2", color: "#6366F1", description: "İkinci montaj hattı" },
    { name: "Mekanik Atölye", color: "#EC4899", description: "Mekanik üretim atölyesi" },
  ].filter(d => !existingNames.has(d.name));

  if (toAdd.length > 0) {
    const inserted = await db.insert(departmentsTable).values(toAdd).returning();
    console.log("Inserted:", inserted.map(d => d.name));
  }
  console.log("Done.");
  process.exit(0);
}
main().catch(err => { console.error(err); process.exit(1); });
