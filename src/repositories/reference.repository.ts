import { prisma } from "../lib/prisma";

export function findSalesRepById(id: string) {
  return prisma.salesRep.findUnique({
    where: { id },
    select: { id: true, name: true, distributorId: true },
  });
}

export function findOutletById(id: string) {
  return prisma.outlet.findUnique({
    where: { id },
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
  });
}
