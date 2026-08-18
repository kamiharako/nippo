import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// docs/test-specification.md §5 テスト環境（案）: 上長1名・部下2名の関係を含む営業担当者3名、顧客5件程度
async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const manager = await prisma.salesRep.upsert({
    where: { email: "sato@example.com" },
    update: {},
    create: { name: "佐藤太郎", email: "sato@example.com", passwordHash },
  });

  const suzuki = await prisma.salesRep.upsert({
    where: { email: "suzuki@example.com" },
    update: { managerId: manager.id },
    create: { name: "鈴木花子", email: "suzuki@example.com", passwordHash, managerId: manager.id },
  });

  const tanaka = await prisma.salesRep.upsert({
    where: { email: "tanaka@example.com" },
    update: { managerId: manager.id },
    create: { name: "田中一郎", email: "tanaka@example.com", passwordHash, managerId: manager.id },
  });

  const customerData = [
    { name: "株式会社サンプル", contactPerson: "山田様", phone: "03-1234-5678", address: "東京都千代田区1-1-1" },
    { name: "株式会社テスト", contactPerson: "高橋様", phone: "03-2345-6789", address: "東京都中央区2-2-2" },
    { name: "有限会社デモ商事", contactPerson: "伊藤様", phone: "03-3456-7890", address: "東京都港区3-3-3" },
    { name: "株式会社フィクション", contactPerson: "渡辺様", phone: "03-4567-8901", address: "東京都新宿区4-4-4" },
    { name: "サンプル工業株式会社", contactPerson: "中村様", phone: "03-5678-9012", address: "東京都渋谷区5-5-5" },
  ];

  const customers = [];
  for (const data of customerData) {
    const existing = await prisma.customer.findFirst({ where: { name: data.name } });
    customers.push(existing ?? (await prisma.customer.create({ data })));
  }

  const existingDraft = await prisma.dailyReport.findFirst({
    where: { salesRepId: suzuki.id, reportDate: new Date("2026-08-07") },
  });
  if (!existingDraft) {
    await prisma.dailyReport.create({
      data: {
        salesRepId: suzuki.id,
        reportDate: new Date("2026-08-07"),
        problem: "A社の見積回答待ちで進捗が止まっている",
        plan: "B社に見積書を再送する",
        status: "draft",
        visits: {
          create: [{ customerId: customers[0].id, visitContent: "新製品の提案。見積依頼を受領。", sortOrder: 0 }],
        },
      },
    });
  }

  const existingSubmitted = await prisma.dailyReport.findFirst({
    where: { salesRepId: tanaka.id, reportDate: new Date("2026-08-06") },
  });
  if (!existingSubmitted) {
    await prisma.dailyReport.create({
      data: {
        salesRepId: tanaka.id,
        reportDate: new Date("2026-08-06"),
        problem: "C社の担当者と連絡が取れない",
        plan: "D社へ定期訪問を行う",
        status: "submitted",
        submittedAt: new Date(),
        visits: {
          create: [
            { customerId: customers[1].id, visitContent: "定期訪問。特に進捗なし。", sortOrder: 0 },
            { customerId: customers[2].id, visitContent: "新規開拓の初回訪問。好感触。", sortOrder: 1 },
          ],
        },
      },
    });
  }

  console.log("Seed data:");
  console.log(`  manager: ${manager.email} / password123`);
  console.log(`  sales reps: ${suzuki.email}, ${tanaka.email} / password123`);
  console.log(`  customers: ${customers.length}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
