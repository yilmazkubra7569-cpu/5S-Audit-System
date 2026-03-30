import { db, departmentsTable, questionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const departments = [
  { name: "Montajlı İmalat", color: "#3B82F6", description: "Montaj ve üretim hattı" },
  { name: "Kaynaklı İmalat", color: "#F59E0B", description: "Kaynak ve metal işleme" },
  { name: "Lojistik", color: "#10B981", description: "Depo ve lojistik operasyonları" },
  { name: "Bakım", color: "#8B5CF6", description: "Bakım ve onarım birimi" },
  { name: "Kalite", color: "#EF4444", description: "Kalite kontrol ve güvence" },
];

const globalQuestions = [
  // Seiri - Sınıfla
  { category: "seiri", text: "Çalışma alanında gereksiz malzeme, alet veya ekipman var mı?", maxScore: 10, orderIndex: 1, isGlobal: true },
  // Seiton - Sırala
  { category: "seiton", text: "Tüm alet ve malzemeler belirlenmiş yerlerinde mi?", maxScore: 10, orderIndex: 2, isGlobal: true },
  // Seiso - Sil Süpür
  { category: "seiso", text: "Çalışma alanı temiz ve düzenli mi?", maxScore: 10, orderIndex: 3, isGlobal: true },
  // Seiketsu - Standartlaştır
  { category: "seiketsu", text: "Standart çalışma prosedürleri görünür yerde mi?", maxScore: 10, orderIndex: 4, isGlobal: true },
  // Shitsuke - Sürdür
  { category: "shitsuke", text: "5S kuralları düzenli olarak uygulanıyor mu?", maxScore: 10, orderIndex: 5, isGlobal: true },
  // Genel
  { category: "seiri", text: "Güvenlik ekipmanları eksiksiz ve erişilebilir mi?", maxScore: 10, orderIndex: 6, isGlobal: true },
];

async function main() {
  console.log("Seeding database...");

  // Check if already seeded
  const existing = await db.select().from(departmentsTable).limit(1);
  if (existing.length > 0) {
    console.log("Database already seeded, skipping.");
    process.exit(0);
  }

  // Insert departments
  const insertedDepts = await db.insert(departmentsTable).values(departments).returning();
  console.log(`Inserted ${insertedDepts.length} departments`);

  // Insert global questions
  const insertedQuestions = await db.insert(questionsTable).values(globalQuestions as any).returning();
  console.log(`Inserted ${insertedQuestions.length} global questions`);

  console.log("Seeding complete!");
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
