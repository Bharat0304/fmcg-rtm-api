import { DayOfWeek } from "../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { findSalesRepById } from "../../repositories/reference.repository";

export { findSalesRepById };

export function findBeatWithOutlets(repId: string, dayOfWeek: DayOfWeek) {
  return prisma.beat.findUnique({
    where: { salesRepId_dayOfWeek: { salesRepId: repId, dayOfWeek } },
    include: {
      outlets: {
        select: { id: true, name: true, lat: true, lng: true },
      },
    },
  });
}

export function findVisitedOutletIds(repId: string, businessDate: Date) {
  return prisma.visit.findMany({
    where: { salesRepId: repId, businessDate },
    select: { outletId: true },
  });
}
