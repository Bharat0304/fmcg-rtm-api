import { prisma } from "../../lib/prisma";

export function listDistributors() {
  return prisma.distributor.findMany({
    select: { id: true, name: true, regionCode: true, createdAt: true },
    orderBy: { name: "asc" },
  });
}

export function listSalesReps() {
  return prisma.salesRep.findMany({
    select: { id: true, name: true, phone: true, distributorId: true },
    orderBy: { name: "asc" },
  });
}

export function listProducts() {
  return prisma.product.findMany({
    select: {
      id: true,
      skuCode: true,
      name: true,
      unitPrice: true,
      stockQty: true,
      distributorId: true,
    },
    orderBy: { skuCode: "asc" },
  });
}

export function listOutlets() {
  return prisma.outlet.findMany({
    select: {
      id: true,
      name: true,
      lat: true,
      lng: true,
      creditLimit: true,
      currentDue: true,
      beat: {
        select: { id: true, name: true, dayOfWeek: true, salesRepId: true },
      },
    },
    orderBy: { name: "asc" },
  });
}
