import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { DayOfWeek } from "../src/generated/prisma/enums";

const prisma = new PrismaClient({
  adapter: new PrismaPg(process.env.DATABASE_URL!),
});

const IDS = {
  distributor: "a0000000-0000-4000-8000-000000000001",
  rep1: "b0000000-0000-4000-8000-000000000001",
  rep2: "b0000000-0000-4000-8000-000000000002",
  beat1: "c0000000-0000-4000-8000-000000000001",
  beat2: "c0000000-0000-4000-8000-000000000002",
} as const;

async function main() {
  await prisma.distributor.upsert({
    where: { id: IDS.distributor },
    update: {},
    create: {
      id: IDS.distributor,
      name: "Sharma Distributors",
      regionCode: "IN-S",
    },
  });

  for (const rep of [
    { id: IDS.rep1, name: "Arun Kumar", phone: "+919800000001" },
    { id: IDS.rep2, name: "Meena Iyer", phone: "+919800000002" },
  ]) {
    await prisma.salesRep.upsert({
      where: { id: rep.id },
      update: { name: rep.name, phone: rep.phone },
      create: { ...rep, distributorId: IDS.distributor },
    });
  }

  await prisma.beat.upsert({
    where: { id: IDS.beat1 },
    update: {},
    create: {
      id: IDS.beat1,
      name: "Koramangala Morning Beat",
      salesRepId: IDS.rep1,
      dayOfWeek: DayOfWeek.MONDAY,
    },
  });
  await prisma.beat.upsert({
    where: { id: IDS.beat2 },
    update: {},
    create: {
      id: IDS.beat2,
      name: "Indiranagar Evening Beat",
      salesRepId: IDS.rep2,
      dayOfWeek: DayOfWeek.TUESDAY,
    },
  });

  const outlets = [
    { id: "d0000000-0000-4000-8000-000000000001", name: "KR Market General Stores", beatId: IDS.beat1, lat: 12.9759, lng: 77.6012, creditLimit: "10000.00", currentDue: "2000.00" },
    { id: "d0000000-0000-4000-8000-000000000002", name: "MG Road Supermarket", beatId: IDS.beat1, lat: 12.9752, lng: 77.6069, creditLimit: "15000.00", currentDue: "5000.00" },
    { id: "d0000000-0000-4000-8000-000000000003", name: "Jayanagar Kirana", beatId: IDS.beat1, lat: 12.9250, lng: 77.5938, creditLimit: "8000.00", currentDue: "0.00" },
    { id: "d0000000-0000-4000-8000-000000000004", name: "Indiranagar Fresh Mart", beatId: IDS.beat2, lat: 12.9719, lng: 77.6412, creditLimit: "12000.00", currentDue: "3000.00" },
    { id: "d0000000-0000-4000-8000-000000000005", name: "HSR Layout Daily Needs", beatId: IDS.beat2, lat: 12.9116, lng: 77.6474, creditLimit: "6000.00", currentDue: "1500.00" },
  ];

  for (const outlet of outlets) {
    await prisma.outlet.upsert({
      where: { id: outlet.id },
      update: { name: outlet.name, beatId: outlet.beatId, lat: outlet.lat, lng: outlet.lng, creditLimit: outlet.creditLimit, currentDue: outlet.currentDue },
      create: outlet,
    });
  }

  const products = [
    { skuCode: "SKU-TEA-500G", name: "Assam Tea 500g", unitPrice: "100.00", stockQty: 50 },
    { skuCode: "SKU-RICE-1KG", name: "Basmati Rice 1kg", unitPrice: "149.00", stockQty: 120 },
    { skuCode: "SKU-OIL-1L", name: "Sunflower Oil 1L", unitPrice: "175.00", stockQty: 80 },
    { skuCode: "SKU-SOAP-100G", name: "Bath Soap 100g", unitPrice: "35.00", stockQty: 200 },
    { skuCode: "SKU-SUGAR-1KG", name: "Sugar 1kg", unitPrice: "45.00", stockQty: 150 },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { skuCode: product.skuCode },
      update: { name: product.name, unitPrice: product.unitPrice, stockQty: product.stockQty },
      create: { ...product, distributorId: IDS.distributor },
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
